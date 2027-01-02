// ── the window ──

class Window extends EventTarget { constructor() { refuse('Illegal constructor'); } }
handlers(Window.prototype, `${BOTH} ${WINDOWS}`);
n.lend(Window.prototype, classes.HTMLBodyElement.prototype); n.lend(HEARING, Window.prototype, true);
class Location { constructor(key) { if (key !== WAIT) refuse('Illegal constructor'); } }
const here = () => new URL(isGone() ? 'about:blank' : n.address());
const location = new Location(WAIT);
// Names start from the page of whoever calls.
const nearBy = (v, w) => { const base = w === n.thisFrame() || !n.isNear(w) ? document.baseURI : n.tellFrame(w, 'baseNow'), to = URL.parse(v, base)?.href; if (to === undefined) bad(`\`${v}\` is not an address`, 'SyntaxError'); return to; };
// Another window can send this one somewhere, and the page that comes hears that it was that one.
const by = w => w === n.thisFrame() || !n.isNear(w) ? undefined : { asker: w };
// Its own properties that nobody can replace, so that a script can trust what it reads there.
for (const k of [...PARTS.filter(k => k !== 'username' && k !== 'password'), 'href', 'origin']) define(location, k, { get() { return seenOrigin(here()[k]); }, set: k === 'origin' ? undefined : function (v) {
  v = String(v);
  if (k === 'href') { goTo(nearBy(v, n.firstFrame()), false, by(n.callingFrame())); return; }
  if (isGone()) return;
  const u = here(), was = u.href;
  if (k === 'protocol' && !/^[a-z][a-z\d+.-]*(:|$)/i.test(v)) bad(`\`${v}\` is no scheme`, 'SyntaxError');
  u[k] = v;
  if (k === 'protocol') { if (/^https?:$/.test(u.protocol)) goTo(u.href, false); return; }
  if (k !== 'hash') { goTo(u.href, false); return; }
  const to = u.hash !== '' ? u.href : was.includes('#') ? bareOf(was) + '#' : was;
  if (to !== was) goTo(to, false);
}, enumerable: true });
for (const [k, f] of [['assign', { assign(v) { if (!arguments.length) refuse('`assign` takes an address'); goTo(nearBy(String(v), n.firstFrame()), false, by(n.callingFrame())); } }], ['replace', { replace(v) { if (!arguments.length) refuse('`replace` takes an address'); goTo(nearBy(String(v), n.firstFrame()), true, by(n.callingFrame())); } }], ['reload', { reload() { reload(); } }], ['toString', { toString() { if (this !== location) refuse('this is no `Location`'); return here().href; } }]]) define(location, k, { value: f[k], enumerable: true });
define(location, 'valueOf', { value: Object.prototype.valueOf }); define(location, Symbol.toPrimitive, { value: undefined });
define(location, 'ancestorOrigins', { get() { const of = isGone() ? null : document; if (this[LISTS]?.[0] !== of) { const l = []; if (!isGone()) for (let w = n.thisFrame(); w !== n.topFrame(w);) { w = n.frameAround(w); l.push(seenOrigin(n.origin(w))); } this[LISTS] = [of, inBases().textsOf(l)]; } return this[LISTS][1]; }, enumerable: true });
const bareOf = s => s.replace(/#.*$/s, '');
// A place taken before the page was all there is no step of its own. `o` has more for `setOut`.
function goTo(to, instead, o) {
  // Nothing sets off from a page that is about to go.
  if (isGone() || leavings) return;
  if (o?.asker >= 0) o = { ref: n.tellFrame(o.asker, 'refersTo') };
  const from = n.address(), how = instead || (!isOuter() && me().blank) || (!o?.push && (to === from || (!isWhole() && !o?.sure && !o?.by && !isActing()))) ? 'replace' : 'push';
  // Another place on the same page needs no other page.
  if (/^javascript:/i.test(to)) { if (isOuter()) later(() => runAddress(to)); else travel(to, 'replace', '', null, o); return; }
  const same = o?.data === undefined && to.includes('#') && bareOf(to) === bareOf(from);
  let words = '';
  if (same) { to = withoutWords(to); words = aimWords; }
  if (o?.far && !same) { travel(to, o.sends === 'get' && how === 'replace' ? 'replace' : o.sends, o.body, o.kind, { ...o, instead: how === 'replace' }); return; }
  setOut({ how, url: to, same, go: same ? () => {
    settle(how, to, null, nav?.kept);
    fire(G, 'popstate', { state: null }, kinds.PopStateEvent);
    if (n.address() === to) { aimWords = words; toPlace(true); }
    if (to !== from) otherHash(from, to);
  } : () => travel(to, o?.post ? 'post' : how === 'push' ? 'get' : 'replace', o?.body ?? '', o?.kind ?? null, { ...o, instead: how === 'replace', mark: nav?.kept }), ...o });
}
let aimed = null;
function toPlace(scroll, still) {
  const id = here().hash.slice(1);
  if (aimed) { n.setBit(aimed, 32, false); aimed = null; }
  if (toWords()) return true;
  if (id === '') { if (scroll) G.scrollTo(0, 0); return true; }
  const named = s => document.getElementById(s) ?? n.find(document, 'a[name]').find(k => k.getAttribute('name') === s), plain = plus(id.replace(/\+/g, '%2B')), x = named(id) ?? named(plain);
  if (x) {
    aimed = x; n.setBit(x, 32, true);
    // The keys go on from there.
    if (!still) { openAround(x); x.scrollIntoView(); if (canFocus(x)) focusOn(x, false); else if (focused) focusOn(null); }
  } else if (scroll && plain.toLowerCase() === 'top') G.scrollTo(0, 0);
  return !!x;
}
class Storage {
  constructor(key) { if (key !== WAIT) refuse('Illegal constructor'); }
  get length() { return stores.get(this).size; }
  key(k) { if (!arguments.length) refuse('`key` takes a number'); return [...stores.get(this).keys()][k >>> 0] ?? null; }
  getItem(k) { if (!arguments.length) refuse('`getItem` takes a name'); return stores.get(this).get(`${k}`) ?? null; }
  setItem(k, v) { if (arguments.length < 2) refuse('`setItem` takes a name and a value'); keepAt(stores.get(this), `${k}`, `${v}`); }
  removeItem(k) { if (!arguments.length) refuse('`removeItem` takes a name'); keepAt(stores.get(this), `${k}`, null); }
  clear() { const all = stores.get(this); if (all.size) { all.clear(); tellKept(all, null, null, null); } }
}
const stores = new Map();
// `null` takes it away. The other windows that see the same hear of it.
function keepAt(all, k, v) { const was = all.get(k) ?? null; if (was === v) return; if (v === null) all.delete(k); else all.set(k, v); tellKept(all, k, was, v); }
function tellKept(all, ...what) { if (!S.tree || !n.heard('storage')) return; const own = n.thisFrame(); tree().each(id => { if (id !== own && n.isAwake(id) && n.origin(id) === n.origin()) n.tellFrame(id, 'keptElse', all, document.URL, ...what); }); }
function keptElse(all, url, key, oldValue, newValue) { for (const name of ['local', 'session']) if (S[name]?.get(shelfOf(name)) === all) later(() => fire(G, 'storage', { key, oldValue, newValue, url, storageArea: G[name + 'Storage'] }, kinds.StorageEvent)); }
// What is kept for as long as a window is open belongs to that window, with all frames in it.
const shelfOf = name => name === 'local' ? n.origin() : `${n.origin()} ${n.topFrame()}`;
// The windows of one origin have the same.
function storage(name) { const kept = S[name] ??= new Map(), who = shelfOf(name); if (!kept.has(who)) kept.set(who, new Map((name === 'local' && savedOf('local')) || [])); const all = kept.get(who), t = new Storage(WAIT); stores.set(t, all); const p = new Proxy(t, {
    get: (t, k) => typeof k === 'symbol' || k in t ? t[k] : all.get(k),
    set(t, k, v) { if (typeof k === 'symbol') return Reflect.set(t, k, v); keepAt(all, k, `${v}`); return true; },
    defineProperty(t, k, d) { if (typeof k === 'symbol') return Reflect.defineProperty(t, k, d); if ('get' in d || 'set' in d) return false; keepAt(all, k, `${d.value}`); return true; },
    has: (t, k) => k in t || all.has(k),
    deleteProperty(t, k) { if (typeof k === 'symbol') return Reflect.deleteProperty(t, k); keepAt(all, k, null); return true; },
    ownKeys: t => [...all.keys(), ...Object.getOwnPropertySymbols(t)],
    getOwnPropertyDescriptor: (t, k) => typeof k === 'symbol' ? Reflect.getOwnPropertyDescriptor(t, k) : all.has(k) ? { value: all.get(k), writable: true, enumerable: true, configurable: true } : undefined,
  }); stores.set(p, all); return p; }

// ── time ──

// What is due, by time and then by number.
// Frames are counted by themselves, so that calling off a timer never takes one of those.
let frameSerial = 0, idleSerial = 0;
let timers = [], first = 0, serial = 0, soon = [], frames = [], idle = [], deep = 0;
function timer(f, ms, again, args) {
  if (typeof f !== 'function') { const s = String(f); f = () => n.runScript(document.URL, s); }
  // Past what fits in 32 bits it starts again from the other end, as in browsers.
  ms = Math.max(0, ms | 0);
  // Those that make each other wait a little, so that there is an end to a turn.
  if (deep > 4 && ms < 4) ms = 4;
  const t = { id: ++serial, at: n.clock() + ms, ms, f, args, again, deep: deep + 1 };
  putTimer(t);
  return t.id;
}
// Those before `first` are done with.
// Whether a timer is due by now.
const isTimerDue = () => timers.length > first && timers[first].at <= n.clock() + 1;
function putTimer(t) { let k = timers.length; while (k > first && timers[k - 1].at > t.at) k--; if (k === timers.length) timers.push(t); else timers.splice(k, 0, t); }
// A function that a script took from one window and calls on another belongs to that other one: many take a clean `setTimeout` from a frame they put in and out.
S.calls ??= new WeakMap();
const callsOf = w => w === undefined || w === null || w === G ? undefined : S.calls.get(w);
function setTimeout(f, ms, ...args) { if (!arguments.length) refuse(FEW); const w = callsOf(this); return w ? w.timer(f, ms, false, args) : timer(f, ms, false, args); }
function setInterval(f, ms, ...args) { if (!arguments.length) refuse(FEW); const w = callsOf(this); return w ? w.timer(f, ms, true, args) : timer(f, ms, true, args); }
function clearTimeout(id) { const w = callsOf(this); if (w) w.untimed(id); else untimed(id); }
function clearInterval(id) { const w = callsOf(this); if (w) w.untimed(id); else untimed(id); }
function untimed(id) { const k = timers.findIndex(t => t?.id === id); if (k >= first) timers.splice(k, 1); else if (now && now.id === id) now.again = false; }
let now = null;
const later = f => { soon.push(f); };
function requestAnimationFrame(f) { const w = callsOf(this); if (w) return w.requestAnimationFrame(f); if (typeof f !== 'function') refuse('`requestAnimationFrame` takes a function'); frames.push({ id: ++frameSerial, f }); return frameSerial; }
// Those of the frame that is being made: one of them may still call off another.
let inFrame = [];
function cancelAnimationFrame(id) { const w = callsOf(this); if (w) return w.cancelAnimationFrame(id); frames = frames.filter(x => x.id !== id); for (const x of inFrame) if (x.id === id) x.f = null; }
class IdleDeadline {
  constructor(key, late) { if (key !== WAIT) refuse('Illegal constructor'); this[OF] = { late, end: n.clock() + 50 }; }
  get didTimeout() { return this[OF].late; }
  timeRemaining() { return this[OF].late ? 0 : Math.max(0, Math.min(this[OF].end, timers.length > first ? timers[first].at : Infinity, frames.length ? n.clock() + 16 : Infinity) - n.clock()); }
}
function requestIdleCallback(f, o) { const w = callsOf(this); if (w) return w.requestIdleCallback(f, o); if (typeof f !== 'function') refuse('`requestIdleCallback` takes a function'); const x = { id: ++idleSerial, f, late: false }; idle.push(x); if (o?.timeout > 0) setTimeout(() => { if (!idle.includes(x)) return; cancelIdleCallback(x.id); x.late = true; out(f, G, new IdleDeadline(WAIT, true)); }, o.timeout); return x.id; }
let idling = [];
function cancelIdleCallback(id) { idle = idle.filter(x => x.id !== id); for (const x of idling) if (x.id === id) x.gone = true; }
let looks = false;
// A frame of another origin that is out of sight gets no frames of its own, until it is seen. Its timers go on, and who looks for what comes in sight is told.
// The first one it does get, with all that belongs to it.
let idleAt = -1, isIdle = false, enclosed = null, framed = false;
function idles(seen) { if (!enclosed || !framed) return false; if (seen !== idleAt) { idleAt = seen; isIdle = n.isIdle(); } return isIdle; }
// What `<link rel=expect blocking=render>` waits for. No frame comes before all of it was read, and one comes right then.
let framesAwait = null;
// What it waits for, which is a place in this very page.
function expectedName(link) {
  const at = link.getAttribute('href') ?? '', k = at.indexOf('#');
  return k < 0 || (k > 0 && address(at).split('#')[0] !== location.href.split('#')[0]) ? null : at.slice(k + 1);
}
function seekExpected() {
  const l = n.find(document.head ?? document, 'link[rel~=expect i][blocking~=render i][href*="#"]').filter(x => (!x.media || matchMedia(x.media).matches) && expectedName(x) !== null);
  if (l.length) framesAwait = l;
}
function meetExpected(next) {
  for (const link of framesAwait) {
    if (!link.isConnected || !/(^|\s)expect(\s|$)/i.test(link.rel)) continue;
    let name = expectedName(link) ?? '';
    try { name = decodeURIComponent(name); } catch {}
    const to = document.getElementById(name) ?? document.getElementsByName(name)[0];
    if (name && (!to || (next && (to.compareDocumentPosition(next) & 20) !== 4))) return;
  }
  framesAwait = null;
  if (!next) return;
  // What the frame sees is what was read.
  const held = n.holdBack(next), l = inFrame = frames; frames = [];
  for (const x of l) if (x.f) out(x.f, G, n.clock());
  inFrame = [];
  checkpoint();
  n.giveBack(held);
}
function soonFrame() { looks = true; }
let underStale = false, shownLast = -1, lastFrame = -100, lastSeen = -1, revealed = false;

// Everything that is due now, and when there is something again: -1 for never.
let restful = 0;
// How much work, in milliseconds, one turn does at most while more keeps coming.
const TURN_MOST = 100;
function turn() {
  let left = 10000, run = 0;
  const t0 = n.clock();
  if (times && times.waits()) times.turned();
  meetActs();
  for (;;) {
    // A worker that has closed itself.
    if (leaving) { soon = []; timers = []; first = 0; frames = []; idle = []; return -1; }
    checkpoint();
    // Also those of scripts that are no modules, and on a page that has none.
    if (n.importsWait()) moreModules();
    if (soon.length) { const l = soon; soon = []; for (const f of l) { try { f(); } catch (e) { complain(e); } checkpoint(); } if (--left < 0) break;
      // One that keeps itself busy until something comes has to let the host bring it.
      if (soon.length && ((left < 10000 - 6 && n.toils()) || (n.clock() >= t0 + 8 && n.isAwaited()))) break;
      // And one that never comes to an end has to let time go by: dr.dk works out all its sizes again as soon as it has done so.
      if (soon.length && n.clock() >= t0 + TURN_MOST) break;
      // React does so once it has asked to go to another page, in steps too small for the clock.
      if (soon.length && left < 9800 && n.isLeft()) break;
      if (++run < 20) continue; }
    // Tasks that go on for ever leave room for what waits for the clock.
    run = 0;
    if (timers.length > first && timers[first].at <= t0) {
      const t = timers[first]; timers[first++] = null; if (first === timers.length) { timers = []; first = 0; } else if (first > 1000 && first * 2 > timers.length) { timers.splice(0, first); first = 0; } now = t; deep = t.deep;
      out(t.f, G, ...t.args);
      deep = 0; now = null;
      if (t.again) { t.at = n.clock() + Math.max(t.ms, t.deep > 4 ? 4 : 1); t.deep++; putTimer(t); }
      if (--left < 0) break;
      continue;
    }
    if (!soon.length) break;
  }
  // While a view transition has the page changed there are no frames.
  const held = !!swaps && swaps.held, near = n.neared(state === 'complete', selection.anchorNode, selection.focusNode, n.heard('contentvisibilityautostatechange')) ?? [];
  for (let k = 0; k < near.length; k += 2) if (n.heard('contentvisibilityautostatechange')) { const [x, skipped] = [near[k], near[k + 1]]; later(() => { if (x.isConnected) fire(x, 'contentvisibilityautostatechange', { bubbles: true, skipped }, kinds.ContentVisibilityAutoStateChangeEvent); }); }
  if (!autoDone && state !== 'loading' && n.focusAsks()) flushAutofocus();
  for (const x of n.shifted() ?? []) later(() => fire(x, 'scroll', { bubbles: x === document }));
  meetActs();
  const seen = n.seen(), swings = swingsAt(), reveals = !revealed && state !== 'loading' && n.heard('pagereveal'), wants = !held && !framesAwait && (frames.length > 0 || (slid && last.here) || reveals || stirs(t0) || (swings >= 0 && swings <= t0) || (swaps && swaps.due()) || (focused && seen !== lastSeen) || (lookers.size > 0 && (looks || seen !== lastSeen)));
  if (enclosed === null) { enclosed = n.isInner(); if (enclosed) lastFrame = Math.max(lastFrame, 0); }
  const far = wants && idles(seen);
  if (far && t0 >= lastFrame + 16) { lastFrame = t0; looks = false; lastSeen = seen; if (lookers.size) { n.remember(); for (const x of [...lookers]) x[NOW](); } }
  // The same sum as below, or by its rounding the frame is due and never comes.
  if (wants && !far && t0 >= lastFrame + 16) {
    lastFrame = t0; looks = false; lastSeen = seen; framed = true;
    // Also when the last frame showed something else than the one before. No frame comes for that alone, as in Chromium.
    if (slid || (underStale && last.here)) restOver();
    underStale = seen !== shownLast; shownLast = seen;
    if (reveals) { revealed = true; fire(G, 'pagereveal', {}, kinds.PageRevealEvent); }
    if (motion) motion.step(t0);
    if (swings >= 0) smil.step(t0);
    const l = inFrame = frames; frames = [];
    for (const x of l) if (x.f) out(x.f, G, t0);
    inFrame = [];
    if (motion) motion.again();
    if (focused) fixFocus();
    // Not in a frame right at the start, sooner than any browser has one: what is at hand may not be on the page yet.
    if (lookers.size && t0 < 16) looks = true; else if (lookers.size) { n.remember(); tellSizes(); for (const x of [...lookers]) x[NOW](); }
    if (swaps) { swaps.frame(); checkpoint(); }
  }
  // One that asks for the next waits a little, or no time would ever go by.
  if (idle.length && !soon.length && t0 >= restful) { restful = t0 + 4; const l = idling = idle; idle = []; for (const x of l) if (!x.gone) out(x.f, G, new IdleDeadline(WAIT, false)); }
  // What changed sets off, and gets its time.
  // What stands behind a script that has yet to come does not move before it did.
  if (state !== 'loading') n.settleMoves(); if (motion) { motion.calm(); for (let k = 0; k < 5 && motion.settle(); k++) checkpoint(); }
  if (soon.length) { const t = n.clock(); return t >= t0 + TURN_MOST ? t : t0; }
  let next = timers.length > first ? timers[first].at : -1;
  if (idle.length) next = next < 0 ? restful : Math.min(next, restful);
  const rests = far && isIdle;
  if (!rests && !(swaps && swaps.held) && !framesAwait && (frames.length || (!revealed && state !== 'loading' && n.heard('pagereveal')) || (lookers.size && looks) || (swaps && swaps.due()))) next = next < 0 ? lastFrame + 16 : Math.min(next, lastFrame + 16);
  const move = motion && !rests && !(swaps && swaps.held) ? motion.due() : -1;
  if (move >= 0) { const at = Math.max(move, lastFrame + 16); next = next < 0 ? at : Math.min(next, at); }
  const swing = held || rests ? -1 : swingsAt();
  if (swing >= 0) { const at = Math.max(swing, lastFrame + 16); next = next < 0 ? at : Math.min(next, at); }
  return next < 0 ? -1 : Math.max(next, t0);
}
// Animations in drawings. They start once the page is there, but what happens before that can be what one waits for.
const meetActs = () => { const acts = n.actsMark(); if (acts || smil) inSmil().look(acts); };
const swingsAt = () => full && smil ? smil.due() : -1;
function stirs(t) { if (!motion) return false; const at = motion.due(); return at >= 0 && at <= t; }

// ── scripts of the page ──

let imports = null, holds = 0, deferred = [], loaded = false;
const JS = /^((text|application)\/(x-)?(java|ecma)script|text\/(javascript1\.[0-5]|jscript|livescript))$/;
function kindOf(x) {
  const t = x.getAttribute('type');
  if (t === '') return 'classic';
  if (t === null) { const l = x.getAttribute('language'); return !l || JS.test('text/' + lowered(l)) ? 'classic' : null; }
  const k = lowered(t.replace(/^[ \t\n\f\r]+|[ \t\n\f\r]+$/g, ''));
  return k === 'module' || k === 'importmap' ? k : JS.test(k) ? 'classic' : null;
}
// Where its file is: a drawing says so by `href`.
const scriptAt = x => x.namespaceURI === SPACES[0] ? x.getAttribute('src') : x.getAttribute('href') ?? x.getAttribute('xlink:href') ?? (x.prefix && x.getAttribute('src'));
// `<script for=window event=onload>` is of old browsers, and what is for anything else than that never runs.
const isForNow = x => { const a = x.getAttribute('for'), b = x.getAttribute('event'), bare = s => lowered(s.replace(/^[ \t\n\f\r]+|[ \t\n\f\r]+$/g, '')); return a === null || b === null || (bare(a) === 'window' && /^onload(\(\))?$/.test(bare(b))); };
// What the scripts that wait for the end of the page were when the page was read up to them, as those before them can still change them.
const asRead = new Map();
// What came for a request belongs to whoever asked, and has an address; what `atHand` gives has none, and may be asked for again.
function runText(x, name, src, mine) { if (n.isBarred('allow-scripts')) return; const was = current, had = customs.size, held = holdsUp.has(x) && n.here(x) ? n.holdBack(x) : -1; if (held >= 0) tellRead(x); current = n.isShadow(n.root(x, false)) ? null : x; S.busy++; try { n.runScript(name, src, mine); } catch (e) { complain(e); } finally { S.busy--; const more = wroteAll(x, held); checkpoint(); current = was; if (held >= 0) readBehind(x, held, had, more); } }
// Its end: the page is there as a whole again, with elements of kinds that the script defined.
function readBehind(x, held, had, from) {
  if (from) writes = true;
  try { readOn(held, had); } finally { if (from) writes = false; }
  if (from) sourced = [...sourced.slice(0, sourced.indexOf(x) + 1), ...n.tagged(document, 'script').filter(y => from.compareDocumentPosition(y) & 4)];
}
// What hears of its `load` or `error` sees no more of the page than the script did, and writes right behind it as well.
let spot = null;
function fireBehind(x, kind) {
  if (!holdsUp.has(x) || !n.here(x)) { fire(x, kind); return; }
  const was = spot, had = customs.size, s = spot = { x, held: isHeard(kind) ? n.holdBack(x) : -1 };
  try { fire(x, kind); } finally { spot = was; if (s.held >= 0) readBehind(x, s.held, had, wroteAll(x, s.held)); }
}
function readOn(held, had) { nextRead = n.giveBack(held); if (customs.size > had) { let k = 0; for (const d of customs.values()) if (k++ >= had) wakeAll(d); checkpoint(); } }
// Who waits for changes hears of what is read, up to the next script that holds up the page, or to its end.
let nextRead = null;
function tellRead(x) {
  const from = nextRead;
  // It was told of up to here already, before it was known whether this one would run.
  const moved = from && !n.here(from);
  nextRead = null;
  if (!from || !watchers.some(w => w[IN].some(y => y.o.childList))) return;
  // A script took it off the page, with what it stood in: then only the script itself is known to be new.
  const l = n.readUpTo(moved ? x : from, x);
  for (const y of l) record(0, y.parentNode, [y], [], y.previousSibling, null, null, null);
  checkpoint();
  // Pages that ask before they let others run their scripts give those another type here.
  for (const y of l) if (asRead.has(y)) asRead.set(y, [kindOf(y), scriptAt(y), ownText(y)]);
}
function readTo(x) { if (!nextRead || !watchers.length) return; const held = n.holdBack(x); tellRead(x); nextRead = n.giveBack(held); }
let inline = 0;
// Where the reading of the page would be: the scripts that hold it up, and those with `async` behind one of them. Their files are fetched right away, but they run only once
// the page was read that far.
const holdsUp = new Set(), behindOf = new Map(), heldBack = new Map();
function whenRead(x, go) { const y = behindOf.get(x); if (!y || !holdsUp.has(y)) return go(); if (!heldBack.has(y)) heldBack.set(y, []); heldBack.get(y).push(go); }
// The page is not done before all that waited for it was looked at.
function readPast(x) { holdsUp.delete(x); const l = heldBack.get(x); if (l) { heldBack.delete(x); for (const go of l) if (go.atOnce) go(); holds++; later(() => { holds--; for (const go of l) if (!go.atOnce) go(); atEnd(); }); } }
// Those that scripts put on the page with `async` off, in their order: each waits for the ones before it.
const putThere = [];
function runPutThere() { while (putThere.length && putThere[0].go) putThere.shift().go(); if (putThere[0]?.module) moreModules(); }
// `integrity`: only the strongest kind of digest counts, and one of those has to be that of the file. What is no digest is passed by.
function isUnaltered(said, body) {
  let kind = 0, list = [];
  for (const w of (said ?? '').split(/[ \t\n\f\r]+/)) { const m = /^sha(256|384|512)-([\w+/=-]+)(\?.*)?$/i.exec(w); if (!m || +m[1] < kind) continue; if (+m[1] > kind) { kind = +m[1]; list = []; } list.push(m[2].replace(/-/g, '+').replace(/_/g, '/')); }
  if (!kind) return true;
  const got = btoa(String.fromCharCode(...new Uint8Array(n.digest(kind, typeof body === 'string' ? new TextEncoder().encode(body).buffer : new Uint8Array(body).buffer))));
  if (list.includes(got)) return true;
  console.error(`a file is not the one that \`integrity\` asks for: its digest is sha${kind}-${got}`);
  return false;
}
// Where the file of a script is. One that the page has before its `<base>` was read without that.
const scriptUrl = (x, src) => {
  const b = n.based() && standing?.has(x) ? n.find(document, 'base[href]')[0] : null;
  return b && x.compareDocumentPosition(b) & 4 ? URL.parse(writtenIn ? n.addressBy(src, writtenIn) : src, n.address())?.href ?? null : address(src);
};
// Runs a script, or has it fetched first. `next` goes on after it, when that has to wait. One with a file that a script put there (`apart`) never runs right away, also when the file is there.
function start(x, next, apart) {
  const read = asRead.get(x), src = read ? read[1] : scriptAt(x), own = read ? read[2] : ownText(x);
  let kind = read ? read[0] : kindOf(x), text = own;
  // The policy may still make it one of another kind.
  if (trusts && kind !== null && src === null) { text = trusts.scriptText(x, own); if (!read) kind = kindOf(x); }
  if (read) asRead.delete(x);
  // It is as one that a script made from then on.
  if (text === null) { n.setRan(x, true); return next && next(); }
  if (!n.ran(x) && (kind === null || (src === null && text === ''))) { if (!x.hasAttribute('async')) x[IN] ??= true; return next && next(); }
  if (n.isBarred('allow-scripts') || n.ran(x)) return next && next();
  n.setRan(x, true);
  if (kind === 'classic' && (x.hasAttribute('nomodule') || !isForNow(x))) return next && next();
  if (kind === 'importmap') { try { imports = JSON.parse(text); const o = [], add = (scope, m) => { for (const k of Object.keys(m ?? {})) if (k !== '') o.push(scope, k, typeof m[k] === 'string' ? m[k] : ''); }; add('', imports.imports); for (const k of Object.keys(imports.scopes ?? {})) if (k !== '') add(k, imports.scopes[k]); n.importMap(o); for (const k of Object.keys(imports.integrity ?? {})) { const a = address(k); if (a && typeof imports.integrity[k] === 'string') digests.set(a, digests.get(a) ?? imports.integrity[k]); } } catch (e) { complain(e); } return next && next(); }
  const gone = () => { fireBehind(x, 'error'); if (next) next(); };
  if (src === '' || (src !== null && scriptUrl(x, src) === null)) { later(() => fire(x, 'error')); return next && next(); }
  if (kind === 'module') {
    const name = src !== null ? scriptUrl(x, src) : `${n.address()}#module${++inline}`;
    if (src === null) try { n.addModule(name, '\n'.repeat(Math.max(0, n.line(x) - 1)) + text); } catch (e) { complain(e); return gone(); }
    holds++;
    if (src !== null && x.getAttribute('integrity')) digests.set(name, x.getAttribute('integrity'));
    const turn = apart && !x.hasAttribute('async') && x[IN] === false ? { module: true } : null;
    if (turn) putThere.push(turn);
    const go = () => runModule(name, ok => { holds--; if (src !== null || !ok) fire(x, ok ? 'load' : 'error'); if (next) next(); if (turn) runPutThere(); }, turn);
    if (apart) later(go); else go();
    return;
  }
  // As many lines before it as on the page, so that mistakes are said to be where they are.
  if (src === null) { runText(x, document.URL, '\n'.repeat(Math.max(0, n.line(x) - 1)) + text); return next && next(); }
  const url = scriptUrl(x, src);
  holds++;
  const spoken = x.getAttribute('charset') ?? '', done = (status, headers, body, from) => whenRead(x, () => { holds--; if (status === 0 || status >= 400 || (x.hasAttribute('integrity') && !isUnaltered(x.getAttribute('integrity'), body))) return gone(); runText(x, url, n.scriptText(body, headers ?? '', spoken) ?? body, from !== undefined); fireBehind(x, 'load'); if (next) next(); });
  if (!apart) return askFile('script', url, done, policyOf(x));
  const turn = !x.hasAttribute('async') && x[IN] === false ? { go: null } : null;
  if (turn) putThere.push(turn);
  let now = true;
  askFile('script', url, (...a) => { const go = turn ? runPutThere : () => done(...a); if (turn) turn.go = () => done(...a); if (now) later(go); else go(); }, policyOf(x));
  now = false;
}
// What the page is going to need is asked for as soon as it was read, all at once, and stays here until its turn.
const early = new Map();
function askEarly(kind, url, how) {
  if (!url || early.has(url) || !/^(https?|file):/.test(url) || (kind === 'module' && n.hasModule(url))) return;
  const e = { got: null, f: null };
  early.set(url, e);
  ask(kind, url, 'GET', '', null, (...a) => { if (e.f) e.f(...a); else e.got = a; }, undefined, how);
}
function askFile(kind, url, done, how) {
  const e = early.get(url);
  if (e) { early.delete(url); if (e.got) done(...e.got); else e.f = done; return; }
  const near = atHand(url);
  if (near) done(...near); else ask(kind, url, 'GET', '', null, done, undefined, how);
}
// Modules ask for each other: all are there before the first of them runs.
const asked = new Map(), digests = new Map();
// One that is no script is called by its type as well: `json`, 1 and the address.
const KINDS = {
  json: { fits: /^(?:(application|text)\/json|[!#$%&'*+.^`|~\w-]+\/[!#$%&'*+.^`|~\w-]+\+json)$/, read: s => JSON.parse(s) }, text: { fits: /^/, read: s => s },
  css: { fits: /^text\/css$/, read: s => { const c = new CSSStyleSheet(); c.replaceSync(s); return c; } },
};
function giveFile(name, kind, body) {
  let v;
  try { v = KINDS[kind].read(typeof body === 'string' ? body : new TextDecoder().decode(body)); } catch (e) { n.giveModule(name, e, true); return; }
  n.giveModule(name, v);
}
// Has a module fetched, once. `then` hears when it is there, or never will be.
function loadModule(url, then) {
  if (n.hasModule(url)) return then && then();
  if (asked.has(url)) { if (then) asked.get(url).push(then); return; }
  asked.set(url, then ? [then] : []);
  const cut = url.indexOf('\x01'), kind = cut < 0 ? '' : url.slice(0, cut);
  askFile('module', cut < 0 ? url : url.slice(cut + 1), (status, heads, body, from) => {
    // A host that says nothing of the type is taken at its word.
    const type = /^content-type:[ \t]*([^;\r\n]*)/im.exec(heads ?? '')?.[1].trim().toLowerCase();
    try { if (status === 0 || status >= 400 || (digests.has(url) && !isUnaltered(digests.get(url), body))) throw null; if (type && !(kind ? KINDS[kind].fits : JS).test(type)) { console.error(`${url.slice(cut + 1)} was asked for as ${kind || 'a script'} and is \`${type}\``); throw null; } if (kind) giveFile(url, kind, body); else n.addModule(url, body, from !== undefined); } catch (e) { if (e !== null) { if (hired && held) n.report(e); else complain(e); } n.missModule(url); }
    for (const f of asked.get(url).splice(0)) f();
    moreModules();
  });
}
function fetchModules() { for (const url of n.wantedModules()) loadModule(url); }
// While a module is at work nothing is written with `document.write`.
let modules = [], moduleRuns = false;
function moreModules() {
  fetchModules();
  let again = true;
  while (again) { again = false; for (const m of modules) { if (m[2] && putThere[0] !== m[2]) continue; let p; S.busy++; const was = moduleRuns; moduleRuns = true; try { p = n.runModule(m[0]); if (p) heedModule(p, m); } catch (e) { if (hired && held) n.report(e); else complain(e); p = undefined; } finally { S.busy--; checkpoint(); moduleRuns = was; } if (p === null) continue; drop(modules, m); if (m[2]) putThere.shift(); m[1](p ? !n.lacksFile(m[0]) : null); again = true; break; } }
  // Who gets an answer can ask for the next one at once, and what is there already comes by no other way.
  for (let any = true; any;) { any = false; S.busy++; try { any = n.answerImports(); } catch (e) { any = true; complain(e); } finally { S.busy--; checkpoint(); } fetchModules(); }
}
// It has run, also when it waits for something in the middle: what comes after it goes on. What went wrong is said to the page, and it is `error` only when a file is lost.
function heedModule(p, [name]) { const lost = n.lacksFile(name); p.then(undefined, e => { if (!lost) complain(e); }); }
function runModule(name, done, turn) { loadModule(name, () => { modules.push([name, done, turn]); moreModules(); }); }
// Those that stand on the page as it came: each has its turn, however it is moved about before that. Not known before `begin`, when all of them do.
let standing = null;
// One that a script put on the page.
// Those it wrote run right away, but for files and what comes after them: they go before all else that is still to be read.
let ahead = [];
// Those that run once the page was read, while it still is. One that a script writes with `defer` goes among them, by its place.
let atLast = null;
const isLast = x => { const k = kindOf(x); return !x.hasAttribute('async') && (k === 'module' || k === 'classic' && x.hasAttribute('src') && x.hasAttribute('defer')); };
function runLast(x) { const k = atLast.findIndex(y => x.compareDocumentPosition(y) & 4); atLast.splice(k < 0 ? atLast.length : k, 0, x); }
const isLate = x => x.hasAttribute('src') && !x.hasAttribute('async') && !x.hasAttribute('defer') && kindOf(x) === 'classic';
function runAhead(next) { const x = ahead.shift(); if (!x) return next(); const rest = ahead; ahead = []; holdsUp.add(x); whenStyled(x, () => start(x, () => { readPast(x); ahead = [...ahead, ...rest]; runAhead(next); })); }
function runWritten(x) { if (writes && opened === null && atLast && isLast(x)) { if (!n.ran(x)) runLast(x); return; } if (writes && opened === null && state === 'loading' && (ahead.length || isLate(x))) { if (!n.ran(x)) ahead.push(x); return; } if (opened !== null && !writes && !parsed.has(x)) return start(x, null, true); if (opened !== null) { if (writes && !waits.length && kindOf(x) === 'classic' && scriptAt(x) === null) return start(x, null, true); waits.push(x); if (waits.length > 1) waits.sort((a, b) => a.compareDocumentPosition(b) & 4 ? -1 : 1); runWaiting(); return; } if (state === 'loading' && !loaded && current === null && (standing === null || standing.has(x)) && !n.ran(x)) return; start(x, loaded ? null : () => later(atEnd), true); }

const files = new Map();
// Pictures and sheets say when they are there. The page itself asks the host for them.
// `added` is a sheet that a script put on the page: no script waits for that.
function watchFile(x, added = false) {
  const tag = x.localName;
  if (tag === 'img') { const l = decoding.get(x); if (l) for (const f of [...l]) f(); if (n.isInert(x)) return; }
  if (tag === 'link' && x.hasAttribute('disabled')) return;
  if (tag === 'link' && !/(^|\s)(stylesheet|preload|modulepreload|icon)(\s|$)/i.test(x.getAttribute('rel') ?? '')) return;
  // The `<image>` of a drawing says `load` and `error` too.
  const src = x.getAttribute(tag === 'img' ? 'src' : 'href') ?? (tag === 'image' ? x.getAttribute('xlink:href') : null);
  if (tag === 'image' && (!src || src[0] === '#')) return;
  if (tag === 'link' && x.hasAttribute('disabled')) { files.delete(x); return; }
  if (!src && !(tag === 'img' && (x.getAttribute('srcset') || (x.parentNode?.localName === 'picture' && x.currentSrc)))) { if (tag === 'img' && src === '' && n.homeOf(x) === document) { x[WAIT] = undefined; later(() => { if (x.getAttribute('src') === '' && !x[WAIT]) { x[WAIT] = 'error'; fire(x, 'error'); } }); } return; }
  x[WAIT] = undefined;
  if (tag === 'img' && (x.hasAttribute('srcset') || x.parentNode?.localName === 'picture')) n.takeDearer(x);
  if (tag === 'link' && !/(^|\s)stylesheet(\s|$)/i.test(x.getAttribute('rel'))) {
    // A picture that was fetched ahead is there for the lazy ones too; nobody else needs it before its turn.
    if (/preload/i.test(x.getAttribute('rel')) && lowered(x.getAttribute('as') ?? '') === 'image' && document.querySelector('img[loading=lazy i]')) n.askAhead(x);
    // A browser says so in a task of its own, while the page is still being read behind it: what stands further on may define the handler.
    if (state === 'loading' && opened === null && /preload/i.test(x.getAttribute('rel'))) aheadOfRead.push(x);
    else later(() => { x[WAIT] = 'load'; fire(x, 'load'); });
    return;
  }
  // One of another kind is never fetched, and says nothing.
  if (tag === 'link' && !/^\s*(text\/css)?\s*(;|$)/i.test(x.getAttribute('type') ?? '')) return;
  if (tag === 'link' && x.getAttribute('integrity')) n.missing('`integrity` on a sheet');
  files.set(x, added);
  soonFiles();
}
// A picture that is there already and is only put in another place does not load again. In a `<picture>` it does when that shows another file.
const pictured = new WeakMap();
function pictureCame(x) {
  if (x[WAIT]) { if (x.parentNode.localName !== 'picture') return; const now = x.currentSrc; if (pictured.get(x) === now) return; pictured.set(x, now); }
  watchFile(x);
}
// A picture beside a `<source>` that came or says something else may show another file.
function sourceCame(x) { const up = x.parentNode; if (up?.localName !== 'picture') return; for (const y of n.kidElements(up)) if (y.localName === 'img' && pictured.get(y) !== y.currentSrc) { pictured.set(y, y.currentSrc); watchFile(y); } }
const isSheet = x => { const t = x.getAttribute('type'); return !t || lowered(t) === 'text/css'; };
// A `<style>` says `load` as well, but not before the scripts that stand in front of it have run.
function styleCame(x) {
  if (!isSheet(x)) return;
  if (/@import/i.test(x.textContent)) { files.set(x, true); soonFiles(); return; }
  if (!n.heard('load') && state !== 'loading') return;
  const go = () => { if (isSheet(x)) fire(x, 'load'); };
  onceReached(x, () => later(go));
}
// Nothing says anything before the page was read up to it: the scripts in front of it have run by then, and one of them may be the one that listens.
function onceReached(x, go) {
  let before = null;
  if (holdsUp.size && n.here(x)) for (const y of holdsUp) if (y.compareDocumentPosition(x) & 4) before = y; else break;
  if (!before) go(); else { if (!heldBack.has(before)) heldBack.set(before, []); heldBack.get(before).push(go); }
}
// `<meta http-equiv=refresh>`: another page, or this one again, some seconds after this one was there.
// Only the first one of a page counts. `S.stray`: whether there are documents that have another address than the page.
let refreshing = null;
const obeyed = new WeakSet();
// `<meta name=referrer>`: by what policy the page tells who it is.
function referrerCame(x) { if (lowered(x.getAttribute('name') ?? '') === 'referrer' && n.root(x, false) === document) n.setReferrerPolicy(x.getAttribute('content') ?? '', true); }
function metaCame(x) {
  if (n.root(x, false) !== document) return;
  const how = lowered(x.getAttribute('http-equiv') ?? '');
  referrerCame(x);
  if (how === 'content-language') { const m = /^[ \t\n\f\r]*([^ \t\n\f\r,]+)[^,]*$/.exec(x.getAttribute('content') ?? ''); if (m) n.speak(lowered(m[1])); }
  if (how === 'content-security-policy' && !obeyed.has(x) && x.parentNode === document.head) { const s = x.getAttribute('content') ?? ''; if (s.trim()) { obeyed.add(x); const go = () => inTrust().enforce(s, asRead); go.atOnce = true; onceReached(x, go); } }
  if (how !== 'refresh' || refreshing || n.isBarred('allow-scripts')) return;
  const m = /^[ \t\n\f\r]*(?:(\d+)[\d.]*|\.[\d.]*)(?:$|(?=[ \t\n\f\r;,])[ \t\n\f\r]*[;,]?[ \t\n\f\r]*(.*)$)/s.exec(x.getAttribute('content') ?? '');
  if (!m) return;
  let to = m[2] ?? '';
  const named = /^url[ \t\n\f\r]*=[ \t\n\f\r]*/i.exec(to);
  if (named) to = to.slice(named[0].length);
  if (/^["']/.test(to)) { const end = to.indexOf(to[0], 1); to = to.slice(1, end < 0 ? undefined : end); }
  const url = to === '' ? n.address() : address(to);
  if (!url || /^javascript:/i.test(url)) return;
  refreshing = { url, wait: Math.min(+(m[1] ?? 0), 2147483) * 1000 };
  if (full) refresh();
}
function refresh() { const { url, wait } = refreshing; timer(() => { if (url === n.address()) reload(); else goTo(url, true); }, wait, false, []); }
// Many pictures at once need one look.
let asksFiles = false;
function soonFiles() { if (!asksFiles) { asksFiles = true; later(() => { asksFiles = false; lookAtFiles(); }); } }
// A picture that a script sets to the same lost file at every `error` would never let go. Asking for it again takes time in a browser, and so it does here.
const lostBefore = new WeakMap();
function lostAgain(x) {
  const to = `${x.getAttribute('src')} ${x.getAttribute('srcset')}`, was = lostBefore.get(x);
  lostBefore.set(x, to);
  if (was !== to) return false;
  setTimeout(() => { if (files.has(x) || `${x.getAttribute('src')} ${x.getAttribute('srcset')}` !== to) return; x[WAIT] = 'error'; coming.delete(x); fire(x, 'error'); atEnd(); }, 100);
  return true;
}
// What stands behind a script that holds up the page was not read yet, so it is not told that its file is there: its handler may use what that script makes.
function readFar(x, go) {
  const [y] = holdsUp;
  if (!y || !y.isConnected || !(y.compareDocumentPosition(x) & 4)) return go();
  coming.add(x); behindOf.set(x, y); whenRead(x, () => { coming.delete(x); readFar(x, go); atEnd(); });
}
function lookAtFiles() { films?.look(); for (const x of files.keys()) { const own = x.localName === 'style'; if ((x.localName === 'iframe' || x.localName === 'link') && !n.here(x)) { files.delete(x); continue; } const s = own ? waitsIn(sheetOf(x)) ? 0 : lacksImport(sheetOf(x)) ? 2 : 1 : n.fileState(x); if (s === 0 || (s === 1 && x.localName !== 'img' && x.localName !== 'image' && waitsIn(sheetOf(x)))) continue; files.delete(x); if (s !== 1 && x.localName === 'img' && lostAgain(x)) continue; if (x.localName === 'iframe' && S.tree) { const w = tree().of(n.frameOf(x)); if (w) w.loads = false; } x[WAIT] = s === 1 ? 'load' : 'error'; if (x.localName === 'link') n.sheetCame(); readFar(x, () => { coming.delete(x); if (x.localName === 'iframe') tellLoaded(x); else fire(x, x[WAIT]); }); } if (unstyled) unstyled(); atEnd(); }
// A script waits for the sheets that stand before it, and one that runs at the end for all of them.
let unstyled = null;
function whenStyled(x, go, early = null) {
  const holding = f => f.localName === 'link' && n.here(f) && (!x || f.compareDocumentPosition(x) & 4) && (!f.media || matchMedia(f.media).matches);
  const look = () => { for (const [f, added] of files) if ((!added || early?.has(f)) && holding(f)) return; unstyled = null; go(); };
  unstyled = look; look();
}
// Files come many at a time: one look for all of them.
let came = false;
const blobAtHand = url => { const near = atHand(url); return near[0] === 200 ? near[2] : null; };
function filesCame() { if (!came) { came = true; later(() => { came = false; lookAtFiles(); lookAtFonts(); }); } }

// Scripts look at when something of this happened to know whether it did, so it is never 0 after it.
function stamp(k) { stamps[k] = Math.max(n.clock(), .1); }
// Preloads that wait for the page to be read.
const aheadOfRead = [];
function setState(s) { state = s; stamp(s === 'complete' ? 'domComplete' : 'domInteractive'); fire(document, 'readystatechange'); if (s === 'interactive') for (const x of aheadOfRead.splice(0)) watchFile(x); }
// What is still to come of the page does so no more, and nobody hears that it is there.
function stopAll() {
  nav?.stop();
  xhrs?.stopSent();
  if (!loaded && state !== 'loading' && opened === null) { loaded = full = true; coming.clear(); files.clear(); later(() => { if (!isGone()) setState('complete'); }); }
  if (n.thisFrame() > 0) n.tellHolder(n.thisFrame(), 'frameStops');
}
// Only a page that has pictures when it is read waits for that, and no frame does.
let rested = true;
function atEnd() {
  if (loaded || state === 'loading' || opened !== null || holds > 0) return;
  // A picture that a script made holds it up as well, on the page or not.
  for (const x of coming) if ((n.here(x) || x.localName === 'img') && !isLazy(x) && n.homeOf(x) === document) return;
  for (const x of files.keys()) if ((n.here(x) || (x.localName === 'img' && n.homeOf(x) === document)) && !((x.localName === 'img' || x.localName === 'iframe') && x.getAttribute('loading') === 'lazy')) return;
  if (n.owesLooks()) return;
  // Pictures take their time in a browser: timers set at the end of the page, as those of jQuery for `$(…)`, run before `load`.
  // Whoever else asks meanwhile has to wait as well.
  if (!rested) { rested = true; holds++; setTimeout(() => setTimeout(() => { holds--; later(atEnd); })); return; }
  loaded = true;
  early.clear();
  // Whoever looks at the page saw it before this.
  later(() => { n.settleMoves(); scrollBack(); drawingsCame(); setState('complete'); stamp('loadEventStart'); send(G, trust(new Event('load')), false); stamp('loadEventEnd'); full = true; setTimeout(() => later(lookAtFonts)); n.isWhole(); if (n.thisFrame() > 0) n.tellHolder(n.thisFrame(), 'frameLoaded'); if (isGone()) return; fire(G, 'pageshow', { bubbles: true, cancelable: true, persisted: false }, kinds.PageTransitionEvent); if (refreshing) refresh(); });
}
// A drawing and its parts say `load` too, before the window does; only those that have it written are told.
function drawingsCame() { if (n.heard('load')) for (const x of n.find(document, 'svg[onload], svg [onload]')) if (x instanceof SVGElement && !/^(image|script|style)$/.test(x.localName)) fire(x, 'load'); }
// Somebody came back to this page, or had it read again: it stands where it was, unless it has moved by itself.
const comesBack = () => { if (isOuter() || !mine) return false; const p = mine.began; return (mine.came?.how === 'traverse' || mine.came?.how === 'reload') && p.rest === 'auto' && p.scroll !== null; };
function scrollBack() { if (comesBack() && n.scrollX() === 0 && n.scrollY() === 0) goWindow(...mine.began.scroll, 'instant'); }
// Those in shadows that are written in the page have their turn as well, where the shadow stands.
function writtenScripts() {
  let list = n.tagged(document, 'script').filter(x => !n.ran(x));
  // One in another one, as a drawing can have them, ends before it.
  if (list.some(x => x.parentNode.localName === 'script')) { const out = [], add = x => { for (const y of list) if (y.parentNode === x) add(y); out.push(x); }; for (const x of list) if (x.parentNode.localName !== 'script') add(x); list = out; }
  if (!n.shades()) return list;
  const ways = x => { const out = [x]; for (let r = n.root(x, false); n.isShadow(r); r = n.root(r.host, false)) out.unshift(r.host); return out; };
  const behind = (a, b) => { let k = 0; while (a[k] === b[k] && k + 1 < a.length && k + 1 < b.length) k++; return a[k] === b[k] ? b.length > a.length : !!(a[k].compareDocumentPosition(b[k]) & 4); };
  for (const s of n.shadesIn(document)) {
    const own = n.tagged(s, 'script').filter(x => !n.ran(x));
    if (!own.length) continue;
    const from = ways(s.host), k = list.findIndex(y => behind(from, ways(y)));
    list.splice(k < 0 ? list.length : k, 0, ...own);
  }
  return list;
}
// The page was read: its scripts run in the order they stand, those with `defer` and the modules after all others.
// Another page came in this window, which began with an empty one.
function beginAgain() {
  (document[IN] ||= {}).away = true; document = n.documentNode(); ownPlace(document); S.winRegs.set(document, ownRegistry); loaded = full = revealed = false; state = 'loading'; focused = aimed = null; opened = null; waits = []; cameEarly = []; refreshing = null; holdsUp.clear(); heldBack.clear();
  files.clear(); coming.clear(); unread.clear(); selection.removeAllRanges();
}
function begin(still) {
  if (n.documentNode() !== document) beginAgain();
  if (!isOuter() && S.tree) me();
  // Of a page in a frame some of that was told before anyone could hear it.
  writtenIn = n.charset();
  const parts = new Set([...cameEarly, ...n.takeCame(document), ...n.thisFrame() === 0 ? [] : n.find(document, 'img, image, link, meta[http-equiv], meta[name=referrer i], style, video, audio, details[open]')]);
  cameEarly = null;
  // Before anything is asked for.
  for (const x of parts) if (x.localName === 'meta') referrerCame(x);
  if (n.address().includes(':~:')) n.setAddress(withoutWords(n.address()));
  if (!still) for (const x of n.tagged(document, 'iframe')) unread.add(x);
  seeShades(document, true);
  if (n.isUnregistered()) unregisteredPage();
  // A page in a frame that had nothing to run was there before anyone looked into it.
  if (still) { loaded = full = true; state = 'complete'; standing = new Set(); for (const x of parts) if (x.localName === 'img') watchFile(x); else if (x.localName === 'meta') metaCame(x); else if (x.localName === 'iframe') frameCame(x); return; }
  const list = writtenScripts(), first = [], after = atLast = [], quick = [], before = [];
  standing = new Set(list); sourced = [...list];
  const keep = x => asRead.set(x, [kindOf(x), scriptAt(x), ownText(x)]);
  // Fonts a page asks for ahead of its sheets are there when its scripts measure text, as in browsers.
  for (const x of n.find(document, 'link[rel~=preload i][as=font i][href]')) n.fontState(n.fontFiles(`url(${quoted(x.getAttribute('href'))})`), true);

  for (const x of list) { const k = kindOf(x), far = scriptAt(x) !== null; if (x.namespaceURI !== SPACES[0] && k !== 'module') { first.push(x); continue; } if (k === 'module' ? x.hasAttribute('async') : k === 'classic' && far && x.hasAttribute('async')) { quick.push(x); before.push(first.length); } else if (k === 'module' || (k === 'classic' && far && x.hasAttribute('defer'))) after.push(x); else first.push(x); }
  after.forEach(keep); quick.forEach(keep);
  // Inline scripts that follow wait for sheets only, which come along with the file of an `async` one: a browser has read past them by then. Of two
  // files that are there the one that holds up the page goes first, so that is how far it was read (19 cases on random pages, 2 January 2027).
  quick.forEach((x, i) => { let k = before[i]; while (k < first.length && (scriptAt(first[k]) === null || first[k].hasAttribute('nomodule') || !isForNow(first[k]))) k++; if (k < first.length) k++; if (k) behindOf.set(x, first[k - 1]); });
  for (const x of first) holdsUp.add(x);
  for (const x of parts) if (x.localName === 'iframe') { if (!unread.has(x)) frameCame(x); } else if (x.localName === 'img' || (x.localName === 'image' && x instanceof SVGElement)) onceReached(x, () => watchFile(x)); else if (x.localName === 'details') detailsCame(x); else if (x.localName === 'meta') metaCame(x); else if (x.localName === 'style') styleCame(x); else if (x.localName === 'link') watchFile(x); else if (x instanceof HTMLMediaElement || x.localName === 'track') filmCame(x);
  // Where a module leads can only be said once the page has told its map.
  const ways = () => { for (const x of after) if (kindOf(x) === 'module' && x.hasAttribute('src')) { const url = scriptUrl(x, x.getAttribute('src')), s = x.getAttribute('integrity'); if (url && s) digests.set(url, s); if (url) loadModule(url); } }, mapped = first.some(x => kindOf(x) === 'importmap');
  if (!n.isBarred('allow-scripts')) {
    for (const x of n.find(document, 'script[src], link[rel~=modulepreload i][href], link[rel~=preload i][as=script i][href]')) { const link = x.localName === 'link', k = link ? /\bmodulepreload\b/i.test(x.getAttribute('rel')) ? 'module' : 'classic' : n.ran(x) || x.hasAttribute('nomodule') ? null : kindOf(x); if (k === 'module' || k === 'classic') askEarly(k === 'module' ? k : 'script', link ? address(x.getAttribute('href')) : scriptUrl(x, x.getAttribute('src')), policyOf(x)); }
    if (!mapped) ways();
  }
  if (!hired) for (const k of ['window', 'document', 'location', 'top']) define(G, k, { ...Object.getOwnPropertyDescriptor(G, k), configurable: false });
  if (!hired) { n.staysAs('window', G); n.staysAs('document', document); }
  const due = new Set(quick);
  for (const x of quick) { const done = () => { due.delete(x); atEnd(); }; if (kindOf(x) === 'module') whenRead(x, () => start(x, done)); else start(x, done); }
  // A frame starts when the scripts before it are done, as if the page were still being read.
  const inner = unread.size ? n.find(document, 'script, iframe').filter(x => x.localName === 'iframe' || first.includes(x)) : [];
  const framed = to => { while (inner.length && inner[0] !== to) { const x = inner.shift(); if (unread.delete(x) && n.here(x)) frameCame(x); } inner.shift(); if (!to) unread.clear(); };
  // Sheets that scripts put in while files of further scripts were still to be read: those are there before `DOMContentLoaded` in a browser.
  const midway = new Set();
  // One after the other without anything in between, as long as all is there.
  // Whether what a timer does that is due comes before `x`, the next script, as the page waits there: for a sheet behind the last script, or as an inline
  // one goes on where something was waited for before. One with a file that is there follows right away (15 cases on random pages, 2 January 2027).
  let last = null, waited = false;
  const sheetsOfRead = n.find(document, 'link[rel~=stylesheet i][href]');
  const lets = x => last && isTimerDue() && (sheetsOfRead.some(f => last.compareDocumentPosition(f) & 4 && f.compareDocumentPosition(x) & 4) || (scriptAt(x) === null && (waited ||= sheetsOfRead.some(f => f.compareDocumentPosition(last) & 4))));
  const run = (l, end) => {
    for (let more = true; more;) {
      more = false;
      let here = true;
      if (l === first && l.length && lets(l[0])) { last = null; holds++; setTimeout(() => later(() => { holds--; run(l, end); })); return; }
      const x = l.shift();
      if (l === first && x) { last = x; waited ||= scriptAt(x) !== null; }
      if (l === first) { framed(x); n.readsTo(x ?? null); if (framesAwait) meetExpected(x ?? null); }
      if (!x) return end();
      if (l === first && files.size && x.hasAttribute('src')) for (const [f, added] of files) if (added && f.localName === 'link') midway.add(f);
      if (dropped.has(x)) { readPast(x); more = true; continue; }
      whenStyled(l === after ? null : x, () => { if (l === first) readTo(x); start(x, () => { const pause = heldBack.get(x)?.some(go => !go.atOnce); readPast(x); runAhead(() => { if (pause) { holds++; later(() => later(() => { holds--; run(l, end); })); } else if (here) more = true; else run(l, end); }); }); });
      here = false;
    }
  };
  // A script with `async` whose file is there goes before `DOMContentLoaded`: between the last scripts of a page a browser finds time for it.
  const quickFirst = end => { if (!due.size) return end(); holds++; later(() => { holds--; end(); }); };
  seekExpected();
  const over = () => { framesAwait = null; atLast = null; tellRead(null); const turns = aheadOfRead.some(x => /^style$/i.test(x.getAttribute('as') ?? '')); setState('interactive'); rested = n.thisFrame() !== 0 || !n.find(document, 'img[src]').length; if (mapped) ways(); const go = () => run(after, () => quickFirst(() => { stamp('domContentLoadedEventStart'); fire(document, 'DOMContentLoaded', { bubbles: true }); stamp('domContentLoadedEventEnd'); aimWords ||= aimSaid; toPlace(false, comesBack()); if (!autoDone) later(() => { if (!autoDone) flushAutofocus(); }); later(() => lookAtFonts(true)); later(atEnd); })); // A sheet that came by `preload` and is put to use in its `load` is there before scripts and handlers that wait for the end of the page, as it was read long ago. WP Rocket does that with all sheets.
    // The end of the page is not looked for before that.
    if (turns || [...midway].some(f => files.has(f))) { holds++; later(() => whenStyled(null, () => { holds--; go(); }, midway)); } else go(); };
  // Timers that scripts set while the page is read, and that are due, run before its end: a browser finds time for them in between.
  run(first, () => { if (!isTimerDue()) return over(); holds++; setTimeout(() => later(() => { holds--; over(); })); });
}

// `window.find`: picks the next place behind the selection, or before it, that has this text. Only text that is shown counts, and none goes over the edge of a block.
function findText(what, exact, back, around) {
  if (what === '' || !document.body) return false;
  const same = t => (exact ? t : t.toLowerCase()).replace(/[\s\xa0]/g, ' '), runs = [], all = document.createTreeWalker(document.body, 4);
  let run = null, held = null;
  for (let t = all.nextNode(); t; t = all.nextNode()) {
    const up = t.parentElement; if (!up || /^(script|style|noscript|template|textarea|title)$/.test(up.localName) || !up.checkVisibility({ visibilityProperty: true })) continue;
    let b = up; while (b !== document.body && b.parentElement && getComputedStyle(b).display === 'inline') b = b.parentElement;
    if (b !== held) { held = b; run = { text: '', of: [] }; runs.push(run); }
    run.of.push([run.text.length, t]); run.text += same(t.data);
  }
  const need = same(what), hits = [];
  for (const { text, of } of runs) for (let k = text.indexOf(need); k >= 0; k = text.indexOf(need, k + 1)) {
    const place = (at, end) => { const [from, t] = of.findLast(o => end ? o[0] < at : o[0] <= at); return [t, at - from]; }, r = document.createRange();
    r.setStart(...place(k, false)); r.setEnd(...place(k + need.length, true)); hits.push(r);
  }
  const was = selection.rangeCount ? selection.getRangeAt(0) : null;
  let hit = !was ? hits.at(back ? -1 : 0) : back ? hits.findLast(r => r.compareBoundaryPoints(3, was) <= 0 && r.compareBoundaryPoints(1, was) <= 0 && r.compareBoundaryPoints(2, was) < 0) : hits.find(r => was.comparePoint(r.startContainer, r.startOffset) > 0 || (r.startContainer === was.endContainer && r.startOffset === was.endOffset));
  if (!hit && around) hit = hits.at(back ? -1 : 0);
  if (!hit) return false;
  selection.removeAllRanges(); selection.addRange(hit); hit.startContainer.parentElement.scrollIntoView({ block: 'nearest' });
  return true;
}

// ── what hangs on the window ──

class Navigator {
  get plugins() { return this[LISTS] ??= n.list([], PluginArray.prototype); }
  get mimeTypes() { return this[IN] ??= n.list([], MimeTypeArray.prototype); }
  sendBeacon(to, b = null) { if (!arguments.length) refuse('an address was expected'); if (!/^https?:/.test(address(String(to)) ?? '')) refuse(`\`${to}\` is no address of the web`); const q = new Request(to, { method: 'POST', body: b ?? '', keepalive: true, credentials: 'include' }), kind = (q.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase(); fetch(new Request(q, { mode: ['', 'text/plain', 'application/x-www-form-urlencoded', 'multipart/form-data'].includes(kind) ? 'no-cors' : 'cors' })).catch(() => {}); return true; }
  vibrate() { return false; }
  javaEnabled() { return false; }
  getGamepads() { return [null, null, null, null]; }
}
// Nothing is plugged in, so both are empty.
class PluginArray { item(k) { return this[k >>> 0] ?? null; } namedItem() { return null; } refresh() {} }
class MimeTypeArray { item(k) { return this[k >>> 0] ?? null; } namedItem() { return null; } }
for (const C of [PluginArray, MimeTypeArray]) { long(C); define(C.prototype, Symbol.iterator, { value: AP[Symbol.iterator], writable: true, configurable: true }); }
listed(Navigator);
for (const k of ['clipboard', 'permissions', 'locks', 'storage', 'userActivation', 'geolocation']) n.pair(Navigator.prototype, k, () => inKeepers()[k]);
for (const k of ['userAgentData', 'connection', 'mediaSession', 'credentials', 'mediaCapabilities']) n.pair(Navigator.prototype, k, () => inDevice()[k]);
const navigator = row(Navigator, { userAgent: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36 Fleam/0.1', appCodeName: 'Mozilla', appName: 'Netscape', appVersion: '5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36 Fleam/0.1', product: 'Gecko', productSub: '20030107', platform: 'Linux x86_64', vendor: '', vendorSub: '', language: 'en-US', languages: Object.freeze(['en-US', 'en']), onLine: true, cookieEnabled: true, hardwareConcurrency: 1, maxTouchPoints: 0, doNotTrack: null, webdriver: false, pdfViewerEnabled: false, deviceMemory: 8 });
n.slots(Navigator.prototype, Object.keys(navigator[OF]).join(' '));
class ScreenOrientation extends EventTarget {
  get type() { return G.innerWidth >= G.innerHeight ? 'landscape-primary' : 'portrait-primary'; }
  get angle() { return 0; }
  lock() { return Promise.reject(new DOMException('the screen cannot be turned here', 'NotSupportedError')); }
  unlock() {}
}
handlers(ScreenOrientation.prototype, 'change');
class Screen extends EventTarget {
  get width() { return n.screenSide(0); } get height() { return n.screenSide(1); } get availWidth() { return n.screenSide(0); } get availHeight() { return n.screenSide(1); }
  get colorDepth() { return 24; } get pixelDepth() { return 24; } get availLeft() { return 0; } get availTop() { return 0; }
  get orientation() { return this[OF] ??= make(ScreenOrientation.prototype); }
}
listed(Screen); listed(ScreenOrientation);
const screen = make(Screen.prototype);
const counts = new Map(), clocks = new Map(); let indent = '';
const say = (kind, list) => n.say(kind, indent + (list.length && typeof list[0] === 'string' && list[0].includes('%') ? filled(list) : list.map(v => n.show(v)).join(' ')));
function filled([s, ...rest]) { const t = s.replace(/%([sdifoOc%])/g, (all, k) => { if (k === '%') return '%'; if (!rest.length) return all; const v = rest.shift(); return k === 'c' ? '' : k === 's' ? (typeof v === 'object' ? n.show(v) : String(v)) : k === 'd' || k === 'i' ? String(Math.trunc(+v)) : k === 'f' ? String(+v) : n.show(v); }); return [t, ...rest.map(v => n.show(v))].join(' '); }
const console = { log: (...l) => say('log', l), info: (...l) => say('info', l), debug: (...l) => say('debug', l), warn: (...l) => say('warn', l), error: (...l) => say('error', l), dir: v => say('log', [v]), dirxml: (...l) => say('log', l), table: v => say('log', [v]), trace: (...l) => say('log', ['Trace:', ...l]), assert: (ok, ...l) => { if (!ok) say('error', ['Assertion failed:', ...l]); }, group: (...l) => { if (l.length) say('log', l); indent += '  '; }, groupCollapsed: (...l) => console.group(...l), groupEnd: () => { indent = indent.slice(2); }, count: (k = 'default') => { k = `${k}`; counts.set(k, (counts.get(k) ?? 0) + 1); say('log', [`${k}: ${counts.get(k)}`]); }, countReset: (k = 'default') => counts.delete(`${k}`), time: (k = 'default') => clocks.set(`${k}`, n.clock()), timeLog: (k = 'default') => { k = `${k}`; say('log', [`${k}: ${n.clock() - (clocks.get(k) ?? 0)} ms`]); }, timeEnd: (k = 'default') => { k = `${k}`; console.timeLog(k); clocks.delete(k); }, clear() {}, timeStamp() {}, profile() {}, profileEnd() {}, createTask: name => { if (`${name}` === '') refuse('a task needs a name'); return { run: f => f() }; } };

function Image(w, h) { if (!new.target) refuse('`Image` is made with `new`'); const x = n.element('img', 0); if (w !== undefined) x.width = w; if (h !== undefined) x.height = h; return x; }
function Option(text = '', value, chosen, now) { if (!new.target) refuse('`Option` is made with `new`'); const x = n.element('option', 0); if (text !== '') x.textContent = text; if (value !== undefined) x.setAttribute('value', value); if (chosen) x.setAttribute('selected', ''); n.leaveTicked(x, !!now); return x; }
function Audio(src) { if (!new.target) refuse('`Audio` is made with `new`'); const x = filmMade(n.element('audio', 0)); x.setAttribute('preload', 'auto'); if (src !== undefined) x.src = src; return x; }
for (const [C, of] of [[Image, 'Image'], [Option, 'Option'], [Audio, 'Audio']]) define(C, 'prototype', { value: classes[`HTML${of}Element`].prototype, writable: false });

for (const C of [DOMException, CharacterData, Text, Comment, DocumentType, DocumentFragment, ShadowRoot, Document, HTMLDocument, Element, HTMLElement, Node]) tagged(C);
for (const [name, C] of Object.entries(classes)) if (!Object.hasOwn(C.prototype, Symbol.toStringTag)) tagged(listed(C), name);
// In an `onclick` a function of the page called `remove` is not the method.
n.install(classes);
for (const C of [Element, Document, DocumentFragment, CharacterData, DocumentType]) { const o = make(null); for (const k of ['after', 'append', 'before', 'prepend', 'remove', 'replaceChildren', 'replaceWith', 'slot']) if (k === 'slot' ? C === Element : k in C.prototype) o[k] = true; define(C.prototype, Symbol.unscopables, { value: o, configurable: true }); }
const keepOwn = (...all) => { for (const C of [Node, Element, Document, DocumentFragment, Range, HTMLCanvasElement]) for (const [name, key] of all) if (Object.hasOwn(C.prototype, name)) define(C.prototype, key, { value: C.prototype[name] }); };
OWN_NAMES(keepOwn);
let document = n.documentNode();
S.winRegs.set(document, ownRegistry);
const history = new History(WAIT);
// Every class a page can reach says its own name.
const shown = {
  ...classes, ...kinds, DOMException, QuotaExceededError, HTMLDocument, XMLDocument, Window, Location, History, Storage, AbortController, AbortSignal, DOMImplementation, DOMParser, XMLSerializer, NodeFilter, TreeWalker, NodeIterator, AbstractRange, StaticRange, Range, Selection,
  DOMRect, DOMRectReadOnly, DOMRectList, DOMPoint, DOMPointReadOnly, ValidityState, FileList, CaretPosition, DataTransfer, DataTransferItem, DataTransferItemList, FormData, ElementInternals, CustomStateSet, CSSStyleDeclaration, ...sheetClasses, ...fontClasses, ...drawings, CSS, MediaQueryList,
  CustomElementRegistry, MutationObserver, MutationRecord, ResizeObserver, IntersectionObserver, URL, URLSearchParams, TextEncoder, TextDecoder, Blob, File, WebSocket, EventSource, MessagePort, MessageChannel, BroadcastChannel, Image, Option, Audio,
  WebKitMutationObserver: MutationObserver, Performance, Navigator, PluginArray, MimeTypeArray, Screen, ScreenOrientation, ResizeObserverEntry, ResizeObserverSize, IntersectionObserverEntry, Worker, SharedWorker, Crypto, IdleDeadline,
};
for (const [name, C] of Object.entries(shown)) if (typeof C === 'function' && C.prototype && !Object.hasOwn(C.prototype, Symbol.toStringTag)) tagged(C, name);
n.openly(shown);
n.hang(shown);
for (const [name, k] of [['SubtleCrypto', 1], ['CryptoKey', 2]]) define(G, name, { get() { const C = inSecret()[k]; n.openly({ C }); return C; }, set(v) { setOn(this, name, v, false); }, configurable: true });
// Scrolls the window, to a place or by so much.
function goWindow(x, y, how, by = false) {
  scrollWay(null, x, y, by, how);
  if (lookers.size) soonFrame();
}
define(G, 'self', { get: function self() { if (this !== undefined && this !== null && this !== G && !(this instanceof Window)) refuse('this is no window'); return this ?? G; }, set: function self(v) { define(this ?? G, 'self', { value: v, writable: true, enumerable: true, configurable: true }); }, enumerable: true, configurable: true });
n.hang({
  clientInformation: navigator, frames: G, history, navigator, screen, performance, crypto, console, customElements: ownRegistry, status: '', origin: '', originAgentCluster: true, isSecureContext: true, crossOriginIsolated: false, devicePixelRatio: 1, screenX: 0, screenY: 0, screenLeft: 0, screenTop: 0,
  setTimeout, setInterval, clearTimeout, clearInterval, requestAnimationFrame, cancelAnimationFrame, requestIdleCallback, cancelIdleCallback, structuredClone, createImageBitmap, fetch, getComputedStyle, matchMedia,
  getSelection: () => selection, find(what = '', exact = false, back = false, around = false) { return findText(`${what}`, !!exact, !!back, !!around); },
  atob: function atob(s) { if (!arguments.length) refuse('`atob` takes a text'); const b = n.fromBase64(`${s}`.replace(/[\t\n\f\r ]/g, '')); if (!b) bad('this is not base64', 'InvalidCharacterError'); let t = ''; for (const c of b) t += String.fromCharCode(c); return t; },
  btoa: function btoa(s) { if (!arguments.length) refuse('`btoa` takes a text'); s = `${s}`; const b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); if (c > 255) bad('a character that is not a byte', 'InvalidCharacterError'); b[i] = c; } return n.toBase64(b); },
  alert(s = '') { if (n.isBarred('allow-modals')) return; n.say('alert', String(s)); }, confirm(s = '') { if (n.isBarred('allow-modals')) return false; n.say('confirm', String(s)); return false; }, prompt(s = '') { if (n.isBarred('allow-modals')) return null; n.say('prompt', String(s)); return null; }, print() { n.say('print', ''); }, open(to = '', name = '_blank', wishes = '') { return openWindow(String(to), String(name), String(wishes), n.firstFrame()); }, close() { if (!isGone()) closeWindow(n.thisFrame()); }, stop() { stopAll(); }, focus() { if (n.thisFrame() > 0) takeKeys(); }, blur() {}, moveTo() {}, resizeTo() {},
  scrollTo(...to) { return moved(() => goWindow(...scrollGoal(to, n.scrollX(), n.scrollY()))); },
  moveBy() {}, resizeBy() {},
  scrollBy(...by) { return moved(() => { const [x, y, how] = scrollGoal(by, 0, 0); goWindow(n.scrollX() + x, n.scrollY() + y, how, true); }); },
  reportError(e) { if (!arguments.length) refuse('`reportError` takes what went wrong'); const w = callsOf(this); if (w) w.complain(e); else complain(e); }, postMessage(...list) { if (!list.length) refuse('`postMessage` takes a message'); post(n.thisFrame(), list, n.callingFrame()); },
}, true);
// A getter, as in browsers: some ask by it whether they run in one.
define(G, 'window', { get: () => G, enumerable: true, configurable: true });
G.scroll = G.scrollTo;
S.calls.set(G, { timer, untimed, requestAnimationFrame, cancelAnimationFrame, requestIdleCallback, fetch, matchMedia, structuredClone, complain });
hangFrames();
for (const [k, f] of [['innerWidth', () => n.windowSize()[0]], ['innerHeight', () => n.windowSize()[1]], ['outerWidth', () => n.windowSize()[0]], ['outerHeight', () => n.windowSize()[1]], ['scrollX', () => n.scrollX()], ['scrollY', () => n.scrollY()], ['pageXOffset', () => n.scrollX()], ['pageYOffset', () => n.scrollY()]]) define(G, k, { get: f, set(v) { setOn(this, k, v, true); }, enumerable: true, configurable: true });
// Nothing is zoomed, so it is the window.
class VisualViewport extends EventTarget {
  constructor(key) { if (key !== WAIT) refuse('Illegal constructor'); super(); }
  get width() { return G.innerWidth; }
  get height() { return G.innerHeight; }
  get scale() { return 1; }
  get offsetLeft() { return 0; }
  get offsetTop() { return 0; }
  get pageLeft() { return G.scrollX; }
  get pageTop() { return G.scrollY; }
}
handlers(VisualViewport.prototype, 'resize scroll scrollend');
G.VisualViewport = VisualViewport; define(G, 'VisualViewport', { enumerable: false }); tagged(VisualViewport);
const ownViewport = G.visualViewport = new VisualViewport(WAIT);
define(G, 'console', { enumerable: false }); Object.setPrototypeOf(console, {});
define(console, Symbol.toStringTag, { value: 'console', configurable: true });
define(G, 'document', { get: () => document, set: undefined, enumerable: true, configurable: true });
define(G, 'location', { get: () => location, set(v) { goTo(nearBy(String(v), n.firstFrame()), false, by(n.callingFrame())); }, enumerable: true, configurable: true });
const NAMES = n.names(EventTarget.prototype); define(NAMES, Symbol.toStringTag, { value: 'WindowProperties', configurable: true });
Object.setPrototypeOf(Window.prototype, NAMES);
Object.setPrototypeOf(G, Window.prototype);
n.settle(G, Window.prototype, NAMES, location); ownPlace(document); S.calls.set(history, { go: k => history.go(k) });
define(Window, Symbol.hasInstance, { value: x => x === G });
tagged(Window); tagged(Location); tagged(History); tagged(Storage);
for (const k of ['local', 'session']) { let made; define(G, k + 'Storage', { get() { if (n.origin() === 'null') bad('a page without an origin keeps nothing', 'SecurityError'); return made ??= storage(k); }, enumerable: true, configurable: true }); }
G.origin = seenOrigin(n.origin());

// Where to press to hit an element, once it is in sight; nothing for one that has no box.
function middleOf(x) {
  if (!(x && n.here(x)) || !x.scrollIntoView) return null;
  x.scrollIntoView({ block: 'nearest' });
  const r = x.getClientRects()[0];
  return r ? (r.left + r.width / 2) + ' ' + (r.top + r.height / 2) : null;
}

// False when the page says that it has taken care of it.
function heardLate(e, p) { later(() => send(G, trust(new kinds.PromiseRejectionEvent('rejectionhandled', { promise: p, reason: e })))); }
function lonely(e, p) { const ev = trust(new kinds.PromiseRejectionEvent('unhandledrejection', { promise: p, reason: e, cancelable: true })); send(G, ev); return !ev.defaultPrevented; }
return { feed, over: () => { for (const id of openLines.keys()) n.tell(id, 'shut', '', '', null); databases?.letGo(); keepers?.letGo(); }, workFor, blobAtHand, heard, joined, shareWorker, lonely, heardLate, complain, calm: () => { S.busy = 0; }, judge: at => judge(n.root(at, false)), fieldsCalled, titled, setOption, ruleChanged, wrong: (name, text) => new DOMException(text, name), changed, writeSheets, moved: rows => inMotion().moved(rows), begin, keepAll, takeCookies, tick: turn, answer, pointer, touch, wheel, scrollKey: (at, k, shift) => scrollKey(at, k, shift), panBy, cursorNow, keysNow, key, text, hand, paste, dragStep, resized, filesCame, pickedNow, scroll: y => G.scrollTo(G.scrollX, y), pointIn: x => middleOf(x), choose: (at, k) => choose(at, k), checkpoint, isDue: () => soon.length > 0 || n.hasJobs(true), windowOf, frameLoaded, frameGoes, frameOpened, frameStops, frameFocus, saysAt, keptElse, refersTo, goesTo, placesGone, placesNow, beforeLeave, mayLeave, farewell, shutWindow, baseNow, goTo, travel, runAddress, message, takeKeys, keysWent, tabOn, tabIn, leave };
