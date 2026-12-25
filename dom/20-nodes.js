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
const documentOf = x => { const r = n.root(x, true); return r.nodeType === 9 ? r : document; };

class Node extends EventTarget {
  constructor() { refuse('Illegal constructor'); }
  get childNodes() { const all = this[LISTS] || (this[LISTS] = make(null)); return all.childNodes || (all.childNodes = n.list(() => n.kids(this), NodeList.prototype)); }
  get ownerDocument() { return this.nodeType === 9 ? null : documentOf(this); }
  get baseURI() { return document.baseURI; }
  getRootNode(o) { return n.root(this, !!(o && o.composed)); }
  isSameNode(x) { return this === x; }
  cloneNode(deep) { const c = n.twin(this, !!deep); if (customs.size > 0) upgradeAll(c); return c; }
  lookupNamespaceURI() { return this.nodeType === 1 ? this.namespaceURI : SPACES[0]; }
  lookupPrefix() { return null; }
  isDefaultNamespace(s) { return s === this.lookupNamespaceURI(null); }
}
listed(Node);
['ELEMENT_NODE', 'ATTRIBUTE_NODE', 'TEXT_NODE', 'CDATA_SECTION_NODE', 'ENTITY_REFERENCE_NODE', 'ENTITY_NODE', 'PROCESSING_INSTRUCTION_NODE', 'COMMENT_NODE', 'DOCUMENT_NODE', 'DOCUMENT_TYPE_NODE', 'DOCUMENT_FRAGMENT_NODE', 'NOTATION_NODE'].forEach((k, i) => { for (const o of [Node, Node.prototype]) define(o, k, { value: i + 1, enumerable: true }); });
[['DISCONNECTED', 1], ['PRECEDING', 2], ['FOLLOWING', 4], ['CONTAINS', 8], ['CONTAINED_BY', 16], ['IMPLEMENTATION_SPECIFIC', 32]].forEach(([k, v]) => { for (const o of [Node, Node.prototype]) define(o, 'DOCUMENT_POSITION_' + k, { value: v, enumerable: true }); });

// Methods several classes have.
function also(classes, from) { for (const C of classes) for (const [k, d] of Object.entries(Object.getOwnPropertyDescriptors(from))) define(C.prototype, k, d); }

class CharacterData extends Node {
  set data(s) { n.setData(this, s === null ? '' : String(s)); }
  get length() { return this.data.length; }
  substringData(from, count) { from >>>= 0; if (from > this.length) bad('past the end of the text', 'IndexSizeError'); return this.data.slice(from, from + (count >>> 0)); }
  appendData(s) { this.data = this.data + s; }
  insertData(at, s) { this.replaceData(at, 0, s); }
  deleteData(at, count) { this.replaceData(at, count, ''); }
  replaceData(at, count, s) { at >>>= 0; const d = this.data; if (at > d.length) bad('past the end of the text', 'IndexSizeError'); n.setData(this, d.slice(0, at) + s + d.slice(at + (count >>> 0))); }
}
listed(CharacterData);
class Text extends CharacterData {
  constructor(s = '') { return n.text(String(s)); }
  get wholeText() { let a = this, s = ''; while (a.previousSibling && a.previousSibling.nodeType === 3) a = a.previousSibling; for (; a && a.nodeType === 3; a = a.nextSibling) s += a.data; return s; }
  splitText(at) { at >>>= 0; const d = this.data; if (at > d.length) bad('past the end of the text', 'IndexSizeError'); const t = n.text(d.slice(at)); if (this.parentNode) this.parentNode.insertBefore(t, this.nextSibling); this.data = d.slice(0, at); return t; }
  get assignedSlot() { return openSlot(this); }
}
listed(Text);
class Comment extends CharacterData { constructor(s = '') { return n.comment(String(s)); } }
class DocumentType extends Node { get name() { return this.nodeName; } get publicId() { return ''; } get systemId() { return ''; } }
class DocumentFragment extends Node { constructor() { return n.piece(); } }

// ── lists ──

class NodeList { item(k) { return this[k >>> 0] ?? null; } }
class HTMLCollection { item(k) { return this[k >>> 0] ?? null; } namedItem(name) { name = String(name); if (name) for (const x of this) if (x.id === name || x.getAttribute('name') === name) return x; return null; } }
class HTMLOptionsCollection extends HTMLCollection {}
class HTMLFormControlsCollection extends HTMLCollection { namedItem(name) { const l = [...this].filter(x => x.id === name || x.getAttribute('name') === name); return l.length < 2 ? l[0] ?? null : Object.assign(n.list(l, RadioNodeList.prototype)); } }
class RadioNodeList extends NodeList { get value() { const x = [...this].find(x => x.type === 'radio' && x.checked); return x ? x.value : ''; } set value(v) { for (const x of this) if (x.type === 'radio' && x.value === String(v)) { x.checked = true; break; } } }
class NamedNodeMap {
  item(k) { return this[k >>> 0] ?? null; }
  getNamedItem(name) { return this[OF].getAttributeNode(name); }
  getNamedItemNS(_, name) { return this[OF].getAttributeNode(name); }
  setNamedItem(a) { return this[OF].setAttributeNode(a); }
  removeNamedItem(name) { const a = this[OF].getAttributeNode(name); if (!a) bad('no such attribute', 'NotFoundError'); this[OF].removeAttribute(name); return a; }
}
const AP = Array.prototype;
for (const C of [NodeList, HTMLCollection, NamedNodeMap]) define(C.prototype, Symbol.iterator, { value: AP[Symbol.iterator], writable: true, configurable: true });
for (const k of ['forEach', 'entries', 'keys', 'values']) define(NodeList.prototype, k, { value: AP[k], writable: true, configurable: true, enumerable: true });
const fixed = (list, C = NodeList) => n.list(list, C.prototype);

class Attr extends Node {
  constructor(key, at, name, value) { if (key !== WAIT) refuse('Illegal constructor'); const a = make(Attr.prototype); a[OF] = { at, value }; a.name = name; return a; }
  get value() { return this[OF].at ? this[OF].at.getAttribute(this.name) ?? this[OF].value : this[OF].value; }
  set value(v) { this[OF].value = String(v); if (this[OF].at) this[OF].at.setAttribute(this.name, v); }
  get ownerElement() { return this[OF].at; }
  get localName() { return this.name.slice(this.name.indexOf(':') + 1); }
  get prefix() { return this.name.includes(':') ? this.name.slice(0, this.name.indexOf(':')) : null; }
  get namespaceURI() { return this.name.startsWith('xlink:') ? 'http://www.w3.org/1999/xlink' : this.name.startsWith('xml:') ? 'http://www.w3.org/XML/1998/namespace' : null; }
  get specified() { return true; }
  get nodeType() { return 2; }
  get nodeName() { return this.name; }
  get nodeValue() { return this.value; }
  set nodeValue(v) { this.value = v; }
  get textContent() { return this.value; }
  set textContent(v) { this.value = v; }
}

// Words in an attribute, as `classList`.
class DOMTokenList {
  constructor(key, at, name) { if (key !== WAIT) refuse('Illegal constructor'); this[OF] = at; this[IN] = name; }
  get length() { return n.words(this[OF], this[IN]).length; }
  get value() { return this[OF].getAttribute(this[IN]) ?? ''; }
  set value(v) { this[OF].setAttribute(this[IN], v); }
  item(k) { return n.words(this[OF], this[IN])[k >>> 0] ?? null; }
  contains(w) { return n.hasWord(this[OF], this[IN], String(w)); }
  add(...list) { for (const w of list) n.setWord(this[OF], this[IN], String(w), true); }
  remove(...list) { for (const w of list) n.setWord(this[OF], this[IN], String(w), false); }
  toggle(w, want) { w = String(w); const has = n.hasWord(this[OF], this[IN], w); const yes = want === undefined ? !has : !!want; if (yes !== has) n.setWord(this[OF], this[IN], w, yes); else if (w === '' || /\s/.test(w)) n.setWord(this[OF], this[IN], w, yes); return yes; }
  replace(a, b) { const list = n.words(this[OF], this[IN]), at = list.indexOf(String(a)); if (at < 0) return false; list[at] = String(b); this.value = [...new Set(list)].join(' '); return true; }
  supports(w) { return this[IN] === 'rel' ? ['stylesheet', 'icon', 'preload', 'modulepreload', 'prefetch', 'noopener', 'noreferrer', 'alternate'].includes(String(w).toLowerCase()) : refuse('this list has no words of its own'); }
  toString() { return this.value; }
  forEach(f, self) { n.words(this[OF], this[IN]).forEach((w, i) => f.call(self, w, i, this)); }
  entries() { return n.words(this[OF], this[IN]).entries(); }
  keys() { return n.words(this[OF], this[IN]).keys(); }
  values() { return n.words(this[OF], this[IN]).values(); }
  [Symbol.iterator]() { return this.values(); }
}
listed(DOMTokenList);
for (let i = 0; i < 16; i++) define(DOMTokenList.prototype, i, { get() { return this.item(i) ?? undefined; }, configurable: true });
const wordsOf = (at, name) => { const all = at[LISTS] || (at[LISTS] = make(null)); return all['=' + name] || (all['=' + name] = new DOMTokenList(WAIT, at, name)); };

// ── what elements, documents and pieces share ──

const asKept = (at, name, f) => { const all = at[LISTS] || (at[LISTS] = make(null)); return all[name] || (all[name] = n.list(f, HTMLCollection.prototype)); };
class Parents {
  get children() { return asKept(this, 'children', () => n.kidElements(this)); }
  append(...list) { this.appendChild(together(list)); }
  prepend(...list) { const x = together(list); this.insertBefore(x, this.firstChild); }
  replaceChildren(...list) { n.fill(this, list.length ? together(list) : null); }
  querySelectorAll(s) { return fixed(n.find(this, String(s))); }
  moveBefore(x, before) { this.insertBefore(x, before); }
}
class Finders {
  getElementsByTagName(tag) { tag = String(tag); return asKept(this, 'tag ' + tag, () => n.tagged(this, tag)); }
  getElementsByTagNameNS(_, tag) { return this.getElementsByTagName(tag); }
  getElementsByClassName(names) { names = String(names); return asKept(this, 'class ' + names, () => n.classed(this, names)); }
}
class Siblings {
  before(...list) { const up = this.parentNode; if (!up) return; let at = this.previousSibling; while (at && list.includes(at)) at = at.previousSibling; const x = together(list); up.insertBefore(x, at ? at.nextSibling : up.firstChild); }
  after(...list) { const up = this.parentNode; if (!up) return; let at = this.nextSibling; while (at && list.includes(at)) at = at.nextSibling; up.insertBefore(together(list), at); }
  replaceWith(...list) { const up = this.parentNode; if (!up) return; let at = this.nextSibling; while (at && list.includes(at)) at = at.nextSibling; const x = together(list); if (this.parentNode === up) up.replaceChild(x, this); else up.insertBefore(x, at); }
}
const bare = C => { const d = Object.getOwnPropertyDescriptors(listed(C).prototype); delete d.constructor; return make(null, Object.fromEntries(Object.entries(d).map(([k, v]) => [k, v]))); };

class Element extends Node {
  get namespaceURI() { return SPACES[n.spaceOf(this)]; }
  get prefix() { return null; }
  get className() { return n.className(this); }
  set className(v) { n.setClassName(this, String(v)); }
  get classList() { return wordsOf(this, 'class'); }
  set classList(v) { this.className = v; }
  get part() { return wordsOf(this, 'part'); }
  get slot() { return this.getAttribute('slot') ?? ''; }
  set slot(v) { this.setAttribute('slot', v); }
  get attributes() { const l = n.list(this.getAttributeNames().map(k => new Attr(WAIT, this, k, this.getAttribute(k))), NamedNodeMap.prototype); l[OF] = this; return l; }
  getAttributeNode(name) { return this.hasAttribute(name) ? new Attr(WAIT, this, n.spaceOf(this) ? String(name) : String(name).toLowerCase(), this.getAttribute(name)) : null; }
  setAttributeNode(a) { const old = this.getAttributeNode(a.name); this.setAttribute(a.name, a.value); a[OF].at = this; return old; }
  removeAttributeNode(a) { this.removeAttribute(a.name); a[OF].at = null; return a; }
  getAttributeNS(_, name) { const k = n.attrBehind(this, String(name)); return k === null ? null : this.getAttribute(k); }
  hasAttributeNS(_, name) { return n.attrBehind(this, String(name)) !== null; }
  setAttributeNS(_, name, v) { this.setAttribute(name, v); }
  removeAttributeNS(_, name) { const k = n.attrBehind(this, String(name)); if (k !== null) this.removeAttribute(k); }
  set innerHTML(s) { const to = this.localName === 'template' && this.content ? this.content : this; n.fill(to, n.read(this, s === null ? '' : String(s), false)); }
  set outerHTML(s) { const up = this.parentNode; if (!up) return; if (up.nodeType === 9) bad('the top of a page cannot be written over', 'NoModificationAllowedError'); up.replaceChild(n.read(up.nodeType === 1 ? up : document.body, String(s), false), this); }
  setHTMLUnsafe(s) { this.innerHTML = s; }
  getHTML() { return this.innerHTML; }
  insertAdjacentElement(where, x) { return beside(this, where, x) ? x : null; }
  insertAdjacentText(where, s) { beside(this, where, n.text(String(s))); }
  insertAdjacentHTML(where, s) { where = String(where).toLowerCase(); const around = where === 'beforebegin' || where === 'afterend' ? this.parentNode : this; if (!around || around.nodeType === 9) bad('there is nothing around it', 'NoModificationAllowedError'); beside(this, where, n.read(around.nodeType === 1 ? around : document.body, String(s), false)); }
  attachShadow(o) { if (!o || !['open', 'closed'].includes(o.mode)) refuse('`attachShadow` takes a mode, `open` or `closed`'); const s = n.attachShadow(this, o.mode === 'closed'); s[IN] = { focus: !!o.delegatesFocus, manual: o.slotAssignment === 'manual' }; return s; }
  get shadowRoot() { const s = n.shadowOf(this); return s && !n.isClosed(s) ? s : null; }
  get assignedSlot() { return openSlot(this); }
  getBoundingClientRect() { const r = n.rect(this); return r ? new DOMRect(...r) : new DOMRect(); }
  getClientRects() { const l = n.rects(this), o = []; for (let i = 0; i < l.length; i += 4) o.push(new DOMRect(l[i], l[i + 1], l[i + 2], l[i + 3])); return Object.assign(o, { item: k => o[k] ?? null }); }
  get clientLeft() { return n.measure(this, 0); }
  get clientTop() { return n.measure(this, 1); }
  get clientWidth() { return n.measure(this, 2); }
  get clientHeight() { return n.measure(this, 3); }
  get scrollWidth() { return n.measure(this, 4); }
  get scrollHeight() { return n.measure(this, 5); }
  get scrollTop() { return isScroller(this) ? G.scrollY : n.scrolled(this, 1); }
  set scrollTop(v) { if (isScroller(this)) G.scrollTo(0, v); else scrollBox(this, null, +v || 0); }
  get scrollLeft() { return isScroller(this) ? 0 : n.scrolled(this, 0); }
  set scrollLeft(v) { if (!isScroller(this)) scrollBox(this, +v || 0, null); }
  scrollTo(x, y) { if (isScroller(this)) return G.scrollTo(x, y); const o = typeof x === 'object' && x ? x : { left: x, top: y }; scrollBox(this, o.left ?? null, o.top ?? null); }
  scroll(x, y) { this.scrollTo(x, y); }
  scrollBy(x, y) { const o = typeof x === 'object' && x ? x : { left: x, top: y }; this.scrollTo(this.scrollLeft + (+o.left || 0), this.scrollTop + (+o.top || 0)); }
  scrollIntoView(o) { intoView(this, o); }
  checkVisibility() { return this.isConnected && n.measure(this, 6) === 1; }
  requestFullscreen() { return Promise.reject(new TypeError('there is no full screen here')); }
  setPointerCapture(id) { captured = this; }
  releasePointerCapture(id) { if (captured === this) captured = null; }
  hasPointerCapture(id) { return captured === this; }
  animate(frames, o) { return new Animation(new KeyframeEffect(this, frames, o)); }
  getAnimations() { return []; }
  computedStyleMap() { n.missing('computedStyleMap'); return new Map(); }
}
listed(Element);
const isScroller = x => x === document.documentElement;
function scrollBox(at, x, y) { if (n.scrollBox(at, x ?? n.scrolled(at, 0), y ?? n.scrolled(at, 1))) later(() => fire(at, 'scroll')); }
function intoView(at, o) { const r = at.getBoundingClientRect(), h = G.innerHeight, how = typeof o === 'object' && o ? o.block || 'start' : o === false ? 'end' : 'start'; for (let up = at.parentElement; up; up = up.parentElement) { if (isScroller(up) || !n.measure(up, 7)) continue; const b = up.getBoundingClientRect(); if (r.top < b.top || r.bottom > b.bottom) { up.scrollTop += r.top - b.top; return intoView(up, o); } } let y = r.top; if (how === 'end') y = r.bottom - h; else if (how === 'center') y = r.top - (h - r.height) / 2; else if (how === 'nearest') { if (r.top >= 0 && r.bottom <= h) return; if (r.top >= 0) y = r.bottom - h; } G.scrollTo(0, G.scrollY + y); }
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
  get mode() { return n.isClosed(this) ? 'closed' : 'open'; }
  get delegatesFocus() { return !!(this[IN] && this[IN].focus); }
  get slotAssignment() { return this[IN] && this[IN].manual ? 'manual' : 'named'; }
  set innerHTML(s) { n.fill(this, n.read(this, s === null ? '' : String(s), false)); }
  setHTMLUnsafe(s) { this.innerHTML = s; }
  getHTML() { return this.innerHTML; }
  get activeElement() { const x = focused && seenAs(focused, this); return x && n.root(x, false) === this ? x : null; }
  get adoptedStyleSheets() { return adoptedFor(this); }
  set adoptedStyleSheets(list) { adopt(this, list); }
  get styleSheets() { return sheetsIn(this); }
  elementFromPoint(x, y) { return document.elementFromPoint(x, y); }
  getAnimations() { return []; }
}
listed(ShadowRoot);
define(ShadowRoot.prototype, 'innerHTML', { ...Object.getOwnPropertyDescriptor(ShadowRoot.prototype, 'innerHTML'), configurable: true });

// ── slots ──

// The slot that a kid of a host is shown in.
function slotOf(x) {
  const host = x.parentNode, s = host && host.nodeType === 1 ? n.shadowOf(host) : null;
  if (!s) return null;
  if (s[IN] && s[IN].manual) { for (const k of n.tagged(s, 'slot')) if (k[OF] && k[OF].includes(x)) return k; return null; }
  if (x.nodeType !== 1 && x.nodeType !== 3) return null;
  const name = x.nodeType === 1 ? x.getAttribute('slot') ?? '' : '';
  for (const k of n.tagged(s, 'slot')) if ((k.getAttribute('name') ?? '') === name) return k;
  return null;
}
const openSlot = x => { const s = slotOf(x); return s && !n.isClosed(n.root(s, false)) ? s : null; };
function slotted(slot) {
  const r = n.root(slot, false);
  if (!n.isShadow(r)) return [];
  return n.kids(r.host).filter(x => slotOf(x) === slot);
}
function slottedDeep(slot) {
  let list = slotted(slot);
  if (!list.length) list = n.kids(slot).filter(x => x.nodeType === 1 || x.nodeType === 3);
  return list.flatMap(x => x.nodeType === 1 && x.localName === 'slot' && n.isShadow(n.root(x, false)) ? slottedDeep(x) : [x]);
}
// After a change in a host or its shadow: slots with something else in them hear of it.
const slotsHeard = new WeakMap(), slotsWait = new Set();
function lookAtSlots(host) {
  const s = n.shadowOf(host);
  if (!s) return;
  for (const k of n.tagged(s, 'slot')) {
    const now = slotted(k), was = slotsHeard.get(k) || [];
    if (now.length !== was.length || now.some((x, i) => x !== was[i])) { slotsHeard.set(k, now); if (!slotsWait.size) queueMicrotask(() => { const all = [...slotsWait]; slotsWait.clear(); for (const x of all) fire(x, 'slotchange', { bubbles: true }); }); slotsWait.add(k); }
  }
}
