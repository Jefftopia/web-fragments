/**
 * Born-inert scripts.
 *
 * In strict host-isolation mode, every script element created by fragment code (via the document
 * facade's `createElement`/`createElementNS`) is neutralized at creation: its `type` attribute is set
 * to `inert` before fragment code can attach content or insert it. This guarantees that no script
 * reachable by fragment code can ever execute in the main JS context, no matter how it is inserted —
 * even through code paths the boundary does not intercept synchronously (see
 * rfcs/host-page-isolation.md).
 *
 * So that fragment code doesn't observe the neutralization, the script's `type` property and its
 * `getAttribute`/`setAttribute` methods are shadowed to read and write the real type from/to the
 * `data-script-type` attribute (the same attribute the gateway uses when neutralizing SSR content).
 * The shadowing own-properties are removed before the script is activated.
 */
export declare function makeScriptBornInert(script: HTMLScriptElement): void;
export declare function isBornInertScript(script: HTMLScriptElement): boolean;
/**
 * Removes the type-shadowing own-properties, leaving the script in the standard inert form
 * (`type="inert"` plus the real type in `data-script-type`) that the script execution machinery
 * understands. Used on the asynchronous (boundary observer) activation path, where the script is
 * already attached to the fragment's DOM in inert form.
 */
export declare function removeBornInertShadowing(script: HTMLScriptElement): void;
/**
 * Fully reverts a born-inert script to the live form the application intended (real `type`
 * attribute, no `data-script-type`). Used on the synchronous (stamped insertion) activation path,
 * which re-neutralizes the script itself before performing the actual DOM insertion — the script is
 * never attached to the DOM in live form.
 */
export declare function unwrapBornInertScriptToLive(script: HTMLScriptElement): void;
