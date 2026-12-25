// ── elements of a page's own ──

function react(el, name, ...args) { const d = el[MAKES], f = d && d.on[name]; if (f) out(f, el, ...args); }
// A new one by its class, as `createElement` does.
function made(d) {
  let el;
  S.busy++;
  try {
    el = new d.C();
    if (!(el instanceof HTMLElement)) refuse('the constructor did not give an element');
    if (el.localName !== d.name || el.attributes.length || el.firstChild || el.parentNode) bad('the constructor gave an element that is not new', 'NotSupportedError');
    return el;
  } catch (e) { complain(e); el = n.element(d.name, 0); el[MAKES] = null; Object.setPrototypeOf(el, classes.HTMLUnknownElement.prototype); return el; } finally { S.busy--; }
}
function upgrade(el, d) {
  if (el[MAKES] !== undefined) return;
  el[MAKES] = d;
  const names = d.watches.size ? el.getAttributeNames().filter(k => d.watches.has(k)) : [], on = el.isConnected;
  d.stack.push(el);
  S.busy++;
  try { if (d.noShadow && n.shadowOf(el)) bad('this element has a shadow, which its class does not want', 'NotSupportedError'); if (new d.C() !== el) refuse('the constructor gave another element'); n.setBit(el, 256, true); }
  catch (e) { el[MAKES] = null; complain(e); return; }
  finally { d.stack.pop(); S.busy--; checkpoint(); }
  for (const k of names) react(el, 'attributeChangedCallback', k, null, el.getAttribute(k), null);
  if (on && el.isConnected) react(el, 'connectedCallback');
  if (d.own) joinForms(el);
}
function upgradeAll(top) { for (const x of [top, ...n.find(top, ':not(:defined)')]) if (x.nodeType === 1) { const d = customs.get(x.localName); if (d && x[MAKES] === undefined) upgrade(x, d); const s = n.shadowOf(x); if (s) upgradeAll(s); } }

// Elements of the page's own that take part in forms hear which form they are in, and whether they are switched off.
let faces = [];
function joinForms(el) { n.setBit(el, 512, true); el[LISTS] ??= make(null); el[LISTS].face = { form: null, off: false }; faces.push(new WeakRef(el)); lookOn(); lookAtFace(el); }
function lookAtFace(x) { const was = x[LISTS].face, f = n.form(x), off = n.off(x); if (f !== was.form) { was.form = f; react(x, 'formAssociatedCallback', f); } if (off !== was.off) { was.off = off; react(x, 'formDisabledCallback', off); } }
function lookAtFaces() { for (const r of faces) { const x = r.deref(); if (x) lookAtFace(x); else faces = faces.filter(y => y.deref()); } }

const CALLBACKS = ['connectedCallback', 'disconnectedCallback', 'adoptedCallback', 'connectedMoveCallback', 'attributeChangedCallback'], IN_FORMS = ['formAssociatedCallback', 'formResetCallback', 'formDisabledCallback', 'formStateRestoreCallback'];
const canMake = C => { if (typeof C !== 'function') return false; try { new (new Proxy(C, { construct: () => ({}) }))(); return true; } catch (_) { return false; } };
const isOwnName = s => /^[a-z][^\0\t\n\f\r />A-Z]*$/.test(s) && s.includes('-') && !['annotation-xml', 'color-profile', 'font-face', 'font-face-src', 'font-face-uri', 'font-face-format', 'font-face-name', 'missing-glyph'].includes(s);
let defining = false;
class CustomElementRegistry {
  define(name, C, o) {
    if (arguments.length < 2) refuse('`define` takes a name and a class');
    name = String(name);
    if (!canMake(C)) refuse('`define` takes a class');
    if (!isOwnName(name)) bad(`\`${name}\` cannot be the name of an element of a page's own`, 'SyntaxError');
    if (customs.has(name)) bad(`\`${name}\` was defined already`, 'NotSupportedError');
    if (madeBy.has(C)) bad('this class was used already', 'NotSupportedError');
    if (o && o.extends !== undefined) { n.missing('`extends` for elements of a page\'s own'); return; }
    if (defining) bad('an element is being defined already', 'NotSupportedError');
    defining = true;
    let d;
    try {
      const proto = C.prototype, on = {};
      if (proto === null || typeof proto !== 'object') refuse('the class has no prototype');
      const take = k => { const f = proto[k]; if (f !== undefined) { if (typeof f !== 'function') refuse(`\`${k}\` is no function`); on[k] = f; } };
      CALLBACKS.forEach(take);
      const texts = v => v === undefined ? [] : Array.from(v, String);
      const watches = on.attributeChangedCallback ? texts(C.observedAttributes) : [], without = texts(C.disabledFeatures), own = !!C.formAssociated;
      if (own) IN_FORMS.forEach(take);
      d = { name, C, on, watches: new Set(watches), stack: [], own, noInternals: without.includes('internals'), noShadow: without.includes('shadow') };
    } finally { defining = false; }
    customs.set(name, d); madeBy.set(C, d);
    const all = r => { for (const x of n.tagged(r, name)) upgrade(x, d); for (const x of n.find(r, ':defined')) { const s = n.shadowOf(x); if (s) all(s); } };
    all(document);
    this[WAIT]?.get(name)?.ok(C);
  }
  get(name) { return customs.get(String(name))?.C; }
  getName(C) { if (typeof C !== 'function') refuse('`getName` takes a class'); return madeBy.get(C)?.name ?? null; }
  whenDefined(name) {
    name = String(name);
    if (!isOwnName(name)) return Promise.reject(new DOMException(`\`${name}\` cannot be the name of an element of a page's own`, 'SyntaxError'));
    const d = customs.get(name), all = this[WAIT] || (this[WAIT] = new Map());
    if (!all.has(name)) { const o = {}; o.p = new Promise(ok => { o.ok = ok; }); if (d) o.ok(d.C); all.set(name, o); }
    return all.get(name).p;
  }
  upgrade(x) { if (!isNode(x)) refuse('`upgrade` takes a node'); upgradeAll(x); }
}
listed(CustomElementRegistry); tagged(CustomElementRegistry);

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
    if ((o.attributeOldValue || o.attributeFilter !== undefined) && !o.attributes || o.characterDataOldValue && !o.characterData) refuse('`observe` asks for more of something it does not look at');
    if (!o.childList && !o.attributes && !o.characterData) refuse('`observe` has to be told what to look at');
    const had = this[IN].find(x => x.at === at);
    if (had) had.o = o; else this[IN].push({ at, o });
    if (!watchers.includes(this)) { watchers.push(this); lookOn(); }
  }
  disconnect() { this[IN] = []; this[LISTS] = []; const k = watchers.indexOf(this); if (k >= 0) { watchers.splice(k, 1); lookOn(); } }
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
    soonTold();
  }
}
function soonTold() { if (!observersWait) { observersWait = true; queueMicrotask(tellObservers); } }
function tellObservers() {
  observersWait = false;
  const slots = [...slotsWait];
  slotsWait.clear();
  for (const w of watchers.filter(x => x[LISTS].length)) { const l = w.takeRecords(); if (l.length) out(w[OF], w, l, w); }
  for (const x of slots) fire(x, 'slotchange', { bubbles: true });
}
const settleObservers = () => false;

// What Blood says after a change of the tree.
function changed(came, went, set, changes) {
  for (let i = 0; i < changes.length; i += 9) { followChange(changes[i], changes[i + 1], changes[i + 2], changes[i + 3], changes[i + 4], changes[i + 5], changes[i + 7], changes[i + 8]); if (watchers.length) record(changes[i], changes[i + 1], changes[i + 2], changes[i + 3], changes[i + 4], changes[i + 5], changes[i + 6], changes[i + 7]); }
  if (shaded) for (let i = 0; i < changes.length; i += 9) if (changes[i] === 0 || (changes[i] === 1 && (changes[i + 6] === 'slot' || changes[i + 6] === 'name'))) {
    slotsAround(changes[i + 1], changes[i] === 1);
    if (changes[i] === 0) for (const x of changes[i + 3] ?? []) if (x.nodeType === 1) for (const k of [x, ...n.tagged(x, 'slot')]) if (k.localName === 'slot') slotGone(k);
  }
  for (const x of went) if (x.localName === 'iframe') frameWent(x);
  for (const x of went) if (x.localName === 'style' || x.localName === 'link') sheets.delete(x);
  for (const x of went) if (!x.isConnected) { if (focused === x) lostFocus(); leftPage(x); react(x, 'disconnectedCallback'); }
  for (const x of came) {
    if (!x.isConnected) continue;
    const tag = x.localName;
    if (tag === 'script') runWritten(x);
    else if (tag === 'img') watchFile(x);
    else if (tag === 'link') watchFile(x);
    else if (tag === 'details') detailsCame(x);
    else if (tag === 'iframe') { if (!unread.has(x)) frameCame(x); }
    else if (tag === 'style') { if (/@import/i.test(x.textContent)) { files.set(x, true); later(lookAtFiles); } else later(() => fire(x, 'load')); }
    else { const d = customs.get(tag); if (d) { if (x[MAKES] === undefined) upgrade(x, d); else react(x, 'connectedCallback'); } }
  }
  for (let i = 0; i < set.length; i += 4) {
    const x = set[i], k = set[i + 1], d = x[MAKES];
    if (d) { if (d.watches.has(k)) react(x, 'attributeChangedCallback', k, set[i + 2], set[i + 3], null); }
    else if (k === 'popover') { if (n.bit(x, 128) && (set[i + 3] === null || x.popover !== x[PATH])) { if (x.popover === null) { hideFrom(x, true, true); soonToggle(x, 'open', 'closed'); letDown(x); } else hidePopover(x, true, true, false); } }
    else if (k === 'open' && x.localName === 'details') { if ((set[i + 2] === null) !== (set[i + 3] === null)) detailsChanged(x, set[i + 3] !== null); }
    else if (x.localName === 'iframe') { if (x.isConnected) { if (k === 'srcdoc' || (k === 'src' && !x.hasAttribute('srcdoc'))) loadFrame(x); else if (k === 'name') n.nameFrame(x); } }
    else if (k === 'src' && x.localName === 'script' && x.isConnected) runWritten(x);
    else if ((k === 'src' || k === 'srcset') && x.localName === 'img') watchFile(x);
    else if ((k === 'href' || k === 'rel' || k === 'disabled') && x.localName === 'link' && x.isConnected) { if (k === 'disabled') sheets.delete(x); watchFile(x); }
  }
  if (faces.length) for (let i = 0; i < changes.length; i += 9) if (changes[i] === 0 || (changes[i] === 1 && ['disabled', 'form', 'id'].includes(changes[i + 6]))) { lookAtFaces(); break; }
}

// ── what is seen ──

const lookers = new Set();
class ResizeObserverEntry {} class IntersectionObserverEntry {}
rows(ResizeObserverEntry, 'target contentRect contentBoxSize borderBoxSize devicePixelContentBoxSize'); rows(IntersectionObserverEntry, 'target isIntersecting intersectionRatio boundingClientRect intersectionRect rootBounds time');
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
      list.push(row(ResizeObserverEntry, { target: at, contentRect: new DOMRect(pl, pt, w, h), contentBoxSize: size(w, h), borderBoxSize: size(bw, bh), devicePixelContentBoxSize: size(w, h) }));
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
      const b = at.getBoundingClientRect(), left = at.isConnected ? n.uncut(at, this.root?.nodeType === 1 ? this.root : null) : null, [vx, vy, vw, vh] = left ?? [0, 0, 0, 0];
      const x0 = Math.max(vx, r.left), y0 = Math.max(vy, r.top), x1 = Math.min(vx + vw, r.right), y1 = Math.min(vy + vh, r.bottom), meets = left && x1 >= x0 && y1 >= y0;
      const area = b.width * b.height, part = meets ? area ? (x1 - x0) * (y1 - y0) / area : 1 : 0;
      let k = 0; if (meets) while (k < this.thresholds.length && this.thresholds[k] <= part) k++;
      const now = meets ? k + 1 : 0;
      if (now === was) continue;
      this[IN].set(at, now);
      list.push(row(IntersectionObserverEntry, { target: at, isIntersecting: !!meets && k > 0, intersectionRatio: part, boundingClientRect: b, intersectionRect: meets ? new DOMRect(x0, y0, x1 - x0, y1 - y0) : new DOMRect(), rootBounds: r, time: n.clock() }));
    }
    if (list.length) out(this[OF], this, list, this);
  }
}
class PerformanceObserver { constructor() {} observe() {} disconnect() {} takeRecords() { return []; } static get supportedEntryTypes() { return []; } }
