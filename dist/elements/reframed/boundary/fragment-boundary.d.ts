export interface FragmentBoundary {
    /** Stamps a single element with the fragment's boundary prototype. */
    stampNode(node: Node): void;
    /** Stamps an element (or DocumentFragment contents) and all its element descendants. */
    stampTree(root: Node): void;
    /** Disconnects the boundary observer. Called when the fragment is destroyed. */
    disconnect(): void;
}
export declare function createFragmentBoundary(options: {
    iframeDocument: Document;
    shadowRoot: ShadowRoot;
    wfDocumentElement: HTMLElement;
    abortSignal: AbortSignal;
}): FragmentBoundary;
