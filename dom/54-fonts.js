// ── fonts ──

// Descriptors of a font: the name in scripts, the name in a sheet, and what it is when nobody says.
const FACE_WORDS = [['style', 'font-style', 'normal'], ['weight', 'font-weight', 'normal'], ['stretch', 'font-stretch', 'normal'], ['unicodeRange', 'unicode-range', 'U+0-10FFFF'], ['featureSettings', 'font-feature-settings', 'normal'], ['variationSettings', 'font-variation-settings', 'normal'], ['display', 'font-display', 'auto'], ['ascentOverride', 'ascent-override', 'normal'], ['descentOverride', 'descent-override', 'normal'], ['lineGapOverride', 'line-gap-override', 'normal'], ['sizeAdjust', 'size-adjust', '100%']];
// `base`: the sheet it stands in, as the page names it.
const fileIn = (src, base = '') => n.fontFiles(src ?? '', base);
const wantsFont = new Set();

// Hidden in a face: `[OF]` its descriptors, `[IN]` its file, `[MAKES]` the rule it stands for, `[WAIT]` how far it is, `[STOP]` what `loaded` waits with.
class FontFace {
  constructor(family, source, o = {}) {
    need(arguments.length, 2);
    const own = this[OF] = { family: String(family) };
    for (const [k, name, usual] of FACE_WORDS) own[k] = o?.[k] === undefined ? usual : n.inFace(name, String(o[k])) ?? String(o[k]);
    this[WAIT] = 'unloaded';
    const bytes = source instanceof ArrayBuffer ? new Uint8Array(source) : ArrayBuffer.isView(source) ? new Uint8Array(source.buffer, source.byteOffset, source.byteLength) : null;
    own.src = bytes ? `url("data:font/ttf;base64,${n.toBase64(bytes)}")` : String(source);
    this[STOP] = Promise.withResolvers(); this[STOP].promise.catch(() => {});
    this[IN] = fileIn(own.src);
    // Bytes that are no font are a mistake in what was given, not one on the way.
    if (bytes) settleFace(this, n.fontState(this[IN], false), 'SyntaxError');
    else if (!/^\s*(url|local)\(/i.test(own.src)) { this[WAIT] = 'error'; this[STOP].reject(new DOMException('that is no source of a font', 'SyntaxError')); }
  }
  get status() { return this[MAKES] && this[WAIT] === 'unloaded' && this[IN] ? ['unloaded', 'loaded', 'error'][n.fontState(this[IN], false)] : this[WAIT]; }
  get loaded() { if (this[MAKES] && this.status !== 'unloaded') this.load(); return this[STOP].promise; }
  load() {
    if (this[WAIT] === 'unloaded') { this[WAIT] = 'loading'; const s = this[IN] ? n.fontState(this[IN], true) : 1; if (s) settleFace(this, s); else wantsFont.add(this); }
    return this[STOP].promise;
  }
}
function settleFace(f, s, kind = 'NetworkError') { if (s === 1) { f[WAIT] = 'loaded'; f[STOP].resolve(f); } else { f[WAIT] = 'error'; f[STOP].reject(new DOMException('the font cannot be read', kind)); } }
for (const k of ['family', ...FACE_WORDS.map(w => w[0])]) define(FontFace.prototype, k, { get() { return this[OF][k]; }, set(v) { v = String(v); if (k !== 'family' && (v = n.inFace(FACE_WORDS.find(w => w[0] === k)[1], v)) === null) bad(`that is no \`${k}\` of a font`, 'SyntaxError'); this[OF][k] = v; if (this[MAKES]) this[MAKES].style.setProperty(k === 'family' ? 'font-family' : FACE_WORDS.find(w => w[0] === k)[1], this[OF][k]); else if (fontSet[LISTS].has(this)) hangFaces(); }, enumerable: true, configurable: true });

// Those that scripts add stand in a sheet nobody sees.
const faceText = f => `@font-face { font-family: ${quoted(f[OF].family)}; src: ${f[OF].src}; ${FACE_WORDS.filter(([k, , usual]) => f[OF][k] !== usual).map(([k, name]) => `${name}: ${f[OF][k]};`).join(' ')} }`;
const madeFaces = () => [...fontSet[LISTS]].map(faceText).join('\n');
// A worker has no page: there are only the fonts its script adds.
const hangFaces = () => { if ('document' in G) putAdopted(document); };
const facesOf = new WeakMap();
function faceOf(r) {
  let f = facesOf.get(r);
  if (!f) {
    f = make(FontFace.prototype); facesOf.set(r, f);
    const own = f[OF] = { family: unescaped(unquoted(r.style.getPropertyValue('font-family'))), src: r.style.getPropertyValue('src') };
    for (const [k, name, usual] of FACE_WORDS) own[k] = r.style.getPropertyValue(name) || usual;
    // Ranges of letters in the words of a browser.
    own.unicodeRange = own.unicodeRange.replace(/u\+([\da-f]*)(\?*)(?:-([\da-f]+))?/gi, (_, a, q, b) => { const hex = s => parseInt(s, 16).toString(16).toUpperCase(); return `U+${hex(a + q.replace(/\?/g, '0'))}${q || b ? '-' + hex(b ?? a + q.replace(/\?/g, 'F')) : ''}`; });
    f[MAKES] = r; f[WAIT] = 'unloaded'; f[STOP] = Promise.withResolvers(); f[STOP].promise.catch(() => {}); f[IN] = fileIn(own.src, r.parentStyleSheet ? baseOf(r.parentStyleSheet)[0] : '');
  }
  return f;
}
const rulesIn = function* (list) { for (const r of list) { if (r instanceof CSSFontFaceRule) yield r; else if (r instanceof CSSImportRule) { if (r.styleSheet) yield* rulesIn(r.styleSheet.cssRules); } else if (r instanceof CSSGroupingRule && !(r instanceof CSSStyleRule)) yield* rulesIn(r.cssRules); } };
function allFaces() { if (!('document' in G)) return [...fontSet[LISTS]]; const out = []; for (const s of [...document.styleSheets, ...document.adoptedStyleSheets]) if (!s.disabled) for (const r of rulesIn(s.cssRules)) out.push(faceOf(r)); return [...out, ...fontSet[LISTS]]; }

class FontFaceSet extends EventTarget {
  constructor() { refuse('Illegal constructor'); }
  get status() { lookAtFonts(true); return this[WAIT] ? 'loading' : 'loaded'; }
  // Nothing calls a script when a font is wanted, so it is looked up when somebody asks.
  get ready() { lookAtFonts(true); return this[STOP].promise; }
  get size() { return allFaces().length; }
  add(f) { if (!(f instanceof FontFace)) refuse('`add` takes a `FontFace`'); if (f[MAKES]) bad('that font belongs to a sheet', 'InvalidModificationError'); if (!this[LISTS].has(f)) { this[LISTS].add(f); hangFaces(); } return this; }
  delete(f) { const had = this[LISTS].delete(f); if (had) hangFaces(); return had; }
  clear() { if (this[LISTS].size) { this[LISTS].clear(); hangFaces(); } }
  has(f) { return allFaces().includes(f); }
  forEach(f, at) { for (const x of allFaces()) f.call(at, x, x, this); }
  values() { return allFaces().values(); }
  keys() { return allFaces().values(); }
  entries() { return allFaces().map(x => [x, x]).values(); }
  [Symbol.iterator]() { return allFaces().values(); }
  check(font, text = ' ') { return facesFor(font, text, false).every(f => f.status === 'loaded'); }
  load(font, text = ' ') { let list; try { list = facesFor(font, text, true); } catch (e) { return Promise.reject(e); } return Promise.all(list.map(f => f.load())); }
}
handlers(FontFaceSet.prototype, 'loading loadingdone loadingerror');
function facesFor(font, text, wanted) {
  const found = n.fontsFor(String(font), String(text), wanted);
  if (!found) bad(`\`${font}\` is no font`, 'SyntaxError');
  return found.length ? allFaces().filter(f => found.includes(f[OF].family.toLowerCase() + '\n' + f[IN])) : [];
}
const fontSet = make(FontFaceSet.prototype);
fontSet[LISTS] = new Set(); fontSet[WAIT] = false; fontSet[STOP] = Promise.withResolvers();
// `ready` waits until the page has said `load`, or until the first fonts that were asked for before that are there, as in Chromium.
let fontsHeld = true;
class FontFaceSetLoadEvent extends Event { constructor(type, o = {}) { super(type, o); this[OF].fontfaces = [...(o?.fontfaces ?? [])]; } get fontfaces() { return this[OF].fontfaces; } }

// After files came, and when somebody asks: whether fonts are still on their way.
function lookAtFonts(now) {
  const done = [];
  for (const f of wantsFont) { const s = n.fontState(f[IN], false); if (s) { wantsFont.delete(f); settleFace(f, s); done.push(f); } }
  const wait = wantsFont.size > 0 || n.fontsWaiting(now === true) > 0;
  if (fontsHeld && (!('document' in G) || full)) { fontsHeld = false; if (!wait && !fontSet[WAIT]) fontSet[STOP].resolve(fontSet); }
  if (wait === fontSet[WAIT]) return;
  fontSet[WAIT] = wait;
  if (wait) { if (!fontsHeld) fontSet[STOP] = Promise.withResolvers(); later(() => send(fontSet, trust(new FontFaceSetLoadEvent('loading')), false)); }
  else { fontsHeld = false; fontSet[STOP].resolve(fontSet); later(() => send(fontSet, trust(new FontFaceSetLoadEvent('loadingdone', { fontfaces: done.filter(f => f[WAIT] === 'loaded') })), false)); }
}
const fontClasses = { FontFace, FontFaceSet, FontFaceSetLoadEvent };
