// ── kinds of elements ──

// What an element of the page's own is made by, by its tag, and the same by the class.
const customs = new Map(), madeBy = new Map();
// The same for an element, which can be one that is there already with something of its own (`is`). `S.others`: whether there are any of those.
const kindAmong = (all, x) => { const d = all.get(x.localName); if (d && !d.tag) return d; if (!S.others) return undefined; const as = n.madeFor(x), o = as === null ? undefined : all.get(as); return o && o.tag === x.localName ? o : undefined; };
const ownKind = x => { if (!S.scoped) return kindAmong(customs, x); const r = regOf(x); return r ? kindAmong(r[REC].kinds, x) : undefined; };
// Whether a class stands on the one of its element, and not on another.
function standsOn(C, d) {
  if (d.stands === C) return true;
  const own = d.tag ? Object.getPrototypeOf(n.element(d.tag, 0)) : HTMLElement.prototype;
  for (let c = C; typeof c === 'function'; c = Object.getPrototypeOf(c)) { const p = c === HTMLElement ? HTMLElement.prototype : nativeClasses.get(c); if (p) { if (p === own) d.stands = C; return p === own; } }
  return true;
}
const TAKEN = {};

const clicking = new Set();
// Text with a `<br>` for every new line.
function brokenText(s) { const p = n.piece(); (s === null ? '' : String(s)).split(/\r\n?|\n/).forEach((t, i) => { if (i) p.appendChild(n.element('br', 0)); if (t) p.appendChild(n.text(t)); }); return p; }
class HTMLElement extends Element {
  constructor() {
    const d = new.target === HTMLElement ? null : S.building?.get(new.target) ?? madeBy.get(new.target);
    if (!d || !standsOn(new.target, d)) refuse('Illegal constructor');
    let el = d.stack.at(-1);
    if (el === TAKEN) refuse('this element was made already');
    if (el) d.stack[d.stack.length - 1] = TAKEN;
    else { el = n.element(d.tag || d.name, 0); if (d.tag) n.makeFor(el, d.name); n.setBit(el, 256, true); el[MAKES] = d; if (d.reg) setReg(el, d.reg, document); if (d.on.adoptedCallback) S.adopts = true, homes.set(el, document); if (d.own) { Object.setPrototypeOf(el, new.target.prototype); joinForms(el); } }
    Object.setPrototypeOf(el, new.target.prototype);
    return el;
  }
  get style() { return styleOf(this); }
  set style(v) { this.setAttribute('style', v); }
  get dataset() { const all = this[LISTS] || (this[LISTS] = make(null)); return all.dataset || (all.dataset = new Proxy(new DOMStringMap(), dataOf(this))); }
  get innerText() { return n.shownText(this); }
  set innerText(s) { n.fill(this, brokenText(s)); }
  get outerText() { return this.innerText; }
  set outerText(s) {
    const up = this.parentNode, prev = this.previousSibling, next = this.nextSibling;
    if (!up) bad('it stands in nothing', 'NoModificationAllowedError');
    const p = brokenText(s); if (!p.firstChild) p.appendChild(n.text(''));
    up.replaceChild(p, this);
    joinTexts(prev, next);
  }
  get offsetWidth() { return n.measure(this, 8); }
  get offsetHeight() { return n.measure(this, 9); }
  get offsetLeft() { return n.measure(this, 10); }
  get offsetTop() { return n.measure(this, 11); }
  get offsetParent() { return n.offsetParent(this); }
  get tabIndex() { const v = wholeIn(this.getAttribute('tabindex')); return Number.isNaN(v) ? (TABBED[this.localName] || isSummary(this) ? 0 : -1) : v; }
  set tabIndex(v) { this.setAttribute('tabindex', toInt(v, 32)); }
  get nonce() { return this[LISTS]?.nonce ?? this.getAttribute('nonce') ?? ''; }
  set nonce(v) { (this[LISTS] || (this[LISTS] = make(null))).nonce = String(v); }
  get hidden() { return isUntilFound(this.getAttribute('hidden')) ? 'until-found' : this.hasAttribute('hidden'); }
  // What has the focus loses it at once.
  set hidden(v) { if (v) { this.setAttribute('hidden', isUntilFound(v) ? 'until-found' : ''); if (focused === this) focusOn(null, false); } else this.removeAttribute('hidden'); }
  get draggable() { const v = lowered(this.getAttribute('draggable') ?? ''); return v === 'true' || (v !== 'false' && (this.localName === 'img' || (this.localName === 'a' && this.hasAttribute('href')))); }
  set draggable(v) { this.setAttribute('draggable', String(!!v)); }
  get spellcheck() { return this.getAttribute('spellcheck') !== 'false'; }
  set spellcheck(v) { this.setAttribute('spellcheck', String(!!v)); }
  get contentEditable() { const s = this.getAttribute('contenteditable'), v = s === null ? null : lowered(s); return v === '' || v === 'true' ? 'true' : v === 'false' || v === 'plaintext-only' ? v : 'inherit'; }
  set contentEditable(v) { const w = lowered(String(v)); if (w === 'inherit') this.removeAttribute('contenteditable'); else if (w === 'true' || w === 'false' || w === 'plaintext-only') this.setAttribute('contenteditable', w); else bad(`\`${v}\` is no way to edit`, 'SyntaxError'); }
  get isContentEditable() { return n.edited(this); }
  get popover() { let v = this.getAttribute('popover'); return v === null ? null : (v = lowered(v)) === '' ? 'auto' : v === 'auto' || v === 'hint' ? v : 'manual'; }
  set popover(v) { if (v === null || v === undefined) this.removeAttribute('popover'); else this.setAttribute('popover', v); }
  // One that is clicked while it hears of a click is not clicked again.
  click() { if ((n.off(this) && this.localName !== 'fieldset') || clicking.has(this)) return; clicking.add(this); try { send(this, new PointerEvent('click', { bubbles: true, cancelable: true, composed: true, view: G, detail: 0, pointerId: -1 })); } finally { clicking.delete(this); } }
  focus(o) { opts(o); if (this.localName === 'label' && (Number.isNaN(wholeIn(this.getAttribute('tabindex'))) || !n.measure(this, 6))) { const to = this.control; if (to) focusSeen(to, o); return; } focusSeen(this, o); }
  blur() { if (focused === this) focusOn(null, false); }
  attachInternals() { const d = this[MAKES]; if (!d || d.tag) bad('only elements of a page\'s own have internals', 'NotSupportedError'); if (d.noInternals) bad('the class of this element wants no internals', 'NotSupportedError'); if (this[FACE]) bad('the internals were given out already', 'NotSupportedError'); return new ElementInternals(WAIT, this); }
  showPopover(o) { opts(o); showPopover(this, true, openerIn(o)); }
  hidePopover() { hidePopover(this, true, true, true); }
  togglePopover(o) { const on = n.bit(this, 128), source = openerIn(o), want = o !== null && typeof o === 'object' ? o.force : o; if (on && !want) hidePopover(this, true, true, true); else if (!on && want !== false) showPopover(this, true, source); else mayToggle(this, on, true); return n.bit(this, 128); }
}
listed(HTMLElement);
function openerIn(o) { const x = o !== null && typeof o === 'object' ? o.source : undefined; if (x !== undefined && !(x instanceof HTMLElement)) refuse('`source` takes an element'); return x ?? null; }

const kebab = k => k.replace(/[A-Z]/g, c => '-' + c.toLowerCase()), camel = k => k.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
class DOMStringMap {}
const isBent = k => /-[a-z]/.test(k);
const dataOf = el => ({
  // `data--foo` is `Foo`, and nothing is `-foo`.
  get: (t, k) => typeof k === 'string' && !isBent(k) ? el.getAttribute('data-' + kebab(k)) ?? t[k] : t[k],
  set(t, k, v) { if (isBent(k)) bad(`\`${k}\` cannot be a name in a dataset`, 'SyntaxError'); el.setAttribute('data-' + kebab(k), v); return true; },
  has: (t, k) => (typeof k === 'string' && !isBent(k) && el.hasAttribute('data-' + kebab(k))) || k in t,
  deleteProperty(t, k) { if (typeof k === 'string' && !isBent(k)) el.removeAttribute('data-' + kebab(k)); return true; },
  ownKeys: () => el.getAttributeNames().filter(k => k.startsWith('data-')).map(k => camel(k.slice(5))),
  getOwnPropertyDescriptor(t, k) { const v = typeof k === 'string' && !isBent(k) ? el.getAttribute('data-' + kebab(k)) : null; return v === null ? undefined : { value: v, writable: true, enumerable: true, configurable: true }; },
  defineProperty(t, k, d) { el.setAttribute('data-' + kebab(k), d.value); return true; },
});

// Properties that are an attribute by another name. After the name: `?` it is there or not, `@` an address, `=` one of some words, of
// which the first counts when it is none of them, and `#` a whole number: with what it is when it is not there, after `+` for one that is
// never below 0, `>` never 0 either, `~` the same but a wrong one is the usual one, `!` for a limit, which is -1 without one, and
// `1..1000` for one that is kept between these.
const ATTRS = { className: 'class', htmlFor: 'for', httpEquiv: 'http-equiv', ch: 'char', chOff: 'charoff', acceptCharset: 'accept-charset', defaultValue: 'value', defaultChecked: 'checked', defaultSelected: 'selected', defaultMuted: 'muted', noModule: 'nomodule', encoding: 'enctype' };
// What is one of some words under this name: what it is when it is not there, what it is when it is none of them, and the words.
const FORM_KINDS = ['application/x-www-form-urlencoded', 'multipart/form-data', 'text/plain'];
const WORDS = {
  crossOrigin: [null, 'anonymous', ['anonymous', 'use-credentials']], preload: ['auto', 'auto', ['none', 'metadata', 'auto']], scope: ['', '', ['row', 'col', 'rowgroup', 'colgroup']], kind: ['subtitles', 'metadata', ['subtitles', 'captions', 'descriptions', 'chapters', 'metadata']],
  referrerPolicy: ['', '', ['no-referrer', 'no-referrer-when-downgrade', 'same-origin', 'origin', 'strict-origin', 'origin-when-cross-origin', 'strict-origin-when-cross-origin', 'unsafe-url']],
  as: ['', '', 'fetch audio document embed font image json manifest object report script sharedworker style track video worker xslt'.split(' ')], enctype: [FORM_KINDS[0], FORM_KINDS[0], FORM_KINDS], encoding: [FORM_KINDS[0], FORM_KINDS[0], FORM_KINDS],
  formEnctype: ['', FORM_KINDS[0], FORM_KINDS], formMethod: ['', 'get', ['get', 'post', 'dialog']], inputMode: ['', '', ['none', 'text', 'tel', 'url', 'email', 'numeric', 'decimal', 'search']], enterKeyHint: ['', '', ['enter', 'done', 'go', 'next', 'previous', 'search', 'send']],
  popoverTargetAction: ['toggle', 'toggle', ['toggle', 'show', 'hide']],
};
const lowered = s => s.replace(/[A-Z]/g, c => c.toLowerCase());
const wholeIn = s => { const m = s === null ? null : /^[ \t\n\f\r]*([-+]?\d+)/.exec(s), v = m ? +m[1] + 0 : NaN; return Math.abs(v) > 2147483648 || v === 2147483648 ? NaN : v; };
function numbered(attr, rest) {
  const kind = rest[0], span = /^(\d+)\.\.(\d+)$/.exec(rest);
  if (span) { const lo = +span[1], hi = +span[2]; return [function () { const m = /^[ \t\n\f\r]*\+?(\d+)/.exec(this.getAttribute(attr) ?? ''); return m ? Math.min(hi, Math.max(lo, +m[1])) : 1; }, function (v) { v = toInt(v, 32) >>> 0; this.setAttribute(attr, v > 2147483647 ? 1 : v); }]; }
  if (kind === '!') return [function () { const v = wholeIn(this.getAttribute(attr)); return v >= 0 ? v : -1; }, function (v) { v = toInt(v, 32); if (v < 0) bad('a limit cannot be below 0', 'IndexSizeError'); this.setAttribute(attr, v); }];
  const usual = parseInt(rest.replace(/^[+>~]/, ''), 10) || 0;
  if (kind === '+' || kind === '>' || kind === '~') { const least = kind === '+' ? 0 : 1; return [function () { const v = wholeIn(this.getAttribute(attr)); return v >= least ? v : usual; }, function (v) { v = toInt(v, 32) >>> 0; if (v === 0 && kind === '>') bad('this cannot be 0', 'IndexSizeError'); this.setAttribute(attr, v < least || v > 2147483647 ? usual : v); }]; }
  return [function () { const v = wholeIn(this.getAttribute(attr)); return Number.isNaN(v) ? usual : v; }, function (v) { this.setAttribute(attr, toInt(v, 32)); }];
}
const SIGNS = /[?#@=^]/;
function reflect(C, text) {
  for (const word of text.split(' ')) {
    const at = word.search(SIGNS), prop = at < 0 ? word : word.slice(0, at), how = at < 0 ? '' : word[at], rest = at < 0 ? '' : word.slice(at + 1), attr = ATTRS[prop] || prop.toLowerCase();
    let get, set;
    if (how === '?') { get = function () { return this.hasAttribute(attr); }; set = function (v) { if (v) this.setAttribute(attr, ''); else this.removeAttribute(attr); }; }
    else if (how === '#') [get, set] = numbered(attr, rest);
    else if (how === '@') { get = function () { const v = this.getAttribute(attr); return v === null ? '' : (S.stray ? URL.parse(v, this.baseURI)?.href : address(v)) ?? v; }; }
    else if (how === '^') { get = function () { return this.getAttribute(attr) ?? ''; }; set = function (v) { this.setAttribute(attr, v === null ? '' : String(v)); }; }
    else if (how === '=' || WORDS[prop]) {
      const all = rest.split(','), [none, wrong, words] = how === '=' ? [all[0], all[0], all] : WORDS[prop];
      get = function () { const s = this.getAttribute(attr); if (s === null) return none; const v = lowered(s); return words.includes(v) ? v : wrong; };
      if (none === null) set = function (v) { if (v === null || v === undefined) this.removeAttribute(attr); else this.setAttribute(attr, String(v)); };
    } else get = function () { return this.getAttribute(attr) ?? ''; };
    n.pair(C.prototype, prop, get, set || function (v) { this.setAttribute(attr, String(v)); });
  }
}
reflect(HTMLElement, 'title lang dir=,ltr,rtl,auto accessKey enterKeyHint inputMode inert? autofocus? virtualKeyboardPolicy=,auto,manual');
define(HTMLElement.prototype, 'writingSuggestions', { get() { for (let x = this; x; x = x.parentElement) { const v = x.getAttribute('writingsuggestions'); if (v !== null) return lowered(v) === 'false' ? 'false' : 'true'; } return 'true'; }, set(v) { this.setAttribute('writingsuggestions', v); }, enumerable: true, configurable: true });
n.pair(Element.prototype, 'elementTiming', function () { return this.getAttribute('elementtiming') ?? ''; }, function (v) { this.setAttribute('elementtiming', v); });
const CAPITALS = { '': '', off: 'none', none: 'none', on: 'sentences', sentences: 'sentences', words: 'words', characters: 'characters' };
define(HTMLElement.prototype, 'autocapitalize', { get() { const v = this.getAttribute('autocapitalize'); return v === null ? '' : CAPITALS[lowered(v)] ?? 'sentences'; }, set(v) { this.setAttribute('autocapitalize', v); }, enumerable: true, configurable: true });
define(HTMLElement.prototype, 'autocorrect', { get() { return lowered(this.getAttribute('autocorrect') ?? 'on') !== 'off'; }, set(v) { this.setAttribute('autocorrect', v ? 'on' : 'off'); }, enumerable: true, configurable: true });
define(HTMLElement.prototype, 'translate', {
  get() { for (let x = this; x; x = x.parentElement) { const v = x.namespaceURI === SPACES[0] ? x.getAttribute('translate') : null, w = v === null ? '' : lowered(v); if (w === 'no') return false; if (w === 'yes' || v === '') return true; } return true; },
  set(v) { this.setAttribute('translate', v ? 'yes' : 'no'); }, enumerable: true, configurable: true,
});
for (const k of 'Atomic AutoComplete BrailleLabel BrailleRoleDescription Busy Checked ColCount ColIndex ColIndexText ColSpan Current Description Disabled Expanded HasPopup Hidden Invalid KeyShortcuts Label Level Live Modal MultiLine MultiSelectable Orientation Placeholder PosInSet Pressed ReadOnly Relevant Required RoleDescription RowCount RowIndex RowIndexText RowSpan Selected SetSize Sort ValueMax ValueMin ValueNow ValueText'.split(' ')) {
  const attr = 'aria-' + k.toLowerCase();
  n.pair(Element.prototype, 'aria' + k, function () { return this.getAttribute(attr); }, function (v) { if (v === null || v === undefined) this.removeAttribute(attr); else this.setAttribute(attr, v); });
}
define(Element.prototype, 'role', { get() { return this.getAttribute('role'); }, set(v) { if (v === null || v === undefined) this.removeAttribute('role'); else this.setAttribute('role', v); }, enumerable: true, configurable: true });
// Those that say it with elements: by their `id`, or by a script, as long as they are in a tree this one can see.
for (const [k, many] of [['ActiveDescendant', 0], ['Controls', 1], ['DescribedBy', 1], ['Details', 1], ['ErrorMessage', 1], ['FlowTo', 1], ['LabelledBy', 1], ['Owns', 1]]) {
  const attr = 'aria-' + k.toLowerCase(), prop = 'aria' + k + (many ? 'Elements' : 'Element');
  const seenFrom = (at, x) => { for (let r = n.root(at, false); ; r = n.root(r.host, false)) { if (n.root(x, false) === r) return true; if (!n.isShadow(r)) return false; } };
  define(Element.prototype, prop, {
    get() { const set = this[LISTS]?.[prop]; if (set && this.getAttribute(attr) === '') { const l = set.filter(x => seenFrom(this, x)); return many ? Object.freeze(l) : l[0] ?? null; } const v = this.getAttribute(attr); if (v === null) return null; const r = n.root(this, false), l = v.split(/[ \t\n\f\r]+/).filter(Boolean).map(id => r.getElementById ? r.getElementById(id) : r.id === id ? r : idIn(r, id)).filter(Boolean); return many ? Object.freeze(l) : l[0] ?? null; },
    set(v) { const all = this[LISTS] || (this[LISTS] = make(null)); if (v === null || v === undefined) { all[prop] = undefined; this.removeAttribute(attr); return; } if (many && typeof v !== 'object') refuse(`\`${prop}\` takes a list of elements`); const l = many ? [...v] : [v]; for (const x of l) if (!(x instanceof Element)) refuse(`\`${prop}\` takes elements`); this.setAttribute(attr, ''); all[prop] = l; },
    enumerable: true, configurable: true,
  });
}
n.lend(HEARING, HTMLElement.prototype);
also([Element, Document, DocumentFragment], bare(Parents));
also([Element, Document], bare(Finders));
also([Element, CharacterData, DocumentType], bare(Siblings));

// The classes of HTML: name, tags, and what they reflect.
const classes = { CDATASection, ProcessingInstruction, XPathResult, XPathExpression, XPathEvaluator, EventTarget, Node, CharacterData, Text, Comment, DocumentType, DocumentFragment, ShadowRoot, Document, Element, HTMLElement, NodeList, HTMLCollection, HTMLOptionsCollection, HTMLFormControlsCollection, RadioNodeList, NamedNodeMap, Attr, DOMTokenList, DOMStringMap };
const nativeClasses = new Map();
function element(name, tags, text, C) {
  const full = 'HTML' + name + 'Element';
  C = C || { [full]: class extends HTMLElement {} }[full];
  define(C, 'name', { value: full, configurable: true });
  if (text) reflect(C, text);
  classes[full] = C; nativeClasses.set(C, C.prototype);
  for (const t of tags.split(' ')) if (t) n.proto(t, C.prototype);
  return C;
}
for (const row of `Html html version
Head head
Title title
Base base target
Meta meta name httpEquiv content media scheme
Body body text^ link^ vLink^ aLink^ bgColor^ background
Heading h1 h2 h3 h4 h5 h6 align
Paragraph p align
HR hr align color noShade? size width
Pre pre width#0
Quote blockquote q cite@
OList ol reversed? start#1 type compact?
UList ul compact? type
Menu menu compact?
Directory dir compact?
LI li value# type
DList dl compact?
Div div align
Span span
BR br clear
Font font color^ face size
Frame frame name src@ scrolling frameBorder longDesc@ noResize? marginHeight^ marginWidth^
FrameSet frameset cols rows
Marquee marquee behavior bgColor direction height width hspace#+0 vspace#+0 trueSpeed?
Time time dateTime
Data data value
Mod ins del cite@ dateTime
Picture picture
Source source src@ type srcset sizes media width#+0 height#+0
Track track kind src@ srclang label default?
Map map name
Table table align border frame rules summary width bgColor^ cellPadding^ cellSpacing^
TableCaption caption align
TableCol col colgroup span#1..1000 align ch chOff vAlign width
TableSection thead tbody tfoot align ch chOff vAlign
TableRow tr align ch chOff vAlign bgColor^
TableCell td th colSpan#1..1000 rowSpan#0..65534 headers scope abbr align axis height width ch chOff noWrap? vAlign bgColor^
Param param name value type valueType
Unknown`.split('\n')) {
  const words = row.split(' '), tags = [], rest = [];
  for (const w of words.slice(1)) (/^(html|head|title|base|meta|body|h[1-6r]|p|pre|blockquote|q|ol|ul|li|dl|div|span|br|time|data|ins|del|picture|source|track|map|table|caption|col|colgroup|thead|tbody|tfoot|tr|td|th|param|menu|dir|font|frame|frameset|marquee)$/.test(w) && !rest.length ? tags : rest).push(w);
  element(words[0], tags.join(' '), rest.join(' '));
}
n.proto('', classes.HTMLUnknownElement.prototype);
n.proto('-', HTMLElement.prototype);
for (const t of 'abbr address article aside b bdi bdo cite code dd dfn dt em figcaption figure footer header hgroup i kbd main mark nav noscript rp rt ruby s samp search section small strong sub summary sup u var wbr center nobr tt big strike acronym basefont noframes noembed plaintext rb rtc'.split(' ')) n.proto(t, HTMLElement.prototype);

// The text straight in an element, without that of the elements in it.
const ownText = x => { let t = ''; for (let y = x.firstChild; y; y = y.nextSibling) if (y.nodeType === 3 || y.nodeType === 4) t += y.data; return t; };
define(classes.HTMLTitleElement.prototype, 'text', { get() { return ownText(this); }, set(v) { this.textContent = String(v); }, enumerable: true, configurable: true });
define(classes.HTMLBaseElement.prototype, 'href', { get() { const v = this.getAttribute('href'); return v === null ? document.baseURI : URL.parse(v, n.near())?.href ?? v; }, set(v) { this.setAttribute('href', v); }, enumerable: true, configurable: true });
define(classes.HTMLTimeElement.prototype, 'dateTime', { get() { return this.getAttribute('datetime') ?? ''; }, set(v) { this.setAttribute('datetime', v); }, enumerable: true, configurable: true });

// The parts of an address, on what has an `href`.
const isUntilFound = v => typeof v === 'string' && v.toLowerCase() === 'until-found';
const PARTS = ['protocol', 'username', 'password', 'host', 'hostname', 'port', 'pathname', 'search', 'hash'];
function links(C) {
  define(C.prototype, 'origin', { get() { const u = URL.parse(this.href); return u ? u.origin : ''; }, enumerable: true, configurable: true });
  for (const k of PARTS) define(C.prototype, k, { get() { const u = URL.parse(this.href); return u ? u[k] : k === 'protocol' ? ':' : ''; }, set(v) { const u = URL.parse(this.href); if (u) { u[k] = v; this.href = u.href; } }, enumerable: true, configurable: true });
  // Also when a page has put something else in the place of `href`.
  const { get } = Object.getOwnPropertyDescriptor(C.prototype, 'href');
  C.prototype.toString = function toString() { if (!(this instanceof C)) refuse('Illegal invocation'); return get.call(this); };
}
links(element('Anchor', 'a', 'href@ target download ping rel hreflang type referrerPolicy name coords charset rev shape', class extends HTMLElement { get text() { return this.textContent; } set text(v) { this.textContent = String(v); } get relList() { return wordsOf(this, 'rel'); } set relList(v) { this.relList.value = v; } }));
links(element('Area', 'area', 'href@ target download ping rel alt coords shape referrerPolicy noHref?', class extends HTMLElement { get relList() { return wordsOf(this, 'rel'); } set relList(v) { this.relList.value = v; } }));

const natural = (at, k) => { const s = n.pictureSize(at); return s ? s[k] : 0; };
// Hears when a picture can be drawn. One that is to show another file before that has not kept its word.
const decoding = new WeakMap();
const fileNow = x => [x.getAttribute('src'), x.getAttribute('srcset'), x.currentSrc].join(' ');
function decoded(x) {
  const was = fileNow(x);
  return new Promise((ok, no) => queueMicrotask(() => {
    const end = good => { const l = decoding.get(x); l?.delete(look); x.removeEventListener('load', yes); x.removeEventListener('error', not); good ? ok() : no(new DOMException('the picture cannot be read', 'EncodingError')); };
    const yes = () => end(fileNow(x) === was), not = () => end(false), look = () => { if (fileNow(x) !== was) end(false); };
    if (fileNow(x) !== was || x[WAIT] === 'error' || !x.currentSrc) return end(false);
    if (x[WAIT] === 'load') return end(true);
    if (!decoding.has(x)) decoding.set(x, new Set());
    decoding.get(x).add(look); x.addEventListener('load', yes); x.addEventListener('error', not);
  }));
}
const sizeSaid = (at, k) => { const v = wholeIn(at.getAttribute(k)); return v >= 0 ? v : 0; };
const sizeSet = (at, k, v) => { v = toInt(v, 32) >>> 0; at.setAttribute(k, v > 2147483647 ? 0 : v); };
element('Image', 'img', 'alt src@ srcset sizes crossOrigin useMap isMap? referrerPolicy decoding=auto,sync,async loading=auto,eager,lazy fetchPriority=auto,high,low name lowsrc@ align hspace#+0 vspace#+0 longDesc@ border^', class extends HTMLElement {
  get width() { return n.here(this) && n.measure(this, 14) ? n.measure(this, 14) - 1 : sizeSaid(this, 'width') || natural(this, 0); }
  set width(v) { sizeSet(this, 'width', v); }
  get height() { return n.here(this) && n.measure(this, 14) ? n.measure(this, 15) - 1 : sizeSaid(this, 'height') || natural(this, 1); }
  set height(v) { sizeSet(this, 'height', v); }
  get x() { return n.measure(this, 12); }
  get y() { return n.measure(this, 13); }
  get naturalWidth() { return Math.floor(Math.fround(natural(this, 0))); }
  get naturalHeight() { return Math.floor(Math.fround(natural(this, 1))); }
  // Without a choice it is `src`. (A look at the choice brings the page up to the tree.)
  get currentSrc() { if (n.here(this) && this.loading === 'lazy' && !this.complete && !this.naturalWidth) return ''; if (!this.hasAttribute('srcset') && this.parentNode?.localName !== 'picture') { const v = this.getAttribute('src'); return v === null ? '' : address(v) ?? v; } const u = n.fileName(this); return u && (address(u) ?? u); }
  get complete() { return !this.getAttribute('src') && !this.getAttribute('srcset') || !!this[WAIT] || n.hasPicture(this); }
  decode() { return decoded(this); }
});
element('Script', 'script', 'src@ type noModule? defer? crossOrigin integrity referrerPolicy fetchPriority=auto,high,low charset event htmlFor', class extends HTMLElement {
  get text() { return ownText(this); }
  set text(v) { this.textContent = String(v); }
  // One that a script made is so until it is told otherwise.
  get async() { return this.hasAttribute('async') || (this[IN] ?? n.line(this) === 0); }
  set async(v) { this[IN] = false; this.toggleAttribute('async', !!v); }
  static supports(t) { return t === 'classic' || t === 'module' || t === 'importmap'; }
});
// For a script that gives neither of these nothing is written.
{ const p = classes.HTMLScriptElement.prototype, d = Object.getOwnPropertyDescriptor(p, 'referrerPolicy'); define(p, 'referrerPolicy', { ...d, set(v) { if (v === null || v === undefined) this.removeAttribute('referrerpolicy'); else d.set.call(this, v); } }); }
element('Link', 'link', 'href@ rel media type as crossOrigin integrity hreflang referrerPolicy fetchPriority=auto,high,low imageSrcset imageSizes disabled? charset rev target', class extends HTMLElement { get relList() { return wordsOf(this, 'rel'); } set relList(v) { this.relList.value = v; } get sizes() { return wordsOf(this, 'sizes'); } set sizes(v) { this.sizes.value = v; } get sheet() { return (this[WAIT] === 'load' || this[WAIT] === 'error') && n.here(this) && !this.hasAttribute('disabled') && /(^|\s)stylesheet(\s|$)/i.test(this.getAttribute('rel')) ? sheetOf(this) : null; } });
element('Style', 'style', 'media type', class extends HTMLElement { get sheet() { return n.root(this, true).nodeType === 9 && isSheet(this) ? sheetOf(this) : null; } get disabled() { return !!this[OF]?.disabled; } set disabled(v) { if (this.sheet) this.sheet.disabled = v; } });
element('Template', 'template', 'shadowRootMode=,open,closed shadowRootDelegatesFocus? shadowRootClonable? shadowRootSerializable? shadowRootCustomElementRegistry shadowRootSlotAssignment=named,manual');
element('Slot', 'slot', 'name', class extends HTMLElement {
  assignedNodes(o) { return o && o.flatten ? (n.isShadow(n.root(this, false)) ? slottedDeep(this) : []) : slotted(this); }
  assignedElements(o) { return this.assignedNodes(o).filter(x => x.nodeType === 1); }
  assign(...list) { for (const x of list) if (!isNode(x) || (x.nodeType !== 1 && x.nodeType !== 3)) refuse('`assign` takes elements and texts'); const now = [...new Set(list)]; for (const x of this[OF] ?? []) if (!now.includes(x)) { n.putIn(x, null); x[SLOT] = undefined; } const left = new Set(); for (const x of now) { if (x[SLOT] && x[SLOT] !== this) { left.add(n.root(x[SLOT], false)); x[SLOT][OF] = x[SLOT][OF].filter(y => y !== x); } x[SLOT] = this; n.putIn(x, this); } this[OF] = now; for (const r of left.add(n.root(this, false))) if (n.isShadow(r)) lookAtSlots(r); }
});
element('Details', 'details', 'name', class extends HTMLElement { get open() { return this.hasAttribute('open'); } set open(v) { if (v) this.setAttribute('open', ''); else this.removeAttribute('open'); } });
element('Dialog', 'dialog', 'open?', class extends HTMLElement {
  get returnValue() { return this[OF] ?? ''; }
  set returnValue(v) { this[OF] = String(v); }
  show() { openDialog(this, false); }
  showModal() { openDialog(this, true); }
  close(v) { closeDialog(this, v); }
  requestClose(v) { askToClose(this, v); }
  get closedBy() { return closedBy(this); }
  set closedBy(v) { this.setAttribute('closedby', v); }
});
element('IFrame', 'iframe', 'src@ srcdoc name allow allowFullscreen? allowPaymentRequest? credentialless? csp referrerPolicy loading=auto,eager,lazy width height align scrolling frameBorder longDesc@ marginHeight^ marginWidth^', class extends HTMLElement { get sandbox() { return wordsOf(this, 'sandbox'); } set sandbox(v) { this.sandbox.value = v; } get contentWindow() { return windowOf(n.frameOf(this)); } get contentDocument() { const w = n.frameOf(this); return w >= 0 && n.isNear(w) ? n.frameDocument(w) : null; } getSVGDocument() { return null; } });
element('Object', 'object', 'data@ type name useMap width height align archive code declare? hspace#+0 standby vspace#+0 codeBase@ codeType border^', class extends HTMLElement { get contentDocument() { return null; } get contentWindow() { return null; } get form() { return n.form(this); } getSVGDocument() { return null; } });
element('Embed', 'embed', 'src@ type width height name align', class extends HTMLElement { getSVGDocument() { return null; } });
// Films are loaded as far as their size and length, and those in H.264 are played without their sound. What a page does with a film is in `makeFilms`, which is read once there is one.
class HTMLMediaElement extends HTMLElement {
  get paused() { return this[OF]?.paused ?? true; } get ended() { const f = this[OF]; return !!f?.ready && !f.on && !this.loop && f.start >= f.lasts; } get duration() { return this[OF]?.lasts ?? NaN; } get readyState() { return this[OF]?.ready ?? 0; } get networkState() { return this[OF]?.net ?? 0; } get error() { return this[OF]?.error ?? null; }
  get currentTime() { const f = this[OF]; return f?.on ? inFilms().timeOf(this) : f?.start ?? 0; } set currentTime(v) { v = finite(v); const f = this[OF] ||= {}; if (this.readyState) inFilms().seek(this, v); else f.start = v; }
  get muted() { return this[OF]?.muted ?? this.hasAttribute('muted'); } set muted(v) { if (this.muted === !!v) return; (this[OF] ||= {}).muted = !!v; later(() => fire(this, 'volumechange')); }
  get volume() { return this[OF]?.volume ?? 1; } set volume(v) { v = finite(v); if (v < 0 || v > 1) bad('that is no volume', 'IndexSizeError'); if (v === this.volume) return; (this[OF] ||= {}).volume = v; later(() => fire(this, 'volumechange')); }
  get playbackRate() { return this[OF]?.rate ?? 1; } set playbackRate(v) { v = finite(v); if (v !== 0 && (v < .0625 || v > 16)) bad('that is too fast or too slow', 'NotSupportedError'); if (v === this.playbackRate) return; if (this[OF]?.on) inFilms().paced(this, v); (this[OF] ||= {}).rate = v; later(() => fire(this, 'ratechange')); }
  get defaultPlaybackRate() { return this[OF]?.usualRate ?? 1; } set defaultPlaybackRate(v) { v = finite(v); if (v < 0 || v === this.defaultPlaybackRate) return; (this[OF] ||= {}).usualRate = v; later(() => fire(this, 'ratechange')); }
  get buffered() { return inFilms().stretches(this); } get played() { return inFilms().stretches(this, true); } get seekable() { return inFilms().stretches(this); } get seeking() { return !!this[OF]?.seeks; }
  get currentSrc() { return this[OF]?.src ?? ''; }
  // There are no streams here to give to one, so all it takes is nothing.
  get srcObject() { return null; } set srcObject(v) { if (v !== null && v !== undefined) refuse('`srcObject` takes a stream'); }
  get preservesPitch() { return this[OF]?.pitch ?? true; } set preservesPitch(v) { (this[OF] ||= {}).pitch = !!v; }
  get preload() { const v = this.getAttribute('preload'), s = v === null ? '' : lowered(v); return v === '' || s === 'auto' ? 'auto' : s === 'none' ? s : 'metadata'; } set preload(v) { this.setAttribute('preload', v); }
  get textTracks() { return inFilms().tracksIn(this); }
  play() { return inFilms().play(this); } pause() { if (this[OF]) inFilms().pause(this); } load() { inFilms().load(this, true); } canPlayType(type) { if (!arguments.length) refuse('`canPlayType` takes a type'); return inFilms().can(String(type)); }
  addTextTrack(kind, label = '', language = '') { return inFilms().add(this, kind, label, language); }
}
steady(HTMLMediaElement, 'NETWORK_EMPTY NETWORK_IDLE NETWORK_LOADING NETWORK_NO_SOURCE'); steady(HTMLMediaElement, 'HAVE_NOTHING HAVE_METADATA HAVE_CURRENT_DATA HAVE_FUTURE_DATA HAVE_ENOUGH_DATA');
classes.HTMLMediaElement = HTMLMediaElement;
define(HTMLMediaElement.prototype, 'controlsList', { get() { return wordsOf(this, 'controlslist'); }, set(v) { this.controlsList.value = v; }, enumerable: true, configurable: true });
define(HTMLMediaElement.prototype, 'mediaKeys', { get() { return null; }, enumerable: true, configurable: true });
reflect(HTMLMediaElement, 'loading=eager,lazy src@ crossOrigin autoplay? loop? controls? defaultMuted? disableRemotePlayback?');
element('Video', 'video', 'poster@ width#+0 height#+0 playsInline? disablePictureInPicture?', class extends HTMLMediaElement { get videoWidth() { return this[OF]?.size?.[0] ?? 0; } get videoHeight() { return this[OF]?.size?.[1] ?? 0; }
  requestVideoFrameCallback(f) { if (typeof f !== 'function') refuse('`requestVideoFrameCallback` takes a function'); return inFilms().onShot(this, f); }
  cancelVideoFrameCallback(id) { if (this[OF]) this[OF].shots?.delete(id >>> 0); }
  getVideoPlaybackQuality() { return inFilms().quality(this); }
  get webkitDecodedFrameCount() { return this[OF]?.ready ? inFilms().quality(this).totalVideoFrames : 0; }
  get webkitDroppedFrameCount() { return 0; }
  requestPictureInPicture() { return Promise.reject(new DOMException('there is no picture in picture here', 'NotSupportedError')); }
});
element('Audio', 'audio', '', class extends HTMLMediaElement {});

element('Track', 'track', 'kind src@ srclang label default?', class extends HTMLElement { get track() { return inFilms().trackOf(this); } get readyState() { return this[OF] ? inFilms().stateOf(this) : 0; } });
steady(classes.HTMLTrackElement, 'NONE LOADING LOADED ERROR');
element('Progress', 'progress', '', class extends HTMLElement { get max() { const v = parseFloat(this.getAttribute('max')); return v > 0 ? v : 1; } set max(v) { v = finite(v); if (v > 0) this.setAttribute('max', v); } get value() { const v = parseFloat(this.getAttribute('value')); return v > 0 ? Math.min(v, this.max) : 0; } set value(v) { this.setAttribute('value', Math.max(0, finite(v))); } get position() { return this.hasAttribute('value') ? this.value / this.max : -1; } });
const finite = v => { v = +v; if (!Number.isFinite(v)) refuse('that is no number'); return v; };
// `usual` is what it is without the attribute, and `within` what it may be.
const number = (name, usual, within) => ({ get() { const v = parseFloat(this.getAttribute(name)), [lo, hi] = within(this); return Math.max(lo, Math.min(hi, Number.isNaN(v) ? usual(this) : v)); }, set(v) { this.setAttribute(name, finite(v)); }, enumerable: true, configurable: true });
const between = m => [m.min, m.max];
Object.defineProperties(element('Meter', 'meter', '').prototype, { value: number('value', () => 0, between), min: number('min', () => 0, () => [-Infinity, Infinity]), max: number('max', () => 1, m => [m.min, Infinity]), low: number('low', m => m.min, between), high: number('high', m => m.max, m => [m.low, m.max]), optimum: number('optimum', m => (m.min + m.max) / 2, between) });

// Tables.
const rowsIn = (at, tag) => n.kidElements(at).filter(x => x.localName === tag && n.spaceOf(x) === 0);
function newIn(at, list, tag, k = -1) { if (k < -1 || k > list.length) bad('no such place', 'IndexSizeError'); const x = n.element(tag, 0); if (k < 0 || k === list.length) (list.length ? list.at(-1).parentNode : at).appendChild(x); else list[k].parentNode.insertBefore(x, list[k]); return x; }
function goneIn(list, k) { if (k === -1) k = list.length - 1; if (k < -1 || k >= list.length) bad('no such place', 'IndexSizeError'); list[k]?.remove(); }
// What a script puts in a table has to be the part it is put there as.
function partOf(x, tag) { if (x === null || x === undefined) return; if (!isNode(x) || !(tag === 'caption' ? ['caption'] : ['thead', 'tbody', 'tfoot']).includes(x.localName) || x.namespaceURI !== SPACES[0]) refuse(`this takes a \`<${tag}>\``); if (x.localName !== tag) bad(`this takes a \`<${tag}>\``, 'HierarchyRequestError'); }
also([classes.HTMLTableElement], bare(class {
  get tBodies() { return asKept(this, 'bodies', () => rowsIn(this, 'tbody')); }
  get tHead() { return rowsIn(this, 'thead')[0] ?? null; }
  set tHead(x) { partOf(x, 'thead'); this.deleteTHead(); if (x) this.insertBefore(x, n.kidElements(this).find(y => y.localName !== 'caption' && y.localName !== 'colgroup') ?? null); }
  get tFoot() { return rowsIn(this, 'tfoot')[0] ?? null; }
  set tFoot(x) { partOf(x, 'tfoot'); this.deleteTFoot(); if (x) this.appendChild(x); }
  get caption() { return rowsIn(this, 'caption')[0] ?? null; }
  set caption(x) { partOf(x, 'caption'); this.deleteCaption(); if (x) this.insertBefore(x, this.firstChild); }
  // Those of the body stand among each other as on the page.
  get rows() { return asKept(this, 'rows', () => { const of = t => rowsIn(this, t).flatMap(s => rowsIn(s, 'tr')); return [...of('thead'), ...n.kidElements(this).flatMap(x => n.spaceOf(x) !== 0 ? [] : x.localName === 'tr' ? [x] : x.localName === 'tbody' ? rowsIn(x, 'tr') : []), ...of('tfoot')]; }); }
  createTHead() { let x = this.tHead; if (!x) this.insertBefore(x = n.element('thead', 0), n.kidElements(this).find(y => y.localName !== 'caption' && y.localName !== 'colgroup') ?? null); return x; }
  createTFoot() { let x = this.tFoot; if (!x) this.appendChild(x = n.element('tfoot', 0)); return x; }
  createTBody() { const x = n.element('tbody', 0); this.insertBefore(x, rowsIn(this, 'tbody').at(-1)?.nextSibling ?? null); return x; }
  createCaption() { let x = this.caption; if (!x) this.insertBefore(x = n.element('caption', 0), this.firstChild); return x; }
  deleteTHead() { this.tHead?.remove(); } deleteTFoot() { this.tFoot?.remove(); } deleteCaption() { this.caption?.remove(); }
  insertRow(k = -1) {
    if (k < -1 || k > this.rows.length) bad('no such place', 'IndexSizeError');
    if (this.tBodies.length || this.rows.length) return newIn(this.tBodies.length ? this.tBodies[this.tBodies.length - 1] : this, [...this.rows], 'tr', k);
    // The row stands in the new part before that goes into the table.
    const b = n.element('tbody', 0), x = b.appendChild(n.element('tr', 0)); this.appendChild(b); return x;
  }
  deleteRow(k) { goneIn([...this.rows], k); }
}));
also([classes.HTMLMapElement], bare(class { get areas() { return asKept(this, 'areas', () => n.tagged(this, 'area')); } }));
also([classes.HTMLTableSectionElement], bare(class { get rows() { return asKept(this, 'rows', () => rowsIn(this, 'tr')); } insertRow(k) { return newIn(this, [...this.rows], 'tr', k); } deleteRow(k) { goneIn([...this.rows], k); } }));
also([classes.HTMLTableRowElement], bare(class {
  get cells() { return asKept(this, 'cells', () => n.kidElements(this).filter(x => (x.localName === 'td' || x.localName === 'th') && n.spaceOf(x) === 0)); }
  get rowIndex() { let t = this.parentNode; if (t instanceof classes.HTMLTableSectionElement) t = t.parentNode; return t instanceof classes.HTMLTableElement ? [...t.rows].indexOf(this) : -1; }
  get sectionRowIndex() { const t = this.parentNode; return t instanceof classes.HTMLTableSectionElement || t instanceof classes.HTMLTableElement ? rowsIn(t, 'tr').indexOf(this) : -1; }
  insertCell(k) { return newIn(this, [...this.cells], 'td', k); } deleteCell(k) { goneIn([...this.cells], k); }
}));
also([classes.HTMLTableCellElement], bare(class { get cellIndex() { return this.parentNode ? [...this.parentNode.cells ?? []].indexOf(this) : -1; } }));

// Drawings and formulas.
class MathMLElement extends Element { get dataset() { return Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'dataset').get.call(this); } get style() { return styleOf(this); } set style(v) { this.setAttribute('style', v); } }
n.lend(HEARING, MathMLElement.prototype); classes.MathMLElement = MathMLElement;
for (const k of ['focus', 'blur', 'tabIndex', 'autofocus', 'nonce']) define(MathMLElement.prototype, k, Object.getOwnPropertyDescriptor(HTMLElement.prototype, k));
for (const k of ['Link', 'Script', 'Style']) define(classes[`HTML${k}Element`].prototype, 'blocking', { get() { return wordsOf(this, 'blocking'); }, set(v) { this.blocking.value = v; }, enumerable: true, configurable: true });
 n.proto('math:', MathMLElement.prototype); n.proto('xml:', Element.prototype);
n.proto('#text', Text.prototype); n.proto('#comment', Comment.prototype); n.proto('#cdata', CDATASection.prototype); n.proto('#pi', ProcessingInstruction.prototype); n.proto('#doctype', DocumentType.prototype); n.proto('#piece', DocumentFragment.prototype); n.proto('#shadow', ShadowRoot.prototype);
