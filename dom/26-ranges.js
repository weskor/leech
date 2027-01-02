// ── walks over the tree ──

const NodeFilter = Object.assign(function NodeFilter() { refuse('Illegal constructor'); }, { FILTER_ACCEPT: 1, FILTER_REJECT: 2, FILTER_SKIP: 3, SHOW_ALL: 0xFFFFFFFF, SHOW_ELEMENT: 1, SHOW_ATTRIBUTE: 2, SHOW_TEXT: 4, SHOW_CDATA_SECTION: 8, SHOW_ENTITY_REFERENCE: 16, SHOW_ENTITY: 32, SHOW_PROCESSING_INSTRUCTION: 64, SHOW_COMMENT: 128, SHOW_DOCUMENT: 256, SHOW_DOCUMENT_TYPE: 512, SHOW_DOCUMENT_FRAGMENT: 1024, SHOW_NOTATION: 2048 });
function walkFrom(x, key, root, what, filter) { if (key !== WAIT) refuse('Illegal constructor'); if (!isNode(root)) refuse('a walk starts at a node'); x[OF] = { root, whatToShow: what === undefined ? 0xFFFFFFFF : what >>> 0, filter: filter ?? null, busy: false }; }
// What the filter of a walk says of a node.
function sifted(x) {
  const o = this[OF], f = o.filter;
  if (o.busy) bad('a filter walks on by itself', 'InvalidStateError');
  if (!(o.whatToShow >>> (x.nodeType - 1) & 1)) return 3;
  if (!f) return 1;
  o.busy = true;
  try { return (typeof f === 'function' ? f(x) : f.acceptNode(x)) & 0xFFFF; } finally { o.busy = false; }
}
class TreeWalker {
  constructor(...a) { walkFrom(this, ...a); this[IN] = this[OF].root; }
  get currentNode() { return this[IN]; }
  set currentNode(x) { if (!isNode(x)) refuse('a walk goes from node to node'); this[IN] = x; }
  nextNode() {
    let x = this[IN], how = 1;
    for (;;) {
      while (how !== 2 && x.firstChild) { x = x.firstChild; how = this[NOW](x); if (how === 1) return this[IN] = x; }
      let up = x, next = null;
      for (; up; up = up.parentNode) { if (up === this[OF].root) return null; next = up.nextSibling; if (next) break; }
      if (!next) return null;
      x = next; how = this[NOW](x);
      if (how === 1) return this[IN] = x;
    }
  }
  previousNode() {
    let x = this[IN];
    while (x !== this[OF].root) {
      for (let y = x.previousSibling; y; y = x.previousSibling) { x = y; let how = this[NOW](x); while (how !== 2 && x.lastChild) { x = x.lastChild; how = this[NOW](x); } if (how === 1) return this[IN] = x; }
      if (x === this[OF].root || !x.parentNode) return null;
      x = x.parentNode;
      if (this[NOW](x) === 1) return this[IN] = x;
    }
    return null;
  }
  parentNode() { let x = this[IN]; while (x && x !== this[OF].root) { x = x.parentNode; if (x && this[NOW](x) === 1) return this[IN] = x; } return null; }
  [MAKES](first, next) {
    let x = this[IN][first];
    while (x) {
      const how = this[NOW](x);
      if (how === 1) return this[IN] = x;
      if (how === 3 && x[first]) { x = x[first]; continue; }
      while (x) { if (x[next]) { x = x[next]; break; } const up = x.parentNode; if (!up || up === this[OF].root || up === this[IN]) return null; x = up; }
    }
    return null;
  }
  firstChild() { return this[MAKES]('firstChild', 'nextSibling'); }
  lastChild() { return this[MAKES]('lastChild', 'previousSibling'); }
  [STOP](first, next) {
    let x = this[IN];
    if (x === this[OF].root) return null;
    for (;;) {
      let y = x[next];
      while (y) { x = y; const how = this[NOW](x); if (how === 1) return this[IN] = x; y = x[first]; if (how === 2 || !y) y = x[next]; }
      x = x.parentNode;
      if (!x || x === this[OF].root || this[NOW](x) === 1) return null;
    }
  }
  nextSibling() { return this[STOP]('firstChild', 'nextSibling'); }
  previousSibling() { return this[STOP]('lastChild', 'previousSibling'); }
}
// The node after all that is in `x`, inside `root`.
const past = (x, root) => { while (x && x !== root && !x.nextSibling) x = x.parentNode; return x && x !== root ? x.nextSibling : null; };
const deepest = x => { while (x.lastChild) x = x.lastChild; return x; };
class NodeIterator {
  constructor(...a) { walkFrom(this, ...a); this[IN] = { at: this[OF].root, before: true }; goAlong(this); }
  get referenceNode() { return this[IN].at; }
  get pointerBeforeReferenceNode() { return this[IN].before; }
  nextNode() { let { at, before } = this[IN]; for (;;) { if (before) before = false; else { at = at.firstChild ?? past(at, this[OF].root); if (!at) return null; } if (this[NOW](at) === 1) { this[IN] = { at, before }; return at; } } }
  previousNode() { let { at, before } = this[IN]; for (;;) { if (!before) before = true; else { if (at === this[OF].root) return null; at = at.previousSibling ? deepest(at.previousSibling) : at.parentNode; if (!at) return null; } if (this[NOW](at) === 1) { this[IN] = { at, before }; return at; } } }
  detach() {}
  [HEARS](up, x, k, prev, next) {
    const o = this[IN];
    if (!x.contains(o.at) || x.contains(this[OF].root)) return;
    if (o.before) { const y = next ?? past(up, this[OF].root); if (y) { o.at = y; return; } o.before = false; }
    o.at = prev ? deepest(prev) : up;
  }
}
for (const C of [NodeIterator, TreeWalker]) { C.prototype[NOW] = sifted; n.slots(C.prototype, 'root whatToShow filter'); listed(C); }

// ── ranges and walks that go along when the tree changes ──

let follows = [];
const lookOn = () => n.watch(watchers.length + (follows.length ? 1 : 0) + (shaded ? 1 : 0) + (faces.length ? 1 : 0), follows.length > 0);
function goAlong(x) { follows.push(new WeakRef(x)); if (follows.length === 1) lookOn(); }
function eachFollower(f) { let gone = false; for (const r of follows) { const x = r.deref(); if (x) f(x); else gone = true; } if (gone) { follows = follows.filter(r => r.deref()); if (!follows.length) lookOn(); } }
S.plan ??= null;
function followChange(kind, at, added, gone, prev, next, old, place) {
  if (!follows.length || kind === 1) return;
  if (kind === 2) { const [from, count, len] = S.plan ?? [0, old.length, at.length]; eachFollower(r => { if (r instanceof Range) r[STOP](at, from, count, len); }); return; }
  eachFollower(r => { for (const x of gone) r[HEARS](at, x, place, prev, next); if (added.length && r instanceof Range) r[NOW](at, place, added.length); });
}
function replaceIn(x, at, count, s) {
  at >>>= 0; count >>>= 0;
  const d = x.data;
  if (at > d.length) bad('past the end of the text', 'IndexSizeError');
  count = Math.min(count, d.length - at);
  S.plan = [at, count, s.length];
  try { n.setData(x, d.slice(0, at) + s + d.slice(at + count)); } finally { S.plan = null; }
}
CharacterData.prototype.replaceData = function replaceData(offset, count, data) { if (arguments.length < 3) refuse('`replaceData` takes three things'); replaceIn(this, offset, count, String(data)); };
Text.prototype.splitText = function splitText(at) {
  if (!arguments.length) refuse(FEW);
  at >>>= 0;
  const d = this.data;
  if (at > d.length) bad('past the end of the text', 'IndexSizeError');
  const t = this.nodeType === 4 ? n.rawText(d.slice(at)) : n.text(d.slice(at)), up = this.parentNode;
  // Who watches hears of the shorter text first, as in Chromium; ranges go by where they were before that.
  const had = [];
  if (up && follows.length) eachFollower(r => { if (r instanceof Range) { const o = r[OF]; had.push([o, o.a === this && o.i > at ? o.i - at : 0, o.b === this && o.j > at ? o.j - at : 0]); } });
  replaceIn(this, at, d.length - at, '');
  if (up) {
    up.insertBefore(t, this.nextSibling);
    if (had.length) { const k = placeOf(this); for (const [o, i, j] of had) { if (i) { o.a = t; o.i = i; } if (j) { o.b = t; o.j = j; } if (o.a === up && o.i === k + 1) o.i++; if (o.b === up && o.j === k + 1) o.j++; } }
  }
  return t;
};
Node.prototype.normalize = function normalize() {
  const all = n.find ? AXES.descendant(this).filter(x => x.nodeType === 3) : [];
  for (const x of all) {
    if (!x.parentNode) continue;
    if (x.length === 0) { x.remove(); continue; }
    const list = [];
    for (let y = x.nextSibling; y && y.nodeType === 3; y = y.nextSibling) list.push(y);
    if (!list.length) continue;
    let len = x.length;
    // Who watches hears of the texts one at a time: what is added to the first, and that the other one goes.
    const each = watchers.length > 0;
    if (!each && list.some(y => y.length)) replaceIn(x, len, 0, list.map(y => y.data).join(''));
    for (const y of list) {
      // An empty one goes as any other node does, so who stood in it stands where it was.
      if (!y.length) { y.remove(); continue; }
      if (each) replaceIn(x, len, 0, y.data);
      if (follows.length) { const up = y.parentNode, k = placeOf(y); eachFollower(r => { if (r instanceof Range) { const o = r[OF]; if (o.a === y) { o.a = x; o.i += len; } else if (o.a === up && o.i === k) { o.a = x; o.i = len; } if (o.b === y) { o.b = x; o.j += len; } else if (o.b === up && o.j === k) { o.b = x; o.j = len; } } }); }
      len += y.length;
      if (each || follows.length) y.remove();
    }
    if (!each && !follows.length) for (const y of list) if (y.parentNode) y.remove();
  }
};

// ── ranges ──

const isText = x => x.nodeType === 3 || x.nodeType === 4, isLetters = x => isText(x) || x.nodeType === 8 || x.nodeType === 7;
const sizeOf = x => isLetters(x) ? x.length : x.nodeType === 10 || x.nodeType === 2 ? 0 : n.kids(x).length;
const placeOf = x => { let k = 0; for (let y = x.previousSibling; y; y = y.previousSibling) k++; return k; };
// -1, 0 or 1: which of two places comes first.
function compare(a, i, b, j) {
  if (a === b) return Math.sign(i - j);
  const o = a.compareDocumentPosition(b);
  if (o & 16) { let k = b; while (k.parentNode !== a) k = k.parentNode; return placeOf(k) < i ? 1 : -1; }
  if (o & 8) { let k = a; while (k.parentNode !== b) k = k.parentNode; return placeOf(k) < j ? -1 : 1; }
  return o & 4 ? -1 : 1;
}
const rootOf = x => x.nodeType === 2 ? x : n.root(x, false);
const inWhole = (x, r) => { const up = x.parentNode; if (!up) return false; const k = placeOf(x); return compare(up, k, r.a, r.i) >= 0 && compare(up, k + 1, r.b, r.j) <= 0; };
class AbstractRange {
  constructor(key) { if (key !== WAIT) refuse('Illegal constructor'); this[OF] = { a: document, i: 0, b: document, j: 0 }; }
  get startContainer() { return this[OF].a; } get startOffset() { return this[OF].i; } get endContainer() { return this[OF].b; } get endOffset() { return this[OF].j; }
  get collapsed() { const o = this[OF]; return o.a === o.b && o.i === o.j; }
}
listed(AbstractRange);
class StaticRange extends AbstractRange {
  constructor(o) { super(WAIT); if (!o || !isNode(o.startContainer) || !isNode(o.endContainer) || o.startOffset === undefined || o.endOffset === undefined) refuse('`StaticRange` takes two places'); for (const x of [o.startContainer, o.endContainer]) if (x.nodeType === 10 || x.nodeType === 2) bad('nothing can stand in there', 'InvalidNodeTypeError'); this[OF] = { a: o.startContainer, i: o.startOffset >>> 0, b: o.endContainer, j: o.endOffset >>> 0 }; }
}
const placeIn = (x, k) => { if (!isNode(x)) refuse('a range stands at nodes'); if (x.nodeType === 10) bad('nothing can stand in a doctype', 'InvalidNodeTypeError'); k >>>= 0; if (k > sizeOf(x)) bad('past the end', 'IndexSizeError'); return k; };
const upFor = x => { if (!isNode(x)) refuse('a range stands at nodes'); const up = x.parentNode; if (!up) bad('the node stands in nothing', 'InvalidNodeTypeError'); return up; };
class Range extends AbstractRange {
  constructor() { super(WAIT); goAlong(this); }
  get commonAncestorContainer() { const o = this[OF]; let x = o.a; while (!x.contains(o.b)) x = x.parentNode; return x; }
  setStart(x, k) { if (arguments.length < 2) refuse(FEW); k = placeIn(x, k); const o = this[OF]; glowMoved(); o.a = x; o.i = k; if (rootOf(x) !== rootOf(o.b) || compare(x, k, o.b, o.j) > 0) { o.b = x; o.j = k; } }
  setEnd(x, k) { if (arguments.length < 2) refuse(FEW); k = placeIn(x, k); const o = this[OF]; glowMoved(); o.b = x; o.j = k; if (rootOf(x) !== rootOf(o.a) || compare(o.a, o.i, x, k) > 0) { o.a = x; o.i = k; } }
  setStartBefore(x) { this.setStart(upFor(x), placeOf(x)); }
  setStartAfter(x) { this.setStart(upFor(x), placeOf(x) + 1); }
  setEndBefore(x) { this.setEnd(upFor(x), placeOf(x)); }
  setEndAfter(x) { this.setEnd(upFor(x), placeOf(x) + 1); }
  collapse(start = false) { const o = this[OF]; glowMoved(); if (start) { o.b = o.a; o.j = o.i; } else { o.a = o.b; o.i = o.j; } }
  selectNode(x) { const up = upFor(x), k = placeOf(x); this[OF] = { a: up, i: k, b: up, j: k + 1 }; glowMoved(); }
  selectNodeContents(x) { placeIn(x, 0); this[OF] = { a: x, i: 0, b: x, j: sizeOf(x) }; glowMoved(); }
  cloneRange() { const r = new Range(); r[OF] = { ...this[OF] }; return r; }
  detach() {}
  comparePoint(x, k) { if (arguments.length < 2) refuse(FEW); const o = this[OF]; if (!isNode(x)) refuse('a range stands at nodes'); if (rootOf(x) !== rootOf(o.a)) bad('it is in another tree', 'WrongDocumentError'); k = placeIn(x, k); return compare(x, k, o.a, o.i) < 0 ? -1 : compare(x, k, o.b, o.j) > 0 ? 1 : 0; }
  isPointInRange(x, k) { if (arguments.length < 2) refuse(FEW); if (!isNode(x)) refuse('a range stands at nodes'); return rootOf(x) === rootOf(this[OF].a) && this.comparePoint(x, k) === 0; }
  intersectsNode(x) { if (!isNode(x)) refuse('a range stands at nodes'); const o = this[OF], up = x.parentNode; if (rootOf(x) !== rootOf(o.a)) return false; if (!up) return true; const k = placeOf(x); return compare(up, k, o.b, o.j) < 0 && compare(up, k + 1, o.a, o.i) > 0; }
  compareBoundaryPoints(how, r) {
    if (arguments.length < 2) refuse(FEW);
    how &= 0xFFFF;
    if (how > 3) bad('there are four ways to compare', 'NotSupportedError');
    const o = this[OF], q = r[OF];
    if (rootOf(o.a) !== rootOf(q.a)) bad('it is in another tree', 'WrongDocumentError');
    const start = how === 0 || how === 3, first = how < 2;
    return compare(start ? o.a : o.b, start ? o.i : o.j, first ? q.a : q.b, first ? q.i : q.j);
  }
  cloneContents() { return cutOut({ ...this[OF] }, false).p; }
  extractContents() { const { p, at, k } = cutOut({ ...this[OF] }, true); if (at) this[OF] = { a: at, i: k, b: at, j: k }; return p; }
  deleteContents() {
    const o = { ...this[OF] };
    if (this.collapsed) return;
    if (o.a === o.b && isLetters(o.a)) { replaceIn(o.a, o.i, o.j - o.i, ''); return; }
    const gone = [], look = x => { for (const k of n.kids(x)) if (inWhole(k, o)) gone.push(k); else if (this.intersectsNode(k)) look(k); };
    look(this.commonAncestorContainer);
    const [at, k] = afterCut(o);
    if (isLetters(o.a)) replaceIn(o.a, o.i, o.a.length - o.i, '');
    for (const x of gone) x.remove ? x.remove() : x.parentNode.removeChild(x);
    if (isLetters(o.b)) replaceIn(o.b, 0, o.j, '');
    this[OF] = { a: at, i: k, b: at, j: k };
  }
  insertNode(x) {
    if (!isNode(x)) refuse('`insertNode` takes a node');
    const o = this[OF], a = o.a;
    if (a.nodeType === 8 || a.nodeType === 7 || a === x || (isText(a) && !a.parentNode)) bad('nothing can be put in there', 'HierarchyRequestError');
    let next = isText(a) ? a : n.kids(a)[o.i] ?? null;
    const up = next ? next.parentNode : a;
    n.mayHold(up, x, next);
    if (isText(a)) next = a.splitText(o.i);
    if (next === x) next = x.nextSibling;
    if (x.parentNode) x.parentNode.removeChild(x);
    const k = (next ? placeOf(next) : sizeOf(up)) + (x.nodeType === 11 ? sizeOf(x) : 1);
    up.insertBefore(x, next);
    if (this.collapsed) { this[OF].b = up; this[OF].j = k; }
  }
  surroundContents(x) {
    const o = this[OF], part = k => k.contains(o.a) !== k.contains(o.b) && !isText(k);
    for (const from of [o.a, o.b]) for (let k = from; k; k = k.parentNode) if (part(k)) bad('the range cuts through an element', 'InvalidStateError');
    if (x.nodeType >= 9) bad('that cannot stand around anything', 'InvalidNodeTypeError');
    const p = this.extractContents();
    n.fill(x, null);
    this.insertNode(x); x.appendChild(p); this.selectNode(x);
  }
  createContextualFragment(s) { if (!arguments.length) refuse('`createContextualFragment` takes a text'); const a = this[OF].a, at = a.nodeType === 1 ? a : a.parentElement; const piece = readFor(at && at.localName !== 'html' ? at : document.body, String(s), true, false); if ((S.scoped || customs.size) && documentOf(at ?? document) === document) upgradeAll(piece); return piece; }
  getClientRects() { return fixed(rectsIn(this[OF]), DOMRectList); }
  getBoundingClientRect() { const all = rectsIn(this[OF]); if (!all.length) return new DOMRect(); const l = all.filter(r => r.width || r.height); if (!l.length) return all[0]; const x = Math.min(...l.map(r => r.left)), y = Math.min(...l.map(r => r.top)); return new DOMRect(x, y, Math.max(...l.map(r => r.right)) - x, Math.max(...l.map(r => r.bottom)) - y); }
  toString() {
    const o = this[OF];
    if (o.a === o.b && isText(o.a)) return o.a.data.slice(o.i, o.j);
    let s = isText(o.a) ? o.a.data.slice(o.i) : '';
    for (const x of AXES.descendant(this.commonAncestorContainer)) if (isText(x) && inWhole(x, o)) s += x.data;
    return isText(o.b) ? s + o.b.data.slice(0, o.j) : s;
  }
  [HEARS](up, x, k) { const o = this[OF]; if (x.contains(o.a)) { o.a = up; o.i = k; } else if (o.a === up && o.i > k) o.i--; if (x.contains(o.b)) { o.b = up; o.j = k; } else if (o.b === up && o.j > k) o.j--; }
  [NOW](up, k, count) { const o = this[OF]; if (o.a === up && o.i > k) o.i += count; if (o.b === up && o.j > k) o.j += count; }
  [STOP](x, at, count, len) { const o = this[OF], to = k => k <= at ? k : k <= at + count ? at : k + len - count; if (o.a === x) o.i = to(o.i); if (o.b === x) o.j = to(o.j); }
}
listed(Range);
for (const [k, v] of [['START_TO_START', 0], ['START_TO_END', 1], ['END_TO_END', 2], ['END_TO_START', 3]]) for (const o of [Range, Range.prototype]) define(o, k, { value: v, enumerable: true });
// Where a range stands once all in it is gone.
function afterCut(o) { if (o.a.contains(o.b)) return [o.a, o.i]; let x = o.a; while (x.parentNode && !x.parentNode.contains(o.b)) x = x.parentNode; return [x.parentNode, placeOf(x) + 1]; }
// What is between two places as a piece: a copy, or with `take` the nodes themselves.
function cutOut(o, take) {
  const p = n.piece();
  if (o.a === o.b && o.i === o.j) return { p };
  const some = (x, from, to) => { const c = x.cloneNode(false); c.data = x.data.slice(from, to); p.appendChild(c); if (take) replaceIn(x, from, to - from, ''); };
  if (o.a === o.b && isLetters(o.a)) { some(o.a, o.i, o.j); return { p, at: take ? o.a : null, k: o.i }; }
  let top = o.a; while (!top.contains(o.b)) top = top.parentNode;
  const kids = n.kids(top), first = o.a.contains(o.b) ? null : kids.find(x => x.contains(o.a)), last = o.b.contains(o.a) ? null : kids.find(x => x.contains(o.b)), whole = kids.filter(x => inWhole(x, o));
  if (whole.some(x => x.nodeType === 10)) bad('a doctype stays where it is', 'HierarchyRequestError');
  const [at, k] = afterCut(o);
  const part = (x, r) => { const c = x.cloneNode(false); p.appendChild(c); c.appendChild(cutOut(r, take).p); };
  if (first) { if (isLetters(first)) some(o.a, o.i, o.a.length); else part(first, { a: o.a, i: o.i, b: first, j: sizeOf(first) }); }
  for (const x of whole) p.appendChild(take ? x : x.cloneNode(true));
  if (last) { if (isLetters(last)) some(o.b, 0, o.j); else part(last, { a: last, i: 0, b: o.b, j: o.j }); }
  return { p, at: take ? at : null, k };
}
// The boxes of what is in a range: of elements that are in it whole, and of the letters; with `words` of the letters only.
function rectsIn(o, words) {
  const l = [], put = r => { for (let i = 0; i < r.length; i += 4) l.push(new DOMRect(r[i], r[i + 1], r[i + 2], r[i + 3])); };
  // Where someone types has a place too, though it is nothing wide.
  if (o.a === o.b && o.i === o.j) { const r = isText(o.a) && !words && caretIn(o.a, o.i); if (r) l.push(r); return l; }
  if (isText(o.a) && o.a === o.b) { put(n.letterRects(o.a, o.i, o.j)); return l; }
  let top = o.a; while (!top.contains(o.b)) top = top.parentNode;
  const look = x => { if (isText(x)) { const from = x === o.a ? o.i : 0, to = x === o.b ? o.j : x.length; if (from < to && compare(x, to, o.a, o.i) > 0 && compare(x, from, o.b, o.j) < 0) put(n.letterRects(x, from, to)); } else if (!words && x.nodeType === 1 && x !== top && inWhole(x, o)) put(n.rects(x)); else for (const k of n.kids(x)) look(k); };
  look(top);
  return l;
}
const caretIn = (x, i) => { const a = n.letterRects(x, i, i + 1), b = i ? n.letterRects(x, i - 1, i) : a; return a.length ? new DOMRect(a[0], a[1], 0, a[3]) : b.length ? new DOMRect(b[0] + b[2], b[1], 0, b[3]) : null; };
// The letter at a point of the window, or none outside of it.
const placeFrom = (d, x, y) => {
  if (!Number.isFinite(x = +x) || !Number.isFinite(y = +y)) refuse('a place is two numbers');
  if (d !== document || x < 0 || y < 0 || x > G.innerWidth || y > G.innerHeight) return null;
  const at = pointed(d, x, y);
  // In a field it is a place in its text, and in a drawing without text the shape itself.
  if (at && (at.localName === 'textarea' || (at.localName === 'input' && TEXTS[n.type(at)]))) return [at, n.letterAt(at, x, y)];
  return n.placeAt(x, y) ?? (at ? [at, 0] : null);
};
const BESIDE = Symbol();
class CaretPosition {
  constructor(key, p) { if (key !== WAIT) refuse('Illegal constructor'); this[OF] = p; }
  get offsetNode() { return this[OF][0]; } get offset() { return this[OF][1]; }
  getClientRect() { const [x, i] = this[OF]; if (x.nodeType !== 3) return x.getBoundingClientRect(); return caretIn(x, i); }
}
listed(CaretPosition);
// A field with letters picked in it: the page's own selection stays empty before it, but says that it is a range.
// The field the page's selection stands before keeps speaking for it, also once it let go of the focus.
const standingBy = () => { const x = selection[BESIDE]; return x && isField(x) && n.here(x) ? x : null; };
function pickedInField() { const x = standingBy(); if (!x) return false; const [a, b] = caretOf(x); return a !== b; }
class Selection {
  constructor(key) { if (key !== WAIT) refuse('Illegal constructor'); this[OF] = null; this[IN] = false; }
  get rangeCount() { return this[NOW]() ? 1 : 0; }
  get isCollapsed() { return !this[NOW]() || this[OF].collapsed; }
  get type() { return !this[NOW]() ? 'None' : this[OF].collapsed && !pickedInField() ? 'Caret' : 'Range'; }
  get direction() { const f = this[NOW]() && pickedInField(); return f ? standingBy()[QUIET] === 'backward' ? 'backward' : 'forward' : !this[NOW]() || this[OF].collapsed ? 'none' : this[IN] ? 'backward' : 'forward'; }
  get anchorNode() { const r = this[NOW](); return r ? this[IN] ? r.endContainer : r.startContainer : null; }
  get anchorOffset() { const r = this[NOW](); return r ? this[IN] ? r.endOffset : r.startOffset : 0; }
  get baseNode() { return this.anchorNode; }
  get baseOffset() { return this.anchorOffset; }
  get extentNode() { return this.focusNode; }
  get extentOffset() { return this.focusOffset; }
  get focusNode() { const r = this[NOW](); return r ? this[IN] ? r.startContainer : r.endContainer : null; }
  get focusOffset() { const r = this[NOW](); return r ? this[IN] ? r.startOffset : r.endOffset : 0; }
  // A range that is not on the page selects nothing.
  [NOW]() { return this[OF] && n.here(this[OF].startContainer) ? this[OF] : null; }
  [STOP](r, back = false) { this[BESIDE] = null; this[OF] = r; this[IN] = back; line.upper = false; line.column = null; selected(); if (r) hostTakes(r); }
  // A field has the focus: for the page the caret stands where that is. A field for text tells of that itself, the document is told by `tell`.
  [STOOD](x, tell) { let y = x; for (let q; n.isShadow(q = n.root(y, false));) y = q.host; const up = y.parentNode; if (!up || n.root(y, true) !== document) return; const r = new Range(); r.setStart(up, [...n.kids(up)].indexOf(y)); r.collapse(true); this[OF] = r; this[IN] = false; this[BESIDE] = x; const now = [up, r.startOffset, up, r.startOffset]; if (tell) tellPick(now); else toldPick = now; }
  getRangeAt(k) { if (!arguments.length) refuse(FEW); if (k >>> 0 !== 0 || !this[NOW]()) bad('nothing is selected', 'IndexSizeError'); return this[OF]; }
  addRange(r) { if (!(r instanceof Range)) refuse('`addRange` takes a range'); if (!this[NOW]() && n.root(r.startContainer, true) === document) this[STOP](r); }
  removeRange(r) { if (!(r instanceof Range)) refuse('`removeRange` takes a range'); if (this[OF] !== r) bad('that range is not selected', 'NotFoundError'); this.removeAllRanges(); }
  removeAllRanges() { if (this[OF]) this[STOP](null); }
  collapse(x, k = 0) { if (!arguments.length) refuse(FEW); if (x === null || x === undefined) return this.removeAllRanges(); k = placeIn(x, k); if (n.root(x, true) !== document) return; const r = new Range(); r.setStart(x, k); r.collapse(true); this[STOP](r); }
  collapseToStart() { const r = this[NOW](); if (!r) bad('nothing is selected', 'InvalidStateError'); this.collapse(r.startContainer, r.startOffset); }
  collapseToEnd() { const r = this[NOW](); if (!r) bad('nothing is selected', 'InvalidStateError'); this.collapse(r.endContainer, r.endOffset); }
  extend(x, k = 0) { if (!isNode(x)) refuse('`extend` takes a node'); if (n.root(x, true) !== document) return; if (!this[NOW]()) bad('nothing is selected', 'InvalidStateError'); this.setBaseAndExtent(this.anchorNode, this.anchorOffset, x, k); }
  setBaseAndExtent(a, i, b, j) { i = placeIn(a, i); j = placeIn(b, j); if (n.root(a, true) !== document || n.root(b, true) !== document) return; const r = new Range(), back = compare(a, i, b, j) > 0; if (back) { r.setStart(b, j); r.setEnd(a, i); } else { r.setStart(a, i); r.setEnd(b, j); } this[STOP](r, back); }
  selectAllChildren(x) { if (!isNode(x)) refuse('`selectAllChildren` takes a node'); if (x.nodeType === 10) bad('a doctype has nothing in it', 'InvalidNodeTypeError'); this.setBaseAndExtent(x, 0, x, n.kids(x).length); }
  deleteFromDocument() { this[NOW]()?.deleteContents(); }
  containsNode(x, part = false) { if (!arguments.length) refuse(FEW); if (!isNode(x)) refuse('`containsNode` takes a node'); const r = this[NOW](); return !!r && rootOf(x) === rootOf(r.startContainer) && (part ? r.intersectsNode(x) : !x.parentNode || inWhole(x, r[OF])); }
  getComposedRanges() { const r = this[NOW](); return r ? [new StaticRange(r)] : []; }
  modify(alter, way, by) { if (this[NOW]()) edits().modify(String(alter), way, by); }
  toString() { const x = standingBy(); if (x) { const s = typedText(x).slice(...caretOf(x)); return x.localName === 'input' && n.type(x) === 'password' ? '\u2022'.repeat(s.length) : s; } const r = this[NOW](); return r && !r.collapsed ? n.pickedText(r.startContainer, r.startOffset, r.endContainer, r.endOffset) : ''; }
}
Selection.prototype.empty = Selection.prototype.removeAllRanges; Selection.prototype.setPosition = Selection.prototype.collapse;
listed(Selection);
const selection = new Selection(WAIT);
// Whoever picks something in what can be edited goes on typing there.
function hostTakes(r) { const x = r.startContainer.nodeType === 1 ? r.startContainer : r.startContainer.parentNode; if (!x || x.nodeType !== 1 || !n.edited(x)) return; const h = edits().hostOf(x); if (h && h !== focused && h.contains(r.endContainer) && !(focused && h.contains(focused))) focusOn(h, false); }
let selectedSoon = false;
let toldPick = [null, 0, null, 0];
function selected() { lastField = null; n.redraw(); n.bringIn(null, selection.anchorNode, selection.focusNode); tellPick([selection.anchorNode, selection.anchorOffset, selection.focusNode, selection.focusOffset]); }
// The document hears of it, also when the place in the page is the one it was.
function toldAgain() { if (!selectedSoon) { selectedSoon = true; later(() => { selectedSoon = false; fire(document, 'selectionchange'); }); } }
function tellPick(now) { const same = now.every((x, i) => x === toldPick[i]); toldPick = now; if (!same) toldAgain(); }
