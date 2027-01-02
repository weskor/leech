// ── the places all windows have been ──

// Every window has its own places, and the steps through them are counted for all windows that are in each other, as `history.length` and `back()` go by those.
// `S.tree` keeps them for all, also those of frames that are not there while the page is at another place. It is made by the page itself when something first asks.
const tree = () => S.tree ??= makeTree();
let mine = null;
const me = () => mine ??= tree().of(n.thisFrame()), at = () => { const w = me(); return w.all[w.at]; };
// later: FEW n G later
function makeTree() {
  // A window: `all` has its places and `at` which of them it shows. `blank` is one with the empty page it began with, which leaves no place behind.
  // `came` says how the page in it came there. The outermost has the `step` where all of them are.
  const all = new Map();
  // `turn` goes up with every change of the places or of which of them is shown, and `made` with every new one.
  let turn = 0, made = 0;
  // A page: the windows in it, and what those were when it was left (`old`), for when somebody comes back. Places with the same one need no other page.
  const page = () => ({ kids: [], old: null, origin: null, markup: null, mute: false });
  const place = (url, doc, step) => ({ url, state: null, doc, step, slot: {}, id: null, mark: undefined, rest: 'auto', scroll: null });
  const now = w => w.all[w.at];
  function add(id, up, opener = null) {
    const doc = up && now(up).doc;
    let w = doc?.old?.shift();
    if (w) { w.id = id; w.back = true; w.at = Math.max(0, w.all.findLastIndex(p => p.step <= up.top.step)); } else w = { id, up, all: [place(id === 0 ? n.address() : 'about:blank', page(), up ? now(up).step : 0)], at: 0, step: 0, goal: null, blank: id !== 0, back: false, came: null, began: null, loads: false, opener, closing: false, popup: false };
    w.top = up ? up.top : w; w.began ??= w.all[w.at];
    doc?.kids.push(w); all.set(id, w);
    return w;
  }
  add(0, null);
  // The windows in `w`, those of pages that were left as well.
  function walk(w, f) { f(w); for (const doc of new Set(w.all.map(p => p.doc))) for (const k of [...doc.kids, ...(doc.old ?? [])]) walk(k, f); }
  function shown(w, f) { if (all.get(w.id) !== w) return; f(w); for (const k of [...now(w).doc.kids]) shown(k, f); }
  function gone(w) { for (const k of now(w).doc.kids) gone(k); if (all.get(w.id) === w) all.delete(w.id); }
  // What lies ahead is no place any more once somebody goes another way. Those of `w` itself are the answer, other windows hear of theirs.
  function prune(w) {
    let own = [];
    walk(w.top, k => { const i = k.all.findIndex(p => p.step > w.top.step); if (i < 1) return; const l = k.all.splice(i); if (k === w) own = l; else if (all.get(k.id) === k && n.isAwake(k.id)) n.tellFrame(k.id, 'placesGone', l); });
    return own;
  }
  const steps = w => { const l = new Set([w.top.step]); walk(w.top, k => { for (const p of k.all) l.add(p.step); }); return [...l].sort((a, b) => a - b); };
  // A new place for `w`, behind the one it is at or instead of it. Answers with the places that are gone.
  function put(w, how, p) {
    const old = now(w);
    w.top.goal = null; turn++;
    if (how === 'replace') { p.step = old.step; p.slot = w.blank ? {} : old.slot; w.all[w.at] = p; return [old]; }
    made++;
    const l = prune(w);
    p.step = ++w.top.step; w.at = w.all.push(p) - 1;
    return l;
  }
  // Another page comes in `w`: `p` is its place.
  function enter(w, how, p, markup) {
    const old = now(w), back = how === 'traverse' || how === 'reload';
    if (back && !w.all.includes(p)) return false;
    old.doc.origin = n.origin(w.id);
    for (const k of old.doc.kids) gone(k);
    w.came = { how, from: w.blank ? null : old };
    if (how === 'traverse') { arrive(w, p); p.doc.old = [...p.doc.kids, ...(p.doc.old ?? [])]; p.doc.kids = []; w.at = w.all.indexOf(p); } else if (how === 'reload') { p.doc.kids = []; p.doc.old = null; } else put(w, how, p);
    p.doc.markup = markup; w.blank = false; w.began = p;
    return true;
  }
  // Where all of them are once `w` is at `p`.
  function arrive(w, p) { const top = w.top; turn++; top.step = top.goal ?? p.step; top.goal = null; }
  // Goes to a step: all windows whose place is another one there hear so, the outer ones first. The outermost can keep all of them from it.
  // hear so, the outer ones first. The outermost can keep all of them from it. `bound` says what a `sandbox` leaves to who asks: nothing outside of `w` but the outermost (1), or not that either (2).
  function go(w, step, user, bound = 0) {
    const top = w.top, turns = [];
    const look = k => { const p = k.all.findLast(p => p.step <= step), here = now(k); if (p && p !== here) { turns.push([k, p]); if (p.doc !== here.doc) return; } for (const x of here.doc.kids) look(x); };
    look(top);
    if (bound && turns.some(([k]) => { while (k.up && k !== w) k = k.up; return k !== w && bound > 1; })) return false;
    if (!turns.length) { top.step = step; turn++; return; }
    top.goal = step; let waits = false;
    for (const [k, p] of turns) if (all.get(k.id) === k) { const same = p.doc === now(k).doc; if (!same) waits = true; if (n.tellFrame(k.id, 'goesTo', p, user) === false && k === top) { top.goal = null; return 'off'; } if (top.goal === null && !same) return; }
    if (!waits) top.goal = null;
  }
  return {
    of: id => all.get(id), add, put, enter, go, page, place, now, arrive,
    // The nearest step at which `w` is at `p`.
    stepOf(w, p) { const here = w.top.goal ?? w.top.step, l = steps(w).filter(s => w.all.findLast(q => q.step <= s) === p); return l.findLast(s => s <= here) ?? l[0] ?? p.step; },
    drop(id) { const w = all.get(id); if (!w) return; turn++; if (w.up) { const l = now(w.up).doc.kids, k = l.indexOf(w); if (k >= 0) l.splice(k, 1); } gone(w); },
    length: w => steps(w).length,
    turn: () => turn, made: () => made,
    // For the host: where the page was at each of the steps, and at which of them it is.
    list() { const w = all.get(0), l = steps(w); return [l.findLastIndex(s => s <= w.top.step), ...l.map(s => (w.all.findLast(p => p.step <= s) ?? now(w)).url)]; },
    // By so many steps from where all of them are; what is beyond belongs to the host.
    by(w, k, user, bound) { later(() => { if (all.get(w.id) !== w) return; const l = steps(w), i = l.findLastIndex(s => s <= (w.top.goal ?? w.top.step)) + k; if (l[i] !== undefined) { if (go(w, l[i], user, bound) === false) n.say('error', 'a frame in a `sandbox` may not take the page around it elsewhere'); } else if (w.top.id === 0) n.go('', k < 0 ? 'back' : 'forward', String(k < 0 ? -i : i - l.length + 1)); }); },
    each(f) { for (const id of [...all.keys()]) f(id); },
    key: p => p.slot.key ??= G.crypto.randomUUID(), id: p => p.id ??= G.crypto.randomUUID(),
    // Whether a page in `w`, or in what is in it, wants somebody to be asked before it goes.
    asks(w) { let any = false; shown(w, k => { if (n.isAwake(k.id) && n.tellFrame(k.id, 'beforeLeave')) any = true; }); return any; },
  };
}
// The state of `history` at a place. It is kept as a copy that belongs to no frame, as those come and go, and is the same object as long as a page is there.
const statesHere = new WeakMap(), isOuter = () => n.thisFrame() === 0;
S.copy ??= v => structuredClone(v);
const toKeep = v => v === null || typeof v !== 'object' || isOuter() ? v : S.copy(v);
function stateOf(p) { const s = p.state; if (s === null || typeof s !== 'object' || isOuter()) return s; if (!statesHere.has(p)) statesHere.set(p, structuredClone(s)); return statesHere.get(p); }
// What the host hears of the places, when that is not what it heard last: whether there was a new one, which it is at, and their addresses, a line each.
let heardTurn = -1, heardMade = 0, heardAt = null;
function placesNow() {
  const t = S.tree;
  if (!t) { const a = n.address(); if (a === heardAt) return ''; heardAt = a; return '0\n0\n' + a; }
  if (t.turn() === heardTurn) return '';
  const cut = t.made() !== heardMade ? 1 : 0;
  heardTurn = t.turn(); heardMade = t.made();
  return cut + '\n' + t.list().join('\n');
}
const cameBy = () => ({ reload: 'reload', traverse: 'back_forward' })[mine?.came?.how] ?? 'navigate';
// Whether all of the page has loaded, as those around it know it for one without scripts.
const isWhole = () => full && !mine?.loads;
const bornAt = () => S.tree && me()?.began ? mine.began.url : document.URL;
const isGone = () => n.thisFrame() < 0;
// What a `sandbox` leaves to this window of going back and forth for others.
const boundBy = () => !n.isBarred('') ? 0 : n.isBarred('allow-top-navigation') ? 2 : 1;
const stillHere = () => { if (isGone()) bad('the page is gone', 'SecurityError'); };
class History {
  constructor(key) { if (key !== WAIT) refuse('Illegal constructor'); }
  get scrollRestoration() { stillHere(); return at().rest; }
  set scrollRestoration(v) { stillHere(); v = String(v); if (v === 'auto' || v === 'manual') at().rest = v; }
  get length() { stillHere(); return S.tree ? tree().length(me()) : 1; }
  get state() { stillHere(); return S.tree ? stateOf(at()) : null; }
  pushState(s, _, to) { if (arguments.length < 2) refuse(FEW); pushed('push', s, to); }
  replaceState(s, _, to) { if (arguments.length < 2) refuse(FEW); pushed('replace', s, to); }
  go(k = 0) { const w = this !== history && S.calls.get(this); if (w) return w.go(k); stillHere(); goBy(Math.trunc(k) || 0); }
  back() { History.prototype.go.call(this, -1); }
  forward() { History.prototype.go.call(this, 1); }
}
