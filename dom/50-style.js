// ── styles ──

// `style` of an element, and what `getComputedStyle` gives. The first is a node of Blood that reads and writes the attribute.
class CSSStyleDeclaration {
  get cssText() { return n.styleText(this); }
  set cssText(s) { n.setStyleText(this, String(s)); }
  get length() { return n.styleNames(this).length; }
  get parentRule() { return null; }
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
function getComputedStyle(at, pseudo) { if (!(at instanceof Element)) refuse('`getComputedStyle` takes an element'); const s = n.style(at, 2, pseudo ? String(pseudo).replace(/^:+/, '') : ''); s[OF] = at; return s; }

// ── sheets ──

class CSSRule { constructor(text, sheet) { this.cssText = text; this.parentStyleSheet = sheet; this.parentRule = null; } get type() { return this.cssText.startsWith('@media') ? 4 : this.cssText.startsWith('@import') ? 3 : this.cssText.startsWith('@font-face') ? 5 : this.cssText.startsWith('@') ? 7 : 1; } }
class CSSGroupingRule extends CSSRule { get cssRules() { const b = this.cssText.indexOf('{'); return ruleList(n.rules(this.cssText.slice(b + 1, this.cssText.lastIndexOf('}'))), this.parentStyleSheet); } get conditionText() { return this.cssText.slice(0, this.cssText.indexOf('{')).replace(/^@[\w-]+/, '').trim(); } }
class CSSMediaRule extends CSSGroupingRule { get media() { return { mediaText: this.conditionText }; } }
class CSSStyleRule extends CSSGroupingRule {
  get selectorText() { return this.cssText.slice(0, this.cssText.indexOf('{')).trim(); }
  get style() { if (!this[IN]) { const d = n.element('div', 0); d.setAttribute('style', this.cssText.slice(this.cssText.indexOf('{') + 1, this.cssText.lastIndexOf('}'))); this[IN] = d; } return styleOf(this[IN]); }
}
const ruleList = (list, sheet) => Object.assign(list.map(t => new (t[0] !== '@' ? CSSStyleRule : /^@media/i.test(t) ? CSSMediaRule : /^@(supports|container|layer|scope)/i.test(t) ? CSSGroupingRule : CSSRule)(t, sheet)), { item(k) { return this[k] ?? null; } });
class StyleSheet {}
class CSSStyleSheet extends StyleSheet {
  constructor(o) { super(); this[OF] = null; this[LISTS] = null; this[IN] = []; this[WAIT] = !!(o && o.disabled); this[MAKES] = ''; }
  get ownerNode() { return this[OF]; }
  get href() { return this[OF] && this[OF].localName === 'link' ? this[OF].href : null; }
  get type() { return 'text/css'; }
  get title() { return null; }
  get media() { return { mediaText: this[OF]?.getAttribute('media') ?? '' }; }
  get disabled() { return this[WAIT]; }
  set disabled(v) { this[WAIT] = !!v; write(this); }
  get cssRules() { if (!this[LISTS]) this[LISTS] = n.rules(this[OF] ? n.sheetText(this[OF]) : this[MAKES]); return ruleList(this[LISTS], this); }
  get rules() { return this.cssRules; }
  insertRule(text, at = 0) { const l = this.cssRules && this[LISTS]; if (at > l.length) bad('no such place', 'IndexSizeError'); const r = n.rules(String(text)); if (r.length !== 1) bad(`\`${text}\` is not a rule`, 'SyntaxError'); l.splice(at, 0, r[0]); write(this); return at; }
  deleteRule(at) { const l = this.cssRules && this[LISTS]; if (at >= l.length) bad('no such rule', 'IndexSizeError'); l.splice(at, 1); write(this); }
  addRule(sel, body, at) { this.insertRule(`${sel} { ${body} }`, at ?? this.cssRules.length); return -1; }
  removeRule(at = 0) { this.deleteRule(at); }
  replaceSync(text) { this[MAKES] = String(text); this[LISTS] = n.rules(this[MAKES]).filter(t => !/^@import/i.test(t)); write(this); }
  replace(text) { this.replaceSync(text); return Promise.resolve(this); }
}
// What rules were put in goes where the page is styled from, once all are in.
const unwritten = new Set();
function write(sheet) { if (!unwritten.size) n.owe(); unwritten.add(sheet); }
// `:invalid` goes by a mark, as only scripts can tell for a pattern.
function markFaults() { const look = r => { for (const x of n.find(r, '*')) { const s = n.shadowOf(x); if (s) look(s); if (n.canForm(x)) { const f = checks(x) && faultsOf(x); n.setBit(x, 1024, f && FAULTS.some(k => f[k])); n.setBit(x, 4096, true); } } }; if (n.wantsFaults()) look(document); }
function writeSheets() { markFaults(); for (const s of unwritten) { const text = s[WAIT] ? '' : (s[LISTS] || []).join('\n'); if (s[OF]) { if (s[OF].localName === 'style') n.setValue(s[OF], text); else n.missing('changing a sheet of a `<link>`'); } else { s[MAKES] = (s[LISTS] || []).join('\n'); for (const r of s[IN]) putAdopted(r); } } unwritten.clear(); }
const adopted = new WeakMap(), adoptedFor = r => adopted.get(r) || (adopted.set(r, watchedList(r, [])), adopted.get(r));
const watchedList = (r, list) => new Proxy(list, { set(t, k, v) { t[k] = v; if (k !== 'length') { v[IN].includes(r) || v[IN].push(r); } putAdopted(r, t); return true; }, deleteProperty(t, k) { delete t[k]; putAdopted(r, t); return true; } });
function adopt(r, list) { list = [...list]; for (const s of list) { if (!(s instanceof CSSStyleSheet)) refuse('`adoptedStyleSheets` takes sheets'); if (!s[IN].includes(r)) s[IN].push(r); } const t = watchedList(r, list); adopted.set(r, t); putAdopted(r, list); }
function putAdopted(r, list = adoptedFor(r)) { n.adopt(r, [...list].filter(s => s && !s[WAIT]).map(s => s[LISTS] ? s[LISTS].join('\n') : s[MAKES]).join('\n')); }
const sheets = new WeakMap();
function sheetOf(at) { const key = at.textContent; let s = sheets.get(at); if (!s || s[MAKES] !== key) { s = new CSSStyleSheet(); s[OF] = at; s[MAKES] = key; sheets.set(at, s); } return s; }
const sheetsIn = r => { const l = n.find(r, 'style, link[rel~=stylesheet i]').map(x => x.sheet).filter(Boolean); return Object.assign(l, { item: k => l[k] ?? null }); };

const CSS = { escape(s) { return String(s).replace(/[\0-\x1f\x7f]|^-?\d|^-$|[^\w\x80-\uffff-]/g, (c, i) => c === '\0' ? '\ufffd' : /[\0-\x1f\x7f]/.test(c) ? `\\${c.charCodeAt(0).toString(16)} ` : /\d/.test(c) ? `${c.length > 1 ? '-' : ''}\\3${c.at(-1)} ` : `\\${c}`); }, supports(a, b) { return b === undefined ? n.supports(String(a)) : n.valid(String(a), String(b)); }, registerProperty(o) { n.missing('`CSS.registerProperty`'); } };
define(CSS, Symbol.toStringTag, { value: 'CSS', configurable: true });

class MediaQueryList extends EventTarget {
  constructor(key, media) { if (key !== WAIT) refuse('Illegal constructor'); super(); this.media = media; this[OF] = n.media(media); }
  get matches() { return n.media(this.media); }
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
