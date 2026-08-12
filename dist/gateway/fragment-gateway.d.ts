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
export declare const FRAGMENT_NAMESPACE_PREFIX = "/__wf/frag/";
/**
 * Parses a pathname of the form `/__wf/frag/:fragmentId/rest/of/path`.
 *
 * @returns the decoded fragment id and the remaining pathname (always starting with `/`),
 *          or null if the pathname is not within the fragment namespace.
 */
export declare function parseFragmentNamespacePathname(pathname: string): {
    fragmentId: string;
    pathname: string;
} | null;
export declare class FragmentGateway {
    #private;
    private fragmentConfigs;
    private compiledRoutes;
    constructor(config?: FragmentGatewayConfig);
    get piercingStyles(): string | undefined;
    /**
     * Registers a fragment in the gateway worker so that it can be integrated
     * with the gateway worker.
     *
     * @param fragmentConfig Configuration object for the fragment.
     */
    registerFragment(fragmentConfig: FragmentConfig): void;
    /**
     * Looks up a fragment by its id — the exact-match complement to route pattern matching, used
     * for requests within the fragment namespace (see {@link FRAGMENT_NAMESPACE_PREFIX}).
     */
    getFragment(fragmentId: string): FragmentConfig | undefined;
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
    matchRequestToFragment(urlPath: string, requestFragmentId?: string): FragmentConfig | null;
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
    onSsrFetchError?: (req: Request, failedResOrError: Response | Error) => SSRFetchErrorResponse | Promise<SSRFetchErrorResponse>;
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
