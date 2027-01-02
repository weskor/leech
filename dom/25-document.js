// ── the document ──

let current = null, state = 'loading';
const EVENTS = { event: 'Event', events: 'Event', htmlevents: 'Event', svgevents: 'Event', mouseevent: 'MouseEvent', mouseevents: 'MouseEvent', uievent: 'UIEvent', uievents: 'UIEvent' };
for (const k of ['BeforeUnload', 'Composition', 'Custom', 'DeviceMotion', 'DeviceOrientation', 'Drag', 'Focus', 'HashChange', 'Keyboard', 'Message', 'Storage', 'Text', 'Touch']) EVENTS[(k + 'event').toLowerCase()] = k + 'Event';
const isHtml = x => x.namespaceURI === SPACES[0];
// The title of a drawing stands right in it, that of any other page anywhere.
const titleOf = d => { const top = d.documentElement, drawn = top?.namespaceURI === SPACES[1] && top.localName === 'svg'; return (drawn ? n.kids(top) : n.tagged(d, 'title')).find(x => x.localName === 'title' && x.namespaceURI === SPACES[drawn ? 1 : 0]); };
// A picture or a text in a frame has a kind of its own, and is a page for all else.
const isXml = d => /xml$/.test(d.contentType);
// `location` is a document's own, and nobody can replace it.
const PLACED = { get location() { return this === document ? location : null; }, set location(v) { if (this === document) goTo(nearBy(String(v), n.firstFrame()), false, by(n.callingFrame())); } };
const ownPlace = d => define(d, 'location', { ...Object.getOwnPropertyDescriptor(PLACED, 'location'), enumerable: true, configurable: false });
// A film made by a script sounds, whatever is written on it later: `muted` counts where the element was made with it.
function filmMade(x) { if (x.localName === 'video' || x.localName === 'audio') (x[OF] ||= {}).muted = false; return x; }
class Document extends Node {
  constructor() { const d = Object.setPrototypeOf(n.page(null, false), new.target.prototype); d[IN] = { away: true, type: 'application/xml' }; ownPlace(d); strayMade(); return d; }
  get implementation() { return (this[IN] ||= {}).made ||= new DOMImplementation(WAIT, this); }
  get URL() { return this[IN]?.away ? 'about:blank' : this[IN]?.url ?? n.address(); }
  get documentURI() { return this.URL; }
  get baseURI() { const near = this[IN]?.away ? 'about:blank' : this[IN]?.url ?? n.near(); if (!n.based()) return near; const b = n.find(this, 'base[href]')[0], u = b && URL.parse(b.getAttribute('href'), near); return u && !/^(data|javascript):/.test(u.href) ? u.href : near; }
  // The page itself is always drawn by the rules of today.
  get compatMode() { return (this[IN]?.away || this[IN]?.parsed) && this.contentType === 'text/html' && !this.doctype ? 'BackCompat' : 'CSS1Compat'; }
  cloneNode(deep) { const d = Object.setPrototypeOf(super.cloneNode(deep), Object.getPrototypeOf(this)); d[IN] = { away: true, type: this.contentType }; strayMade(); return d; }
  get characterSet() { return n.charsetShown(this === document ? writtenIn : this[IN]?.charset ?? ''); }
  get charset() { return n.charsetShown(this === document ? writtenIn : this[IN]?.charset ?? ''); }
  get inputEncoding() { return n.charsetShown(this === document ? writtenIn : this[IN]?.charset ?? ''); }
  get contentType() { return this[IN]?.type ?? (this === document && S.tree && me()?.began.doc.type || 'text/html'); }
  get doctype() { return n.kids(this).find(x => x.nodeType === 10) ?? null; }
  get referrer() { return this === document ? n.referrer() : ''; }
  get domain() { return URL.parse(n.origin())?.hostname ?? ''; }
  set domain(v) { v = String(v); const at = this.domain; if (this !== document || n.isBarred('')) bad('the `document.domain` of this page cannot be set', 'SecurityError'); if (v === at) return; if (v === '' || !at.endsWith('.' + v)) bad(`\`${v}\` is no part of \`${at}\``, 'SecurityError'); n.missing('a `document.domain` that is set, as windows of other hosts stay apart,'); }
  get lastModified() { const d = new Date(Math.floor(n.clock() / 1000) * 1000 + performance.timeOrigin), two = v => String(v).padStart(2, '0'); return `${two(d.getMonth() + 1)}/${two(d.getDate())}/${d.getFullYear()} ${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}`; }
  get readyState() { return this === document ? state : 'complete'; }
  get defaultView() { return this === document && n.thisFrame() >= 0 ? G : null; }
  get location() { return this === document ? G.location : null; }
  set location(v) { location.href = v; }
  get head() { return n.part(this, 'head'); }
  get body() { return n.part(this, 'body'); }
  set body(x) { const old = this.body; if (old) old.replaceWith(x); else this.documentElement.appendChild(x); }
  get title() { const t = titleOf(this); return t ? ownText(t).replace(/[\t\n\f\r ]+/g, ' ').replace(/^ | $/g, '') : ''; }
  set title(s) {
    let t = titleOf(this);
    const top = this.documentElement;
    if (top?.namespaceURI === SPACES[1] && top.localName === 'svg') { if (!t) t = top.insertBefore(n.element('title', 1), top.firstChild); }
    else if (top?.namespaceURI !== SPACES[0]) return;
    if (!t) { if (!this.head) return; t = this.head.appendChild(n.element('title', 0)); }
    t.textContent = s;
  }
  get dir() { return this.documentElement?.dir ?? ''; }
  set dir(v) { if (this.documentElement) this.documentElement.dir = v; }
  get forms() { return asKept(this, 'forms', () => n.tagged(this, 'form')); }
  get images() { return asKept(this, 'images', () => n.tagged(this, 'img').filter(isHtml)); }
  get links() { return asKept(this, 'links', () => n.find(this, 'a[href], area[href]')); }
  get scripts() { return asKept(this, 'scripts', () => n.tagged(this, 'script')); }
  get anchors() { return asKept(this, 'anchors', () => n.find(this, 'a[name]').filter(isHtml)); }
  get applets() { return asKept(this, 'applets', () => []); }
  get xmlEncoding() { return null; }
  get xmlVersion() { return this.contentType === 'text/html' ? null : '1.0'; }
  get xmlStandalone() { return false; }
  get prerendering() { return false; }
  get wasDiscarded() { return false; }
  captureEvents() {}
  releaseEvents() {}
  get embeds() { return asKept(this, 'embeds', () => n.tagged(this, 'embed')); }
  get plugins() { return this.embeds; }
  get currentScript() { return this === document ? current : null; }
  get activeElement() { return this !== document ? this.body : ((focused && n.here(focused)) && seenAs(focused, this)) || this.body; }
  get rootElement() { const x = this.documentElement; return x instanceof SVGSVGElement ? x : null; }
  get scrollingElement() { return this.documentElement; }
  get visibilityState() { return unseen || (this === document && isGone()) ? 'hidden' : 'visible'; }
  get hidden() { return this.visibilityState === 'hidden'; }
  get fullscreenElement() { return null; }
  get fullscreenEnabled() { return false; }
  get fullscreen() { return false; }
  get webkitIsFullScreen() { return false; }
  get webkitFullscreenEnabled() { return this.fullscreenEnabled; }
  get webkitFullscreenElement() { return this.fullscreenElement; }
  get webkitCurrentFullScreenElement() { return this.fullscreenElement; }
  webkitExitFullscreen() { this.exitFullscreen(); }
  webkitCancelFullScreen() { this.exitFullscreen(); }
  get webkitHidden() { return this.hidden; }
  get webkitVisibilityState() { return this.visibilityState; }
  get pictureInPictureEnabled() { return false; }
  clear() {}
  get pointerLockElement() { return null; }
  get pictureInPictureElement() { return null; }
  exitPictureInPicture() { return Promise.reject(new DOMException('nothing is in a picture of its own', 'InvalidStateError')); }
  exitPointerLock() {}
  hasStorageAccess() { return Promise.resolve(true); }
  requestStorageAccess() { return Promise.resolve(); }
  get designMode() { return this === document && n.design() ? 'on' : 'off'; }
  set designMode(v) { v = String(v).toLowerCase(); if (this === document && (v === 'on' || v === 'off')) { const was = n.design(); if (was !== (v === 'on')) n.design(!was); if (!was && v === 'on') selection.collapse(this, 0); } }
  // One without a window has none.
  get cookie() { return this === document ? cookieText() : ''; }
  set cookie(s) { if (this === document) setCookie(String(s)); }
  get fonts() { return fontSet; }
  get styleSheets() { return sheetsIn(this); }
  get adoptedStyleSheets() { return adoptedFor(this); }
  set adoptedStyleSheets(list) { adopt(this, list); }
  get timeline() { return inMotion().clock; }
  get customElementRegistry() { return regOf(this); }
  hasFocus() { return this === document && n.isAbove(n.typedIn()); }
  createElement(tag, o) {
    if (!arguments.length) refuse(FEW);
    tag = String(tag);
    const type = this[IN]?.type;
    if (type && type !== 'text/html') { if (tag.includes(':') && /^:|:$/.test(tag)) bad(`\`${tag}\` cannot be the name of an element`, 'InvalidCharacterError'); if (!S.scoped && this === document) return ownedBy(this, type === 'application/xhtml+xml' ? n.element(tag, 0, true) : elementIn(null, tag)); }
    if (S.scoped || this !== document || o?.customElementRegistry !== undefined) { const low = !type || type === 'text/html' ? lowered(tag) : tag; return madeScoped(this, !type || type === 'text/html' || type === 'application/xhtml+xml' ? low : null, o, () => !type || type === 'text/html' ? n.element(tag, 0) : type === 'application/xhtml+xml' ? n.element(tag, 0, true) : elementIn(null, tag)); }
    const d = customs.size > 0 && customs.get(tag.toLowerCase());
    if (typeof o === 'object' && o !== null && o.is !== undefined) return madeAs(tag, String(o.is));
    return ownedBy(this, d && !d.tag ? made(d) : filmMade(n.element(tag, 0)));
  }
  createElementNS(space, name, o) {
    if (arguments.length < 2) refuse(FEW);
    space = nameIn(space, name = String(name));
    const cut = name.indexOf(':'), before = cut < 0 ? null : name.slice(0, cut);
    if (S.scoped || o?.customElementRegistry !== undefined) { const el = madeScoped(this, space === SPACES[0] ? name.slice(cut + 1) : null, o, () => space === SPACES[0] && (before || /[A-Z]/.test(name)) ? n.element(name.slice(cut + 1), 0, true) : elementIn(space, name)); return space === SPACES[0] && before ? withPrefix(el, before) : el; }
    if (space === SPACES[0]) { if (typeof o === 'object' && o !== null && o.is !== undefined) return madeAs(name, String(o.is)); const d = customs.size > 0 && customs.get(name.slice(cut + 1)); if (d && !d.tag) return before ? withPrefix(made(d), before) : made(d); if (before) return ownedBy(this, withPrefix(n.element(name.slice(cut + 1), 0, true), before)); if (/[A-Z]/.test(name)) return ownedBy(this, n.element(name, 0, true)); }
    return ownedBy(this, elementIn(space, name));
  }
  createTextNode(s) { if (!arguments.length) refuse(FEW); return ownedBy(this, n.text(String(s))); }
  createComment(s) { if (!arguments.length) refuse(FEW); return ownedBy(this, n.comment(String(s))); }
  createCDATASection(s) { if (!arguments.length) refuse(FEW); s = String(s); if (this.contentType === 'text/html') bad('not on a page of HTML', 'NotSupportedError'); if (s.includes(']]>')) bad('`]]>` ends it', 'InvalidCharacterError'); return ownedBy(this, n.rawText(s)); }
  createProcessingInstruction(to, s) { if (arguments.length < 2) refuse(FEW); to = String(to); s = String(s); if (!/^[\p{L}_:][\p{L}\p{N}_:.\u00B7-]*$/u.test(to) || s.includes('?>')) bad(`\`${to}\` cannot be told anything`, 'InvalidCharacterError'); return ownedBy(this, n.told(to, s)); }
  createDocumentFragment() { return ownedBy(this, n.piece()); }
  createAttribute(name) { if (!arguments.length) refuse(FEW); name = String(name); if (/^$|[\0\t\n\f\r />=]/.test(name)) bad(`\`${name}\` cannot be the name of an attribute`, 'InvalidCharacterError'); if (this.contentType === 'text/html') name = lowered(name); return new Attr(WAIT, name, null, name); }
  createAttributeNS(space, name) { if (arguments.length < 2) refuse(FEW); space = nameIn(space, name = String(name), true); return new Attr(WAIT, name, space, space === null ? name : name.slice(name.indexOf(':') + 1)); }
  createEvent(name) { if (!arguments.length) refuse(FEW); const k = EVENTS[String(name).toLowerCase()]; if (!k) bad(`no event \`${name}\``, 'NotSupportedError'); const ev = new kinds[k](''); ev[OF].ready = false; return ev; }
  createRange() { const r = new Range(); if (this !== document) { r.setStart(this, 0); r.collapse(true); } return r; }
  createTreeWalker(root, what, filter) { return new TreeWalker(WAIT, root, what, filter); }
  createNodeIterator(root, what, filter) { return new NodeIterator(WAIT, root, what, filter); }
  static parseHTMLUnsafe(s) { if (!arguments.length) refuse('`parseHTMLUnsafe` takes a text'); const d = n.page(String(s), true, true); d[IN] = { away: true }; strayMade(); seeShades(d, true); return d; }
  importNode(x, deep) { if (x.nodeType === 9 || n.isShadow(x)) bad('this cannot be brought into another document', 'NotSupportedError'); if (x.nodeType === 2) return x.cloneNode(); const o = typeof deep === 'object' && deep ? deep : null, other = S.scoped || o?.customElementRegistry !== undefined ? askedReg(this, o) : undefined; if (o?.customElementRegistry === null) refuse('`importNode` takes a registry that is there'); return copyFor(x, o ? !o.selfOnly : !!deep, this, true, other); }
  adoptNode(x) {
    if (!isNode(x)) refuse('`adoptNode` takes a node');
    if (x.nodeType === 9) bad('a document stays where it is', 'NotSupportedError');
    if (n.isShadow(x)) bad('a shadow stays with its host', 'HierarchyRequestError');
    if (x instanceof Attr) { if (x.ownerElement) x.ownerElement.removeAttributeNode(x); return x; }
    const from = S.stray && isNode(x) ? n.root(x, true) : null;
    if (x.parentNode) x.remove();
    if (S.stray) n.makeIn(x, this === document ? null : this);
    if (x.nodeType !== 1) return x;
    if (S.nulls) adoptRegs(x, true);
    if (from?.nodeType === 9 && from !== this) for (const y of [x, ...n.tagged(x, 'img')]) if (y.localName === 'img' && !y[WAIT]) watchFile(y);
    if (S.adopts) { for (const y of [x, ...n.tagged(x, '*')]) if (y[MAKES]?.on.adoptedCallback) movedHome(y, this); tellOwn(); }
    return x;
  }
  getElementsByName(name) { if (!arguments.length) refuse(FEW); name = String(name); return n.list(() => n.find(this, '[name]').filter(x => isHtml(x) && x.getAttribute('name') === name), NodeList.prototype); }
  elementFromPoint(x, y) { return pointed(this, x, y); }
  elementsFromPoint(x, y) { return allPointed(this, x, y); }
  caretRangeFromPoint(x, y) { const p = placeFrom(this, x ?? 0, y ?? 0); if (!p) return null; const r = new Range(); r.setStart(p[0], p[1]); r.collapse(true); return r; }
  caretPositionFromPoint(x, y) { const p = placeFrom(this, x, y); return p && new CaretPosition(WAIT, p); }
  getSelection() { return this === document ? selection : this.defaultView?.getSelection() ?? null; }
  getAnimations() { return motionsOf(this); }
  execCommand(name, ui, value) { if (!arguments.length) refuse(FEW); if (this !== document) return false; const k = String(name).toLowerCase(); if (k === 'copy' || k === 'cut') return copyOut(k === 'cut'); return edits().command(typing(), name, value); }
  queryCommandSupported(name) { if (!arguments.length) refuse(FEW); return edits().query.supported(name); }
  queryCommandEnabled(name) { if (!arguments.length) refuse(FEW); return this === document && edits().query.enabled(typing(), name); }
  queryCommandState(name) { if (!arguments.length) refuse(FEW); return this === document && edits().query.state(name); }
  queryCommandIndeterm() { return false; }
  queryCommandValue(name) { if (!arguments.length) refuse(FEW); return this === document ? edits().query.value(name) : ''; }
  exitFullscreen() { return Promise.resolve(); }
  startViewTransition(f) { return inSwaps().start(f); }
  get activeViewTransition() { return swaps && this === document ? swaps.now : null; }
  write(...list) {
    list = list.map(String);
    if (this === document && isXml(this)) bad('a page of XML is not written to', 'InvalidStateError');
    if (this === document && (opened !== null || state !== 'loading')) { writePage(list.join('')); return; }
    if (this === document && (current || spot) && state === 'loading') { writeBehind(list.join('')); return; }
    writeAway(this, list.join(''));
  }
  writeln(...list) { this.write(...list, '\n'); }
  open(...a) { if (a.length >= 3) { if (!this.defaultView) bad('a document without a window opens none', 'InvalidAccessError'); return this.defaultView.open(...a); } if (this === document && isXml(this)) bad('a page of XML is not written to', 'InvalidStateError'); if (this === document) openPage(); else { awayText.delete(this); writeAway(this, ''); } return this; }
  close() { if (isXml(this)) bad('a page of XML is not written to', 'InvalidStateError'); if (this === document) closePage(); else awayText.delete(this); }
}
listed(Document);
// What was written into a document that nobody sees, until it is closed: all of it is read again for every piece.
const awayText = new WeakMap();
function writeAway(d, s) {
  if (d.defaultView) { n.missing('`document.write` into a page of another window'); return; }
  const text = (awayText.get(d) ?? '') + s;
  awayText.set(d, text);
  d.replaceChildren(...n.page(text, false, true).childNodes);
}
// What is at a point of the window, as it is seen from a document or a shadow.
function pointed(from, x, y) { x = +x; y = +y; if (!Number.isFinite(x) || !Number.isFinite(y)) refuse('a point takes two numbers'); const k = from !== document && from.nodeType === 9 ? null : n.at(x, y); return k && seenAs(k, from); }
function allPointed(from, x, y) { x = +x; y = +y; if (!Number.isFinite(x) || !Number.isFinite(y)) refuse('a point takes two numbers'); return from !== document && from.nodeType === 9 ? [] : [...new Set(n.allAt(x, y).map(k => seenAs(k, from)))]; }
n.lend(HEARING, Document.prototype); handlers(Document.prototype, 'readystatechange visibilitychange freeze resume pointerlockchange pointerlockerror'); handlers(Document.prototype, FULL);
// The colours that `<body>` says in attributes.
for (const [k, of] of [['fgColor', 'text'], ['linkColor', 'link'], ['vlinkColor', 'vLink'], ['alinkColor', 'aLink'], ['bgColor', 'bgColor']]) define(Document.prototype, k, { get() { return this.body?.[of] ?? ''; }, set(v) { if (this.body) this.body[of] = v; }, enumerable: true, configurable: true });
class HTMLDocument extends Document { constructor() { refuse('Illegal constructor'); } }
n.proto('#document', HTMLDocument.prototype);

// ── boxes and places ──

const named = o => o === undefined || o === null ? {} : typeof o === 'object' || typeof o === 'function' ? o : refuse('this takes an object with names');
// The numbers are in a list under `OF`. `hear` there is told when a script changes one: then it stands for an attribute of a drawing.
const counted = (C, names, set) => names.forEach((k, i) => n.pair(C.prototype, k, function () { const l = this[OF]; l.look?.(); return l[i]; }, set && function (v) { const l = this[OF]; v = +v; if (l.strict && !isFinite(Math.fround(v))) refuse('this takes a number'); l.look?.(); if (l.fixed) bad('this can only be read', 'NoModificationAllowedError'); l[i] = v; l.hear?.(); }));
class DOMRectReadOnly {
  constructor(x = 0, y = 0, width = 0, height = 0) { this[OF] = [+x, +y, +width, +height]; }
  get top() { const l = this[OF]; return Math.min(l[1], l[1] + l[3]); } get right() { const l = this[OF]; return Math.max(l[0], l[0] + l[2]); }
  get bottom() { const l = this[OF]; return Math.max(l[1], l[1] + l[3]); } get left() { const l = this[OF]; return Math.min(l[0], l[0] + l[2]); }
  toJSON() { const { x, y, width, height, top, right, bottom, left } = this; return { x, y, width, height, top, right, bottom, left }; }
  static fromRect(o) { o = named(o); return new DOMRectReadOnly(o.x, o.y, o.width, o.height); }
}
class DOMRect extends DOMRectReadOnly { constructor(...l) { super(...l); } static fromRect(o) { o = named(o); return new DOMRect(o.x, o.y, o.width, o.height); } }
counted(DOMRectReadOnly, ['x', 'y', 'width', 'height']); counted(DOMRect, ['x', 'y', 'width', 'height'], true); tagged(listed(DOMRectReadOnly)); tagged(listed(DOMRect));
const DOMRectList = long(class DOMRectList { item(k) { return this[k >>> 0] ?? null; } });
define(DOMRectList.prototype, Symbol.iterator, { value: AP[Symbol.iterator], writable: true, configurable: true });
class DOMPointReadOnly {
  constructor(x = 0, y = 0, z = 0, w = 1) { this[OF] = [+x, +y, +z, +w]; }
  matrixTransform() { return inTurns().pointThrough(arguments[0], this[OF]); }
  toJSON() { const [x, y, z, w] = this[OF]; return { x, y, z, w }; }
  static fromPoint(o) { o = named(o); return new DOMPointReadOnly(o.x, o.y, o.z, o.w); }
}
class DOMPoint extends DOMPointReadOnly { constructor(...l) { super(...l); } static fromPoint(o) { o = named(o); return new DOMPoint(o.x, o.y, o.z, o.w); } }
counted(DOMPointReadOnly, ['x', 'y', 'z', 'w']); counted(DOMPoint, ['x', 'y', 'z', 'w'], true); tagged(listed(DOMPointReadOnly)); tagged(listed(DOMPoint));
let turnings = null;
const inTurns = () => turnings ??= makeTurns(), matrixOf = l => new (inTurns().DOMMatrix)(l);
lazily(inTurns, 'DOMMatrix DOMMatrixReadOnly WebKitCSSMatrix SVGMatrix DOMQuad');
for (const [k, C] of [['SVGPoint', DOMPoint], ['SVGRect', DOMRect]]) define(G, k, { value: C, writable: true, configurable: true });
// `m` holds the sixteen numbers, column after column, and `flat` is what `is2D` says.
// later: n refuse bad define listed tagged counted named DOMPoint DOMRect OF
function makeTurns() {
  const UNIT = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], NAMES = ['m11', 'm12', 'm13', 'm14', 'm21', 'm22', 'm23', 'm24', 'm31', 'm32', 'm33', 'm34', 'm41', 'm42', 'm43', 'm44'], FLAT = { a: 0, b: 1, c: 4, d: 5, e: 12, f: 13 }, DEEP = [2, 3, 6, 7, 8, 9, 10, 11, 14, 15];
  const spread = l => [l[0], l[1], 0, 0, l[2], l[3], 0, 0, 0, 0, 1, 0, l[4], l[5], 0, 1];
  const times = (a, b) => { const o = []; for (let c = 0; c < 16; c += 4) for (let r = 0; r < 4; r++) o.push(a[r] * b[c] + a[r + 4] * b[c + 1] + a[r + 8] * b[c + 2] + a[r + 12] * b[c + 3]); return o; };
  const fresh = (m, flat, C = DOMMatrix) => { const x = Object.create(C.prototype); x[OF] = { m, flat, hear: null }; return x; };
  // What a script says a matrix is: one of these, or an object with some of the names.
  function given(o) {
    if (o === undefined || o === null) return [UNIT, true]; if (typeof o !== 'object' && typeof o !== 'function') refuse('that is no matrix');
    if (o[OF]?.m) return [o[OF].m, o[OF].flat];
    const m = [...UNIT], got = k => { const v = o[k]; return v === undefined ? undefined : +v; }; let flat = true; const told = o.is2D;
    const same = (a, b) => a === b || (a !== a && b !== b), v = {}; for (const k of Object.keys(FLAT)) v[k] = got(k); for (const k of NAMES) v[k] = got(k);
    for (const k of Object.keys(FLAT)) { const i = FLAT[k], long = v[NAMES[i]]; if (v[k] !== undefined && long !== undefined && !same(v[k], long)) refuse(`\`${k}\` and \`${NAMES[i]}\` are not the same`); const x = long ?? v[k]; if (x !== undefined) m[i] = x; }
    for (const i of DEEP) if (v[NAMES[i]] !== undefined) { m[i] = v[NAMES[i]]; if (m[i] !== UNIT[i]) flat = false; }
    if (told !== undefined) { if (told && !flat) refuse('this matrix is not flat'); flat = !!told; }
    return [m, flat];
  }
  const AWAY = /[\d.](%|(r?em|r?ex|r?ch|r?ic|r?cap|r?lh|[sld]?v(w|h|i|b|min|max)|cq(w|h|i|b|min|max))\b)/i;
  function read(s) {
    if (s === '') return [[...UNIT], true]; s = s.replace(/\/\*.*?\*\//gs, ' ').trim(); if (s.toLowerCase() === 'none') return [[...UNIT], true];
    const l = AWAY.test(s) || /sibling-|;/i.test(s) ? null : n.turnOf(s); if (!l) bad(`\`${s}\` is no \`transform\` that stands by itself`, 'SyntaxError');
    return [l, !/3d\(|(rotate[xy]|translatez|scalez|perspective|rotatez)\(/i.test(s)];
  }
  const whole = l => { if (l.length === 6) return [spread(l), true]; if (l.length === 16) return [l, false]; refuse('a matrix has 6 or 16 numbers'); };
  // Halves and quarters come out whole.
  const round = deg => { const q = deg % 360; if (q % 90 === 0) { const k = ((q / 90) + 4) % 4; return [[1, 0, -1, 0][k], [0, 1, 0, -1][k]]; } const r = deg * Math.PI / 180; return [Math.cos(r), Math.sin(r)]; };
  function about(x, y, z, deg) {
    const long = Math.hypot(x, y, z); if (long === 0) return UNIT; x /= long; y /= long; z /= long;
    const [c, s] = round(deg), t = 1 - c; return [t * x * x + c, t * x * y + s * z, t * x * z - s * y, 0, t * x * y - s * z, t * y * y + c, t * y * z + s * x, 0, t * x * z + s * y, t * y * z - s * x, t * z * z + c, 0, 0, 0, 0, 1];
  }
  const moved = (x, y, z) => { const m = [...UNIT]; m[12] = x; m[13] = y; m[14] = z; return m; }, sized = (x, y, z) => { const m = [...UNIT]; m[0] = x; m[5] = y; m[10] = z; return m; };
  function undone(m, flat) {
    if (flat) { const [a, b, , , c, d] = m, e = m[12], f = m[13], k = a * d - b * c; if (k === 0 || !isFinite(k)) return null; return spread([d / k, -b / k, -c / k, a / k, (c * f - d * e) / k, (b * e - a * f) / k]); }
    const p = (i, j, k, l) => m[i] * m[j] - m[k] * m[l];
    const s0 = p(0, 5, 4, 1), s1 = p(0, 6, 4, 2), s2 = p(0, 7, 4, 3), s3 = p(1, 6, 5, 2), s4 = p(1, 7, 5, 3), s5 = p(2, 7, 6, 3), c5 = p(10, 15, 14, 11), c4 = p(9, 15, 13, 11), c3 = p(9, 14, 13, 10), c2 = p(8, 15, 12, 11), c1 = p(8, 14, 12, 10), c0 = p(8, 13, 12, 9);
    const k = s0 * c5 - s1 * c4 + s2 * c3 + s3 * c2 - s4 * c1 + s5 * c0; if (k === 0 || !isFinite(k)) return null;
    return [m[5] * c5 - m[6] * c4 + m[7] * c3, -m[1] * c5 + m[2] * c4 - m[3] * c3, m[13] * s5 - m[14] * s4 + m[15] * s3, -m[9] * s5 + m[10] * s4 - m[11] * s3, -m[4] * c5 + m[6] * c2 - m[7] * c1, m[0] * c5 - m[2] * c2 + m[3] * c1, -m[12] * s5 + m[14] * s2 - m[15] * s1, m[8] * s5 - m[10] * s2 + m[11] * s1, m[4] * c4 - m[5] * c2 + m[7] * c0, -m[0] * c4 + m[1] * c2 - m[3] * c0, m[12] * s4 - m[13] * s2 + m[15] * s0, -m[8] * s4 + m[9] * s2 - m[11] * s0, -m[4] * c3 + m[5] * c1 - m[6] * c0, m[0] * c3 - m[1] * c1 + m[2] * c0, -m[12] * s3 + m[13] * s1 - m[14] * s0, m[8] * s3 - m[9] * s1 + m[10] * s0].map(x => x / k);
  }
  const num = (v, or) => v === undefined ? or : +v;
  // Each of these gives the new numbers and whether they are still flat. `DOMMatrix` has them twice: for a new one, and for itself.
  const WAYS = {
    multiply: (s, o) => { const [b, flat] = given(o); return [times(s.m, b), s.flat && flat]; },
    translate: (s, x, y, z) => { x = num(x, 0); y = num(y, 0); z = num(z, 0); return [times(s.m, moved(x, y, z)), s.flat && z === 0]; },
    scale: (s, x, y, z, a, b, c) => { x = num(x, 1); y = num(y, x); z = num(z, 1); a = num(a, 0); b = num(b, 0); c = num(c, 0); return [times(times(times(s.m, moved(a, b, c)), sized(x, y, z)), moved(-a, -b, -c)), s.flat && z === 1 && c === 0]; },
    scale3d: (s, k, a, b, c) => { k = num(k, 1); return WAYS.scale(s, k, k, k, a, b, c); },
    rotate: (s, x, y, z) => { x = num(x, 0); if (y === undefined && z === undefined) { z = x; x = 0; y = 0; } else { y = num(y, 0); z = num(z, 0); } let m = times(s.m, about(0, 0, 1, z)); if (y) m = times(m, about(0, 1, 0, y)); if (x) m = times(m, about(1, 0, 0, x)); return [m, s.flat && x === 0 && y === 0]; },
    rotateFromVector: (s, x, y) => { x = num(x, 0); y = num(y, 0); return [times(s.m, x || y ? about(0, 0, 1, Math.atan2(y, x) * 180 / Math.PI) : UNIT), s.flat]; },
    rotateAxisAngle: (s, x, y, z, a) => { x = num(x, 0); y = num(y, 0); z = num(z, 0); return [times(s.m, about(x, y, z, num(a, 0))), s.flat && x === 0 && y === 0]; },
    skewX: (s, a) => [times(s.m, spread([1, 0, Math.tan(num(a, 0) * Math.PI / 180), 1, 0, 0])), s.flat],
    skewY: (s, a) => [times(s.m, spread([1, Math.tan(num(a, 0) * Math.PI / 180), 0, 1, 0, 0])), s.flat],
  };
  const lost = () => [Array(16).fill(NaN), false], turned = s => { const m = undone(s.m, s.flat); return m ? [m, s.flat] : lost(); };
  const isMine = x => x?.[OF]?.m ? (x[OF].look?.(), x[OF]) : refuse('this is no matrix');
  class DOMMatrixReadOnly {
    constructor(v) { const [m, flat] = v === undefined ? [[...UNIT], true] : typeof v === 'object' && v !== null && typeof v[Symbol.iterator] === 'function' ? whole(Array.from(v, Number)) : read(String(v)); this[OF] = { m, flat, hear: null }; }
    get is2D() { return isMine(this).flat; }
    get isIdentity() { return isMine(this).m.every((v, i) => v === UNIT[i]); }
    scaleNonUniform(x, y) { return this.scale(num(x, 1), num(y, 1), 1, 0, 0, 0); }
    flipX() { return fresh(times(isMine(this).m, sized(-1, 1, 1)), this[OF].flat); }
    flipY() { return fresh(times(isMine(this).m, sized(1, -1, 1)), this[OF].flat); }
    inverse() { return fresh(...turned(isMine(this))); }
    transformPoint() { const { x = 0, y = 0, z = 0, w = 1 } = named(arguments[0]); return through(isMine(this).m, [+x, +y, +z, +w]); }
    toFloat32Array() { return new Float32Array(isMine(this).m); }
    toFloat64Array() { return new Float64Array(isMine(this).m); }
    toString() { const { m, flat } = isMine(this); if (!m.every(isFinite)) bad('there is a number in this matrix that cannot be written', 'InvalidStateError'); return flat ? `matrix(${Object.values(FLAT).map(i => m[i]).join(', ')})` : `matrix3d(${m.join(', ')})`; }
    toJSON() { const o = {}; for (const k of Object.keys(FLAT)) o[k] = this[k]; for (const k of NAMES) o[k] = this[k]; o.is2D = this.is2D; o.isIdentity = this.isIdentity; return o; }
    static fromMatrix(o) { const [m, flat] = given(o); return fresh([...m], flat, DOMMatrixReadOnly); }
    static fromFloat32Array(l) { return fresh(...listOf(l, Float32Array), DOMMatrixReadOnly); }
    static fromFloat64Array(l) { return fresh(...listOf(l, Float64Array), DOMMatrixReadOnly); }
  }
  const listOf = (l, C) => l instanceof C ? whole([...l]) : refuse(`this takes a \`${C.name}\``);
  const through = (m, [x, y, z, w]) => new DOMPoint(m[0] * x + m[4] * y + m[8] * z + m[12] * w, m[1] * x + m[5] * y + m[9] * z + m[13] * w, m[2] * x + m[6] * y + m[10] * z + m[14] * w, m[3] * x + m[7] * y + m[11] * z + m[15] * w);
  const put = (x, [m, flat]) => { const s = isMine(x); if (s.fixed) bad('this can only be read', 'NoModificationAllowedError'); s.m = m; s.flat = flat; s.hear?.(); return x; };
  class DOMMatrix extends DOMMatrixReadOnly {
    constructor(v) { super(v); }
    preMultiplySelf() { const [b, flat] = given(arguments[0]), s = isMine(this); return put(this, [times(b, s.m), s.flat && flat]); }
    invertSelf() { return put(this, turned(isMine(this))); }
    setMatrixValue(s) { return put(this, read(String(s))); }
    static fromMatrix(o) { const [m, flat] = given(o); return fresh([...m], flat); }
    static fromFloat32Array(l) { return fresh(...listOf(l, Float32Array)); }
    static fromFloat64Array(l) { return fresh(...listOf(l, Float64Array)); }
  }
  for (const [k, f] of Object.entries(WAYS)) {
    DOMMatrixReadOnly.prototype[k] = { [k](...l) { return fresh(...f(isMine(this), ...l)); } }[k]; define(DOMMatrixReadOnly.prototype[k], 'length', { value: 0, configurable: true });
    const self = k + 'Self'; DOMMatrix.prototype[self] = { [self](...l) { return put(this, f(isMine(this), ...l)); } }[self]; define(DOMMatrix.prototype[self], 'length', { value: 0, configurable: true });
  }
  const get = i => function () { return isMine(this).m[i]; }, set = i => function (v) { v = +v; const s = isMine(this), m = [...s.m]; m[i] = v; put(this, [m, s.flat && (!DEEP.includes(i) || v === UNIT[i])]); };
  for (const [k, i] of [...Object.entries(FLAT), ...NAMES.map((k, i) => [k, i])]) { n.pair(DOMMatrixReadOnly.prototype, k, get(i)); n.pair(DOMMatrix.prototype, k, get(i), set(i)); }
  tagged(listed(DOMMatrixReadOnly)); tagged(listed(DOMMatrix));
  class DOMQuad {
    constructor(...l) { this[OF] = [0, 1, 2, 3].map(i => DOMPoint.fromPoint(l[i])); }
    getBounds() { const l = this[OF], x = l.map(p => p.x), y = l.map(p => p.y), a = Math.min(...x), b = Math.min(...y); return new DOMRect(a, b, Math.max(...x) - a, Math.max(...y) - b); }
    toJSON() { const [p1, p2, p3, p4] = this[OF]; return { p1, p2, p3, p4 }; }
    static fromRect(o) { const { x = 0, y = 0, width = 0, height = 0 } = named(o), l = +x, t = +y, r = l + +width, b = t + +height; return new DOMQuad({ x: l, y: t }, { x: r, y: t }, { x: r, y: b }, { x: l, y: b }); }
    static fromQuad(o) { o = named(o); return new DOMQuad(o.p1, o.p2, o.p3, o.p4); }
  }
  counted(DOMQuad, ['p1', 'p2', 'p3', 'p4']); tagged(listed(DOMQuad));
  return { DOMMatrix, DOMMatrixReadOnly, WebKitCSSMatrix: DOMMatrix, SVGMatrix: DOMMatrix, DOMQuad, pointThrough: (m, p) => through(given(m)[0], p) };
}
