// ── policies for what is made into HTML and scripts ──

// They pass on what they make, as an object that a page can tell from a plain text. Plain texts are kept out only when the page asks for that in a `<meta>`: `enforce` puts
// something before all that makes HTML or scripts of a text, so pages that do not ask pay nothing.
const inTrust = () => trusts ??= makeTrust();
lazily(inTrust, 'TrustedHTML TrustedScript TrustedScriptURL TrustedTypePolicy TrustedTypePolicyFactory');
define(G, 'trustedTypes', { get: () => inTrust().it, enumerable: true, configurable: true });
// later: n G refuse bad define tagged listed WAIT OF send trust later lowered
function makeTrust() {
  const secret = v => { if (v !== WAIT) refuse('Illegal constructor'); }, need = (a, k) => { if (a.length < k) refuse('something is missing here'); }, some = (C, s) => { const x = new C(WAIT); x[OF] = s; return x; }, C = {};
  for (const k of ['HTML', 'Script', 'ScriptURL']) { const name = 'Trusted' + k, K = C[name] = { [name]: class { constructor(k) { secret(k); } toString() { return own(this).s; } toJSON() { return own(this).s; } } }[name], own = x => x instanceof K && x[OF] ? x[OF] : refuse(`this is no ${name}`); }
  class TrustedTypePolicy { constructor(k) { secret(k); } }
  n.pair(TrustedTypePolicy.prototype, 'name', function () { return this[OF].name; });
  for (const k of ['HTML', 'Script', 'ScriptURL']) define(TrustedTypePolicy.prototype, 'create' + k, { value: { ['create' + k](s, ...rest) { need(arguments, 1); const f = this[OF]['create' + k]; if (!f) refuse(`the policy \`${this[OF].name}\` makes none`); const v = f(String(s), ...rest); return some(C['Trusted' + k], { s: v === null || v === undefined ? '' : String(v) }); } }['create' + k], writable: true, enumerable: true, configurable: true });
  let usual = null, asks = false; const all = { loose: false }, rules = [], made = new Set(), empty = some(C.TrustedHTML, { s: '' }), none = some(C.TrustedScript, { s: '' });
  const SINKS = { 'iframe srcdoc': 'TrustedHTML', 'script src': 'TrustedScriptURL', 'script text': 'TrustedScript', 'script innerText': 'TrustedScript', 'script textContent': 'TrustedScript', 'embed src': 'TrustedScriptURL', 'object data': 'TrustedScriptURL', 'object codeBase': 'TrustedScriptURL' }, HTML = 'http://www.w3.org/1999/xhtml', SVG = 'http://www.w3.org/2000/svg';
  class TrustedTypePolicyFactory {
    constructor(k) { secret(k); }
    createPolicy(name, o) {
      need(arguments, 1); name = String(name); if (o !== undefined && o !== null && typeof o !== 'object' && typeof o !== 'function') refuse('this takes an object with functions'); if (name === 'default' && usual) refuse('there is a policy `default` already');
      for (const r of rules) if (r.names && !r.names(name)) { tell(r, 'trusted-types', 'trusted-types-policy', name); refuse(`the page allows no policy \`${name}\``); }
      const s = { name }; for (const k of ['createHTML', 'createScript', 'createScriptURL']) { const f = o?.[k]; if (f !== undefined && f !== null && typeof f !== 'function') refuse(`\`${k}\` has to be a function`); if (f) s[k] = f; }
      const p = some(TrustedTypePolicy, s); made.add(name); if (name === 'default') usual = p; return p;
    }
    isHTML(x) { need(arguments, 1); return is(x, C.TrustedHTML); } isScript(x) { need(arguments, 1); return is(x, C.TrustedScript); } isScriptURL(x) { need(arguments, 1); return is(x, C.TrustedScriptURL); }
    get emptyHTML() { return empty; } get emptyScript() { return none; } get defaultPolicy() { return usual; }
    getAttributeType(tag, name, space, own) {
      need(arguments, 2); tag = String(tag).toLowerCase(); name = String(name).toLowerCase(); space = space || HTML; own = own || null;
      if (own === null && /^on./.test(name) && (space === HTML || space === SVG || space === 'http://www.w3.org/1998/Math/MathML') && ('on' + name.slice(2)) in G.HTMLElement.prototype) return 'TrustedScript';
      if (space === HTML && own === null) return { 'iframe srcdoc': 'TrustedHTML', 'script src': 'TrustedScriptURL', 'embed src': 'TrustedScriptURL', 'object data': 'TrustedScriptURL', 'object codebase': 'TrustedScriptURL' }[`${tag} ${name}`] ?? null;
      return space === SVG && tag === 'script' && name === 'href' && (own === null || own === 'http://www.w3.org/1999/xlink') ? 'TrustedScriptURL' : null;
    }
    getPropertyType(tag, name, space) { need(arguments, 2); tag = String(tag).toLowerCase(); name = String(name); space = space || HTML; return name === 'innerHTML' || name === 'outerHTML' ? 'TrustedHTML' : space === HTML ? SINKS[`${tag} ${name}`] ?? null : null; }
  }
  const is = (x, K) => typeof x === 'object' && x !== null && x instanceof K && Object.hasOwn(x, OF);
  // `eval` runs a text only, and these stand for one. `made` is there for `Function`, with a list of what that was given.
  n.guardCode((v, made) => {
    if (all.loose) return v;
    const given = made === undefined ? [v] : v, sure = given.length > 0 && given.every(x => is(x, C.TrustedScript)), sink = made === undefined ? 'eval' : 'Function';
    if (made === undefined && !sure && typeof v !== 'string') return v;
    let s = made ?? (sure ? v[OF].s : v);
    if (!sure && asks) { let got; try { got = comply('TrustedScript', s, sink); } catch { got = undefined; } if (got !== s) throw new G.EvalError(`\`${sink}\` takes no plain text here: the page asks for trusted types`); s = got; }
    mayMake(s, sink);
    return s;
  });
  for (const K of [...Object.values(C), TrustedTypePolicy, TrustedTypePolicyFactory]) tagged(listed(K));
  // What a `<meta http-equiv=Content-Security-Policy>` asks for of all this: `rules` has one for each of them, and nothing below is there before the first.
  function tell(r, what, blocked, sample) {
    const doc = G.document, e = new Error(), m = /(\S+?):(\d+)\)?$/m.exec(String(e.stack ?? '')), ev = new G.SecurityPolicyViolationEvent('securitypolicyviolation', { bubbles: true, composed: true, documentURI: G.location.href, blockedURI: blocked, violatedDirective: what, effectiveDirective: what, originalPolicy: r.text, sample: sample.slice(0, 40 + (sample.includes('|') ? sample.indexOf('|') + 1 : 0)), sourceFile: m?.[1] ?? '', lineNumber: +(m?.[2] ?? 0), columnNumber: 0 });
    later(() => { send(doc ?? G, trust(ev)); });
  }
  // The text of `v` when it is of that type, or what the policy `default` makes of it.
  function comply(type, v, sink) {
    if (is(v, C[type])) return v[OF].s;
    const s = String(v);
    if (!asks || all.loose) return s;
    const f = usual?.[OF]['create' + type.slice(7)], got = f ? f(s, type, sink) : null;
    if (got !== null && got !== undefined) return String(got);
    for (const r of rules) if (r.asks) tell(r, 'require-trusted-types-for', 'trusted-types-sink', `${sink}|${s}`);
    refuse(`\`${sink}\` takes no plain text here: the page asks for trusted types`);
  }
  // Without `unsafe-eval` in its `script-src` a page makes no code of texts.
  function mayMake(s, sink) { const r = rules.find(r => r.still); if (r) { tell(r, 'script-src', 'eval', s); if (sink) throw new G.EvalError(`\`${sink}\` is not allowed by the page`); } return !r; }
  const says = new WeakMap(), HREF = 'http://www.w3.org/1999/xlink';
  // One that went to a frame goes by what is asked there.
  const isAway = x => { const w = x?.ownerDocument?.defaultView; return !!w && w !== G; };
  const typeOf = (x, name, space) => {
    if (isAway(x)) return null;
    const tag = x.localName, own = x.namespaceURI;
    if (own === HTML && space === null && tag === 'iframe' && name === 'srcdoc') return ['TrustedHTML', 'HTMLIFrameElement srcdoc'];
    if (own === HTML && space === null && tag === 'script' && name === 'src') return ['TrustedScriptURL', 'HTMLScriptElement src'];
    if (own === SVG && tag === 'script' && name === 'href' && (space === null || space === HREF)) return ['TrustedScriptURL', 'SVGScriptElement href'];
    return space === null && /^on/.test(name) && factory.getAttributeType(tag, name, own) ? ['TrustedScript', `Element ${name}`] : null;
  };
  const attrType = a => { const x = a.ownerElement; return x && typeOf(x, a.localName, a.namespaceURI); };
  const setter = (from, to, name, make) => { let at = from; while (at && !Object.hasOwn(at, name)) at = Object.getPrototypeOf(at); if (!at) return; const d = Object.getOwnPropertyDescriptor(at, name), strict = make(d.set), set = function (v) { (isAway(this) ? d.set : strict).call(this, v); }; define(to, name, { get: d.get, set: Object.getOwnPropertyDescriptor({ set [name](v) { set.call(this, v); } }, name).set, enumerable: d.enumerable, configurable: true }); };
  const method = (at, name, make) => { const was = at?.[name]; if (!was) return; const f = make(was); define(at, name, { value: { [name](...l) { return f.apply(this, l); } }[name], writable: true, enumerable: true, configurable: true }); define(at[name], 'length', { value: was.length, configurable: true }); };
  function guardSinks() {
    const E = G.Element?.prototype, R = G.ShadowRoot?.prototype, D = G.Document?.prototype, text = (type, sink) => was => function (s, ...rest) { return arguments.length ? was.call(this, comply(type, s, sink), ...rest) : was.call(this); };
    for (const name of ['setTimeout', 'setInterval']) method(G, name, was => function (f, ...rest) { if (arguments.length && typeof f !== 'function') { f = comply('TrustedScript', f, `${E ? 'Window' : 'WorkerGlobalScope'} ${name}`); if (!mayMake(f)) return 0; } return was.call(this, f, ...rest); });
    for (const k of ['Worker', 'SharedWorker']) if (G[k]) { const K = new Proxy(G[k], { construct: (T, l, by) => Reflect.construct(T, l.length ? [comply('TrustedScriptURL', l[0], `${k} constructor`), ...l.slice(1)] : l, by === K ? T : by) }); define(G, k, { value: K, writable: true, configurable: true }); define(K.prototype, 'constructor', { value: K, writable: true, configurable: true }); }
    if (!E) return;
    for (const [at, what] of [[E, 'Element'], [R, 'ShadowRoot']]) {
      setter(at, at, 'innerHTML', set => function (v) { set.call(this, comply('TrustedHTML', v ?? '', `${what} innerHTML`)); });
      method(at, 'setHTMLUnsafe', text('TrustedHTML', `${what} setHTMLUnsafe`));
    }
    setter(E, E, 'outerHTML', set => function (v) { set.call(this, comply('TrustedHTML', v ?? '', 'Element outerHTML')); });
    method(E, 'insertAdjacentHTML', was => function (where, s) { return arguments.length < 2 ? was.apply(this, arguments) : was.call(this, where, comply('TrustedHTML', s, 'Element insertAdjacentHTML')); });
    const writes = D.write;
    for (const name of ['write', 'writeln']) method(D, name, () => function (...l) { return writes.call(this, (l.every(x => is(x, C.TrustedHTML)) ? l.join('') : comply('TrustedHTML', l.join(''), `Document ${name}`)) + (name === 'write' ? '' : '\n')); });
    method(D, 'execCommand', was => function (name, ui, v) { return lowered(String(name)) === 'inserthtml' && arguments.length > 2 ? was.call(this, name, ui, comply('TrustedHTML', v, 'Document execCommand')) : was.apply(this, arguments); });
    method(G.Document, 'parseHTMLUnsafe', text('TrustedHTML', 'Document parseHTMLUnsafe'));
    method(G.DOMParser.prototype, 'parseFromString', text('TrustedHTML', 'DOMParser parseFromString'));
    method(G.Range.prototype, 'createContextualFragment', text('TrustedHTML', 'Range createContextualFragment'));
    const F = G.HTMLIFrameElement.prototype, H = G.HTMLScriptElement.prototype, plain = Object.getOwnPropertyDescriptor(G.Node.prototype, 'textContent').set;
    setter(F, F, 'srcdoc', set => function (v) { set.call(this, comply('TrustedHTML', v, 'HTMLIFrameElement srcdoc')); });
    setter(H, H, 'src', set => function (v) { set.call(this, comply('TrustedScriptURL', v, 'HTMLScriptElement src')); });
    // A script is only run when its text came by one of these, or was read with the page.
    for (const name of ['text', 'textContent', 'innerText']) setter(H, H, name, () => function (v) { const s = comply('TrustedScript', v ?? '', `HTMLScriptElement ${name}`); plain.call(this, s); says.set(this, s); });
    method(E, 'setAttribute', was => function (name, v) { if (arguments.length < 2) return was.apply(this, arguments); const t = typeOf(this, lowered(String(name)), null); return was.call(this, name, t ? comply(t[0], v, t[1]) : v); });
    method(E, 'setAttributeNS', was => function (space, name, v) { if (arguments.length < 3) return was.apply(this, arguments); const t = typeOf(this, String(name).replace(/^[^:]*:/, ''), space === '' || space === undefined ? null : space === null ? null : String(space)); return was.call(this, space, name, t ? comply(t[0], v, t[1]) : v); });
    method(E, 'setAttributeNode', was => function (a) { const t = a instanceof G.Attr && !a.ownerElement ? typeOf(this, a.localName, a.namespaceURI) : null; if (t) { const s = comply(t[0], a.value, t[1]); if (!a.ownerElement && s !== a.value) a.value = s; } return was.call(this, a); });
    for (const name of ['value', 'nodeValue', 'textContent']) { const at = G.Attr.prototype; setter(at, at, name, () => { const set = attrSet; return function (v) { const t = attrType(this); set.call(this, t ? comply(t[0], String(v ?? ''), t[1]) : v ?? ''); }; }); }
  }
  const attrSet = G.Attr && Object.getOwnPropertyDescriptor(G.Attr.prototype, 'value').set, factory = some(TrustedTypePolicyFactory, {});
  // The text a script runs with, or null when it may not.
  function scriptText(x, s) {
    if (!asks || says.get(x) === s || (!says.has(x) && n.line(x) > 0)) return s;
    try { return comply('TrustedScript', s, `${x.namespaceURI === SVG ? 'SVG' : 'HTML'}ScriptElement text`); } catch (e) { G.console.error(String(e)); return null; }
  }
  function enforce(text, read) {
    const r = { text, asks: false, still: false, names: null };
    let scripts = null;
    const had = new Set(), others = [];
    for (const part of text.split(';')) {
      const [name, ...l] = part.trim().split(/[ \t\n\f\r]+/), k = lowered(name), all = l.map(lowered);
      if (!k || had.has(k)) continue;
      had.add(k);
      if (k === 'require-trusted-types-for') r.asks = all.includes("'script'");
      else if (k === 'trusted-types') { const twice = all.includes("'allow-duplicates'"), any = l.includes('*'); r.names = s => (twice || !made.has(s)) && (any || (/^[-#=_/@.%A-Za-z0-9]+$/.test(s) && l.includes(s))); }
      else if (k === 'connect-src' && (all.length === 0 || (all.length === 1 && all[0] === "'none'"))) r.alone = true;
      else { if (k === 'script-src' || (k === 'default-src' && !scripts)) scripts = all; others.push(name); }
    }
    // Which code may be made is for the most special one to say.
    if (scripts && !scripts.includes("'unsafe-eval'") && !(scripts.includes("'trusted-types-eval'") && r.asks)) r.still = true;
    if (others.length) n.missing(`\`Content-Security-Policy\` only keeps texts from becoming code, and does nothing else for ${others.map(x => `\`${x}\``).join(', ')}`);
    if (r.asks) { for (const [x, l] of read) says.set(x, l[2]); }
    if (!rules.length) guardSinks();
    if (r.alone && !rules.some(x => x.alone)) for (const k of ['WebSocket', 'EventSource']) { const K = new Proxy(G[k], { construct(T, l) { const x = String(l[0]); tell(r, 'connect-src', x, ''); bad(`\`${x}\` may not be reached: the page allows no connections`, 'SecurityError'); } }); define(G, k, { value: K, writable: true, configurable: true }); }
    if (r.alone && !rules.some(x => x.alone)) method(G, 'fetch', () => async function (x) { x = String(x?.url ?? x); tell(r, 'connect-src', x, ''); refuse(`\`${x}\` may not be reached: the page allows no connections`); });
    rules.push(r); asks ||= r.asks;
  }
  return Object.assign(all, C, { TrustedTypePolicy, TrustedTypePolicyFactory, it: factory, enforce, scriptText });
}
