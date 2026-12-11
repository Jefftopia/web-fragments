---
'web-fragments': patch
---

fix(gateway): stream pierced fragments on Node.js and other runtimes without the native HTMLRewriter

Outside Cloudflare Workers, the gateway read the whole fragment response before it sent the first byte of a pierced
page. This applies to `web-fragments/gateway/node` with Express or Connect, and to `getWebMiddleware` on Deno, Bun or
in a Service Worker. Now the app shell is sent as soon as the fragment's response headers arrive, and the fragment's
html follows chunk by chunk as the fragment sends it, as it already did on Cloudflare Workers.

A fragment response that fails partway through its body no longer turns the page into a 500 error, because the page
has already started. The gateway logs the error, closes the fragment's markup and sends the rest of the app shell, so
the page shows the part of the fragment that arrived.

The gateway pierces a fragment into the first `<web-fragment>` with a matching `fragment-id` only. A second element
with the same `fragment-id` is left empty.
