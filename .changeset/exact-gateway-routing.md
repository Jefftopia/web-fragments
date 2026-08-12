---
'web-fragments': minor
---

Route fragment requests exactly instead of by ambiguity.

The gateway now serves a reserved url namespace, `/__wf/frag/:fragmentId/*`, which addresses fragments by id with no route pattern matching involved. The reframed iframe is loaded from this namespace, and the served stub document carries a `<base>` element that keeps all relative subresource and fetch requests from the fragment's JS context inside the namespace — so requests are always routed to the right fragment even when route patterns of multiple fragments overlap. The fragment's route url illusion is preserved via `history.replaceState` after the iframe loads.

Route pattern matching itself is now deterministic and exact:

- patterns are compiled with the standard `URLPattern` API (with a polyfill where the platform lacks it, and a deprecated `path-to-regexp` fallback for patterns `URLPattern` rejects),
- candidate routes are ordered by specificity (literal segments > named parameters > wildcards, then search-param-constrained routes, then registration order) instead of unordered registration order,
- requests that identify a registered fragment (`x-web-fragment-id`) are never served by a different fragment whose patterns happen to overlap; unregistered fragment ids (e.g. dynamically generated instance ids) fall back to route pattern matching with a one-time warning,
- namespace requests for ids that can't be resolved at all get a 404 with an actionable error instead of the app shell, so gateway misconfiguration fails fast.

Pathname matching remains trailing-slash-insensitive, matching the previous engine's behavior.
