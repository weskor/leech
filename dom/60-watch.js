// ── elements of a page's own ──

// What an element of the page's own still has to hear waits with it until the call that changed something is over (`tellOwn`), and all that waits for it goes before
// anything newer, also when a callback of another one is at work then.
let toTell = [];
// While `moveBefore` is at work: what it moves on the page stays open there.
let staysOpen = false;
const making = new Set(), homes = S.homes ??= new WeakMap();

// ── registries of a page's own ──

// Nothing here costs a page anything before a script makes a registry, or says that something is to have none (`S.scoped`).
// What is kept on an element, a shadow or a document: a registry; `null`; `false` for a shadow that the markup says stays without one; `0` when
// it was said to go by its document. Where nothing is kept it goes by its document too.
const REG = S.reg ??= Symbol('registry'), REG_HOME = S.regHome ??= Symbol('home'), REC = S.regRec ??= Symbol('record');
S.winRegs ??= new WeakMap();
// The registry of the window a document belongs to.
const globalOf = doc => doc === document ? ownRegistry : S.winRegs.get(doc) ?? null;
function regOf(x) {
  const v = x[REG];
  if (v) return v;
  if (v === null || v === false) return null;
  if (x.nodeType === 9) return globalOf(x);
  if (v === 0) return globalOf(documentOf(x));
  if (S.scoped && x.nodeType === 11 && n.isShadow(x) && n.shade(x, 128)) return null;
  return globalOf(documentOf(x));
}
function scopedNow() { if (S.scoped) return; S.scoped = true; S.kinds = true; if (S.stray) n.heedAfar(); }
function setReg(x, r, doc) {
  if (r && !r[REC].scoped) r = 0;
  x[REG] = r;
  if (r === null) { S.nulls = true; x[REG_HOME] = doc; } else if (r) r[REC].docs.add(doc);
}
// The registry something new is asked to have, or what its document has: nothing, mostly.
function askedReg(doc, o) {
  const r = o?.customElementRegistry;
  if (r === undefined) return doc[REG];
  if (r !== null && !r?.[REC]) refuse('`customElementRegistry` takes a registry or `null`');
  if (o.is !== undefined) bad('`is` and `customElementRegistry` do not go together', 'NotSupportedError');
  if (r !== null && !r[REC].scoped && r !== globalOf(doc)) bad('this is the registry of another window', 'NotSupportedError');
  scopedNow();
  return r;
}
// `createElement` once there is a registry of a page's own. `plain` makes it when no class does.
function madeScoped(doc, name, o, plain) {
  const asked = askedReg(doc, o);
  if (o?.is !== undefined) return madeAs(plain().localName, String(o.is));
  const r = asked === undefined ? globalOf(doc) : asked, d = name !== null && r ? r[REC].kinds.get(name) : undefined;
  const el = ownedBy(doc, d && !d.tag ? made(d) : plain());
  if (asked !== undefined) setReg(el, asked, doc);
  return el;
}
// What a parser read for `context` has its registry, but for what the markup says is to have none.
function readFor(context, s, runs, shades, as = context) {
  const piece = n.read(as, s, runs, shades), said = s.includes('customelementregistry');
  if (said) scopedNow();
  if (!S.scoped) return piece;
  let v = context[REG];
  // What is read for a template is for a document without a registry.
  if (context.localName === 'template') v = null; else if (v === false || context.nodeType === 11 && n.isShadow(context) && regOf(context) === null) v = null; else if (v === 0) v = undefined;
  if (v === undefined && !said) return piece;
  const doc = documentOf(context);
  const give = (x, r) => { for (const k of n.kids(x)) if (k.nodeType === 1) { const own = said && k.hasAttribute('customelementregistry') ? null : r; if (own !== undefined) setReg(k, own, doc); give(k, own); const y = n.shadowOf(k); if (y && said) give(y, undefined); } };
  give(piece, v);
  return piece;
}
// A shadow that the markup says is to have no registry: nor has what was read into it.
function keptNull(s) { if (s[REG] !== undefined) return; scopedNow(); const doc = documentOf(s); s[REG] = false; for (const x of n.find(s, '*')) if (x[REG] === undefined) setReg(x, null, doc); }
function unregisteredPage() { scopedNow(); for (const x of n.find(document, '[customelementregistry]')) { setReg(x, null, document); for (const y of n.find(x, '*')) setReg(y, null, document); } }
// A copy has the registry of what it is a copy of. When it was imported, what had none gets `other`.
function copyRegs(from, to, doc, imported, other) {
  if (from.nodeType === 1 || from.nodeType === 11 && n.isShadow(from)) {
    let v = from[REG];
    if (imported && from.nodeType === 1 && regOf(from) === null) v = other;
    if (v === false) to[REG] = v; else if (v !== undefined) setReg(to, v, doc);
    if (from.nodeType === 11 && regOf(from) === null) imported = false;
  }
  if (from.nodeType === 1) { const a = n.shadowOf(from), b = a && n.shadowOf(to); if (b) copyRegs(a, b, doc, imported, other); }
  const a = n.kids(from), b = n.kids(to);
  for (let i = 0; i < b.length; i++) if (a[i].nodeType === 1) copyRegs(a[i], b[i], doc, imported, other);
}
// What had no registry and comes to another document gets that of the window, unless what it stands in has another one.
function adoptRegs(x, top) {
  if (x[REG] === null) { const doc = documentOf(x); if (x[REG_HOME] !== doc) { const up = top ? null : x.parentNode; if (!up || up[REG] === undefined || up[REG] === 0) x[REG] = 0; else x[REG_HOME] = doc; } }
  const s = x.nodeType === 1 && n.shadowOf(x);
  if (s) { adoptRegs(s, true); }
  for (const k of n.kids(x)) if (k.nodeType === 1) adoptRegs(k, false);
}
// `f` for every element in `top`, the shadows too, in the order of the page.
function eachShady(top, f) {
  const under = x => { const s = n.shadowOf(x); if (s) eachShady(s, f); };
  if (top.nodeType === 1) { f(top); under(top); }
  if (top.nodeType === 1 || top.nodeType === 9 || top.nodeType === 11) for (const x of n.find(top, '*')) { f(x); under(x); }
}
// The classes of a registry of its own are found by `HTMLElement` only while one of them is being made.
function construct(d) {
  if (!S.scoped) return new d.C();
  const map = S.building ??= new Map(), was = map.get(d.C);
  map.set(d.C, d);
  try { return new d.C(); } finally { if (was) map.set(d.C, was); else map.delete(d.C); }
}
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
function wokenIn(x) { if ((customs.size > 0 || S.scoped) && !n.here(x) && documentOf(x) === document) for (const k of n.kids(x)) if (k.nodeType === 1) upgradeAll(k); }
// A new one by its class, as `createElement` does.
function made(d) {
  let el;
  S.busy++;
  try {
    el = construct(d);
    if (!(el instanceof HTMLElement)) refuse('the constructor did not give an element');
    if (el.localName !== d.name || el.attributes.length || el.firstChild || el.parentNode || documentOf(el) !== document) bad('the constructor gave an element that is not new', 'NotSupportedError');
    return el;
  } catch (e) { complain(e); el = n.element(d.name, 0); el[MAKES] = null; Object.setPrototypeOf(el, classes.HTMLUnknownElement.prototype); if (d.reg) setReg(el, d.reg, document); return el; } finally { S.busy--; }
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
  try { if (d.noShadow && n.shadowOf(el)) bad('this element has a shadow, which its class does not want', 'NotSupportedError'); if (construct(d) !== el) refuse('the constructor gave another element'); n.setBit(el, 256, true); }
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
function wakeAll(d) { for (const r of [document, ...n.shadesIn(document)]) for (const x of n.tagged(r, d.tag || d.name)) if ((!d.tag || n.madeFor(x) === d.name) && (!S.scoped || regOf(x) === ownRegistry)) upgrade(x, d); tellOwn(); }
function wakeScoped(r, d) { for (const doc of r[REC].docs) eachShady(doc, x => { if (x.localName === d.name && regOf(x) === r) upgrade(x, d); }); tellOwn(); }
class CustomElementRegistry {
  // One that a script makes is its own. That of the window goes by the maps of this file.
  constructor(key = undefined) {
    const scoped = key !== WAIT;
    this[REC] = { scoped, kinds: scoped ? new Map() : customs, classes: scoped ? new Map() : madeBy, waits: new Map(), docs: new Set(), defining: false };
    if (scoped) scopedNow();
  }
  define(name, C, o) {
    const me = this[REC];
    if (arguments.length < 2) refuse('`define` takes a name and a class');
    name = String(name);
    if (!canMake(C)) refuse('`define` takes a class');
    if (!isOwnName(name)) bad(`\`${name}\` cannot be the name of an element of a page's own`, 'SyntaxError');
    if (me.kinds.has(name)) bad(`\`${name}\` was defined already`, 'NotSupportedError');
    if (me.classes.has(C)) bad('this class was used already', 'NotSupportedError');
    const tag = o && o.extends !== undefined ? String(o.extends) : '';
    if (me.scoped && o && o.extends !== undefined) bad('a registry of its own takes no element that stands on another one', 'NotSupportedError');
    if (o && o.extends !== undefined && (isOwnName(tag) || n.element(tag, 0) instanceof classes.HTMLUnknownElement)) bad(`\`${tag}\` is no element that another one can stand on`, 'NotSupportedError');
    if (me.defining) bad('an element is being defined already', 'NotSupportedError');
    me.defining = true;
    let d;
    try {
      const proto = C.prototype, on = {};
      if (proto === null || typeof proto !== 'object' && typeof proto !== 'function') refuse('the class has no prototype');
      const take = k => { const f = proto[k]; if (f !== undefined) { if (typeof f !== 'function') refuse(`\`${k}\` is no function`); on[k] = f; } };
      CALLBACKS.forEach(take);
      const texts = v => v === undefined ? [] : Array.from(v, String);
      const watches = on.attributeChangedCallback ? texts(C.observedAttributes) : [], without = texts(C.disabledFeatures), own = !!C.formAssociated;
      if (own) IN_FORMS.forEach(take);
      d = { name, tag, C, on, watches: new Set(watches), stack: [], own, noInternals: without.includes('internals'), noShadow: without.includes('shadow'), reg: me.scoped ? this : undefined };
    } finally { me.defining = false; }
    me.kinds.set(name, d); me.classes.set(C, d); if (tag) S.others = true;
    S.kinds = true; if (S.stray) n.heedAfar();
    if (me.scoped) wakeScoped(this, d); else wakeAll(d);
    me.waits.get(name)?.ok(C);
  }
  get(name) { if (!arguments.length) refuse(FEW); return this[REC].kinds.get(String(name))?.C; }
  getName(C) { if (typeof C !== 'function') refuse('`getName` takes a class'); return this[REC].classes.get(C)?.name ?? null; }
  whenDefined(name) {
    name = String(name);
    if (!isOwnName(name)) return Promise.reject(new DOMException(`\`${name}\` cannot be the name of an element of a page's own`, 'SyntaxError'));
    const me = this[REC], d = me.kinds.get(name), all = me.waits;
    if (!all.has(name)) { const o = {}; o.p = new Promise(ok => { o.ok = ok; }); if (d) o.ok(d.C); all.set(name, o); }
    return all.get(name).p;
  }
  upgrade(x) {
    if (!isNode(x)) refuse('`upgrade` takes a node');
    // Most pages have neither, and then only what waits has to be looked at.
    if (!S.scoped && !shaded && documentOf(x) === document) { upgradeAll(x); return; }
    eachShady(x, e => { if (e[MAKES] === undefined && regOf(e) === this) { const d = ownKind(e); if (d) upgrade(e, d); } });
    tellOwn();
  }
  initialize(root) {
    if (!isNode(root)) refuse('`initialize` takes a node');
    const me = this[REC], doc = root.nodeType === 9 ? root : documentOf(root);
    if (!me.scoped && (root.nodeType === 9 || globalOf(doc) !== this)) bad('only a registry of its own goes on a document that is not its window\'s', 'NotSupportedError');
    scopedNow();
    // What goes by a document is looked at before that gets a registry.
    const without = [...root.nodeType === 1 ? [root] : [], ...root.nodeType === 3 ? [] : n.find(root, '*')].filter(x => regOf(x) === null);
    if (root.nodeType !== 1 && regOf(root) === null) setReg(root, this, doc);
    if (me.scoped) me.docs.add(doc);
    for (const x of without) setReg(x, this, doc);
    for (const x of [...root.nodeType === 1 ? [root] : [], ...root.nodeType === 3 ? [] : n.find(root, '*')]) if (x[MAKES] === undefined && regOf(x) === this) { const d = ownKind(x); if (d) upgrade(x, d); }
    tellOwn();
  }
}
listed(CustomElementRegistry); tagged(CustomElementRegistry);
const ownRegistry = new CustomElementRegistry(WAIT);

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
    if (had) { had.o = o; if (this[SPACED]) for (const [x, l] of this[SPACED]) this[SPACED].set(x, l.filter(e => e.of !== had)); } else this[IN].push({ at, o });
    if (!watchers.includes(this)) { watchers.push(this); lookOn(); }
  }
  disconnect() { this[IN] = []; this[LISTS] = []; this[SPACED] = null; const k = watchers.indexOf(this); if (k >= 0) { watchers.splice(k, 1); lookOn(); } }
  takeRecords() { const l = this[LISTS]; this[LISTS] = []; return l; }
}
let observersWait = false;
const upwards = x => { const l = []; for (; x; x = x.parentNode) l.push(x); return l; };
function record(kind, at, added, gone, prev, next, name, old) {
  let space = null;
  if (kind === 1) { const l = n.attrParts(at, name); space = l[1] || null; name = l[2]; }
  let rec = null, ups = null;
  for (const w of watchers) {
    let want = false, tell = false;
    for (const { at: from, o } of w[IN]) {
      if (kind === 0 ? !o.childList : kind === 1 ? !o.attributes || (o.attributeFilter && !o.attributeFilter.includes(name)) : !o.characterData) continue;
      if (from !== at && !(o.subtree && from.contains(at))) continue;
      want = true;
      if (kind === 1 ? o.attributeOldValue : o.characterDataOldValue) tell = true;
    }
    // What was taken out of something that is watched stays so until its watcher has heard of that. Those are kept by node, and only what is
    // around the change is asked: a page may take out thousands in one go.
    if (w[SPACED]) for (const from of ups ??= upwards(at)) for (const { o } of w[SPACED].get(from) ?? []) {
      if (kind === 0 ? !o.childList : kind === 1 ? !o.attributes || (o.attributeFilter && !o.attributeFilter.includes(name)) : !o.characterData) continue;
      want = true;
      if (kind === 1 ? o.attributeOldValue : o.characterDataOldValue) tell = true;
    }
    // Those are watched for what stands around them, and so is what is taken out of them.
    if (kind === 0 && gone && gone.length) {
      const all = w[IN].filter(e => e.o.subtree && (e.at === at || e.at.contains(at))).map(e => ({ o: e.o, of: e }));
      if (w[SPACED]) for (const from of ups ??= upwards(at)) for (const e of w[SPACED].get(from) ?? []) if (!all.some(x => x.of === e.of)) all.push(e);
      if (all.length) {
        const kept = w[SPACED] ??= new Map();
        for (const x of gone) { const l = kept.get(x); if (!l) kept.set(x, [...all]); else for (const e of all) if (!l.some(y => y.of === e.of)) l.push(e); }
        soonTold();
      }
    }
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
  for (const x of went) if (x.localName === 'style' || x.localName === 'link') sheets.delete(x);
  for (const x of went) { if (focused === x && (!staysOpen || !n.here(x))) lostFocus(); if (!staysOpen || !n.here(x)) leftPage(x); react(x, 'disconnectedCallback'); }
  // Only what was taken up with nothing around it counts as standing by itself.
  if (S.nulls) { const all = new Set(came); for (const x of came) if (x.nodeType === 1 && !all.has(x.parentNode)) adoptRegs(x, true); }
  // A registry is to know of every document something of it comes to.
  if (S.scoped) for (const x of came) { if (x.nodeType !== 1) continue; const s = n.shadowOf(x); for (const e of s ? [x, ...n.find(s, '*')] : [x]) e[REG]?.[REC]?.docs.add(documentOf(x)); }
  for (const x of came) {
    if (x[MAKES]?.on.adoptedCallback) movedHome(x, documentOf(x));
    // In a document that a script made only elements of a page's own hear of it.
    if (!n.here(x)) { if ((x.localName === 'track' || x.localName === 'source') && x.parentNode instanceof HTMLMediaElement && documentOf(x) === document) inFilms().came(x); if (x[MAKES] && x.isConnected) react(x, 'connectedCallback'); continue; }
    const tag = x.localName;
    if (cameEarly) { cameEarly.push(x); continue; }
    if (tag === 'script') runWritten(x);
    else if (tag === 'img') pictureCame(x);
    else if (tag === 'image') { if (x instanceof SVGElement && !x[WAIT]) watchFile(x); }
    else if (tag === 'link') watchFile(x, true);
    else if (tag === 'details') detailsCame(x);
    else if (tag === 'iframe') { if (!unread.has(x)) frameCame(x); }
    else if (tag === 'style') styleCame(x);
    else if (tag === 'meta') metaCame(x);
    else if (tag === 'source') { sourceCame(x); if (x.parentNode instanceof HTMLMediaElement) inFilms().came(x); }
    else if (tag === 'video' || tag === 'audio' || tag === 'track') filmCame(x);
    if (customs.size || S.scoped) { const d = ownKind(x); if (d) { if (x[MAKES] === undefined) upgrade(x, d); else react(x, 'connectedCallback'); } }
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
    else if (x.localName === 'image') { if ((k === 'href' || k === 'xlink:href') && x instanceof SVGElement && set[i + 2] !== set[i + 3]) watchFile(x); }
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
class ResizeObserverSize { constructor() { refuse('Illegal constructor'); } }
n.slots(ResizeObserverSize.prototype, 'inlineSize blockSize');
rows(ResizeObserverEntry, 'target contentRect contentBoxSize borderBoxSize devicePixelContentBoxSize'); rows(IntersectionObserverEntry, 'target isIntersecting isVisible intersectionRatio boundingClientRect intersectionRect rootBounds time');
class ResizeObserver {
  constructor(f) { if (typeof f !== 'function') refuse('a `ResizeObserver` takes a function'); this[OF] = f; this[IN] = new Map(); }
  observe(at, o) {
    if (!isNode(at) || at.nodeType !== 1) refuse('this takes an element');
    const box = o?.box === undefined ? 'content-box' : String(o.box);
    if (box !== 'content-box' && box !== 'border-box' && box !== 'device-pixel-content-box') refuse(`\`${box}\` is no box to observe`);
    this[IN].set(at, { was: null, box }); lookers.add(this); soonFrame();
  }
  unobserve(at) { this[IN].delete(at); if (!this[IN].size) lookers.delete(this); }
  disconnect() { this[IN].clear(); lookers.delete(this); }
  // An `IntersectionObserver` has its turn after all of these.
  [NOW]() {}
  // Tells of the elements deeper than `under` whose size is another one. Answers how deep the highest of them stands, and keeps in `left` whether others have to wait.
  [SIZED](under, left) {
    const list = [];
    let high = Infinity;
    for (const [at, o] of this[IN]) {
      if (n.isSkipped(at, true)) continue;
      const [w, h, bw, bh, pl, pt] = n.contentSize(at), now = o.box === 'border-box' ? `${bw} ${bh}` : `${w} ${h}`;
      if (now === o.was) continue;
      let deep = 0;
      for (let y = at; y; y = y.parentNode ?? y.host) deep++;
      if (deep <= under) { left.some = true; continue; }
      high = Math.min(high, deep);
      o.was = now;
      const up = at.isConnected && getComputedStyle(at).writingMode.startsWith('v');
      const size = (a, b) => [row(ResizeObserverSize, up ? { inlineSize: b, blockSize: a } : { inlineSize: a, blockSize: b })];
      list.push(row(ResizeObserverEntry, { target: at, contentRect: new DOMRect(pl, pt, w, h), contentBoxSize: size(w, h), borderBoxSize: size(bw, bh), devicePixelContentBoxSize: size(w, h) }));
    }
    if (list.length) out(this[OF], this, list, this);
    return high;
  }
}
// What a callback makes larger or smaller is told in the same frame, as long as it stands deeper than what was told before.
function tellSizes() {
  const left = { some: false };
  for (let under = 0;;) {
    let high = Infinity;
    left.some = false;
    for (const x of [...lookers]) if (x[SIZED]) high = Math.min(high, x[SIZED](under, left));
    if (high === Infinity) break;
    under = high;
    checkpoint();
  }
  if (!left.some) return;
  looks = true;
  fire(G, 'error', { message: 'ResizeObserver loop completed with undelivered notifications.', cancelable: true }, ErrorEvent);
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
      const got = n.here(at) && !n.isSkipped(at, true) ? n.uncut(at, root, ...o.more) : null, wx = got?.[4], wy = got?.[5], [bx, by, bw, bh] = got ? got.slice(8) : [0, 0, 0, 0];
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
