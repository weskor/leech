// ── databases ──

let databases = null;
const inBases = () => databases ??= makeDatabases();
lazily(inBases, 'IDBFactory IDBDatabase IDBTransaction IDBRequest IDBOpenDBRequest IDBObjectStore IDBIndex IDBKeyRange IDBCursor IDBCursorWithValue IDBVersionChangeEvent IDBRecord DOMStringList');
define(G, 'indexedDB', { get: () => inBases().it, set: undefined, enumerable: true, configurable: true });
// By the steps of the Indexed Database standard, all of it in memory. What an object of a script knows is in an object of its own under `O`.
// `troubles.n` counts what went wrong in scripts, `tidy.f` runs when the promises have had their turn, and `freely` lets them have it after every listener.
// later: n G refuse bad define listed tagged handlers kinds send trust later structuredClone troubles tidy freely EventTarget Event DOMException kindIn S savedOf inPacker OF WAIT OVER
function makeDatabases() {
  const O = n.hidden('idb'), wrong = (text, name) => new DOMException(text, name), secret = v => { if (v !== WAIT) refuse('Illegal constructor'); };
  const own = (x, what) => { const s = x === null || x === undefined ? undefined : x[O]; if (!s || !s.is.startsWith(what.name)) refuse(`this is no ${what.name}`); return s; };
  const some = (C, s, is = C.name) => { const x = new C(WAIT); x[O] = s; s.me = x; s.is = is; return x; };
  const reads = (C, o) => { for (const k of Object.keys(o)) define(C.prototype, k, { get: { get [k]() { return o[k](own(this, C)); } }.__lookupGetter__(k), enumerable: true, configurable: true }); return tagged(listed(C)); };
  class DOMStringList {
    constructor(key) { secret(key); }
    item(i) { return this[O].l[i >>> 0] ?? null; }
    contains(s) { return this[O].l.includes(String(s)); }
  }
  reads(DOMStringList, { length: s => s.l.length }); define(DOMStringList.prototype, Symbol.iterator, { value: Array.prototype.values, writable: true, configurable: true });
  const names = l => { l = [...l].sort((a, b) => a < b ? -1 : a > b ? 1 : 0); const x = some(DOMStringList, { l }); l.forEach((v, i) => define(x, i, { value: v, enumerable: true, configurable: true })); return x; };

  // ── keys ──
  // A number or a text is itself, a list is a list; a day is `{ t: 2, v }` and bytes are `{ t: 4, v }`.
  const rank = k => typeof k === 'number' ? 1 : typeof k === 'string' ? 3 : Array.isArray(k) ? 5 : k.t;
  function cmp(a, b) {
    const x = rank(a), y = rank(b); if (x !== y) return x < y ? -1 : 1;
    if (x === 2) return a.v < b.v ? -1 : a.v > b.v ? 1 : 0;
    if (x < 4) return a < b ? -1 : a > b ? 1 : 0;
    const p = x === 4 ? a.v : a, q = x === 4 ? b.v : b;
    for (let i = 0; i < p.length && i < q.length; i++) { const c = x === 4 ? p[i] - q[i] : cmp(p[i], q[i]); if (c) return c < 0 ? -1 : 1; }
    return Math.sign(p.length - q.length);
  }
  // Undefined when it is no key.
  function toKey(v, seen = []) {
    if (typeof v === 'number') return v !== v ? undefined : v === 0 ? 0 : v; if (typeof v === 'string') return v;
    if (typeof v !== 'object' || v === null) return undefined;
    const kind = kindIn(v);
    if (kind === 'Date') { const t = +v; return t !== t ? undefined : { t: 2, v: t }; }
    if (kind === 'ArrayBuffer' || ArrayBuffer.isView(v)) { const own = kind === 'ArrayBuffer', b = own ? v : v.buffer; if (b.detached) return undefined; return { t: 4, v: own ? new Uint8Array(v).slice() : new Uint8Array(b, v.byteOffset, v.byteLength).slice() }; }
    if (!Array.isArray(v) || seen.includes(v) || seen.length > 200) return undefined;
    seen.push(v); const l = [], len = v.length;
    for (let i = 0; i < len; i++) { if (!Object.hasOwn(v, i)) return undefined; const k = toKey(v[i], seen); if (k === undefined) return undefined; l.push(k); }
    seen.pop(); return l;
  }
  const fromKey = k => k === undefined ? undefined : Array.isArray(k) ? k.map(fromKey) : typeof k !== 'object' ? k : k.t === 2 ? new Date(k.v) : k.v.slice().buffer;
  const key = v => { const k = toKey(v); if (k === undefined) bad('this cannot be a key', 'DataError'); return k; };

  class IDBKeyRange {
    constructor(k) { secret(k); }
    static only(v) { need(arguments, 1); const k = key(v); return some(IDBKeyRange, { lo: k, hi: k, loOpen: false, hiOpen: false }); }
    static lowerBound(v, open = false) { need(arguments, 1); return some(IDBKeyRange, { lo: key(v), hi: undefined, loOpen: !!open, hiOpen: true }); }
    static upperBound(v, open = false) { need(arguments, 1); return some(IDBKeyRange, { lo: undefined, hi: key(v), loOpen: true, hiOpen: !!open }); }
    static bound(a, b, aOpen = false, bOpen = false) { need(arguments, 2); const lo = key(a), hi = key(b), c = cmp(lo, hi); if (c > 0 || (c === 0 && (aOpen || bOpen))) bad('there is nothing between these', 'DataError'); return some(IDBKeyRange, { lo, hi, loOpen: !!aOpen, hiOpen: !!bOpen }); }
    includes(v) { const r = own(this, IDBKeyRange); need(arguments, 1); const k = key(v); return from(r, k) && !past(r, k); }
  }
  const need = (a, k) => { if (a.length < k) refuse('something is missing here'); };
  reads(IDBKeyRange, { lower: r => fromKey(r.lo), upper: r => fromKey(r.hi), lowerOpen: r => r.loOpen, upperOpen: r => r.hiOpen });
  const ALL = { lo: undefined, hi: undefined };
  const from = (r, k) => { if (r.lo === undefined) return true; const c = cmp(k, r.lo); return c > 0 || (c === 0 && !r.loOpen); }, past = (r, k) => { if (r.hi === undefined) return false; const c = cmp(k, r.hi); return c > 0 || (c === 0 && r.hiOpen); };
  const isRange = v => v !== null && typeof v === 'object' && v[O]?.is === 'IDBKeyRange';
  const rangeOf = (v, must) => { if (isRange(v)) return v[O]; if (v === undefined || v === null) { if (must) bad('a key is missing', 'DataError'); return ALL; } const k = key(v); return { lo: k, hi: k, loOpen: false, hiOpen: false }; };

  // ── what is kept ──
  // Entries in order, in blocks so that one more does not move all others. An entry of a store is `{ k, v }`, one of an index `{ k, p, e }` with the key and entry it stands for.
  class Rows {
    constructor() { this.l = [[]]; this.n = 0; }
    // Where the first entry stands for which `f` holds, as it does for all after it. Past the end when there is none.
    first(f) {
      let a = 0, b = this.l.length;
      while (a < b) { const m = (a + b) >> 1, x = this.l[m]; if (x.length && f(x[x.length - 1])) b = m; else a = m + 1; }
      if (a === this.l.length) return [a, 0];
      const x = this.l[a]; let i = 0, j = x.length - 1;
      while (i < j) { const m = (i + j) >> 1; if (f(x[m])) j = m; else i = m + 1; }
      return [a, i];
    }
    at([a, i]) { return this.l[a]?.[i]; }
    next(p) { if (++p[1] >= this.l[p[0]].length) { p[0]++; p[1] = 0; } return p; }
    back(p) { if (--p[1] < 0) { p[0]--; p[1] = p[0] < 0 ? 0 : this.l[p[0]].length - 1; } return p; }
    add(e, f) {
      this.n++; let [a, i] = this.first(f); if (a === this.l.length) { a--; i = this.l[a].length; }
      const x = this.l[a]; if (i === x.length) x.push(e); else x.splice(i, 0, e);
      if (x.length > 512) this.l.splice(a + 1, 0, x.splice(i >= 512 ? 500 : 256));
    }
    cut([a, i]) { this.n--; this.l[a].splice(i, 1); if (!this.l[a].length && this.l.length > 1) this.l.splice(a, 1); }
  }
  const onward = (e, k, p) => { const c = cmp(e.k, k); return c > 0 || (c === 0 && (p === undefined || cmp(e.p, p) >= 0)); };
  const find = (rows, k, p) => { const at = rows.first(e => onward(e, k, p)), e = rows.at(at); return e && cmp(e.k, k) === 0 && (p === undefined || cmp(e.p, p) === 0) ? at : null; };
  // What is in a range, one way or the other.
  function* walk(rows, r, dir) {
    const once = dir.endsWith('unique'); let was;
    if (dir[0] === 'n') for (let p = rows.first(e => from(r, e.k)), e; (e = rows.at(p)) && !past(r, e.k); rows.next(p)) { if (once && was !== undefined && cmp(was, e.k) === 0) continue; was = e.k; yield e; }
    else for (let p = rows.back(rows.first(e => past(r, e.k))), e; (e = rows.at(p)) && from(r, e.k); rows.back(p)) { if (once) { if (was !== undefined && cmp(was, e.k) === 0) continue; was = e.k; yield rows.at(find(rows, e.k)); } else yield e; }
  }
  const lay = (t, rows, e) => { rows.add(e, x => onward(x, e.k, e.p)); t.undo.push(on => { if (on) rows.add(e, x => onward(x, e.k, e.p)); else { const p = find(rows, e.k, e.p); if (p) rows.cut(p); } }); };
  const take = (t, rows, p) => { const e = rows.at(p); rows.cut(p); t.undo.push(on => { if (on) rows.cut(find(rows, e.k, e.p)); else rows.add(e, x => onward(x, e.k, e.p)); }); };

  // ── ways into a value ──
  const goodPath = p => typeof p === 'string' ? p === '' || p.split('.').every(s => /^[$_\p{ID_Start}][$_\u200c\u200d\p{ID_Continue}]*$/u.test(s)) : p.length > 0 && p.every(s => typeof s === 'string' && goodPath(s));
  const asPath = p => p !== null && typeof p === 'object' && typeof p[Symbol.iterator] === 'function' ? Array.from(p, String) : String(p);
  function follow(v, path) {
    if (Array.isArray(path)) { const l = []; for (const p of path) { const x = follow(v, p); if (x === undefined) return undefined; l.push(x); } return l; }
    if (path === '') return v;
    for (const s of path.split('.')) {
      if (typeof v === 'string' && s === 'length') v = v.length;
      else if (v === null || typeof v !== 'object') return undefined;
      else if (['Blob', 'File'].includes(kindIn(v)) && (s === 'size' || s === 'type')) v = v[s];
      else if (kindIn(v) === 'File' && (s === 'name' || s === 'lastModified')) v = v[s];
      else if (Object.hasOwn(v, s)) v = v[s]; else return undefined;
      if (v === undefined) return undefined;
    }
    return v;
  }
  const canPut = (v, path) => { const l = path.split('.'); l.pop(); for (const s of l) { if (v === null || typeof v !== 'object') return false; if (!Object.hasOwn(v, s)) return true; v = v[s]; } return v !== null && typeof v === 'object'; };
  const putIn = (v, path, k) => { const l = path.split('.'), last = l.pop(); for (const s of l) { if (!Object.hasOwn(v, s)) define(v, s, { value: {}, writable: true, enumerable: true, configurable: true }); v = v[s]; } define(v, last, { value: k, writable: true, enumerable: true, configurable: true }); };
  // The keys that an entry has in an index.
  function keysIn(ix, v) {
    const x = follow(v, ix.path); if (x === undefined) return [];
    if (!ix.multi || !Array.isArray(x)) { const k = toKey(x); return k === undefined ? [] : [k]; }
    const l = []; for (const y of x) { let k; try { k = toKey(y); } catch (_) {} if (k !== undefined && !l.some(z => cmp(z, k) === 0)) l.push(k); } return l;
  }
  const FULL = 2 ** 53;
  function store(t, s, v, k, only) {
    if (k === undefined) { if (s.gen === Infinity) throw wrong('there are no numbers left', 'ConstraintError'); k = s.gen; bump(t, s, k); if (s.path !== null) putIn(v, s.path, k); }
    else if (s.auto && typeof k === 'number' && k >= s.gen) bump(t, s, Math.floor(k));
    const at = find(s.rows, k); if (at && only) throw wrong('there is one with this key already', 'ConstraintError');
    const l = [];
    for (const ix of s.on) for (const x of keysIn(ix, v)) { if (ix.unique) { const p = find(ix.rows, x); if (p && cmp(ix.rows.at(p).p, k) !== 0) throw wrong(`\`${ix.name}\` has this already`, 'ConstraintError'); } l.push([ix, x]); }
    if (at) erase(t, s, at);
    const e = { k, v }; lay(t, s.rows, e); for (const [ix, x] of l) lay(t, ix.rows, { k: x, p: k, e });
    return k;
  }
  const bump = (t, s, k) => { const was = s.gen, now = k >= FULL ? Infinity : k + 1; s.gen = now; t.undo.push(on => { s.gen = on ? now : was; }); };
  function erase(t, s, at) { const e = s.rows.at(at); for (const ix of s.on) for (const x of keysIn(ix, e.v)) { const p = find(ix.rows, x, e.k); if (p) take(t, ix.rows, p); } take(t, s.rows, at); }
  // An index is there for scripts at once, but goes along with the store only when its turn comes.
  const turnOn = (t, s, ix, on) => { const set = on => { if (on) s.on.add(ix); else s.on.delete(ix); }; if (s.on.has(ix) !== on) { set(on); t.undo.push(back => set(back ? on : !on)); } };
  function fillIndex(t, s, ix) {
    for (const e of walk(s.rows, ALL, 'next')) for (const x of keysIn(ix, e.v)) { if (ix.unique && find(ix.rows, x)) throw wrong(`\`${ix.name}\` would have something twice`, 'ConstraintError'); lay(t, ix.rows, { k: x, p: e.k, e }); }
  }

  // ── transactions ──
  // All windows of a site have the same databases. What is told to a script goes by `home`, the functions of the window it is of.
  const site = (S.bases ??= new Map()).get(n.origin()) ?? { all: new Map(), lines: new Map(), live: [] }, { all, lines, live } = site, home = {}; S.bases.set(n.origin(), site);
  // Tells of something, with the transaction open to more in the meantime. True when nobody called it off; `t.bad` when a listener failed.
  function tell(at, type, o, C = Event, t = null) {
    let ok = false; const was = troubles.n;
    freely(() => { if (t && t.state === 'idle') t.state = 'active'; ok = send(at, trust(new C(type, o))); if (t && t.state === 'active') t.state = 'idle'; });
    if (t) t.bad = troubles.n !== was; return ok;
  }
  const fresh = new Set();
  tidy.f = () => { if (fresh.size) { const l = [...fresh]; fresh.clear(); for (const t of l) { if (t.state === 'active') t.state = 'idle'; rests(t); } } };
  function begin(conn, scope, mode, strict) {
    // `undo` has what was done in it, each a function that takes it back, or does it once more when told so.
    const t = { conn, scope, mode, strict, state: 'active', q: [], undo: [], error: null, started: false, ticking: false, handles: new Map(), bad: false, after: null, ask: null, home, last: null };
    some(IDBTransaction, t); t.me[OVER] = conn.me; live.push(t); conn.txs.add(t); return t;
  }
  function starts() {
    for (let i = 0; i < live.length; i++) {
      const t = live[i]; if (t.started) continue;
      if (live.slice(0, i).some(o => o.conn.db === t.conn.db && (o.mode !== 'readonly' || t.mode !== 'readonly') && t.scope.some(s => o.scope.includes(s)))) continue;
      t.started = true; if (t.q.length) t.home.ticks(t); else if (t.state === 'idle') t.home.rests(t);
    }
  }
  // Nothing is left to do in it.
  function rests(t) { if (!t.started) { starts(); return; } if (t.q.length) { ticks(t); return; } if (t.state === 'idle') { t.state = 'committing'; } if (t.state === 'committing' && !t.ticking) { t.ticking = true; later(() => over(t)); } }
  const leaves = t => { if (!live.includes(t)) return; if (t.mode === 'versionchange') t.last = namesIn(t); live.splice(live.indexOf(t), 1); t.conn.txs.delete(t); if (t.conn.closing) shut(t.conn); starts(); };
  const namesIn = t => t.scope.filter(s => !s.gone).map(s => s.name);
  function over(t) {
    if (t.state !== 'committing') return;
    t.state = 'finished'; t.undo = []; if (t.mode === 'versionchange') t.conn.up = null;
    leaves(t); t.after?.(true); tell(t.me, 'complete'); if (t.ask) t.ask.t = null;
  }
  function ticks(t) { if (t.started && !t.ticking && t.q.length) { t.ticking = true; later(() => tick(t)); } }
  function tick(t) {
    t.ticking = false; if (t.state === 'finished' || !t.q.length) return;
    const op = t.q.shift(), q = op.q; let v, e = null, undo = t.undo.length;
    try { v = op.f(); } catch (x) { e = x instanceof DOMException ? x : wrong(String(x?.message ?? x), 'UnknownError'); while (t.undo.length > undo) t.undo.pop()(false); }
    if (!q) { if (e) abort(t, e); else rests(t); return; }
    q.done = true; q.result = e ? undefined : v; q.error = e;
    if (!e) { tell(q.me, 'success', undefined, Event, t); if (t.bad) failed(t); }
    else { const go = tell(q.me, 'error', { bubbles: true, cancelable: true }, Event, t); if (t.bad) failed(t); else if (go) abort(t, e); }
    if (t.state !== 'finished') rests(t);
  }
  const failed = t => { if (t.state !== 'committing') abort(t, wrong('a listener failed', 'AbortError')); };
  function abort(t, e) {
    if (t.state === 'finished') return;
    while (t.undo.length) t.undo.pop()(false);
    t.state = 'finished'; t.error = e; const l = t.q; t.q = [];
    for (const { q } of l) if (q) later(() => { q.done = true; q.result = undefined; q.error = wrong('the transaction was given up', 'AbortError'); tell(q.me, 'error', { bubbles: true, cancelable: true }); });
    later(() => { if (t.mode === 'versionchange') t.conn.up = null; leaves(t); tell(t.me, 'abort', { bubbles: true }); if (t.ask) t.ask.t = null; t.after?.(false); });
  }
  const open = t => { if (t.state !== 'active') bad('the transaction is not open any more', 'TransactionInactiveError'); };
  const writes = t => { open(t); if (t.mode === 'readonly') bad('the transaction only reads', 'ReadOnlyError'); };
  function asks(t, source, f, q) {
    // A method lent from another window.
    if (t.home !== home) return t.home.asks(t, source, f, q);
    if (!q) { q = { source, t }; some(IDBRequest, q); q.me[OVER] = t.me; }
    q.done = false; q.result = undefined; q.error = null; t.q.push({ q, f }); if (t.started) ticks(t); return q.me;
  }
  // While a value is copied, what is in it can't use the transaction.
  const copy = (t, v) => { t.state = 'idle'; try { return structuredClone(v); } finally { t.state = 'active'; } };

  class IDBRequest extends EventTarget { constructor(k) { secret(k); super(); } }
  const isDone = q => { if (!q.done) bad('there is no answer yet', 'InvalidStateError'); };
  handlers(IDBRequest.prototype, 'success error');
  reads(IDBRequest, { result: q => { isDone(q); return q.result; }, error: q => { isDone(q); return q.error; }, source: q => q.source, transaction: q => q.t?.me ?? null, readyState: q => q.done ? 'done' : 'pending' });
  class IDBOpenDBRequest extends IDBRequest { constructor(k) { super(k); } }
  handlers(IDBOpenDBRequest.prototype, 'blocked upgradeneeded'); tagged(listed(IDBOpenDBRequest));
  class IDBVersionChangeEvent extends Event { constructor(type, o) { super(type, o); this[O] = { is: 'IDBVersionChangeEvent', old: Math.trunc(+(o?.oldVersion ?? 0)), now: o?.newVersion == null ? null : Math.trunc(+o.newVersion) }; } }
  reads(IDBVersionChangeEvent, { oldVersion: s => s.old, newVersion: s => s.now });

  class IDBTransaction extends EventTarget {
    constructor(k) { secret(k); super(); }
    objectStore(name) { const t = own(this, IDBTransaction); need(arguments, 1); name = String(name); if (t.state === 'finished') bad('the transaction has ended', 'InvalidStateError'); const s = t.scope.find(s => s.name === name && !s.gone); if (!s) bad(`the transaction has no \`${name}\``, 'NotFoundError'); return storeIn(t, s); }
    commit() { const t = own(this, IDBTransaction); if (t.state !== 'active') bad('the transaction is not open any more', 'InvalidStateError'); fresh.delete(t); t.state = 'committing'; rests(t); }
    abort() { const t = own(this, IDBTransaction); if (t.state === 'committing' || t.state === 'finished') bad('the transaction has ended', 'InvalidStateError'); abort(t, null); }
  }
  handlers(IDBTransaction.prototype, 'abort complete error');
  reads(IDBTransaction, { objectStoreNames: t => names(t.last ?? namesIn(t)), mode: t => t.mode, durability: t => t.strict, db: t => t.conn.me, error: t => t.error });
  const storeIn = (t, s) => { let h = t.handles.get(s); if (!h) { h = { s, t, ixs: new Map(), name: s.name }; t.handles.set(s, h); some(IDBObjectStore, h); } return h.me; };

  // ── stores and what finds things in them ──
  const MODES = ['next', 'nextunique', 'prev', 'prevunique'], way = d => { d = String(d); if (!MODES.includes(d)) refuse(`\`${d}\` is no way to go`); return d; };
  const count = v => { if (v === undefined) return Infinity; v = +v; if (!isFinite(v) || (v = Math.trunc(v)) < 0 || v > 4294967295) refuse('this is no such number'); return v || Infinity; };
  const there = h => { if (h.s.gone || h.ix?.gone) bad('this was taken away', 'InvalidStateError'); }, rowsOf = h => (h.ix ?? h.s).rows, valueOf = e => structuredClone((e.e ?? e).v);
  const first = (h, r) => { const e = walk(rowsOf(h), r, 'next').next().value; return e; };
  const many = (h, a, b, C, get) => {
    let q = a, c = b, d = 'next';
    // Either a key or a range, or an object that says more.
    if (C || (a !== null && typeof a === 'object' && !isRange(a) && !['Date', 'ArrayBuffer'].includes(kindIn(a)) && !Array.isArray(a) && !ArrayBuffer.isView(a))) { const o = a ?? {}; c = o.count; d = o.direction === undefined ? 'next' : way(o.direction); q = o.query; }
    const most = count(c); there(h); open(h.t); const r = rangeOf(q);
    return asks(h.t, h.me, () => { const l = []; for (const e of walk(rowsOf(h), r, d)) { l.push(get(e)); if (l.length >= most) break; } return l; });
  };
  const READS = {
    get(q) { const h = this[O]; need(arguments, 1); there(h); open(h.t); const r = rangeOf(q, true); return asks(h.t, this, () => { const e = first(h, r); return e && valueOf(e); }); },
    getKey(q) { const h = this[O]; need(arguments, 1); there(h); open(h.t); const r = rangeOf(q, true); return asks(h.t, this, () => { const e = first(h, r); return e && fromKey(e.p ?? e.k); }); },
    getAll(q, c) { return many(this[O], q, c, false, valueOf); },
    getAllKeys(q, c) { return many(this[O], q, c, false, e => fromKey(e.p ?? e.k)); },
    getAllRecords(o) { return many(this[O], o, undefined, true, e => some(IDBRecord, { k: fromKey(e.k), p: fromKey(e.p ?? e.k), v: valueOf(e) })); },
    count(q) { const h = this[O]; there(h); open(h.t); const r = rangeOf(q); return asks(h.t, this, () => { if (r.lo === undefined && r.hi === undefined) return rowsOf(h).n; let k = 0; for (const _ of walk(rowsOf(h), r, 'next')) k++; return k; }); },
    openCursor(q, d = 'next') { return cursor(this[O], q, d, true); },
    openKeyCursor(q, d = 'next') { return cursor(this[O], q, d, false); },
  };
  for (const k of ['getAll', 'getAllKeys', 'getAllRecords', 'count', 'openCursor', 'openKeyCursor']) define(READS[k], 'length', { value: 0, configurable: true });
  class IDBRecord { constructor(k) { secret(k); } }
  reads(IDBRecord, { key: r => r.k, primaryKey: r => r.p, value: r => r.v });
  // Only while the database is made new may its stores and indexes change.
  const upgrades = (h, taken) => { if (h.t.mode !== 'versionchange') bad('this is for `upgradeneeded` only', 'InvalidStateError'); there(h); open(h.t); };
  const rename = (h, x, all, name) => { const was = x.name; if (was === name) return; if (all.has(name)) bad(`there is a \`${name}\` already`, 'ConstraintError'); const set = to => { all.delete(x.name); x.name = to; all.set(to, x); }; set(name); h.name = name; h.t.undo.push(on => { set(on ? name : was); if (x.by !== h.t) h.name = x.name; }); };
  function puts(h, v, k, only) {
    const { s, t } = h; there(h); writes(t);
    if (s.path !== null && k !== undefined) bad('the key is in the value here', 'DataError');
    if (s.path === null && !s.auto && k === undefined) bad('a key is missing', 'DataError');
    if (k !== undefined) k = key(k);
    v = copy(t, v);
    if (s.path !== null) { const x = follow(v, s.path); if (x !== undefined) k = key(x); else if (!s.auto) bad('there is no key in the value', 'DataError'); else if (!canPut(v, s.path)) bad('there is no place for a key in the value', 'DataError'); }
    return asks(t, h.me, () => fromKey(store(t, s, v, k, only)));
  }
  class IDBObjectStore {
    constructor(k) { secret(k); }
    get name() { return own(this, IDBObjectStore).name; }
    set name(v) { const h = own(this, IDBObjectStore); v = String(v); upgrades(h); rename(h, h.s, h.t.conn.db.stores, v); }
    put(v, k) { const h = own(this, IDBObjectStore); need(arguments, 1); return puts(h, v, k, false); }
    add(v, k) { const h = own(this, IDBObjectStore); need(arguments, 1); return puts(h, v, k, true); }
    delete(q) { const h = own(this, IDBObjectStore), { s, t } = h; need(arguments, 1); there(h); writes(t); const r = rangeOf(q, true); return asks(t, this, () => { for (;;) { const p = s.rows.first(e => from(r, e.k)), e = s.rows.at(p); if (!e || past(r, e.k)) return undefined; erase(t, s, p); } }); }
    clear() { const h = own(this, IDBObjectStore), { s, t } = h; there(h); writes(t); return asks(t, this, () => { for (const x of [s, ...s.on]) { const was = x.rows, now = x.rows = new Rows(); t.undo.push(on => { x.rows = on ? now : was; }); } }); }
    index(name) { const h = own(this, IDBObjectStore); need(arguments, 1); name = String(name); if (h.s.gone || h.t.state === 'finished') bad('the transaction has ended', 'InvalidStateError'); const ix = h.s.ixs.get(name); if (!ix) bad(`there is no index \`${name}\``, 'NotFoundError'); return indexIn(h, ix); }
    createIndex(name, path, o) {
      const h = own(this, IDBObjectStore), { s, t } = h; need(arguments, 2); name = String(name); path = asPath(path); o ??= {}; const multi = !!o.multiEntry, unique = !!o.unique;
      upgrades(h); if (s.ixs.has(name)) bad(`there is a \`${name}\` already`, 'ConstraintError'); if (!goodPath(path)) bad('this is no way into a value', 'SyntaxError'); if (multi && Array.isArray(path)) bad('a list of ways cannot be `multiEntry`', 'InvalidAccessError');
      const ix = { name, path, multi, unique, rows: new Rows(), gone: false, by: t }; s.ixs.set(name, ix); t.undo.push(on => { ix.gone = !on; if (on) s.ixs.set(ix.name, ix); else s.ixs.delete(ix.name); });
      t.q.push({ q: null, f: () => { fillIndex(t, s, ix); turnOn(t, s, ix, true); } }); ticks(t); return indexIn(h, ix);
    }
    deleteIndex(name) { const h = own(this, IDBObjectStore), { s, t } = h; need(arguments, 1); name = String(name); upgrades(h); const ix = s.ixs.get(name); if (!ix) bad(`there is no index \`${name}\``, 'NotFoundError'); ix.gone = true; s.ixs.delete(name); t.undo.push(on => { ix.gone = !!on; if (on) s.ixs.delete(name); else s.ixs.set(name, ix); }); t.q.push({ q: null, f: () => turnOn(t, s, ix, false) }); ticks(t); }
  }
  const pathOf = x => Array.isArray(x.path) ? x.shown ??= [...x.path] : x.path;
  const mix = (C, l) => { for (const k of l) define(C.prototype, k, { value: READS[k], writable: true, enumerable: true, configurable: true }); };
  mix(IDBObjectStore, Object.keys(READS)); reads(IDBObjectStore, { keyPath: h => h.path1 ??= pathOf({ path: h.s.path }), indexNames: h => names(h.s.gone ? [] : h.s.ixs.keys()), transaction: h => h.t.me, autoIncrement: h => h.s.auto });
  const indexIn = (h, ix) => { let x = h.ixs.get(ix); if (!x) { x = { s: h.s, t: h.t, ix, up: h, name: ix.name }; h.ixs.set(ix, x); some(IDBIndex, x); } return x.me; };
  class IDBIndex {
    constructor(k) { secret(k); }
    get name() { return own(this, IDBIndex).name; }
    set name(v) { const h = own(this, IDBIndex); v = String(v); upgrades(h); rename(h, h.ix, h.s.ixs, v); }
  }
  mix(IDBIndex, Object.keys(READS)); reads(IDBIndex, { objectStore: h => h.up.me, keyPath: h => h.path1 ??= pathOf({ path: h.ix.path }), multiEntry: h => h.ix.multi, unique: h => h.ix.unique });

  // ── going through them ──
  function cursor(h, q, d, whole) {
    if (h.t.home !== home) return h.t.home.cursor(h, q, d, whole);
    d = way(d); there(h); open(h.t); const r = rangeOf(q), c = { h, r, d, whole, at: undefined, p: undefined, e: null, got: false, q: null };
    const back = asks(h.t, h.me, () => steps(c)); c.q = back[O]; return back;
  }
  function steps(c, k, p, times = 1) {
    const rows = rowsOf(c.h), up = c.d[0] === 'n', once = c.d.endsWith('unique'); let e;
    while (times-- > 0) {
      let at;
      if (up) {
        at = rows.first(e => from(c.r, e.k) && (k === undefined || onward(e, k, p)) && (c.at === undefined || (() => { const x = cmp(e.k, c.at); return x > 0 || (x === 0 && !once && !!c.h.ix && cmp(e.p, c.p) > 0); })()));
        e = rows.at(at); if (e && past(c.r, e.k)) e = undefined;
      } else {
        // The last one before all that are too far on.
        at = rows.back(rows.first(e => past(c.r, e.k) || (k !== undefined && (() => { const x = cmp(e.k, k); return x > 0 || (x === 0 && p !== undefined && cmp(e.p, p) > 0); })()) || (c.at !== undefined && (() => { const x = cmp(e.k, c.at); return x > 0 || (x === 0 && (once || !c.h.ix || cmp(e.p, c.p) >= 0)); })())));
        e = rows.at(at); if (e && !from(c.r, e.k)) e = undefined;
        if (e && once) e = rows.at(find(rows, e.k));
      }
      if (!e) { c.e = null; c.at = undefined; c.over = true; c.key = c.pk = undefined; return null; }
      c.at = e.k; c.p = e.p ?? e.k;
    }
    c.e = e; c.got = true; c.key = fromKey(c.at); c.pk = c.h.ix ? fromKey(c.p) : c.key; if (c.whole) c.v = valueOf(e);
    return c.me ?? some(c.whole ? IDBCursorWithValue : IDBCursor, c);
  }
  const goes = c => { open(c.h.t); there(c.h); if (!c.got) bad('the cursor is on its way, or past the end', 'InvalidStateError'); };
  const again = (c, ...a) => { c.got = false; asks(c.h.t, null, () => steps(c, ...a), c.q); };
  class IDBCursor {
    constructor(k) { secret(k); }
    advance(k) { const c = own(this, IDBCursor); need(arguments, 1); k = +k; if (!isFinite(k) || (k = Math.trunc(k)) < 1 || k > 4294967295) refuse('this is no such number'); goes(c); again(c, undefined, undefined, k); }
    continue(k) { const c = own(this, IDBCursor); goes(c); if (k !== undefined) { k = key(k); const x = cmp(k, c.at); if (c.d[0] === 'n' ? x <= 0 : x >= 0) bad('the cursor is past that already', 'DataError'); } again(c, k); }
    continuePrimaryKey(k, p) {
      const c = own(this, IDBCursor); need(arguments, 2); open(c.h.t); there(c.h); if (!c.h.ix || c.d.endsWith('unique')) bad('this cursor has no second key to go by', 'InvalidAccessError'); if (!c.got) bad('the cursor is on its way, or past the end', 'InvalidStateError');
      k = key(k); p = key(p); const x = cmp(k, c.at) || cmp(p, c.p); if (c.d === 'next' ? x <= 0 : x >= 0) bad('the cursor is past that already', 'DataError'); again(c, k, p);
    }
    update(v) {
      const c = own(this, IDBCursor), { s, t } = c.h; need(arguments, 1); writes(t); there(c.h); if (!c.got || !c.whole) bad('the cursor stands on no value', 'InvalidStateError');
      v = copy(t, v); const k = c.p; if (s.path !== null) { const x = follow(v, s.path), y = x === undefined ? undefined : toKey(x); if (y === undefined || cmp(y, k) !== 0) bad('the key in the value is another one', 'DataError'); }
      return asks(t, this, () => fromKey(store(t, s, v, k, false)));
    }
    delete() { const c = own(this, IDBCursor), { s, t } = c.h; writes(t); there(c.h); if (!c.got || !c.whole) bad('the cursor stands on no value', 'InvalidStateError'); const k = c.p; return asks(t, this, () => { const at = find(s.rows, k); if (at) erase(t, s, at); }); }
  }
  reads(IDBCursor, { source: c => c.h.me, direction: c => c.d, key: c => c.key, primaryKey: c => c.pk, request: c => c.q.me });
  class IDBCursorWithValue extends IDBCursor {}
  reads(IDBCursorWithValue, { value: c => c.v });

  // ── databases, and who has them open ──
  class IDBDatabase extends EventTarget {
    constructor(k) { secret(k); super(); }
    transaction(l, mode = 'readonly', o) {
      const c = own(this, IDBDatabase); need(arguments, 1); l = l !== null && typeof l === 'object' && typeof l[Symbol.iterator] === 'function' ? Array.from(l, String) : [String(l)]; mode = String(mode); if (mode !== 'versionchange' && mode !== 'readonly' && mode !== 'readwrite') refuse(`there is no mode \`${mode}\``);
      const strict = String(o?.durability ?? 'default'); if (!['default', 'strict', 'relaxed'].includes(strict)) refuse(`there is no \`${strict}\` here`);
      if (c.up) bad('the database is being made new', 'InvalidStateError'); if (c.closing) bad('the database is closed', 'InvalidStateError');
      const scope = [...new Set(l)].map(k => c.db.stores.get(k) ?? bad(`there is no \`${k}\``, 'NotFoundError')); if (!scope.length) bad('no stores were named', 'InvalidAccessError'); if (mode === 'versionchange') refuse('only a new version makes such a transaction');
      const t = begin(c, scope, mode, strict); fresh.add(t); starts(); return t.me;
    }
    close() { const c = own(this, IDBDatabase); c.closing = true; shut(c); }
    createObjectStore(name, o) {
      const c = own(this, IDBDatabase); need(arguments, 1); name = String(name); o ??= {}; const auto = !!o.autoIncrement, path = o.keyPath == null ? null : asPath(o.keyPath), t = c.up;
      if (!t) bad('this is for `upgradeneeded` only', 'InvalidStateError'); open(t); if (path !== null && !goodPath(path)) bad('this is no way into a value', 'SyntaxError'); if (c.db.stores.has(name)) bad(`there is a \`${name}\` already`, 'ConstraintError'); if (auto && (path === '' || Array.isArray(path))) bad('numbers have no place there', 'InvalidAccessError');
      const s = { name, path, auto, gen: 1, rows: new Rows(), ixs: new Map(), on: new Set(), gone: false, by: t }; c.db.stores.set(name, s); t.scope.push(s); t.undo.push(on => { s.gone = !on; if (on) { c.db.stores.set(s.name, s); t.scope.push(s); return; } for (const ix of s.ixs.values()) ix.gone = true; c.db.stores.delete(s.name); t.scope.splice(t.scope.indexOf(s), 1); }); return storeIn(t, s);
    }
    deleteObjectStore(name) { const c = own(this, IDBDatabase), t = c.up; need(arguments, 1); name = String(name); if (!t) bad('this is for `upgradeneeded` only', 'InvalidStateError'); open(t); const s = c.db.stores.get(name); if (!s) bad(`there is no \`${name}\``, 'NotFoundError'); s.gone = true; c.db.stores.delete(name); t.undo.push(on => { s.gone = !!on; if (on) c.db.stores.delete(name); else c.db.stores.set(name, s); }); }
  }
  handlers(IDBDatabase.prototype, 'abort close error versionchange');
  reads(IDBDatabase, { name: c => c.db.name, version: c => c.version, objectStoreNames: c => names(c.last ?? c.db.stores.keys()) });
  const shut = c => { if (!c.txs.size && c.db.conns.delete(c)) { c.last = [...c.db.stores.keys()]; c.db.waits?.(); } };
  Object.assign(home, { ticks, rests, asks, cursor, changes: (c, oldVersion, newVersion) => tell(c.me, 'versionchange', { oldVersion, newVersion }, IDBVersionChangeEvent) });
  // What the host kept since the last visit.
  for (const d of savedOf('bases') ?? []) {
    const { unwrap } = inPacker(), db = { name: d.name, version: d.version, stores: new Map(), conns: new Set(), waits: null }, t = { undo: [] };
    for (const o of d.stores) {
      const s = { name: o.name, path: o.path, auto: o.auto, gen: o.gen || Infinity, rows: new Rows(), ixs: new Map(), on: new Set(), gone: false, by: null };
      for (const [k, v] of o.rows) { const e = { k: toKey(unwrap(k)), v: unwrap(v) }; lay(t, s.rows, e); }
      for (const x of o.ixs) { const ix = { ...x, rows: new Rows(), gone: false, by: null }; fillIndex(t, s, ix); s.ixs.set(ix.name, ix); s.on.add(ix); }
      db.stores.set(s.name, s);
    }
    all.set(db.name, db);
  }
  // The window goes: what it had open is given up, and nobody waits for it any longer.
  function letGo() {
    for (const t of live.filter(t => t.home === home)) { while (t.undo.length) t.undo.pop()(false); t.state = 'finished'; t.q = []; t.conn.up = null; leaves(t); }
    for (const db of [...all.values()]) for (const c of [...db.conns]) if (c.home === home) { c.closing = true; shut(c); }
    for (const [name, l] of [...lines]) { const first = l[0], left = l.filter(x => x.home !== home); if (left.length === l.length) continue; if (!left.length) lines.delete(name); else { lines.set(name, left); if (left[0] !== first) left[0].home.start(left[0]); } }
  }
  home.start = x => later(x.job);
  // One after the other for every name.
  function lineUp(name, job) { const l = lines.get(name) ?? []; l.push({ job, home }); if (l.length === 1) { lines.set(name, l); later(job); } }
  function nextIn(name) { const l = lines.get(name); l.shift(); if (l.length) l[0].home.start(l[0]); else lines.delete(name); }
  // Goes on when nobody else has it open any more; they are told first, and `q` when someone does not let go.
  function alone(db, q, old, now, then) {
    const l = [...db.conns]; for (const c of l) later(() => { if (!c.closing) c.home.changes(c, old, now); });
    later(() => { if (!l.some(c => db.conns.has(c))) { then(); return; } later(() => { if (l.some(c => db.conns.has(c))) tell(q.me, 'blocked', { oldVersion: old, newVersion: now }, IDBVersionChangeEvent); }); db.waits = () => { if (!l.some(c => db.conns.has(c))) { db.waits = null; later(then); } }; });
  }
  const fails = (q, e) => { q.done = true; q.result = undefined; q.error = e; tell(q.me, 'error', { bubbles: true, cancelable: true }); };
  function opens(q, name, version) {
    let db = all.get(name); const made = !db; if (made) all.set(name, db = { name, version: 0, stores: new Map(), conns: new Set(), waits: null });
    const v = version ?? (db.version || 1), old = db.version;
    if (old > v) { fails(q, wrong(`the database is at version ${old}`, 'VersionError')); nextIn(name); return; }
    const c = { db, version: v, closing: false, up: null, txs: new Set(), home, last: null }; some(IDBDatabase, c);
    const well = () => { q.done = true; q.result = c.me; q.error = null; tell(q.me, 'success'); nextIn(name); };
    if (old === v) { db.conns.add(c); well(); return; }
    alone(db, q, old, v, () => {
      db.conns.add(c); const t = begin(c, [...db.stores.values()], 'versionchange', 'default'); t.started = true; t.state = 'idle'; t.undo.push(on => { db.version = c.version = on ? v : old; if (old === 0) { if (on) all.set(name, db); else all.delete(name); } }); db.was = old; db.version = v; c.up = t;
      q.done = true; q.result = c.me; q.t = t;
      t.ask = q; t.after = ok => { later(() => { if (ok && !c.closing) { well(); return; } c.closing = true; shut(c); fails(q, wrong(ok ? 'the database was closed' : 'the transaction was given up', 'AbortError')); nextIn(name); }); };
      t.ticking = true; tell(q.me, 'upgradeneeded', { oldVersion: old, newVersion: v }, IDBVersionChangeEvent, t); t.ticking = false;
      if (t.bad) failed(t); if (t.state !== 'finished') rests(t);
    });
  }
  const known = () => { if (n.origin() === 'null') bad('a page without an origin keeps nothing', 'SecurityError'); };
  class IDBFactory {
    constructor(k) { secret(k); }
    open(name, version) {
      own(this, IDBFactory); need(arguments, 1); name = String(name);
      if (version !== undefined) { version = +version; if (!isFinite(version) || (version = Math.trunc(version)) < 1 || version > Number.MAX_SAFE_INTEGER) refuse('this is no version'); }
      known();
      const q = { source: null, t: null, done: false, result: undefined, error: null }; some(IDBOpenDBRequest, q, 'IDBRequest'); lineUp(name, () => opens(q, name, version)); return q.me;
    }
    deleteDatabase(name) {
      own(this, IDBFactory); need(arguments, 1); name = String(name); known(); const q = { source: null, t: null, done: false, result: undefined, error: null }; some(IDBOpenDBRequest, q, 'IDBRequest');
      lineUp(name, () => { const db = all.get(name), old = db?.version ?? 0, end = () => { all.delete(name); q.done = true; q.result = undefined; q.error = null; tell(q.me, 'success', { oldVersion: old, newVersion: null }, IDBVersionChangeEvent); nextIn(name); }; if (db) alone(db, q, old, null, end); else end(); });
      return q.me;
    }
    databases() { try { own(this, IDBFactory); known(); } catch (e) { return Promise.reject(e); } // As they were before anything that is still being made new.
      const l = [...all.values()].map(d => ({ name: d.name, version: [...d.conns].some(c => c.up) ? d.was : d.version })).filter(d => d.version); return new Promise(ok => later(() => ok(l)));
    }
    cmp(a, b) { own(this, IDBFactory); need(arguments, 2); return cmp(key(a), key(b)); }
  }
  tagged(listed(IDBFactory));
  return { it: some(IDBFactory, {}), letGo, textsOf: l => { const x = some(DOMStringList, { l }); l.forEach((v, i) => define(x, i, { value: v, enumerable: true, configurable: true })); return x; }, IDBFactory, IDBDatabase, IDBTransaction, IDBRequest, IDBOpenDBRequest, IDBObjectStore, IDBIndex, IDBKeyRange, IDBCursor, IDBCursorWithValue, IDBVersionChangeEvent, IDBRecord, DOMStringList };
}
