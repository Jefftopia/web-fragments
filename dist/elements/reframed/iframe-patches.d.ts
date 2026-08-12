import { ReframedShadowRoot } from './reframed';
/**
 * Apply monkey-patches to the source iframe so that we trick code running in it to behave as if it
 * was running in the main frame.
 */
export declare function initializeIFrameContext(iframe: HTMLIFrameElement, reframedShadowRoot: ReframedShadowRoot, wfDocumentElement: HTMLElement, boundNavigation: boolean): void;
export declare function getInternalReference<T extends object, K extends keyof T>(target: T, key: K): T[K];
