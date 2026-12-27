// ── elements of a page's own ──

// What an element of the page's own still has to hear waits with it until the call that changed something is over (`tellOwn`), and all that waits for it goes before
// anything newer, also when a callback of another one is at work then.
let toTell = [];
// While `moveBefore` is at work: what it moves on the page stays open there.
let staysOpen = false;
const making = new Set(), homes = S.homes ??= new WeakMap();
function waitFor(el, f, args) { const all = el[LISTS] ??= make(null); (all.told ??= []).push(f, args); toTell.push(el); }
function react(el, name, ...args) { const f = el[MAKES]?.on[name]; if (f && !making.has(el)) waitFor(el, f, args); }
function tellOwn() {
  while (toTell.length) {
    const list = toTell; toTell = [];
    for (const el of list) { const l = el[LISTS].told; while (l.length) { const f = l.shift(), args = l.shift(); if (f === null) wakeUp(el, args, l); else out(f, el, ...args); } }
  }
}
// An element that goes to another document hears from which, when its class asks.
function movedHome(el, now) { const was = homes.get(el); if (was && was !== now) { homes.set(el, now); react(el, 'adoptedCallback', was, now); } }
// What was put in something that is not on the page wakes up as well, as `innerHTML` gives it.
function wokenIn(x) { if (customs.size > 0 && !n.here(x) && documentOf(x) === document) for (const k of n.kids(x)) if (k.nodeType === 1) upgradeAll(k); }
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
// `createElement('p', { is: 'x-y' })`: what it is comes from its tag, and more from the class when there is one.
function madeAs(tag, as) { const own = customs.get(tag.toLowerCase()), el = own && !own.tag ? made(own) : n.element(tag, 0); n.makeFor(el, as); const d = customs.get(as); if (d && d.tag && d.tag === el.localName) { upgrade(el, d); tellOwn(); } return el; }
function upgrade(el, d) { if (el[MAKES] === undefined) waitFor(el, null, d); }
function wakeUp(el, d, waits) {
  if (el[MAKES] !== undefined) return;
  el[MAKES] = d;
  if (d.watches.size) for (const k of n.attrKeys(el)) { const [, space, local] = n.attrParts(el, k); if (d.watches.has(local)) react(el, 'attributeChangedCallback', local, null, n.attrAt(el, k), space || null); }
  if (el.isConnected) react(el, 'connectedCallback');
  if (d.on.adoptedCallback) S.adopts = true, homes.set(el, document);
  // What its constructor does to it is nothing it hears of.
  making.add(el); d.stack.push(el);
  // Nor does a call in it, such as `innerHTML` on its shadow, tell it what waits here.
  const rest = toTell; toTell = [];
  S.busy++;
  try { if (d.noShadow && n.shadowOf(el)) bad('this element has a shadow, which its class does not want', 'NotSupportedError'); if (new d.C() !== el) refuse('the constructor gave another element'); n.setBit(el, 256, true); }
  catch (e) { el[MAKES] = null; waits.length = 0; complain(e); return; }
  finally { toTell = rest.concat(toTell); d.stack.pop(); making.delete(el); S.busy--; checkpoint(); }
  if (d.own) joinForms(el);
}
function upgradeAll(top) { for (const x of [top, ...n.find(top, ':not(:defined)')]) if (x.nodeType === 1) { const d = ownKind(x); if (d && x[MAKES] === undefined) upgrade(x, d); const s = n.shadowOf(x); if (s) upgradeAll(s); } tellOwn(); }

// Elements of the page's own that take part in forms hear which form they are in, and whether they are switched off.
let faces = [];
function joinForms(el) { n.setBit(el, 512, true); el[LISTS] ??= make(null); el[LISTS].face = { form: null, off: false }; faces.push(new WeakRef(el)); lookOn(); lookAtFace(el); }
function lookAtFace(x) { const was = x[LISTS].face, f = n.form(x), off = n.off(x); if (f !== was.form) { was.form = f; react(x, 'formAssociatedCallback', f); } if (off !== was.off) { was.off = off; react(x, 'formDisabledCallback', off); } }
function lookAtFaces() { for (const r of faces) { const x = r.deref(); if (x) lookAtFace(x); else faces = faces.filter(y => y.deref()); } }

const CALLBACKS = ['connectedCallback', 'disconnectedCallback', 'adoptedCallback', 'connectedMoveCallback', 'attributeChangedCallback'], IN_FORMS = ['formAssociatedCallback', 'formResetCallback', 'formDisabledCallback', 'formStateRestoreCallback'];
const canMake = C => { if (typeof C !== 'function') return false; try { new (new Proxy(C, { construct: () => ({}) }))(); return true; } catch (_) { return false; } };
const isOwnName = s => /^[a-z][^\0\t\n\f\r />A-Z]*$/.test(s) && s.includes('-') && !['annotation-xml', 'color-profile', 'font-face', 'font-face-src', 'font-face-uri', 'font-face-format', 'font-face-name', 'missing-glyph'].includes(s);
let defining = false;
// All of a kind that are on the page already.
function wakeAll(d) { for (const r of [document, ...n.shadesIn(document)]) for (const x of n.tagged(r, d.tag || d.name)) if (!d.tag || n.madeFor(x) === d.name) upgrade(x, d); tellOwn(); }
class CustomElementRegistry {
  define(name, C, o) {
    if (arguments.length < 2) refuse('`define` takes a name and a class');
    name = String(name);
    if (!canMake(C)) refuse('`define` takes a class');
    if (!isOwnName(name)) bad(`\`${name}\` cannot be the name of an element of a page's own`, 'SyntaxError');
    if (customs.has(name)) bad(`\`${name}\` was defined already`, 'NotSupportedError');
    if (madeBy.has(C)) bad('this class was used already', 'NotSupportedError');
    const tag = o && o.extends !== undefined ? String(o.extends) : '';
    if (o && o.extends !== undefined && (isOwnName(tag) || n.element(tag, 0) instanceof classes.HTMLUnknownElement)) bad(`\`${tag}\` is no element that another one can stand on`, 'NotSupportedError');
    if (defining) bad('an element is being defined already', 'NotSupportedError');
    defining = true;
    let d;
    try {
      const proto = C.prototype, on = {};
      if (proto === null || typeof proto !== 'object' && typeof proto !== 'function') refuse('the class has no prototype');
      const take = k => { const f = proto[k]; if (f !== undefined) { if (typeof f !== 'function') refuse(`\`${k}\` is no function`); on[k] = f; } };
      CALLBACKS.forEach(take);
      const texts = v => v === undefined ? [] : Array.from(v, String);
      const watches = on.attributeChangedCallback ? texts(C.observedAttributes) : [], without = texts(C.disabledFeatures), own = !!C.formAssociated;
      if (own) IN_FORMS.forEach(take);
      d = { name, tag, C, on, watches: new Set(watches), stack: [], own, noInternals: without.includes('internals'), noShadow: without.includes('shadow') };
    } finally { defining = false; }
    customs.set(name, d); madeBy.set(C, d); if (tag) S.others = true;
    S.kinds = true; if (S.stray) n.heedAfar();
    wakeAll(d);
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
let watcherCount = 0;
class MutationRecord { constructor(key) { if (key !== WAIT) refuse('Illegal constructor'); } }
n.slots(MutationRecord.prototype, 'type target addedNodes removedNodes previousSibling nextSibling attributeName attributeNamespace oldValue');
class MutationObserver {
  constructor(f) { if (typeof f !== 'function') refuse('`MutationObserver` takes a function'); this[OF] = f; this[NOW] = ++watcherCount; this[SPACED] = null; this[IN] = []; this[LISTS] = []; }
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
  disconnect() { this[IN] = []; this[LISTS] = []; this[SPACED] = null; const k = watchers.indexOf(this); if (k >= 0) { watchers.splice(k, 1); lookOn(); } }
  takeRecords() { const l = this[LISTS]; this[LISTS] = []; return l; }
}
let observersWait = false;
function record(kind, at, added, gone, prev, next, name, old) {
  let space = null;
  if (kind === 1) { const l = n.attrParts(at, name); space = l[1] || null; name = l[2]; }
  let rec = null;
  for (const w of watchers) {
    let want = false, tell = false;
    for (const { at: from, o } of w[IN]) {
      if (kind === 0 ? !o.childList : kind === 1 ? !o.attributes || (o.attributeFilter && !o.attributeFilter.includes(name)) : !o.characterData) continue;
      if (from !== at && !(o.subtree && from.contains(at))) continue;
      want = true;
      if (kind === 1 ? o.attributeOldValue : o.characterDataOldValue) tell = true;
    }
    // What was taken out of something that is watched stays so until its watcher has heard of that.
    if (!want && w[SPACED]) for (const { at: from, o } of w[SPACED]) {
      if (kind === 0 ? !o.childList : kind === 1 ? !o.attributes || (o.attributeFilter && !o.attributeFilter.includes(name)) : !o.characterData) continue;
      if (from !== at && !from.contains(at)) continue;
      want = true;
      if (kind === 1 ? o.attributeOldValue : o.characterDataOldValue) tell = true;
    }
    if (kind === 0 && gone && gone.length) for (const { at: from, o } of w[IN]) if (o.subtree && (from === at || from.contains(at)) && (w[SPACED]?.length ?? 0) < 1000) { (w[SPACED] ??= []).push(...gone.map(x => ({ at: x, o }))); soonTold(); }
    if (!want) continue;
    const o = { type: ['childList', 'attributes', 'characterData'][kind], target: at, addedNodes: fixed(added || []), removedNodes: fixed(gone || []), previousSibling: prev, nextSibling: next, attributeName: name, attributeNamespace: space, oldValue: tell ? old : null };
    w[LISTS].push(rec = row(MutationRecord, o));
    soonTold();
  }
}
function soonTold() { if (!observersWait) { observersWait = true; queueMicrotask(tellObservers); } }
function tellObservers() {
  observersWait = false;
  const slots = [...slotsWait];
  slotsWait.clear();
  for (const w of watchers) w[SPACED] = null;
  for (const w of watchers.filter(x => x[LISTS].length).sort((a, b) => a[NOW] - b[NOW])) { const l = w.takeRecords(); if (l.length) out(w[OF], w, l, w); }
  for (const x of slots) fire(x, 'slotchange', { bubbles: true });
}
const settleObservers = () => false;

// One without a file and without lines has nothing to do.
function filmCame(x) { if (x.localName === 'track' ? x.parentNode instanceof HTMLMediaElement : x.namespaceURI === SPACES[0] && (x.hasAttribute('src') || x.firstElementChild)) inFilms().came(x); }
// What came with the page before it began: `begin` has a turn for each of those.
let cameEarly = [];
// What Blood says after a change of the tree.
function changed(came, went, set, changes) {
  for (let i = 0; i < changes.length; i += 9) { followChange(changes[i], changes[i + 1], changes[i + 2], changes[i + 3], changes[i + 4], changes[i + 5], changes[i + 7], changes[i + 8]); if (watchers.length) record(changes[i], changes[i + 1], changes[i + 2], changes[i + 3], changes[i + 4], changes[i + 5], changes[i + 6], changes[i + 7]); }
  if (shaded) for (let i = 0; i < changes.length; i += 9) if (changes[i] === 0 || (changes[i] === 1 && (changes[i + 6] === 'slot' || changes[i + 6] === 'name'))) {
    slotsAround(changes[i + 1], changes[i] === 1);
    if (changes[i] === 0) for (const x of changes[i + 3] ?? []) if (x.nodeType === 1) for (const k of [x, ...n.tagged(x, 'slot')]) if (k.localName === 'slot') slotGone(k);
  }
  for (const x of went) if (x.localName === 'iframe') frameWent(x); else if (films && (x[OF] && x instanceof HTMLMediaElement || x.localName === 'track')) films.went(x);
  for (const x of went) if (x.localName === 'style' || x.localName === 'link') sheets.delete(x); else if (x.localName === 'details') seenOpen.delete(x);
  for (const x of went) { if (focused === x && (!staysOpen || !n.here(x))) lostFocus(); if (!staysOpen || !n.here(x)) leftPage(x); react(x, 'disconnectedCallback'); }
  for (const x of came) {
    if (x[MAKES]?.on.adoptedCallback) movedHome(x, documentOf(x));
    // In a document that a script made only elements of a page's own hear of it.
    if (!n.here(x)) { if ((x.localName === 'track' || x.localName === 'source') && x.parentNode instanceof HTMLMediaElement && documentOf(x) === document) inFilms().came(x); if (x[MAKES] && x.isConnected) react(x, 'connectedCallback'); continue; }
    const tag = x.localName;
    if (cameEarly) { cameEarly.push(x); continue; }
    if (tag === 'script') runWritten(x);
    else if (tag === 'img') pictureCame(x);
    else if (tag === 'link') watchFile(x);
    else if (tag === 'details') detailsCame(x);
    else if (tag === 'iframe') { if (!unread.has(x)) frameCame(x); }
    else if (tag === 'style') styleCame(x);
    else if (tag === 'meta') metaCame(x);
    else if (tag === 'source') { sourceCame(x); if (x.parentNode instanceof HTMLMediaElement) inFilms().came(x); }
    else if (tag === 'video' || tag === 'audio' || tag === 'track') filmCame(x);
    if (customs.size) { const d = ownKind(x); if (d) { if (x[MAKES] === undefined) upgrade(x, d); else react(x, 'connectedCallback'); } }
  }
  for (let i = 0; i < set.length; i += 4) {
    const x = set[i], k = set[i + 1], d = x[MAKES];
    if (d && d.watches.size) { const [, space, local] = n.attrParts(x, k); if (d.watches.has(local)) react(x, 'attributeChangedCallback', local, set[i + 2], set[i + 3], space || null); }
    if (d && !d.tag) continue;
    if (k === 'popover') { if (n.bit(x, 128) && (set[i + 3] === null || x.popover !== x[PATH])) { if (x.popover === null) { hideFrom(x, true, true); soonToggle(x, 'open', 'closed'); letDown(x); } else hidePopover(x, true, true, false); } }
    else if (k === 'name' && x.localName === 'details') { if (x.open && seenOpen.has(x)) onlyOne(x); }
    else if (k === 'open' && x.localName === 'details') { if ((set[i + 2] === null) !== (set[i + 3] === null)) detailsChanged(x, set[i + 3] !== null); }
    else if (x.localName === 'iframe') { if (n.here(x)) { if (k === 'srcdoc' || (k === 'src' && !x.hasAttribute('srcdoc'))) loadFrame(x); else if (k === 'loading' && !isLazy(x)) comesNear(x); else if (k === 'name') n.nameFrame(x); } }
    else if (x.localName === 'script') { if ((x.namespaceURI === SPACES[0] ? k === 'src' : k === 'href' || k === 'xlink:href') && set[i + 2] === null && set[i + 3] !== null && n.here(x)) runWritten(x); }
    else if (k === 'src' && x instanceof HTMLMediaElement) { if (set[i + 3] !== null) inFilms().load(x); }
    else if (x.localName === 'track') { if (k === 'src' && films) films.read(x, true); }
    else if (x.localName === 'meta') { if (n.here(x) && (k === 'http-equiv' || k === 'content')) metaCame(x); }
    else if (x.localName === 'source') { if (k === 'srcset' || k === 'sizes' || k === 'media' || k === 'type') sourceCame(x); }
    else if (x.localName === 'style') { if (k === 'type' && n.here(x) && set[i + 2] !== set[i + 3]) styleCame(x); }
    else if (x.localName === 'img') { if (k === 'src' || k === 'srcset' || k === 'sizes' || (k === 'crossorigin' && set[i + 2] !== set[i + 3])) watchFile(x); }
    // `onload="this.rel = 'stylesheet'"` would go on for ever if what stays the same counted.
    else if ((k === 'href' || k === 'rel' || k === 'type' || k === 'disabled') && x.localName === 'link' && n.here(x) && set[i + 2] !== set[i + 3]) { if (k === 'disabled') sheets.delete(x); watchFile(x); }
  }
  if (faces.length) for (let i = 0; i < changes.length; i += 9) if (changes[i] === 0 || (changes[i] === 1 && ['disabled', 'form', 'id'].includes(changes[i + 6]))) { lookAtFaces(); break; }
  if (toTell.length) tellOwn();
}

// ── what is seen ──

const lookers = new Set();
class ResizeObserverEntry {} class IntersectionObserverEntry {}
rows(ResizeObserverEntry, 'target contentRect contentBoxSize borderBoxSize devicePixelContentBoxSize'); rows(IntersectionObserverEntry, 'target isIntersecting isVisible intersectionRatio boundingClientRect intersectionRect rootBounds time');
class ResizeObserver {
  constructor(f) { this[OF] = f; this[IN] = new Map(); }
  observe(at, o) { this[IN].set(at, { was: null, box: o?.box }); lookers.add(this); soonFrame(); }
  unobserve(at) { this[IN].delete(at); if (!this[IN].size) lookers.delete(this); }
  disconnect() { this[IN].clear(); lookers.delete(this); }
  [NOW]() {
    const list = [];
    for (const [at, o] of this[IN]) {
      if (n.isSkipped(at, true)) continue;
      const [w, h, bw, bh, pl, pt] = n.contentSize(at), now = o.box === 'border-box' ? `${bw} ${bh}` : `${w} ${h}`;
      if (now === (o.was ?? '0 0')) continue;
      o.was = now;
      const size = (a, b) => [{ inlineSize: a, blockSize: b }];
      list.push(row(ResizeObserverEntry, { target: at, contentRect: new DOMRect(pl, pt, w, h), contentBoxSize: size(w, h), borderBoxSize: size(bw, bh), devicePixelContentBoxSize: size(w, h) }));
    }
    if (list.length) out(this[OF], this, list, this);
  }
}
// Margins as they are written, with four of them: numbers, and whether each is a percentage.
const INCH = { px: 1, in: 96, cm: 96 / 2.54, mm: 9.6 / 2.54, q: 2.4 / 2.54, pc: 16, pt: 4 / 3 };
function fourOf(s, name) {
  const l = s.trim() === '' ? ['0px'] : s.trim().split(/\s+/), all = l.map(x => { const m = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)(%|[a-z]+)$/i.exec(x), by = m && (m[2] === '%' ? 1 : INCH[m[2].toLowerCase()]); if (!by || l.length > 4) bad(`\`${s}\` is no \`${name}\`: that is up to four sizes in pixels or percentages`, 'SyntaxError'); return m[2] === '%' ? [+m[1], true] : [Math.floor(+m[1] * by), false]; });
  const [t, r = t, b = t, l2 = r] = all;
  return [t, r, b, l2];
}
const fourText = m => m.map(([v, pct]) => v + (pct ? '%' : 'px')).join(' ');
class IntersectionObserver {
  constructor(f, o) {
    if (typeof f !== 'function') refuse('an `IntersectionObserver` takes a function');
    o ??= {};
    const root = o.root ?? null, steps = [].concat(o.threshold === undefined ? 0 : typeof o.threshold === 'object' && o.threshold ? [...o.threshold] : o.threshold).map(finite);
    if (root !== null && !(isNode(root) && (root.nodeType === 1 || root.nodeType === 9))) refuse('`root` takes an element or a document');
    if (steps.some(v => v < 0 || v > 1)) throw new RangeError('a threshold is between 0 and 1');
    const late = Math.max(0, Math.trunc(+(o.delay ?? 0)) || 0), sees = !!o.trackVisibility;
    if (sees) { if (late < 100) bad('`trackVisibility` needs a `delay` of 100 or more', 'NotSupportedError'); n.missing('`trackVisibility` of an `IntersectionObserver`'); }
    const margin = fourOf(String(o.rootMargin ?? '0px'), 'rootMargin'), inner = fourOf(String(o.scrollMargin ?? '0px'), 'scrollMargin');
    this[OF] = { f, root, margin, inner, more: inner.some(([v]) => v) ? [...inner.map(([v]) => v), ...inner.map(([, pct]) => +pct)] : [], steps: Object.freeze(steps.length ? steps.sort((a, b) => a - b) : [0]), late, next: 0, sees, list: [] };
    this[IN] = new Map();
  }
  get root() { return this[OF].root; }
  get rootMargin() { return fourText(this[OF].margin); }
  get scrollMargin() { return fourText(this[OF].inner); }
  get thresholds() { return this[OF].steps; }
  get delay() { return this[OF].late; }
  get trackVisibility() { return this[OF].sees; }
  observe(at) { if (!isNode(at) || at.nodeType !== 1) refuse('this takes an element'); if (!this[IN].has(at)) { this[IN].set(at, -1); this[OF].pack = null; } lookers.add(this); soonFrame(); }
  unobserve(at) { if (!isNode(at) || at.nodeType !== 1) refuse('this takes an element'); this[IN].delete(at); this[OF].pack = null; if (!this[IN].size) lookers.delete(this); }
  disconnect() { this[IN].clear(); this[OF].pack = null; lookers.delete(this); }
  takeRecords() { return this[OF].list.splice(0); }
  [NOW]() {
    const o = this[OF], { root, steps, margin, inner } = o, boxed = root?.nodeType === 1;
    let edge = null;
    // Not more often than was asked for.
    if (o.late) { const t = n.clock(); if (t < o.next) return; o.next = t + o.late; setTimeout(soonFrame, o.late); }
    const bare = margin.every(m => !m[0]) && (boxed || inner.every(m => !m[0]));
    if (boxed) { edge = root.getBoundingClientRect(); if (getComputedStyle(root).overflow !== 'visible') { const [l, t, w, h] = [0, 1, 2, 3].map(k => n.measure(root, k, true)); edge = new DOMRect(edge.x + l, edge.y + t, w, h); } }
    // Blood says which of them stand otherwise than before: mostly none.
    const pack = o.pack ??= [[...this[IN].keys()], [...this[IN].values()]], zero = [0, 0, 0, 0];
    for (const i of n.sights(pack[0], pack[1], root, [...(o.more.length ? o.more : [...zero, ...zero]), +boxed, ...(edge ? [edge.x, edge.y, edge.width, edge.height] : zero), ...margin.map(m => m[0]), ...margin.map(m => +m[1]), ...steps])) {
      const at = pack[0][i], was = pack[1][i];
      const got = n.here(at) ? n.uncut(at, root, ...o.more) : null, wx = got?.[4], wy = got?.[5], [bx, by, bw, bh] = got ? got.slice(8) : [0, 0, 0, 0];
      let r = null, part = 0, meets = false, cut = null;
      if (got) {
        const [vx, vy, vw, vh, , , ww, wh] = got, near = boxed || ww > 0;
        if (near) { const e = edge ? [edge.x, edge.y, edge.width, edge.height] : [wx, wy, ww, wh], far = ([v, pct], i) => pct ? v / 100 * (i % 2 ? e[2] : e[3]) : v; if (bare) r = e; else { const m = margin.map(far); if (!boxed) inner.map(far).forEach((v, i) => { m[i] += v; }); r = [e[0] - m[3], e[1] - m[0], e[2] + m[1] + m[3], e[3] + m[0] + m[2]]; } }
        const x0 = r ? Math.max(vx, Math.min(r[0], r[0] + r[2])) : vx, y0 = r ? Math.max(vy, Math.min(r[1], r[1] + r[3])) : vy, x1 = r ? Math.min(vx + vw, Math.max(r[0], r[0] + r[2])) : vx + vw, y1 = r ? Math.min(vy + vh, Math.max(r[1], r[1] + r[3])) : vy + vh, area = bw * bh;
        meets = vw >= 0 && x1 >= x0 && y1 >= y0;
        if (meets) { cut = [x0, y0, x1 - x0, y1 - y0]; part = area ? Math.min(1, (x1 - x0) * (y1 - y0) / area) : 1; }
      } else r = [0, 0, 0, 0];
      let k = 0;
      if (meets) while (k < steps.length && steps[k] <= part) k++;
      if (k === was) continue;
      this[IN].set(at, pack[1][i] = k);
      if (!o.list.length) later(() => { const list = o.list.splice(0); if (list.length) out(o.f, this, list, this); });
      o.list.push(row(IntersectionObserverEntry, { target: at, isIntersecting: k > 0, isVisible: false, intersectionRatio: part, boundingClientRect: new DOMRect(bx, by, bw, bh), intersectionRect: cut ? new DOMRect(...cut) : new DOMRect(), rootBounds: r && (got && !edge ? new DOMRect(r[0] - wx, r[1] - wy, r[2], r[3]) : new DOMRect(...r)), time: n.clock() }));
    }
  }
}
