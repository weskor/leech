// ── the document ──

let current = null, state = 'loading';
class Document extends Node {
  constructor() { return n.page(''); }
  get implementation() { return this[IN] || (this[IN] = new DOMImplementation()); }
  get URL() { return n.address(); }
  get documentURI() { return n.address(); }
  get baseURI() { const b = this.querySelector('base[href]'); return (b && URL.parse(b.getAttribute('href'), n.address())?.href) || n.address(); }
  get compatMode() { return 'CSS1Compat'; }
  get characterSet() { return 'UTF-8'; }
  get charset() { return 'UTF-8'; }
  get inputEncoding() { return 'UTF-8'; }
  get contentType() { return 'text/html'; }
  get doctype() { return n.kids(this).find(x => x.nodeType === 10) ?? null; }
  get referrer() { return ''; }
  get domain() { return G.location.hostname; }
  get lastModified() { return new Date(0).toLocaleString(); }
  get readyState() { return this === document ? state : 'complete'; }
  get defaultView() { return this === document ? G : null; }
  get location() { return this === document ? G.location : null; }
  set location(v) { G.location.href = v; }
  get head() { return n.part(this, 'head'); }
  get body() { return n.part(this, 'body'); }
  set body(x) { const old = this.body; if (old) old.replaceWith(x); else this.documentElement.appendChild(x); }
  get title() { const t = this.querySelector('title'); return t ? t.textContent.trim().replace(/\s+/g, ' ') : ''; }
  set title(s) { let t = this.querySelector('title'); if (!t) { if (!this.head) return; t = this.head.appendChild(n.element('title', 0)); } t.textContent = s; }
  get dir() { return this.documentElement?.dir ?? ''; }
  set dir(v) { if (this.documentElement) this.documentElement.dir = v; }
  get forms() { return asKept(this, 'forms', () => n.tagged(this, 'form')); }
  get images() { return asKept(this, 'images', () => n.tagged(this, 'img')); }
  get links() { return asKept(this, 'links', () => n.find(this, 'a[href], area[href]')); }
  get scripts() { return asKept(this, 'scripts', () => n.tagged(this, 'script')); }
  get embeds() { return asKept(this, 'embeds', () => n.tagged(this, 'embed')); }
  get plugins() { return this.embeds; }
  get currentScript() { return this === document ? current : null; }
  get activeElement() { return this !== document ? null : (focused && seenAs(focused, this)) || this.body; }
  get scrollingElement() { return this.documentElement; }
  get visibilityState() { return 'visible'; }
  get hidden() { return false; }
  get fullscreenElement() { return null; }
  get fullscreenEnabled() { return false; }
  get pointerLockElement() { return null; }
  get pictureInPictureElement() { return null; }
  get designMode() { return 'off'; }
  get cookie() { return [...cookies].map(([k, v]) => k ? `${k}=${v}` : v).join('; '); }
  set cookie(s) { setCookie(String(s)); }
  get fonts() { return fontSet; }
  get styleSheets() { return sheetsIn(this); }
  get adoptedStyleSheets() { return adoptedFor(this); }
  set adoptedStyleSheets(list) { adopt(this, list); }
  get timeline() { return { currentTime: n.clock() }; }
  hasFocus() { return true; }
  createElement(tag, o) {
    tag = String(tag);
    const d = customs.size > 0 && customs.get(tag.toLowerCase());
    if (o && o.is) n.missing('`is` on elements');
    return d ? made(d) : n.element(tag, 0);
  }
  createElementNS(space, name) { const k = SPACES.indexOf(space); return k === 0 ? this.createElement(name) : n.element(String(name), k < 0 ? 3 : k); }
  createTextNode(s) { return n.text(String(s)); }
  createComment(s) { return n.comment(String(s)); }
  createCDATASection() { bad('not on a page of HTML', 'NotSupportedError'); }
  createProcessingInstruction() { n.missing('createProcessingInstruction'); return n.comment(''); }
  createDocumentFragment() { return n.piece(); }
  createAttribute(name) { return new Attr(WAIT, null, String(name).toLowerCase(), ''); }
  createAttributeNS(_, name) { return new Attr(WAIT, null, String(name), ''); }
  createEvent(name) { const k = { event: 'Event', events: 'Event', htmlevents: 'Event', mouseevent: 'MouseEvent', mouseevents: 'MouseEvent', uievent: 'UIEvent', uievents: 'UIEvent', customevent: 'CustomEvent', keyboardevent: 'KeyboardEvent', focusevent: 'FocusEvent', messageevent: 'MessageEvent' }[String(name).toLowerCase()]; if (!k) bad(`no event \`${name}\``, 'NotSupportedError'); return new kinds[k](''); }
  createRange() { return new Range(); }
  createTreeWalker(root, what, filter) { return new TreeWalker(WAIT, root, what, filter); }
  createNodeIterator(root, what, filter) { return new NodeIterator(WAIT, root, what, filter); }
  importNode(x, deep) { return x.cloneNode(typeof deep === 'object' && deep ? !deep.selfOnly : !!deep); }
  adoptNode(x) { if (x.nodeType === 9) bad('a document stays where it is', 'NotSupportedError'); if (x.parentNode) x.remove(); return x; }
  getElementsByName(name) { name = String(name); return n.list(() => n.find(this, '[name]').filter(x => x.getAttribute('name') === name), NodeList.prototype); }
  elementFromPoint(x, y) { const k = n.at(+x, +y); return k && seenAs(k, this); }
  elementsFromPoint(x, y) { const l = []; for (let k = this.elementFromPoint(x, y); k; k = k.parentElement) l.push(k); return l; }
  caretRangeFromPoint() { return null; }
  caretPositionFromPoint() { return null; }
  getSelection() { return selection; }
  getAnimations() { return []; }
  execCommand(name) { n.missing(`execCommand('${name}')`); return false; }
  queryCommandSupported() { return false; }
  queryCommandEnabled() { return false; }
  exitFullscreen() { return Promise.resolve(); }
  startViewTransition(f) { const o = typeof f === 'function' ? f : f?.update, done = Promise.resolve(o ? out(o) : undefined); return { updateCallbackDone: done, ready: done, finished: done, skipTransition() {} }; }
  write(...list) {
    // While a script of the page runs, what it writes comes right after it.
    if (this === document && current && state === 'loading') { const p = n.read(current.parentNode?.nodeType === 1 ? current.parentNode : this.body, list.join(''), true); current.after(p); return; }
    n.missing('`document.write` after the page was read');
  }
  writeln(...list) { this.write(...list, '\n'); }
  open() { n.missing('`document.open`'); return this; }
  close() {}
}
listed(Document);
class DOMImplementation { hasFeature() { return true; } createHTMLDocument(title) { const d = n.page(''); if (title !== undefined) d.title = title; return d; } createDocument() { return n.page(''); } createDocumentType() { n.missing('createDocumentType'); return n.comment(''); } }
handlers(Document.prototype, HANDLERS); handlers(Document.prototype, ['readystatechange', 'visibilitychange']);
n.proto('#document', Document.prototype);
class DOMParser { parseFromString(s, type) { if (type !== 'text/html') { if (type === 'image/svg+xml') { const d = n.page(''); n.fill(d, null); n.fill(d, n.read(document.body, String(s).replace(/<\?xml.*?\?>|<!DOCTYPE[^>]*>/gs, '').trim(), false)); return d; } n.missing(`reading \`${type}\``); } return n.page(String(s)); } }
class XMLSerializer { serializeToString(x) { return n.markup(x); } }

// ── walks over the tree ──

const NodeFilter = { FILTER_ACCEPT: 1, FILTER_REJECT: 2, FILTER_SKIP: 3, SHOW_ALL: 0xFFFFFFFF, SHOW_ELEMENT: 1, SHOW_ATTRIBUTE: 2, SHOW_TEXT: 4, SHOW_CDATA_SECTION: 8, SHOW_PROCESSING_INSTRUCTION: 64, SHOW_COMMENT: 128, SHOW_DOCUMENT: 256, SHOW_DOCUMENT_TYPE: 512, SHOW_DOCUMENT_FRAGMENT: 1024 };
class Walk {
  constructor(key, root, what, filter) { if (key !== WAIT) refuse('Illegal constructor'); if (!isNode(root)) refuse('a walk starts at a node'); this.root = root; this.whatToShow = what === undefined || what === null ? 0xFFFFFFFF : what >>> 0; this.filter = filter ?? null; }
  [NOW](x) { if (!(this.whatToShow >>> (x.nodeType - 1) & 1)) return 3; const f = this.filter; return !f ? 1 : typeof f === 'function' ? f(x) : f.acceptNode(x); }
}
class TreeWalker extends Walk {
  constructor(...a) { super(...a); this.currentNode = this.root; }
  nextNode() {
    let x = this.currentNode, how = 1;
    for (;;) {
      if (how !== 2 && x.firstChild) x = x.firstChild;
      else { while (x !== this.root && !x.nextSibling) x = x.parentNode; if (x === this.root || !x) return null; x = x.nextSibling; }
      how = this[NOW](x);
      if (how === 1) return this.currentNode = x;
    }
  }
  previousNode() {
    let x = this.currentNode;
    while (x !== this.root) {
      if (x.previousSibling) { x = x.previousSibling; let how = this[NOW](x); while (how !== 2 && x.lastChild) { x = x.lastChild; how = this[NOW](x); } if (how === 1) return this.currentNode = x; }
      else { x = x.parentNode; if (!x) return null; if (this[NOW](x) === 1) return this.currentNode = x; }
    }
    return null;
  }
  parentNode() { let x = this.currentNode; while (x && x !== this.root) { x = x.parentNode; if (x && this[NOW](x) === 1) return this.currentNode = x; } return null; }
  [IN](start, next, up) { let x = start; while (x) { const how = this[NOW](x); if (how === 1) return this.currentNode = x; if (how === 3 && x[up]) { x = x[up]; continue; } while (x && !x[next]) { x = x.parentNode; if (!x || x === this.root || x === this.currentNode) return null; } x = x[next]; } return null; }
  firstChild() { return this[IN](this.currentNode.firstChild, 'nextSibling', 'firstChild'); }
  lastChild() { return this[IN](this.currentNode.lastChild, 'previousSibling', 'lastChild'); }
  nextSibling() { return this[STOP]('nextSibling', 'firstChild'); }
  previousSibling() { return this[STOP]('previousSibling', 'lastChild'); }
  [STOP](next, first) { let x = this.currentNode; if (x === this.root) return null; for (;;) { let y = x[next]; while (y) { x = y; const how = this[NOW](x); if (how === 1) return this.currentNode = x; y = how === 2 ? x[next] : x[first] || x[next]; } x = x.parentNode; if (!x || x === this.root || this[NOW](x) === 1) return null; } }
}
class NodeIterator extends Walk {
  constructor(...a) { super(...a); this.referenceNode = this.root; this.pointerBeforeReferenceNode = true; }
  nextNode() { let x = this.referenceNode, before = this.pointerBeforeReferenceNode; for (;;) { if (before) before = false; else { let y = x.firstChild; if (!y) { let z = x; while (z !== this.root && z && !z.nextSibling) z = z.parentNode; y = z && z !== this.root ? z.nextSibling : null; } if (!y) return null; x = y; } if (this[NOW](x) === 1) { this.referenceNode = x; this.pointerBeforeReferenceNode = false; return x; } } }
  previousNode() { let x = this.referenceNode, before = this.pointerBeforeReferenceNode; for (;;) { if (!before) before = true; else { if (x === this.root) return null; if (x.previousSibling) { x = x.previousSibling; while (x.lastChild) x = x.lastChild; } else x = x.parentNode; if (!x) return null; } if (this[NOW](x) === 1) { this.referenceNode = x; this.pointerBeforeReferenceNode = true; return x; } } }
  detach() {}
}

// ── ranges ──

const sizeOf = x => x.nodeType === 3 || x.nodeType === 8 ? x.length : n.kids(x).length;
const placeOf = x => { let k = 0; for (let y = x.previousSibling; y; y = y.previousSibling) k++; return k; };
// -1, 0 or 1: which of two places comes first.
function compare(a, i, b, j) {
  if (a === b) return Math.sign(i - j);
  const o = a.compareDocumentPosition(b);
  if (o & 16) { let k = b; while (k.parentNode !== a) k = k.parentNode; return placeOf(k) < i ? 1 : -1; }
  if (o & 8) { let k = a; while (k.parentNode !== b) k = k.parentNode; return placeOf(k) < j ? -1 : 1; }
  return o & 4 ? -1 : 1;
}
class Range {
  constructor() { this.startContainer = this.endContainer = document; this.startOffset = this.endOffset = 0; }
  get collapsed() { return this.startContainer === this.endContainer && this.startOffset === this.endOffset; }
  get commonAncestorContainer() { let x = this.startContainer; while (!x.contains(this.endContainer)) x = x.parentNode; return x; }
  setStart(x, k) { if (k > sizeOf(x)) bad('past the end', 'IndexSizeError'); this.startContainer = x; this.startOffset = k; if (n.root(x, false) !== n.root(this.endContainer, false) || compare(x, k, this.endContainer, this.endOffset) > 0) { this.endContainer = x; this.endOffset = k; } }
  setEnd(x, k) { if (k > sizeOf(x)) bad('past the end', 'IndexSizeError'); this.endContainer = x; this.endOffset = k; if (n.root(x, false) !== n.root(this.startContainer, false) || compare(this.startContainer, this.startOffset, x, k) > 0) { this.startContainer = x; this.startOffset = k; } }
  setStartBefore(x) { this.setStart(x.parentNode, placeOf(x)); } setStartAfter(x) { this.setStart(x.parentNode, placeOf(x) + 1); }
  setEndBefore(x) { this.setEnd(x.parentNode, placeOf(x)); } setEndAfter(x) { this.setEnd(x.parentNode, placeOf(x) + 1); }
  collapse(start) { if (start) { this.endContainer = this.startContainer; this.endOffset = this.startOffset; } else { this.startContainer = this.endContainer; this.startOffset = this.endOffset; } }
  selectNode(x) { const k = placeOf(x); this.setStart(x.parentNode, k); this.setEnd(x.parentNode, k + 1); }
  selectNodeContents(x) { this.setStart(x, 0); this.setEnd(x, sizeOf(x)); }
  cloneRange() { return Object.assign(new Range(), this); }
  detach() {}
  comparePoint(x, k) { return compare(x, k, this.startContainer, this.startOffset) < 0 ? -1 : compare(x, k, this.endContainer, this.endOffset) > 0 ? 1 : 0; }
  isPointInRange(x, k) { return this.comparePoint(x, k) === 0; }
  intersectsNode(x) { const up = x.parentNode; if (!up) return true; const k = placeOf(x); return compare(up, k, this.endContainer, this.endOffset) < 0 && compare(up, k + 1, this.startContainer, this.startOffset) > 0; }
  compareBoundaryPoints(how, o) { const start = how === 0 || how === 3; return compare(start ? this.startContainer : this.endContainer, start ? this.startOffset : this.endOffset, how < 2 ? o.startContainer : o.endContainer, how < 2 ? o.startOffset : o.endOffset); }
  [IN](take) {
    const p = n.piece(), a = this.startContainer, i = this.startOffset, b = this.endContainer, j = this.endOffset;
    if (this.collapsed) return p;
    const some = (x, from, to) => { const c = x.cloneNode(false); c.data = x.data.slice(from, to); if (take) x.deleteData(from, to - from); return c; };
    if (a === b && a.nodeType !== 1 && a.nodeType !== 9 && a.nodeType !== 11) { p.appendChild(some(a, i, j)); if (take) this.collapse(true); return p; }
    const top = this.commonAncestorContainer;
    // The shape is made first, then filled, so that taking things away does not move the ends.
    const order = [];
    const plan = (x, into) => { for (const k of n.kids(x)) { const at = placeOf(k); if (compare(x, at + 1, a, i) <= 0 || compare(x, at, b, j) >= 0) continue; if (compare(x, at, a, i) >= 0 && compare(x, at + 1, b, j) <= 0) order.push([into, k, 0, 0, 0]); else if (k.nodeType === 3 || k.nodeType === 8) order.push([into, k, 1, k === a ? i : 0, k === b ? j : k.length]); else { const c = k.cloneNode(false); order.push([into, c, 2, 0, 0]); plan(k, c); } } };
    plan(top, p);
    let stay = null;
    if (take && a !== top) { let k = a; while (k.parentNode !== top) k = k.parentNode; stay = [top, placeOf(k) + 1]; } else if (take) stay = [a, i];
    for (const [into, k, how, from, to] of order) into.appendChild(how === 0 ? (take ? k : k.cloneNode(true)) : how === 1 ? some(k, from, to) : k);
    if (stay) { this.startContainer = this.endContainer = stay[0]; this.startOffset = this.endOffset = Math.min(stay[1], sizeOf(stay[0])); }
    return p;
  }
  cloneContents() { return this[IN](false); }
  extractContents() { return this[IN](true); }
  deleteContents() { this[IN](true); }
  insertNode(x) { let a = this.startContainer, at = a.nodeType === 3 ? (this.startOffset ? a.splitText(this.startOffset) : a) : n.kids(a)[this.startOffset] ?? null; const up = a.nodeType === 3 ? a.parentNode : a, was = this.collapsed; const count = x.nodeType === 11 ? n.kids(x).length : 1; up.insertBefore(x, at); if (was) { this.startContainer = this.endContainer = up; const k = at ? placeOf(at) : sizeOf(up); this.startOffset = k - count; this.endOffset = k; } }
  surroundContents(x) { const p = this.extractContents(); x.replaceChildren(); this.insertNode(x); x.appendChild(p); this.selectNode(x); }
  createContextualFragment(s) { const at = this.startContainer.nodeType === 1 ? this.startContainer : this.startContainer.parentElement; return n.read(at && at.localName !== 'html' ? at : document.body, String(s), true); }
  getBoundingClientRect() { const x = this.startContainer; return (x.nodeType === 1 ? n.kids(x)[this.startOffset]?.nodeType === 1 ? n.kids(x)[this.startOffset] : x : x.parentElement)?.getBoundingClientRect() ?? new DOMRect(); }
  getClientRects() { return [this.getBoundingClientRect()]; }
  toString() { if (this.startContainer === this.endContainer && this.startContainer.nodeType === 3) return this.startContainer.data.slice(this.startOffset, this.endOffset); return this.cloneContents().textContent; }
}
for (const [k, v] of [['START_TO_START', 0], ['START_TO_END', 1], ['END_TO_END', 2], ['END_TO_START', 3]]) for (const o of [Range, Range.prototype]) define(o, k, { value: v });
class Selection {
  constructor(key) { if (key !== WAIT) refuse('Illegal constructor'); this[OF] = null; this[IN] = false; }
  get rangeCount() { return this[OF] ? 1 : 0; }
  get isCollapsed() { return !this[OF] || this[OF].collapsed; }
  get type() { return !this[OF] ? 'None' : this[OF].collapsed ? 'Caret' : 'Range'; }
  get direction() { return this[IN] ? 'backward' : 'forward'; }
  get anchorNode() { return this[OF] ? this[IN] ? this[OF].endContainer : this[OF].startContainer : null; }
  get anchorOffset() { return this[OF] ? this[IN] ? this[OF].endOffset : this[OF].startOffset : 0; }
  get focusNode() { return this[OF] ? this[IN] ? this[OF].startContainer : this[OF].endContainer : null; }
  get focusOffset() { return this[OF] ? this[IN] ? this[OF].startOffset : this[OF].endOffset : 0; }
  getRangeAt(k) { if (k !== 0 || !this[OF]) bad('nothing is selected', 'IndexSizeError'); return this[OF]; }
  addRange(r) { if (!this[OF]) { this[OF] = r; this[IN] = false; selected(); } }
  removeRange(r) { if (this[OF] === r) this.removeAllRanges(); }
  removeAllRanges() { if (this[OF]) { this[OF] = null; selected(); } }
  empty() { this.removeAllRanges(); }
  collapse(x, k = 0) { if (!x) return this.removeAllRanges(); const r = new Range(); r.setStart(x, k); r.collapse(true); this[OF] = r; this[IN] = false; selected(); }
  setPosition(x, k) { this.collapse(x, k); }
  collapseToStart() { this.collapse(this[OF].startContainer, this[OF].startOffset); }
  collapseToEnd() { this.collapse(this[OF].endContainer, this[OF].endOffset); }
  extend(x, k = 0) { this.setBaseAndExtent(this.anchorNode, this.anchorOffset, x, k); }
  setBaseAndExtent(a, i, b, j) { const r = new Range(); this[IN] = compare(a, i, b, j) > 0; if (this[IN]) { r.setStart(b, j); r.setEnd(a, i); } else { r.setStart(a, i); r.setEnd(b, j); } this[OF] = r; selected(); }
  selectAllChildren(x) { this.setBaseAndExtent(x, 0, x, n.kids(x).length); }
  deleteFromDocument() { this[OF]?.deleteContents(); }
  containsNode(x) { return !!this[OF] && this[OF].intersectsNode(x); }
  modify() { n.missing('`modify` of a selection'); }
  toString() { return this[OF] ? this[OF].toString() : ''; }
}
const selection = new Selection(WAIT);
let selectedSoon = false;
function selected() { if (!selectedSoon) { selectedSoon = true; later(() => { selectedSoon = false; fire(document, 'selectionchange'); }); } }

// ── boxes and places ──

class DOMRectReadOnly {
  constructor(x = 0, y = 0, width = 0, height = 0) { this.x = +x; this.y = +y; this.width = +width; this.height = +height; }
  get top() { return Math.min(this.y, this.y + this.height); } get left() { return Math.min(this.x, this.x + this.width); }
  get right() { return Math.max(this.x, this.x + this.width); } get bottom() { return Math.max(this.y, this.y + this.height); }
  toJSON() { const { x, y, width, height, top, right, bottom, left } = this; return { x, y, width, height, top, right, bottom, left }; }
  static fromRect(o = {}) { return new this(o.x, o.y, o.width, o.height); }
}
listed(DOMRectReadOnly);
class DOMRect extends DOMRectReadOnly {}
class DOMPointReadOnly { constructor(x = 0, y = 0, z = 0, w = 1) { this.x = +x; this.y = +y; this.z = +z; this.w = +w; } matrixTransform(m) { return new DOMPoint(m.a * this.x + m.c * this.y + m.e, m.b * this.x + m.d * this.y + m.f); } static fromPoint(o = {}) { return new this(o.x, o.y, o.z, o.w); } }
class DOMPoint extends DOMPointReadOnly {}
// Flat ones only.
class DOMMatrixReadOnly {
  constructor(v) { let l = [1, 0, 0, 1, 0, 0]; if (typeof v === 'string') { const m = /^matrix(3d)?\((.*)\)$/.exec(v.trim()); if (m) l = m[2].split(',').map(Number); } else if (v) l = [...v]; if (l.length === 16) l = [l[0], l[1], l[4], l[5], l[12], l[13]]; [this.a, this.b, this.c, this.d, this.e, this.f] = l; }
  get m11() { return this.a; } get m12() { return this.b; } get m21() { return this.c; } get m22() { return this.d; } get m41() { return this.e; } get m42() { return this.f; }
  get is2D() { return true; } get isIdentity() { return this.a === 1 && this.b === 0 && this.c === 0 && this.d === 1 && this.e === 0 && this.f === 0; }
  multiply(o) { return new DOMMatrix([this.a * o.a + this.c * o.b, this.b * o.a + this.d * o.b, this.a * o.c + this.c * o.d, this.b * o.c + this.d * o.d, this.a * o.e + this.c * o.f + this.e, this.b * o.e + this.d * o.f + this.f]); }
  translate(x = 0, y = 0) { return this.multiply(new DOMMatrix([1, 0, 0, 1, x, y])); } scale(x = 1, y = x) { return this.multiply(new DOMMatrix([x, 0, 0, y, 0, 0])); }
  rotate(deg = 0) { const r = deg * Math.PI / 180, c = Math.cos(r), s = Math.sin(r); return this.multiply(new DOMMatrix([c, s, -s, c, 0, 0])); }
  inverse() { const { a, b, c, d, e, f } = this, k = a * d - b * c; return new DOMMatrix([d / k, -b / k, -c / k, a / k, (c * f - d * e) / k, (b * e - a * f) / k]); }
  transformPoint(p = {}) { return new DOMPoint(p.x, p.y).matrixTransform(this); }
  toString() { return `matrix(${this.a}, ${this.b}, ${this.c}, ${this.d}, ${this.e}, ${this.f})`; }
}
class DOMMatrix extends DOMMatrixReadOnly {}
