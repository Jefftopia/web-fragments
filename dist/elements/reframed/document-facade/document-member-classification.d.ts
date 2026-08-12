/**
 * Classification of the Document API surface for reframed fragment contexts.
 *
 * Every entry in this map records the result of auditing a Document member for use by application code running
 * inside a reframed fragment:
 *
 * - `'virtualized'` — the member is reimplemented by the document facade (see `document-overrides.ts`) so that it
 *   operates on the fragment's DOM in the main document (shadow root / `<wf-document>`) instead of the fragment's
 *   hidden iframe document.
 *
 * - `'native'` — the member was audited and the iframe document's native behavior is the desired behavior for
 *   fragments, so it intentionally passes through the facade untouched.
 *
 * Spec-defined Document members that are absent from this map have not been audited yet. They pass through to the
 * iframe document's native behavior, and the facade logs a dev-mode diagnostic when a fragment uses them, so that
 * unaudited API usage surfaces during development instead of failing silently in subtle ways.
 *
 * Members inherited from Node and EventTarget always pass through silently — DOM tree traversal and event dispatch
 * are virtualized at other layers (see `main-patches.ts` and the event system patches in `iframe-patches.ts`).
 *
 * Note: `location` is a [LegacyUnforgeable] own property of the document instance and can never be intercepted via
 * the prototype chain, so it is intentionally not classified here. The reframed iframe's `src` is set to the
 * fragment's url, which makes the iframe's native `document.location` correct for fragments.
 */
export type DocumentMemberClassification = 'virtualized' | 'native';
export declare const documentMemberClassification: Readonly<Record<string, DocumentMemberClassification>>;
