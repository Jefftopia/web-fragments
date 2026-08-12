import { HTMLRewriter } from "htmlrewriter";
const isNativeHtmlRewriter = HTMLRewriter.toString().endsWith("{ [native code] }");
function getWebMiddleware(gateway, options = {}) {
  const { additionalHeaders = {}, mode = "development" } = options;
  return async (request, next) => {
    var _a;
    const { pathname, search = "" } = new URL(request.url);
    const requestFragmentId = request.headers.get("x-web-fragment-id") ?? void 0;
    const matchedFragment = gateway.matchRequestToFragment(`${pathname}${search}`, requestFragmentId);
    if (!matchedFragment) {
      const originalNextResponse = await next();
      const appShellResponse = new Response(originalNextResponse.body, originalNextResponse);
      appShellResponse.headers.append("x-web-fragment-id", "<app-shell>");
      return appShellResponse;
    }
    const requestSecFetchDest = request.headers.get("sec-fetch-dest");
    if (requestSecFetchDest === "iframe") {
      return new Response("<!doctype html><title>Web Fragments: reframed</title>", {
        // !!! Important: the header name must be Camel-Cased for overriding via the iframesHeaders to work !!!
        headers: {
          "Content-Type": "text/html;charset=UTF-8",
          Vary: "sec-fetch-dest",
          "X-Web-Fragment-Id": matchedFragment.fragmentId,
          // cache the response for 1 hour and then revalidate in the background just in case we need to make some changes to the served content in the future
          "Cache-Control": "max-age=3600, public, stale-while-revalidate=31536000",
          ...matchedFragment.iframeHeaders
        }
      });
    }
    const fragmentResponsePromise = (
      // but only if we are about to pierce, or are proxying the request to the fragment endpoint
      matchedFragment.piercing || requestSecFetchDest !== "document" ? fetchFragment(request, matchedFragment, additionalHeaders, mode) : void 0
    );
    if (requestSecFetchDest === "document") {
      const originalNextResponse = await next();
      const appShellResponse = new Response(originalNextResponse.body, originalNextResponse);
      const isHTMLResponse = (_a = appShellResponse.headers.get("content-type")) == null ? void 0 : _a.startsWith("text/html");
      if (!appShellResponse.ok || !isHTMLResponse || !matchedFragment.piercing) {
        appShellResponse.headers.append("vary", "sec-fetch-dest");
        appShellResponse.headers.append("x-web-fragment-id", "<app-shell>");
        return appShellResponse;
      }
      return fragmentResponsePromise.then(function rejectErrorResponses(response) {
        if (response.ok) return response;
        throw response;
      }).catch(handleFetchErrors).then(stripDoctype).then(prefixHtmlHeadBody).then(neutralizeScriptAndLinkTags).then(
        (fragmentResponse2) => embedFragmentIntoShellApp({
          appShellResponse,
          fragmentResponse: fragmentResponse2,
          fragmentConfig: matchedFragment,
          gateway
        })
      ).then((combinedResponse) => {
        combinedResponse.headers.append("vary", "sec-fetch-dest");
        combinedResponse.headers.append("x-web-fragment-id", matchedFragment.fragmentId);
        return attachForwardedHeaders(Promise.resolve(combinedResponse), matchedFragment)(combinedResponse);
      }).catch(renderErrorResponse);
    }
    const fragmentResponse = await fragmentResponsePromise;
    if (requestSecFetchDest === "empty") {
      const fragmentSoftNavResponse = new Response(fragmentResponse.body, fragmentResponse);
      fragmentSoftNavResponse.headers.append("vary", "sec-fetch-dest");
      fragmentSoftNavResponse.headers.append("x-web-fragment-id", matchedFragment.fragmentId);
      return prefixHtmlHeadBody(fragmentSoftNavResponse);
    }
    const fragmentAssetResponse = new Response(fragmentResponse.body, fragmentResponse);
    fragmentAssetResponse.headers.append("x-web-fragment-id", matchedFragment.fragmentId);
    if (mode === "development" && ["gzip", "br"].includes(fragmentAssetResponse.headers.get("content-encoding"))) {
      fragmentAssetResponse.headers.set("Content-Encoding", "identity");
    }
    return fragmentAssetResponse;
    async function handleFetchErrors(fragmentResponseOrError) {
      const { endpoint, onSsrFetchError = defaultOnSsrFetchError } = matchedFragment;
      let onSsrFetchErrorResponse;
      try {
        onSsrFetchErrorResponse = await onSsrFetchError(request, fragmentResponseOrError);
      } catch (error) {
        console.error("onSsrFetchError failed! Using defaultOnSsrFetchError handler instead", { cause: error });
        onSsrFetchErrorResponse = await defaultOnSsrFetchError(request, fragmentResponseOrError);
      }
      const { response, overrideResponse } = onSsrFetchErrorResponse;
      if (overrideResponse) throw response;
      return response;
    }
    async function defaultOnSsrFetchError(fragmentRequest, fragmentResponseOrError) {
      const fetchError = fragmentResponseOrError instanceof Response;
      return {
        response: new Response(
          mode === "development" ? `<p>Failed to fetch fragment!<br>
										Endpoint: ${matchedFragment.endpoint}<br>
										Request: ${fragmentRequest.method} ${fragmentRequest.url}<br>
										${fetchError ? `Response: HTTP ${fragmentResponseOrError.status} ${fragmentResponseOrError.statusText}${fragmentResponseOrError.status >= 300 && fragmentResponseOrError.status < 400 && fragmentResponseOrError.headers.has("location") ? `<br> Location: ${fragmentResponseOrError.headers.get("location")}` : ""}<br>${await fragmentResponseOrError.text()}` : `Internal exception: ${fragmentResponseOrError}<br>
										 		Stack: <br>${fragmentResponseOrError.stack}`}</p>` : "<p>There was a problem fulfilling your request.</p>",
          { status: 500, headers: [["content-type", "text/html"]] }
        ),
        overrideResponse: false
      };
    }
  };
  async function fetchFragment(originalRequest, fragmentConfig, additionalHeaders2 = {}, mode2 = "development") {
    var _a;
    const { endpoint } = fragmentConfig;
    const requestUrl = new URL(originalRequest.url);
    const [fragmentReqUrl, fragmentFetch] = typeof endpoint === "function" ? [requestUrl, endpoint] : [new URL(`${requestUrl.pathname}${requestUrl.search}`, endpoint), globalThis.fetch];
    const fetchingToPierce = originalRequest.headers.get("sec-fetch-dest") === "document";
    const fragmentReq = new Request(fragmentReqUrl, originalRequest);
    if (fetchingToPierce) {
      fragmentReq.headers.delete("if-none-match");
      fragmentReq.headers.delete("if-modified-since");
    }
    fragmentReq.headers.set(
      "x-forwarded-proto",
      originalRequest.headers.get("x-forwarded-proto") || requestUrl.protocol.slice(0, -1)
    );
    fragmentReq.headers.set("x-forwarded-host", originalRequest.headers.get("x-forwarded-host") || requestUrl.host);
    Object.entries(additionalHeaders2).forEach(([name, value]) => {
      fragmentReq.headers.set(name, value);
    });
    fragmentReq.headers.set("sec-fetch-dest", "empty");
    fragmentReq.headers.set("x-fragment-mode", "embedded");
    if (mode2 === "development" && ((_a = fragmentReq.headers.get("accept-encoding")) == null ? void 0 : _a.includes("zstd"))) {
      fragmentReq.headers.set("Accept-Encoding", "gzip, br");
    }
    return fragmentFetch(fragmentReq, { redirect: "manual" });
  }
  async function embedFragmentIntoShellApp({
    appShellResponse,
    fragmentResponse,
    fragmentConfig,
    gateway: gateway2
  }) {
    const { fragmentId, piercingClassNames = [] } = fragmentConfig;
    if (isNativeHtmlRewriter) {
      let fragmentPierced = false;
      const fragmentStream = asReadableStream`
			<web-fragment-host class="${piercingClassNames.join(" ")}" fragment-id="${fragmentId}" data-piercing="true">
				<template shadowrootmode="open"><style>wf-document, wf-html, wf-body { display: block; }wf-head { display: none;}</style><wf-document>${fragmentResponse.body ?? ""}</wf-document></template>
			</web-fragment-host>`;
      return new HTMLRewriter().on("head", {
        element(element) {
          element.prepend(
            // prettier-ignore
            "<style>web-fragment, web-fragment-host { display: block; }</style>",
            { html: true }
          );
          element.append(gateway2.piercingStyles ?? "", { html: true });
        }
      }).on("web-fragment", {
        element(element) {
          if (element.getAttribute("fragment-id") !== fragmentId) return;
          element.append('<template shadowrootmode="open">', { html: true });
          element.append(fragmentStream, {
            html: true
          });
          element.append("</template>", { html: true });
          fragmentPierced = true;
        }
      }).on("body", {
        async element(element) {
          element.onEndTag((endTag) => {
            if (fragmentPierced) return;
            endTag.before(fragmentStream, {
              html: true
            });
          });
        }
      }).transform(appShellResponse);
    } else {
      const fragmentContent = await fragmentResponse.text();
      let fragmentPierced = false;
      return new HTMLRewriter().on("head", {
        element(element) {
          element.prepend(
            // Inject WF stylesheet
            // Since fragments will most likely contain other block elements, WF related elements should be blocks themselves by default
            // prettier-ignore
            "<style>web-fragment, web-fragment-host { display: block; }</style>",
            { html: true }
          );
          element.append(gateway2.piercingStyles ?? "", { html: true });
        }
      }).on("web-fragment", {
        element(element) {
          if (element.getAttribute("fragment-id") !== fragmentId) return;
          element.append(
            `<template shadowrootmode="open"><web-fragment-host class="${piercingClassNames.join(" ")}" fragment-id="${fragmentId}" data-piercing="true"><template shadowrootmode="open"><style>wf-document, wf-html, wf-body { display: block; }wf-head { display: none;}</style><wf-document>${fragmentContent}</wf-document></template></web-fragment-host></template>`,
            { html: true }
          );
          fragmentPierced = true;
        }
      }).on("body", {
        element(element) {
          element.onEndTag((endTag) => {
            if (fragmentPierced) return;
            endTag.before(
              `<web-fragment-host class="${piercingClassNames.join(" ")}" fragment-id="${fragmentId}" data-piercing="true"><template shadowrootmode="open"><style>wf-document, wf-html, wf-body { display: block; }wf-head { display: none;}</style><wf-document>${fragmentContent}</wf-document></template></web-fragment-host>`,
              { html: true }
            );
          });
        }
      }).transform(appShellResponse);
    }
  }
}
function stripDoctype(fragmentResponse) {
  var _a;
  let firstChunk = true;
  const rewrittenBody = (_a = fragmentResponse.body) == null ? void 0 : _a.pipeThrough(new TextDecoderStream()).pipeThrough(
    new TransformStream({
      transform(chunk, controller) {
        if (firstChunk) {
          firstChunk = false;
          chunk = chunk.replace(/<!doctype[^>]*>/i, "");
        }
        controller.enqueue(chunk);
      }
    })
  ).pipeThrough(new TextEncoderStream());
  return new Response(rewrittenBody, fragmentResponse);
}
function prefixHtmlHeadBody(fragmentResponse) {
  return new HTMLRewriter().on("html", {
    element(element) {
      element.tagName = "wf-html";
    }
  }).on("head", {
    element(element) {
      element.tagName = "wf-head";
    }
  }).on("body", {
    element(element) {
      element.tagName = "wf-body";
    }
  }).transform(fragmentResponse);
}
function neutralizeScriptAndLinkTags(fragmentResponse) {
  return new HTMLRewriter().on("link", {
    element(element) {
      const linkType = element.getAttribute("rel");
      if (linkType && (linkType === "preload" || linkType === "prefetch" || linkType === "modulepreload")) {
        element.setAttribute("rel", "inert-" + linkType);
      }
    }
  }).on("script", {
    element(element) {
      const scriptType = element.getAttribute("type");
      if (scriptType) {
        element.setAttribute("data-script-type", scriptType);
      }
      element.setAttribute("type", "inert");
    }
  }).transform(new Response(fragmentResponse.body, fragmentResponse));
}
function attachForwardedHeaders(fragmentResponse, fragmentConfig) {
  return async (response) => {
    const fragmentHeaders = (await fragmentResponse).headers;
    const { forwardFragmentHeaders = [] } = fragmentConfig;
    for (const header of forwardFragmentHeaders) {
      response.headers.append(header, fragmentHeaders.get(header) || "");
    }
    return response;
  };
}
function renderErrorResponse(err) {
  if (err instanceof Response) return err;
  console.error("WF Gateway Internal Server Error\n", err);
  return new Response("WF Gateway Internal Server Error", {
    status: 500,
    headers: { "Content-Type": "text/html" }
  });
}
function asReadableStream(strings, ...values) {
  return new ReadableStream({
    async start(controller) {
      try {
        for (let i = 0; i < strings.length; i++) {
          if (strings[i]) {
            controller.enqueue(new TextEncoder().encode(strings[i]));
          }
          if (i < values.length) {
            const value = values[i];
            if (value instanceof ReadableStream) {
              const reader = value.getReader();
              while (true) {
                const { done, value: chunk } = await reader.read();
                if (done) break;
                controller.enqueue(chunk);
              }
            } else {
              const stringValue = String(value);
              if (stringValue) {
                controller.enqueue(new TextEncoder().encode(stringValue));
              }
            }
          }
        }
      } catch (error) {
        controller.error(error);
      }
      controller.close();
    }
  });
}
export {
  asReadableStream,
  getWebMiddleware,
  neutralizeScriptAndLinkTags,
  prefixHtmlHeadBody,
  stripDoctype
};
//# sourceMappingURL=web.js.map
