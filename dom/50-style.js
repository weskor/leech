// ── styles ──

// `style` of an element, and what `getComputedStyle` gives. The first is a node of Blood that reads and writes the attribute.
class CSSStyleDeclaration {
  get cssText() { return n.styleText(this); }
  set cssText(s) { n.setStyleText(this, String(s)); }
  get length() { return n.styleNames(this).length; }
  get parentRule() { return this[OF]?.[MAKES] ?? null; }
  item(k) { if (!arguments.length) refuse(FEW); return n.styleNames(this)[k >>> 0] ?? ''; }
  // jQuery asks for `boxSizing`, which is no name here: that needs no layout.
  getPropertyValue(k) { if (!arguments.length) refuse(FEW); const low = cased(k); return low !== k && !(low in this) ? '' : n.styleGet(this, low); }
  getPropertyPriority(k) { if (!arguments.length) refuse(FEW); return n.styleLoud(this, cased(k)); }
  setProperty(k, v, loud = '') { if (arguments.length < 2) refuse(FEW); n.styleSet(this, cased(k), v === null ? '' : String(v), String(loud).toLowerCase() === 'important'); }
  removeProperty(k) { if (!arguments.length) refuse(FEW); k = cased(k); const old = n.styleGet(this, k); n.styleSet(this, k, '', false); return old; }
  [Symbol.iterator]() { return n.styleNames(this).values(); }
}
listed(CSSStyleDeclaration);
const cased = k => { k = String(k); return k.startsWith('--') ? k : k.toLowerCase(); };
n.styleProps(CSSStyleDeclaration.prototype);
// What only a font has, for the rule of one.
for (const k of ['src', 'unicode-range', 'size-adjust', 'ascent-override', 'descent-override', 'line-gap-override']) for (const name of new Set([k, k.replace(/-(.)/g, (m, c) => c.toUpperCase())])) define(CSSStyleDeclaration.prototype, name, { get() { return this.getPropertyValue(k); }, set(v) { this.setProperty(k, v); }, enumerable: true, configurable: true });
for (let i = 0; i < 64; i++) define(CSSStyleDeclaration.prototype, i, { get() { return n.styleNames(this)[i]; }, configurable: true });
const styleOf = at => { const all = at[LISTS] || (at[LISTS] = make(null)); if (!all.style) { all.style = n.style(at, 1, ''); all.style[OF] = at; } return all.style; };
function getComputedStyle(at, pseudo) { if (!isNode(at) || at.nodeType !== 1) refuse('`getComputedStyle` takes an element'); const p = pseudo === null || pseudo === undefined ? '' : String(pseudo), lit = GLOWS.exec(p), s = p[0] !== ':' ? n.style(at, 2, '') : /^::view-transition/i.test(p) ? n.style((at === document.documentElement && swaps && swapNode(p)) || n.element('cssrule', 0), 2, '') : lit ? n.style(at, 2, `highlight(${unescaped(lit[1])})`) : PSEUDO.test(p) ? n.style(at, 2, p.replace(/^:+/, '').toLowerCase()) : n.style(n.element('cssrule', 0), 2, ''); s[OF] = at; return s; }
const GLOWS = /^::highlight\(\s*((?:-?(?:[a-z_]|[^\x00-\x7f]|\\.)|--)(?:[\w-]|[^\x00-\x7f]|\\.)*)\s*\)?$/is;
const unescaped = s => s.replace(/\\(?:([\da-f]{1,6})\s?|(.))/gis, (x, hex, c) => hex ? String.fromCodePoint(parseInt(hex, 16) || 65533) : c);
const PSEUDO = /^(::?(before|after|first-letter|first-line)|::(marker|placeholder|backdrop|selection|file-selector-button|checkmark|picker-icon|details-content|target-text|spelling-error|grammar-error|cue|view-transition|-webkit-[a-z-]+|picker\(\s*select\s*\)|(view-transition-(group|image-pair|old|new))\(\s*-?[a-z_][\w-]*\s*\)))$/i;

const CSS = { escape(s) { if (!arguments.length) refuse('`escape` takes a name'); return String(s).replace(/[\0-\x1f\x7f]|^-?\d|^-$|[^\w\x80-\uffff-]/g, (c, i) => c === '\0' ? '\ufffd' : /[\0-\x1f\x7f]/.test(c) ? `\\${c.charCodeAt(0).toString(16)} ` : /\d/.test(c) ? `${c.length > 1 ? '-' : ''}\\3${c.at(-1)} ` : `\\${c}`); }, supports(a, b) { if (!arguments.length) refuse('`supports` takes a condition'); return arguments.length < 2 ? n.supports(String(a)) : n.valid(String(a), String(b)); }, registerProperty(o) { registerOwn(o); } };
define(CSS, Symbol.toStringTag, { value: 'CSS', configurable: true });

class MediaQueryList extends EventTarget {
  constructor(key, media) { if (key !== WAIT) refuse('Illegal constructor'); super(); this[OF] = { media: n.queries(media).join(', '), was: false }; this[OF].was = this.matches; }
  get matches() { const { media } = this[OF]; return media === '' || n.media(media); }
  addListener(f) { this.addEventListener('change', f); }
  removeListener(f) { this.removeEventListener('change', f); }
}
n.slots(MediaQueryList.prototype, 'media'); handlers(MediaQueryList.prototype, 'change');
let medias = [];
function matchMedia(q) { if (!arguments.length) refuse(FEW); const w = callsOf(this); if (w) return w.matchMedia(q); const m = new MediaQueryList(WAIT, String(q)); medias.push(new WeakRef(m)); return m; }
function resized() { fire(G, 'resize'); fire(ownViewport, 'resize'); medias = medias.filter(r => r.deref()); for (const r of medias) { const m = r.deref(), now = m.matches; if (now !== m[OF].was) { m[OF].was = now; fire(m, 'change', { media: m.media, matches: now }, kinds.MediaQueryListEvent); } } }

