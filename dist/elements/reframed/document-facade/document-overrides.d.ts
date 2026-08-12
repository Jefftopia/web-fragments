import { FacadeOverrides } from './document-facade';
/**
 * Hooks provided by the fragment boundary in strict host-isolation mode (see
 * boundary/fragment-boundary.ts). When present, nodes created via the facade are stamped with the
 * fragment's boundary prototype, and scripts are neutralized at creation ("born inert").
 */
export interface DocumentBoundaryHooks {
    stampNode(node: Node): void;
    makeScriptBornInert(script: HTMLScriptElement): void;
}
/**
 * Everything the document overrides need from the surrounding reframed context.
 *
 * All dependencies are injected so that this module stays free of imports with side effects and can be exercised by
 * unit tests outside of a browser.
 */
export interface DocumentOverridesContext {
    /** The document of the fragment's hidden iframe. */
    iframeDocument: Document;
    /** The main frame's document which owns the fragment's DOM. */
    mainDocument: Document;
    /** The `<wf-document>` element that acts as the fragment's virtual document element in the main DOM. */
    wfDocumentElement: HTMLElement;
    /** The shadow root of the `<web-fragment-host>` element that contains the fragment's DOM. */
    reframedShadowRoot: ShadowRoot;
    /** Whether the fragment's navigation is bound to the main window's navigation. */
    boundNavigation: boolean;
    /** Returns the virtualized readyState of the fragment's document. */
    getIframeDocumentReadyState: () => DocumentReadyState;
    /** Returns the inert clone (in the main DOM) of the script currently executing in the fragment's JS context. */
    getCurrentScript: () => HTMLScriptElement | undefined;
    /** Present in strict host-isolation mode only. */
    boundary?: DocumentBoundaryHooks;
}
/**
 * Creates the facade overrides that virtualize the Document API surface for a reframed fragment.
 *
 * Each override redirects a Document member to operate on the fragment's DOM in the main document (the shadow root
 * of `<web-fragment-host>` and its `<wf-document>` element) instead of the hidden iframe's document.
 *
 * Every member overridden here must be classified as `'virtualized'` in `document-member-classification.ts`.
 */
export declare function createDocumentOverrides(ctx: DocumentOverridesContext): FacadeOverrides;
