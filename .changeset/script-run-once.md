---
'web-fragments': patch
---

fix(elements): run fragment scripts once, and only where the browser would run them

- Scripts with any JavaScript MIME type now run in the fragment, compared the way the browser compares them: `application/javascript`, `Text/JavaScript`, a type with surrounding spaces, or a legacy `language` attribute. Before, only an exact `text/javascript`, `module`, `importmap`, `speculationrules` or an empty type ran.
- The fragment's copies of its scripts never run in the host page. Before, moving a `<web-fragment>` in the host page, or a fragment re-inserting one of its own scripts, could run them again in the host page's window.
- A copy of a script that already ran (for example from `cloneNode()`) doesn't run again, as outside of a fragment.
