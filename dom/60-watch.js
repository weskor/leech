// ── elements of a page's own ──

function react(el, name, ...args) { const d = el[MAKES], f = d && d.on[name]; if (f) out(f, el, ...args); }
// A new one by its class, as `createElement` does.
function made(d) {
  try {
    const el = new d.C();
    if (!(el instanceof HTMLElement)) refuse('the constructor did not give an element');
    return el;
  } catch (e) { complain(e); return n.element(d.name, 0); }
}
function upgrade(el, d) {
  if (el[MAKES] !== undefined) return;
  el[MAKES] = d;
  const names = d.watches.size ? el.getAttributeNames().filter(k => d.watches.has(k)) : [];
  d.stack.push(el);
  busy++;
  try { if (new d.C() !== el) refuse('the constructor gave another element'); n.setBit(el, 256, true); }
  catch (e) { el[MAKES] = null; complain(e); return; }
  finally { d.stack.pop(); busy--; checkpoint(); }
  for (const k of names) react(el, 'attributeChangedCallback', k, null, el.getAttribute(k), null);
  if (el.isConnected) react(el, 'connectedCallback');
}
function upgradeAll(top) { for (const x of [top, ...n.find(top, ':not(:defined)')]) if (x.nodeType === 1) { const d = customs.get(x.localName); if (d && x[MAKES] === undefined) upgrade(x, d); const s = n.shadowOf(x); if (s) upgradeAll(s); } }
class CustomElementRegistry {
  define(name, C, o) {
    name = String(name);
    if (typeof C !== 'function' || !C.prototype) refuse('`define` takes a class');
    if (!/^[a-z][^A-Z\s/>]*-[^A-Z\s/>]*$/.test(name)) bad(`\`${name}\` cannot be the name of an element of a page's own`, 'SyntaxError');
    if (customs.has(name)) bad(`\`${name}\` was defined already`, 'NotSupportedError');
    if (madeBy.has(C)) bad('this class was used already', 'NotSupportedError');
    if (o && o.extends) { n.missing('`extends` for elements of a page\'s own'); return; }
    const on = {};
    for (const k of ['connectedCallback', 'disconnectedCallback', 'adoptedCallback', 'attributeChangedCallback', 'connectedMoveCallback', 'formAssociatedCallback', 'formDisabledCallback', 'formResetCallback', 'formStateRestoreCallback']) if (typeof C.prototype[k] === 'function') on[k] = C.prototype[k];
    const d = { name, C, on, watches: new Set(on.attributeChangedCallback ? C.observedAttributes ?? [] : []), stack: [], own: !!C.formAssociated };
    customs.set(name, d); madeBy.set(C, d);
    const all = r => { for (const x of n.tagged(r, name)) upgrade(x, d); for (const x of n.find(r, ':defined')) { const s = n.shadowOf(x); if (s) all(s); } };
    all(document);
    this[WAIT]?.get(name)?.ok(C);
  }
  get(name) { return customs.get(name)?.C; }
  getName(C) { return madeBy.get(C)?.name ?? null; }
  whenDefined(name) { const d = customs.get(name); if (d) return Promise.resolve(d.C); const all = this[WAIT] || (this[WAIT] = new Map()); if (!all.has(name)) { const o = {}; o.p = new Promise(ok => { o.ok = ok; }); all.set(name, o); } return all.get(name).p; }
  upgrade(x) { upgradeAll(x); }
}

// ── who waits for changes ──

const watchers = [];
class MutationRecord { constructor(o) { Object.assign(this, o); } }
class MutationObserver {
  constructor(f) { if (typeof f !== 'function') refuse('`MutationObserver` takes a function'); this[OF] = f; this[IN] = []; this[LISTS] = []; }
  observe(at, o = {}) {
    if (!isNode(at)) refuse('`observe` takes a node');
    o = { ...o };
    if (o.attributes === undefined && (o.attributeOldValue !== undefined || o.attributeFilter !== undefined)) o.attributes = true;
    if (o.characterData === undefined && o.characterDataOldValue !== undefined) o.characterData = true;
    if (!o.childList && !o.attributes && !o.characterData) refuse('`observe` has to be told what to look at');
    const had = this[IN].find(x => x.at === at);
    if (had) had.o = o; else this[IN].push({ at, o });
    if (!watchers.includes(this)) { watchers.push(this); n.watch(watchers.length); }
  }
  disconnect() { this[IN] = []; this[LISTS] = []; const k = watchers.indexOf(this); if (k >= 0) { watchers.splice(k, 1); n.watch(watchers.length); } }
  takeRecords() { const l = this[LISTS]; this[LISTS] = []; return l; }
}
let observersWait = false;
function record(kind, at, added, gone, prev, next, name, old) {
  let rec = null;
  for (const w of watchers) {
    let want = false, tell = false;
    for (const { at: from, o } of w[IN]) {
      if (kind === 0 ? !o.childList : kind === 1 ? !o.attributes || (o.attributeFilter && !o.attributeFilter.includes(name)) : !o.characterData) continue;
      if (from !== at && !(o.subtree && from.contains(at))) continue;
      want = true;
      if (kind === 1 ? o.attributeOldValue : o.characterDataOldValue) tell = true;
    }
    if (!want) continue;
    const o = { type: ['childList', 'attributes', 'characterData'][kind], target: at, addedNodes: fixed(added || []), removedNodes: fixed(gone || []), previousSibling: prev, nextSibling: next, attributeName: name, attributeNamespace: null, oldValue: tell ? old : null };
    w[LISTS].push(rec = new MutationRecord(o));
    if (!observersWait) { observersWait = true; queueMicrotask(tellObservers); }
  }
}
function tellObservers() { observersWait = false; for (const w of [...watchers]) { const l = w.takeRecords(); if (l.length) out(w[OF], w, l, w); } }
const settleObservers = () => false;

// What Blood says after a change of the tree.
function changed(came, went, set, changes) {
  for (let i = 0; i < changes.length; i += 8) record(changes[i], changes[i + 1], changes[i + 2], changes[i + 3], changes[i + 4], changes[i + 5], changes[i + 6], changes[i + 7]);
  for (const x of went) if (!x.isConnected) { if (focused === x) lostFocus(); react(x, 'disconnectedCallback'); }
  for (const x of came) {
    if (!x.isConnected) continue;
    const tag = x.localName;
    if (tag === 'script') runWritten(x);
    else if (tag === 'img') watchFile(x);
    else if (tag === 'link') watchFile(x);
    else if (tag === 'style') later(() => fire(x, 'load'));
    else { const d = customs.get(tag); if (d) { if (x[MAKES] === undefined) upgrade(x, d); else react(x, 'connectedCallback'); } }
  }
  for (let i = 0; i < set.length; i += 4) {
    const x = set[i], k = set[i + 1], d = x[MAKES];
    if (d) { if (d.watches.has(k)) react(x, 'attributeChangedCallback', k, set[i + 2], set[i + 3], null); }
    else if (k === 'src' && x.localName === 'script' && x.isConnected) runWritten(x);
    else if ((k === 'src' || k === 'srcset') && x.localName === 'img') watchFile(x);
    else if ((k === 'href' || k === 'rel') && x.localName === 'link' && x.isConnected) watchFile(x);
  }
}

// ── what is seen ──

const lookers = new Set();
class ResizeObserver {
  constructor(f) { this[OF] = f; this[IN] = new Map(); }
  observe(at, o) { this[IN].set(at, { was: null, box: o?.box }); lookers.add(this); soonFrame(); }
  unobserve(at) { this[IN].delete(at); if (!this[IN].size) lookers.delete(this); }
  disconnect() { this[IN].clear(); lookers.delete(this); }
  [NOW]() {
    const list = [];
    for (const [at, o] of this[IN]) {
      const [w, h, bw, bh, pl, pt] = n.contentSize(at), now = o.box === 'border-box' ? `${bw} ${bh}` : `${w} ${h}`;
      if (now === (o.was ?? '0 0')) continue;
      o.was = now;
      const size = (a, b) => [{ inlineSize: a, blockSize: b }];
      list.push({ target: at, contentRect: new DOMRect(pl, pt, w, h), contentBoxSize: size(w, h), borderBoxSize: size(bw, bh), devicePixelContentBoxSize: size(w, h) });
    }
    if (list.length) out(this[OF], this, list, this);
  }
}
class IntersectionObserver {
  constructor(f, o = {}) {
    this[OF] = f; this[IN] = new Map(); this.root = o.root ?? null; this.rootMargin = o.rootMargin ?? '0px 0px 0px 0px'; this.thresholds = [].concat(o.threshold ?? 0).sort((a, b) => a - b);
    const m = this.rootMargin.trim().split(/\s+/); const [t, r = t, b = t, l = r] = m;
    this[WAIT] = [t, r, b, l].map(s => [parseFloat(s) || 0, s.endsWith('%')]);
  }
  observe(at) { if (!this[IN].has(at)) this[IN].set(at, -1); lookers.add(this); soonFrame(); }
  unobserve(at) { this[IN].delete(at); if (!this[IN].size) lookers.delete(this); }
  disconnect() { this[IN].clear(); lookers.delete(this); }
  takeRecords() { return []; }
  [NOW]() {
    const r0 = this.root && this.root.nodeType === 1 ? this.root.getBoundingClientRect() : new DOMRect(0, 0, G.innerWidth, G.innerHeight), m = this[WAIT].map(([v, pct], i) => pct ? v / 100 * (i % 2 ? r0.width : r0.height) : v);
    const r = new DOMRect(r0.x - m[3], r0.y - m[0], r0.width + m[1] + m[3], r0.height + m[0] + m[2]), list = [];
    for (const [at, was] of this[IN]) {
      const b = at.getBoundingClientRect(), shown = at.isConnected && n.measure(at, 6) === 1;
      const x0 = Math.max(b.left, r.left), y0 = Math.max(b.top, r.top), x1 = Math.min(b.right, r.right), y1 = Math.min(b.bottom, r.bottom), meets = shown && x1 >= x0 && y1 >= y0;
      const area = b.width * b.height, part = meets ? area ? (x1 - x0) * (y1 - y0) / area : 1 : 0;
      let k = 0; if (meets) while (k < this.thresholds.length && this.thresholds[k] <= part) k++;
      const now = meets ? k + 1 : 0;
      if (now === was) continue;
      this[IN].set(at, now);
      list.push({ target: at, isIntersecting: meets && (k > 0), intersectionRatio: part, boundingClientRect: b, intersectionRect: meets ? new DOMRect(x0, y0, x1 - x0, y1 - y0) : new DOMRect(), rootBounds: r, time: n.clock() });
    }
    if (list.length) out(this[OF], this, list, this);
  }
}
class PerformanceObserver { constructor() {} observe() {} disconnect() {} takeRecords() { return []; } static get supportedEntryTypes() { return []; } }
