// ── styles ──

// `style` of an element, and what `getComputedStyle` gives. The first is a node of Blood that reads and writes the attribute.
class CSSStyleDeclaration {
  get cssText() { return n.styleText(this); }
  set cssText(s) { n.setStyleText(this, String(s)); }
  get length() { return n.styleNames(this).length; }
  get parentRule() { return this[OF]?.[MAKES] ?? null; }
  item(k) { return n.styleNames(this)[k >>> 0] ?? ''; }
  getPropertyValue(k) { return n.styleGet(this, cased(k)); }
  getPropertyPriority(k) { return n.styleLoud(this, cased(k)); }
  setProperty(k, v, loud = '') { n.styleSet(this, cased(k), v == null ? '' : String(v), String(loud).toLowerCase() === 'important'); }
  removeProperty(k) { k = cased(k); const old = n.styleGet(this, k); n.styleSet(this, k, '', false); return old; }
  [Symbol.iterator]() { return n.styleNames(this).values(); }
}
listed(CSSStyleDeclaration);
const cased = k => { k = String(k); return k.startsWith('--') ? k : k.toLowerCase(); };
n.styleProps(CSSStyleDeclaration.prototype);
for (let i = 0; i < 40; i++) define(CSSStyleDeclaration.prototype, i, { get() { return n.styleNames(this)[i]; }, configurable: true });
const styleOf = at => { const all = at[LISTS] || (at[LISTS] = make(null)); if (!all.style) { all.style = n.style(at, 1, ''); all.style[OF] = at; } return all.style; };
function getComputedStyle(at, pseudo) { if (!(at instanceof Element)) refuse('`getComputedStyle` takes an element'); const p = pseudo === null || pseudo === undefined ? '' : String(pseudo), s = p[0] !== ':' ? n.style(at, 2, '') : PSEUDO.test(p) ? n.style(at, 2, p.replace(/^:+/, '').toLowerCase()) : n.style(n.element('cssrule', 0), 2, ''); s[OF] = at; return s; }
const PSEUDO = /^(::?(before|after|first-letter|first-line)|::(marker|placeholder|backdrop|selection|file-selector-button|checkmark|picker-icon|details-content|target-text|spelling-error|grammar-error|cue|view-transition|-webkit-[a-z-]+|picker\(\s*select\s*\)|(highlight|view-transition-(group|image-pair|old|new))\(\s*-?[a-z_][\w-]*\s*\)))$/i;

const CSS = { escape(s) { return String(s).replace(/[\0-\x1f\x7f]|^-?\d|^-$|[^\w\x80-\uffff-]/g, (c, i) => c === '\0' ? '\ufffd' : /[\0-\x1f\x7f]/.test(c) ? `\\${c.charCodeAt(0).toString(16)} ` : /\d/.test(c) ? `${c.length > 1 ? '-' : ''}\\3${c.at(-1)} ` : `\\${c}`); }, supports(a, b) { return b === undefined ? n.supports(String(a)) : n.valid(String(a), String(b)); }, registerProperty(o) { n.missing('`CSS.registerProperty`'); } };
define(CSS, Symbol.toStringTag, { value: 'CSS', configurable: true });

class MediaQueryList extends EventTarget {
  constructor(key, media) { if (key !== WAIT) refuse('Illegal constructor'); super(); this.media = media.trim(); this[OF] = this.matches; }
  get matches() { return this.media === '' || n.media(this.media); }
  addListener(f) { this.addEventListener('change', f); }
  removeListener(f) { this.removeEventListener('change', f); }
}
handlers(MediaQueryList.prototype, ['change']);
let medias = [];
function matchMedia(q) { const m = new MediaQueryList(WAIT, String(q)); medias.push(new WeakRef(m)); return m; }
function resized() { fire(G, 'resize'); medias = medias.filter(r => r.deref()); for (const r of medias) { const m = r.deref(), now = m.matches; if (now !== m[OF]) { m[OF] = now; fire(m, 'change', { media: m.media, matches: now }, kinds.MediaQueryListEvent); } } }

// Everything that moves has got where it was going, as on the page that is drawn.
class KeyframeEffect { constructor(target, frames, o) { this.target = target; this[OF] = frames; this[IN] = typeof o === 'number' ? { duration: o } : o || {}; } getKeyframes() { return []; } getTiming() { return this[IN]; } getComputedTiming() { return { ...this[IN], progress: 1 }; } }
class Animation extends EventTarget {
  constructor(effect) {
    super(); this.effect = effect; this.id = ''; this.playState = 'running'; this.currentTime = 0; this.playbackRate = 1; this.startTime = n.clock();
    const o = effect ? effect[IN] : {};
    this.finished = new Promise((ok, no) => { this[WAIT] = [ok, no]; }); this.finished.catch(() => {}); this.ready = Promise.resolve(this);
    if (o.iterations !== Infinity) later(() => this.finish());
  }
  finish() { if (this.playState === 'finished' || this.playState === 'idle') return; this.playState = 'finished'; const o = this.effect ? this.effect[IN] : {}; this.currentTime = (+o.duration || 0) * (o.iterations ?? 1) + (+o.delay || 0); if ((o.fill === 'forwards' || o.fill === 'both') && this.effect) this.commitStyles(); this[WAIT][0](this); fire(this, 'finish'); }
  commitStyles() { const f = this.effect[OF], last = Array.isArray(f) ? f.at(-1) : f && Object.fromEntries(Object.entries(f).map(([k, v]) => [k, Array.isArray(v) ? v.at(-1) : v])); if (last && this.effect.target.style) for (const [k, v] of Object.entries(last)) if (!['offset', 'easing', 'composite'].includes(k)) this.effect.target.style.setProperty(k.startsWith('--') ? k : kebab(k), v); }
  cancel() { if (this.playState === 'idle' || this.playState === 'finished') { this.playState = 'idle'; return; } this.playState = 'idle'; this[WAIT][1](new DOMException('it was cancelled', 'AbortError')); fire(this, 'cancel'); }
  play() {} pause() { this.playState = 'paused'; } reverse() {} persist() {} updatePlaybackRate() {}
}
handlers(Animation.prototype, ['finish', 'cancel', 'remove']);
const fontSet = Object.assign(new EventTarget(), { ready: null, status: 'loaded', size: 0, check: () => true, load: () => Promise.resolve([]), add(f) { n.missing('`document.fonts.add`'); return this; }, delete: () => false, has: () => false, forEach() {}, [Symbol.iterator]: () => [].values() });
fontSet.ready = Promise.resolve(fontSet);
