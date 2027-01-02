// XPath 1.0, which some libraries still find elements with. Values are lists of nodes, numbers, texts and yes or no.

const PATH_TOKEN = /\s*(?:(\d+(?:\.\d*)?|\.\d+)|"([^"]*)"|'([^']*)'|(\.\.|::|\/\/|!=|<=|>=|[-+*=<>|/()[\]@,.$])|([\p{L}_][\p{L}\p{N}_.-]*(?::(?!:)(?:[\p{L}_][\p{L}\p{N}_.-]*|\*))?))/uy;
const badPath = s => bad(`\`${s}\` is no XPath`, 'SyntaxError');
const pathCache = new Map();
function readPath(src) {
  if (pathCache.has(src)) return pathCache.get(src);
  const l = [];
  PATH_TOKEN.lastIndex = 0;
  const text = src.trimEnd();
  while (PATH_TOKEN.lastIndex < text.length) { const m = PATH_TOKEN.exec(text); if (!m) badPath(src); l.push(m[1] ? { n: +m[1] } : m[2] !== undefined || m[3] !== undefined ? { s: m[2] ?? m[3] } : m[4] ? { p: m[4] } : { w: m[5] }); }
  let i = 0, deep = 0;
  const is = p => i < l.length && l[i].p === p, take = p => is(p) && (i++, true), need = p => { if (!take(p)) badPath(src); };
  // A name between two values is a sign, as in `a and b`.
  const word = (...w) => { if (i < l.length && w.includes(l[i].w)) return l[i++].w; };
  const left = (next, sign) => () => { let a = next(), s; while ((s = sign())) a = { op: s, a, b: next() }; return a; };
  const signOf = (...ps) => () => { for (const p of ps) if (take(p)) return p; };
  const unary = () => { let minus = false; while (take('-')) minus = !minus; let a = union(); return minus ? { op: 'neg', a } : a; };
  const union = left(() => pathOf(), signOf('|'));
  const times = left(unary, () => signOf('*')() ?? word('div', 'mod'));
  const compared = left(left(left(times, signOf('+', '-')), signOf('<=', '>=', '<', '>')), signOf('=', '!='));
  const or = left(left(compared, () => word('and')), () => word('or'));
  const whole = () => { if (++deep > 100) badPath(src); const a = or(); deep--; return a; };
  const tests = () => { const out = []; while (take('[')) { out.push(whole()); need(']'); } return out; };
  const KINDS = ['node', 'text', 'comment', 'processing-instruction'];
  function step() {
    if (take('.')) return { axis: 'self', kind: 'node', tests: [] };
    if (take('..')) return { axis: 'parent', kind: 'node', tests: [] };
    let axis = 'child', kind = null, name = null;
    if (take('@')) axis = 'attribute'; else if (l[i]?.w && l[i + 1]?.p === '::') { axis = l[i].w; if (!AXES[axis]) badPath(src); i += 2; }
    if (take('*')) name = '*'; else if (l[i]?.w) { name = l[i++].w; if (KINDS.includes(name) && take('(')) { kind = name; name = null; if (l[i]?.s !== undefined) i++; need(')'); } } else badPath(src);
    return { axis, kind, name, tests: tests() };
  }
  const DOWN = { axis: 'descendant-or-self', kind: 'node', tests: [] };
  function pathOf() {
    const t = l[i];
    if (!t) badPath(src);
    let from = null, steps = [];
    if (t.n !== undefined || t.s !== undefined) { i++; return t.n ?? t.s; }
    if (t.p === '(') { i++; from = whole(); need(')'); } else if (t.w && l[i + 1]?.p === '(' && !KINDS.includes(t.w)) { i += 2; const list = []; if (!is(')')) do list.push(whole()); while (take(',')); need(')'); if (!PATH_CALLS[t.w]) badPath(src); from = { call: t.w, list }; }
    if (from !== null) { const k = tests(); if (k.length) from = { path: [], from, tests: k }; if (!is('/') && !is('//')) return from; }
    const root = from === null && (is('/') || is('//'));
    if (from === null && !root) steps.push(step());
    for (;;) { if (take('//')) { steps.push(DOWN, step()); } else if (take('/')) { if (root && !steps.length && !(l[i] && (l[i].w || ['*', '@', '.', '..'].includes(l[i].p)))) break; steps.push(step()); } else break; }
    return { path: steps, from, root };
  }
  const out = whole();
  if (i < l.length) badPath(src);
  if (pathCache.size > 200) pathCache.clear();
  pathCache.set(src, out);
  return out;
}
const upOf = x => x.nodeType === 2 ? x.ownerElement : x.parentNode;
const AXES = {
  self: x => [x], child: x => x.nodeType === 2 ? [] : [...x.childNodes], parent: x => upOf(x) ? [upOf(x)] : [],
  descendant: x => { const out = []; if (x.nodeType !== 2) for (const w = document.createTreeWalker(x); w.nextNode();) out.push(w.currentNode); return out; },
  'descendant-or-self': x => [x, ...AXES.descendant(x)],
  ancestor: x => { const out = []; for (let k = upOf(x); k; k = upOf(k)) out.push(k); return out; }, 'ancestor-or-self': x => [x, ...AXES.ancestor(x)],
  'following-sibling': x => { const out = []; if (x.nodeType !== 2) while ((x = x.nextSibling)) out.push(x); return out; }, 'preceding-sibling': x => { const out = []; if (x.nodeType !== 2) while ((x = x.previousSibling)) out.push(x); return out; },
  following: x => AXES['ancestor-or-self'](x).flatMap(k => AXES['following-sibling'](k)).flatMap(AXES['descendant-or-self']),
  preceding: x => AXES['ancestor-or-self'](x).flatMap(k => AXES['preceding-sibling'](k)).flatMap(k => AXES['descendant-or-self'](k).reverse()),
  attribute: x => x.nodeType === 1 ? [...x.attributes] : [], namespace: () => [],
};
const textOf = v => Array.isArray(v) ? v.length ? inTree(v)[0].nodeType === 9 ? document.documentElement.textContent : inTree(v)[0].textContent ?? '' : '' : typeof v === 'number' ? Object.is(v, -0) ? '0' : String(v) : String(v);
const numberOf = v => { if (typeof v === 'number') return v; if (typeof v === 'boolean') return +v; const s = textOf(v).trim(); return /^-?(\d+(\.\d*)?|\.\d+)$/.test(s) ? +s : NaN; };
const isYes = v => Array.isArray(v) ? v.length > 0 : typeof v === 'number' ? !!v : v === true || (typeof v === 'string' && v !== '');
const inTree = l => l.length < 2 ? l : [...new Set(l)].sort((a, b) => { const p = a.nodeType === 2 ? a.ownerElement : a, q = b.nodeType === 2 ? b.ownerElement : b; return p === q ? (a.nodeType === 2) - (b.nodeType === 2) : p.compareDocumentPosition(q) & 4 ? -1 : 1; });
const PATH_CALLS = {
  last: c => c.size, position: c => c.at, count: (c, l) => l.length, 'local-name': (c, l = [c.node]) => (inTree(l)[0]?.localName ?? ''), name: (c, l = [c.node]) => { const x = inTree(l)[0]; return x ? x.nodeType === 1 && x.namespaceURI === 'http://www.w3.org/1999/xhtml' ? x.localName : x.nodeType < 3 ? x.nodeName : '' : ''; }, 'namespace-uri': (c, l = [c.node]) => l[0]?.namespaceURI ?? '',
  id: (c, v) => (Array.isArray(v) ? v.map(x => x.textContent) : [textOf(v)]).flatMap(s => s.split(/\s+/)).map(s => document.getElementById(s)).filter(Boolean),
  string: (c, v = [c.node]) => textOf(v), concat: (c, ...l) => l.map(textOf).join(''), 'starts-with': (c, a, b) => textOf(a).startsWith(textOf(b)), contains: (c, a, b) => textOf(a).includes(textOf(b)),
  'substring-before': (c, a, b) => { a = textOf(a); const k = a.indexOf(textOf(b)); return k < 0 ? '' : a.slice(0, k); }, 'substring-after': (c, a, b) => { a = textOf(a); b = textOf(b); const k = a.indexOf(b); return k < 0 ? '' : a.slice(k + b.length); },
  substring: (c, s, a, b) => { a = Math.round(numberOf(a)); const end = b === undefined ? Infinity : a + Math.round(numberOf(b)); return [...textOf(s)].filter((_, k) => k + 1 >= a && k + 1 < end).join(''); },
  'string-length': (c, v = [c.node]) => [...textOf(v)].length, 'normalize-space': (c, v = [c.node]) => textOf(v).trim().replace(/[ \t\r\n]+/g, ' '), translate: (c, s, a, b) => { a = [...textOf(a)]; b = [...textOf(b)]; return [...textOf(s)].map(x => a.includes(x) ? b[a.indexOf(x)] ?? '' : x).join(''); },
  boolean: (c, v) => isYes(v), not: (c, v) => !isYes(v), true: () => true, false: () => false, lang: (c, v) => { const x = c.node.nodeType === 1 ? c.node : upOf(c.node), s = (x?.closest('[lang]')?.getAttribute('lang') ?? '').toLowerCase(), t = textOf(v).toLowerCase(); return s === t || s.startsWith(t + '-'); },
  number: (c, v = [c.node]) => numberOf(v), sum: (c, l) => l.reduce((s, x) => s + numberOf(x.textContent), 0), floor: (c, v) => Math.floor(numberOf(v)), ceiling: (c, v) => Math.ceil(numberOf(v)), round: (c, v) => Math.round(numberOf(v)),
};
const comparePath = (op, a, b) => {
  if (Array.isArray(a) || Array.isArray(b)) {
    if (typeof a === 'boolean' || typeof b === 'boolean') return comparePath(op, isYes(a), isYes(b));
    if (Array.isArray(a)) return a.some(x => comparePath(op, typeof b === 'number' ? numberOf(x.textContent) : x.textContent, b));
    return b.some(x => comparePath(op, a, typeof a === 'number' ? numberOf(x.textContent) : x.textContent));
  }
  if (op === '=' || op === '!=') { const same = typeof a === 'boolean' || typeof b === 'boolean' ? isYes(a) === isYes(b) : typeof a === 'number' || typeof b === 'number' ? numberOf(a) === numberOf(b) : a === b; return same === (op === '='); }
  a = numberOf(a); b = numberOf(b);
  return op === '<' ? a < b : op === '>' ? a > b : op === '<=' ? a <= b : a >= b;
};
// The tests most pages ask, `contains(@class, 'x')` and `@id = 'x'`, straight from the attribute. Nothing for any other.
function plainTest(t) {
  const [a, b] = t?.call === 'contains' ? t.list : t?.op === '=' ? [t.a, t.b] : [];
  const s = a?.path?.length === 1 && a.from === null && !a.root && !a.tests ? a.path[0] : null;
  if (typeof b !== 'string' || s?.axis !== 'attribute' || s.tests.length || !/^[a-z][\w-]*$/i.test(s.name ?? '')) return null;
  return t.call ? x => (x.getAttribute(s.name) ?? '').includes(b) : x => x.getAttribute(s.name) === b;
}
const passing = (list, tests) => { for (const t of tests) { const size = list.length, plain = plainTest(t); list = list.filter(plain ? node => node.nodeType === 1 ? plain(node) : isYes(walkPath(t, { node, at: 1, size })) : (node, k) => { const v = walkPath(t, { node, at: k + 1, size }); return typeof v === 'number' ? v === k + 1 : isYes(v); }); } return list; };
function fits(x, s) {
  if (s.kind) return s.kind === 'node' || (s.kind === 'text' ? x.nodeType === 3 : s.kind === 'comment' && x.nodeType === 8);
  if (x.nodeType !== (s.axis === 'attribute' ? 2 : 1)) return false;
  if (s.name === '*') return true;
  if (x.nodeType === 2) return x.nodeName === (x.ownerElement?.namespaceURI === 'http://www.w3.org/1999/xhtml' ? s.name.toLowerCase() : s.name);
  // A name without a prefix is one of HTML or of no namespace, so that of a drawing is not found by it.
  return x.namespaceURI === 'http://www.w3.org/1999/xhtml' ? x.localName === s.name.toLowerCase() : x.nodeName === s.name && (x.namespaceURI === null || s.name.includes(':'));
}
// Whether what a test says can go by the place in its list.
const byPlace = t => typeof t === 'number' || ['+', '-', '*', 'div', 'mod', 'neg'].includes(t?.op) || ['count', 'string-length', 'sum', 'floor', 'ceiling', 'round', 'number'].includes(t?.call) || asksPlace(t);
const asksPlace = t => t !== null && typeof t === 'object' && (t.call === 'last' || t.call === 'position' || Object.values(t).some(asksPlace));
// `//a` is every node and then its children. Where no test goes by a place that is all below at once.
function shorten(p) {
  if (p === null || typeof p !== 'object') return p;
  if (Array.isArray(p.path)) for (let k = 0; k + 1 < p.path.length; k++) {
    const s = p.path[k], next = p.path[k + 1];
    if (s.axis === 'descendant-or-self' && s.kind === 'node' && !s.tests.length && next.axis === 'child' && !next.tests.some(byPlace)) p.path.splice(k, 2, { ...next, axis: 'descendant' });
  }
  Object.values(p).forEach(shorten);
  return p;
}
// What an axis has that can fit: by name the tree finds those faster than one by one.
function onAxis(x, s) {
  if (!s.kind && s.name) {
    if (s.axis === 'descendant' && (x.nodeType === 1 || x.nodeType === 9 || x.nodeType === 11) && /^(\*|[a-z][\w-]*)$/i.test(s.name)) return [...x.querySelectorAll(s.name)];
    if (s.axis === 'attribute' && s.name !== '*') { const a = x.nodeType === 1 ? x.getAttributeNode(s.name) : null; return a ? [a] : []; }
  }
  return AXES[s.axis](x);
}
function walkPath(p, c) {
  if (typeof p !== 'object') return p;
  if (p.call) return PATH_CALLS[p.call](c, ...p.list.map(x => walkPath(x, c)));
  if (p.path) {
    let l = p.from !== null ? walkPath(p.from, c) : p.root ? [n.root(c.node.nodeType === 2 ? c.node.ownerElement : c.node, false)] : [c.node];
    if (!Array.isArray(l)) bad('that is no list of nodes', 'SyntaxError');
    if (p.tests) l = passing(inTree(l), p.tests);
    for (const s of p.path) l = l.length === 1 ? passing(onAxis(l[0], s).filter(x => fits(x, s)), s.tests) : [...new Set(l.flatMap(x => passing(onAxis(x, s).filter(y => fits(y, s)), s.tests)))];
    return l;
  }
  const a = walkPath(p.a, c);
  if (p.op === 'or') return isYes(a) || isYes(walkPath(p.b, c));
  if (p.op === 'and') return isYes(a) && isYes(walkPath(p.b, c));
  if (p.op === 'neg') return -numberOf(a);
  const b = walkPath(p.b, c);
  if (p.op === '|') return [...a, ...b];
  if (['=', '!=', '<', '>', '<=', '>='].includes(p.op)) return comparePath(p.op, a, b);
  const x = numberOf(a), y = numberOf(b);
  return p.op === '+' ? x + y : p.op === '-' ? x - y : p.op === '*' ? x * y : p.op === 'div' ? x / y : x % y;
}
class XPathResult {
  get resultType() { return this[OF].type; }
  get numberValue() { return numberOf(this[OF].v); } get stringValue() { return textOf(this[OF].v); } get booleanValue() { return isYes(this[OF].v); }
  get singleNodeValue() { return this[OF].v[0] ?? null; } get snapshotLength() { return this[OF].v.length; } get invalidIteratorState() { return false; }
  snapshotItem(k) { return this[OF].v[k] ?? null; }
  iterateNext() { if (this[OF].type !== 4 && this[OF].type !== 5) refuse('this result is not gone over one by one'); return this[OF].v[this[OF].at++] ?? null; }
}
['ANY_TYPE', 'NUMBER_TYPE', 'STRING_TYPE', 'BOOLEAN_TYPE', 'UNORDERED_NODE_ITERATOR_TYPE', 'ORDERED_NODE_ITERATOR_TYPE', 'UNORDERED_NODE_SNAPSHOT_TYPE', 'ORDERED_NODE_SNAPSHOT_TYPE', 'ANY_UNORDERED_NODE_TYPE', 'FIRST_ORDERED_NODE_TYPE'].forEach((k, v) => { for (const o of [XPathResult, XPathResult.prototype]) define(o, k, { value: v, enumerable: true }); });
class XPathExpression {
  evaluate(node, type = 0) {
    let v = walkPath(this[OF], { node, at: 1, size: 1 });
    if (Array.isArray(v)) v = inTree(v);
    type = type || (Array.isArray(v) ? 4 : typeof v === 'number' ? 1 : typeof v === 'string' ? 2 : 3);
    if (type > 3 && !Array.isArray(v)) refuse('that is no list of nodes');
    const r = new XPathResult(); r[OF] = { type, v, at: 0 }; return r;
  }
}
const pathsRead = new Map();
class XPathEvaluator {
  createExpression(src) {
    src = String(src);
    let p = pathsRead.get(src);
    if (p === undefined) { p = shorten(readPath(src)); if (pathsRead.size > 99) pathsRead.clear(); pathsRead.set(src, p); }
    const x = new XPathExpression(); x[OF] = p; return x;
  }
  evaluate(src, node, _, type) { return this.createExpression(src).evaluate(node, type); }
  createNSResolver(x) { return x; }
}
Document.prototype.evaluate = XPathEvaluator.prototype.evaluate; Document.prototype.createExpression = XPathEvaluator.prototype.createExpression; Document.prototype.createNSResolver = x => x;
