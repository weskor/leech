// ── text that scripts light up ──

// Classes that few pages use hang on the window as something that makes all of them at the first look: `load` answers with an object that has them by name.
function lazily(load, names) {
  names = names.split(' ');
  const put = (k, v) => define(G, k, { value: v, writable: true, configurable: true }), take = k => { const all = load(); n.openly(Object.fromEntries(names.map(x => [x, all[x]]))); for (const x of names) if (!waits.has(x)) continue; else { waits.delete(x); put(x, all[x]); } return all[k]; }, waits = new Set(names);
  for (const k of names) n.pair(G, k, () => take(k), function (v) { if (setOn(this, k, v, false)) waits.delete(k); }, true);
}
let glows = null;
const inGlow = () => glows ??= makeGlows();
lazily(inGlow, 'Highlight HighlightRegistry');
define(CSS, 'highlights', { get: () => inGlow().all, enumerable: true, configurable: true });
// A range may stand in a highlight, and then the page looks different when it moves.
const glowMoved = () => { if (glows) n.redraw(); };
// What the address points at by its words, as in `#:~:text=some%20words`: `aimWords` as it was written, `aimRanges` where that is on the page.
let aimWords = '', aimSaid = '', aimRanges = [], aimShone = false;
// An address without that part, which no script gets to see. What it says is kept for `toPlace`.
function withoutWords(to) {
  const at = to.indexOf('#'), k = at < 0 ? -1 : to.indexOf(':~:', at);
  if (k < 0) { aimWords = ''; return to; }
  aimWords = to.slice(k + 3);
  return to.slice(0, k);
}
// Lights those words up and brings the first of them into sight. Answers whether any are there.
function toWords() {
  const said = aimSaid = aimWords;
  aimWords = '';
  if (aimRanges.length) { aimRanges = []; n.redraw(); }
  if (!said || !document.body) return false;
  aimRanges = findWords(said);
  if (!aimRanges.length) return false;
  for (const r of aimRanges) openAround(r.startContainer);
  const at = aimRanges[0].startContainer.parentElement;
  intoView(at, { block: 'center' });
  const b = aimRanges[0].getBoundingClientRect();
  if (b.top < 0 || b.bottom > G.innerHeight) G.scrollTo(G.scrollX, G.scrollY + b.top - (G.innerHeight - b.height) / 2);
  n.redraw();
  return true;
}
// Tells the painter, right before the page is drawn. What an address points at lies over what scripts light up.
function glowNow() {
  const list = glows ? glows.list() : [], aims = aimRanges.filter(r => !r.collapsed && r.startContainer.isConnected);
  if (aims.length) { list.push(null, aims.length); for (const r of aims) list.push(r.startContainer, r.startOffset, r.endContainer, r.endOffset); }
  if (glows || aims.length || aimShone) n.glowNow(list);
  aimShone = aims.length > 0;
}
let aimKept = null;
const inAims = () => aimKept ??= (() => { class FragmentDirective { constructor(key) { if (key !== WAIT) refuse('Illegal constructor'); } } return { FragmentDirective: tagged(FragmentDirective), one: new FragmentDirective(WAIT) }; })();
lazily(inAims, 'FragmentDirective');
define(Document.prototype, 'fragmentDirective', { get() { return inAims().one; }, enumerable: true, configurable: true });
// Where the words of `text=before-,first,last,-behind` are: whole words, in letters of either case, over the edges of inline elements but not of blocks.
// later: document getComputedStyle isUntilFound
function findWords(said) {
  const plain = s => s.replace(/\s+/g, ' ').trim().toLowerCase(), asked = [], out = [];
  for (const one of said.split('&')) {
    if (!one.startsWith('text=')) continue;
    try {
      const all = one.slice(5).split(',').map(s => [s, decodeURIComponent(s)]);
      const before = all[0][0].endsWith('-') ? plain(all.shift()[1].slice(0, -1)) : '', behind = all.at(-1)?.[0].startsWith('-') ? plain(all.pop()[1].slice(1)) : '';
      if (all.length < 1 || all.length > 2 || all.some(x => plain(x[1]) === '')) continue;
      asked.push([before, plain(all[0][1]), all[1] ? plain(all[1][1]) : '', behind]);
    } catch (_) {}
  }
  if (!asked.length) return out;
  // All text of the page in one, with a new line at the edge of every block, and for each letter where it is.
  const letters = [], nodes = [], places = [], over = new Set(['script', 'style', 'iframe', 'object', 'video', 'audio', 'textarea', 'select', 'canvas', 'template', 'noscript']);
  let last = '\n';
  const put = (c, x, i) => { letters.push(last = c); nodes.push(x); places.push(i); }, edge = () => { if (last !== '\n') put('\n', null, 0); };
  const read = x => {
    if (x.nodeType === 3) {
      const s = x.data;
      for (let i = 0; i < s.length; i++) {
        const c = s[i];
        if (/\s/.test(c)) { if (last !== ' ' && last !== '\n') put(' ', x, i); continue; }
        const low = c.toLowerCase();
        put(low.length === 1 ? low : c, x, i);
      }
      return;
    }
    if (x.nodeType !== 1 || over.has(x.localName)) return;
    if (x.localName === 'br') { if (last !== ' ' && last !== '\n') put(' ', x, 0); return; }
    const how = getComputedStyle(x).display, inline = how.startsWith('inline') || how === 'contents' || how.startsWith('ruby');
    if (how === 'none' && !isUntilFound(x.getAttribute('hidden'))) return;
    if (!inline) edge();
    for (let y = x.firstChild; y; y = y.nextSibling) read(y);
    if (!inline) edge();
  };
  read(document.body);
  const text = letters.join('');
  // Some scripts put nothing between their words, so any place will do there.
  const inWord = c => c !== undefined && /[\p{L}\p{N}\p{M}_]/u.test(c) && !/[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}\p{sc=Thai}\p{sc=Lao}\p{sc=Khmer}\p{sc=Myanmar}]/u.test(c);
  const edged = i => !(inWord(text[i - 1]) && inWord(text[i]));
  const next = (s, i) => { while ((i = text.indexOf(s, i)) >= 0) { if (edged(i) && edged(i + s.length)) return i; i++; } return -1; };
  const follows = (s, i) => { if (s === '') return true; while (text[i] === ' ' || text[i] === '\n') i++; return text.startsWith(s, i) && edged(i + s.length); };
  const leads = (s, i) => { if (s === '') return true; while (text[i - 1] === ' ' || text[i - 1] === '\n') i--; return i >= s.length && text.startsWith(s, i - s.length) && edged(i - s.length); };
  for (const [before, first, end, behind] of asked) {
    for (let i = 0; (i = next(first, i)) >= 0; i++) {
      if (!leads(before, i)) continue;
      let to = i + first.length;
      if (end) { do { to = next(end, to); if (to < 0) break; to += end.length; } while (!follows(behind, to)); if (to < 0) break; } else if (!follows(behind, to)) continue;
      const r = document.createRange();
      r.setStart(nodes[i], places[i]); r.setEnd(nodes[to - 1], places[to - 1] + 1);
      out.push(r);
      break;
    }
  }
  return out;
}
// later: n refuse listed tagged AbstractRange StaticRange compare sizeOf rectsIn document G WAIT define
function makeGlows() {
  const OF = Symbol(), ALL = Symbol(), redraw = () => n.redraw(), inTree = (a, b) => n.here(a) && n.here(b) && n.root(a, false) === n.root(b, false);
  const long = v => v | 0, KINDS = ['highlight', 'spelling-error', 'grammar-error'], only = r => r instanceof AbstractRange ? r : refuse('a highlight has ranges in it');
  // What a set and a map have in common for a script.
  const walks = (C, pairs) => {
    for (const k of ['entries', 'keys', 'values']) C.prototype[k] = { [k]() { return this[ALL][k](); } }[k];
    C.prototype[Symbol.iterator] = pairs ? C.prototype.entries : C.prototype.values;
    C.prototype.forEach = function forEach(f, self) { if (typeof f !== 'function') refuse('`forEach` takes a function'); for (const [k, v] of this[ALL].entries()) f.call(self, v, k, this); };
    listed(C); define(C.prototype, Symbol.iterator, { value: C.prototype[Symbol.iterator], writable: true, configurable: true }); return tagged(C);
  };
  class Highlight {
    constructor(...ranges) { this[ALL] = new Set(ranges.map(only)); this[OF] = { priority: 0, type: 'highlight' }; }
    get size() { return this[ALL].size; }
    get priority() { return this[OF].priority; } set priority(v) { this[OF].priority = long(v); redraw(); }
    get type() { return this[OF].type; } set type(v) { if (KINDS.includes(v = String(v))) { this[OF].type = v; redraw(); } }
    has(r) { return this[ALL].has(r); }
    add(r) { this[ALL].add(only(r)); redraw(); return this; }
    delete(r) { redraw(); return this[ALL].delete(r); }
    clear() { this[ALL].clear(); redraw(); }
  }
  class HighlightRegistry {
    constructor(key) { if (key !== WAIT) refuse('Illegal constructor'); this[ALL] = new Map(); }
    get size() { return this[ALL].size; }
    has(k) { return this[ALL].has(String(k)); }
    get(k) { return this[ALL].get(String(k)); }
    set(k, h) { if (!(h instanceof Highlight)) refuse('a highlight was expected'); k = String(k); this[ALL].set(k, h); redraw(); return this; }
    delete(k) { redraw(); return this[ALL].delete(String(k)); }
    clear() { this[ALL].clear(); redraw(); }
    // The highlights with text at a point, the topmost first.
    highlightsFromPoint(x, y, o) {
      if (arguments.length < 2 || !Number.isFinite(+x) || !Number.isFinite(+y)) refuse('a point takes two numbers');
      if (o !== undefined && o !== null && typeof o !== 'object') refuse('what goes with a point is an object');
      x = +x; y = +y;
      const hit = x < 0 || y < 0 || x > G.innerWidth || y > G.innerHeight ? null : document.elementFromPoint(x, y);
      if (!hit) return [];
      const open = [...o?.shadowRoots ?? []], out = [];
      for (const [, h] of sorted().reverse()) {
        const ranges = [...h].filter(r => { const at = n.root(r.startContainer, false); return stands(r) && (!n.isShadow(at) || open.includes(at)) && rectsIn(placed(r), true).some(b => x >= b.left && x < b.right && y >= b.top && y < b.bottom); });
        if (ranges.length) out.push({ highlight: h, ranges });
      }
      return out;
    }
  }
  walks(Highlight, false); walks(HighlightRegistry, true);
  const all = new HighlightRegistry(WAIT);
  const placed = r => ({ a: r.startContainer, i: r.startOffset, b: r.endContainer, j: r.endOffset });
  // A range that stays where it was put may stand nowhere by now, or the wrong way round.
  const stands = r => { const { a, i, b, j } = placed(r); return !r.collapsed && inTree(a, b) && (!(r instanceof StaticRange) || (i <= sizeOf(a) && j <= sizeOf(b) && compare(a, i, b, j) < 0)); };
  const sorted = () => [...all[ALL]].sort((a, b) => a[1].priority - b[1].priority);
  const list = () => { const out = []; for (const [k, h] of sorted()) { const l = [...h[ALL]].filter(stands); out.push(k, l.length); for (const r of l) out.push(r.startContainer, r.startOffset, r.endContainer, r.endOffset); } return out; };
  return { Highlight, HighlightRegistry, all, list };
}
