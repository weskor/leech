// ── nodes ──

const SPACES = ['http://www.w3.org/1999/xhtml', 'http://www.w3.org/2000/svg', 'http://www.w3.org/1998/Math/MathML', null];
const nodeOf = (x, piece) => { if (isNode(x)) return x; return n.text(String(x)); };
// Some nodes and texts as one node.
function together(list) {
  if (list.length === 1) return nodeOf(list[0]);
  const p = n.piece();
  for (const x of list) p.appendChild(nodeOf(x));
  return p;
}
// A script made a document. Whether there are any is asked where that costs something.
function strayMade() { if (S.stray) return; S.stray = true; if (S.kinds) n.heedAfar(); }
// What a document has under a name (`titled_by` in Blood): the window of the one frame, or all there are.
const titled = (d, name, one) => one ? one.contentWindow : asKept(d, 'by ' + name, () => n.tagged(d, '*').filter(x => n.isTitled(x, name)));
// What is in a `<template>` belongs to a document of its own, where nothing runs.
// A copy for the document `to`. Elements of the page's own in it wake up only once they know where they are, and only on the page.
function copyFor(x, deep, to, imported, other) { const c = n.twin(x, deep); if (S.stray && x.nodeType !== 9) n.makeIn(c, to === document ? null : to); if (S.scoped) copyRegs(x, c, to, imported, other); if (shaded) seeShades(c); if (to === document) { if (customs.size > 0 || S.scoped) upgradeAll(c); } else { const w = S.winRegs.get(to); if (w) { if (!S.stray && x.nodeType !== 9) { strayMade(); n.makeIn(c, to); } w.upgrade(c); } } return c; }
let forTemplates = null;
const documentOf = x => { const r = n.root(x, true); return r.nodeType === 9 ? r : r.nodeType === 11 && n.isInert(r) && n.homeOf(x) === document ? forTemplates ??= document.implementation.createHTMLDocument() : (S.stray && n.madeIn(r)) || n.homeOf(x); };
// Something new belongs to the document that was asked for it.
const ownedBy = (d, x) => { if (d !== document) n.makeIn(x, d); return x; };

class Node extends EventTarget {
  constructor() { refuse('Illegal constructor'); }
  get childNodes() { const all = this[LISTS] || (this[LISTS] = make(null)); return all.childNodes || (all.childNodes = n.list(() => n.kids(this), NodeList.prototype)); }
  get ownerDocument() { return this.nodeType === 9 ? null : documentOf(this); }
  get baseURI() { return (this.ownerDocument ?? document).baseURI; }
  getRootNode(o) { opts(o); return n.root(this, !!(o && o.composed)); }
  isSameNode(x) { if (x !== null && !isNode(x) || !arguments.length) refuse('`isSameNode` takes a node'); return this === x; }
  cloneNode(deep) { if (n.isShadow(this)) bad('a shadow cannot be copied', 'NotSupportedError'); return copyFor(this, !!deep, customs.size === 0 && !S.stray && !S.scoped ? document : S.stray && this.nodeType !== 9 ? documentOf(this) : n.isInert(this) ? null : document); }
  lookupNamespaceURI(before) {
    if (!arguments.length) refuse(FEW);
    before = before === undefined || before === '' ? null : before === null ? null : String(before);
    let x = this.nodeType === 9 ? this.documentElement : this.nodeType === 1 ? this : this.nodeType === 2 ? this.ownerElement : this.nodeType > 9 ? null : this.parentElement;
    if (before === 'xml') return x ? XML : null;
    if (before === 'xmlns') return x ? XMLNS : null;
    for (; x; x = x.parentElement) { if (x.prefix === before && x.namespaceURI !== null) return x.namespaceURI; const v = x.getAttribute(before === null ? 'xmlns' : 'xmlns:' + before); if (v !== null) return v || null; }
    return null;
  }
  lookupPrefix(space) {
    if (!arguments.length) refuse(FEW);
    if (space === null || space === undefined || space === '') return null;
    let x = this.nodeType === 9 ? this.documentElement : this.nodeType === 1 ? this : this.nodeType === 2 ? this.ownerElement : this.nodeType > 9 ? null : this.parentElement;
    for (; x; x = x.parentElement) { if (x.namespaceURI === space && x.prefix !== null) return x.prefix; for (const k of x.getAttributeNames()) if (k.startsWith('xmlns:') && x.getAttribute(k) === space) return k.slice(6); }
    return null;
  }
  isDefaultNamespace(s) { if (!arguments.length) refuse(FEW); return (s || null) === this.lookupNamespaceURI(null); }
}
listed(Node);
steady(Node, 'ELEMENT_NODE ATTRIBUTE_NODE TEXT_NODE CDATA_SECTION_NODE ENTITY_REFERENCE_NODE ENTITY_NODE PROCESSING_INSTRUCTION_NODE COMMENT_NODE DOCUMENT_NODE DOCUMENT_TYPE_NODE DOCUMENT_FRAGMENT_NODE NOTATION_NODE', 1);
[['DISCONNECTED', 1], ['PRECEDING', 2], ['FOLLOWING', 4], ['CONTAINS', 8], ['CONTAINED_BY', 16], ['IMPLEMENTATION_SPECIFIC', 32]].forEach(([k, v]) => { for (const o of [Node, Node.prototype]) define(o, 'DOCUMENT_POSITION_' + k, { value: v, enumerable: true }); });

// Methods several classes have.
function also(classes, from) { for (const C of classes) n.lend(from, C.prototype); }

class CharacterData extends Node {
  set data(s) { n.setData(this, s === null ? '' : String(s)); }
  get length() { return this.data.length; }
  substringData(from, count) { if (arguments.length < 2) refuse('`substringData` takes two numbers'); from >>>= 0; if (from > this.length) bad('past the end of the text', 'IndexSizeError'); return this.data.slice(from, from + (count >>> 0)); }
  appendData(s) { if (!arguments.length) refuse('`appendData` takes a text'); replaceIn(this, this.length, 0, String(s)); }
  insertData(at, s) { if (arguments.length < 2) refuse('`insertData` takes a place and a text'); replaceIn(this, at, 0, String(s)); }
  deleteData(at, count) { if (arguments.length < 2) refuse('`deleteData` takes a place and a number'); replaceIn(this, at, count, ''); }
  replaceData() {}
}
listed(CharacterData);
class Text extends CharacterData {
  constructor(s = '') { return n.text(String(s)); }
  get wholeText() { let a = this, s = ''; while (a.previousSibling && isText(a.previousSibling)) a = a.previousSibling; for (; a && isText(a); a = a.nextSibling) s += a.data; return s; }
  splitText() {}
  get assignedSlot() { return openSlot(this); }
}
listed(Text);
class Comment extends CharacterData { constructor(s = '') { return n.comment(String(s)); } }
class CDATASection extends Text { constructor() { refuse('Illegal constructor'); } }
class ProcessingInstruction extends CharacterData { get target() { return this.nodeName; } get sheet() { return null; } }
class DocumentType extends Node { get name() { return this.nodeName; } get publicId() { return n.docTypeWord(this, 0); } get systemId() { return n.docTypeWord(this, 1); } }
class DocumentFragment extends Node { constructor() { return n.piece(); } }

// ── lists ──

class NodeList { item(k) { return this[k >>> 0] ?? null; } }
class HTMLCollection { item(k) { k >>>= 0; return k < n.lengthOf(this) ? this[k] : null; } namedItem(name) { name = String(name); if (name) for (const x of this) if (x.id === name || (x.namespaceURI === SPACES[0] && x.getAttribute('name') === name)) return x; return null; } }
class HTMLOptionsCollection extends HTMLCollection { get length() { return n.lengthOf(this); } set length(v) { n.lengthOf(this); this.length = v; } }
class HTMLFormControlsCollection extends HTMLCollection { namedItem(name) { const l = [...this].filter(x => x.id === name || x.getAttribute('name') === name); return l.length < 2 ? l[0] ?? null : n.list(() => [...this].filter(x => x.id === name || x.getAttribute('name') === name), RadioNodeList.prototype); } }
class RadioNodeList extends NodeList { get value() { const x = [...this].find(x => x.type === 'radio' && x.checked); return x ? x.value : ''; } set value(v) { for (const x of this) if (x.type === 'radio' && x.value === String(v)) { x.checked = true; break; } } }
class NamedNodeMap {
  item(k) { if (!arguments.length) refuse(FEW); return this[k >>> 0] ?? null; }
  getNamedItem(name) { if (!arguments.length) refuse(FEW); return this[OF].getAttributeNode(name); }
  getNamedItemNS(space, name) { return this[OF].getAttributeNodeNS(space, name); }
  setNamedItem(a) { return this[OF].setAttributeNode(a); }
  setNamedItemNS(a) { return this.setNamedItem(a); }
  removeNamedItemNS(space, name) { const a = this[OF].getAttributeNodeNS(space, name); if (!a) bad('no such attribute', 'NotFoundError'); return this[OF].removeAttributeNode(a); }
  removeNamedItem(name) { if (!arguments.length) refuse(FEW); const a = this[OF].getAttributeNode(name); if (!a) bad('no such attribute', 'NotFoundError'); return this[OF].removeAttributeNode(a); }
}
const AP = Array.prototype;
for (const C of [NodeList, HTMLCollection, NamedNodeMap]) define(C.prototype, Symbol.iterator, { value: AP[Symbol.iterator], writable: true, configurable: true });
for (const k of ['forEach', 'entries', 'keys', 'values']) define(NodeList.prototype, k, { value: AP[k], writable: true, configurable: true, enumerable: true });
// The engine knows how long a list is without asking this. It is here for whoever looks for it on the class.
const LONG = { get length() { return n.lengthOf(this); } };
const long = C => { n.lend(LONG, C.prototype); return C; };
for (const C of [NodeList, HTMLCollection, NamedNodeMap]) long(C);
const fixed = (list, C = NodeList) => n.list(list, C.prototype, C !== NodeList);

// One and the same as long as it stays on its element. `key` is the name it is kept by, which has its namespace in it when that is not plain (`key_parts` in Blood).
function attrOf(at, key) {
  const all = at[LISTS] || (at[LISTS] = make(null)), had = (all.attrs ??= new Map()).get(key);
  if (had && had[OF].at === at) return had;
  const [name, space, local] = n.attrParts(at, key), a = new Attr(WAIT, name, space || null, local);
  a[OF].at = at; a[OF].key = key; attrNow(a); all.attrs.set(key, a); return a;
}
// What an attribute says now. One that was taken off keeps what it said last.
function attrNow(a) { const o = a[OF]; if (o.at) { const v = n.attrAt(o.at, o.key); if (v === null) o.at = null; else o.value = v; } return o; }
class Attr extends Node {
  constructor(key, name, space, local) { if (key !== WAIT) refuse('Illegal constructor'); const a = make(Attr.prototype); a[OF] = { at: null, key: '', value: '', name, namespaceURI: space, localName: local }; return a; }
  get value() { return attrNow(this).value; }
  set value(v) { const o = attrNow(this); o.value = String(v); if (o.at) n.attrPut(o.at, o.key, o.value); }
  get ownerElement() { return attrNow(this).at; }
  get prefix() { const { name, localName } = this[OF]; return name.length > localName.length ? name.slice(0, -localName.length - 1) : null; }
  get specified() { return true; }
  get nodeType() { return 2; }
  get nodeName() { return this.name; }
  get nodeValue() { return this.value; }
  set nodeValue(v) { this.value = v ?? ''; }
  get textContent() { return this.value; }
  set textContent(v) { this.value = v ?? ''; }
  get ownerDocument() { return this[OF].at?.ownerDocument ?? document; }
  get isConnected() { return false; }
  get parentNode() { return null; }
  get parentElement() { return null; }
  get childNodes() { return fixed([]); }
  get firstChild() { return null; }
  get lastChild() { return null; }
  get previousSibling() { return null; }
  get nextSibling() { return null; }
  hasChildNodes() { return false; }
  getRootNode() { return this; }
  cloneNode() { const { name, namespaceURI, localName } = this[OF], a = new Attr(WAIT, name, namespaceURI, localName); a[OF].value = this.value; return a; }
  isSameNode(x) { return x === this; }
  isEqualNode(x) { return x instanceof Attr && x.localName === this.localName && x.namespaceURI === this.namespaceURI && x.value === this.value; }
  contains(x) { return x === this; }
}
n.slots(Attr.prototype, 'name namespaceURI localName');

// Words in an attribute, as `classList`. One that cannot be one stops all of them.
const goodWords = list => { for (let i = 0; i < list.length; i++) { const w = list[i] = String(list[i]); if (w === '') bad('an empty word', 'SyntaxError'); if (/[ \t\n\f\r]/.test(w)) bad(`\`${w}\` has a space in it`, 'InvalidCharacterError'); } return list; };
class DOMTokenList {
  constructor(key, at, name) { if (key !== WAIT) refuse('Illegal constructor'); const a = n.wordList(at, name, DOMTokenList.prototype); a[OF] = at; a[IN] = name; return a; }
  get length() { return n.words(this[OF], this[IN]).length; }
  get value() { return this[OF].getAttribute(this[IN]) ?? ''; }
  set value(v) { this[OF].setAttribute(this[IN], v); }
  item(k) { if (!arguments.length) refuse(FEW); return n.words(this[OF], this[IN])[k >>> 0] ?? null; }
  contains(w) { if (!arguments.length) refuse(FEW); w = String(w); return !/[ \t\n\f\r]/.test(w) && n.hasWord(this[OF], this[IN], w); }
  add(...list) { n.setWords(this[OF], this[IN], goodWords(list), true); }
  remove(...list) { n.setWords(this[OF], this[IN], goodWords(list), false); }
  toggle(w, want) { if (!arguments.length) refuse(FEW); w = String(w); const has = n.hasWord(this[OF], this[IN], w); const yes = want === undefined ? !has : !!want; goodWords([w]); if (yes !== has) n.setWords(this[OF], this[IN], [w], yes); return yes; }
  replace(a, b) { if (arguments.length < 2) refuse(FEW); a = String(a); b = String(b); if (a === '' || b === '') bad('an empty word', 'SyntaxError'); goodWords([a, b]); const list = n.words(this[OF], this[IN]), at = list.indexOf(a); if (at < 0) return false; list[at] = b; this.value = [...new Set(list)].join(' '); return true; }
  supports(w) { return this[IN] === 'blocking' ? String(w).toLowerCase() === 'render' : this[IN] === 'rel' ? (this[OF].localName === 'a' || this[OF].localName === 'area' ? ['noreferrer', 'noopener', 'opener'] : ['stylesheet', 'icon', 'preload', 'modulepreload', 'prefetch', 'noopener', 'noreferrer', 'alternate']).includes(String(w).toLowerCase()) : this[IN] === 'sandbox' ? ['allow-same-origin', 'allow-scripts', 'allow-top-navigation', 'allow-forms', 'allow-popups', 'allow-modals'].includes(String(w).replace(/[A-Z]/g, c => c.toLowerCase())) : refuse('this list has no words of its own'); }
  toString() { return this.value; }
}
define(DOMTokenList.prototype, Symbol.iterator, { value: AP[Symbol.iterator], writable: true, configurable: true });
for (const k of ['forEach', 'entries', 'keys', 'values']) define(DOMTokenList.prototype, k, { value: AP[k], writable: true, configurable: true, enumerable: true });
listed(DOMTokenList);
const wordsOf = (at, name) => { const all = at[LISTS] || (at[LISTS] = make(null)); return all['=' + name] || (all['=' + name] = new DOMTokenList(WAIT, at, name)); };

// ── what elements, documents and pieces share ──

const asKept = (at, name, f) => { const all = at[LISTS] || (at[LISTS] = make(null)); return all[name] || (all[name] = n.list(f, HTMLCollection.prototype, true)); };
class Parents {
  get children() { return asKept(this, 'children', () => n.kidElements(this)); }
  append(...list) { this.appendChild(together(list)); }
  prepend(...list) { const x = together(list); this.insertBefore(x, this.firstChild); }
  replaceChildren(...list) {
    const x = list.length ? together(list) : null;
    // One that stands elsewhere leaves there first, and who watches hears of that.
    if (x?.parentNode && x.parentNode !== this && !x.contains(this)) x.parentNode.removeChild(x);
    n.fill(this, x);
  }
  querySelectorAll(s) { if (!arguments.length) refuse('`querySelectorAll` takes a selector'); return fixed(n.find(this, String(s))); }
  moveBefore(x, before) { if (arguments.length < 2) refuse(FEW); staysOpen = true; try { this.insertBefore(x, before); } finally { staysOpen = false; } }
}
class Finders {
  getElementsByTagName(tag) { if (!arguments.length) refuse(FEW); tag = String(tag); return asKept(this, 'tag ' + tag, () => n.tagged(this, tag)); }
  getElementsByTagNameNS(space, tag) { if (arguments.length < 2) refuse(FEW); space = space === '' ? null : space; tag = String(tag); return asKept(this, `in ${space} ${tag}`, () => n.tagged(this, '*').filter(x => (space === '*' || x.namespaceURI === space) && (tag === '*' || x.localName === tag))); }
  getElementsByClassName(names) { if (!arguments.length) refuse(FEW); names = String(names); return asKept(this, 'class ' + names, () => n.classed(this, names)); }
}
class Siblings {
  before(...list) { const up = this.parentNode; if (!up) return; let at = this.previousSibling; while (at && list.includes(at)) at = at.previousSibling; const x = together(list); up.insertBefore(x, at ? at.nextSibling : up.firstChild); }
  after(...list) { const up = this.parentNode; if (!up) return; let at = this.nextSibling; while (at && list.includes(at)) at = at.nextSibling; up.insertBefore(together(list), at); }
  replaceWith(...list) { const up = this.parentNode; if (!up) return; let at = this.nextSibling; while (at && list.includes(at)) at = at.nextSibling; const x = together(list); if (this.parentNode === up) up.replaceChild(x, this); else up.insertBefore(x, at); }
}
const bare = C => listed(C).prototype;

// Something was written over between two nodes: texts that stand together now become one.
function joinTexts(prev, next) {
  if (next?.nodeType === 3 && next.previousSibling?.nodeType === 3) { next.previousSibling.appendData(next.data); next.remove(); }
  if (prev?.nodeType === 3 && prev.nextSibling?.nodeType === 3) { const y = prev.nextSibling; prev.appendData(y.data); y.remove(); }
}
class Element extends Node {
  get customElementRegistry() { return regOf(this); }
  get namespaceURI() { return this[SPACED] ?? SPACES[n.spaceOf(this)]; }
  get prefix() { if (!n.spaceOf(this)) return null; const s = this.nodeName, k = s.length - this.localName.length; return k > 0 ? s.slice(0, k - 1) : null; }
  get currentCSSZoom() { return n.zoomOf(this); }
  get className() { return n.className(this); }
  set className(v) { n.setClassName(this, String(v)); }
  get classList() { return wordsOf(this, 'class'); }
  set classList(v) { this.className = v; }
  get part() { return wordsOf(this, 'part'); }
  set part(v) { this.part.value = v; }
  get slot() { return this.getAttribute('slot') ?? ''; }
  set slot(v) { this.setAttribute('slot', v); }
  // Goes along with the element: React empties one with `while (list.length) at.removeAttributeNode(list[0])`.
  get attributes() {
    const all = this[LISTS] || (this[LISTS] = make(null));
    if (!all.attributes) { all.attributes = n.list(() => n.attrKeys(this).map(k => attrOf(this, k)), NamedNodeMap.prototype, true); all.attributes[OF] = this; }
    return all.attributes;
  }
  getAttributeNode(name) { if (!arguments.length) refuse(FEW); const k = n.attrKey(this, String(name)); return k === null ? null : attrOf(this, k); }
  setAttributeNode(a) {
    if (!(a instanceof Attr)) refuse('that is no attribute');
    const on = a.ownerElement, space = a.namespaceURI ?? '';
    if (on && on !== this) bad('the attribute is on another element', 'InUseAttributeError');
    const k = n.attrIn(this, space, a.localName), old = k === null ? null : attrOf(this, k);
    if (old === a) return a;
    if (old) attrNow(old).at = null;
    const o = a[OF]; o.key = n.attrSet(this, space, a.name, o.value); o.at = this;
    ((this[LISTS] || (this[LISTS] = make(null))).attrs ??= new Map()).set(o.key, a);
    return old;
  }
  removeAttributeNode(a) { if (!(a instanceof Attr)) refuse('that is no attribute'); if (a.ownerElement !== this) bad('the attribute is not on this element', 'NotFoundError'); const o = a[OF]; o.at = null; n.attrCut(this, o.key); return a; }
  getAttributeNodeNS(space, name) { const k = n.attrIn(this, String(space ?? ''), String(name)); return k === null ? null : attrOf(this, k); }
  setAttributeNodeNS(a) { return this.setAttributeNode(a); }
  getAttributeNS(space, name) { if (arguments.length < 2) refuse(FEW); const k = n.attrIn(this, String(space ?? ''), String(name)); return k === null ? null : n.attrAt(this, k); }
  hasAttributeNS(space, name) { if (arguments.length < 2) refuse(FEW); return n.attrIn(this, String(space ?? ''), String(name)) !== null; }
  setAttributeNS(space, name, v) { if (arguments.length < 3) refuse('`setAttributeNS` takes a namespace, a name and a value'); space = nameIn(space, name = String(name), true); n.attrSet(this, space ?? '', name, String(v)); }
  removeAttributeNS(space, name) { if (arguments.length < 2) refuse(FEW); const k = n.attrIn(this, String(space ?? ''), String(name)); if (k !== null) n.attrCut(this, k); }
  set innerHTML(s) { const to = innerOf(this); n.fill(to, readFor(this, s === null ? '' : String(s), false, false)); if (to === this) wokenIn(this); }
  // In a document of XML it is written as XML.
  get outerHTML() { return S.stray && isXml(this.ownerDocument) ? writeXml(this) : n.markup(this); }
  set outerHTML(s) { const up = this.parentNode; if (!up) return; if (up.nodeType === 9) bad('the top of a page cannot be written over', 'NoModificationAllowedError'); const prev = this.previousSibling, next = this.nextSibling; up.replaceChild(readFor(up.nodeType === 1 ? up : n.element('body', 0), s === null ? '' : String(s), false, false), this); joinTexts(prev, next); }
  setHTMLUnsafe(s, o) { if (!arguments.length) refuse('`setHTMLUnsafe` takes a text'); opts(o); putShady(this, String(s)); }
  getHTML(o) { opts(o); return htmlOf(this, o); }
  insertAdjacentElement(where, x) { if (x?.nodeType !== 1) refuse('`insertAdjacentElement` takes an element'); return beside(this, where, x) ? x : null; }
  insertAdjacentText(where, s) { if (arguments.length < 2) refuse(FEW); beside(this, where, n.text(String(s))); }
  insertAdjacentHTML(where, s) { if (arguments.length < 2) refuse(FEW); where = String(where).toLowerCase(); const around = where === 'beforebegin' || where === 'afterend' ? this.parentNode : this; if (!around || around.nodeType === 9) bad('there is nothing around it', 'NoModificationAllowedError'); beside(this, where, readFor(around, String(s), false, false, around.nodeType === 1 && around.localName !== 'html' ? around : n.element('body', 0))); wokenIn(around); }
  attachShadow(o) {
    if (!o || !['open', 'closed'].includes(String(o.mode))) refuse('`attachShadow` takes a mode, `open` or `closed`');
    if (o.slotAssignment !== undefined && !['named', 'manual'].includes(String(o.slotAssignment))) refuse('`slotAssignment` is `named` or `manual`');
    if (ownKind(this)?.noShadow) bad('the class of this element wants no shadow', 'NotSupportedError');
    const reg = S.scoped || o.customElementRegistry !== undefined ? askedReg(documentOf(this), o) : undefined;
    const s = n.attachShadow(this, String(o.mode) === 'closed', (o.delegatesFocus ? 1 : 0) | (o.clonable ? 2 : 0) | (o.serializable ? 4 : 0) | (this[MAKES] ? 16 : 0), String(o.slotAssignment) === 'manual');
    if (reg !== undefined) setReg(s, reg, documentOf(this));
    seeShades();
    return s;
  }
  get shadowRoot() { const s = n.shadowOf(this); return s && !n.isClosed(s) ? s : null; }
  get assignedSlot() { return openSlot(this); }
  getBoundingClientRect() { const r = n.rect(this); return r ? new DOMRect(...r) : new DOMRect(); }
  getClientRects() { const l = n.rects(this), o = []; for (let i = 0; i < l.length; i += 4) o.push(new DOMRect(l[i], l[i + 1], l[i + 2], l[i + 3])); return fixed(o, DOMRectList); }
  get clientLeft() { return n.measure(this, 0); }
  get clientTop() { return n.measure(this, 1); }
  get clientWidth() { return n.measure(this, 2); }
  get clientHeight() { return n.measure(this, 3); }
  get scrollWidth() { return n.measure(this, 4); }
  get scrollHeight() { return n.measure(this, 5); }
  get scrollTop() { return isScroller(this) ? G.scrollY : scrolledOwn(this, 1); }
  set scrollTop(v) { if (isScroller(this)) G.scrollTo(G.scrollX, v); else scrollOwn(this, null, +v || 0); }
  get scrollLeft() { return isScroller(this) ? G.scrollX : scrolledOwn(this, 0); }
  set scrollLeft(v) { if (isScroller(this)) G.scrollTo(v, G.scrollY); else scrollOwn(this, +v || 0, null); }
  scrollTo(...to) { return isScroller(this) ? G.scrollTo(...to) : moved(() => { const [x, y, how] = scrollGoal(to, this.scrollLeft, this.scrollTop); scrollOwn(this, x, y, false, how); }); }
  scroll(...to) { return this.scrollTo(...to); }
  scrollBy(...by) { return isScroller(this) ? G.scrollBy(...by) : moved(() => { const [x, y, how] = scrollGoal(by, 0, 0); scrollOwn(this, this.scrollLeft + x, this.scrollTop + y, true, how); }); }
  scrollIntoView(o) { return moved(() => intoView(this, o)); }
  scrollIntoViewIfNeeded(mid = true) { intoView(this, mid ? NEEDED : { block: 'nearest', inline: 'nearest' }); }
  checkVisibility(o) {
    opts(o);
    if (!n.here(this) || !n.rect(this) || n.isSkipped(this, !!o?.contentVisibilityAuto)) return false;
    if ((o?.visibilityProperty || o?.checkVisibilityCSS) && n.measure(this, 6) !== 1) return false;
    if (o?.opacityProperty || o?.checkOpacity) for (const x of upFrom(this)) if (x.nodeType === 1 && G.getComputedStyle(x).opacity === '0') return false;
    return true;
  }
  webkitRequestFullscreen() { this.requestFullscreen().catch(() => {}); }
  webkitRequestFullScreen() { this.requestFullscreen().catch(() => {}); }
  requestFullscreen() { return Promise.reject(new TypeError('there is no full screen here')); }
  setPointerCapture(id) { if (!arguments.length) refuse(FEW); holdOn(this, id); }
  releasePointerCapture(id) { if (!arguments.length) refuse(FEW); letGoOf(this, id); }
  hasPointerCapture(id) { if (!arguments.length) refuse(FEW); return isHolding(this, id); }
  animate(frames, o) { if (!arguments.length) refuse(FEW); return inMotion().animate(this, frames, o); }
  getAnimations(o) { opts(o); return motionsOf(this, o); }
  computedStyleMap() { return mapOf(this, () => inTyped().computed(this)); }
}
listed(Element);
const innerOf = x => x.localName === 'template' && x.content ? x.content : x;
// With the shadows that may be written out when `serializableShadowRoots` asks for them, and those in `shadowRoots` in any case.
function htmlOf(at, o) { const l = [...(o?.shadowRoots ?? [])]; for (const s of l) if (!(s instanceof ShadowRoot)) refuse('`shadowRoots` takes shadows'); return n.html(at, !!o?.serializableShadowRoots, l); }
// Markup in which a template can be a shadow.
function putShady(at, s) { const to = at.nodeType === 1 ? innerOf(at) : at; n.fill(to, readFor(at, s, false, true)); seeShades(to); }
// Scrolling answers with a promise; one that goes smoothly is not waited for.
function moved(f) { try { f(); } catch (e) { return Promise.reject(e); } return Promise.resolve({ interrupted: false }); }
// Where to: two numbers, or an object with one or both; what is not said is `x` and `y`.
function scrollGoal(to, x, y) {
  const num = (v, now) => v === undefined ? now : Number.isFinite(v = +v) ? v : 0;
  if (to.length > 1) return [num(to[0], 0), num(to[1], 0), undefined];
  const o = to[0] ?? {};
  if (typeof o !== 'object' && typeof o !== 'function') refuse('scrolling takes two numbers or an object');
  if (o.behavior !== undefined && !['auto', 'instant', 'smooth'].includes(String(o.behavior))) refuse(`no way \`${o.behavior}\` to scroll`);
  return [num(o.left, x), num(o.top, y), o.behavior];
}
const isScroller = x => x === document.documentElement;
// For scripts, in pixels without the `zoom` of the box.
const scrolledOwn = (at, k) => { const v = n.scrolled(at, k); return v && v / n.zoomOf(at); };
const scrollOwn = (at, x, y, by, how) => { const z = n.zoomOf(at); scrollBox(at, x === null ? null : x * z, y === null ? null : y * z, by, how); };
function scrollBox(at, x, y, by, how) { scrollWay(at, x ?? n.scrolled(at, 0), y ?? n.scrolled(at, 1), !!by, how); }
// Something was scrolled since the last frame, so another thing may be under the mouse.
let slid = false;
// Where a box, or the window for `null`, is scrolled to, and how it is moved without anyone hearing of it.
const scrollPlace = at => at ? [n.scrolled(at, 0), n.scrolled(at, 1)] : [n.scrollX(), n.scrollY()];
// `way` says that it is on its way there, so that nothing snaps yet.
const putAt = (at, x, y, by, way) => at ? n.scrollBox(at, x, y, by, way) : n.scrollTo(x, y, by, way);
function scrollHeard(at, ended) {
  slid = true;
  later(() => { if (slid) restOver(); for (const type of ended ? ['scroll', 'scrollend'] : ['scroll']) if (at) fire(at, type); else fire(document, type, { bubbles: true }); });
  if (!at && !lookers.size) return;
  soonFrame();
}
// The smooth ways that are under way: a newer scroll of the same box ends the one before it.
const glides = new Map();
const GLIDE = 250;
function scrollWay(at, x, y, by, how) {
  // Asked again for where it is heading, it goes on as it was.
  const on = glides.get(at);
  if (on && how !== 'instant' && on.x === x && on.y === y) return;
  const from = scrollPlace(at);
  // Any other way ends the one before it, also one to where the box is now.
  glides.delete(at);
  if (!putAt(at, x, y, by)) return;
  if (how === 'instant' || !n.motion() || (how !== 'smooth' && getComputedStyle(at ?? document.documentElement).scrollBehavior !== 'smooth')) return scrollHeard(at, true);
  const to = scrollPlace(at), run = { began: null, last: null, x, y };
  putAt(at, from[0], from[1], false, true);
  run.last = scrollPlace(at);
  glides.set(at, run);
  const step = t => {
    const now = scrollPlace(at);
    if (glides.get(at) !== run) return;
    // A layout moved it meanwhile, to keep in view what was there: the rest of the way goes along.
    for (const k of [0, 1]) { const by = now[k] - run.last[k]; from[k] += by; to[k] += by; }
    run.began ??= t - 16;
    const p = Math.min(1, (t - run.began) / GLIDE), q = p * p * (3 - 2 * p), done = p === 1;
    const moved = putAt(at, from[0] + (to[0] - from[0]) * q, from[1] + (to[1] - from[1]) * q, false, !done);
    run.last = scrollPlace(at);
    if (done) glides.delete(at); else requestAnimationFrame(step);
    if (moved || done) scrollHeard(at, done);
  };
  requestAnimationFrame(step);
}
// How far something from `a` to `b` has to move to stand as asked for in what goes from `from` to `to`.
const tillSeen = (a, b, from, to, how) => how === 'start' ? a - from : how === 'end' ? b - to : how === 'center' || (how === 'needed' && (b <= from || a >= to)) ? (a + b - from - to) / 2 : (a >= from && b <= to) || (a < from && b > to) ? 0 : (a < from) === (b - a <= to - from) ? a - from : b - to;
const INTO = ['start', 'center', 'end', 'nearest'];
// What gets the focus is brought to the middle when nothing of it can be seen, and as little as it takes when a part can.
const NEEDED = { block: 'needed', inline: 'needed', behavior: 'instant' };
function intoView(at, o) {
  if ((!n.measure(at, 6) && !n.rect(at)) || n.isSkipped(at, false)) return;
  n.bringIn(at);
  const say = typeof o === 'object' && o ? o : {}, near = say.container === 'nearest', block = o === false ? 'end' : say.block ?? 'start', inline = say.inline ?? 'nearest';
  if (o !== NEEDED && (!INTO.includes(block) || !INTO.includes(inline))) refuse('no such place to scroll to');
  const s = getComputedStyle(at), z = n.zoomOf(at), [mt, mr, mb, ml] = ['Top', 'Right', 'Bottom', 'Left'].map(k => z * parseFloat(s['scrollMargin' + k]) || 0);
  const go = (box, pads, move) => { const r = at.getBoundingClientRect(), [pt, pr, pb, pl] = pads, x = tillSeen(r.left - ml, r.right + mr, box[0] + pl, box[2] - pr, inline), y = tillSeen(r.top - mt, r.bottom + mb, box[1] + pt, box[3] - pb, block); if (x || y) move(x, y); };
  const padsOf = x => { const s = getComputedStyle(x), z = n.zoomOf(x); return ['Top', 'Right', 'Bottom', 'Left'].map(k => z * parseFloat(s['scrollPadding' + k]) || 0); };
  // All are moved at once first, so that each box sees where the ones in it end up; then each takes its own way there.
  const moves = [], moveTo = (up, x, y) => { const from = scrollPlace(up); if (putAt(up, from[0] + x, from[1] + y, false)) moves.push([up, from, scrollPlace(up)]); };
  const take = () => { for (const [up, from, to] of moves) { putAt(up, from[0], from[1], false); scrollWay(up, to[0], to[1], false, say.behavior); } };
  for (const up of upFrom(at.parentNode)) {
    if (up.nodeType !== 1 || isScroller(up) || up === document.body) continue;
    const how = getComputedStyle(up);
    if (![how.overflowX, how.overflowY].some(v => v === 'auto' || v === 'scroll' || v === 'hidden')) continue;
    const b = up.getBoundingClientRect(), [l, t, w, h] = [0, 1, 2, 3].map(k => n.measure(up, k, true)), left = b.left + l, top = b.top + t;
    go([left, top, left + w, top + h], padsOf(up), (x, y) => moveTo(up, x, y));
    if (near) return take();
  }
  for (const x of upFrom(at)) if (x.nodeType === 1 && getComputedStyle(x).position === 'fixed') return take();
  go([0, 0, G.innerWidth, G.innerHeight], padsOf(document.documentElement), (x, y) => moveTo(null, x, y));
  take();
}
function beside(at, where, x) {
  const up = at.parentNode;
  switch (String(where).toLowerCase()) {
    case 'beforebegin': if (!up) return false; up.insertBefore(x, at); return true;
    case 'afterbegin': at.insertBefore(x, at.firstChild); return true;
    case 'beforeend': at.appendChild(x); return true;
    case 'afterend': if (!up) return false; up.insertBefore(x, at.nextSibling); return true;
  }
  bad(`\`${where}\` is not a place beside an element`, 'SyntaxError');
}

class ShadowRoot extends DocumentFragment {
  constructor() { refuse('Illegal constructor'); }
  get customElementRegistry() { return regOf(this); }
  get mode() { return n.isClosed(this) ? 'closed' : 'open'; }
  get delegatesFocus() { return n.shade(this, 1); }
  get clonable() { return n.shade(this, 2); }
  get serializable() { return n.shade(this, 4); }
  get slotAssignment() { return n.isByHand(this) ? 'manual' : 'named'; }
  set innerHTML(s) { n.fill(this, readFor(this, s === null ? '' : String(s), false, false)); wokenIn(this); }
  setHTMLUnsafe(s) { if (!arguments.length) refuse('`setHTMLUnsafe` takes a text'); putShady(this, String(s)); }
  getHTML(o) { return htmlOf(this, o); }
  get activeElement() { const x = (focused && n.here(focused)) && seenAs(focused, this); return x && n.root(x, false) === this ? x : null; }
  get adoptedStyleSheets() { return adoptedFor(this); }
  set adoptedStyleSheets(list) { adopt(this, list); }
  get styleSheets() { return sheetsIn(this); }
  elementFromPoint(x, y) { return pointed(this, x, y); }
  elementsFromPoint(x, y) { return allPointed(this, x, y); }
  getAnimations() { return motionsOf(this); }
}
listed(ShadowRoot);
handlers(ShadowRoot.prototype, 'slotchange'); handlers(Element.prototype, FULL);
define(ShadowRoot.prototype, 'innerHTML', { ...Object.getOwnPropertyDescriptor(ShadowRoot.prototype, 'innerHTML'), configurable: true });

// ── slots ──

// The slot that a kid of a host is shown in.
function slotOf(x) {
  const host = x.parentNode, s = host && host.nodeType === 1 ? n.shadowOf(host) : null;
  if (!s) return null;
  if (n.isByHand(s)) { for (const k of n.tagged(s, 'slot')) if (k[OF] && k[OF].includes(x)) return k; return null; }
  if (x.nodeType !== 1 && x.nodeType !== 3) return null;
  const name = x.nodeType === 1 ? x.getAttribute('slot') ?? '' : '';
  for (const k of n.tagged(s, 'slot')) if ((k.getAttribute('name') ?? '') === name) return k;
  return null;
}
const openSlot = x => { const s = slotOf(x); return s && !n.isClosed(n.root(s, false)) ? s : null; };
function slotted(slot) {
  const r = n.root(slot, false);
  if (!n.isShadow(r)) return [];
  if (n.isByHand(r)) return (slot[OF] ?? []).filter(x => x.parentNode === r.host);
  return n.kids(r.host).filter(x => slotOf(x) === slot);
}
function slottedDeep(slot) {
  let list = slotted(slot);
  if (!list.length) list = n.kids(slot).filter(x => x.nodeType === 1 || x.nodeType === 3);
  return list.flatMap(x => x.nodeType === 1 && x.localName === 'slot' && n.isShadow(n.root(x, false)) ? slottedDeep(x) : [x]);
}
// After a change in a host or its shadow: slots with something else in them hear of it.
let shaded = false;
const slotsHeard = new WeakMap(), slotsWait = new Set();
function slotsAround(at, named) {
  const host = at.nodeType === 11 ? at : named ? at.parentNode ?? at : at;
  if (host.nodeType === 1 && n.shadowOf(host)) lookAtSlots(n.shadowOf(host));
  const r = n.root(at, false);
  if (n.isShadow(r)) lookAtSlots(r);
}
// Since there are shadows, changes are looked at for the sake of slots; `top` is new, and with `quiet` it was there before anyone could hear.
function seeShades(top, quiet) { if (!shaded && n.shades()) { shaded = true; lookOn(); } if (shaded && top) for (const s of n.shadesIn(top)) { if (n.shade(s, 128)) keptNull(s); lookAtSlots(s, quiet); } }
// A slot that is taken out of a shadow has nothing in it any more.
function slotGone(k) { const was = slotsHeard.get(k); if (!was || n.isShadow(n.root(k, false))) return; slotsHeard.delete(k); if (!was.own) { slotsWait.add(k); soonTold(); } }
function lookAtSlots(s, quiet) {
  for (const k of n.tagged(s, 'slot')) {
    let now = slotted(k);
    // What it shows for want of anything else counts too, once that changes.
    const own = now.length === 0, was = slotsHeard.get(k);
    if (own) now = n.kids(k);
    slotsHeard.set(k, { now, own });
    if (quiet || (was ? was.own === own && now.length === was.now.length && now.every((x, i) => x === was.now[i]) : own)) continue;
    slotsWait.add(k); soonTold();
  }
}
