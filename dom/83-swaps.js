// ── view transitions ──

// The page goes over from what it was into what it is. Pictures, places and the tree of `::view-transition` are in `live_swap.blood`; this is what happens when.
let swaps = null;
const inSwaps = () => swaps ??= makeSwaps();
lazily(inSwaps, 'ViewTransition ViewTransitionTypeSet');
// The element of the tree a pseudo-element stands for, and what it is called. `swapped` says whether an element is such a part.
const swapped = el => el.localName[0] === ':';
function swapNode(s) { const m = /^(::view-transition(?:-group|-image-pair|-old|-new)?)(?:\(\s*(.*?)\s*\))?$/i.exec(s); return m && (m[1].length === 17) === (m[2] === undefined) ? n.swapNode(m[1].toLowerCase(), m[2] === undefined ? '' : unescaped(m[2])) : null; }
const swapText = el => { const k = el.getAttribute('id'); return k === null ? ':' + el.localName : `:${el.localName}(${CSS.escape(k)})`; };
// later: n refuse listed tagged define document later complain setTimeout clearTimeout DOMException motionOn swapped WAIT G
function makeSwaps() {
  const S = Symbol(), it = { now: null }, promise = () => { let ok, no; const p = new Promise((a, b) => { ok = a; no = b; }); return { p, ok, no }; };
  const fault = (text, name) => new DOMException(text, name), own = (x, C) => x instanceof C && x[S] ? x[S] : refuse(`this is no \`${C.name}\``);
  // The root carries what `:active-view-transition` and its types go by. Those with a name of the browser's own never count.
  const mark = t => { if (it.now === t && document.documentElement) n.setMarks(document.documentElement, ['\u0001', ...[...t.types].filter(x => !/^(none$|-ua-)/i.test(x)).map(x => '\u0001' + x)]); };
  class ViewTransitionTypeSet {
    constructor(k) { if (k !== WAIT) refuse('Illegal constructor'); }
    get size() { return own(this, ViewTransitionTypeSet).types.size; }
    has(v) { return own(this, ViewTransitionTypeSet).types.has(String(v)); }
    add(v) { const t = own(this, ViewTransitionTypeSet); t.types.add(String(v)); mark(t); return this; }
    delete(v) { const t = own(this, ViewTransitionTypeSet), had = t.types.delete(String(v)); mark(t); return had; }
    clear() { const t = own(this, ViewTransitionTypeSet); t.types.clear(); mark(t); }
    forEach(f, me) { for (const v of own(this, ViewTransitionTypeSet).types) f.call(me, v, v, this); }
    entries() { return own(this, ViewTransitionTypeSet).types.entries(); }
    values() { return own(this, ViewTransitionTypeSet).types.values(); }
  }
  for (const k of ['keys', Symbol.iterator]) define(ViewTransitionTypeSet.prototype, k, { value: ViewTransitionTypeSet.prototype.values, writable: true, configurable: true });
  class ViewTransition {
    constructor(k) { if (k !== WAIT) refuse('Illegal constructor'); }
    get ready() { return own(this, ViewTransition).ready.p; }
    get finished() { return own(this, ViewTransition).fin.p; }
    get updateCallbackDone() { return own(this, ViewTransition).done.p; }
    get types() { return own(this, ViewTransition).set; }
    get transitionRoot() { own(this, ViewTransition); return document.documentElement; }
    skipTransition() { const t = own(this, ViewTransition); if (t.phase !== 'over') skip(t, fault('the transition was skipped', 'AbortError')); }
    waitUntil(p) { const t = own(this, ViewTransition), x = Promise.resolve(p); t.waits.add(x); const off = () => t.waits.delete(x); x.then(off, off); }
  }
  for (const C of [ViewTransition, ViewTransitionTypeSet]) tagged(listed(C), C.name);
  function start(o) {
    let f = null, types = [];
    if (typeof o === 'function') f = o; else if (o !== undefined && o !== null) {
      if (typeof o !== 'object') refuse('`startViewTransition` takes a function');
      if (o.types !== undefined && o.types !== null) { if (typeof o.types !== 'object') refuse('`types` is a list'); types = [...o.types].map(String); }
      if (o.update !== undefined && o.update !== null) { if (typeof o.update !== 'function') refuse('`update` is a function'); f = o.update; }
    }
    const me = new ViewTransition(WAIT), t = me[S] = { me, f, phase: 'new', types: new Set(types), waits: new Set(), ready: promise(), fin: promise(), done: promise(), called: null, size: null, limit: 0 };
    t.set = new ViewTransitionTypeSet(WAIT); t.set[S] = t;
    if (it.now) skip(it.now, fault('another transition began', 'AbortError'));
    it.now = t; mark(t);
    return me;
  }
  // Calls what changes the page, once, whatever became of the transition by then.
  function change(t) {
    if (t.asked) return; t.asked = true;
    if (t.phase !== 'over') t.phase = 'changing';
    let p; try { p = Promise.resolve(t.f ? t.f.call(undefined) : undefined); } catch (e) { p = Promise.reject(e); }
    if (t.phase !== 'over') t.limit = setTimeout(() => { if (t.phase === 'changing') skip(t, fault('changing the page took too long', 'TimeoutError')); }, 4000);
    p.then(() => { t.called = [true]; t.done.ok(); if (t.phase === 'over') t.fin.ok(); else show(t); }, e => { t.called = [false, e]; t.done.no(e); if (t.phase === 'over') t.fin.no(e); else skip(t, e); });
  }
  function skip(t, why) {
    if (t.phase === 'over') return;
    if (t.phase === 'new' || t.phase === 'held') later(() => change(t));
    end(t); t.ready.no(why);
    if (t.called) t.called[0] ? t.fin.ok() : t.fin.no(t.called[1]);
  }
  function end(t) {
    t.phase = 'over'; clearTimeout(t.limit);
    if (it.now !== t) return;
    n.swapEnd(); it.now = null; if (document.documentElement) n.setMarks(document.documentElement, []);
  }
  const twice = name => fault(`two elements have \`view-transition-name: ${name}\``, 'InvalidStateError'), otherSize = t => { const s = n.windowSize(); return s[0] !== t.size[0] || s[1] !== t.size[1]; };
  function show(t) {
    if (otherSize(t)) { skip(t, fault('the window has another size now', 'InvalidStateError')); return; }
    const name = n.swapNew(); if (name !== undefined) { skip(t, twice(name)); return; }
    clearTimeout(t.limit); t.phase = 'shown'; n.settleMoves(); t.ready.ok();
  }
  // Something of it still moves, or will.
  const busy = t => t.waits.size > 0 || (motionOn()?.swapping() ?? false);
  // At the end of a frame, when all else is done.
  function frame() {
    const t = it.now; if (!t) return;
    if (t.phase === 'new') {
      t.size = n.windowSize(); const name = n.swapOld(); if (name !== undefined) { skip(t, twice(name)); return; }
      t.phase = 'held'; later(() => { if (t.phase === 'held') change(t); });
    } else if (t.phase === 'shown') {
      if (otherSize(t)) { skip(t, fault('the window has another size now', 'InvalidStateError')); return; }
      // It is still there when `finished` is told, and gone before anything else is.
      if (!busy(t)) { t.phase = 'ending'; later(() => { if (t.phase === 'ending') { end(t); t.fin.ok(); } }); return; }
      if (!n.swapFollow()) skip(t, fault('an element of it is not shown any more', 'InvalidStateError'));
      t.seen = n.seen();
    }
  }
  return { ViewTransition, ViewTransitionTypeSet, start, frame, get now() { return it.now?.me ?? null; },
    // While the page is being changed nothing of it is drawn anew.
    get held() { const p = it.now?.phase; return p === 'held' || p === 'changing'; },
    due() { const t = it.now; return !!t && (t.phase === 'new' || (t.phase === 'shown' && (t.seen !== n.seen() || !busy(t)))); } };
}
