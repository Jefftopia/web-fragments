export declare const navigationBus: {
    /** Subscribes to host-initiated navigations. Returns an unsubscribe function. */
    subscribe(subscriber: () => void): () => void;
    /**
     * Applies a fragment-initiated history mutation, suppressing the automatic host navigation
     * sources for its (synchronous) duration so the mutation isn't re-reported as a host navigation.
     */
    withFragmentNavigation<T>(applyNavigation: () => T): T;
    /**
     * Reports a host-initiated navigation (from an adapter or an automatic source).
     *
     * The first detection is delivered to fragments synchronously (fragments must observe the new
     * location before the host performs any follow-up history operations — delayed delivery can
     * cancel pending history traversals in some browsers). Further detections of the same navigation
     * by other sources — e.g. the Navigation API firing synchronously during `pushState` plus the
     * host router calling the `onHostNavigation` notify callback right after — are swallowed until
     * the current microtask queue drains.
     */
    hostNavigationDetected(): void;
};
/** Installs the host navigation sources (idempotent). Neither source mutates any host global. */
export declare function ensureHostNavigationSources(): void;
