import { match } from 'path-to-regexp';
import { URLPattern as URLPatternPolyfill } from 'urlpattern-polyfill';

// Use the platform's URLPattern where available (Node 23.8+, Cloudflare Workers, Deno),
// fall back to the spec-compliant polyfill elsewhere (Node 20/22).
const URLPatternImpl: typeof URLPatternPolyfill =
	(globalThis as { URLPattern?: typeof URLPatternPolyfill }).URLPattern ?? URLPatternPolyfill;

/**
 * The reserved URL namespace under which all fragment-addressed requests are routed.
 *
 * Requests of the form `/__wf/frag/:fragmentId/*` are routed to the fragment with the given id
 * exactly — no route pattern matching, no request sniffing — which makes fragment subresource
 * routing unambiguous even when route patterns of multiple fragments overlap.
 *
 * Note: the client (reframed) constructs these urls; the prefix is duplicated there since the
 * elements and gateway bundles don't share modules. Both sides ship in the same package version.
 */
export const FRAGMENT_NAMESPACE_PREFIX = '/__wf/frag/';

/**
 * Parses a pathname of the form `/__wf/frag/:fragmentId/rest/of/path`.
 *
 * @returns the decoded fragment id and the remaining pathname (always starting with `/`),
 *          or null if the pathname is not within the fragment namespace.
 */
export function parseFragmentNamespacePathname(pathname: string): { fragmentId: string; pathname: string } | null {
	if (!pathname.startsWith(FRAGMENT_NAMESPACE_PREFIX)) return null;

	const rest = pathname.slice(FRAGMENT_NAMESPACE_PREFIX.length);
	const slashIndex = rest.indexOf('/');
	const encodedFragmentId = slashIndex === -1 ? rest : rest.slice(0, slashIndex);

	if (!encodedFragmentId) return null;

	return {
		fragmentId: decodeURIComponent(encodedFragmentId),
		pathname: slashIndex === -1 ? '/' : rest.slice(slashIndex),
	};
}

/**
 * A registered route pattern compiled for matching, carrying the information needed to order
 * candidate matches deterministically.
 */
interface CompiledRoute {
	fragmentConfig: FragmentConfig;
	matchesPathname: (pathname: string) => boolean;
	matchesSearch: (search: string) => boolean;
	/** Per-segment specificity scores of the pathname pattern, see {@link computePathnameSpecificity}. */
	specificity: number[];
	/** Routes with search param constraints rank above otherwise-equal routes without them. */
	hasSearchConstraint: boolean;
	/** Final tiebreaker: earlier registrations win. */
	registrationIndex: number;
}

/**
 * Computes a specificity score per pathname pattern segment: literal segments (3) rank above
 * named parameters (2), which rank above wildcard/rest segments (1).
 */
function computePathnameSpecificity(pathnamePattern: string): number[] {
	return pathnamePattern
		.replace(/^\//, '')
		.split('/')
		.map((segment) => {
			if (segment === '*' || /:[^/]+[*+]$/.test(segment)) return 1;
			if (segment.includes(':') || segment.includes('*')) return 2;
			return 3;
		});
}

/**
 * Orders candidate routes from most to least specific:
 *
 * 1. segment-by-segment specificity (literal > parameter > wildcard), compared left to right,
 * 2. a pattern that is a strict extension of another ranks above it (`/a/b` above `/a`),
 * 3. routes with search param constraints rank above routes without,
 * 4. registration order.
 */
function compareRouteSpecificity(a: CompiledRoute, b: CompiledRoute): number {
	const length = Math.max(a.specificity.length, b.specificity.length);
	for (let i = 0; i < length; i++) {
		const scoreA = a.specificity[i] ?? 0;
		const scoreB = b.specificity[i] ?? 0;
		if (scoreA !== scoreB) return scoreB - scoreA;
	}
	if (a.hasSearchConstraint !== b.hasSearchConstraint) return a.hasSearchConstraint ? -1 : 1;
	return a.registrationIndex - b.registrationIndex;
}

export class FragmentGateway {
	private fragmentConfigs: Map<string, FragmentConfig> = new Map();
	private compiledRoutes: CompiledRoute[] = [];
	#piercingStyles?: string;

	constructor(config?: FragmentGatewayConfig) {
		if (config?.prePiercingStyles) {
			this.#piercingStyles = config.prePiercingStyles;
			console.warn(
				"\x1b[31m You're using the deprecated `prePiercingStyles` property" +
					` in the fragment gateway config. Please use \`piercingStyles\` instead. \x1b[0m`,
			);
		} else {
			this.#piercingStyles = config?.piercingStyles ?? '';
		}
	}

	get piercingStyles() {
		return this.#piercingStyles;
	}

	/**
	 * Registers a fragment in the gateway worker so that it can be integrated
	 * with the gateway worker.
	 *
	 * @param fragmentConfig Configuration object for the fragment.
	 */
	registerFragment(fragmentConfig: FragmentConfig) {
		if (this.fragmentConfigs.has(fragmentConfig.fragmentId)) {
			console.warn(
				"\x1b[31m Warning: you're trying to register a fragment with id" +
					` "${fragmentConfig.fragmentId}", but a fragment with the same fragmentId` +
					` has already been registered, thus this` +
					' duplicate registration will be ignored. \x1b[0m',
			);
			return;
		}

		if (fragmentConfig.upstream && !fragmentConfig.endpoint) {
			throw new Error(
				"\x1b[31m You're using the deprecated `upstream` property" +
					` in the fragment config for fragment with id "${fragmentConfig.fragmentId}".` +
					' Please use `endpoint` config property instead. \x1b[0m',
			);
		}

		// TODO: defensively deep clone the config object, but preserve any functions or property getters

		// default to true
		fragmentConfig.piercing ??= true;

		if (fragmentConfig.iframeHeaders) {
			// normalize header name casing to HTTP-Header-Case (e.g. Content-Type, Sec-Fetch-Dest, etc.)
			fragmentConfig.iframeHeaders = Object.fromEntries(
				Object.entries(fragmentConfig.iframeHeaders).map(([key, value]) => [
					[...key].reduce((acc, char) => {
						if (acc === '') {
							return char.toUpperCase();
						} else if (acc.endsWith('-')) {
							return acc + char.toUpperCase();
						}
						return acc + char.toLowerCase();
					}, ''),
					value,
				]),
			);
		}

		this.fragmentConfigs.set(fragmentConfig.fragmentId, fragmentConfig);

		// compile each route pattern for matching, recording its specificity for deterministic ordering
		fragmentConfig.routePatterns.forEach((routePattern) => {
			const [pathnamePattern, searchPattern] = routePattern.split('?');

			this.compiledRoutes.push({
				fragmentConfig,
				matchesPathname: compilePathnameMatcher(pathnamePattern),
				matchesSearch: compileSearchMatcher(searchPattern),
				specificity: computePathnameSpecificity(pathnamePattern),
				hasSearchConstraint: !!searchPattern,
				registrationIndex: this.compiledRoutes.length,
			});
		});

		this.compiledRoutes.sort(compareRouteSpecificity);
	}

	/**
	 * Looks up a fragment by its id — the exact-match complement to route pattern matching, used
	 * for requests within the fragment namespace (see {@link FRAGMENT_NAMESPACE_PREFIX}).
	 */
	getFragment(fragmentId: string): FragmentConfig | undefined {
		return this.fragmentConfigs.get(fragmentId);
	}

	/**
	 * Matches a request path against the registered route patterns.
	 *
	 * Candidate routes are considered from most to least specific (see {@link compareRouteSpecificity}).
	 *
	 * When `requestFragmentId` refers to a registered fragment, only routes belonging to that
	 * fragment can match — a request self-identified as belonging to one registered fragment is
	 * never served by another fragment whose route patterns happen to overlap.
	 *
	 * When `requestFragmentId` is not registered (e.g. fragments instantiated with dynamically
	 * generated ids), matching falls back to route patterns alone, with a one-time warning —
	 * register such fragment ids to get exact routing.
	 *
	 * @param urlPath the request pathname and search params (e.g. `/foo?search=value`)
	 * @param requestFragmentId the fragment id the request claims to belong to, if any
	 */
	matchRequestToFragment(urlPath: string, requestFragmentId?: string) {
		const [pathname, search = ''] = urlPath.split('?');

		const strictFragmentId = requestFragmentId && this.fragmentConfigs.has(requestFragmentId);

		if (requestFragmentId && !strictFragmentId) {
			this.#warnUnregisteredFragmentIdOnce(requestFragmentId);
		}

		for (const route of this.compiledRoutes) {
			if (strictFragmentId && route.fragmentConfig.fragmentId !== requestFragmentId) continue;
			if (route.matchesPathname(pathname) && route.matchesSearch(search)) {
				return route.fragmentConfig;
			}
		}

		return null;
	}

	#warnedUnregisteredFragmentIds = new Set<string>();

	#warnUnregisteredFragmentIdOnce(fragmentId: string) {
		if (this.#warnedUnregisteredFragmentIds.has(fragmentId)) return;
		this.#warnedUnregisteredFragmentIds.add(fragmentId);
		console.warn(
			`web-fragments gateway: request for unregistered fragment id "${fragmentId}" — falling back to route` +
				` pattern matching. Register this fragment id in the gateway to get exact, id-addressed routing.`,
		);
	}
}

/**
 * Compiles a pathname pattern into a matcher function.
 *
 * Patterns are compiled with the standard URLPattern API. Patterns that URLPattern rejects are
 * compiled with the legacy path-to-regexp engine instead, with a deprecation warning — URLPattern
 * and path-to-regexp dialects overlap for all common patterns (`/foo/:id`, `/foo/:rest*`), but
 * exotic path-to-regexp constructs should be migrated.
 */
function compilePathnameMatcher(pathnamePattern: string): (pathname: string) => boolean {
	try {
		const pattern = new URLPatternImpl({ pathname: pathnamePattern });
		return (pathname: string) => {
			if (pattern.test({ pathname })) return true;
			// URLPattern is strict about trailing slashes (`/foo/:rest*` does not match `/foo/`), while
			// path-to-regexp — the previous matching engine — is trailing-slash-insensitive by default.
			// Preserve the lenient behavior to keep existing route patterns working.
			const pathnameWithToggledSlash = pathname.endsWith('/') ? pathname.slice(0, -1) : `${pathname}/`;
			return pathnameWithToggledSlash !== '' && pattern.test({ pathname: pathnameWithToggledSlash });
		};
	} catch {
		console.warn(
			`web-fragments gateway: route pattern "${pathnamePattern}" is not a valid URLPattern and was compiled` +
				` with the deprecated path-to-regexp engine. Please migrate the pattern to URLPattern syntax` +
				` (https://developer.mozilla.org/docs/Web/API/URL_Pattern_API).`,
		);
		const legacyMatcher = match(pathnamePattern, { decode: globalThis.decodeURIComponent });
		return (pathname: string) => !!legacyMatcher(pathname);
	}
}

/**
 * Compiles the search params portion of a route pattern into a matcher function.
 *
 * Every search param specified in the pattern must be present in the request and its decoded value
 * must match the param's value pattern (a path-to-regexp pattern, e.g. `param=/:id/foo`).
 */
function compileSearchMatcher(searchPattern: string | undefined): (search: string) => boolean {
	// If there is no search param pattern rule in the route pattern, match the request
	if (!searchPattern) return () => true;

	const searchParamsPattern = new URLSearchParams(searchPattern);

	return (search: string) => {
		const searchParams = new URLSearchParams(search);

		for (const [searchKey, searchValue] of searchParamsPattern) {
			const matcher = match(searchValue, {
				decode: globalThis.decodeURIComponent,
			});

			if (!matcher(searchParams.get(searchKey) || '')) return false;
		}

		return true;
	};
}

/**
 * Configuration object for the registration of a fragment in the app's gateway worker.
 */
export interface FragmentConfig {
	/**
	 * Unique Id for the fragment.
	 */
	fragmentId: string;

	/**
	 * Whether the fragment should be pierced into the app shell on the server-side by the fragment gateway.
	 *
	 * Defaults to true.
	 */
	piercing?: boolean;

	/**
	 * Styles to apply to the fragment before it gets pierced, their purpose
	 * is to style the fragment in such a way to make it look as close as possible
	 * to the final pierced view (so that the piercing operation can look seamless).
	 *
	 * For best results they should use the following selector:
	 * :not(web-fragment) > web-fragment-host[fragment-id="fragmentId"]
	 */
	piercingClassNames?: string[];

	/**
	 * @deprecated use `piercingClassNames` instead
	 *
	 */
	prePiercingClassNames?: string[];

	/**
	 * An array of route patterns this fragment should handle serving.
	 * Pattern format must adhere to https://github.com/pillarjs/path-to-regexp#parameters syntax
	 */
	routePatterns: string[];

	/**
	 * The endpoint URL of the fragment application, or a `fetch` function compatible with the standard [Fetch API](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API).
	 * This will be fetched on any request paths matching the specified `routePatterns`
	 */
	endpoint: string | typeof fetch;

	/**
	 * @deprecated use `endpoint` instead
	 */
	upstream?: string;

	/**
	 * An optional list of fragment response headers to append to the combined response from the fragment gateway created by piercing the fragment into the host response.
	 */
	forwardFragmentHeaders?: string[];

	/**
	 * An optional list of headers to append to the iframe response when initializing the reframed iframe.
	 */
	iframeHeaders?: Record<string, string>;

	/**
	 * Handler/Fallback to apply when the fetch for a fragment ssr code fails.
	 * It allows the gateway to serve the provided fallback response instead of an error response straight
	 * from the server.
	 *
	 * @param req the request sent to the fragment
	 * @param failedRes the failed response (with a 4xx or 5xx status) or the thrown error
	 * @returns the response to use for the document's ssr
	 */
	onSsrFetchError?: (
		req: Request,
		failedResOrError: Response | Error,
	) => SSRFetchErrorResponse | Promise<SSRFetchErrorResponse>;
}

export interface SSRFetchErrorResponse {
	response: Response;
	overrideResponse?: boolean;
}

export interface FragmentGatewayConfig {
	piercingStyles?: string;
	/**
	 * @deprecated use `piercingStyles` instead
	 */
	prePiercingStyles?: string;
}

export interface FragmentMiddlewareOptions {
	additionalHeaders?: HeadersInit;
	mode?: 'production' | 'development';
}
