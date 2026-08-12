import { g as getWebMiddleware, p as parseFragmentNamespacePathname } from "../web-UtM46gnD.js";
import stream from "node:stream";
function webToNodeMiddleware(webMiddleware) {
  return async function nodeMiddleware(nodeRequest, nodeResponse, nodeNext) {
    const webRequest = nodeRequestToWebRequest(nodeRequest);
    let callNodeNextResolve;
    const callNodeNextPromise = new Promise((res) => {
      callNodeNextResolve = res;
    });
    const { originResponsePromise, sendResponse } = nodeToWebResponse(nodeResponse, nodeNext, callNodeNextPromise);
    const webNext = function webNodeCompatNext() {
      callNodeNextResolve();
      return originResponsePromise;
    };
    const processedWebResponse = await webMiddleware(webRequest, webNext);
    sendResponse(processedWebResponse);
  };
}
function nodeRequestToWebRequest(nodeReq) {
  const headers = new Headers();
  for (const [key, value] of Object.entries(nodeReq.headers)) {
    if (Array.isArray(value)) {
      value.forEach((val) => headers.append(key, val));
    } else if (value) {
      headers.append(key, value);
    }
  }
  let body;
  if (nodeReq.method !== "GET" && nodeReq.method !== "HEAD") {
    body = stream.Readable.toWeb(nodeReq);
  }
  return new Request(nodeRequestToUrl(nodeReq), {
    method: nodeReq.method,
    headers,
    body
  });
}
function nodeRequestToUrl(nodeReq) {
  return new URL(`${isHttps(nodeReq) ? "https" : "http"}://${nodeReq.headers.host || "localhost"}${nodeReq.url}`);
}
function interceptNodeResponse(response, next, callNodeNextPromise) {
  let streamController;
  const readableStream = new ReadableStream({
    start(controller) {
      streamController = controller;
    }
  });
  const orig = {
    flushHeaders: response.flushHeaders.bind(response),
    write: response.write.bind(response),
    writeHead: response.writeHead.bind(response),
    writeHeadUnbound: response.writeHead,
    end: response.end.bind(response),
    destroy: response.destroy.bind(response)
  };
  let originHead;
  let originHeadResolve;
  const originHeadPromise = new Promise((resolve) => {
    originHeadResolve = resolve;
  });
  function retrieveAndSendOriginHead(statusCode, statusMessage, headers) {
    if (originHead) {
      return;
    }
    originHead = {
      status: statusCode ?? response.statusCode,
      statusText: statusMessage ?? response.statusMessage,
      headers: { ...response.getHeaders(), ...headers }
    };
    Object.keys(originHead.headers).forEach((name) => {
      response.removeHeader(name);
    });
    originHeadResolve(originHead);
  }
  response.flushHeaders = function interceptingFlushHeaders() {
    retrieveAndSendOriginHead();
  };
  response.writeHead = function interceptingWriteHead(statusCode) {
    const statusMessage = arguments[1] instanceof String ? arguments[1] : "";
    const headers = arguments[1] instanceof Object ? arguments[1] : arguments[2];
    retrieveAndSendOriginHead(statusCode, statusMessage, headers);
    return response;
  };
  response.write = function interceptingWrite(chunk) {
    retrieveAndSendOriginHead();
    const encoding = chunk instanceof String ? arguments[1] instanceof String ? arguments[1] : "utf8" : void 0;
    const callback = arguments[1] instanceof Function ? arguments[1] : arguments[2];
    const buffer = Buffer.from(chunk, encoding);
    streamController.enqueue(buffer);
    if (callback) callback(null);
    return true;
  };
  response.end = function interceptingEnd() {
    retrieveAndSendOriginHead();
    const chunk = arguments[0] instanceof Function ? null : arguments[0];
    const encoding = chunk instanceof String ? arguments[1] instanceof String ? arguments[1] : "utf8" : void 0;
    const callback = arguments[0] instanceof Function ? arguments[0] : arguments[1] instanceof Function ? arguments[1] : arguments[2];
    if (chunk) {
      const buffer = Buffer.from(chunk, encoding);
      streamController.enqueue(buffer);
    }
    streamController.close();
    if (callback) callback(null);
    return response;
  };
  response.destroy = function interceptingDestroy(error) {
    streamController.error(error);
    return response;
  };
  callNodeNextPromise.then(() => {
    next();
  });
  const restoredResponse = Object.create(response);
  restoredResponse.flushHeaders = orig.flushHeaders;
  restoredResponse.writeHead = orig.writeHead;
  restoredResponse.write = orig.write;
  restoredResponse.end = orig.end;
  restoredResponse.destroy = orig.destroy;
  return {
    originResponse: { head: originHeadPromise, body: readableStream },
    serverResponse: restoredResponse
  };
}
function nodeToWebResponse(nodeResponse, nodeNext, callNodeNextPromise) {
  const { originResponse, serverResponse: outboundServerResponse } = interceptNodeResponse(
    nodeResponse,
    nodeNext,
    callNodeNextPromise
  );
  let originResponsePromise = originResponse.head.then((head) => {
    const originStatus = head.status;
    const body = originStatus && originStatus < 200 || originStatus === 204 || originStatus === 205 || originStatus === 304 ? null : originResponse.body;
    return new Response(body, head);
  });
  const sendResponse = async (response) => {
    response.headers.forEach((value, name) => {
      nodeResponse.appendHeader(name, value);
    });
    outboundServerResponse.writeHead(response.status, response.statusText);
    if (response.body) {
      stream.Readable.fromWeb(response.body).pipe(outboundServerResponse);
    } else {
      outboundServerResponse.end();
    }
  };
  return { originResponsePromise, sendResponse };
}
const isHttps = (req) => {
  var _a;
  return req.headers["x-forwarded-proto"] === "https" || ((_a = req.socket) == null ? void 0 : _a.encrypted) === true;
};
function getNodeMiddleware(gateway, options = {}) {
  const webMiddleware = getWebMiddleware(gateway, options);
  return async (nodeRequest, nodeResponse, nodeNext) => {
    const pathname = nodeRequest.url ? nodeRequestToUrl(nodeRequest).pathname : null;
    const isFragmentRequest = pathname !== null && (parseFragmentNamespacePathname(pathname) || gateway.matchRequestToFragment(pathname));
    if (!isFragmentRequest) {
      nodeResponse.setHeader("x-web-fragment-id", "<app-shell>");
      return nodeNext();
    }
    return webToNodeMiddleware(webMiddleware)(nodeRequest, nodeResponse, nodeNext);
  };
}
export {
  getNodeMiddleware
};
//# sourceMappingURL=node.js.map
