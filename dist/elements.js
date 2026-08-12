var __defProp = Object.defineProperty;
var __typeError = (msg) => {
  throw TypeError(msg);
};
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);
var __accessCheck = (obj, member, msg) => member.has(obj) || __typeError("Cannot " + msg);
var __privateGet = (obj, member, getter) => (__accessCheck(obj, member, "read from private field"), getter ? getter.call(obj) : member.get(obj));
var __privateAdd = (obj, member, value) => member.has(obj) ? __typeError("Cannot add the same private member more than once") : member instanceof WeakSet ? member.add(obj) : member.set(obj, value);
var __privateSet = (obj, member, value, setter) => (__accessCheck(obj, member, "write to private field"), setter ? setter.call(obj, value) : member.set(obj, value), value);
var __privateMethod = (obj, member, method) => (__accessCheck(obj, member, "access private method"), method);
var _iframe, _ready, _WebFragmentHost_instances, preserveStylesheets_fn, neutralizeScriptTags_fn, restoreScriptTags_fn, getSelectionRange_fn, setSelectionRange_fn;
var __commonJS = (cb, mod) => function __require() {
  return mod || (0, cb[Object.keys(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
};
var require_src = __commonJS({
  "src/index.ts"(exports, module) {
    const createHTMLDocument = () => document.implementation.createHTMLDocument("");
    let createDocument = (target, nextSibling) => {
      const testDoc = createHTMLDocument();
      testDoc.write("<script>");
      createDocument = testDoc.scripts.length ? createHTMLDocument : (target2, nextSibling2) => {
        const frame = document.createElement("iframe");
        frame.src = "";
        frame.style.display = "none";
        target2.insertBefore(frame, nextSibling2);
        const doc = frame.contentDocument;
        const { close } = doc;
        doc.close = () => {
          target2.removeChild(frame);
          close.call(doc);
        };
        return doc;
      };
      return createDocument(target, nextSibling);
    };
    function isBlocking(node) {
      return node.nodeType === Node.ELEMENT_NODE && (node.tagName === "SCRIPT" && node.src && !(node.noModule || node.type === "module" || node.hasAttribute("async") || node.hasAttribute("defer")) || node.tagName === "LINK" && node.rel === "stylesheet" && (!node.media || matchMedia(node.media).matches));
    }
    function getPreloadLink(node) {
      let link;
      if (node.nodeType === Node.ELEMENT_NODE) {
        switch (node.tagName) {
          case "SCRIPT":
            if (node.src && !node.noModule) {
              link = document.createElement("link");
              link.href = node.src;
              if (node.getAttribute("type") === "module") {
                link.rel = "modulepreload";
              } else {
                link.rel = "preload";
                link.as = "script";
              }
            }
            break;
          case "LINK":
            if (node.rel === "stylesheet" && (!node.media || matchMedia(node.media).matches)) {
              link = document.createElement("link");
              link.href = node.href;
              link.rel = "preload";
              link.as = "style";
            }
            break;
          case "IMG":
            link = document.createElement("link");
            link.rel = "preload";
            link.as = "image";
            if (node.srcset) {
              link.imageSrcset = node.srcset;
              link.imageSizes = node.sizes;
            } else {
              link.href = node.src;
            }
            break;
        }
        if (link) {
          if (node.integrity) {
            link.integrity = node.integrity;
          }
          if (node.crossOrigin) {
            link.crossOrigin = node.crossOrigin;
          }
        }
      }
      return link;
    }
    function appendInlineTextIfNeeded(pendingText, inlineTextHostNode) {
      if (pendingText && inlineTextHostNode) {
        inlineTextHostNode.appendChild(pendingText);
      }
    }
    function isInlineHost(node) {
      const { tagName } = node;
      return tagName === "SCRIPT" && !node.src || tagName === "STYLE";
    }
    module.exports = function writableDOM(target, previousSibling) {
      if (this instanceof writableDOM) {
        return new WritableStream(writableDOM(target, previousSibling));
      }
      const nextSibling = previousSibling ? previousSibling.nextSibling : null;
      const doc = createDocument(target, nextSibling);
      doc.write("<!DOCTYPE html><body><template>");
      const root = doc.body.firstChild.content;
      const walker = doc.createTreeWalker(root);
      const targetNodes = new WeakMap([[root, target]]);
      let pendingText = null;
      let scanNode = null;
      let resolve;
      let isBlocked = false;
      let inlineHostNode = null;
      return {
        write(chunk) {
          doc.write(chunk);
          if (pendingText && !inlineHostNode) {
            targetNodes.get(pendingText).data = pendingText.data;
          }
          walk();
        },
        abort() {
          if (isBlocked) {
            targetNodes.get(walker.currentNode).remove();
          }
        },
        close() {
          const promise = isBlocked ? new Promise((_) => resolve = _) : Promise.resolve();
          return promise.then(() => {
            appendInlineTextIfNeeded(pendingText, inlineHostNode);
          });
        }
      };
      function walk() {
        let node;
        if (isBlocked) {
          const blockedNode = walker.currentNode;
          if (scanNode)
            walker.currentNode = scanNode;
          while (node = walker.nextNode()) {
            const link = getPreloadLink(scanNode = node);
            if (link) {
              link.onload = link.onerror = () => target.removeChild(link);
              target.insertBefore(link, nextSibling);
            }
          }
          walker.currentNode = blockedNode;
        } else {
          while (node = walker.nextNode()) {
            const clone = document.importNode(node, false);
            const previousPendingText = pendingText;
            if (node.nodeType === Node.TEXT_NODE) {
              pendingText = node;
            } else {
              pendingText = null;
              if (isBlocking(clone)) {
                isBlocked = true;
                clone.onload = clone.onerror = () => {
                  isBlocked = false;
                  if (clone.parentNode)
                    walk();
                };
              }
            }
            const parentNode = targetNodes.get(node.parentNode);
            targetNodes.set(node, clone);
            if (isInlineHost(parentNode)) {
              inlineHostNode = parentNode;
            } else {
              appendInlineTextIfNeeded(previousPendingText, inlineHostNode);
              inlineHostNode = null;
              if (parentNode === target) {
                target.insertBefore(clone, nextSibling);
              } else {
                parentNode.appendChild(clone);
              }
            }
            if (isBlocked)
              return walk();
          }
          if (resolve)
            resolve();
        }
      }
    };
  }
});
const WritableDOMStream = require_src();
const config = {
  hostIsolation: "legacy"
};
function setWebFragmentsConfig(options = {}) {
  if (options.hostIsolation) {
    config.hostIsolation = options.hostIsolation;
  }
  if (options.onHostNavigation) {
    config.onHostNavigation = options.onHostNavigation;
  }
}
function getWebFragmentsConfig() {
  return config;
}
function assert(value, message) {
  console.assert(value, message);
}
function reframedDomInsertion(nodeToInsert, doInsertTheNode, iframeDocument) {
  var _a;
  if (!iframeDocument || !(nodeToInsert instanceof HTMLElement || nodeToInsert instanceof DocumentFragment)) {
    return doInsertTheNode();
  }
  if (nodeToInsert instanceof HTMLElement && Object.getPrototypeOf(nodeToInsert) === HTMLElement.prototype) {
    patchSpecialHtmlElement(nodeToInsert, iframeDocument);
  }
  if (nodeToInsert instanceof HTMLScriptElement) {
    if (!nodeToInsert.src && !nodeToInsert.firstChild && !nodeToInsert.parentNode) {
      prepareUnattachedInlineScript(nodeToInsert, iframeDocument);
      return doInsertTheNode();
    }
    setInertScriptType(nodeToInsert);
    const returnVal2 = doInsertTheNode();
    restoreScriptType(nodeToInsert);
    executeInertScript(nodeToInsert, iframeDocument);
    return returnVal2;
  }
  if (nodeToInsert instanceof HTMLLinkElement && (nodeToInsert.rel === "preload" || nodeToInsert.rel === "prefetch" || nodeToInsert.rel === "modulepreload")) {
    setInertLinkRel(nodeToInsert);
    const returnVal2 = doInsertTheNode();
    executeInertPreloadLink(nodeToInsert, iframeDocument);
    return returnVal2;
  }
  const nestedScriptsAndLinks = (_a = nodeToInsert.querySelectorAll) == null ? void 0 : _a.call(
    nodeToInsert,
    "script,link[rel=preload],link[rel=prefetch],link[rel=modulepreload]"
  );
  if (nestedScriptsAndLinks.length === 0) {
    return doInsertTheNode();
  }
  nestedScriptsAndLinks.forEach((element) => makeElementInert(element));
  const returnVal = doInsertTheNode();
  nestedScriptsAndLinks.forEach((element) => restoreElement(element));
  nestedScriptsAndLinks.forEach((element) => executeElement(element, iframeDocument));
  return returnVal;
}
function reframedMultiNodeDomInsertion(nodes, doInsertTheNodes, iframeDocument) {
  var _a;
  if (!iframeDocument) {
    return doInsertTheNodes();
  }
  const scriptsAndLinks = [];
  for (const node of nodes) {
    if (typeof node === "string") {
      console.warn(
        "reframed: string arguments to append/prepend/replaceChildren/replaceWith are not supported and could result in incorrect script execution. Inserted string: ",
        node
      );
      continue;
    }
    if (node instanceof HTMLElement && Object.getPrototypeOf(node) === HTMLElement.prototype) {
      patchSpecialHtmlElement(node, iframeDocument);
    }
    if (node instanceof HTMLScriptElement) {
      if (!node.src && !node.firstChild && !node.parentNode) {
        prepareUnattachedInlineScript(node, iframeDocument);
      } else {
        scriptsAndLinks.push(node);
      }
    } else if (node instanceof HTMLLinkElement && (node.rel === "preload" || node.rel === "prefetch" || node.rel === "modulepreload")) {
      scriptsAndLinks.push(node);
    } else if (node.nodeType === Node.ELEMENT_NODE || node.nodeType === Node.DOCUMENT_FRAGMENT_NODE) {
      const nested = (_a = node.querySelectorAll) == null ? void 0 : _a.call(node, "script,link[rel=preload],link[rel=prefetch],link[rel=modulepreload]");
      nested == null ? void 0 : nested.forEach((element) => scriptsAndLinks.push(element));
    }
  }
  scriptsAndLinks.forEach((element) => makeElementInert(element));
  doInsertTheNodes();
  scriptsAndLinks.forEach((element) => restoreElement(element));
  scriptsAndLinks.forEach((element) => executeElement(element, iframeDocument));
}
function makeElementInert(element) {
  if (element instanceof HTMLScriptElement) {
    setInertScriptType(element);
  } else {
    setInertLinkRel(element);
  }
}
function restoreElement(element) {
  if (element instanceof HTMLScriptElement) {
    restoreScriptType(element);
  }
}
function executeElement(element, iframeDocument) {
  if (element instanceof HTMLScriptElement) {
    executeInertScript(element, iframeDocument);
  } else {
    executeInertPreloadLink(element, iframeDocument);
  }
}
function executeScriptsInPiercedFragment(shadowRoot, iframe) {
  const iframeDocument = iframe.contentDocument;
  assert(iframeDocument !== null, "iframe.contentDocument is not defined");
  [...shadowRoot.querySelectorAll("wf-html, wf-body, wf-head")].forEach(
    (element) => patchSpecialHtmlElement(element, iframeDocument)
  );
  const scriptsAndLinks = [
    ...shadowRoot.querySelectorAll(
      "link[rel=inert-preload],link[rel=inert-prefetch],link[rel=inert-modulepreload],script"
    )
  ];
  scriptsAndLinks.forEach((inertElement) => {
    if (inertElement instanceof HTMLLinkElement) {
      executeInertPreloadLink(inertElement, iframeDocument);
    } else {
      restoreScriptType(inertElement);
      executeInertScript(inertElement, iframeDocument);
    }
  });
}
const execToInertScriptMap = /* @__PURE__ */ new WeakMap();
const alreadyExecutedScriptsAndLinks = /* @__PURE__ */ new WeakSet();
function executeInertScript(inertScript, iframeDocument) {
  if (alreadyExecutedScriptsAndLinks.has(inertScript)) {
    return false;
  }
  const validScriptTypes = ["module", "text/javascript", "importmap", "speculationrules", "", null];
  if (!validScriptTypes.includes(inertScript.getAttribute("type"))) {
    return false;
  }
  assert(!!(inertScript.src || inertScript.textContent), `Can't execute script without src or textContent!`);
  attachScriptsToIframe({ inertScript, iframeDocument });
  return true;
}
function executeInertPreloadLink(inertLink, iframeDocument) {
  if (alreadyExecutedScriptsAndLinks.has(inertLink)) {
    return false;
  }
  if (!inertLink.href) return false;
  const execLink = iframeDocument.importNode(inertLink, true);
  restoreLinkRel(execLink);
  const Event2 = iframeDocument.defaultView.Event;
  execLink.addEventListener("load", () => {
    inertLink.dispatchEvent(new Event2("load", { cancelable: false }));
  });
  execLink.addEventListener("error", () => {
    inertLink.dispatchEvent(new Event2("error", { cancelable: false }));
  });
  getInternalReference(iframeDocument, "body").appendChild(execLink);
  alreadyExecutedScriptsAndLinks.add(inertLink);
  return true;
}
function attachScriptsToIframe({
  inertScript,
  execScript,
  iframeDocument
}) {
  if (!execScript) {
    execScript = iframeDocument.importNode(inertScript, true);
  }
  execToInertScriptMap.set(execScript, inertScript);
  execScript.addEventListener("load", () => {
    inertScript.dispatchEvent(new Event("load", { cancelable: false }));
  });
  execScript.addEventListener("error", () => {
    inertScript.dispatchEvent(new Event("error", { cancelable: false }));
  });
  getInternalReference(iframeDocument, "body").appendChild(execScript);
  alreadyExecutedScriptsAndLinks.add(inertScript);
}
function setInertScriptType(script) {
  const scriptType = script.type;
  if (scriptType) {
    script.setAttribute("data-script-type", scriptType);
  }
  script.setAttribute("type", "inert");
}
function restoreScriptType(script) {
  const scriptType = script.getAttribute("data-script-type");
  script.removeAttribute("data-script-type");
  script.removeAttribute("type");
  if (scriptType) {
    script.setAttribute("type", scriptType);
  }
}
function setInertLinkRel(link) {
  const linkRel = link.rel;
  if (linkRel) {
    link.rel = "inert-" + linkRel;
  }
}
function restoreLinkRel(link) {
  const linkRel = link.rel;
  if (linkRel && linkRel.startsWith("inert-")) {
    link.rel = linkRel.slice(6);
  }
}
function prepareUnattachedInlineScript(script, iframeDocument) {
  const execScript = iframeDocument.importNode(script, true);
  const inertScript = script;
  inertScript.textContent = "//inert";
  document.body.appendChild(inertScript);
  inertScript.remove();
  inertScript.firstChild.remove();
  attachScriptsToIframe({ inertScript, execScript, iframeDocument });
  const origScriptAppendChild = inertScript.appendChild;
  inertScript.appendChild = function(node) {
    origScriptAppendChild.call(inertScript, node);
    execScript.appendChild.call(execScript, iframeDocument.importNode(node, true));
    inertScript.appendChild = origScriptAppendChild;
    return node;
  };
}
const WF_CUSTOM_ELEMENTS = /* @__PURE__ */ new Map([
  ["WF-HTML", document.documentElement],
  ["WF-HEAD", document.head],
  ["WF-BODY", document.body]
]);
function patchSpecialHtmlElement(node, iframeDocument) {
  const originalTagName = node.tagName;
  const mappedElement = WF_CUSTOM_ELEMENTS.get(originalTagName);
  if (mappedElement) {
    Object.defineProperties(node, {
      clientWidth: {
        get() {
          return mappedElement.clientWidth;
        }
      },
      clientHeight: {
        get() {
          return mappedElement.clientHeight;
        }
      },
      nodeName: {
        get() {
          return originalTagName.replace(/^WF-/i, "");
        }
      },
      tagName: {
        get() {
          return originalTagName.replace(/^WF-/i, "");
        }
      }
    });
    if (node.tagName === "HEAD") {
      return;
    }
    node.addEventListener = iframeDocument.addEventListener;
    node.removeEventListener = iframeDocument.removeEventListener;
  }
}
function installDocumentFacade(iframeDocument, overrides) {
  const originalPrototype = Object.getPrototypeOf(iframeDocument);
  const overrideMap = new Map(Object.entries(overrides));
  const facadeProxy = new Proxy(originalPrototype, {
    get(target, property, receiver) {
      if (typeof property === "string") {
        const override = overrideMap.get(property);
        if (override) {
          return override.get ? override.get() : override.value;
        }
      }
      return Reflect.get(target, property, receiver);
    },
    set(target, property, value, receiver) {
      if (typeof property === "string") {
        const override = overrideMap.get(property);
        if (override) {
          if (override.set) {
            override.set(value);
            return true;
          }
          return false;
        }
      }
      return Reflect.set(target, property, value, receiver);
    }
  });
  Object.setPrototypeOf(iframeDocument, facadeProxy);
  return function uninstallDocumentFacade() {
    Object.setPrototypeOf(iframeDocument, originalPrototype);
  };
}
const rewriteQuerySelector = (selector) => (selector == null ? void 0 : selector.toString().replace(new RegExp("(?<=^|[\\s>+~,(])\\b(body|head|html)\\b(?=[\\s>+~),:.#[\\]]|$)", "gi"), (match) => `wf-${match.toLowerCase()}`)) ?? selector;
function createDocumentOverrides(ctx) {
  const { iframeDocument, mainDocument, wfDocumentElement, reframedShadowRoot, boundNavigation } = ctx;
  function admitCreatedElement(element) {
    if (ctx.boundary) {
      if (element instanceof HTMLScriptElement) {
        ctx.boundary.makeScriptBornInert(element);
      }
      ctx.boundary.stampNode(element);
    }
    return element;
  }
  return {
    title: {
      get: function() {
        var _a, _b;
        return (
          // https://html.spec.whatwg.org/multipage/dom.html#document.title
          ((_b = (_a = wfDocumentElement.querySelector("title")) == null ? void 0 : _a.textContent) == null ? void 0 : _b.trim()) ?? "[reframed document]"
        );
      },
      set: function(newTitle) {
        const titleElement = wfDocumentElement.querySelector("title");
        if (titleElement) {
          titleElement.textContent = newTitle;
        }
        if (boundNavigation) {
          mainDocument.title = newTitle;
        }
      }
    },
    readyState: {
      get() {
        return ctx.getIframeDocumentReadyState();
      }
    },
    currentScript: {
      get() {
        return ctx.getCurrentScript();
      }
    },
    // redirect getElementById to be a scoped reframedContainer.querySelector query
    getElementById: {
      value(id) {
        return wfDocumentElement.querySelector(`[id="${id}"]`);
      }
    },
    getElementsByClassName: {
      value(names) {
        return wfDocumentElement.getElementsByClassName(names);
      }
    },
    getElementsByName: {
      value(name) {
        return wfDocumentElement.querySelector(`[name="${name}"]`);
      }
    },
    getElementsByTagNameNS: {
      value(namespaceURI, name) {
        return wfDocumentElement.getElementsByTagNameNS(namespaceURI, name);
      }
    },
    // redirect to mainDocument
    activeElement: {
      get: () => {
        return reframedShadowRoot.activeElement ?? (mainDocument.activeElement === mainDocument.body ? iframeDocument.body : null);
      }
    },
    styleSheets: {
      get: () => {
        return reframedShadowRoot.styleSheets;
      }
    },
    adoptedStyleSheets: {
      get() {
        return reframedShadowRoot.adoptedStyleSheets;
      },
      set(value) {
        reframedShadowRoot.adoptedStyleSheets = value;
      }
    },
    dispatchEvent: {
      value(event) {
        return wfDocumentElement.dispatchEvent(event);
      }
    },
    childElementCount: {
      get() {
        return wfDocumentElement.childElementCount;
      }
    },
    hasChildNodes: {
      value() {
        return wfDocumentElement.hasChildNodes();
      }
    },
    children: {
      get() {
        return wfDocumentElement.children;
      }
    },
    firstElementChild: {
      get() {
        return wfDocumentElement.firstElementChild;
      }
    },
    firstChild: {
      get() {
        return wfDocumentElement.firstChild;
      }
    },
    lastElementChild: {
      get() {
        return wfDocumentElement.lastElementChild;
      }
    },
    lastChild: {
      get() {
        return wfDocumentElement.lastChild;
      }
    },
    /**
     * The following properties are references to special elements in a Document (html, head, body).
     * The browser does not allow multiple instances of these elements within a Document,
     * so we cannot render true <html>, <head>, <body> elements within the shadow root of a fragment.
     *
     * Instead, render custom elements (wf-html, wf-head, wf-body) that act like the html, head, and body.
     * The tagName and nodeName properties of these custom elements are then
     * patched to return "HTML", "HEAD", and "BODY", respectively.
     *
     * iframeDocument query methods must also be patched for custom wf-html, wf-head, and wf-body elements.
     * CSS Selector queries that contain html,head,body tag selectors are rewritten to the custom elements
     */
    querySelector: {
      value(selector) {
        return wfDocumentElement.querySelector(rewriteQuerySelector(selector));
      }
    },
    querySelectorAll: {
      value(selector) {
        return wfDocumentElement.querySelectorAll(rewriteQuerySelector(selector));
      }
    },
    getElementsByTagName: {
      value(tagName) {
        return wfDocumentElement.querySelectorAll(rewriteQuerySelector(tagName));
      }
    },
    documentElement: {
      get() {
        return wfDocumentElement.querySelector("wf-html") ?? wfDocumentElement.firstElementChild;
      }
    },
    head: {
      get() {
        return wfDocumentElement.querySelector("wf-head") ?? wfDocumentElement.firstElementChild;
      }
    },
    body: {
      get() {
        return wfDocumentElement.querySelector("wf-body") ?? wfDocumentElement.firstElementChild;
      }
    },
    // document.createElement & friends overrides: nodes must be created in the main document
    // so that they can be attached to the fragment's DOM without adoption
    ...Object.fromEntries(
      [
        "createAttributeNS",
        "createCDATASection",
        "createComment",
        "createDocumentFragment",
        "createEvent",
        "createExpression",
        "createNSResolver",
        "createNodeIterator",
        "createProcessingInstruction",
        "createRange",
        "createTextNode",
        "createTreeWalker"
      ].map((createProperty) => [
        createProperty,
        {
          value: function reframedCreateFn(...args) {
            return mainDocument[createProperty].apply(mainDocument, args);
          }
        }
      ])
    ),
    createElement: {
      value: function createElement(...[tagName, ...rest]) {
        const element = Document.prototype.createElement.apply(
          // create the element within iframeDocument if it contains a dash as it could be a custom element defined only in the iframe context
          tagName.includes("-") ? iframeDocument : mainDocument,
          [tagName, ...rest]
        );
        return admitCreatedElement(element);
      }
    },
    createElementNS: {
      value: function createElementNS(...[namespaceURI, tagName, ...rest]) {
        const element = Document.prototype.createElementNS.apply(
          // create the element within iframeDocument if it contains a dash as it could be a custom element defined only in the iframe context
          namespaceURI === "http://www.w3.org/1999/xhtml" && tagName.includes("-") ? iframeDocument : mainDocument,
          [namespaceURI, tagName, ...rest]
        );
        return admitCreatedElement(element);
      }
    }
  };
}
const nativeSetAttribute = Element.prototype.setAttribute;
const nativeGetAttribute = Element.prototype.getAttribute;
const nativeRemoveAttribute = Element.prototype.removeAttribute;
const bornInertScripts = /* @__PURE__ */ new WeakSet();
function makeScriptBornInert(script) {
  nativeSetAttribute.call(script, "type", "inert");
  bornInertScripts.add(script);
  Object.defineProperties(script, {
    type: {
      configurable: true,
      enumerable: true,
      get() {
        return nativeGetAttribute.call(this, "data-script-type") ?? "";
      },
      set(value) {
        nativeSetAttribute.call(this, "data-script-type", String(value));
      }
    },
    setAttribute: {
      configurable: true,
      writable: true,
      value: function setAttribute(name, value) {
        return nativeSetAttribute.call(this, String(name).toLowerCase() === "type" ? "data-script-type" : name, value);
      }
    },
    getAttribute: {
      configurable: true,
      writable: true,
      value: function getAttribute(name) {
        return nativeGetAttribute.call(this, String(name).toLowerCase() === "type" ? "data-script-type" : name);
      }
    }
  });
}
function removeBornInertShadowing(script) {
  if (!bornInertScripts.has(script)) return;
  delete script.type;
  delete script.setAttribute;
  delete script.getAttribute;
  bornInertScripts.delete(script);
}
function unwrapBornInertScriptToLive(script) {
  if (!bornInertScripts.has(script)) return;
  removeBornInertShadowing(script);
  const realType = nativeGetAttribute.call(script, "data-script-type");
  nativeRemoveAttribute.call(script, "data-script-type");
  if (realType) {
    nativeSetAttribute.call(script, "type", realType);
  } else {
    nativeRemoveAttribute.call(script, "type");
  }
}
const native = {
  appendChild: Node.prototype.appendChild,
  insertBefore: Node.prototype.insertBefore,
  replaceChild: Node.prototype.replaceChild,
  getRootNode: Node.prototype.getRootNode,
  cloneNode: Node.prototype.cloneNode,
  ownerDocument: Object.getOwnPropertyDescriptor(Node.prototype, "ownerDocument").get,
  elementAppend: Element.prototype.append,
  elementPrepend: Element.prototype.prepend,
  elementReplaceChildren: Element.prototype.replaceChildren,
  elementReplaceWith: Element.prototype.replaceWith,
  insertAdjacentElement: Element.prototype.insertAdjacentElement,
  insertAdjacentHTML: Element.prototype.insertAdjacentHTML,
  elementInnerHTML: Object.getOwnPropertyDescriptor(Element.prototype, "innerHTML"),
  fragmentAppend: DocumentFragment.prototype.append,
  fragmentPrepend: DocumentFragment.prototype.prepend,
  fragmentReplaceChildren: DocumentFragment.prototype.replaceChildren,
  shadowRootInnerHTML: Object.getOwnPropertyDescriptor(ShadowRoot.prototype, "innerHTML")
};
function createFragmentBoundary(options) {
  const { iframeDocument, shadowRoot, wfDocumentElement, abortSignal } = options;
  const stampedNodes = /* @__PURE__ */ new WeakSet();
  const stampedProtos = /* @__PURE__ */ new Map();
  const stampedProtoSet = /* @__PURE__ */ new WeakSet();
  function isInFragmentDom(node) {
    return native.getRootNode.call(node) === shadowRoot;
  }
  function reviveInertScript(script) {
    unwrapBornInertScriptToLive(script);
    if (script.getAttribute("type") === "inert" && !alreadyExecutedScriptsAndLinks.has(script)) {
      restoreScriptType(script);
    }
  }
  function prepareForInsertion(node) {
    var _a;
    if (node instanceof HTMLScriptElement) {
      reviveInertScript(node);
    } else if (node.nodeType === Node.ELEMENT_NODE || node.nodeType === Node.DOCUMENT_FRAGMENT_NODE) {
      (_a = node.querySelectorAll) == null ? void 0 : _a.call(node, "script").forEach((script) => {
        reviveInertScript(script);
      });
    }
    return node;
  }
  function nodesToStampAfterInsertion(node) {
    return node.nodeType === Node.DOCUMENT_FRAGMENT_NODE ? [...node.childNodes] : [node];
  }
  function makeSingleNodeInsertion(nativeFn) {
    return function boundaryInsertion(childNode) {
      const args = arguments;
      const futureStamps = nodesToStampAfterInsertion(childNode);
      const doInsertTheNode = () => {
        const result = nativeFn.apply(this, args);
        futureStamps.forEach(stampTree);
        return result;
      };
      if (!isInFragmentDom(this)) {
        return doInsertTheNode();
      }
      return reframedDomInsertion(prepareForInsertion(childNode), doInsertTheNode, iframeDocument);
    };
  }
  function boundaryReplaceChild(newChild, oldChild) {
    const args = arguments;
    const futureStamps = nodesToStampAfterInsertion(newChild);
    const doInsertTheNode = () => {
      const result = native.replaceChild.apply(this, args);
      futureStamps.forEach(stampTree);
      return result;
    };
    if (!isInFragmentDom(this)) {
      doInsertTheNode();
    } else {
      reframedDomInsertion(prepareForInsertion(newChild), doInsertTheNode, iframeDocument);
    }
    return oldChild;
  }
  function boundaryInsertAdjacentElement(where, element) {
    const args = arguments;
    const doInsertTheNode = () => {
      const result = native.insertAdjacentElement.apply(this, args);
      stampTree(element);
      return result;
    };
    if (!isInFragmentDom(this)) {
      return doInsertTheNode();
    }
    return reframedDomInsertion(prepareForInsertion(element), doInsertTheNode, iframeDocument);
  }
  function makeMultiNodeInsertion(nativeFn) {
    return function boundaryMultiInsertion(...nodes) {
      const args = arguments;
      const nodeArgs = nodes.filter((node) => typeof node !== "string");
      const futureStamps = nodeArgs.flatMap(nodesToStampAfterInsertion);
      const doInsertTheNodes = () => {
        nativeFn.apply(this, args);
        futureStamps.forEach(stampTree);
      };
      if (!isInFragmentDom(this)) {
        return doInsertTheNodes();
      }
      nodeArgs.forEach(prepareForInsertion);
      reframedMultiNodeDomInsertion(nodes, doInsertTheNodes, iframeDocument);
    };
  }
  function makeHtmlParsingOverrides(innerHTMLDescriptor) {
    return {
      // scripts parsed from html never execute (per spec), so parsing only needs stamp propagation
      innerHTML: {
        configurable: true,
        enumerable: true,
        get() {
          return innerHTMLDescriptor.get.call(this);
        },
        set(value) {
          innerHTMLDescriptor.set.call(this, value);
          stampTree(this);
        }
      }
    };
  }
  const elementOverrides = {
    appendChild: { configurable: true, writable: true, value: makeSingleNodeInsertion(native.appendChild) },
    insertBefore: { configurable: true, writable: true, value: makeSingleNodeInsertion(native.insertBefore) },
    replaceChild: { configurable: true, writable: true, value: boundaryReplaceChild },
    insertAdjacentElement: { configurable: true, writable: true, value: boundaryInsertAdjacentElement },
    append: { configurable: true, writable: true, value: makeMultiNodeInsertion(native.elementAppend) },
    prepend: { configurable: true, writable: true, value: makeMultiNodeInsertion(native.elementPrepend) },
    replaceChildren: {
      configurable: true,
      writable: true,
      value: makeMultiNodeInsertion(native.elementReplaceChildren)
    },
    replaceWith: { configurable: true, writable: true, value: makeMultiNodeInsertion(native.elementReplaceWith) },
    insertAdjacentHTML: {
      configurable: true,
      writable: true,
      value: function boundaryInsertAdjacentHTML(position, text) {
        const result = native.insertAdjacentHTML.call(this, position, text);
        const lowercasePosition = String(position).toLowerCase();
        stampTree(
          lowercasePosition === "afterbegin" || lowercasePosition === "beforeend" ? this : this.parentNode ?? this
        );
        return result;
      }
    },
    cloneNode: {
      configurable: true,
      writable: true,
      value: function boundaryCloneNode(deep) {
        const clone = native.cloneNode.call(this, deep);
        stampTree(clone);
        return clone;
      }
    },
    ownerDocument: {
      configurable: true,
      enumerable: true,
      get() {
        return isInFragmentDom(this) ? iframeDocument : native.ownerDocument.call(this);
      }
    },
    getRootNode: {
      configurable: true,
      writable: true,
      value: function boundaryGetRootNode(getRootNodeOptions) {
        const plainRoot = native.getRootNode.call(this);
        if (plainRoot === shadowRoot) {
          return iframeDocument;
        }
        return getRootNodeOptions ? native.getRootNode.call(this, getRootNodeOptions) : plainRoot;
      }
    },
    ...makeHtmlParsingOverrides(native.elementInnerHTML)
  };
  function stampNode(node) {
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    if (stampedNodes.has(node)) return;
    const proto = Object.getPrototypeOf(node);
    if (proto === null || stampedProtoSet.has(proto)) {
      stampedNodes.add(node);
      return;
    }
    let stampedProto = stampedProtos.get(proto);
    if (!stampedProto) {
      stampedProto = Object.create(proto, elementOverrides);
      stampedProtos.set(proto, stampedProto);
      stampedProtoSet.add(stampedProto);
    }
    Object.setPrototypeOf(node, stampedProto);
    stampedNodes.add(node);
  }
  function stampTree(root) {
    if (root.nodeType === Node.ELEMENT_NODE) {
      stampNode(root);
    } else if (root.nodeType !== Node.DOCUMENT_FRAGMENT_NODE) {
      return;
    }
    root.querySelectorAll("*").forEach(stampNode);
  }
  Object.defineProperties(shadowRoot, {
    appendChild: { configurable: true, writable: true, value: makeSingleNodeInsertion(native.appendChild) },
    insertBefore: { configurable: true, writable: true, value: makeSingleNodeInsertion(native.insertBefore) },
    replaceChild: { configurable: true, writable: true, value: boundaryReplaceChild },
    append: { configurable: true, writable: true, value: makeMultiNodeInsertion(native.fragmentAppend) },
    prepend: { configurable: true, writable: true, value: makeMultiNodeInsertion(native.fragmentPrepend) },
    replaceChildren: {
      configurable: true,
      writable: true,
      value: makeMultiNodeInsertion(native.fragmentReplaceChildren)
    },
    ...makeHtmlParsingOverrides(native.shadowRootInnerHTML)
  });
  stampTree(wfDocumentElement);
  const observer = new MutationObserver((records) => {
    for (const record of records) {
      for (const addedNode of record.addedNodes) {
        if (addedNode.nodeType !== Node.ELEMENT_NODE) continue;
        const addedElement = addedNode;
        if (!stampedNodes.has(addedElement)) {
          stampTree(addedElement);
        }
        activateInertScriptsAndLinks(addedElement);
      }
    }
  });
  function activateInertScriptsAndLinks(root) {
    const inertSelector = 'script[type="inert"],link[rel="inert-preload"],link[rel="inert-prefetch"],link[rel="inert-modulepreload"]';
    const candidates = [];
    if (root.matches(inertSelector)) {
      candidates.push(root);
    }
    candidates.push(...root.querySelectorAll(inertSelector));
    for (const candidate of candidates) {
      if (candidate instanceof HTMLLinkElement) {
        executeInertPreloadLink(candidate, iframeDocument);
      } else {
        if (!candidate.src && !candidate.textContent) {
          continue;
        }
        removeBornInertShadowing(candidate);
        restoreScriptType(candidate);
        executeInertScript(candidate, iframeDocument);
      }
    }
  }
  observer.observe(shadowRoot, { childList: true, subtree: true });
  abortSignal.addEventListener("abort", () => observer.disconnect());
  return {
    stampNode,
    stampTree,
    disconnect: () => observer.disconnect()
  };
}
const hostNavigationSubscribers = /* @__PURE__ */ new Set();
let fragmentNavigationInProgress = false;
let suppressDuplicateDetections = false;
const navigationBus = {
  /** Subscribes to host-initiated navigations. Returns an unsubscribe function. */
  subscribe(subscriber) {
    hostNavigationSubscribers.add(subscriber);
    return () => hostNavigationSubscribers.delete(subscriber);
  },
  /**
   * Applies a fragment-initiated history mutation, suppressing the automatic host navigation
   * sources for its (synchronous) duration so the mutation isn't re-reported as a host navigation.
   */
  withFragmentNavigation(applyNavigation) {
    fragmentNavigationInProgress = true;
    try {
      return applyNavigation();
    } finally {
      fragmentNavigationInProgress = false;
    }
  },
  /**
   * Reports a host-initiated navigation (from an adapter or an automatic source).
   *
   * The first detection is delivered to fragments synchronously (fragments must observe the new
   * location before the host performs any follow-up history operations — delayed delivery can
   * cancel pending history traversals in some browsers). Further detections of the same navigation
   * by other sources — e.g. the Navigation API firing synchronously during `pushState` plus the
   * host router calling the `onHostNavigation` notify callback right after — are swallowed until
   * the current microtask queue drains.
   */
  hostNavigationDetected() {
    if (fragmentNavigationInProgress || suppressDuplicateDetections) return;
    suppressDuplicateDetections = true;
    queueMicrotask(() => {
      suppressDuplicateDetections = false;
    });
    hostNavigationSubscribers.forEach((subscriber) => subscriber());
  }
};
let hostNavigationSourcesInstalled = false;
function ensureHostNavigationSources() {
  if (hostNavigationSourcesInstalled) return;
  hostNavigationSourcesInstalled = true;
  const { onHostNavigation } = getWebFragmentsConfig();
  onHostNavigation == null ? void 0 : onHostNavigation(() => navigationBus.hostNavigationDetected());
  const navigation = window.navigation;
  if (navigation == null ? void 0 : navigation.addEventListener) {
    navigation.addEventListener("currententrychange", (event) => {
      if ((event == null ? void 0 : event.navigationType) === "traverse") return;
      navigationBus.hostNavigationDetected();
    });
  }
}
function initializeIFrameContext(iframe, reframedShadowRoot, wfDocumentElement, boundNavigation) {
  assert(
    iframe.contentWindow !== null && iframe.contentDocument !== null,
    "attempted to patch iframe before it was ready"
  );
  const iframeWindow = iframe.contentWindow;
  const iframeDocument = iframe.contentDocument;
  if ((iframeWindow == null ? void 0 : iframeWindow.location.origin) === "null" && (iframeWindow == null ? void 0 : iframeWindow.location.protocol) === "about:") {
    return;
  }
  const mainDocument = reframedShadowRoot.host.ownerDocument;
  const mainWindow = mainDocument.defaultView;
  const fragmentAbortController = new AbortController();
  iframeWindow.addEventListener("unload", () => fragmentAbortController.abort());
  const strictIsolation = getWebFragmentsConfig().hostIsolation === "strict";
  const fragmentBoundary = strictIsolation ? createFragmentBoundary({
    iframeDocument,
    shadowRoot: reframedShadowRoot,
    wfDocumentElement,
    abortSignal: fragmentAbortController.signal
  }) : void 0;
  const globalConstructors = Object.entries(Object.getOwnPropertyDescriptors(iframeWindow)).flatMap(
    ([property, descriptor]) => /^[A-Z]/.test(property) && typeof descriptor.value === "function" ? descriptor.value : []
  );
  function hasInstance(instance) {
    const parentContextConstructor = mainWindow[this.name];
    return Function.prototype[Symbol.hasInstance].call(this, instance) || typeof parentContextConstructor === "function" && instance instanceof parentContextConstructor;
  }
  globalConstructors.forEach((constructor) => {
    try {
      Object.defineProperty(constructor, Symbol.hasInstance, {
        value: hasInstance
      });
    } catch (e) {
      console.warn(
        `WebFragments: failed to patch \`${constructor.name}[Symbol.hasInstance]\`
A browser extension might be interfering with the browser APIs...
Some application functionality may not work as expected!`,
        "\nError:",
        e,
        `
Descriptor:`,
        Object.getOwnPropertyDescriptor(constructor, Symbol.hasInstance)
      );
    }
  });
  iframeWindow.IntersectionObserver = mainWindow.IntersectionObserver;
  iframeWindow.MutationObserver = mainWindow.MutationObserver;
  iframeWindow.ResizeObserver = mainWindow.ResizeObserver;
  iframeWindow.CSSStyleSheet = mainWindow.CSSStyleSheet;
  iframeWindow.matchMedia = mainWindow.matchMedia.bind(mainWindow);
  Object.defineProperty(iframeWindow, "navigator", {
    set: void 0,
    get: () => mainWindow.navigator,
    configurable: true,
    enumerable: true
  });
  const originalDispatchEvent = iframeWindow.dispatchEvent.bind(iframeWindow);
  iframeWindow.dispatchEvent = function reframedDispatchEvent(event) {
    if (iframeEvents.includes(event == null ? void 0 : event.type)) {
      return originalDispatchEvent(event);
    } else {
      return reframedShadowRoot.dispatchEvent(event);
    }
  };
  const windowSizeProperties = ["innerHeight", "innerWidth", "outerHeight", "outerWidth", "visualViewport"];
  for (const windowSizeProperty of windowSizeProperties) {
    Object.defineProperty(iframeWindow, windowSizeProperty, {
      get: function reframedWindowSizeGetter() {
        return mainWindow[windowSizeProperty];
      }
    });
  }
  class SyntheticPopStateEvent extends PopStateEvent {
  }
  if (boundNavigation) {
    setInternalReference(iframeWindow, "history");
    const historyProxy = new Proxy(mainWindow.history, {
      get(target, property, receiver) {
        var _a;
        if (typeof ((_a = Object.getOwnPropertyDescriptor(History.prototype, property)) == null ? void 0 : _a.value) === "function") {
          return function(...args) {
            const applyNavigation = () => Reflect.apply(History.prototype[property], this === receiver ? target : this, args);
            const result = strictIsolation ? navigationBus.withFragmentNavigation(applyNavigation) : applyNavigation();
            mainWindow.dispatchEvent(new SyntheticPopStateEvent("popstate"));
            return result;
          };
        }
        return Reflect.get(target, property, target);
      },
      set(target, property, receiver) {
        return Reflect.set(target, property, receiver);
      }
    });
    Object.defineProperties(iframeWindow, {
      history: {
        get() {
          return historyProxy;
        }
      }
    });
  } else {
    const standaloneHistoryStack = [
      { state: iframeWindow.history.state, title: iframeDocument.title, url: iframeWindow.location.href }
    ];
    let standaloneHistoryCursor = 0;
    Object.defineProperties(iframeWindow.history, {
      pushState: {
        value: function reframedStandalonePushState(state, title, url) {
          if (standaloneHistoryCursor !== standaloneHistoryStack.length - 1) {
            standaloneHistoryStack.splice(standaloneHistoryCursor + 1);
          }
          standaloneHistoryStack.push({ state, title, url: url ?? null });
          standaloneHistoryCursor++;
          iframeWindow.history.replaceState(state, title, url);
        }
      },
      back: {
        value: function reframedStandaloneBack() {
          if (standaloneHistoryCursor === 0) return;
          standaloneHistoryCursor--;
          let { state, title, url } = standaloneHistoryStack[standaloneHistoryCursor];
          iframeWindow.history.replaceState(state, title, url);
        }
      },
      forward: {
        value: function reframedStandaloneForward() {
          if (standaloneHistoryCursor === standaloneHistoryStack.length - 1) return;
          standaloneHistoryCursor++;
          let { state, title, url } = standaloneHistoryStack[standaloneHistoryCursor];
          iframeWindow.history.replaceState(state, title, url);
        }
      },
      length: {
        get() {
          return standaloneHistoryStack.length;
        }
      }
    });
  }
  if (boundNavigation) {
    const handleNavigate = (e) => {
      getInternalReference(iframeWindow, "history").replaceState(window.history.state, "", window.location.href);
      if (e instanceof SyntheticPopStateEvent) {
        return;
      }
      iframeWindow.dispatchEvent(new PopStateEvent("popstate", e instanceof PopStateEvent ? e : void 0));
    };
    if (strictIsolation) {
      const unsubscribe = navigationBus.subscribe(() => handleNavigate(new Event("wf:host-navigation")));
      fragmentAbortController.signal.addEventListener("abort", unsubscribe);
      ensureHostNavigationSources();
    } else {
      window.addEventListener("reframed:navigate", handleNavigate, {
        signal: fragmentAbortController.signal
      });
    }
    window.addEventListener("popstate", handleNavigate, {
      signal: fragmentAbortController.signal
    });
  }
  setInternalReference(iframeDocument, "body");
  const getUnpatchedIframeDocumentCurrentScript = Object.getOwnPropertyDescriptor(
    Object.getPrototypeOf(Object.getPrototypeOf(iframeDocument)),
    "currentScript"
  ).get.bind(iframeDocument);
  installDocumentFacade(
    iframeDocument,
    createDocumentOverrides({
      iframeDocument,
      mainDocument,
      wfDocumentElement,
      reframedShadowRoot,
      boundNavigation,
      getIframeDocumentReadyState: () => reframedShadowRoot[reframedMetadataSymbol].iframeDocumentReadyState,
      // grab the currently executing script in the iframe, and map it to its clone in the main document
      getCurrentScript: () => execToInertScriptMap.get(getUnpatchedIframeDocumentCurrentScript()),
      boundary: fragmentBoundary ? {
        stampNode: fragmentBoundary.stampNode,
        makeScriptBornInert
      } : void 0
    })
  );
  const iframeEvents = ["load", "popstate", "beforeunload", "unload"];
  const iframeTargetToReframedTarget = (target) => {
    switch (target) {
      case iframeWindow:
        return reframedShadowRoot;
      case iframeDocument:
        return wfDocumentElement;
      default:
        return target;
    }
  };
  const mainTargetToReframedTarget = (target) => {
    switch (target) {
      case mainWindow:
        return iframeWindow;
      case mainDocument:
        return iframeDocument;
      case mainDocument.documentElement:
        return iframeDocument.documentElement;
      case mainDocument.body:
        return iframeDocument.body;
      default:
        console.warn("reframed events: Unknown main context target: ", target);
        return target;
    }
  };
  const reframedTargetToMainTarget = (target) => {
    switch (target) {
      case reframedShadowRoot:
        return mainWindow;
      case wfDocumentElement:
        return mainDocument;
      case iframeDocument.documentElement:
        return mainDocument.documentElement;
      case iframeDocument.body:
        return mainDocument.body;
      default:
        console.warn("reframed events: Unknown reframed context target: ", target);
        return target;
    }
  };
  const appToReframedListenerMap = /* @__PURE__ */ new WeakMap();
  const reframedAddEventListener = new Proxy(iframeWindow.EventTarget.prototype.addEventListener, {
    apply(originalAddEventListener, originalListenerTarget, argumentsList) {
      const [eventName, appListenerOrObject, optionsOrCapture] = argumentsList;
      if (!appListenerOrObject) return;
      if (!originalListenerTarget) {
        originalListenerTarget = iframeWindow;
      }
      if (iframeEvents.includes(eventName) && originalListenerTarget === iframeWindow) {
        originalAddEventListener.call(iframeWindow, eventName, appListenerOrObject, optionsOrCapture);
        return;
      }
      const options = typeof optionsOrCapture === "boolean" ? { capture: optionsOrCapture } : typeof optionsOrCapture === "object" ? optionsOrCapture ?? {} : {};
      if (!("passive" in options) && (eventName === "mousewheel" || eventName === "touchstart" || eventName === "touchmove" || eventName === "wheel") && (originalListenerTarget === iframeWindow || originalListenerTarget === iframeDocument || originalListenerTarget === iframeDocument.documentElement || originalListenerTarget === iframeDocument.body)) {
        options.passive = true;
      }
      const appListener = typeof appListenerOrObject === "object" ? appListenerOrObject == null ? void 0 : appListenerOrObject.handleEvent : appListenerOrObject;
      if (!appListener) {
        Reflect.apply(originalAddEventListener, originalListenerTarget, argumentsList);
        return;
      }
      let { reframedListener, mainProxyListener } = appToReframedListenerMap.get(appListener) ?? {};
      if (!reframedListener || !mainProxyListener) {
        reframedListener = function reframedListener2(event) {
          const originalEventProps = {
            target: event.target,
            currentTarget: event.currentTarget,
            // TODO(perf): could we defer the composedPath() call until we actually need it
            composedPath: event.composedPath()
          };
          let reframedComposedPath = [...originalEventProps.composedPath];
          if (reframedComposedPath.length === 1 && reframedComposedPath[0] === reframedShadowRoot) {
            reframedComposedPath = [iframeWindow];
          } else {
            reframedComposedPath.splice(
              // remove wfDocumentElement and everything above it
              originalEventProps.composedPath.indexOf(wfDocumentElement),
              Infinity,
              // and add the iframeDocument and iframeWindow to the list
              iframeDocument,
              iframeWindow
            );
          }
          const originalEventPrototype = Object.getPrototypeOf(event);
          const eventPatch = Object.create(originalEventPrototype, {
            currentTarget: {
              get() {
                return originalListenerTarget;
              }
            },
            composedPath: {
              value: () => {
                return reframedComposedPath;
              }
            },
            target: {
              get() {
                return originalEventProps.target === reframedShadowRoot ? iframeWindow : originalEventProps.target;
              }
            }
          });
          if (event instanceof UIEvent) {
            Object.defineProperty(eventPatch, "view", {
              get() {
                return iframeWindow;
              }
            });
          }
          Object.setPrototypeOf(event, eventPatch);
          try {
            appListener.call(originalListenerTarget, event);
          } finally {
            Object.setPrototypeOf(event, originalEventPrototype);
          }
        };
        mainProxyListener = function reframedProxyListener(event) {
          if (event.target !== mainWindow && event.target !== mainDocument && event.target !== mainDocument.documentElement && event.target !== mainDocument.body) {
            return;
          }
          const originalEventProps = {
            target: event.target,
            currentTarget: event.currentTarget
          };
          const reframedComposedPath = event.composedPath().map(mainTargetToReframedTarget);
          const originalEventPrototype = Object.getPrototypeOf(event);
          const eventPatch = Object.create(originalEventPrototype, {
            currentTarget: {
              get() {
                return originalListenerTarget;
              }
            },
            target: {
              get() {
                return mainTargetToReframedTarget(originalEventProps.target);
              }
            },
            composedPath: {
              value: () => {
                return reframedComposedPath;
              }
            }
          });
          if (event instanceof UIEvent) {
            Object.defineProperty(eventPatch, "view", {
              get() {
                return iframeWindow;
              }
            });
          }
          Object.setPrototypeOf(event, eventPatch);
          try {
            appListener.call(originalListenerTarget, event);
          } finally {
            Object.setPrototypeOf(event, originalEventPrototype);
          }
        };
        appToReframedListenerMap.set(appListener, {
          reframedListener,
          mainProxyListener
        });
      }
      const reframedListenerTarget = iframeTargetToReframedTarget(originalListenerTarget);
      const modifiedArgumentsList = [eventName, reframedListener, options];
      Reflect.apply(originalAddEventListener, reframedListenerTarget, modifiedArgumentsList);
      if (eventName === "DOMContentLoaded" || eventName === "readystatechange") {
        return;
      }
      const mainProxyListenerTarget = reframedTargetToMainTarget(reframedListenerTarget);
      const mainProxyListenerAbortSignal = AbortSignal.any(
        [fragmentAbortController.signal, options == null ? void 0 : options.signal].filter((signal) => signal != null)
      );
      const mainProxyListenerOptions = {
        ...options,
        signal: mainProxyListenerAbortSignal
      };
      mainProxyListenerTarget.addEventListener(eventName, mainProxyListener, mainProxyListenerOptions);
    }
  });
  const reframedRemoveEventListener = new Proxy(iframeWindow.EventTarget.prototype.removeEventListener, {
    apply(originalRemoveEventListener, originalListenerTarget, argumentsList) {
      const [eventName, appListenerOrObject, optionsOrCapture] = argumentsList;
      if (!appListenerOrObject) return;
      if (!originalListenerTarget) {
        originalListenerTarget = iframeWindow;
      }
      if (iframeEvents.includes(eventName) && originalListenerTarget === iframeWindow) {
        originalRemoveEventListener.call(iframeWindow, eventName, appListenerOrObject, optionsOrCapture);
        return;
      }
      const appListener = typeof appListenerOrObject === "object" ? appListenerOrObject == null ? void 0 : appListenerOrObject.handleEvent : appListenerOrObject;
      if (!appListener) {
        Reflect.apply(originalRemoveEventListener, originalListenerTarget, argumentsList);
        return;
      }
      const reframedListenerTarget = iframeTargetToReframedTarget(originalListenerTarget);
      const reframedListeners = appToReframedListenerMap.get(appListener);
      if (!reframedListeners) {
        Reflect.apply(originalRemoveEventListener, originalListenerTarget, argumentsList);
        return;
      }
      const { reframedListener, mainProxyListener } = reframedListeners;
      const modifiedArgumentsList = [eventName, reframedListener, optionsOrCapture];
      Reflect.apply(originalRemoveEventListener, reframedListenerTarget, modifiedArgumentsList);
      mainWindow.removeEventListener(eventName, mainProxyListener, optionsOrCapture);
    }
  });
  iframeWindow.addEventListener = iframeDocument.addEventListener = reframedAddEventListener;
  iframeWindow.removeEventListener = iframeDocument.removeEventListener = reframedRemoveEventListener;
}
const reframedReferencesSymbol = Symbol("reframed:references");
function setInternalReference(target, key) {
  target[reframedReferencesSymbol] ?? (target[reframedReferencesSymbol] = {});
  target[reframedReferencesSymbol][key] = Reflect.get(target, key);
}
function getInternalReference(target, key) {
  const references = target[reframedReferencesSymbol];
  if (!references || references[key] === void 0) {
    throw new Error(`Attempted to access internal reference "${String(key)}" before it was set.`);
  }
  return references[key];
}
function initializeMainContext(patchHistory) {
  if (!(reframedInitializedSymbol in window)) {
    Object.assign(window, { [reframedInitializedSymbol]: true });
    monkeyPatchDOMInsertionMethods();
    monkeyPatchMiscNodeMethods();
  }
  if (patchHistory && !(reframedInitializedHistoryPatchSymbol in window)) {
    Object.assign(window, { [reframedInitializedHistoryPatchSymbol]: true });
    monkeyPatchHistoryAPI();
  }
}
const reframedInitializedSymbol = Symbol("reframed:initialized");
const reframedInitializedHistoryPatchSymbol = Symbol("reframed:initializedHistoryPatch");
const unpatchedNodeProto = {
  appendChild: Node.prototype.appendChild,
  insertBefore: Node.prototype.insertBefore,
  replaceChild: Node.prototype.replaceChild,
  getRootNode: Node.prototype.getRootNode
};
const unpatchedElementProto = {
  after: Element.prototype.after,
  append: Element.prototype.append,
  prepend: Element.prototype.prepend,
  replaceChildren: Element.prototype.replaceChildren,
  replaceWith: Element.prototype.replaceWith,
  insertAdjacentElement: Element.prototype.insertAdjacentElement
};
function getIframeDocumentIfWithinReframedDom(node, includeShadowRoot = true) {
  var _a;
  const root = unpatchedNodeProto.getRootNode.call(node);
  if (root === node && !includeShadowRoot) {
    return void 0;
  }
  return ((_a = root == null ? void 0 : root[reframedMetadataSymbol]) == null ? void 0 : _a.iframe.contentDocument) ?? void 0;
}
function monkeyPatchDOMInsertionMethods() {
  Node.prototype.appendChild = function appendChild(childNode) {
    const doInsertTheNode = () => unpatchedNodeProto.appendChild.apply(this, arguments);
    const iframeDocument = getIframeDocumentIfWithinReframedDom(this);
    return reframedDomInsertion(childNode, doInsertTheNode, iframeDocument);
  };
  Node.prototype.insertBefore = function insertBefore(childNode) {
    const doInsertTheNode = () => unpatchedNodeProto.insertBefore.apply(this, arguments);
    const iframeDocument = getIframeDocumentIfWithinReframedDom(this);
    return reframedDomInsertion(childNode, doInsertTheNode, iframeDocument);
  };
  Node.prototype.replaceChild = function replaceChild(childNode, oldChildNode) {
    const doInsertTheNode = () => unpatchedNodeProto.replaceChild.apply(this, arguments);
    const iframeDocument = getIframeDocumentIfWithinReframedDom(this);
    reframedDomInsertion(childNode, doInsertTheNode, iframeDocument);
    return oldChildNode;
  };
  Element.prototype.insertAdjacentElement = function after(where, element) {
    const doInsertTheNode = () => unpatchedElementProto.insertAdjacentElement.apply(this, arguments);
    const iframeDocument = getIframeDocumentIfWithinReframedDom(this);
    return reframedDomInsertion(element, doInsertTheNode, iframeDocument);
  };
  ["append", "prepend", "replaceChildren", "replaceWith"].forEach((elementInsertionMethod) => {
    Element.prototype[elementInsertionMethod] = function patchedElementInsertion(...nodes) {
      const iframeDocument = getIframeDocumentIfWithinReframedDom(this);
      reframedMultiNodeDomInsertion(
        nodes,
        () => unpatchedElementProto[elementInsertionMethod].apply(this, arguments),
        iframeDocument
      );
    };
  });
}
function monkeyPatchMiscNodeMethods() {
  const _Node__ownerDocument = Object.getOwnPropertyDescriptor(Node.prototype, "ownerDocument").get;
  Object.defineProperty(Node.prototype, "ownerDocument", {
    configurable: true,
    enumerable: true,
    get() {
      const iframeDocument = getIframeDocumentIfWithinReframedDom(this, false);
      if (iframeDocument) {
        return iframeDocument;
      }
      return _Node__ownerDocument.call(this);
    }
  });
  const _Node_getRootNode = Node.prototype.getRootNode;
  Node.prototype.getRootNode = function getRootNode(options) {
    const realRoot = _Node_getRootNode.call(this);
    const iframeDocument = getIframeDocumentIfWithinReframedDom(realRoot);
    if (iframeDocument) {
      return iframeDocument;
    }
    return !options ? realRoot : _Node_getRootNode.call(this, options);
  };
}
function monkeyPatchHistoryAPI() {
  const historyMethods = ["pushState", "replaceState", "back", "forward", "go"];
  historyMethods.forEach((historyMethod) => {
    const originalFn = window.history[historyMethod];
    Object.defineProperty(window.history, historyMethod, {
      // TODO: come up with a better workaround that a no-op setter that doesn't break Qwik.
      // QwikCity tries to monkey-patch `pushState` and `replaceState` which results in a runtime error:
      //   TypeError: Cannot set property pushState of #<History> which only has a getter
      // https://github.com/QwikDev/qwik/blob/3c5e5a7614c3f64cbf89f1304dd59609053eddf0/packages/qwik-city/runtime/src/spa-init.ts#L127-L135
      set: () => {
      },
      get: () => {
        return function reframedHistoryGetter() {
          Reflect.apply(originalFn, window.history, arguments);
          window.dispatchEvent(new CustomEvent("reframed:navigate"));
        };
      },
      configurable: true
    });
  });
}
class WebFragmentError extends Error {
}
function reframed(reframedSrc, options) {
  if (getWebFragmentsConfig().hostIsolation === "legacy") {
    initializeMainContext(options.bound);
  }
  const wfDocumentElement = options.wfDocumentElement;
  const fragmentSrcUrl = new URL(reframedSrc, document.baseURI);
  const sameOriginFragment = fragmentSrcUrl.origin === location.origin;
  const iframe = document.createElement("iframe");
  iframe.hidden = true;
  iframe.src = sameOriginFragment ? `/__wf/frag/${encodeURIComponent(options.name)}${fragmentSrcUrl.pathname}${fragmentSrcUrl.search}` : reframedSrc;
  iframe.name = `wf:${options.name}`;
  document.body.appendChild(iframe);
  const reframeMetadata = {
    iframeDocumentReadyState: "loading",
    iframe
  };
  const reframedShadowRoot = Object.assign(options.shadowRoot, {
    [reframedMetadataSymbol]: reframeMetadata
  });
  let { promise: iframeReady, resolve: resolveIframeReady } = Promise.withResolvers();
  let alreadyLoaded = false;
  let pendingHardNavigationHref = null;
  iframe.addEventListener("load", () => {
    var _a, _b, _c;
    if (alreadyLoaded) {
      if (options.bound) {
        if (pendingHardNavigationHref) {
          location.href = pendingHardNavigationHref;
        } else {
          pendingHardNavigationHref = iframe.contentWindow.location.href;
          iframe.contentWindow.location.href = location.href;
        }
      } else {
        console.warn("unbound fragment reload detected, clearing fragment content!");
        reframedShadowRoot.innerHTML = "";
      }
      return;
    }
    alreadyLoaded = true;
    if (!(((_a = iframe.contentDocument) == null ? void 0 : _a.title) === "Web Fragments: reframed" || // TODO: remove in version 0.9 or later (but before 1.0)
    ((_b = iframe.contentDocument) == null ? void 0 : _b.title) === "")) {
      throw new WebFragmentError(
        `Reframed IFrame init error!
IFrame loaded unexpected content for ${iframe.src}!
Expected document title to be "Web Fragments: reframed" but was "${(_c = iframe.contentDocument) == null ? void 0 : _c.title}"
Ensure that the Web Fragment gateway contains a fragment registration with fragmentId "${options.name}", and that the gateway and web-fragments client come from the same package version.` + (!iframe.contentDocument ? '\nAdditionally, ensure that the iframe response is not delivered with the "X-Frame-Options" response header set to "deny".' : "")
      );
    }
    if (sameOriginFragment) {
      iframe.contentWindow.history.replaceState(null, "", fragmentSrcUrl.pathname + fragmentSrcUrl.search);
    }
    initializeIFrameContext(iframe, reframedShadowRoot, wfDocumentElement, options.bound);
    resolveIframeReady(iframe);
  });
  let reframingDone;
  if (options.pierced) {
    reframingDone = reframeFromTarget(reframedShadowRoot, iframeReady);
  } else {
    reframingDone = reframeWithFetch(reframedSrc, options, iframeReady);
  }
  const ready = reframingDone.then(async () => {
    reframedShadowRoot[reframedMetadataSymbol].iframeDocumentReadyState = "interactive";
    wfDocumentElement.dispatchEvent(
      new Event("readystatechange", {
        bubbles: false,
        cancelable: false
      })
    );
    wfDocumentElement.dispatchEvent(
      new Event("DOMContentLoaded", {
        bubbles: true,
        cancelable: false
      })
    );
    await allImagesLoaded(wfDocumentElement);
    setTimeout(() => {
      var _a;
      reframedShadowRoot[reframedMetadataSymbol].iframeDocumentReadyState = "complete";
      wfDocumentElement.dispatchEvent(
        new Event("readystatechange", {
          bubbles: false,
          cancelable: false
        })
      );
      (_a = iframe.contentWindow) == null ? void 0 : _a.dispatchEvent(
        new Event("load", {
          bubbles: false,
          cancelable: false
        })
      );
    });
  });
  return {
    iframe,
    ready
  };
}
async function reframeWithFetch(reframedSrc, options, iframeReady) {
  const reframedHtmlResponse = await fetch(reframedSrc, {
    headers: { accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8", ...options.headers }
  });
  const reframedHtmlStream = reframedHtmlResponse.status === 200 ? reframedHtmlResponse.body : stringToStream(
    `error fetching ${reframedSrc} (HTTP Status = ${reframedHtmlResponse.status})<hr>${await reframedHtmlResponse.text()}`
  );
  const { promise, resolve } = Promise.withResolvers();
  iframeReady.then(() => {
    reframedHtmlStream.pipeThrough(new TextDecoderStream()).pipeTo(new WritableDOMStream(options.wfDocumentElement)).finally(() => {
      resolve();
    });
  });
  return promise;
}
async function reframeFromTarget(source, iframeReady) {
  const { promise, resolve } = Promise.withResolvers();
  iframeReady.then((iframe) => {
    executeScriptsInPiercedFragment(source, iframe);
    resolve();
  });
  return promise;
}
const stringToStream = (str) => {
  return new ReadableStream({
    start(controller) {
      controller.enqueue(new TextEncoder().encode(str));
      controller.close();
    }
  });
};
const reframedMetadataSymbol = Symbol("reframed:metadata");
function allImagesLoaded(wfDocumentElement) {
  const images = wfDocumentElement.querySelectorAll("img");
  if (images.length === 0) {
    return Promise.resolve();
  }
  const imagePromises = [...images].map((image) => {
    return new Promise((resolve) => {
      if (image.complete) {
        resolve();
      } else {
        image.addEventListener("load", () => resolve());
        image.addEventListener("error", () => resolve());
      }
    });
  });
  return Promise.all(imagePromises).then(() => {
  });
}
class WebFragmentHost extends HTMLElement {
  constructor() {
    super(...arguments);
    __privateAdd(this, _WebFragmentHost_instances);
    __privateAdd(this, _iframe);
    __privateAdd(this, _ready);
    __publicField(this, "isInitialized", false);
    __publicField(this, "isPortaling", false);
  }
  async connectedCallback() {
    if (!this.isInitialized) {
      this.isInitialized = true;
      const fragmentId = this.getAttribute("fragment-id");
      const fragmentSrc = this.getAttribute("src") ? this.getAttribute("src") : null;
      const locationSrc = location.pathname + location.search;
      if (!fragmentId) {
        throw new Error("The <web-fragment-host> is missing fragment-id attribute!");
      }
      const pierced = this.shadowRoot !== null;
      let wfDocumentElement;
      let reframedShadowRoot;
      if (!pierced) {
        wfDocumentElement = document.createElement("wf-document");
        reframedShadowRoot = this.attachShadow({ mode: "open" });
        const wfStyleSheet = document.createElement("style");
        wfStyleSheet.textContent = "wf-document, wf-html, wf-body { display: block; }wf-head { display: none;}";
        reframedShadowRoot.appendChild(wfStyleSheet);
        reframedShadowRoot.appendChild(wfDocumentElement);
      } else {
        reframedShadowRoot = this.shadowRoot;
        wfDocumentElement = reframedShadowRoot.querySelector("wf-document");
        if (!wfDocumentElement) {
          throw new Error(`Can't find <wf-document> in the shadow root of <web-fragment-host>!`);
        }
      }
      const { iframe, ready } = reframed(fragmentSrc ?? locationSrc, {
        pierced,
        shadowRoot: reframedShadowRoot,
        wfDocumentElement,
        headers: {
          "X-Web-Fragment-Id": fragmentId,
          // TODO: rename to X-Web-Fragment-Mode
          "x-fragment-mode": "embedded"
        },
        bound: !fragmentSrc,
        name: fragmentId
      });
      __privateSet(this, _iframe, iframe);
      __privateSet(this, _ready, ready);
    }
  }
  async disconnectedCallback() {
    if (this.isPortaling) {
      this.isPortaling = false;
      return;
    }
    if (__privateGet(this, _iframe)) {
      __privateGet(this, _iframe).remove();
      __privateSet(this, _iframe, void 0);
    }
  }
  async connectedMoveCallback() {
    if (this.isPortaling) {
      this.isPortaling = false;
      return;
    }
  }
  async portalHost(targetShadowRoot) {
    var _a;
    await __privateGet(this, _ready);
    const cleanupStyleSheetsAfterPortaling = __privateMethod(this, _WebFragmentHost_instances, preserveStylesheets_fn).call(this);
    if (targetShadowRoot.moveBefore) {
      this.isPortaling = true;
      targetShadowRoot.moveBefore(this, null);
      cleanupStyleSheetsAfterPortaling();
      this.removeAttribute("data-piercing");
      return;
    }
    __privateMethod(this, _WebFragmentHost_instances, neutralizeScriptTags_fn).call(this);
    const activeElement = (_a = this.shadowRoot) == null ? void 0 : _a.activeElement;
    const selectionRange = __privateMethod(this, _WebFragmentHost_instances, getSelectionRange_fn).call(this);
    this.isPortaling = true;
    targetShadowRoot.replaceChildren(this);
    cleanupStyleSheetsAfterPortaling();
    if (activeElement) {
      activeElement.focus();
    }
    if (selectionRange) {
      __privateMethod(this, _WebFragmentHost_instances, setSelectionRange_fn).call(this, selectionRange);
    }
    __privateMethod(this, _WebFragmentHost_instances, restoreScriptTags_fn).call(this);
    this.removeAttribute("data-piercing");
  }
}
_iframe = new WeakMap();
_ready = new WeakMap();
_WebFragmentHost_instances = new WeakSet();
// A best-effort attempt at avoiding a FOUC.
//
// Teleporting the web-fragment-host into the web-fragment requires removing then re-inserting the node from the document,
// which causes the browser to perform all of the steps for node removal and insertion respectively,
// namely unloading styles and (potentially asynchronously) reloading them. We can mostly mitigate the FOUC
// by copying all of the loaded style rules into Constructed Stylesheets and attaching them to the shadow root
// so they're synchronously available.
//
// There are major caveats with with this approach, however. Constructed Stylesheets don't allow `@import` rules,
// and cross-origin imported stylesheets don't allow introspection of their CSS rules, so these aren't copyable.
// Secondly, `adoptedStylesheets` take precedence over normal stylesheets so we have the potential to overshadow
// style rules that get added after we've preserved the existing styles.
//
// Until we have the ability to perform atomic move operations in the DOM (https://github.com/whatwg/dom/issues/1255)
// this is probably the best way we can deal with the FOUC.
preserveStylesheets_fn = function() {
  const clonedInlineSheets = [];
  const clonedExternalSheets = [];
  const sheetToOwnerNodeMap = /* @__PURE__ */ new Map();
  for (const originalSheet of this.shadowRoot.styleSheets) {
    const clonedSheet = new CSSStyleSheet({
      media: originalSheet.media.mediaText,
      disabled: originalSheet.disabled
    });
    for (const rule of originalSheet.cssRules) {
      if (!(rule instanceof CSSImportRule)) {
        try {
          clonedSheet.insertRule(rule.cssText, clonedSheet.cssRules.length);
        } catch (e) {
          if (e.name !== "SecurityError") {
            console.debug(e);
          }
        }
      }
    }
    redirectSheetMutations(originalSheet, clonedSheet);
    if (originalSheet.ownerNode instanceof HTMLStyleElement) {
      clonedInlineSheets.push(clonedSheet);
    } else if (originalSheet.ownerNode instanceof HTMLLinkElement) {
      clonedExternalSheets.push(clonedSheet);
    }
    assert(
      originalSheet.ownerNode instanceof HTMLStyleElement || originalSheet.ownerNode instanceof HTMLLinkElement,
      "Expected sheet.ownerNode to be a style or link element"
    );
    sheetToOwnerNodeMap.set(clonedSheet, originalSheet.ownerNode);
  }
  this.shadowRoot.adoptedStyleSheets = [...clonedExternalSheets, ...this.shadowRoot.adoptedStyleSheets];
  return function restoreStyles() {
    for (const inlineSheet of clonedInlineSheets) {
      const ownerNode = sheetToOwnerNodeMap.get(inlineSheet);
      const newInlineSheet = ownerNode.sheet;
      for (const rule of inlineSheet.cssRules) {
        newInlineSheet.insertRule(rule.cssText, newInlineSheet.cssRules.length);
      }
      redirectSheetMutations(inlineSheet, newInlineSheet);
    }
    for (const externalSheet of clonedExternalSheets) {
      const ownerNode = sheetToOwnerNodeMap.get(externalSheet);
      const observer = new PerformanceObserver((list) => {
        list.getEntries().forEach((entry) => {
          if (entry.name === ownerNode.href) {
            while (externalSheet.cssRules.length > 0) {
              externalSheet.deleteRule(0);
            }
            observer.disconnect();
          }
        });
      });
      observer.observe({ type: "resource" });
    }
  };
};
neutralizeScriptTags_fn = function() {
  const scripts = [...this.shadowRoot.querySelectorAll("script")];
  scripts.forEach((script) => {
    const type = script.getAttribute("type");
    type && script.setAttribute("data-script-type", type);
    script.setAttribute("type", "inert");
  });
};
restoreScriptTags_fn = function() {
  const scripts = [...this.shadowRoot.querySelectorAll("script")];
  scripts.forEach((script) => {
    script.removeAttribute("type");
    const originalType = script.getAttribute("data-script-type");
    originalType && script.setAttribute("type", originalType);
    script.removeAttribute("data-script-type");
  });
};
// Make a best-effort attempt at capturing selection state.
// Note that ShadowRoot.getSelection() is only supported in Chromium browsers.
// Also, Selection.getRangeAt() has unspecified behavior for selections that
// span across shadow root boundaries. We can utilize
// https://developer.mozilla.org/en-US/docs/Web/API/Selection/getComposedRanges
// to help with this once it gets more browser support.
getSelectionRange_fn = function() {
  var _a;
  try {
    return (_a = this.shadowRoot.getSelection()) == null ? void 0 : _a.getRangeAt(0);
  } catch {
    return null;
  }
};
setSelectionRange_fn = function(range) {
  try {
    const selection = this.shadowRoot.getSelection();
    selection == null ? void 0 : selection.removeAllRanges();
    selection == null ? void 0 : selection.addRange(range);
  } catch {
  }
};
function redirectSheetMutations(source, target) {
  for (const prop of ["insertRule", "deleteRule", "replace", "replaceSync", "addRule", "deleteRule"]) {
    source[prop] = function reframedStyleSheetMutator() {
      return target[prop].apply(target, arguments);
    };
  }
  Object.defineProperties(source, {
    cssRules: {
      get() {
        return target.cssRules;
      }
    },
    rules: {
      get() {
        return target.rules;
      }
    }
  });
}
class WebFragment extends HTMLElement {
  async connectedCallback() {
    var _a, _b;
    const fragmentId = this.getAttribute("fragment-id");
    const fragmentSrc = this.getAttribute("src");
    let settledFragmentHost = null;
    if (!fragmentId) {
      throw new Error("The <web-fragment> is missing fragment-id attribute!");
    }
    if (this.shadowRoot) {
      assert(this.shadowRoot.firstElementChild !== null, `<web-fragment> contains a shadowroot but no children!`);
      assert(
        this.shadowRoot.firstElementChild.getAttribute("fragment-id") === fragmentId,
        `<web-fragment> contains a <web-fragment-host> with mismatched fragment-id!`
      );
      settledFragmentHost = this.shadowRoot.firstElementChild;
    } else {
      this.attachShadow({ mode: "open" });
    }
    const blockSheet = new CSSStyleSheet();
    blockSheet.insertRule(":host { display: block; }");
    (_a = this.shadowRoot) == null ? void 0 : _a.adoptedStyleSheets.push(blockSheet);
    if (settledFragmentHost) {
      return;
    }
    const piercedWebFragmentHost = document.querySelector(
      `web-fragment-host[fragment-id="${fragmentId}"]`
    );
    if (piercedWebFragmentHost) {
      piercedWebFragmentHost.portalHost(this.shadowRoot);
    } else {
      const fragmentHost = document.createElement("web-fragment-host");
      fragmentHost.setAttribute("fragment-id", fragmentId);
      if (fragmentSrc) {
        fragmentHost.setAttribute("src", fragmentSrc);
      }
      (_b = this.shadowRoot) == null ? void 0 : _b.appendChild(fragmentHost);
    }
  }
}
function initializeWebFragments(options) {
  setWebFragmentsConfig(options);
  if (!window.customElements.get("web-fragment")) {
    window.customElements.define("web-fragment", WebFragment);
    window.customElements.define("web-fragment-host", WebFragmentHost);
  }
}
export {
  WebFragment,
  WebFragmentHost,
  initializeWebFragments
};
//# sourceMappingURL=elements.js.map
