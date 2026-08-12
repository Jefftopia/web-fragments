/**
 * A facade override for a single Document member, mirroring the shape of a property descriptor:
 * either an accessor (`get`, optionally with `set`) or a data member (`value`, typically a method).
 */
export type FacadeOverride = {
    get: () => unknown;
    set?: (value: any) => void;
    value?: never;
} | {
    value: unknown;
    get?: never;
    set?: never;
};
export type FacadeOverrides = Record<string, FacadeOverride>;
/**
 * Installs a virtualizing facade over the given document by splicing a Proxy into its prototype chain.
 *
 * The proxy classifies every property access on the document:
 *
 * - members with an override (classified `'virtualized'`) are redirected to the override, which operates on the
 *   fragment's DOM in the main document,
 * - members classified `'native'` pass through to the iframe document's native behavior,
 * - spec-defined Document members that are not classified also pass through, but log a one-time dev-mode
 *   diagnostic so that unaudited API usage by fragments surfaces during development instead of silently
 *   misbehaving,
 * - anything else (application-defined expandos, symbols) passes through silently.
 *
 * Unlike patching individual properties, the proxy guarantees that *every* property access is observed, which
 * turns "we forgot to patch X" from a silent wrong-document bug into an actionable diagnostic.
 *
 * Only ES2015 features (Proxy, Reflect, Object.setPrototypeOf) are used, all of which are supported by all
 * evergreen browsers. Note that unlike `window` (whose prototype is immutable per the HTML spec), a Document
 * instance has an ordinary, mutable [[Prototype]] slot, so splicing is safe cross-browser. Own properties of the
 * document instance (e.g. the [LegacyUnforgeable] `location`) are unaffected by the facade.
 *
 * @param iframeDocument the fragment's iframe document to install the facade on
 * @param overrides the virtualized member implementations (see `createDocumentOverrides`)
 * @returns a function that uninstalls the facade and restores the original prototype chain
 */
export declare function installDocumentFacade(iframeDocument: Document, overrides: FacadeOverrides): () => void;
