export declare class WebFragmentHost extends HTMLElement {
    #private;
    isInitialized: boolean;
    isPortaling: boolean;
    connectedCallback(): Promise<void>;
    disconnectedCallback(): Promise<void>;
    connectedMoveCallback(): Promise<void>;
    portalHost(targetShadowRoot: ShadowRoot): Promise<void>;
}
