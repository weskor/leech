// ── where the page has been, and how scripts follow it ──

// `steps` in 90-window.js holds every place: its address, the state of `history`, what `navigation` knows of it, and how far it was scrolled when it was left.
let nav = null, full = false;
const inNav = () => nav ??= makeNavigation();
lazily(inNav, 'Navigation NavigationHistoryEntry NavigateEvent NavigationCurrentEntryChangeEvent NavigationDestination NavigationTransition NavigationActivation NavigationPrecommitController');
define(G, 'navigation', { get: () => inNav().it, set(v) { define(G, 'navigation', { value: v, writable: true, configurable: true }); }, enumerable: true, configurable: true });
// What the functions below need of `steps`, as they are read later and get copies of what is in the scope.
const trail = { get all() { return steps; }, get at() { return step; }, get full() { return full; }, get focused() { return focused; } };
// Goes somewhere, unless a script that hears of it first keeps it from that. `o` has `how` (push, replace, traverse, reload), `url`, `same` (no other page is needed), `go`, which does it,
// and what else is to be told: `hist` (the call came with a state for `history`), `state`, `user`, `by` (the element), `data`, `file` (the name of a download), `to` (the place gone back to).
function setOut(o) { if (nav) nav.run(o); else o.go(); }
// The address changes and the page stays. `mark` is what `navigation` keeps with the place.
function settle(how, url, state, mark) {
  const old = steps[step], gone = how === 'push' ? steps.splice(step + 1) : [];
  if (how === 'push') { old[3] = [n.scrollX(), n.scrollY()]; steps.push([url, state]); step++; } else steps[step] = [url, state];
  n.setAddress(url);
  if (nav) nav.came(how, old, gone, mark);
}
// Back or forth to `steps[i]`. With `held` the scrolling is left to whoever asked for that.
function landOn(i, held) {
  const from = n.address(), to = steps[i];
  if (i !== step) steps[step][3] = [n.scrollX(), n.scrollY()];
  const old = steps[step];
  step = i; n.setAddress(to[0]);
  if (nav) nav.came('traverse', old, []);
  const pop = () => fire(G, 'popstate', { state: to[1] }, kinds.PopStateEvent), hash = from !== to[0] && bareOf(from) === bareOf(to[0]);
  if (held) later(pop); else pop();
  if (hash) toPlace(false, true);
  if (!held && history.scrollRestoration === 'auto') { if (to[3]) G.scrollTo(...to[3]); else if (hash) toPlace(true); }
  if (hash) otherHash(from, to[0]);
}
const otherHash = (oldURL, newURL) => later(() => fire(G, 'hashchange', { oldURL, newURL }, kinds.HashChangeEvent));
// Whether the page may say it is at `url`: the same site, and for files the same file.
function canSay(url) { const a = here(), b = new URL(url); return ['protocol', 'username', 'password', 'host'].every(k => a[k] === b[k]) && (/^https?:$/.test(a.protocol) || (a.pathname === b.pathname && (a.protocol === 'file:' || a.search === b.search))); }
function pushed(how, s, to) {
  const u = to == null ? n.address() : address(String(to)), state = structuredClone(s);
  if (u === null || !canSay(u)) bad('the address is of another site', 'SecurityError');
  setOut({ how, url: u, same: true, hist: true, state, go: () => settle(how, u, state) });
}
function goBy(k, user) {
  if (k === 0) { reload(); return; }
  later(() => { const i = step + k; if (i < 0 || i >= steps.length) { if (k < 0) { if (n.thisFrame() === 0) n.go('', 'back', ''); else n.missing('going back to another page in an `<iframe>`'); } } else goBackTo(i, user); });
}
const goBackTo = (i, user) => setOut({ how: 'traverse', url: steps[i][0], same: true, to: steps[i], user, go: held => landOn(i, held) });
function reload(o) { setOut({ how: 'reload', url: n.address(), same: false, go: () => travel(n.address(), 'reload'), ...o }); }
// later: n G refuse bad define listed tagged make performance kinds handlers fire send trust later address out trail settle landOn canSay goBackTo reload goTo bareOf toPlace focusOn canFocus document history structuredClone AbortController DOMException EventTarget Event Element FormData OF WAIT
function makeNavigation() {
  const O = Symbol(), it = { focused: false };
  const secret = v => { if (v !== WAIT) refuse('Illegal constructor'); };
  const reads = (C, names) => { for (const k of names.split(' ')) define(C.prototype, k, { get: { get [k]() { return this[O][k]; } }.__lookupGetter__(k), enumerable: true, configurable: true }); return tagged(listed(C)); };
  const abortion = text => new DOMException(text, 'AbortError');
  const promised = () => { const p = Promise.withResolvers(); p.promise.catch(() => {}); return p; };
  // All of them, and heard of in one turn of the promises after the last.
  const together = (l, ok, no) => { let left = l.length || 1, lost = false; for (const p of l.length ? l : [Promise.resolve()]) p.then(() => { if (--left === 0) ok(); }, e => { if (!lost) { lost = true; no(e); } }); };

  class NavigationHistoryEntry extends EventTarget {
    constructor(key) { secret(key); super(); }
    get index() { return trail.all.indexOf(this[O].step); }
    get sameDocument() { return !!this[O]; }
    getState() { return structuredClone(this[O].state); }
  }
  handlers(NavigationHistoryEntry.prototype, ['dispose']); reads(NavigationHistoryEntry, 'url key id');
  const entry = (s, key, state) => { if (!s[2]) { const e = new NavigationHistoryEntry(WAIT); e[O] = { step: s, url: s[0], key: key ?? G.crypto.randomUUID(), id: G.crypto.randomUUID(), state }; s[2] = e; } return s[2]; };
  const now = () => entry(trail.all[trail.at]);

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
  const errs = e => fire(all, 'navigateerror', { error: e, message: 'Uncaught ' + String(e), filename: performance.getEntriesByType('navigation')[0].name }, kinds.ErrorEvent);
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
    const to = trail.all[trail.at][3];
    if (n.scrollX() !== s.was[0] || n.scrollY() !== s.was[1]) return;
    if (to) G.scrollTo(...to); else toPlace(true);
  }
  function run(o) {
    const t = o.to ? crossing.get(o.to[2]?.key) : next, to = o.to && entry(o.to), url = o.url;
    if (o.to) crossing.delete(to.key); else next = null;
    // Who hears of the end of one may start another.
    while (going) abort();
    const stop = new AbortController(), can = canSay(url), from = now();
    const mark = t && 'state' in t ? t.state : o.hist ? undefined : o.same || o.how === 'reload' ? from[O].state : undefined;
    const d = some(NavigationDestination, { url, key: to?.key ?? '', id: to?.id ?? '', get index() { return to ? to.index : -1; }, sameDocument: !!o.same, state: structuredClone(to ? to[O].state : mark) });
    const ev = trust(new NavigateEvent('navigate', {
      cancelable: true, navigationType: o.how, destination: d, canIntercept: can, userInitiated: o.user, signal: stop.signal, info: t?.info, formData: o.data, downloadRequest: o.file, sourceElement: o.by,
      hashChange: !!o.same && !o.hist && url !== n.address() && bareOf(url) === bareOf(n.address()),
    })), s = ev[O];
    s.stop = stop; s.api = !!t; going = ev; asked = t; it.focused = false; it.kept = mark; s.was = [n.scrollX(), n.scrollY()];
    if (!send(all, ev)) { if (!stop.signal.aborted) abort(abortion('the page called it off')); return; }
    if (s.at === 'none') {
      o.go();
      // Another page takes over from here. A file that is kept does not.
      if (!o.same) { if (o.file != null && going === ev) going = asked = null; return; }
      after(ev, t, []); return;
    }
    const a = promised(), b = promised();
    transition = some(NavigationTransition, { navigationType: s.navigationType, from, to: d, committed: a.promise, finished: b.promise }); Object.assign(transition, { a, b });
    const commit = () => {
      if (stop.signal.aborted) return;
      s.at = 'committed'; s.was = [n.scrollX(), n.scrollY()];
      const how = s.navigationType;
      if (how === 'traverse') o.go(true); else if (how === 'reload') { from[O].state = d[O].state; tell(from, how); } else settle(how, d.url, o.state ?? null, d[O].state);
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
  function came(how, step, gone, mark) {
    const old = entry(step);
    if (how !== 'traverse') entry(trail.all[trail.at], how === 'replace' ? old.key : undefined, mark);
    for (const s of gone) { const t = s[2] && crossing.get(s[2].key); if (t) { crossing.delete(s[2].key); lose(t, abortion('the place is gone')); } }
    tell(old, how);
    for (const s of how === 'replace' ? [step] : gone) if (s[2]) fire(s[2], 'dispose');
  }

  class Navigation extends EventTarget {
    constructor(key) { secret(key); super(); }
    get currentEntry() { mine(this); return now(); }
    get transition() { mine(this); return transition; }
    get activation() { mine(this); return first; }
    get canGoBack() { mine(this); return trail.at > 0; }
    get canGoForward() { mine(this); return trail.at < trail.all.length - 1; }
    entries() { mine(this); return trail.all.map(s => entry(s)); }
    updateCurrentEntry(o) {
      mine(this); if (o == null || !('state' in o)) refuse('`state` is missing');
      const e = now(); e[O].state = structuredClone(o.state);
      fire(all, 'currententrychange', { from: e, navigationType: null }, NavigationCurrentEntryChangeEvent);
    }
    navigate(url, o) {
      mine(this); if (!arguments.length) refuse('`navigate` takes an address');
      const how = String(o?.history ?? 'auto'); if (!['auto', 'push', 'replace'].includes(how)) refuse('no such value for `history`');
      const to = address(String(url)); let state;
      if (to === null) return refused(new DOMException('this is not an address', 'SyntaxError'));
      if (/^javascript:/i.test(to)) return refused(new DOMException('a script is no place to go', 'NotSupportedError'));
      try { state = structuredClone(o?.state); } catch (e) { return refused(e); }
      if (/^file:/i.test(to) && !/^file:/.test(n.address())) return refused(abortion('a page does not go to a file of the machine'));
      const t = next = tracker(o?.info, state);
      goTo(to, how === 'replace', { push: how === 'push' });
      // Nobody heard of it.
      if (next === t) { next = null; lose(t, abortion('this went nowhere')); }
      return t.both;
    }
    reload(o) {
      mine(this); let state;
      try { state = o?.state === undefined ? now()[O].state : structuredClone(o.state); } catch (e) { return refused(e); }
      const t = next = tracker(o?.info, state); reload(); return t.both;
    }
    traverseTo(key, o) { mine(this); if (!arguments.length) refuse('`traverseTo` takes a key'); return cross(String(key), o); }
    back(o) { mine(this); const s = trail.all[trail.at - 1]; return s ? cross(entry(s).key, o) : refused(new DOMException('there is nothing before this', 'InvalidStateError')); }
    forward(o) { mine(this); const s = trail.all[trail.at + 1]; return s ? cross(entry(s).key, o) : refused(new DOMException('there is nothing after this', 'InvalidStateError')); }
  }
  const mine = x => { if (x !== all) refuse('this is no `navigation`'); };
  function cross(key, o) {
    if (now().key === key) { const t = tracker(); t.committed.resolve(now()); t.finished.resolve(now()); return t.both; }
    const s = trail.all.find(s => s[2]?.key === key);
    if (!s) return refused(new DOMException('there is no such place', 'InvalidStateError'));
    const was = crossing.get(key); if (was) return { ...was.both };
    const t = tracker(o?.info); delete t.state; crossing.set(key, t);
    later(() => { if (crossing.get(key) !== t) return; const i = trail.all.indexOf(s); if (i < 0) { crossing.delete(key); lose(t, abortion('the place is gone')); } else if (i === trail.at) { crossing.delete(key); t.committed.resolve(s[2]); t.finished.resolve(s[2]); } else goBackTo(i); });
    return t.both;
  }
  handlers(Navigation.prototype, ['navigate', 'navigatesuccess', 'navigateerror', 'currententrychange']); tagged(listed(Navigation));
  const all = new Navigation(WAIT), first = some(NavigationActivation, { entry: now(), from: null, navigationType: 'push' });
  return Object.assign(it, { it: all, run: o => out(run, null, o), came, stop: () => abort(abortion('it was stopped')), Navigation, NavigationHistoryEntry, NavigateEvent, NavigationCurrentEntryChangeEvent, NavigationDestination, NavigationTransition, NavigationActivation, NavigationPrecommitController });
}
