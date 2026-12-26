// ── text that scripts light up ──

// Classes that few pages use hang on the window as something that makes all of them at the first look: `load` answers with an object that has them by name.
function lazily(load, names) {
  names = names.split(' ');
  const put = (k, v) => define(G, k, { value: v, writable: true, configurable: true }), take = k => { const all = load(); n.openly(Object.fromEntries(names.map(x => [x, all[x]]))); for (const x of names) if (!waits.has(x)) continue; else { waits.delete(x); put(x, all[x]); } return all[k]; }, waits = new Set(names);
  for (const k of names) n.pair(G, k, () => take(k), v => { waits.delete(k); put(k, v); }, true);
}
let glows = null;
const inGlow = () => glows ??= makeGlows();
lazily(inGlow, 'Highlight HighlightRegistry');
define(CSS, 'highlights', { get: () => inGlow().all, enumerable: true, configurable: true });
// A range may stand in a highlight, and then the page looks different when it moves.
const glowMoved = () => { if (glows) n.redraw(); };
// Tells the painter, right before the page is drawn.
function glowNow() { if (glows) n.glowNow(glows.list()); }
// later: n refuse listed tagged AbstractRange StaticRange compare sizeOf rectsIn document G WAIT define
function makeGlows() {
  const OF = Symbol(), ALL = Symbol(), redraw = () => n.redraw(), inTree = (a, b) => a.isConnected && b.isConnected && n.root(a, false) === n.root(b, false);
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
