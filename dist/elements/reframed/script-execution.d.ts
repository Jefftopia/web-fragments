export declare function reframedDomInsertion<T extends Node>(nodeToInsert: T, doInsertTheNode: Function, iframeDocument?: Document): T;
/**
 * Handles a multi-node insertion (append, prepend, replaceChildren, replaceWith) into a reframed DOM.
 *
 * All scripts and preload links across all node arguments are neutralized first, then the actual
 * insertion runs exactly once, and only then are the scripts restored and executed in the reframed
 * context, in argument order. (Neutralizing/restoring per-node around a shared deferred insertion
 * would restore earlier scripts to their live form before the insertion actually happens, causing
 * them to execute in the main JS context.)
 */
export declare function reframedMultiNodeDomInsertion(nodes: (Node | string)[], doInsertTheNodes: () => void, iframeDocument?: Document): void;
export declare function executeScriptsInPiercedFragment(shadowRoot: ShadowRoot, iframe: HTMLIFrameElement): void;
/**
 * Weak map of scripts running in the iframe to their inert clones in the reframed DOM.
 */
export declare const execToInertScriptMap: WeakMap<HTMLScriptElement, HTMLScriptElement>;
export declare const alreadyExecutedScriptsAndLinks: WeakSet<HTMLScriptElement | HTMLLinkElement>;
/**
 * Executes a script in a reframed JS context.
 * @param inertScript inert script already appended to a document within reframed DOM
 * @param iframeDocument iframe document in which the script should execute.
 * @returns true if the script executed, false if it was ignored
 */
export declare function executeInertScript(inertScript: HTMLScriptElement, iframeDocument: Document): boolean;
export declare function executeInertPreloadLink(inertLink: HTMLLinkElement, iframeDocument: Document): boolean;
/**
 * Attaches exec scripts to iframe and keeps a record of already evaluated scripts
 * @param inertScript inert script already appended to a document within reframed DOM
 * @param execScript exec script to be attached to the iframe document.
 * @param iframeDocument iframe document in which the script should execute.
 */
export declare function attachScriptsToIframe({ inertScript, execScript, iframeDocument, }: {
    inertScript: HTMLScriptElement;
    execScript?: HTMLScriptElement;
    iframeDocument: Document;
}): void;
/**
 * Restore the original script type and erase any signs of us making the script inert.
 *
 * @param script
 */
export declare function restoreScriptType(script: HTMLScriptElement): void;
