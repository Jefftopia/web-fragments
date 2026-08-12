import { WebFragmentsOptions } from './config';
/**
 * Register the web fragment elements and configure the library.
 *
 * Safe to call more than once: subsequent calls update the configuration without attempting to
 * re-register the custom elements.
 *
 * @param options library configuration, see {@link WebFragmentsOptions}
 */
export declare function initializeWebFragments(options?: WebFragmentsOptions): void;
