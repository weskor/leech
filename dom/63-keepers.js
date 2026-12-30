// ── what a site has beside its page: locks, answers it keeps, the clipboard, leave to do things ──

let keepers = null;
const inKeepers = () => keepers ??= makeKeepers();
lazily(inKeepers, 'LockManager Lock Cache CacheStorage Clipboard ClipboardItem Permissions PermissionStatus StorageManager UserActivation Geolocation GeolocationPositionError');
define(G, 'caches', { get: () => inKeepers().caches, enumerable: true, configurable: true });
// later: n S refuse bad define listed tagged handlers make later asJob inFetch address isActing hasActed takeHanded ask savedOf inPacker onAbort AbortSignal EventTarget DOMException Blob Event OF NOW WAIT
function makeKeepers() {
  const secret = v => { if (v !== WAIT) refuse('Illegal constructor'); }, need = (a, k) => { if (a.length < k) refuse('something is missing here'); }, some = (C, s) => { const x = new C(WAIT); x[OF] = s; return x; };
  const options = o => { if (o !== undefined && o !== null && typeof o !== 'object' && typeof o !== 'function') refuse('this takes an object with options'); return o ?? {}; };
  const origin = () => { const o = n.origin(); if (o === 'null') bad('a page without an origin has nothing of the kind', 'SecurityError'); return o; };
  const reads = (C, o) => { for (const k of Object.keys(o)) n.pair(C.prototype, k, function () { const s = this[OF]; if (!s || !(this instanceof C)) refuse(`this is no ${C.name}`); return o[k](s); }); };

  // ── locks ──
  // All windows of one origin share them: `held` and `waits` in the order they came. Every entry calls back in the window that asked.
  const locks = () => { const all = S.locks ??= new Map(), k = origin(); let o = all.get(k); if (!o) all.set(k, o = { held: [], waits: [] }); return o; };
  const me = (S.lockers = (S.lockers ?? 0) + 1), client = `00000000-0000-4000-8000-${me.toString(16).padStart(12, '0')}`;
  class Lock { constructor(k) { secret(k); } }
  reads(Lock, { name: s => s.name, mode: s => s.mode });
  const free = (o, x, ahead) => !o.held.some(h => h.name === x.name && (x.mode === 'exclusive' || h.mode === 'exclusive')) && !ahead.some(h => h.name === x.name);
  function settle(o) { for (let i = 0; i < o.waits.length;) { const x = o.waits[i]; if (free(o, x, o.waits.slice(0, i))) { o.waits.splice(i, 1); x.grant(); } else i++; } }
  class LockManager {
    constructor(k) { secret(k); }
    async request(name, o, f) {
      need(arguments, 2); if (arguments.length < 3) { f = o; o = undefined; } name = String(name); o = options(o);
      const { ifAvailable = false, mode: how = 'exclusive', signal, steal = false } = o, mode = String(how); if (mode !== 'exclusive' && mode !== 'shared') refuse(`\`${mode}\` is no kind of lock`); if (signal !== undefined && !(signal instanceof AbortSignal)) refuse('`signal` has to be a signal'); if (typeof f !== 'function') refuse('`request` takes a function');
      const all = locks(); if (name[0] === '-') bad('a name may not start with `-`', 'NotSupportedError'); if (steal && ifAvailable) bad('`steal` and `ifAvailable` do not go together', 'NotSupportedError'); if (steal && mode !== 'exclusive') bad('only a lock for one can be stolen', 'NotSupportedError'); if (signal && (steal || ifAvailable)) bad('`signal` does not go with `steal` or `ifAvailable`', 'NotSupportedError');
      if (signal?.aborted) throw signal.reason;
      return new Promise((ok, no) => {
        const x = { name, mode, client, me, no };
        x.grant = () => { all.held.push(x); x.on = true; later(() => { if (!all.held.includes(x)) return; x.begun = true; let r; try { r = Promise.resolve(f(some(Lock, { name, mode }))); } catch (e) { r = Promise.reject(e); } const over = g => v => { const i = all.held.indexOf(x); if (i >= 0) all.held.splice(i, 1); g(v); settle(all); }; r.then(over(ok), over(no)); }); };
        if (steal) { for (const h of all.held.filter(h => h.name === name)) { all.held.splice(all.held.indexOf(h), 1); h.no(new DOMException('the lock was stolen', 'AbortError')); } x.grant(); return; }
        if (ifAvailable && !free(all, x, all.waits)) { later(() => { try { ok(f(null)); } catch (e) { no(e); } }); return; }
        all.waits.push(x); settle(all);
        if (signal) onAbort(signal, () => { if (x.begun) return; if (x.on) { x.on = false; all.held.splice(all.held.indexOf(x), 1); } const i = all.waits.indexOf(x); if (i >= 0) all.waits.splice(i, 1); no(signal.reason); settle(all); });
      });
    }
    async query() { const all = locks(); await new Promise(ok => later(ok)); const told = l => l.map(x => ({ clientId: x.client, mode: x.mode, name: x.name })); return { held: told(all.held), pending: told(all.waits) }; }
  }

  // ── answers that are kept ──
  // By origin a list of entries per name; `inPacker().all` writes them out for the host, so what is in them has to be plain.
  const stores = () => {
    const all = S.caches ??= new Map(), k = origin(); let m = all.get(k);
    if (!m) { all.set(k, m = new Map()); for (const [name, l] of savedOf('caches') ?? []) m.set(name, l.map(e => inPacker().unwrap(e))); } return m;
  };
  const asRequest = x => x instanceof inFetch().Request ? x : new (inFetch().Request)(x), web = r => /^https?:/.test(r.url), bare = (u, o) => { u = u.split('#')[0]; return o?.ignoreSearch ? u.split('?')[0] : u; };
  const inHeaders = (l, k) => l.filter(e => e[0] === k).map(e => e[1]).join(', ');
  function fits(e, q, o) {
    if (bare(e.q.url, o) !== bare(q.url, o)) return false; if (o?.ignoreVary) return true;
    return inHeaders(e.a.headers, 'vary').split(',').map(k => k.trim().toLowerCase()).every(k => k === '' || inHeaders(e.q.headers, k) === (q.headers.get(k) ?? ''));
  }
  const found = (l, q, o) => { if (q === undefined) return [...l]; const r = asRequest(q); return r.method !== 'GET' && !o?.ignoreMethod ? [] : l.filter(e => fits(e, r, o)); };
  const answerOf = e => inFetch().made(e.a.body, { status: e.a.status, statusText: e.a.text, headers: new (inFetch().Headers)(e.a.headers), url: e.a.url, type: e.a.type, redirected: e.a.moved });
  const askedOf = e => new (inFetch().Request)(e.q.url, { headers: e.q.headers });
  function checked(q, a) {
    if (!web(q)) refuse('only what comes from the web can be kept'); if (q.method !== 'GET') refuse('only what is asked for by `GET` can be kept'); if (!(a instanceof inFetch().Response)) refuse('this takes an answer');
    if (a.status === 206) refuse('a part of an answer cannot be kept'); if ((a.headers.get('vary') ?? '').split(',').some(k => k.trim() === '*')) refuse('an answer that depends on everything cannot be kept'); if (a.bodyUsed || a.body?.locked) refuse('the body was read already');
  }
  const entry = async (q, a) => ({ q: { url: q.url, headers: [...q.headers] }, a: { url: a.url, status: a.status, text: a.statusText, type: a.type, moved: a.redirected, headers: [...a.headers], body: a.body === null ? null : await a.bytes() } });
  const putIn = (l, e) => { const q = askedOf(e); for (const x of l.filter(x => fits(x, q))) l.splice(l.indexOf(x), 1); l.push(e); };
  class Cache {
    constructor(k) { secret(k); }
    async match(q, o) { need(arguments, 1); const [e] = found(this[OF], q, options(o)); return e && answerOf(e); }
    async matchAll(q, o) { return found(this[OF], q, options(o)).map(answerOf); }
    async add(q) { need(arguments, 1); await this.addAll([q]); }
    async addAll(list) {
      need(arguments, 1); const l = [...list].map(asRequest); for (const q of l) if (!web(q) || q.method !== 'GET') refuse('only what is asked for by `GET` from the web can be kept');
      const got = await Promise.all(l.map(async q => { const a = await inFetch().get(q); if (!a.ok) refuse(`\`${q.url}\` gave ${a.status}`); checked(q, a); return [q, a]; })), all = []; for (const [q, a] of got) { const e = await entry(q, a); if (all.some(x => fits(x, askedOf(e)))) bad('the same thing is in there twice', 'InvalidStateError'); all.push(e); }
      for (const e of all) putIn(this[OF], e);
    }
    async put(q, a) { need(arguments, 2); q = asRequest(q); checked(q, a); putIn(this[OF], await entry(q, a)); }
    async delete(q, o) { need(arguments, 1); const l = this[OF], gone = found(l, q, options(o)); for (const e of gone) l.splice(l.indexOf(e), 1); return gone.length > 0; }
    async keys(q, o) { return found(this[OF], q, options(o)).map(askedOf); }
  }
  class CacheStorage {
    constructor(k) { secret(k); }
    async match(q, o) { need(arguments, 1); o = options(o); const m = stores(); for (const [name, l] of m) { if (o.cacheName !== undefined && String(o.cacheName) !== name) continue; const [e] = found(l, q, o); if (e) return answerOf(e); } }
    async has(name) { need(arguments, 1); return stores().has(String(name)); }
    async open(name) { need(arguments, 1); name = String(name); const m = stores(); if (!m.has(name)) m.set(name, []); return some(Cache, m.get(name)); }
    async delete(name) { need(arguments, 1); return stores().delete(String(name)); }
    async keys() { return [...stores().keys()]; }
  }

  // ── the clipboard ──
  // It is with the host. What is put on it goes there with the errand `copy`, as when someone copies. To read it the host is asked with `paste`: whether that may be
  // is up to the host, which hands over what there is as when someone pastes, and then answers.
  const KINDS = ['text/plain', 'text/html', 'image/png', 'text/uri-list'], isKind = t => KINDS.includes(t) || t === 'image/svg+xml' || /^web [\w.+-]+\/[\w.+-]+$/.test(t), denied = s => new DOMException(s, 'NotAllowedError');
  class ClipboardItem {
    constructor(items, o) {
      need(arguments, 1); if (items === null || typeof items !== 'object') refuse('it takes an object with a value per type'); const l = Object.keys(items).map(k => [k, items[k]]); if (!l.length) refuse('there is nothing in it'); const how = options(o).presentationStyle ?? 'unspecified'; if (!['unspecified', 'inline', 'attachment'].includes(how)) refuse(`\`${how}\` is no way to show it`);
      for (const [k] of l) if (!/^(web )?[^\s/;]+\/[^\s/;]+(;.*)?$/.test(k)) refuse(`\`${k}\` is no type`);
      this[OF] = { all: new Map(l.map(([k, v]) => [k.toLowerCase(), Promise.resolve(v)])), how, types: null };
      for (const p of this[OF].all.values()) p.catch(() => {});
    }
    get types() { return this[OF].types ??= Object.freeze([...this[OF].all.keys()]); }
    get presentationStyle() { return this[OF].how; }
    async getType(t) { need(arguments, 1); if (!/^(web )?[^\s\/;]+\/[^\s\/;]+(;.*)?$/.test(t)) refuse(`\`${t}\` is no type`); const p = this[OF].all.get(String(t)); if (!p) bad(`there is no \`${t}\` in it`, 'NotFoundError'); const v = await p; return v instanceof Blob ? v : new Blob([String(v)], { type: String(t) }); }
    static supports(t) { return isKind(String(t)); }
  }
  const pasted = () => new Promise((ok, no) => ask('paste', 'about:clipboard', 'GET', '', null, status => { if (status === 200) ok(takeHanded()); else no(denied('the clipboard may not be read')); }));
  class Clipboard extends EventTarget {
    constructor(k) { secret(k); super(); }
    async readText() { return (await pasted()).getData('text/plain'); }
    async read(o) { options(o); const all = {}; for (const x of (await pasted())[OF].list) if (isKind(x.type)) all[x.type] ??= x[OF].kind === 'file' ? x[OF].what : new Blob([x[OF].what], { type: x.type }); return Object.keys(all).length ? [new ClipboardItem(all)] : []; }
    async writeText(s) { need(arguments, 1); n.go(String(s), 'copy', ''); }
    async write(list) {
      need(arguments, 1); const l = [...list]; for (const x of l) if (!(x instanceof ClipboardItem)) refuse('this takes a list of `ClipboardItem`s'); if (!l.length) return; if (l.length > 1) throw denied('one thing at a time');
      const all = []; for (const t of l[0].types) { if (!isKind(t)) throw denied(`\`${t}\` cannot be put on the clipboard`); const v = await l[0][OF].all.get(t); if (v instanceof Blob && v.type && v.type.split(';')[0] !== t.split(';')[0]) throw denied(`what is said to be \`${t}\` is \`${v.type}\``); all.push([t, v]); }
      for (const [t] of all) if (t !== 'text/plain' && t !== 'text/html') n.missing(`\`${t}\` on the clipboard: only text and markup are handed over`);
      const of = async t => { const e = all.find(e => e[0] === t); return !e ? '' : e[1] instanceof Blob ? await e[1].text() : String(e[1]); }; if (!all.some(e => /^text\/(plain|html)$/.test(e[0]))) throw denied('there is neither text nor markup in it'); n.go(await of('text/plain'), 'copy', await of('text/html'));
    }
  }

  // ── leave ──
  // Nobody is asked anything here, so what is not allowed now stays that way.
  const NAMES = 'accelerometer ambient-light-sensor background-fetch background-sync bluetooth camera captured-surface-control clipboard-read clipboard-write display-capture geolocation gyroscope idle-detection keyboard-lock local-fonts magnetometer microphone midi nfc notifications payment-handler periodic-background-sync persistent-storage pointer-lock push screen-wake-lock speaker-selection storage-access top-level-storage-access window-management xr-spatial-tracking'.split(' ');
  class PermissionStatus extends EventTarget { constructor(k) { secret(k); super(); } }
  reads(PermissionStatus, { name: s => s.name, state: s => s.state }); handlers(PermissionStatus.prototype, 'change');
  class Permissions {
    constructor(k) { secret(k); }
    async query(o) {
      need(arguments, 1); if (o === null || typeof o !== 'object' || o.name === undefined) refuse('`query` takes the name of a permission'); const name = String(o.name); if (!NAMES.includes(name)) refuse(`\`${name}\` is no permission`);
      return some(PermissionStatus, { name, state: name === 'clipboard-write' || name === 'persistent-storage' ? 'granted' : name === 'clipboard-read' ? 'prompt' : 'denied' });
    }
  }
  class StorageManager {
    constructor(k) { secret(k); }
    async persisted() { return true; } async persist() { return true; }
    async estimate() { origin(); return { quota: 1073741824, usage: 0 }; }
    async getDirectory() { n.missing('files of the site (`navigator.storage.getDirectory`)'); bad('there are no files here', 'SecurityError'); }
  }
  class UserActivation { constructor(k) { secret(k); } }
  reads(UserActivation, { hasBeenActive: hasActed, isActive: isActing });

  // Nobody can say where the device is, so whoever asks hears what a person answers who does not want to tell.
  class GeolocationPositionError { constructor(k) { secret(k); } }
  reads(GeolocationPositionError, { code: s => s.code, message: s => s.message });
  for (const o of [GeolocationPositionError, GeolocationPositionError.prototype]) ['PERMISSION_DENIED', 'POSITION_UNAVAILABLE', 'TIMEOUT'].forEach((k, i) => define(o, k, { value: i + 1, enumerable: true }));
  const place = (a, good, wrong) => {
    need(a, 1); if (typeof good !== 'function' || (wrong !== undefined && wrong !== null && typeof wrong !== 'function')) refuse('this takes functions');
    n.missing('the place of the device (`navigator.geolocation`)');
    if (wrong) later(() => wrong(some(GeolocationPositionError, { code: 1, message: 'User denied Geolocation' })));
  };
  let watches = 0;
  class Geolocation {
    constructor(k) { secret(k); }
    clearWatch(id) { need(arguments, 1); }
    getCurrentPosition(good, wrong = null) { place(arguments, good, wrong); }
    watchPosition(good, wrong = null) { place(arguments, good, wrong); return ++watches; }
  }

  // What this window had is free again for others.
  function letGo() { for (const o of S.locks?.values() ?? []) { const mine = o.held.some(x => x.me === me) || o.waits.some(x => x.me === me); o.held = o.held.filter(x => x.me !== me); o.waits = o.waits.filter(x => x.me !== me); if (mine) settle(o); } }
  for (const C of [LockManager, Lock, Cache, CacheStorage, Clipboard, ClipboardItem, Permissions, PermissionStatus, StorageManager, UserActivation, Geolocation, GeolocationPositionError]) tagged(listed(C));
  return { LockManager, Lock, Cache, CacheStorage, Clipboard, ClipboardItem, Permissions, PermissionStatus, StorageManager, UserActivation, Geolocation, GeolocationPositionError, letGo, geolocation: some(Geolocation, {}), caches: some(CacheStorage, {}), locks: some(LockManager, {}), clipboard: some(Clipboard, {}), permissions: some(Permissions, {}), storage: some(StorageManager, {}), userActivation: some(UserActivation, {}) };
}
