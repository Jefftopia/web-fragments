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
var _i, _n, _t, _e, _s, _l, _o, _d, _p, _g, _C_instances, r_fn, R_fn, b_fn, u_fn, m_fn, a_fn, P_fn, E_fn, S_fn, O_fn, k_fn, x_fn, h_fn, f_fn, T_fn, A_fn, y_fn, w_fn, c_fn, C_fn, _a, _i2, _n2, _t2, _e2, _s2, _l2, _b, _piercingStyles, _warnedUnregisteredFragmentIds, _FragmentGateway_instances, warnUnregisteredFragmentIdOnce_fn;
import { HTMLRewriter } from "htmlrewriter";
function lexer(str) {
  var tokens = [];
  var i = 0;
  while (i < str.length) {
    var char = str[i];
    if (char === "*" || char === "+" || char === "?") {
      tokens.push({ type: "MODIFIER", index: i, value: str[i++] });
      continue;
    }
    if (char === "\\") {
      tokens.push({ type: "ESCAPED_CHAR", index: i++, value: str[i++] });
      continue;
    }
    if (char === "{") {
      tokens.push({ type: "OPEN", index: i, value: str[i++] });
      continue;
    }
    if (char === "}") {
      tokens.push({ type: "CLOSE", index: i, value: str[i++] });
      continue;
    }
    if (char === ":") {
      var name = "";
      var j2 = i + 1;
      while (j2 < str.length) {
        var code = str.charCodeAt(j2);
        if (
          // `0-9`
          code >= 48 && code <= 57 || // `A-Z`
          code >= 65 && code <= 90 || // `a-z`
          code >= 97 && code <= 122 || // `_`
          code === 95
        ) {
          name += str[j2++];
          continue;
        }
        break;
      }
      if (!name)
        throw new TypeError("Missing parameter name at ".concat(i));
      tokens.push({ type: "NAME", index: i, value: name });
      i = j2;
      continue;
    }
    if (char === "(") {
      var count = 1;
      var pattern = "";
      var j2 = i + 1;
      if (str[j2] === "?") {
        throw new TypeError('Pattern cannot start with "?" at '.concat(j2));
      }
      while (j2 < str.length) {
        if (str[j2] === "\\") {
          pattern += str[j2++] + str[j2++];
          continue;
        }
        if (str[j2] === ")") {
          count--;
          if (count === 0) {
            j2++;
            break;
          }
        } else if (str[j2] === "(") {
          count++;
          if (str[j2 + 1] !== "?") {
            throw new TypeError("Capturing groups are not allowed at ".concat(j2));
          }
        }
        pattern += str[j2++];
      }
      if (count)
        throw new TypeError("Unbalanced pattern at ".concat(i));
      if (!pattern)
        throw new TypeError("Missing pattern at ".concat(i));
      tokens.push({ type: "PATTERN", index: i, value: pattern });
      i = j2;
      continue;
    }
    tokens.push({ type: "CHAR", index: i, value: str[i++] });
  }
  tokens.push({ type: "END", index: i, value: "" });
  return tokens;
}
function parse(str, options) {
  if (options === void 0) {
    options = {};
  }
  var tokens = lexer(str);
  var _a2 = options.prefixes, prefixes = _a2 === void 0 ? "./" : _a2;
  var defaultPattern = "[^".concat(escapeString(options.delimiter || "/#?"), "]+?");
  var result = [];
  var key = 0;
  var i = 0;
  var path = "";
  var tryConsume = function(type) {
    if (i < tokens.length && tokens[i].type === type)
      return tokens[i++].value;
  };
  var mustConsume = function(type) {
    var value2 = tryConsume(type);
    if (value2 !== void 0)
      return value2;
    var _a3 = tokens[i], nextType = _a3.type, index = _a3.index;
    throw new TypeError("Unexpected ".concat(nextType, " at ").concat(index, ", expected ").concat(type));
  };
  var consumeText = function() {
    var result2 = "";
    var value2;
    while (value2 = tryConsume("CHAR") || tryConsume("ESCAPED_CHAR")) {
      result2 += value2;
    }
    return result2;
  };
  while (i < tokens.length) {
    var char = tryConsume("CHAR");
    var name = tryConsume("NAME");
    var pattern = tryConsume("PATTERN");
    if (name || pattern) {
      var prefix = char || "";
      if (prefixes.indexOf(prefix) === -1) {
        path += prefix;
        prefix = "";
      }
      if (path) {
        result.push(path);
        path = "";
      }
      result.push({
        name: name || key++,
        prefix,
        suffix: "",
        pattern: pattern || defaultPattern,
        modifier: tryConsume("MODIFIER") || ""
      });
      continue;
    }
    var value = char || tryConsume("ESCAPED_CHAR");
    if (value) {
      path += value;
      continue;
    }
    if (path) {
      result.push(path);
      path = "";
    }
    var open = tryConsume("OPEN");
    if (open) {
      var prefix = consumeText();
      var name_1 = tryConsume("NAME") || "";
      var pattern_1 = tryConsume("PATTERN") || "";
      var suffix = consumeText();
      mustConsume("CLOSE");
      result.push({
        name: name_1 || (pattern_1 ? key++ : ""),
        pattern: name_1 && !pattern_1 ? defaultPattern : pattern_1,
        prefix,
        suffix,
        modifier: tryConsume("MODIFIER") || ""
      });
      continue;
    }
    mustConsume("END");
  }
  return result;
}
function match(str, options) {
  var keys = [];
  var re2 = pathToRegexp(str, keys, options);
  return regexpToFunction(re2, keys, options);
}
function regexpToFunction(re2, keys, options) {
  if (options === void 0) {
    options = {};
  }
  var _a2 = options.decode, decode = _a2 === void 0 ? function(x2) {
    return x2;
  } : _a2;
  return function(pathname) {
    var m = re2.exec(pathname);
    if (!m)
      return false;
    var path = m[0], index = m.index;
    var params = /* @__PURE__ */ Object.create(null);
    var _loop_1 = function(i2) {
      if (m[i2] === void 0)
        return "continue";
      var key = keys[i2 - 1];
      if (key.modifier === "*" || key.modifier === "+") {
        params[key.name] = m[i2].split(key.prefix + key.suffix).map(function(value) {
          return decode(value, key);
        });
      } else {
        params[key.name] = decode(m[i2], key);
      }
    };
    for (var i = 1; i < m.length; i++) {
      _loop_1(i);
    }
    return { path, index, params };
  };
}
function escapeString(str) {
  return str.replace(/([.+*?=^!:${}()[\]|/\\])/g, "\\$1");
}
function flags(options) {
  return options && options.sensitive ? "" : "i";
}
function regexpToRegexp(path, keys) {
  if (!keys)
    return path;
  var groupsRegex = /\((?:\?<(.*?)>)?(?!\?)/g;
  var index = 0;
  var execResult = groupsRegex.exec(path.source);
  while (execResult) {
    keys.push({
      // Use parenthesized substring match if available, index otherwise
      name: execResult[1] || index++,
      prefix: "",
      suffix: "",
      modifier: "",
      pattern: ""
    });
    execResult = groupsRegex.exec(path.source);
  }
  return path;
}
function arrayToRegexp(paths, keys, options) {
  var parts = paths.map(function(path) {
    return pathToRegexp(path, keys, options).source;
  });
  return new RegExp("(?:".concat(parts.join("|"), ")"), flags(options));
}
function stringToRegexp(path, keys, options) {
  return tokensToRegexp(parse(path, options), keys, options);
}
function tokensToRegexp(tokens, keys, options) {
  if (options === void 0) {
    options = {};
  }
  var _a2 = options.strict, strict = _a2 === void 0 ? false : _a2, _b2 = options.start, start = _b2 === void 0 ? true : _b2, _c = options.end, end = _c === void 0 ? true : _c, _d2 = options.encode, encode = _d2 === void 0 ? function(x2) {
    return x2;
  } : _d2, _e3 = options.delimiter, delimiter = _e3 === void 0 ? "/#?" : _e3, _f = options.endsWith, endsWith = _f === void 0 ? "" : _f;
  var endsWithRe = "[".concat(escapeString(endsWith), "]|$");
  var delimiterRe = "[".concat(escapeString(delimiter), "]");
  var route = start ? "^" : "";
  for (var _i3 = 0, tokens_1 = tokens; _i3 < tokens_1.length; _i3++) {
    var token = tokens_1[_i3];
    if (typeof token === "string") {
      route += escapeString(encode(token));
    } else {
      var prefix = escapeString(encode(token.prefix));
      var suffix = escapeString(encode(token.suffix));
      if (token.pattern) {
        if (keys)
          keys.push(token);
        if (prefix || suffix) {
          if (token.modifier === "+" || token.modifier === "*") {
            var mod = token.modifier === "*" ? "?" : "";
            route += "(?:".concat(prefix, "((?:").concat(token.pattern, ")(?:").concat(suffix).concat(prefix, "(?:").concat(token.pattern, "))*)").concat(suffix, ")").concat(mod);
          } else {
            route += "(?:".concat(prefix, "(").concat(token.pattern, ")").concat(suffix, ")").concat(token.modifier);
          }
        } else {
          if (token.modifier === "+" || token.modifier === "*") {
            route += "((?:".concat(token.pattern, ")").concat(token.modifier, ")");
          } else {
            route += "(".concat(token.pattern, ")").concat(token.modifier);
          }
        }
      } else {
        route += "(?:".concat(prefix).concat(suffix, ")").concat(token.modifier);
      }
    }
  }
  if (end) {
    if (!strict)
      route += "".concat(delimiterRe, "?");
    route += !options.endsWith ? "$" : "(?=".concat(endsWithRe, ")");
  } else {
    var endToken = tokens[tokens.length - 1];
    var isEndDelimited = typeof endToken === "string" ? delimiterRe.indexOf(endToken[endToken.length - 1]) > -1 : endToken === void 0;
    if (!strict) {
      route += "(?:".concat(delimiterRe, "(?=").concat(endsWithRe, "))?");
    }
    if (!isEndDelimited) {
      route += "(?=".concat(delimiterRe, "|").concat(endsWithRe, ")");
    }
  }
  return new RegExp(route, flags(options));
}
function pathToRegexp(path, keys, options) {
  if (path instanceof RegExp)
    return regexpToRegexp(path, keys);
  if (Array.isArray(path))
    return arrayToRegexp(path, keys, options);
  return stringToRegexp(path, keys, options);
}
var Pe = Object.defineProperty;
var a = (e, t) => Pe(e, "name", { value: t, configurable: true });
var P = class {
  constructor(t, r, n, c, l, f) {
    __publicField(this, "type", 3);
    __publicField(this, "name", "");
    __publicField(this, "prefix", "");
    __publicField(this, "value", "");
    __publicField(this, "suffix", "");
    __publicField(this, "modifier", 3);
    this.type = t, this.name = r, this.prefix = n, this.value = c, this.suffix = l, this.modifier = f;
  }
  hasCustomName() {
    return this.name !== "" && typeof this.name != "number";
  }
};
a(P, "Part");
var Re = /[$_\p{ID_Start}]/u, Ee = /[$_\u200C\u200D\p{ID_Continue}]/u, v = ".*";
function Oe(e, t) {
  return (t ? /^[\x00-\xFF]*$/ : /^[\x00-\x7F]*$/).test(e);
}
a(Oe, "isASCII");
function D(e, t = false) {
  let r = [], n = 0;
  for (; n < e.length; ) {
    let c = e[n], l = a(function(f) {
      if (!t) throw new TypeError(f);
      r.push({ type: "INVALID_CHAR", index: n, value: e[n++] });
    }, "ErrorOrInvalid");
    if (c === "*") {
      r.push({ type: "ASTERISK", index: n, value: e[n++] });
      continue;
    }
    if (c === "+" || c === "?") {
      r.push({ type: "OTHER_MODIFIER", index: n, value: e[n++] });
      continue;
    }
    if (c === "\\") {
      r.push({ type: "ESCAPED_CHAR", index: n++, value: e[n++] });
      continue;
    }
    if (c === "{") {
      r.push({ type: "OPEN", index: n, value: e[n++] });
      continue;
    }
    if (c === "}") {
      r.push({ type: "CLOSE", index: n, value: e[n++] });
      continue;
    }
    if (c === ":") {
      let f = "", s = n + 1;
      for (; s < e.length; ) {
        let i = e.substr(s, 1);
        if (s === n + 1 && Re.test(i) || s !== n + 1 && Ee.test(i)) {
          f += e[s++];
          continue;
        }
        break;
      }
      if (!f) {
        l(`Missing parameter name at ${n}`);
        continue;
      }
      r.push({ type: "NAME", index: n, value: f }), n = s;
      continue;
    }
    if (c === "(") {
      let f = 1, s = "", i = n + 1, o = false;
      if (e[i] === "?") {
        l(`Pattern cannot start with "?" at ${i}`);
        continue;
      }
      for (; i < e.length; ) {
        if (!Oe(e[i], false)) {
          l(`Invalid character '${e[i]}' at ${i}.`), o = true;
          break;
        }
        if (e[i] === "\\") {
          s += e[i++] + e[i++];
          continue;
        }
        if (e[i] === ")") {
          if (f--, f === 0) {
            i++;
            break;
          }
        } else if (e[i] === "(" && (f++, e[i + 1] !== "?")) {
          l(`Capturing groups are not allowed at ${i}`), o = true;
          break;
        }
        s += e[i++];
      }
      if (o) continue;
      if (f) {
        l(`Unbalanced pattern at ${n}`);
        continue;
      }
      if (!s) {
        l(`Missing pattern at ${n}`);
        continue;
      }
      r.push({ type: "REGEX", index: n, value: s }), n = i;
      continue;
    }
    r.push({ type: "CHAR", index: n, value: e[n++] });
  }
  return r.push({ type: "END", index: n, value: "" }), r;
}
a(D, "lexer");
function F(e, t = {}) {
  let r = D(e);
  t.delimiter ?? (t.delimiter = "/#?"), t.prefixes ?? (t.prefixes = "./");
  let n = `[^${x(t.delimiter)}]+?`, c = [], l = 0, f = 0, i = /* @__PURE__ */ new Set(), o = a((u) => {
    if (f < r.length && r[f].type === u) return r[f++].value;
  }, "tryConsume"), h = a(() => o("OTHER_MODIFIER") ?? o("ASTERISK"), "tryConsumeModifier"), p = a((u) => {
    let d = o(u);
    if (d !== void 0) return d;
    let { type: g, index: y } = r[f];
    throw new TypeError(`Unexpected ${g} at ${y}, expected ${u}`);
  }, "mustConsume"), A = a(() => {
    let u = "", d;
    for (; d = o("CHAR") ?? o("ESCAPED_CHAR"); ) u += d;
    return u;
  }, "consumeText"), xe = a((u) => u, "DefaultEncodePart"), N = t.encodePart || xe, H = "", $ = a((u) => {
    H += u;
  }, "appendToPendingFixedValue"), M = a(() => {
    H.length && (c.push(new P(3, "", "", N(H), "", 3)), H = "");
  }, "maybeAddPartFromPendingFixedValue"), X = a((u, d, g, y, Z) => {
    let m = 3;
    switch (Z) {
      case "?":
        m = 1;
        break;
      case "*":
        m = 0;
        break;
      case "+":
        m = 2;
        break;
    }
    if (!d && !g && m === 3) {
      $(u);
      return;
    }
    if (M(), !d && !g) {
      if (!u) return;
      c.push(new P(3, "", "", N(u), "", m));
      return;
    }
    let S;
    g ? g === "*" ? S = v : S = g : S = n;
    let k = 2;
    S === n ? (k = 1, S = "") : S === v && (k = 0, S = "");
    let E;
    if (d ? E = d : g && (E = l++), i.has(E)) throw new TypeError(`Duplicate name '${E}'.`);
    i.add(E), c.push(new P(k, E, N(u), S, N(y), m));
  }, "addPart");
  for (; f < r.length; ) {
    let u = o("CHAR"), d = o("NAME"), g = o("REGEX");
    if (!d && !g && (g = o("ASTERISK")), d || g) {
      let m = u ?? "";
      t.prefixes.indexOf(m) === -1 && ($(m), m = ""), M();
      let S = h();
      X(m, d, g, "", S);
      continue;
    }
    let y = u ?? o("ESCAPED_CHAR");
    if (y) {
      $(y);
      continue;
    }
    if (o("OPEN")) {
      let m = A(), S = o("NAME"), k = o("REGEX");
      !S && !k && (k = o("ASTERISK"));
      let E = A();
      p("CLOSE");
      let be = h();
      X(m, S, k, E, be);
      continue;
    }
    M(), p("END");
  }
  return c;
}
a(F, "parse");
function x(e) {
  return e.replace(/([.+*?^${}()[\]|/\\])/g, "\\$1");
}
a(x, "escapeString");
function B(e) {
  return e && e.ignoreCase ? "ui" : "u";
}
a(B, "flags");
function q(e, t, r) {
  return W(F(e, r), t, r);
}
a(q, "stringToRegexp");
function T(e) {
  switch (e) {
    case 0:
      return "*";
    case 1:
      return "?";
    case 2:
      return "+";
    case 3:
      return "";
  }
}
a(T, "modifierToString");
function W(e, t, r = {}) {
  r.delimiter ?? (r.delimiter = "/#?"), r.prefixes ?? (r.prefixes = "./"), r.sensitive ?? (r.sensitive = false), r.strict ?? (r.strict = false), r.end ?? (r.end = true), r.start ?? (r.start = true), r.endsWith = "";
  let n = r.start ? "^" : "";
  for (let s of e) {
    if (s.type === 3) {
      s.modifier === 3 ? n += x(s.value) : n += `(?:${x(s.value)})${T(s.modifier)}`;
      continue;
    }
    t && t.push(s.name);
    let i = `[^${x(r.delimiter)}]+?`, o = s.value;
    if (s.type === 1 ? o = i : s.type === 0 && (o = v), !s.prefix.length && !s.suffix.length) {
      s.modifier === 3 || s.modifier === 1 ? n += `(${o})${T(s.modifier)}` : n += `((?:${o})${T(s.modifier)})`;
      continue;
    }
    if (s.modifier === 3 || s.modifier === 1) {
      n += `(?:${x(s.prefix)}(${o})${x(s.suffix)})`, n += T(s.modifier);
      continue;
    }
    n += `(?:${x(s.prefix)}`, n += `((?:${o})(?:`, n += x(s.suffix), n += x(s.prefix), n += `(?:${o}))*)${x(s.suffix)})`, s.modifier === 0 && (n += "?");
  }
  let c = `[${x(r.endsWith)}]|$`, l = `[${x(r.delimiter)}]`;
  if (r.end) return r.strict || (n += `${l}?`), r.endsWith.length ? n += `(?=${c})` : n += "$", new RegExp(n, B(r));
  r.strict || (n += `(?:${l}(?=${c}))?`);
  let f = false;
  if (e.length) {
    let s = e[e.length - 1];
    s.type === 3 && s.modifier === 3 && (f = r.delimiter.indexOf(s) > -1);
  }
  return f || (n += `(?=${l}|${c})`), new RegExp(n, B(r));
}
a(W, "partsToRegexp");
var b = { delimiter: "", prefixes: "", sensitive: true, strict: true }, J = { delimiter: ".", prefixes: "", sensitive: true, strict: true }, Q = { delimiter: "/", prefixes: "/", sensitive: true, strict: true };
function ee(e, t) {
  return e.length ? e[0] === "/" ? true : !t || e.length < 2 ? false : (e[0] == "\\" || e[0] == "{") && e[1] == "/" : false;
}
a(ee, "isAbsolutePathname");
function te(e, t) {
  return e.startsWith(t) ? e.substring(t.length, e.length) : e;
}
a(te, "maybeStripPrefix");
function ke(e, t) {
  return e.endsWith(t) ? e.substr(0, e.length - t.length) : e;
}
a(ke, "maybeStripSuffix");
function _(e) {
  return !e || e.length < 2 ? false : e[0] === "[" || (e[0] === "\\" || e[0] === "{") && e[1] === "[";
}
a(_, "treatAsIPv6Hostname");
var re = ["ftp", "file", "http", "https", "ws", "wss"];
function U(e) {
  if (!e) return true;
  for (let t of re) if (e.test(t)) return true;
  return false;
}
a(U, "isSpecialScheme");
function ne(e, t) {
  if (e = te(e, "#"), t || e === "") return e;
  let r = new URL("https://example.com");
  return r.hash = e, r.hash ? r.hash.substring(1, r.hash.length) : "";
}
a(ne, "canonicalizeHash");
function se(e, t) {
  if (e = te(e, "?"), t || e === "") return e;
  let r = new URL("https://example.com");
  return r.search = e, r.search ? r.search.substring(1, r.search.length) : "";
}
a(se, "canonicalizeSearch");
function ie(e, t) {
  return t || e === "" ? e : _(e) ? K(e) : j(e);
}
a(ie, "canonicalizeHostname");
function ae(e, t) {
  if (t || e === "") return e;
  let r = new URL("https://example.com");
  return r.password = e, r.password;
}
a(ae, "canonicalizePassword");
function oe(e, t) {
  if (t || e === "") return e;
  let r = new URL("https://example.com");
  return r.username = e, r.username;
}
a(oe, "canonicalizeUsername");
function ce(e, t, r) {
  if (r || e === "") return e;
  if (t && !re.includes(t)) return new URL(`${t}:${e}`).pathname;
  let n = e[0] == "/";
  return e = new URL(n ? e : "/-" + e, "https://example.com").pathname, n || (e = e.substring(2, e.length)), e;
}
a(ce, "canonicalizePathname");
function le(e, t, r) {
  return z(t) === e && (e = ""), r || e === "" ? e : G(e);
}
a(le, "canonicalizePort");
function fe(e, t) {
  return e = ke(e, ":"), t || e === "" ? e : w(e);
}
a(fe, "canonicalizeProtocol");
function z(e) {
  switch (e) {
    case "ws":
    case "http":
      return "80";
    case "wws":
    case "https":
      return "443";
    case "ftp":
      return "21";
    default:
      return "";
  }
}
a(z, "defaultPortForProtocol");
function w(e) {
  if (e === "") return e;
  if (/^[-+.A-Za-z0-9]*$/.test(e)) return e.toLowerCase();
  throw new TypeError(`Invalid protocol '${e}'.`);
}
a(w, "protocolEncodeCallback");
function he(e) {
  if (e === "") return e;
  let t = new URL("https://example.com");
  return t.username = e, t.username;
}
a(he, "usernameEncodeCallback");
function ue(e) {
  if (e === "") return e;
  let t = new URL("https://example.com");
  return t.password = e, t.password;
}
a(ue, "passwordEncodeCallback");
function j(e) {
  if (e === "") return e;
  if (/[\t\n\r #%/:<>?@[\]^\\|]/g.test(e)) throw new TypeError(`Invalid hostname '${e}'`);
  let t = new URL("https://example.com");
  return t.hostname = e, t.hostname;
}
a(j, "hostnameEncodeCallback");
function K(e) {
  if (e === "") return e;
  if (/[^0-9a-fA-F[\]:]/g.test(e)) throw new TypeError(`Invalid IPv6 hostname '${e}'`);
  return e.toLowerCase();
}
a(K, "ipv6HostnameEncodeCallback");
function G(e) {
  if (e === "" || /^[0-9]*$/.test(e) && parseInt(e) <= 65535) return e;
  throw new TypeError(`Invalid port '${e}'.`);
}
a(G, "portEncodeCallback");
function de(e) {
  if (e === "") return e;
  let t = new URL("https://example.com");
  return t.pathname = e[0] !== "/" ? "/-" + e : e, e[0] !== "/" ? t.pathname.substring(2, t.pathname.length) : t.pathname;
}
a(de, "standardURLPathnameEncodeCallback");
function pe(e) {
  return e === "" ? e : new URL(`data:${e}`).pathname;
}
a(pe, "pathURLPathnameEncodeCallback");
function ge(e) {
  if (e === "") return e;
  let t = new URL("https://example.com");
  return t.search = e, t.search.substring(1, t.search.length);
}
a(ge, "searchEncodeCallback");
function me(e) {
  if (e === "") return e;
  let t = new URL("https://example.com");
  return t.hash = e, t.hash.substring(1, t.hash.length);
}
a(me, "hashEncodeCallback");
var C = (_a = class {
  constructor(t) {
    __privateAdd(this, _C_instances);
    __privateAdd(this, _i);
    __privateAdd(this, _n, []);
    __privateAdd(this, _t, {});
    __privateAdd(this, _e, 0);
    __privateAdd(this, _s, 1);
    __privateAdd(this, _l, 0);
    __privateAdd(this, _o, 0);
    __privateAdd(this, _d, 0);
    __privateAdd(this, _p, 0);
    __privateAdd(this, _g, false);
    __privateSet(this, _i, t);
  }
  get result() {
    return __privateGet(this, _t);
  }
  parse() {
    for (__privateSet(this, _n, D(__privateGet(this, _i), true)); __privateGet(this, _e) < __privateGet(this, _n).length; __privateSet(this, _e, __privateGet(this, _e) + __privateGet(this, _s))) {
      if (__privateSet(this, _s, 1), __privateGet(this, _n)[__privateGet(this, _e)].type === "END") {
        if (__privateGet(this, _o) === 0) {
          __privateMethod(this, _C_instances, b_fn).call(this), __privateMethod(this, _C_instances, f_fn).call(this) ? __privateMethod(this, _C_instances, r_fn).call(this, 9, 1) : __privateMethod(this, _C_instances, h_fn).call(this) ? __privateMethod(this, _C_instances, r_fn).call(this, 8, 1) : __privateMethod(this, _C_instances, r_fn).call(this, 7, 0);
          continue;
        } else if (__privateGet(this, _o) === 2) {
          __privateMethod(this, _C_instances, u_fn).call(this, 5);
          continue;
        }
        __privateMethod(this, _C_instances, r_fn).call(this, 10, 0);
        break;
      }
      if (__privateGet(this, _d) > 0) if (__privateMethod(this, _C_instances, A_fn).call(this)) __privateSet(this, _d, __privateGet(this, _d) - 1);
      else continue;
      if (__privateMethod(this, _C_instances, T_fn).call(this)) {
        __privateSet(this, _d, __privateGet(this, _d) + 1);
        continue;
      }
      switch (__privateGet(this, _o)) {
        case 0:
          __privateMethod(this, _C_instances, P_fn).call(this) && __privateMethod(this, _C_instances, u_fn).call(this, 1);
          break;
        case 1:
          if (__privateMethod(this, _C_instances, P_fn).call(this)) {
            __privateMethod(this, _C_instances, C_fn).call(this);
            let t = 7, r = 1;
            __privateMethod(this, _C_instances, E_fn).call(this) ? (t = 2, r = 3) : __privateGet(this, _g) && (t = 2), __privateMethod(this, _C_instances, r_fn).call(this, t, r);
          }
          break;
        case 2:
          __privateMethod(this, _C_instances, S_fn).call(this) ? __privateMethod(this, _C_instances, u_fn).call(this, 3) : (__privateMethod(this, _C_instances, x_fn).call(this) || __privateMethod(this, _C_instances, h_fn).call(this) || __privateMethod(this, _C_instances, f_fn).call(this)) && __privateMethod(this, _C_instances, u_fn).call(this, 5);
          break;
        case 3:
          __privateMethod(this, _C_instances, O_fn).call(this) ? __privateMethod(this, _C_instances, r_fn).call(this, 4, 1) : __privateMethod(this, _C_instances, S_fn).call(this) && __privateMethod(this, _C_instances, r_fn).call(this, 5, 1);
          break;
        case 4:
          __privateMethod(this, _C_instances, S_fn).call(this) && __privateMethod(this, _C_instances, r_fn).call(this, 5, 1);
          break;
        case 5:
          __privateMethod(this, _C_instances, y_fn).call(this) ? __privateSet(this, _p, __privateGet(this, _p) + 1) : __privateMethod(this, _C_instances, w_fn).call(this) && __privateSet(this, _p, __privateGet(this, _p) - 1), __privateMethod(this, _C_instances, k_fn).call(this) && !__privateGet(this, _p) ? __privateMethod(this, _C_instances, r_fn).call(this, 6, 1) : __privateMethod(this, _C_instances, x_fn).call(this) ? __privateMethod(this, _C_instances, r_fn).call(this, 7, 0) : __privateMethod(this, _C_instances, h_fn).call(this) ? __privateMethod(this, _C_instances, r_fn).call(this, 8, 1) : __privateMethod(this, _C_instances, f_fn).call(this) && __privateMethod(this, _C_instances, r_fn).call(this, 9, 1);
          break;
        case 6:
          __privateMethod(this, _C_instances, x_fn).call(this) ? __privateMethod(this, _C_instances, r_fn).call(this, 7, 0) : __privateMethod(this, _C_instances, h_fn).call(this) ? __privateMethod(this, _C_instances, r_fn).call(this, 8, 1) : __privateMethod(this, _C_instances, f_fn).call(this) && __privateMethod(this, _C_instances, r_fn).call(this, 9, 1);
          break;
        case 7:
          __privateMethod(this, _C_instances, h_fn).call(this) ? __privateMethod(this, _C_instances, r_fn).call(this, 8, 1) : __privateMethod(this, _C_instances, f_fn).call(this) && __privateMethod(this, _C_instances, r_fn).call(this, 9, 1);
          break;
        case 8:
          __privateMethod(this, _C_instances, f_fn).call(this) && __privateMethod(this, _C_instances, r_fn).call(this, 9, 1);
          break;
      }
    }
    __privateGet(this, _t).hostname !== void 0 && __privateGet(this, _t).port === void 0 && (__privateGet(this, _t).port = "");
  }
}, _i = new WeakMap(), _n = new WeakMap(), _t = new WeakMap(), _e = new WeakMap(), _s = new WeakMap(), _l = new WeakMap(), _o = new WeakMap(), _d = new WeakMap(), _p = new WeakMap(), _g = new WeakMap(), _C_instances = new WeakSet(), r_fn = function(t, r) {
  var _a2, _b2, _c;
  switch (__privateGet(this, _o)) {
    case 0:
      break;
    case 1:
      __privateGet(this, _t).protocol = __privateMethod(this, _C_instances, c_fn).call(this);
      break;
    case 2:
      break;
    case 3:
      __privateGet(this, _t).username = __privateMethod(this, _C_instances, c_fn).call(this);
      break;
    case 4:
      __privateGet(this, _t).password = __privateMethod(this, _C_instances, c_fn).call(this);
      break;
    case 5:
      __privateGet(this, _t).hostname = __privateMethod(this, _C_instances, c_fn).call(this);
      break;
    case 6:
      __privateGet(this, _t).port = __privateMethod(this, _C_instances, c_fn).call(this);
      break;
    case 7:
      __privateGet(this, _t).pathname = __privateMethod(this, _C_instances, c_fn).call(this);
      break;
    case 8:
      __privateGet(this, _t).search = __privateMethod(this, _C_instances, c_fn).call(this);
      break;
    case 9:
      __privateGet(this, _t).hash = __privateMethod(this, _C_instances, c_fn).call(this);
      break;
  }
  __privateGet(this, _o) !== 0 && t !== 10 && ([1, 2, 3, 4].includes(__privateGet(this, _o)) && [6, 7, 8, 9].includes(t) && ((_a2 = __privateGet(this, _t)).hostname ?? (_a2.hostname = "")), [1, 2, 3, 4, 5, 6].includes(__privateGet(this, _o)) && [8, 9].includes(t) && ((_b2 = __privateGet(this, _t)).pathname ?? (_b2.pathname = __privateGet(this, _g) ? "/" : "")), [1, 2, 3, 4, 5, 6, 7].includes(__privateGet(this, _o)) && t === 9 && ((_c = __privateGet(this, _t)).search ?? (_c.search = ""))), __privateMethod(this, _C_instances, R_fn).call(this, t, r);
}, R_fn = function(t, r) {
  __privateSet(this, _o, t), __privateSet(this, _l, __privateGet(this, _e) + r), __privateSet(this, _e, __privateGet(this, _e) + r), __privateSet(this, _s, 0);
}, b_fn = function() {
  __privateSet(this, _e, __privateGet(this, _l)), __privateSet(this, _s, 0);
}, u_fn = function(t) {
  __privateMethod(this, _C_instances, b_fn).call(this), __privateSet(this, _o, t);
}, m_fn = function(t) {
  return t < 0 && (t = __privateGet(this, _n).length - t), t < __privateGet(this, _n).length ? __privateGet(this, _n)[t] : __privateGet(this, _n)[__privateGet(this, _n).length - 1];
}, a_fn = function(t, r) {
  let n = __privateMethod(this, _C_instances, m_fn).call(this, t);
  return n.value === r && (n.type === "CHAR" || n.type === "ESCAPED_CHAR" || n.type === "INVALID_CHAR");
}, P_fn = function() {
  return __privateMethod(this, _C_instances, a_fn).call(this, __privateGet(this, _e), ":");
}, E_fn = function() {
  return __privateMethod(this, _C_instances, a_fn).call(this, __privateGet(this, _e) + 1, "/") && __privateMethod(this, _C_instances, a_fn).call(this, __privateGet(this, _e) + 2, "/");
}, S_fn = function() {
  return __privateMethod(this, _C_instances, a_fn).call(this, __privateGet(this, _e), "@");
}, O_fn = function() {
  return __privateMethod(this, _C_instances, a_fn).call(this, __privateGet(this, _e), ":");
}, k_fn = function() {
  return __privateMethod(this, _C_instances, a_fn).call(this, __privateGet(this, _e), ":");
}, x_fn = function() {
  return __privateMethod(this, _C_instances, a_fn).call(this, __privateGet(this, _e), "/");
}, h_fn = function() {
  if (__privateMethod(this, _C_instances, a_fn).call(this, __privateGet(this, _e), "?")) return true;
  if (__privateGet(this, _n)[__privateGet(this, _e)].value !== "?") return false;
  let t = __privateMethod(this, _C_instances, m_fn).call(this, __privateGet(this, _e) - 1);
  return t.type !== "NAME" && t.type !== "REGEX" && t.type !== "CLOSE" && t.type !== "ASTERISK";
}, f_fn = function() {
  return __privateMethod(this, _C_instances, a_fn).call(this, __privateGet(this, _e), "#");
}, T_fn = function() {
  return __privateGet(this, _n)[__privateGet(this, _e)].type == "OPEN";
}, A_fn = function() {
  return __privateGet(this, _n)[__privateGet(this, _e)].type == "CLOSE";
}, y_fn = function() {
  return __privateMethod(this, _C_instances, a_fn).call(this, __privateGet(this, _e), "[");
}, w_fn = function() {
  return __privateMethod(this, _C_instances, a_fn).call(this, __privateGet(this, _e), "]");
}, c_fn = function() {
  let t = __privateGet(this, _n)[__privateGet(this, _e)], r = __privateMethod(this, _C_instances, m_fn).call(this, __privateGet(this, _l)).index;
  return __privateGet(this, _i).substring(r, t.index);
}, C_fn = function() {
  let t = {};
  Object.assign(t, b), t.encodePart = w;
  let r = q(__privateMethod(this, _C_instances, c_fn).call(this), void 0, t);
  __privateSet(this, _g, U(r));
}, _a);
a(C, "Parser");
var V = ["protocol", "username", "password", "hostname", "port", "pathname", "search", "hash"], O = "*";
function Se(e, t) {
  if (typeof e != "string") throw new TypeError("parameter 1 is not of type 'string'.");
  let r = new URL(e, t);
  return { protocol: r.protocol.substring(0, r.protocol.length - 1), username: r.username, password: r.password, hostname: r.hostname, port: r.port, pathname: r.pathname, search: r.search !== "" ? r.search.substring(1, r.search.length) : void 0, hash: r.hash !== "" ? r.hash.substring(1, r.hash.length) : void 0 };
}
a(Se, "extractValues");
function R(e, t) {
  return t ? I(e) : e;
}
a(R, "processBaseURLString");
function L(e, t, r) {
  let n;
  if (typeof t.baseURL == "string") try {
    n = new URL(t.baseURL), t.protocol === void 0 && (e.protocol = R(n.protocol.substring(0, n.protocol.length - 1), r)), !r && t.protocol === void 0 && t.hostname === void 0 && t.port === void 0 && t.username === void 0 && (e.username = R(n.username, r)), !r && t.protocol === void 0 && t.hostname === void 0 && t.port === void 0 && t.username === void 0 && t.password === void 0 && (e.password = R(n.password, r)), t.protocol === void 0 && t.hostname === void 0 && (e.hostname = R(n.hostname, r)), t.protocol === void 0 && t.hostname === void 0 && t.port === void 0 && (e.port = R(n.port, r)), t.protocol === void 0 && t.hostname === void 0 && t.port === void 0 && t.pathname === void 0 && (e.pathname = R(n.pathname, r)), t.protocol === void 0 && t.hostname === void 0 && t.port === void 0 && t.pathname === void 0 && t.search === void 0 && (e.search = R(n.search.substring(1, n.search.length), r)), t.protocol === void 0 && t.hostname === void 0 && t.port === void 0 && t.pathname === void 0 && t.search === void 0 && t.hash === void 0 && (e.hash = R(n.hash.substring(1, n.hash.length), r));
  } catch {
    throw new TypeError(`invalid baseURL '${t.baseURL}'.`);
  }
  if (typeof t.protocol == "string" && (e.protocol = fe(t.protocol, r)), typeof t.username == "string" && (e.username = oe(t.username, r)), typeof t.password == "string" && (e.password = ae(t.password, r)), typeof t.hostname == "string" && (e.hostname = ie(t.hostname, r)), typeof t.port == "string" && (e.port = le(t.port, e.protocol, r)), typeof t.pathname == "string") {
    if (e.pathname = t.pathname, n && !ee(e.pathname, r)) {
      let c = n.pathname.lastIndexOf("/");
      c >= 0 && (e.pathname = R(n.pathname.substring(0, c + 1), r) + e.pathname);
    }
    e.pathname = ce(e.pathname, e.protocol, r);
  }
  return typeof t.search == "string" && (e.search = se(t.search, r)), typeof t.hash == "string" && (e.hash = ne(t.hash, r)), e;
}
a(L, "applyInit");
function I(e) {
  return e.replace(/([+*?:{}()\\])/g, "\\$1");
}
a(I, "escapePatternString");
function Te(e) {
  return e.replace(/([.+*?^${}()[\]|/\\])/g, "\\$1");
}
a(Te, "escapeRegexpString");
function Ae(e, t) {
  t.delimiter ?? (t.delimiter = "/#?"), t.prefixes ?? (t.prefixes = "./"), t.sensitive ?? (t.sensitive = false), t.strict ?? (t.strict = false), t.end ?? (t.end = true), t.start ?? (t.start = true), t.endsWith = "";
  let r = ".*", n = `[^${Te(t.delimiter)}]+?`, c = /[$_\u200C\u200D\p{ID_Continue}]/u, l = "";
  for (let f = 0; f < e.length; ++f) {
    let s = e[f];
    if (s.type === 3) {
      if (s.modifier === 3) {
        l += I(s.value);
        continue;
      }
      l += `{${I(s.value)}}${T(s.modifier)}`;
      continue;
    }
    let i = s.hasCustomName(), o = !!s.suffix.length || !!s.prefix.length && (s.prefix.length !== 1 || !t.prefixes.includes(s.prefix)), h = f > 0 ? e[f - 1] : null, p = f < e.length - 1 ? e[f + 1] : null;
    if (!o && i && s.type === 1 && s.modifier === 3 && p && !p.prefix.length && !p.suffix.length) if (p.type === 3) {
      let A = p.value.length > 0 ? p.value[0] : "";
      o = c.test(A);
    } else o = !p.hasCustomName();
    if (!o && !s.prefix.length && h && h.type === 3) {
      let A = h.value[h.value.length - 1];
      o = t.prefixes.includes(A);
    }
    o && (l += "{"), l += I(s.prefix), i && (l += `:${s.name}`), s.type === 2 ? l += `(${s.value})` : s.type === 1 ? i || (l += `(${n})`) : s.type === 0 && (!i && (!h || h.type === 3 || h.modifier !== 3 || o || s.prefix !== "") ? l += "*" : l += `(${r})`), s.type === 1 && i && s.suffix.length && c.test(s.suffix[0]) && (l += "\\"), l += I(s.suffix), o && (l += "}"), s.modifier !== 3 && (l += T(s.modifier));
  }
  return l;
}
a(Ae, "partsToPattern");
var Y = (_b = class {
  constructor(t = {}, r, n) {
    __privateAdd(this, _i2);
    __privateAdd(this, _n2, {});
    __privateAdd(this, _t2, {});
    __privateAdd(this, _e2, {});
    __privateAdd(this, _s2, {});
    __privateAdd(this, _l2, false);
    try {
      let c;
      if (typeof r == "string" ? c = r : n = r, typeof t == "string") {
        let i = new C(t);
        if (i.parse(), t = i.result, c === void 0 && typeof t.protocol != "string") throw new TypeError("A base URL must be provided for a relative constructor string.");
        t.baseURL = c;
      } else {
        if (!t || typeof t != "object") throw new TypeError("parameter 1 is not of type 'string' and cannot convert to dictionary.");
        if (c) throw new TypeError("parameter 1 is not of type 'string'.");
      }
      typeof n > "u" && (n = { ignoreCase: false });
      let l = { ignoreCase: n.ignoreCase === true }, f = { pathname: O, protocol: O, username: O, password: O, hostname: O, port: O, search: O, hash: O };
      __privateSet(this, _i2, L(f, t, true)), z(__privateGet(this, _i2).protocol) === __privateGet(this, _i2).port && (__privateGet(this, _i2).port = "");
      let s;
      for (s of V) {
        if (!(s in __privateGet(this, _i2))) continue;
        let i = {}, o = __privateGet(this, _i2)[s];
        switch (__privateGet(this, _t2)[s] = [], s) {
          case "protocol":
            Object.assign(i, b), i.encodePart = w;
            break;
          case "username":
            Object.assign(i, b), i.encodePart = he;
            break;
          case "password":
            Object.assign(i, b), i.encodePart = ue;
            break;
          case "hostname":
            Object.assign(i, J), _(o) ? i.encodePart = K : i.encodePart = j;
            break;
          case "port":
            Object.assign(i, b), i.encodePart = G;
            break;
          case "pathname":
            U(__privateGet(this, _n2).protocol) ? (Object.assign(i, Q, l), i.encodePart = de) : (Object.assign(i, b, l), i.encodePart = pe);
            break;
          case "search":
            Object.assign(i, b, l), i.encodePart = ge;
            break;
          case "hash":
            Object.assign(i, b, l), i.encodePart = me;
            break;
        }
        try {
          __privateGet(this, _s2)[s] = F(o, i), __privateGet(this, _n2)[s] = W(__privateGet(this, _s2)[s], __privateGet(this, _t2)[s], i), __privateGet(this, _e2)[s] = Ae(__privateGet(this, _s2)[s], i), __privateSet(this, _l2, __privateGet(this, _l2) || __privateGet(this, _s2)[s].some((h) => h.type === 2));
        } catch {
          throw new TypeError(`invalid ${s} pattern '${__privateGet(this, _i2)[s]}'.`);
        }
      }
    } catch (c) {
      throw new TypeError(`Failed to construct 'URLPattern': ${c.message}`);
    }
  }
  get [Symbol.toStringTag]() {
    return "URLPattern";
  }
  test(t = {}, r) {
    let n = { pathname: "", protocol: "", username: "", password: "", hostname: "", port: "", search: "", hash: "" };
    if (typeof t != "string" && r) throw new TypeError("parameter 1 is not of type 'string'.");
    if (typeof t > "u") return false;
    try {
      typeof t == "object" ? n = L(n, t, false) : n = L(n, Se(t, r), false);
    } catch {
      return false;
    }
    let c;
    for (c of V) if (!__privateGet(this, _n2)[c].exec(n[c])) return false;
    return true;
  }
  exec(t = {}, r) {
    let n = { pathname: "", protocol: "", username: "", password: "", hostname: "", port: "", search: "", hash: "" };
    if (typeof t != "string" && r) throw new TypeError("parameter 1 is not of type 'string'.");
    if (typeof t > "u") return;
    try {
      typeof t == "object" ? n = L(n, t, false) : n = L(n, Se(t, r), false);
    } catch {
      return null;
    }
    let c = {};
    r ? c.inputs = [t, r] : c.inputs = [t];
    let l;
    for (l of V) {
      let f = __privateGet(this, _n2)[l].exec(n[l]);
      if (!f) return null;
      let s = {};
      for (let [i, o] of __privateGet(this, _t2)[l].entries()) if (typeof o == "string" || typeof o == "number") {
        let h = f[i + 1];
        s[o] = h;
      }
      c[l] = { input: n[l] ?? "", groups: s };
    }
    return c;
  }
  static compareComponent(t, r, n) {
    let c = a((i, o) => {
      for (let h of ["type", "modifier", "prefix", "value", "suffix"]) {
        if (i[h] < o[h]) return -1;
        if (i[h] === o[h]) continue;
        return 1;
      }
      return 0;
    }, "comparePart"), l = new P(3, "", "", "", "", 3), f = new P(0, "", "", "", "", 3), s = a((i, o) => {
      let h = 0;
      for (; h < Math.min(i.length, o.length); ++h) {
        let p = c(i[h], o[h]);
        if (p) return p;
      }
      return i.length === o.length ? 0 : c(i[h] ?? l, o[h] ?? l);
    }, "comparePartList");
    return !__privateGet(r, _e2)[t] && !__privateGet(n, _e2)[t] ? 0 : __privateGet(r, _e2)[t] && !__privateGet(n, _e2)[t] ? s(__privateGet(r, _s2)[t], [f]) : !__privateGet(r, _e2)[t] && __privateGet(n, _e2)[t] ? s([f], __privateGet(n, _s2)[t]) : s(__privateGet(r, _s2)[t], __privateGet(n, _s2)[t]);
  }
  get protocol() {
    return __privateGet(this, _e2).protocol;
  }
  get username() {
    return __privateGet(this, _e2).username;
  }
  get password() {
    return __privateGet(this, _e2).password;
  }
  get hostname() {
    return __privateGet(this, _e2).hostname;
  }
  get port() {
    return __privateGet(this, _e2).port;
  }
  get pathname() {
    return __privateGet(this, _e2).pathname;
  }
  get search() {
    return __privateGet(this, _e2).search;
  }
  get hash() {
    return __privateGet(this, _e2).hash;
  }
  get hasRegExpGroups() {
    return __privateGet(this, _l2);
  }
}, _i2 = new WeakMap(), _n2 = new WeakMap(), _t2 = new WeakMap(), _e2 = new WeakMap(), _s2 = new WeakMap(), _l2 = new WeakMap(), _b);
a(Y, "URLPattern");
if (!globalThis.URLPattern) {
  globalThis.URLPattern = Y;
}
const URLPatternImpl = globalThis.URLPattern ?? Y;
const FRAGMENT_NAMESPACE_PREFIX = "/__wf/frag/";
function parseFragmentNamespacePathname(pathname) {
  if (!pathname.startsWith(FRAGMENT_NAMESPACE_PREFIX)) return null;
  const rest = pathname.slice(FRAGMENT_NAMESPACE_PREFIX.length);
  const slashIndex = rest.indexOf("/");
  const encodedFragmentId = slashIndex === -1 ? rest : rest.slice(0, slashIndex);
  if (!encodedFragmentId) return null;
  return {
    fragmentId: decodeURIComponent(encodedFragmentId),
    pathname: slashIndex === -1 ? "/" : rest.slice(slashIndex)
  };
}
function computePathnameSpecificity(pathnamePattern) {
  return pathnamePattern.replace(/^\//, "").split("/").map((segment) => {
    if (segment === "*" || /:[^/]+[*+]$/.test(segment)) return 1;
    if (segment.includes(":") || segment.includes("*")) return 2;
    return 3;
  });
}
function compareRouteSpecificity(a2, b2) {
  const length = Math.max(a2.specificity.length, b2.specificity.length);
  for (let i = 0; i < length; i++) {
    const scoreA = a2.specificity[i] ?? 0;
    const scoreB = b2.specificity[i] ?? 0;
    if (scoreA !== scoreB) return scoreB - scoreA;
  }
  if (a2.hasSearchConstraint !== b2.hasSearchConstraint) return a2.hasSearchConstraint ? -1 : 1;
  return a2.registrationIndex - b2.registrationIndex;
}
class FragmentGateway {
  constructor(config) {
    __privateAdd(this, _FragmentGateway_instances);
    __publicField(this, "fragmentConfigs", /* @__PURE__ */ new Map());
    __publicField(this, "compiledRoutes", []);
    __privateAdd(this, _piercingStyles);
    __privateAdd(this, _warnedUnregisteredFragmentIds, /* @__PURE__ */ new Set());
    if (config == null ? void 0 : config.prePiercingStyles) {
      __privateSet(this, _piercingStyles, config.prePiercingStyles);
      console.warn(
        `\x1B[31m You're using the deprecated \`prePiercingStyles\` property in the fragment gateway config. Please use \`piercingStyles\` instead. \x1B[0m`
      );
    } else {
      __privateSet(this, _piercingStyles, (config == null ? void 0 : config.piercingStyles) ?? "");
    }
  }
  get piercingStyles() {
    return __privateGet(this, _piercingStyles);
  }
  /**
   * Registers a fragment in the gateway worker so that it can be integrated
   * with the gateway worker.
   *
   * @param fragmentConfig Configuration object for the fragment.
   */
  registerFragment(fragmentConfig) {
    if (this.fragmentConfigs.has(fragmentConfig.fragmentId)) {
      console.warn(
        `\x1B[31m Warning: you're trying to register a fragment with id "${fragmentConfig.fragmentId}", but a fragment with the same fragmentId has already been registered, thus this duplicate registration will be ignored. \x1B[0m`
      );
      return;
    }
    if (fragmentConfig.upstream && !fragmentConfig.endpoint) {
      throw new Error(
        `\x1B[31m You're using the deprecated \`upstream\` property in the fragment config for fragment with id "${fragmentConfig.fragmentId}". Please use \`endpoint\` config property instead. \x1B[0m`
      );
    }
    fragmentConfig.piercing ?? (fragmentConfig.piercing = true);
    if (fragmentConfig.iframeHeaders) {
      fragmentConfig.iframeHeaders = Object.fromEntries(
        Object.entries(fragmentConfig.iframeHeaders).map(([key, value]) => [
          [...key].reduce((acc, char) => {
            if (acc === "") {
              return char.toUpperCase();
            } else if (acc.endsWith("-")) {
              return acc + char.toUpperCase();
            }
            return acc + char.toLowerCase();
          }, ""),
          value
        ])
      );
    }
    this.fragmentConfigs.set(fragmentConfig.fragmentId, fragmentConfig);
    fragmentConfig.routePatterns.forEach((routePattern) => {
      const [pathnamePattern, searchPattern] = routePattern.split("?");
      this.compiledRoutes.push({
        fragmentConfig,
        matchesPathname: compilePathnameMatcher(pathnamePattern),
        matchesSearch: compileSearchMatcher(searchPattern),
        specificity: computePathnameSpecificity(pathnamePattern),
        hasSearchConstraint: !!searchPattern,
        registrationIndex: this.compiledRoutes.length
      });
    });
    this.compiledRoutes.sort(compareRouteSpecificity);
  }
  /**
   * Looks up a fragment by its id — the exact-match complement to route pattern matching, used
   * for requests within the fragment namespace (see {@link FRAGMENT_NAMESPACE_PREFIX}).
   */
  getFragment(fragmentId) {
    return this.fragmentConfigs.get(fragmentId);
  }
  /**
   * Matches a request path against the registered route patterns.
   *
   * Candidate routes are considered from most to least specific (see {@link compareRouteSpecificity}).
   *
   * When `requestFragmentId` refers to a registered fragment, only routes belonging to that
   * fragment can match — a request self-identified as belonging to one registered fragment is
   * never served by another fragment whose route patterns happen to overlap.
   *
   * When `requestFragmentId` is not registered (e.g. fragments instantiated with dynamically
   * generated ids), matching falls back to route patterns alone, with a one-time warning —
   * register such fragment ids to get exact routing.
   *
   * @param urlPath the request pathname and search params (e.g. `/foo?search=value`)
   * @param requestFragmentId the fragment id the request claims to belong to, if any
   */
  matchRequestToFragment(urlPath, requestFragmentId) {
    const [pathname, search = ""] = urlPath.split("?");
    const strictFragmentId = requestFragmentId && this.fragmentConfigs.has(requestFragmentId);
    if (requestFragmentId && !strictFragmentId) {
      __privateMethod(this, _FragmentGateway_instances, warnUnregisteredFragmentIdOnce_fn).call(this, requestFragmentId);
    }
    for (const route of this.compiledRoutes) {
      if (strictFragmentId && route.fragmentConfig.fragmentId !== requestFragmentId) continue;
      if (route.matchesPathname(pathname) && route.matchesSearch(search)) {
        return route.fragmentConfig;
      }
    }
    return null;
  }
}
_piercingStyles = new WeakMap();
_warnedUnregisteredFragmentIds = new WeakMap();
_FragmentGateway_instances = new WeakSet();
warnUnregisteredFragmentIdOnce_fn = function(fragmentId) {
  if (__privateGet(this, _warnedUnregisteredFragmentIds).has(fragmentId)) return;
  __privateGet(this, _warnedUnregisteredFragmentIds).add(fragmentId);
  console.warn(
    `web-fragments gateway: request for unregistered fragment id "${fragmentId}" — falling back to route pattern matching. Register this fragment id in the gateway to get exact, id-addressed routing.`
  );
};
function compilePathnameMatcher(pathnamePattern) {
  try {
    const pattern = new URLPatternImpl({ pathname: pathnamePattern });
    return (pathname) => {
      if (pattern.test({ pathname })) return true;
      const pathnameWithToggledSlash = pathname.endsWith("/") ? pathname.slice(0, -1) : `${pathname}/`;
      return pathnameWithToggledSlash !== "" && pattern.test({ pathname: pathnameWithToggledSlash });
    };
  } catch {
    console.warn(
      `web-fragments gateway: route pattern "${pathnamePattern}" is not a valid URLPattern and was compiled with the deprecated path-to-regexp engine. Please migrate the pattern to URLPattern syntax (https://developer.mozilla.org/docs/Web/API/URL_Pattern_API).`
    );
    const legacyMatcher = match(pathnamePattern, { decode: globalThis.decodeURIComponent });
    return (pathname) => !!legacyMatcher(pathname);
  }
}
function compileSearchMatcher(searchPattern) {
  if (!searchPattern) return () => true;
  const searchParamsPattern = new URLSearchParams(searchPattern);
  return (search) => {
    const searchParams = new URLSearchParams(search);
    for (const [searchKey, searchValue] of searchParamsPattern) {
      const matcher = match(searchValue, {
        decode: globalThis.decodeURIComponent
      });
      if (!matcher(searchParams.get(searchKey) || "")) return false;
    }
    return true;
  };
}
const isNativeHtmlRewriter = HTMLRewriter.toString().endsWith("{ [native code] }");
function getWebMiddleware(gateway, options = {}) {
  const { additionalHeaders = {}, mode = "development" } = options;
  return async (request, next) => {
    var _a2;
    const { pathname, search = "" } = new URL(request.url);
    const namespaceTarget = parseFragmentNamespacePathname(pathname);
    if (namespaceTarget) {
      return handleFragmentNamespaceRequest(request, namespaceTarget);
    }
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
      const isHTMLResponse = (_a2 = appShellResponse.headers.get("content-type")) == null ? void 0 : _a2.startsWith("text/html");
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
  async function handleFragmentNamespaceRequest(request, namespaceTarget) {
    const requestUrl = new URL(request.url);
    const fragment = gateway.getFragment(namespaceTarget.fragmentId) ?? gateway.matchRequestToFragment(`${namespaceTarget.pathname}${requestUrl.search}`, namespaceTarget.fragmentId);
    if (!fragment) {
      return new Response(
        `<!doctype html><title>Web Fragments: unknown fragment</title>` + (mode === "development" ? `<p>Web Fragments gateway: no fragment with id "${escapeHtml(namespaceTarget.fragmentId)}" is registered, and no registered fragment has route patterns matching "${escapeHtml(namespaceTarget.pathname)}"!<br>Register the fragment in the gateway, and ensure the gateway and web-fragments client versions match.</p>` : "<p>Unknown fragment</p>"),
        { status: 404, headers: { "Content-Type": "text/html;charset=UTF-8", Vary: "sec-fetch-dest" } }
      );
    }
    if (request.headers.get("sec-fetch-dest") === "iframe") {
      return new Response(
        `<!doctype html><title>Web Fragments: reframed</title><base href="${new URL(request.url).pathname}">`,
        {
          // !!! Important: the header name must be Camel-Cased for overriding via the iframesHeaders to work !!!
          headers: {
            "Content-Type": "text/html;charset=UTF-8",
            Vary: "sec-fetch-dest",
            "X-Web-Fragment-Id": fragment.fragmentId,
            // the response is fragment-id-addressed and identical for a given url, so it's safe to cache
            "Cache-Control": "max-age=3600, public, stale-while-revalidate=31536000",
            ...fragment.iframeHeaders
          }
        }
      );
    }
    const strippedUrl = new URL(request.url);
    strippedUrl.pathname = namespaceTarget.pathname;
    const fragmentResponse = await fetchFragment(new Request(strippedUrl, request), fragment, additionalHeaders, mode);
    const namespacedAssetResponse = new Response(fragmentResponse.body, fragmentResponse);
    namespacedAssetResponse.headers.append("x-web-fragment-id", fragment.fragmentId);
    if (mode === "development" && ["gzip", "br"].includes(namespacedAssetResponse.headers.get("content-encoding"))) {
      namespacedAssetResponse.headers.set("Content-Encoding", "identity");
    }
    return namespacedAssetResponse;
  }
  async function fetchFragment(originalRequest, fragmentConfig, additionalHeaders2 = {}, mode2 = "development") {
    var _a2;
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
    if (mode2 === "development" && ((_a2 = fragmentReq.headers.get("accept-encoding")) == null ? void 0 : _a2.includes("zstd"))) {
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
  var _a2;
  let firstChunk = true;
  const rewrittenBody = (_a2 = fragmentResponse.body) == null ? void 0 : _a2.pipeThrough(new TextDecoderStream()).pipeThrough(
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
function escapeHtml(value) {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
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
  FragmentGateway as F,
  FRAGMENT_NAMESPACE_PREFIX as a,
  prefixHtmlHeadBody as b,
  asReadableStream as c,
  getWebMiddleware as g,
  neutralizeScriptAndLinkTags as n,
  parseFragmentNamespacePathname as p,
  stripDoctype as s
};
//# sourceMappingURL=web-UtM46gnD.js.map
