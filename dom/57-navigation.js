// ── how scripts follow where the page goes ──

let nav = null, full = false;
const inNav = () => nav ??= makeNavigation();
lazily(inNav, 'Navigation NavigationHistoryEntry NavigateEvent NavigationCurrentEntryChangeEvent NavigationDestination NavigationTransition NavigationActivation NavigationPrecommitController');
define(G, 'navigation', { get: () => inNav().it, set(v) { define(G, 'navigation', { value: v, writable: true, configurable: true }); }, enumerable: true, configurable: true });
// What the functions below need, as they are read later and get copies of what is in the scope.
const trail = { get at() { return at(); }, get full() { return full; }, get focused() { return focused; }, get leaves() { return leavings > 0; }, get off() { return isGone() || n.origin() === 'null' || me().blank; } };
// Goes somewhere, unless a script that hears of it first keeps it from that. `o` has `how` (push, replace, traverse, reload), `url`, `same` (no other page is needed), `go`, which does it,
// and what else is to be told: `hist` (the call came with a state for `history`), `state`, `user`, `by` (the element), `data`, `file` (the name of a download), `to` (the place gone back to). False when it was kept from it.
function setOut(o) { if (nav) return nav.run(o); o.go(); }
// The address changes and the page stays. `mark` is what `navigation` keeps with the place.
function settle(how, url, state, mark) {
  const w = me(), old = at(), p = tree().place(url, old.doc, 0);
  if (w.blank) how = 'replace';
  if (how === 'push') old.scroll = [n.scrollX(), n.scrollY()];
  p.rest = old.rest; p.state = toKeep(state); p.mark = toKeep(mark); if (p.state !== state) statesHere.set(p, state);
  const gone = tree().put(w, how, p);
  n.setAddress(url);
  if (nav) nav.came(how, old, gone);
}
// To a place it has been, `p`. With `held` the scrolling is left to whoever asked for that.
function goesTo(p, user) { const same = p.doc === at().doc; if (!same && n.heard('beforeunload')) tree().asks(me()); return setOut({ how: 'traverse', url: p.url, same, to: p, user, go: held => { if (same) landOn(p, held); else travel(p.url, 'traverse', '', null, { to: p }); } }); }
function placesGone(l) { if (nav) nav.dropped(l); }
function landOn(p, held) {
  const from = n.address(), old = at(), w = me();
  old.scroll = [n.scrollX(), n.scrollY()];
  tree().arrive(w, p); w.at = w.all.indexOf(p); n.setAddress(p.url);
  if (nav) nav.came('traverse', old, []);
  const pop = () => fire(G, 'popstate', { state: stateOf(p) }, kinds.PopStateEvent), hash = from !== p.url && bareOf(from) === bareOf(p.url);
  if (held) later(pop); else pop();
  if (hash) toPlace(false, true);
  if (!held && p.rest === 'auto') { if (p.scroll) goWindow(...p.scroll, 'instant'); else if (hash) toPlace(true); }
  if (hash) otherHash(from, p.url);
}
const otherHash = (oldURL, newURL) => later(() => fire(G, 'hashchange', { oldURL, newURL }, kinds.HashChangeEvent));
// Whether the page may say it is at `url`: the same site, and for files the same file.
function canSay(url) { const a = here(), b = new URL(url); return ['protocol', 'username', 'password', 'host'].every(k => a[k] === b[k]) && (/^https?:$/.test(a.protocol) || (a.pathname === b.pathname && (a.protocol === 'file:' || a.search === b.search))); }
function pushed(how, s, to) {
  stillHere();
  to = to == null ? '' : String(to);
  const u = to === '' ? n.address() : address(to), state = structuredClone(s);
  if (u === null || !canSay(u)) bad('the address is of another site', 'SecurityError');
  setOut({ how, url: u, same: true, hist: true, state, go: () => settle(how, u, state) });
}
function goBy(k, user) { if (k === 0) reload(); else tree().by(me(), k, user, boundBy()); }
function reload(o) { if (isGone() || leavings) return; setOut({ how: 'reload', url: n.address(), same: false, go: () => travel(n.address(), 'reload', '', null, { mark: nav?.kept }), ...o }); }
// later: goWindow n G refuse bad define listed tagged make performance kinds handlers fire send trust later address out trail settle canSay me tree S URL boundBy reload goTo bareOf toPlace focusOn canFocus document structuredClone AbortController DOMException EventTarget Event Element FormData OF WAIT
function makeNavigation() {
  const O = Symbol(), it = { focused: false };
  const secret = v => { if (v !== WAIT) refuse('Illegal constructor'); };
  const reads = (C, names, f = (o, k) => o[k]) => { for (const k of names.split(' ')) define(C.prototype, k, { get: { get [k]() { return f(this[O], k); } }.__lookupGetter__(k), enumerable: true, configurable: true }); return tagged(listed(C)); };
  const abortion = text => new DOMException(text, 'AbortError');
  const promised = () => { const p = Promise.withResolvers(); p.promise.catch(() => {}); return p; };
  // All of them, and heard of in one turn of the promises after the last.
  const together = (l, ok, no) => { let left = l.length || 1, lost = false; for (const p of l.length ? l : [Promise.resolve()]) p.then(() => { if (--left === 0) ok(); }, e => { if (!lost) { lost = true; no(e); } }); };

  // The places of this window that belong to the site it is at, as far as nothing else lies between them.
  function places() {
    if (trail.off) return [];
    const w = me(), l = w.all, here = trail.at.doc, own = n.origin(), ours = p => p.doc === here || p.doc.origin === own;
    let a = w.at, b = w.at; while (a > 0 && ours(l[a - 1])) a--; while (b + 1 < l.length && ours(l[b + 1])) b++;
    return l.slice(a, b + 1);
  }
  const gone = () => n.thisFrame() < 0;
  class NavigationHistoryEntry extends EventTarget {
    constructor(key) { secret(key); super(); }
    get index() { return gone() ? -1 : places().indexOf(this[O].at); }
    get sameDocument() { return !gone() && this[O].at.doc === trail.at.doc; }
    getState() { return gone() ? undefined : structuredClone(this[O].at.mark); }
  }
  handlers(NavigationHistoryEntry.prototype, 'dispose'); reads(NavigationHistoryEntry, 'url key id', ({ at }, k) => gone() ? '' : k === 'url' ? at.doc.mute && at.doc !== trail.at.doc ? null : at.url : tree()[k](at));
  const known = new WeakMap(), entry = p => { let e = known.get(p); if (!e) { e = new NavigationHistoryEntry(WAIT); e[O] = { at: p }; known.set(p, e); } return e; };
  const keyOf = p => tree().key(p), now = () => trail.off ? null : entry(trail.at), keep = v => S.copy(structuredClone(v));

  class NavigationDestination { constructor(key) { secret(key); } getState() { return structuredClone(this[O].state); } }
  reads(NavigationDestination, 'url key id index sameDocument');
  class NavigationTransition { constructor(key) { secret(key); } }
  reads(NavigationTransition, 'navigationType from to committed finished');
  class NavigationActivation { constructor(key) { secret(key); } }
  reads(NavigationActivation, 'entry from navigationType');
  const some = (C, o) => { const x = new C(WAIT); x[O] = o; return x; };

  const KINDS = ['push', 'replace', 'traverse', 'reload'];
  class NavigateEvent extends Event {
    constructor(type, o) {
      super(type, o);
      if (!(o?.destination instanceof NavigationDestination)) refuse('`destination` is missing');
      if (!(o.signal instanceof G.AbortSignal)) refuse('`signal` is missing');
      const how = String(o.navigationType ?? 'push'); if (!KINDS.includes(how)) refuse('no such kind of navigation');
      this[O] = { navigationType: how, destination: o.destination, canIntercept: !!o.canIntercept, userInitiated: !!o.userInitiated, hashChange: !!o.hashChange, signal: o.signal, formData: o.formData ?? null, downloadRequest: o.downloadRequest == null ? null : String(o.downloadRequest), info: o.info, hasUAVisualTransition: !!o.hasUAVisualTransition, sourceElement: o.sourceElement ?? null, handlers: [], before: [], at: 'none' };
    }
    intercept(o) {
      const s = checked(this);
      if (!s.canIntercept) bad('the page cannot take the place of this one', 'SecurityError');
      if (this.eventPhase === 0) bad('this comes too late', 'InvalidStateError');
      const { precommitHandler: before, handler, focusReset, scroll } = o ?? {};
      for (const f of [before, handler]) if (f !== undefined && typeof f !== 'function') refuse('a handler is a function');
      if (focusReset !== undefined && !['after-transition', 'manual'].includes(String(focusReset))) refuse('no such value for `focusReset`');
      if (scroll !== undefined && !['after-transition', 'manual'].includes(String(scroll))) refuse('no such value for `scroll`');
      if (before) { if (!this.cancelable) bad('this cannot be held up', 'InvalidStateError'); s.before.push(before); }
      s.at = 'intercepted'; if (handler) s.handlers.push(handler);
      if (focusReset !== undefined) s.focus = String(focusReset); if (scroll !== undefined) s.scroll = String(scroll);
    }
    scroll() { const s = checked(this); if (s.at !== 'committed') bad('there is nothing to scroll to yet, or it was done', 'InvalidStateError'); scrolls(s); }
  }
  const checked = ev => { const s = ev[O]; if (!ev.isTrusted) bad('a script made this event', 'SecurityError'); if (ev.defaultPrevented) bad('this was called off', 'InvalidStateError'); return s; };
  reads(NavigateEvent, 'navigationType destination canIntercept userInitiated hashChange signal formData downloadRequest info hasUAVisualTransition sourceElement');
  class NavigationCurrentEntryChangeEvent extends Event {
    constructor(type, o) { super(type, o); if (!(o?.from instanceof NavigationHistoryEntry)) refuse('`from` is missing'); if (o.navigationType != null && !KINDS.includes(String(o.navigationType))) refuse('no such kind of navigation'); this[O] = { from: o.from, navigationType: o.navigationType == null ? null : String(o.navigationType) }; }
  }
  reads(NavigationCurrentEntryChangeEvent, 'navigationType from');
  class NavigationPrecommitController {
    constructor(key) { secret(key); }
    redirect(url, o) {
      const s = this[O]; waiting(s);
      if (s.navigationType !== 'push' && s.navigationType !== 'replace') bad('only something new can go elsewhere', 'InvalidStateError');
      const to = address(String(url));
      if (to === null) bad('this is not an address', 'SyntaxError');
      if (!canSay(to)) bad('the address is of another site', 'SecurityError');
      const d = s.destination[O];
      if (o?.history === 'push' || o?.history === 'replace') s.navigationType = o.history;
      if (o?.state !== undefined && s.api) d.state = structuredClone(o.state);
      if (o?.info !== undefined && s.api) s.info = o.info;
      d.url = to;
    }
    addHandler(f) { if (typeof f !== 'function') refuse('a handler is a function'); waiting(this[O]); this[O].handlers.push(f); }
  }
  tagged(listed(NavigationPrecommitController));
  const waiting = s => { if (s.at !== 'intercepted' || s.signal.aborted) bad('this comes too late', 'InvalidStateError'); };

  // The one that is going on: its event, who waits for it, and what the page sees of it. `next` waits for an event that is about to come, `crossing` for places gone back to.
  let going = null, asked = null, next = null, transition = null;
  const crossing = new Map();
  const tracker = (info, state) => { const committed = promised(), finished = promised(); return { info, state, committed, finished, both: { committed: committed.promise, finished: finished.promise } }; };
  const lose = (t, e) => { if (t) { t.committed.reject(e); t.finished.reject(e); } };
  const refused = e => { const t = tracker(); lose(t, e); return t.both; };
  // The first line of a page's own script there.
  const whereFrom = s => { if (typeof s === 'string') for (const [, filename, l, c] of s.matchAll(/^    at (?:.* \()?(.+?):(\d+)(?::(\d+))?\)?$/gm)) if (filename !== 'dom' && filename !== 'new Function') return { filename, lineno: +l, colno: +(c ?? 1) }; };
  const errs = e => fire(all, 'navigateerror', { error: e, message: 'Uncaught ' + String(e), ...(whereFrom(e?.stack) ?? whereFrom(new Error().stack) ?? { filename: n.address() }) }, kinds.ErrorEvent);
  // Ends the one that is going on, by another one or by `stop()`.
  function abort(e = abortion('something else came between')) {
    const ev = going, t = asked, tr = transition; if (!ev) return;
    going = asked = null; it.focused = false;
    if (ev.eventPhase !== 0) ev[OF].defaultPrevented = true;
    ev[O].stop.abort(e); errs(e);
    if (tr) transition = null;
    lose(t, e); if (tr) { tr.a.reject(e); tr.b.reject(e); }
  }
  function ends(s, well) {
    if (s.at === 'none') return;
    if (s.focus !== 'manual' && !it.focused) { const x = n.find(document, '[autofocus]').find(canFocus) ?? null; focusOn(x, false); }
    if (well && s.at === 'committed' && s.scroll !== 'manual') scrolls(s);
    s.at = 'finished';
  }
  function scrolls(s) {
    s.at = 'scrolled';
    if (s.navigationType !== 'traverse') { if (!toPlace(true)) G.scrollTo(0, 0); return; }
    const to = trail.at.scroll;
    if (n.scrollX() !== s.was[0] || n.scrollY() !== s.was[1]) return;
    if (to) goWindow(...to, 'instant'); else toPlace(true);
  }
  // False when the page called it off.
  function run(o) {
    const to = o.to && entry(o.to), t = o.to ? crossing.get(keyOf(o.to)) : next, url = o.url;
    if (o.to) crossing.delete(keyOf(o.to)); else next = null;
    // Where there is nothing to follow nobody hears of it.
    if (trail.off) { o.go(); return; }
    // Who hears of the end of one may start another.
    while (going) abort();
    const stop = new AbortController(), can = canSay(url), from = now();
    const mark = t && 'state' in t ? t.state : o.hist ? undefined : o.same || o.how === 'reload' ? from[O].at.mark : undefined;
    const d = some(NavigationDestination, { url, get key() { return to?.key ?? ''; }, get id() { return to?.id ?? ''; }, get index() { return to ? to.index : -1; }, sameDocument: !!o.same, state: structuredClone(to ? o.to.mark : mark) });
    const ev = trust(new NavigateEvent('navigate', {
      cancelable: o.how !== 'traverse' || me().up === null, navigationType: o.how, destination: d, canIntercept: can && (o.how !== 'traverse' || !!o.same), userInitiated: o.user, signal: stop.signal, info: t?.info, formData: o.data, downloadRequest: o.file, sourceElement: o.by,
      hashChange: !!o.same && !o.hist && url !== n.address() && bareOf(url) === bareOf(n.address()),
    })), s = ev[O];
    s.stop = stop; s.api = !!t; going = ev; asked = t; it.focused = false; it.kept = mark; s.was = [n.scrollX(), n.scrollY()];
    if (!send(all, ev)) { if (!stop.signal.aborted) abort(abortion('the page called it off')); return false; }
    if (s.at === 'none') {
      o.go();
      // Another page takes over from here. A file that is kept does not.
      if (!o.same) { if (o.file != null && going === ev) going = asked = null; else if (gone()) detached(); return; }
      after(ev, t, []); return;
    }
    const a = promised(), b = promised();
    transition = some(NavigationTransition, { navigationType: s.navigationType, from, to: d, committed: a.promise, finished: b.promise }); Object.assign(transition, { a, b });
    const commit = () => {
      if (stop.signal.aborted) return;
      s.at = 'committed'; s.was = [n.scrollX(), n.scrollY()];
      const how = s.navigationType;
      if (how === 'traverse') o.go(true); else if (how === 'reload') { from[O].at.mark = keep(d[O].state); tell(from, how); } else settle(how, d.url, o.state ?? null, d[O].state);
      if (stop.signal.aborted) return;
      a.resolve();
      const l = []; for (const f of s.handlers) l.push(run1(f));
      after(ev, t, l);
    };
    if (!s.before.length) { commit(); return; }
    const c = some(NavigationPrecommitController, s);
    together(s.before.map(f => run1(f, c)), commit, e => fails(ev, t, e));
  }
  const run1 = (f, ...a) => { try { return Promise.resolve(f(...a)); } catch (e) { return Promise.reject(e); } };
  function after(ev, t, l) {
    const s = ev[O];
    together(l, () => {
      if (s.signal.aborted || going !== ev) return;
      going = asked = null; ends(s, true);
      const tr = transition;
      t?.finished.resolve(t.entry ?? now());
      fire(all, 'navigatesuccess');
      if (tr) { tr.b.resolve(); if (transition === tr) transition = null; }
    }, e => fails(ev, t, e));
  }
  function fails(ev, t, e) {
    const s = ev[O]; if (s.signal.aborted || going !== ev) return;
    going = asked = null; ends(s, false);
    const tr = transition;
    s.stop.abort(e); errs(e); lose(t, e);
    if (tr) { tr.a.reject(e); tr.b.reject(e); if (transition === tr) transition = null; }
  }
  // The page is somewhere else now.
  function tell(old, how) {
    if (asked) { asked.entry = now(); asked.committed.resolve(asked.entry); }
    fire(all, 'currententrychange', { from: old, navigationType: how }, NavigationCurrentEntryChangeEvent);
  }
  function came(how, old, gone) {
    if (trail.off) return;
    forget(gone); tell(entry(old), how); disposed(gone);
  }
  const forget = l => { for (const p of l) { const t = p.slot.key !== undefined && trail.at.slot !== p.slot && crossing.get(p.slot.key); if (t) { crossing.delete(p.slot.key); lose(t, abortion('the place is gone')); } } };
  const disposed = l => { for (const p of l) if (known.has(p)) fire(known.get(p), 'dispose'); };
  // The window is gone, and with it what was on its way.
  function detached() { while (going) abort(abortion('the window is gone')); for (const t of crossing.values()) lose(t, abortion('the window is gone')); crossing.clear(); if (next) { lose(next, abortion('the window is gone')); next = null; } }
  // What the page that goes may know of the one that comes: `p` is its place. Nothing when that is of another site.
  const swaps = (how, p) => trail.off || (/^https?:/.test(p.url) && new URL(p.url).origin !== n.origin()) ? null : some(NavigationActivation, { entry: entry(p), from: now(), navigationType: how });

  class Navigation extends EventTarget {
    constructor(key) { secret(key); super(); }
    get currentEntry() { mine(this); return now(); }
    get transition() { mine(this); return transition; }
    get activation() { mine(this); return trail.off ? null : arrived(); }
    get canGoBack() { mine(this); return places().indexOf(trail.at) > 0; }
    get canGoForward() { mine(this); const l = places(); return l.indexOf(trail.at) < l.length - 1; }
    entries() { mine(this); return places().map(entry); }
    updateCurrentEntry(o) {
      mine(this); if (o == null || !('state' in o)) refuse('`state` is missing');
      const e = now(); if (!e) bad('there is no place to keep this with', 'InvalidStateError'); e[O].at.mark = keep(o.state);
      fire(all, 'currententrychange', { from: e, navigationType: null }, NavigationCurrentEntryChangeEvent);
    }
    navigate(url, o) {
      mine(this); if (!arguments.length) refuse('`navigate` takes an address');
      const how = String(o?.history ?? 'auto'); if (!['auto', 'push', 'replace'].includes(how)) refuse('no such value for `history`');
      const to = address(String(url)); let state;
      if (to === null) return refused(new DOMException('this is not an address', 'SyntaxError'));
      if (/^javascript:/i.test(to)) return refused(new DOMException('a script is no place to go', 'NotSupportedError'));
      if (how === 'push' && !gone() && me().blank) return refused(new DOMException('the page this window began with leaves no place behind', 'NotSupportedError'));
      try { state = structuredClone(o?.state); } catch (e) { return refused(e); }
      if (busy()) return refused(busy());
      if (/^file:/i.test(to) && !/^file:/.test(n.address())) return refused(abortion('a page does not go to a file of the machine'));
      const t = next = tracker(o?.info, state);
      goTo(to, how === 'replace', { push: how === 'push' });
      // Nobody heard of it.
      if (next === t && gone()) detached(); else if (next === t && !trail.off) { next = null; lose(t, abortion('this went nowhere')); }
      return t.both;
    }
    reload(o) {
      mine(this); let state;
      try { state = structuredClone(o?.state === undefined ? now()?.[O].at.mark : o.state); } catch (e) { return refused(e); }
      if (busy()) return refused(busy());
      const t = next = tracker(o?.info, state); reload(); return t.both;
    }
    traverseTo(key, o) { mine(this); if (!arguments.length) refuse('`traverseTo` takes a key'); return cross(String(key), o); }
    back(o) { mine(this); return beside(-1, o); }
    forward(o) { mine(this); return beside(1, o); }
  }
  const mine = x => { if (x !== all) refuse('this is no `navigation`'); };
  // Why nothing can set off now.
  const busy = () => gone() || trail.leaves ? new DOMException(gone() ? 'the window is gone' : 'the page is about to go', 'InvalidStateError') : null;
  function beside(k, o) { const l = places(), p = l[l.indexOf(trail.at) + k]; return p && !gone() ? cross(keyOf(p), o) : refused(busy() ?? new DOMException(`there is nothing ${k < 0 ? 'before' : 'after'} this`, 'InvalidStateError')); }
  function cross(key, o) {
    const p = trail.off ? null : places().find(p => p.slot.key === key);
    if (busy() || !p) return refused(busy() ?? new DOMException('there is no such place', 'InvalidStateError'));
    const well = t => { t.committed.resolve(now()); t.finished.resolve(now()); };
    if (p === trail.at) { const t = tracker(); well(t); return t.both; }
    const was = crossing.get(key); if (was) return { ...was.both };
    const t = tracker(o?.info); delete t.state; crossing.set(key, t);
    later(() => {
      if (crossing.get(key) !== t) return;
      if (p === trail.at) { crossing.delete(key); well(t); return; }
      const went = tree().go(me(), tree().stepOf(me(), p), false, boundBy());
      if ((went === false || went === 'off') && crossing.get(key) === t) { crossing.delete(key); lose(t, went ? abortion('the page around it called that off') : new DOMException('a `sandbox` keeps this from the windows around', 'SecurityError')); }
    });
    return t.both;
  }
  handlers(Navigation.prototype, 'navigate navigatesuccess navigateerror currententrychange'); tagged(listed(Navigation));
  const all = new Navigation(WAIT), firsts = new WeakMap();
  // How the page came here. The window may have had another one before.
  function arrived() { const { began: p, came: way } = me(); if (!firsts.has(p)) firsts.set(p, some(NavigationActivation, { entry: entry(p), from: way?.from && (way.from.doc === p.doc || way.from.doc.origin === n.origin()) ? entry(way.from) : null, navigationType: way?.how ?? 'push' })); return firsts.get(p); }
  return Object.assign(it, { it: all, run: o => out(run, null, o), came, dropped: l => { forget(l); disposed(l); }, detached: () => out(detached), swaps, stop: () => abort(abortion('it was stopped')), Navigation, NavigationHistoryEntry, NavigateEvent, NavigationCurrentEntryChangeEvent, NavigationDestination, NavigationTransition, NavigationActivation, NavigationPrecommitController });
}
