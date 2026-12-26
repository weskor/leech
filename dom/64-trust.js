// ── policies for what is made into HTML and scripts ──

// They pass on what they make, as an object that a page can tell from a plain text. Nothing is kept out without them.
let trusts = null;
const inTrust = () => trusts ??= makeTrust();
lazily(inTrust, 'TrustedHTML TrustedScript TrustedScriptURL TrustedTypePolicy TrustedTypePolicyFactory');
define(G, 'trustedTypes', { get: () => inTrust().it, enumerable: true, configurable: true });
// later: n G refuse define tagged listed WAIT OF
function makeTrust() {
  const secret = v => { if (v !== WAIT) refuse('Illegal constructor'); }, need = (a, k) => { if (a.length < k) refuse('something is missing here'); }, some = (C, s) => { const x = new C(WAIT); x[OF] = s; return x; }, C = {};
  for (const k of ['HTML', 'Script', 'ScriptURL']) { const name = 'Trusted' + k, K = C[name] = { [name]: class { constructor(k) { secret(k); } toString() { return own(this).s; } toJSON() { return own(this).s; } } }[name], own = x => x instanceof K && x[OF] ? x[OF] : refuse(`this is no ${name}`); }
  class TrustedTypePolicy { constructor(k) { secret(k); } }
  n.pair(TrustedTypePolicy.prototype, 'name', function () { return this[OF].name; });
  for (const k of ['HTML', 'Script', 'ScriptURL']) define(TrustedTypePolicy.prototype, 'create' + k, { value: { ['create' + k](s, ...rest) { need(arguments, 1); const f = this[OF]['create' + k]; if (!f) refuse(`the policy \`${this[OF].name}\` makes none`); const v = f(String(s), ...rest); return some(C['Trusted' + k], { s: v === null || v === undefined ? '' : String(v) }); } }['create' + k], writable: true, enumerable: true, configurable: true });
  let usual = null; const empty = some(C.TrustedHTML, { s: '' }), none = some(C.TrustedScript, { s: '' });
  const SINKS = { 'iframe srcdoc': 'TrustedHTML', 'script src': 'TrustedScriptURL', 'script text': 'TrustedScript', 'script innerText': 'TrustedScript', 'script textContent': 'TrustedScript', 'embed src': 'TrustedScriptURL', 'object data': 'TrustedScriptURL', 'object codeBase': 'TrustedScriptURL' }, HTML = 'http://www.w3.org/1999/xhtml', SVG = 'http://www.w3.org/2000/svg';
  class TrustedTypePolicyFactory {
    constructor(k) { secret(k); }
    createPolicy(name, o) {
      need(arguments, 1); name = String(name); if (o !== undefined && o !== null && typeof o !== 'object' && typeof o !== 'function') refuse('this takes an object with functions'); if (name === 'default' && usual) refuse('there is a policy `default` already');
      if (G.document?.querySelector('meta[http-equiv="content-security-policy" i][content*="require-trusted-types-for"]')) n.missing('`require-trusted-types-for`: plain texts are let through');
      const s = { name }; for (const k of ['createHTML', 'createScript', 'createScriptURL']) { const f = o?.[k]; if (f !== undefined && f !== null && typeof f !== 'function') refuse(`\`${k}\` has to be a function`); if (f) s[k] = f; }
      const p = some(TrustedTypePolicy, s); if (name === 'default') usual = p; return p;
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
  const is = (x, K) => typeof x === 'object' && x !== null && x instanceof K && !!x[OF];
  // `eval` runs a text only, and these stand for one.
  const old = G.eval; define(G, 'eval', { value: { eval(x) { return old(is(x, C.TrustedScript) ? x[OF].s : x); } }.eval, writable: true, configurable: true }); n.standsForEval(G.eval);
  for (const K of [...Object.values(C), TrustedTypePolicy, TrustedTypePolicyFactory]) tagged(listed(K));
  return { ...C, TrustedTypePolicy, TrustedTypePolicyFactory, it: some(TrustedTypePolicyFactory, {}) };
}
