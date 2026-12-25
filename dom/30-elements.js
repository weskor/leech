// ── kinds of elements ──

// What an element of the page's own is made by, by its tag, and the same by the class.
const customs = new Map(), madeBy = new Map();
const TAKEN = {};

class HTMLElement extends Element {
  constructor() {
    const d = new.target === HTMLElement ? null : madeBy.get(new.target);
    if (!d) refuse('Illegal constructor');
    let el = d.stack.at(-1);
    if (el === TAKEN) bad('this element was made already', 'InvalidStateError');
    if (el) d.stack[d.stack.length - 1] = TAKEN;
    else { el = n.element(d.name, 0); n.setBit(el, 256, true); el[MAKES] = d; if (d.own) { Object.setPrototypeOf(el, new.target.prototype); joinForms(el); } }
    Object.setPrototypeOf(el, new.target.prototype);
    return el;
  }
  get style() { return styleOf(this); }
  set style(v) { this.setAttribute('style', v); }
  get dataset() { const all = this[LISTS] || (this[LISTS] = make(null)); return all.dataset || (all.dataset = new Proxy(new DOMStringMap(), dataOf(this))); }
  get innerText() { return n.shownText(this); }
  set innerText(s) { const p = n.piece(); String(s).split(/\r\n?|\n/).forEach((t, i) => { if (i) p.appendChild(n.element('br', 0)); if (t) p.appendChild(n.text(t)); }); n.fill(this, p); }
  get outerText() { return this.innerText; }
  get offsetWidth() { return n.measure(this, 8); }
  get offsetHeight() { return n.measure(this, 9); }
  get offsetLeft() { return n.measure(this, 10); }
  get offsetTop() { return n.measure(this, 11); }
  get offsetParent() { return n.offsetParent(this); }
  get tabIndex() { const v = wholeIn(this.getAttribute('tabindex')); return Number.isNaN(v) ? (canFocus(this) ? 0 : -1) : v; }
  set tabIndex(v) { this.setAttribute('tabindex', toInt(v, 32)); }
  get nonce() { return this[LISTS]?.nonce ?? this.getAttribute('nonce') ?? ''; }
  set nonce(v) { (this[LISTS] || (this[LISTS] = make(null))).nonce = String(v); }
  get hidden() { return this.getAttribute('hidden') === 'until-found' ? 'until-found' : this.hasAttribute('hidden'); }
  set hidden(v) { if (v) this.setAttribute('hidden', v === 'until-found' ? v : ''); else this.removeAttribute('hidden'); }
  get draggable() { const v = this.getAttribute('draggable'); return v === 'true' || (v !== 'false' && (this.localName === 'img' || (this.localName === 'a' && this.hasAttribute('href')))); }
  set draggable(v) { this.setAttribute('draggable', String(!!v)); }
  get spellcheck() { return this.getAttribute('spellcheck') !== 'false'; }
  set spellcheck(v) { this.setAttribute('spellcheck', String(!!v)); }
  get contentEditable() { const v = this.getAttribute('contenteditable'); return v === null ? 'inherit' : v === '' ? 'true' : v; }
  set contentEditable(v) { if (v === 'inherit') this.removeAttribute('contenteditable'); else this.setAttribute('contenteditable', v); }
  get isContentEditable() { return n.edited(this); }
  get popover() { const v = this.getAttribute('popover'); return v === null ? null : v === '' ? 'auto' : v === 'auto' || v === 'hint' ? v : 'manual'; }
  set popover(v) { if (v === null) this.removeAttribute('popover'); else this.setAttribute('popover', v); }
  click() { if (n.off(this)) return; send(this, new PointerEvent('click', { bubbles: true, cancelable: true, composed: true, view: G, detail: 0, pointerId: -1 })); }
  focus(o) { if (this.localName === 'label' && (Number.isNaN(wholeIn(this.getAttribute('tabindex'))) || !n.measure(this, 6))) { const to = this.control; if (to) focusOn(to, false, o); return; } focusOn(this, false, o); }
  blur() { if (focused === this) focusOn(null, false); }
  attachInternals() { const d = this[MAKES]; if (!d) bad('only elements of a page\'s own have internals', 'NotSupportedError'); if (d.noInternals) bad('the class of this element wants no internals', 'NotSupportedError'); if (this[FACE]) bad('the internals were given out already', 'NotSupportedError'); return new ElementInternals(WAIT, this); }
  showPopover(o) { showPopover(this, true, o?.source ?? null); }
  hidePopover() { hidePopover(this, true, true, true); }
  togglePopover(o) { const on = n.bit(this, 128), want = o !== null && typeof o === 'object' ? o.force : o; if (on && !want) hidePopover(this, true, true, true); else if (!on && want !== false) showPopover(this, true, o?.source ?? null); else mayToggle(this, on, true); return n.bit(this, 128); }
}
listed(HTMLElement);

const kebab = k => k.replace(/[A-Z]/g, c => '-' + c.toLowerCase()), camel = k => k.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
class DOMStringMap {}
const dataOf = el => ({
  get: (t, k) => typeof k === 'string' ? el.getAttribute('data-' + kebab(k)) ?? t[k] : t[k],
  set(t, k, v) { if (/-[a-z]/.test(k)) bad(`\`${k}\` cannot be a name in a dataset`, 'SyntaxError'); el.setAttribute('data-' + kebab(k), v); return true; },
  has: (t, k) => typeof k === 'string' && el.hasAttribute('data-' + kebab(k)),
  deleteProperty(t, k) { el.removeAttribute('data-' + kebab(k)); return true; },
  ownKeys: () => el.getAttributeNames().filter(k => k.startsWith('data-')).map(k => camel(k.slice(5))),
  getOwnPropertyDescriptor(t, k) { const v = typeof k === 'string' ? el.getAttribute('data-' + kebab(k)) : null; return v === null ? undefined : { value: v, writable: true, enumerable: true, configurable: true }; },
  defineProperty(t, k, d) { el.setAttribute('data-' + kebab(k), d.value); return true; },
});

// Properties that are an attribute by another name. After the name: `?` it is there or not, `@` an address, `=` one of some words, of
// which the first counts when it is none of them, and `#` a whole number: with what it is when it is not there, after `+` for one that is
// never below 0, `>` never 0 either, `~` the same but a wrong one is the usual one, `!` for a limit, which is -1 without one, and
// `1..1000` for one that is kept between these.
const ATTRS = { className: 'class', htmlFor: 'for', httpEquiv: 'http-equiv', acceptCharset: 'accept-charset', defaultValue: 'value', defaultChecked: 'checked', defaultSelected: 'selected', defaultMuted: 'muted', noModule: 'nomodule', encoding: 'enctype' };
// What is one of some words under this name: what it is when it is not there, what it is when it is none of them, and the words.
const FORM_KINDS = ['application/x-www-form-urlencoded', 'multipart/form-data', 'text/plain'];
const WORDS = {
  crossOrigin: [null, 'anonymous', ['anonymous', 'use-credentials']], preload: ['auto', 'auto', ['none', 'metadata', 'auto']], scope: ['', '', ['row', 'col', 'rowgroup', 'colgroup']], kind: ['subtitles', 'metadata', ['subtitles', 'captions', 'descriptions', 'chapters', 'metadata']],
  referrerPolicy: ['', '', ['no-referrer', 'no-referrer-when-downgrade', 'same-origin', 'origin', 'strict-origin', 'origin-when-cross-origin', 'strict-origin-when-cross-origin', 'unsafe-url']],
  as: ['', '', 'fetch audio document embed font image json manifest object report script sharedworker style track video worker xslt'.split(' ')], enctype: [FORM_KINDS[0], FORM_KINDS[0], FORM_KINDS], encoding: [FORM_KINDS[0], FORM_KINDS[0], FORM_KINDS],
  formEnctype: ['', FORM_KINDS[0], FORM_KINDS], formMethod: ['', 'get', ['get', 'post', 'dialog']], inputMode: ['', '', ['none', 'text', 'tel', 'url', 'email', 'numeric', 'decimal', 'search']], enterKeyHint: ['', '', ['enter', 'done', 'go', 'next', 'previous', 'search', 'send']],
  autocapitalize: ['', 'sentences', ['none', 'off', 'on', 'sentences', 'words', 'characters']], popoverTargetAction: ['toggle', 'toggle', ['toggle', 'show', 'hide']],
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
const SIGNS = /[?#@=]/;
function reflect(C, text) {
  for (const word of text.split(' ')) {
    const at = word.search(SIGNS), prop = at < 0 ? word : word.slice(0, at), how = at < 0 ? '' : word[at], rest = at < 0 ? '' : word.slice(at + 1), attr = ATTRS[prop] || prop.toLowerCase();
    let get, set;
    if (how === '?') { get = function () { return this.hasAttribute(attr); }; set = function (v) { this.toggleAttribute(attr, !!v); }; }
    else if (how === '#') [get, set] = numbered(attr, rest);
    else if (how === '@') { get = function () { const v = this.getAttribute(attr); return v === null ? '' : address(v) ?? v; }; }
    else if (how === '=' || WORDS[prop]) {
      const all = rest.split(','), [none, wrong, words] = how === '=' ? [all[0], all[0], all] : WORDS[prop];
      get = function () { const s = this.getAttribute(attr); if (s === null) return none; const v = lowered(s); return words.includes(v) ? v : wrong; };
      if (none === null) set = function (v) { if (v === null || v === undefined) this.removeAttribute(attr); else this.setAttribute(attr, String(v)); };
    } else get = function () { return this.getAttribute(attr) ?? ''; };
    n.pair(C.prototype, prop, get, set || function (v) { this.setAttribute(attr, String(v)); });
  }
}
reflect(HTMLElement, 'title lang dir=,ltr,rtl,auto accessKey enterKeyHint inputMode autocapitalize inert? autofocus?');
define(HTMLElement.prototype, 'translate', { get() { return this.getAttribute('translate') !== 'no'; }, set(v) { this.setAttribute('translate', v ? 'yes' : 'no'); }, enumerable: true, configurable: true });
for (const k of 'Atomic AutoComplete Busy Checked ColCount ColIndex ColSpan Current Description Disabled Expanded HasPopup Hidden Invalid KeyShortcuts Label Level Live Modal MultiLine MultiSelectable Orientation Placeholder PosInSet Pressed ReadOnly Required RoleDescription RowCount RowIndex RowSpan Selected SetSize Sort ValueMax ValueMin ValueNow ValueText'.split(' ')) {
  const attr = 'aria-' + k.toLowerCase();
  n.pair(Element.prototype, 'aria' + k, function () { return this.getAttribute(attr); }, function (v) { if (v === null) this.removeAttribute(attr); else this.setAttribute(attr, v); });
}
define(Element.prototype, 'role', { get() { return this.getAttribute('role'); }, set(v) { if (v === null) this.removeAttribute('role'); else this.setAttribute('role', v); }, enumerable: true, configurable: true });
// Those that say it with elements: by their `id`, or by a script, as long as they are in a tree this one can see.
for (const [k, many] of [['ActiveDescendant', 0], ['Controls', 1], ['DescribedBy', 1], ['Details', 1], ['ErrorMessage', 1], ['FlowTo', 1], ['LabelledBy', 1], ['Owns', 1]]) {
  const attr = 'aria-' + k.toLowerCase(), prop = 'aria' + k + (many ? 'Elements' : 'Element');
  const seenFrom = (at, x) => { for (let r = n.root(at, false); ; r = n.root(r.host, false)) { if (n.root(x, false) === r) return true; if (!n.isShadow(r)) return false; } };
  define(Element.prototype, prop, {
    get() { const set = this[LISTS]?.[prop]; if (set && this.getAttribute(attr) === '') { const l = set.filter(x => seenFrom(this, x)); return many ? Object.freeze(l) : l[0] ?? null; } const v = this.getAttribute(attr); if (v === null) return null; const r = n.root(this, false), l = v.split(/[ \t\n\f\r]+/).filter(Boolean).map(id => r.getElementById?.(id)).filter(Boolean); return many ? Object.freeze(l) : l[0] ?? null; },
    set(v) { const all = this[LISTS] || (this[LISTS] = make(null)); if (v === null || v === undefined) { all[prop] = undefined; this.removeAttribute(attr); return; } const l = many ? [...v] : [v]; for (const x of l) if (!(x instanceof Element)) refuse(`\`${prop}\` takes elements`); this.setAttribute(attr, ''); all[prop] = l; },
    enumerable: true, configurable: true,
  });
}
handlers(Element.prototype, HANDLERS);
also([Element, Document, DocumentFragment], bare(Parents));
also([Element, Document], bare(Finders));
also([Element, CharacterData, DocumentType], bare(Siblings));

// The classes of HTML: name, tags, and what they reflect.
const classes = { CDATASection, ProcessingInstruction, XPathResult, XPathExpression, XPathEvaluator, EventTarget, Node, CharacterData, Text, Comment, DocumentType, DocumentFragment, ShadowRoot, Document, Element, HTMLElement, NodeList, HTMLCollection, HTMLOptionsCollection, HTMLFormControlsCollection, RadioNodeList, NamedNodeMap, Attr, DOMTokenList, DOMStringMap };
function element(name, tags, text, C) {
  const full = 'HTML' + name + 'Element';
  C = C || { [full]: class extends HTMLElement {} }[full];
  define(C, 'name', { value: full, configurable: true });
  if (text) reflect(C, text);
  classes[full] = C;
  for (const t of tags.split(' ')) if (t) n.proto(t, C.prototype);
  return C;
}
for (const row of `Html html version
Head head
Title title
Base base target
Meta meta name httpEquiv content media
Body body
Heading h1 h2 h3 h4 h5 h6 align
Paragraph p align
HR hr align
Pre pre
Quote blockquote q cite@
OList ol reversed? start#1 type
UList ul
LI li value# type
DList dl
Div div align
Span span
BR br
Time time dateTime
Data data value
Mod ins del cite@ dateTime
Picture picture
Source source src@ type srcset sizes media width# height#
Track track kind src@ srclang label default?
Map map name
Table table
TableCaption caption
TableCol col colgroup span#1..1000
TableSection thead tbody tfoot
TableRow tr
TableCell td th colSpan#1..1000 rowSpan#0..65534 headers scope abbr
Param param name value
Unknown`.split('\n')) {
  const words = row.split(' '), tags = [], rest = [];
  for (const w of words.slice(1)) (/^(html|head|title|base|meta|body|h[1-6r]|p|pre|blockquote|q|ol|ul|li|dl|div|span|br|time|data|ins|del|picture|source|track|map|table|caption|col|colgroup|thead|tbody|tfoot|tr|td|th|param)$/.test(w) && !rest.length ? tags : rest).push(w);
  element(words[0], tags.join(' '), rest.join(' '));
}
n.proto('', classes.HTMLUnknownElement.prototype);
n.proto('-', HTMLElement.prototype);
for (const t of 'abbr address article aside b bdi bdo cite code dd dfn dt em figcaption figure footer header hgroup i kbd main mark nav noscript rp rt ruby s samp search section small strong sub summary sup u var wbr center nobr tt big strike acronym basefont noframes noembed plaintext rb rtc'.split(' ')) n.proto(t, HTMLElement.prototype);

define(classes.HTMLTitleElement.prototype, 'text', { get() { return this.textContent; }, set(v) { this.textContent = v; }, enumerable: true, configurable: true });
define(classes.HTMLBaseElement.prototype, 'href', { get() { return address(this.getAttribute('href') ?? ''); }, set(v) { this.setAttribute('href', v); }, enumerable: true, configurable: true });
define(classes.HTMLTimeElement.prototype, 'dateTime', { get() { return this.getAttribute('datetime') ?? ''; }, set(v) { this.setAttribute('datetime', v); }, enumerable: true, configurable: true });

// The parts of an address, on what has an `href`.
const PARTS = ['protocol', 'username', 'password', 'host', 'hostname', 'port', 'pathname', 'search', 'hash'];
function links(C) {
  define(C.prototype, 'origin', { get() { const u = URL.parse(this.href); return u ? u.origin : ''; }, enumerable: true, configurable: true });
  for (const k of PARTS) define(C.prototype, k, { get() { const u = URL.parse(this.href); return u ? u[k] : k === 'protocol' ? ':' : ''; }, set(v) { const u = URL.parse(this.href); if (u) { u[k] = v; this.href = u.href; } }, enumerable: true, configurable: true });
  C.prototype.toString = function () { return this.href; };
}
links(element('Anchor', 'a', 'href@ target download ping rel hreflang type referrerPolicy name', class extends HTMLElement { get text() { return this.textContent; } set text(v) { this.textContent = v; } get relList() { return wordsOf(this, 'rel'); } }));
links(element('Area', 'area', 'href@ target download ping rel alt coords shape'));

const natural = (at, k) => { const s = n.pictureSize(at); return s ? s[k] : 0; };
element('Image', 'img', 'alt src@ srcset sizes crossOrigin useMap isMap? referrerPolicy decoding=auto,sync,async loading=eager,lazy fetchPriority=auto,high,low name', class extends HTMLElement {
  get width() { return this.isConnected && n.measure(this, 6) ? n.measure(this, 2) : parseInt(this.getAttribute('width'), 10) || natural(this, 0); }
  set width(v) { this.setAttribute('width', v >>> 0); }
  get height() { return this.isConnected && n.measure(this, 6) ? n.measure(this, 3) : parseInt(this.getAttribute('height'), 10) || natural(this, 1); }
  set height(v) { this.setAttribute('height', v >>> 0); }
  get x() { return n.measure(this, 12); }
  get y() { return n.measure(this, 13); }
  get naturalWidth() { return natural(this, 0); }
  get naturalHeight() { return natural(this, 1); }
  get complete() { return !this.getAttribute('src') && !this.getAttribute('srcset') || !!this[WAIT]; }
  get currentSrc() { return this.src; }
  decode() { return this[WAIT] === 'error' ? Promise.reject(new DOMException('the picture cannot be read', 'EncodingError')) : this.complete ? Promise.resolve() : new Promise((ok, no) => { this.addEventListener('load', () => ok(), { once: true }); this.addEventListener('error', () => no(new DOMException('the picture cannot be read', 'EncodingError')), { once: true }); }); }
});
element('Script', 'script', 'src@ type noModule? defer? crossOrigin integrity referrerPolicy fetchPriority=auto,high,low charset', class extends HTMLElement {
  get text() { return this.textContent; }
  set text(v) { this.textContent = v; }
  get async() { return this.hasAttribute('async') || !!this[IN]; }
  set async(v) { this[IN] = false; this.toggleAttribute('async', !!v); }
  static supports(t) { return t === 'classic' || t === 'module' || t === 'importmap'; }
});
element('Link', 'link', 'href@ rel media type as crossOrigin integrity hreflang referrerPolicy sizes fetchPriority=auto,high,low disabled?', class extends HTMLElement { get relList() { return wordsOf(this, 'rel'); } get sheet() { return this[WAIT] === 'load' && this.isConnected && !this.hasAttribute('disabled') ? sheetOf(this) : null; } });
element('Style', 'style', 'media type', class extends HTMLElement { get sheet() { return n.root(this, true).nodeType === 9 ? sheetOf(this) : null; } get disabled() { return !!this[OF]?.disabled; } set disabled(v) { if (this.sheet) this.sheet.disabled = v; } });
element('Template', 'template', 'shadowRootMode=,open,closed shadowRootDelegatesFocus? shadowRootClonable? shadowRootSerializable? shadowRootSlotAssignment=named,manual');
element('Slot', 'slot', 'name', class extends HTMLElement {
  assignedNodes(o) { return o && o.flatten ? (n.isShadow(n.root(this, false)) ? slottedDeep(this) : []) : slotted(this); }
  assignedElements(o) { return this.assignedNodes(o).filter(x => x.nodeType === 1); }
  assign(...list) { for (const x of list) if (!isNode(x) || (x.nodeType !== 1 && x.nodeType !== 3)) refuse('`assign` takes elements and texts'); const now = [...new Set(list)]; for (const x of this[OF] ?? []) if (!now.includes(x)) { n.putIn(x, null); x[SLOT] = undefined; } const left = new Set(); for (const x of now) { if (x[SLOT] && x[SLOT] !== this) { left.add(n.root(x[SLOT], false)); x[SLOT][OF] = x[SLOT][OF].filter(y => y !== x); } x[SLOT] = this; n.putIn(x, this); } this[OF] = now; for (const r of left.add(n.root(this, false))) if (n.isShadow(r)) lookAtSlots(r); }
});
element('Details', 'details', 'name', class extends HTMLElement { get open() { return this.hasAttribute('open'); } set open(v) { this.toggleAttribute('open', !!v); } });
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
element('IFrame', 'iframe', 'src@ srcdoc name allow allowFullscreen? referrerPolicy loading=eager,lazy width height', class extends HTMLElement { get sandbox() { return wordsOf(this, 'sandbox'); } set sandbox(v) { this.setAttribute('sandbox', String(v)); } get contentWindow() { return windowOf(n.frameOf(this)); } get contentDocument() { const w = n.frameOf(this); return w >= 0 && n.isNear(w) ? n.frameDocument(w) : null; } getSVGDocument() { return null; } get sandbox() { return wordsOf(this, 'sandbox'); } });
element('Object', 'object', 'data@ type name useMap width height', class extends HTMLElement { get contentDocument() { return null; } get form() { return n.form(this); } });
element('Embed', 'embed', 'src@ type width height');
class HTMLMediaElement extends HTMLElement {
  get paused() { return true; } get ended() { return false; } get duration() { return NaN; } get currentTime() { return 0; } set currentTime(v) {} get readyState() { return 0; } get networkState() { return 0; } get error() { return null; }
  get muted() { return this[OF]?.muted ?? this.hasAttribute('muted'); } set muted(v) { (this[OF] ||= {}).muted = !!v; }
  get volume() { return 1; } set volume(v) {} get playbackRate() { return 1; } set playbackRate(v) {} get buffered() { return { length: 0 }; } get currentSrc() { return this.src; }
  play() { n.missing('films and sound'); return Promise.reject(new DOMException('nothing is played here', 'NotSupportedError')); }
  pause() {} load() {} canPlayType() { return ''; }
}
classes.HTMLMediaElement = HTMLMediaElement;
reflect(HTMLMediaElement, 'loading=eager,lazy src@ crossOrigin preload autoplay? loop? controls? defaultMuted?');
element('Video', 'video', 'poster@ width#+0 height#+0 playsInline?', class extends HTMLMediaElement { get videoWidth() { return 0; } get videoHeight() { return 0; } });
element('Audio', 'audio', '', class extends HTMLMediaElement {});
element('Progress', 'progress', '', class extends HTMLElement { get max() { const v = parseFloat(this.getAttribute('max')); return v > 0 ? v : 1; } set max(v) { v = finite(v); if (v > 0) this.setAttribute('max', v); } get value() { const v = parseFloat(this.getAttribute('value')); return v > 0 ? Math.min(v, this.max) : 0; } set value(v) { this.setAttribute('value', v); } get position() { return this.hasAttribute('value') ? this.value / this.max : -1; } });
const finite = v => { v = +v; if (!Number.isFinite(v)) refuse('that is no number'); return v; };
// `usual` is what it is without the attribute, and `within` what it may be.
const number = (name, usual, within) => ({ get() { const v = parseFloat(this.getAttribute(name)), [lo, hi] = within(this); return Math.max(lo, Math.min(hi, Number.isNaN(v) ? usual(this) : v)); }, set(v) { this.setAttribute(name, finite(v)); }, enumerable: true, configurable: true });
const between = m => [m.min, m.max];
Object.defineProperties(element('Meter', 'meter', '').prototype, { value: number('value', () => 0, between), min: number('min', () => 0, () => [-Infinity, Infinity]), max: number('max', () => 1, m => [m.min, Infinity]), low: number('low', m => m.min, between), high: number('high', m => m.max, m => [m.low, m.max]), optimum: number('optimum', m => (m.min + m.max) / 2, between) });

// Tables.
const rowsIn = (at, tag) => n.kidElements(at).filter(x => x.localName === tag);
function newIn(at, list, tag, k = -1) { if (k < -1 || k > list.length) bad('no such place', 'IndexSizeError'); const x = n.element(tag, 0); if (k < 0 || k === list.length) (list.length ? list.at(-1).parentNode : at).appendChild(x); else list[k].parentNode.insertBefore(x, list[k]); return x; }
function goneIn(list, k) { if (k === -1) k = list.length - 1; if (k < 0 || k >= list.length) { if (list.length) bad('no such place', 'IndexSizeError'); return; } list[k].remove(); }
also([classes.HTMLTableElement], bare(class {
  get tBodies() { return asKept(this, 'bodies', () => rowsIn(this, 'tbody')); }
  get tHead() { return rowsIn(this, 'thead')[0] ?? null; }
  get tFoot() { return rowsIn(this, 'tfoot')[0] ?? null; }
  get caption() { return rowsIn(this, 'caption')[0] ?? null; }
  get rows() { return asKept(this, 'rows', () => { const l = []; for (const x of n.kidElements(this)) { if (x.localName === 'tr') l.push(x); } const of = t => rowsIn(this, t).flatMap(s => rowsIn(s, 'tr')); return [...of('thead'), ...l, ...of('tbody'), ...of('tfoot')]; }); }
  createTHead() { let x = this.tHead; if (!x) this.insertBefore(x = n.element('thead', 0), this.firstElementChild); return x; }
  createTFoot() { let x = this.tFoot; if (!x) this.appendChild(x = n.element('tfoot', 0)); return x; }
  createTBody() { const x = n.element('tbody', 0); this.insertBefore(x, rowsIn(this, 'tbody').at(-1)?.nextSibling ?? null); return x; }
  createCaption() { let x = this.caption; if (!x) this.insertBefore(x = n.element('caption', 0), this.firstChild); return x; }
  deleteTHead() { this.tHead?.remove(); } deleteTFoot() { this.tFoot?.remove(); } deleteCaption() { this.caption?.remove(); }
  insertRow(k) { return newIn(this.tBodies.length ? this.tBodies[this.tBodies.length - 1] : this.rows.length ? this : this.createTBody(), [...this.rows], 'tr', k); }
  deleteRow(k) { goneIn([...this.rows], k); }
}));
also([classes.HTMLTableSectionElement], bare(class { get rows() { return asKept(this, 'rows', () => rowsIn(this, 'tr')); } insertRow(k) { return newIn(this, [...this.rows], 'tr', k); } deleteRow(k) { goneIn([...this.rows], k); } }));
also([classes.HTMLTableRowElement], bare(class {
  get cells() { return asKept(this, 'cells', () => n.kidElements(this).filter(x => x.localName === 'td' || x.localName === 'th')); }
  get rowIndex() { const t = this.closest('table'); return t ? [...t.rows].indexOf(this) : -1; }
  get sectionRowIndex() { return this.parentNode ? rowsIn(this.parentNode, 'tr').indexOf(this) : -1; }
  insertCell(k) { return newIn(this, [...this.cells], 'td', k); } deleteCell(k) { goneIn([...this.cells], k); }
}));
also([classes.HTMLTableCellElement], bare(class { get cellIndex() { return this.parentNode ? [...this.parentNode.cells ?? []].indexOf(this) : -1; } }));

// Drawings and formulas.
class SVGElement extends Element {
  get style() { return styleOf(this); }
  set style(v) { this.setAttribute('style', v); }
  get dataset() { return Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'dataset').get.call(this); }
  get className() { const o = make(SVGAnimatedString.prototype); o[OF] = [this, 'class']; return o; }
  set className(v) {}
  get ownerSVGElement() { return this.parentElement ? this.parentElement.closest('svg') : null; }
  get viewportElement() { return this.ownerSVGElement; }
  get tabIndex() { return parseInt(this.getAttribute('tabindex'), 10) || 0; }
  focus(o) { focusOn(this, false, o); }
  blur() { if (focused === this) focusOn(null, false); }
}
listed(SVGElement);
class SVGAnimatedString { get baseVal() { return this[OF][0].getAttribute(this[OF][1]) ?? ''; } set baseVal(v) { this[OF][0].setAttribute(this[OF][1], v); } get animVal() { return this.baseVal; } toString() { return '[object SVGAnimatedString]'; } }
class SVGGraphicsElement extends SVGElement {
  getBBox() { const r = n.drawnBox(this); return r ? new DOMRect(...r) : new DOMRect(); }
  getCTM() { const m = this.getScreenCTM(); let top = this.ownerSVGElement; if (!top) return m; while (top.ownerSVGElement) top = top.ownerSVGElement; const r = top.getBoundingClientRect(); m.e -= r.x + top.clientLeft; m.f -= r.y + top.clientTop; return m; }
  getScreenCTM() { const m = n.drawnWay(this); return m ? new DOMMatrix(m) : new DOMMatrix(); }
}
class SVGSVGElement extends SVGGraphicsElement { createSVGPoint() { return new DOMPoint(); } createSVGMatrix() { return new DOMMatrix(); } getElementById(id) { return this.querySelector('#' + CSS.escape(id)); } }
class SVGGeometryElement extends SVGGraphicsElement { getTotalLength() { return n.pathLength(this); } getPointAtLength(at) { return new DOMPoint(...n.pathPoint(this, +at)); } }
class MathMLElement extends Element { get style() { return styleOf(this); } set style(v) { this.setAttribute('style', v); } }
Object.assign(classes, { SVGElement, SVGGraphicsElement, SVGSVGElement, SVGGeometryElement, MathMLElement });
n.proto('svg:', SVGElement.prototype); n.proto('math:', MathMLElement.prototype); n.proto('xml:', Element.prototype);
n.proto('svg:svg', SVGSVGElement.prototype);
for (const t of 'path rect circle ellipse line polyline polygon'.split(' ')) { const name = 'SVG' + t[0].toUpperCase() + t.slice(1) + 'Element'; classes[name] = { [name]: class extends SVGGeometryElement {} }[name]; n.proto('svg:' + t, classes[name].prototype); }
for (const [t, k] of [['g', 'G'], ['use', 'Use'], ['image', 'Image'], ['text', 'Text'], ['tspan', 'TSpan'], ['a', 'A'], ['defs', 'Defs'], ['foreignobject', 'ForeignObject'], ['switch', 'Switch']]) { const name = `SVG${k}Element`; classes[name] = { [name]: class extends SVGGraphicsElement {} }[name]; n.proto('svg:' + t, classes[name].prototype); }
// What an attribute of a drawing says, as a number.
class SVGAnimatedLength { get baseVal() { return this[OF]; } get animVal() { return this[OF]; } }
class SVGLength {
  get valueAsString() { const { at, name, usual } = this[OF]; return at.getAttribute(name) ?? usual; } set valueAsString(v) { this[OF].at.setAttribute(this[OF].name, v); }
  get valueInSpecifiedUnits() { return parseFloat(this.valueAsString) || 0; }
  get value() {
    const { at, name } = this[OF], s = this.valueAsString, v = parseFloat(s) || 0, u = /[a-z%]*$/i.exec(s.trim())[0];
    if (at.localName === 'svg' && (name === 'width' || name === 'height') && u === '%') return at.getBoundingClientRect()[name];
    if (u === '%') { const b = at.ownerSVGElement?.viewBox.baseVal, r = b && b.width ? b : at.ownerSVGElement?.getBoundingClientRect(); if (!r) return 0; const [w, h] = [r.width, r.height]; return v / 100 * (/^(x|cx|width|rx|x1|x2)$/.test(name) ? w : /^(y|cy|height|ry|y1|y2)$/.test(name) ? h : Math.hypot(w, h) / Math.SQRT2); }
    return v * ({ em: parseFloat(getComputedStyle(at).fontSize), rem: parseFloat(getComputedStyle(document.documentElement).fontSize), in: 96, cm: 96 / 2.54, mm: 96 / 25.4, pt: 4 / 3, pc: 16 }[u] ?? 1);
  }
  set value(v) { this[OF].at.setAttribute(this[OF].name, v); }
}
function lengthsOn(name, names, usual = '0') { for (const k of names.split(' ')) define(classes[name].prototype, k, { get() { const a = new SVGAnimatedLength(), v = new SVGLength(); v[OF] = { at: this, name: k, usual }; a[OF] = v; return a; }, enumerable: true, configurable: true }); }
lengthsOn('SVGSVGElement', 'x y'); lengthsOn('SVGSVGElement', 'width height', '100%'); lengthsOn('SVGRectElement', 'x y width height rx ry'); lengthsOn('SVGCircleElement', 'cx cy r'); lengthsOn('SVGEllipseElement', 'cx cy rx ry'); lengthsOn('SVGLineElement', 'x1 y1 x2 y2'); lengthsOn('SVGUseElement', 'x y width height'); lengthsOn('SVGImageElement', 'x y width height'); lengthsOn('SVGForeignObjectElement', 'x y width height');
define(SVGSVGElement.prototype, 'viewBox', { get() { const l = (this.getAttribute('viewBox') ?? '').trim().split(/[\s,]+/).map(Number), b = l.length === 4 && l.every(Number.isFinite) ? new DOMRect(...l) : new DOMRect(); return { baseVal: b, animVal: b }; }, enumerable: true, configurable: true });
// Those that are there for their names only, and for what every element can do.
for (const k of 'LinearGradient RadialGradient Stop ClipPath Mask Pattern Marker Symbol Title Desc Metadata Style Script View Filter TextPath Animate AnimateMotion AnimateTransform Set MPath FEBlend FEColorMatrix FEComponentTransfer FEComposite FEConvolveMatrix FEDiffuseLighting FEDisplacementMap FEDistantLight FEDropShadow FEFlood FEFuncA FEFuncB FEFuncG FEFuncR FEGaussianBlur FEImage FEMerge FEMergeNode FEMorphology FEOffset FEPointLight FESpecularLighting FESpotLight FETile FETurbulence'.split(' ')) { const name = `SVG${k}Element`; classes[name] = { [name]: class extends (k === 'TextPath' ? SVGGraphicsElement : SVGElement) {} }[name]; n.proto('svg:' + k.toLowerCase(), classes[name].prototype); }
for (const k of ['Use', 'Image', 'A', 'LinearGradient', 'RadialGradient', 'Pattern', 'TextPath', 'Script', 'FEImage', 'MPath']) define(classes[`SVG${k}Element`].prototype, 'href', { get() { const o = make(SVGAnimatedString.prototype); o[OF] = [this, this.hasAttribute('href') || !this.hasAttribute('xlink:href') ? 'href' : 'xlink:href']; return o; }, enumerable: true, configurable: true });
Object.assign(classes, { SVGAnimatedLength, SVGLength, SVGAnimatedString });
n.proto('#text', Text.prototype); n.proto('#comment', Comment.prototype); n.proto('#cdata', CDATASection.prototype); n.proto('#pi', ProcessingInstruction.prototype); n.proto('#doctype', DocumentType.prototype); n.proto('#piece', DocumentFragment.prototype); n.proto('#shadow', ShadowRoot.prototype);
