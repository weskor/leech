// ── the document ──

let current = null, state = 'loading';
const EVENTS = { event: 'Event', events: 'Event', htmlevents: 'Event', svgevents: 'Event', mouseevent: 'MouseEvent', mouseevents: 'MouseEvent', uievent: 'UIEvent', uievents: 'UIEvent' };
for (const k of ['BeforeUnload', 'Composition', 'Custom', 'DeviceMotion', 'DeviceOrientation', 'Drag', 'Focus', 'HashChange', 'Keyboard', 'Message', 'Storage', 'Text', 'Touch']) EVENTS[(k + 'event').toLowerCase()] = k + 'Event';
class Document extends Node {
  constructor() { const d = n.page(null, false); d[IN] = { away: true, type: 'application/xml' }; return d; }
  get implementation() { return (this[IN] ||= {}).made ||= new DOMImplementation(); }
  get URL() { return this[IN]?.away ? 'about:blank' : n.address(); }
  get documentURI() { return this.URL; }
  get baseURI() { const b = this.querySelector('base[href]'); return (b && URL.parse(b.getAttribute('href'), n.near())?.href) || n.near(); }
  get compatMode() { return 'CSS1Compat'; }
  get characterSet() { return 'UTF-8'; }
  get charset() { return 'UTF-8'; }
  get inputEncoding() { return 'UTF-8'; }
  get contentType() { return this[IN]?.type ?? 'text/html'; }
  get doctype() { return n.kids(this).find(x => x.nodeType === 10) ?? null; }
  get referrer() { return this === document ? n.referrer() : ''; }
  get domain() { return G.location.hostname; }
  get lastModified() { return new Date(0).toLocaleString(); }
  get readyState() { return this === document ? state : 'complete'; }
  get defaultView() { return this === document && n.thisFrame() >= 0 ? G : null; }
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
  get designMode() { return this === document && n.design() ? 'on' : 'off'; }
  set designMode(v) { v = String(v).toLowerCase(); if (this === document && (v === 'on' || v === 'off')) { const was = n.design(); if (was !== (v === 'on')) n.design(!was); if (!was && v === 'on') selection.collapse(this, 0); } }
  get cookie() { if (n.origin() === 'null') bad('a page without an origin has no cookies', 'SecurityError'); return [...S.cookies].map(([k, v]) => k ? `${k}=${v}` : v).join('; '); }
  set cookie(s) { if (n.origin() === 'null') bad('a page without an origin has no cookies', 'SecurityError'); setCookie(String(s)); }
  get fonts() { return fontSet; }
  get styleSheets() { return sheetsIn(this); }
  get adoptedStyleSheets() { return adoptedFor(this); }
  set adoptedStyleSheets(list) { adopt(this, list); }
  get timeline() { return inMotion().clock; }
  hasFocus() { return this === document && n.isAbove(n.typedIn()); }
  createElement(tag, o) {
    tag = String(tag);
    const d = customs.size > 0 && customs.get(tag.toLowerCase());
    if (o && o.is) n.missing('`is` on elements');
    return d ? made(d) : n.element(tag, 0);
  }
  createElementNS(space, name) {
    space = space === null || space === undefined || space === '' ? null : String(space); name = String(name);
    const cut = name.indexOf(':'), before = cut < 0 ? null : name.slice(0, cut);
    if (cut === 0 || cut === name.length - 1) bad(`\`${name}\` cannot be the name of an element`, 'InvalidCharacterError');
    if ((before !== null && space === null) || (before === 'xml' && space !== XML) || ((name === 'xmlns' || before === 'xmlns') !== (space === XMLNS))) bad(`\`${name}\` does not go with \`${space}\``, 'NamespaceError');
    if (space === SPACES[0]) { const d = customs.size > 0 && customs.get(name); if (d) return made(d); }
    return elementIn(space, name);
  }
  createTextNode(s) { return n.text(String(s)); }
  createComment(s) { return n.comment(String(s)); }
  createCDATASection(s) { s = String(s); if (this.contentType === 'text/html') bad('not on a page of HTML', 'NotSupportedError'); if (s.includes(']]>')) bad('`]]>` ends it', 'InvalidCharacterError'); return n.rawText(s); }
  createProcessingInstruction(to, s) { to = String(to); s = String(s); if (!/^[\p{L}_:][\p{L}\p{N}_:.\u00B7-]*$/u.test(to) || s.includes('?>')) bad(`\`${to}\` cannot be told anything`, 'InvalidCharacterError'); return n.told(to, s); }
  createDocumentFragment() { return n.piece(); }
  createAttribute(name) { return new Attr(WAIT, null, String(name).toLowerCase(), ''); }
  createAttributeNS(_, name) { return new Attr(WAIT, null, String(name), ''); }
  createEvent(name) { const k = EVENTS[String(name).toLowerCase()]; if (!k) bad(`no event \`${name}\``, 'NotSupportedError'); const ev = new kinds[k](''); ev[OF].ready = false; return ev; }
  createRange() { return new Range(); }
  createTreeWalker(root, what, filter) { return new TreeWalker(WAIT, root, what, filter); }
  createNodeIterator(root, what, filter) { return new NodeIterator(WAIT, root, what, filter); }
  static parseHTMLUnsafe(s) { if (!arguments.length) refuse('`parseHTMLUnsafe` takes a text'); const d = n.page(String(s), true); d[IN] = { away: true }; seeShades(d, true); return d; }
  importNode(x, deep) { if (x.nodeType === 9 || n.isShadow(x)) bad('this cannot be brought into another document', 'NotSupportedError'); return x.cloneNode(typeof deep === 'object' && deep ? !deep.selfOnly : !!deep); }
  adoptNode(x) { if (x.nodeType === 9) bad('a document stays where it is', 'NotSupportedError'); if (n.isShadow(x)) bad('a shadow stays with its host', 'HierarchyRequestError'); if (x.parentNode) x.remove(); return x; }
  getElementsByName(name) { name = String(name); return n.list(() => n.find(this, '[name]').filter(x => x.getAttribute('name') === name), NodeList.prototype); }
  elementFromPoint(x, y) { return pointed(this, x, y); }
  elementsFromPoint(x, y) { return allPointed(this, x, y); }
  caretRangeFromPoint(x, y) { const p = placeFrom(x, y); if (!p) return null; const r = new Range(); r.setStart(p[0], p[1]); r.collapse(true); return r; }
  caretPositionFromPoint(x, y) { const p = placeFrom(x, y); return p && new CaretPosition(WAIT, p); }
  getSelection() { return selection; }
  getAnimations() { return motionsOf(this); }
  execCommand(name, ui, value) { if (this !== document) return false; const k = String(name).toLowerCase(); if (k === 'copy' || k === 'cut') return copyOut(k === 'cut'); return edits().command(typing(), name, value); }
  queryCommandSupported(name) { return edits().query.supported(name); }
  queryCommandEnabled(name) { return this === document && edits().query.enabled(typing(), name); }
  queryCommandState(name) { return this === document && edits().query.state(name); }
  queryCommandIndeterm() { return false; }
  queryCommandValue(name) { return this === document ? edits().query.value(name) : ''; }
  exitFullscreen() { return Promise.resolve(); }
  startViewTransition(f) { const o = typeof f === 'function' ? f : f?.update, done = Promise.resolve(o ? out(o) : undefined); return { updateCallbackDone: done, ready: done, finished: done, skipTransition() {} }; }
  write(...list) {
    if (this === document && (opened !== null || state !== 'loading')) { writePage(list.join('')); return; }
    // While a script of the page runs, what it writes comes right after it.
    if (this === document && current && state === 'loading') { const p = n.read(current.parentNode?.nodeType === 1 ? current.parentNode : this.body, list.join(''), true, true); current.after(p); return; }
    n.missing('`document.write` into a document without a window');
  }
  writeln(...list) { this.write(...list, '\n'); }
  open() { if (this === document) openPage(); else n.missing('`document.open` of a document without a window'); return this; }
  close() { if (this === document) closePage(); }
}
listed(Document);
// What is at a point of the window, as it is seen from a document or a shadow.
function pointed(from, x, y) { x = +x; y = +y; if (!Number.isFinite(x) || !Number.isFinite(y)) refuse('a point takes two numbers'); const k = from !== document && from.nodeType === 9 ? null : n.at(x, y); return k && seenAs(k, from); }
function allPointed(from, x, y) { x = +x; y = +y; if (!Number.isFinite(x) || !Number.isFinite(y)) refuse('a point takes two numbers'); return from !== document && from.nodeType === 9 ? [] : [...new Set(n.allAt(x, y).map(k => seenAs(k, from)))]; }
handlers(Document.prototype, HANDLERS); handlers(Document.prototype, ['readystatechange', 'visibilitychange']);
n.proto('#document', Document.prototype);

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
class DOMRectList { item(k) { return this[k >>> 0] ?? null; } }
define(DOMRectList.prototype, Symbol.iterator, { value: AP[Symbol.iterator], writable: true, configurable: true });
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
