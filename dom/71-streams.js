// ── streams ──

let streams = null;
const inStreams = () => streams ??= makeStreams();
lazily(inStreams, 'ReadableStream ReadableStreamDefaultReader ReadableStreamBYOBReader ReadableStreamDefaultController ReadableByteStreamController ReadableStreamBYOBRequest WritableStream WritableStreamDefaultWriter WritableStreamDefaultController TransformStream TransformStreamDefaultController ByteLengthQueuingStrategy CountQueuingStrategy TextDecoderStream TextEncoderStream CompressionStream DecompressionStream');
const isStream = v => streams !== null && v instanceof streams.ReadableStream;
// Bytes that are all there, as a stream.
const streamOf = b => inStreams().of(b);
// By the steps of the Streams standard, whose names stand behind each `//` where they differ much. What a stream, reader or controller knows is in an object of its own under `O`;
// here `s` is what a stream to read from knows, `w` one to write to, `t` a pair of them, `c` a controller, `r` a reader and `x` a writer.
// later: n G refuse define listed tagged bytesOf AbortController AbortSignal TextDecoder WAIT asJob
function makeStreams() {
  const O = Symbol(), then = Promise.prototype.then, P = Promise;
  const on = (p, ok, no) => Reflect.apply(then, p, [ok, no]), quiet = p => { on(p, undefined, () => {}); return p; };
  const good = v => P.resolve(v), wrong = e => P.reject(e), type = text => new TypeError(text), out = text => new RangeError(text);
  const wait = () => { const d = { on: true }; d.p = new P((ok, no) => { d.ok = v => { if (d.on) { d.on = false; ok(v); } }; d.no = e => { if (d.on) { d.on = false; no(e); } }; }); return d; };
  const done = v => { const d = wait(); d.ok(v); return d; }, failed = e => { const d = wait(); quiet(d.p); d.no(e); return d; };
  // One more promise around what a script gives, as the standard has it: it takes that much longer.
  const anew1 = v => new P(ok => ok(v));
  const own = (v, kind, what) => { const s = v === null || v === undefined ? undefined : v[O]; if (!s || s.kind !== kind) refuse(`this is no ${what}`); return s; };
  // A method that answers with a promise never throws.
  const safely = f => { try { return f(); } catch (e) { return wrong(e); } };
  const some = (C, s) => { const x = make(C.prototype); x[O] = s; s.me = x; return x; }, make = Object.create, secret = () => refuse('Illegal constructor');
  const isObject = v => (typeof v === 'object' && v !== null) || typeof v === 'function';
  const dict = (v, what) => { if (v === undefined || v === null) return {}; if (!isObject(v)) refuse(`${what} is an object`); return v; };
  const fn = (o, k) => { const f = o[k]; if (f !== undefined && typeof f !== 'function') refuse(`\`${k}\` is a function`); return f; };
  const call = (f, self, ...a) => { try { return anew1(Reflect.apply(f, self, a)); } catch (e) { return wrong(e); } };
  const strategy = v => { const o = dict(v, 'a strategy'), h = o.highWaterMark, size = fn(o, 'size'); return { high: h === undefined ? undefined : +h, size }; };
  const high = (o, usual) => { if (o.high === undefined) return usual; if (!(o.high >= 0)) throw out('`highWaterMark` is no such number'); return o.high; };
  const nothing = () => good(undefined);

  // ── what waits, with how large it is ──
  const line = () => ({ l: [], i: 0, total: 0, get n() { return this.l.length - this.i; } });
  const put = (q, v, size) => { size = +size; if (!(size >= 0) || size === Infinity) throw out('this is no size'); q.l.push([v, size]); q.total += size; };
  const pull = q => { const x = q.l[q.i]; q.l[q.i++] = undefined; if (q.i > 500 && q.i * 2 > q.l.length) { q.l.splice(0, q.i); q.i = 0; } q.total = Math.max(0, q.total - x[1]); if (q.i === q.l.length) { q.l = []; q.i = 0; } return x[0]; };

  // ── reading ──
  const asks = s => s.reader && !s.reader.into ? s.reader.reqs.length : 0, asksInto = s => s.reader?.into ? s.reader.reqs.length : 0;
  function streamClose(s) {
    s.state = 'closed'; const r = s.reader; if (!r) return;
    r.closed.ok(); if (!r.into) { const l = r.reqs; r.reqs = []; for (const q of l) q.close(); }
  }
  function streamError(s, e) {
    s.state = 'errored'; s.error = e; const r = s.reader; if (!r) return;
    r.closed.no(e); quiet(r.closed.p); failAll(r, e);
  }
  const failAll = (r, e) => { const l = r.reqs; r.reqs = []; for (const q of l) q.error(e); };
  function streamCancel(s, why) {
    s.disturbed = true;
    if (s.state === 'closed') return nothing(); if (s.state === 'errored') return wrong(s.error);
    streamClose(s);
    const r = s.reader; if (r?.into) { const l = r.reqs; r.reqs = []; for (const q of l) q.close(undefined); }
    return on(s.c.cancel(why), () => {});
  }
  function readerOf(s, into) {
    if (s.reader) refuse('the stream is being read already');
    if (into && s.c.kind !== 'bytes') refuse('this stream has no bytes to read into something');
    const r = { kind: into ? 'into' : 'reader', into, s, reqs: [], closed: s.state === 'readable' ? wait() : s.state === 'closed' ? done() : failed(s.error) };
    s.reader = r; return r;
  }
  function letGo(r) {
    const s = r.s, e = type('the reader was let go');
    if (s.state === 'readable') r.closed.no(e); else r.closed = failed(e);
    quiet(r.closed.p); s.c.release?.(); s.reader = undefined; r.s = undefined; failAll(r, e);
  }
  const read = (r, q) => { const s = r.s; s.disturbed = true; if (s.state === 'closed') q.close(); else if (s.state === 'errored') q.error(s.error); else s.c.read(q); };
  const answer = d => ({ chunk: value => d.ok({ value, done: false }), close: value => d.ok({ value, done: true }), error: e => d.no(e) });

  class ReadableStreamDefaultReader {
    constructor(s) { some2(this, readerOf(own(s, 'stream', 'stream to read from'), false)); }
    get closed() { return safely(() => own(this, 'reader', 'reader').closed.p); }
    read() { return safely(() => { const r = own(this, 'reader', 'reader'); if (!r.s) refuse('the reader was let go'); const d = wait(); read(r, answer(d)); return d.p; }); }
    releaseLock() { const r = own(this, 'reader', 'reader'); if (r.s) letGo(r); }
    cancel(why) { return safely(() => { const r = own(this, 'reader', 'reader'); if (!r.s) refuse('the reader was let go'); return streamCancel(r.s, why); }); }
  }
  const some2 = (x, s) => { x[O] = s; s.me = x; };
  class ReadableStreamBYOBReader {
    constructor(s) { some2(this, readerOf(own(s, 'stream', 'stream to read from'), true)); }
    get closed() { return safely(() => own(this, 'into', 'reader').closed.p); }
    read(view, o) {
      return safely(() => {
        const r = own(this, 'into', 'reader');
        if (!ArrayBuffer.isView(view)) refuse('`read` takes a view');
        const least = dict(o, 'what goes with it').min, min = least === undefined ? 1 : Math.trunc(+least);
        if (!(min >= 0 && min <= Number.MAX_SAFE_INTEGER)) refuse('`min` is no such number');
        if (view.byteLength === 0 || view.buffer.byteLength === 0) refuse('there is no room in the view');
        if (view.buffer.detached) refuse('the memory of the view is gone');
        if (min === 0) refuse('`min` is at least 1');
        if (min > (view instanceof DataView ? view.byteLength : view.length)) throw out('`min` is more than there is room for');
        if (!r.s) refuse('the reader was let go');
        const s = r.s, d = wait(), q = answer(d);
        s.disturbed = true;
        if (s.state === 'errored') q.error(s.error); else readInto(s.c, view, min, q);
        return d.p;
      });
    }
    releaseLock() { const r = own(this, 'into', 'reader'); if (r.s) letGo(r); }
    cancel(why) { return safely(() => { const r = own(this, 'into', 'reader'); if (!r.s) refuse('the reader was let go'); return streamCancel(r.s, why); }); }
  }

  // The usual controller: things of any kind that wait.
  const mayPut = c => !c.ending && c.s.state === 'readable';
  const wants = c => c.s.state === 'errored' ? null : c.s.state === 'closed' ? 0 : c.high - c.q.total;
  const forget = c => { c.pullF = c.cancelF = c.sizeF = undefined; };
  function more(c) {
    const s = c.s;
    if (!mayPut(c) || !c.started || !(asks(s) > 0 || asksInto(s) > 0 || wants(c) > 0)) return;
    if (c.pulling) { c.again = true; return; }
    c.pulling = true;
    on(c.pullF(), () => { c.pulling = false; if (c.again) { c.again = false; more(c); } }, e => fails(c, e));
  }
  function fails(c, e) { if (c.s.state !== 'readable') return; if (c.pending) { unask(c); c.pending = []; } c.q = line(); forget(c); streamError(c.s, e); }
  function ends(c) { if (!mayPut(c)) return; c.ending = true; if (c.q.n === 0) { forget(c); streamClose(c.s); } }
  function enqueue(c, v) {
    if (!mayPut(c)) return;
    if (asks(c.s) > 0) c.s.reader.reqs.shift().chunk(v);
    else { let size; try { size = c.sizeF(v); } catch (e) { fails(c, e); throw e; } try { put(c.q, v, size); } catch (e) { fails(c, e); throw e; } }
    more(c);
  }
  const begins = (c, start) => { const v = start(); on(anew1(v), () => { c.started = true; more(c); }, e => fails(c, e)); };
  function usual(s, start, pullF, cancelF, h, sizeF) {
    const c = s.c = { kind: 'usual', s, q: line(), started: false, ending: false, pulling: false, again: false, high: h, sizeF, pullF, cancelF };
    c.cancel = why => { c.q = line(); const p = c.cancelF(why); forget(c); return p; };
    c.read = q => { if (c.q.n > 0) { const v = pull(c.q); if (c.ending && c.q.n === 0) { forget(c); streamClose(s); } else more(c); q.chunk(v); } else { s.reader.reqs.push(q); more(c); } };
    some(ReadableStreamDefaultController, c); begins(c, start);
  }
  class ReadableStreamDefaultController {
    constructor() { secret(); }
    get desiredSize() { return wants(own(this, 'usual', 'controller')); }
    close() { const c = own(this, 'usual', 'controller'); if (!mayPut(c)) refuse('the stream has ended'); ends(c); }
    enqueue(v) { const c = own(this, 'usual', 'controller'); if (!mayPut(c)) refuse('the stream has ended'); enqueue(c, v); }
    error(e) { fails(own(this, 'usual', 'controller'), e); }
  }

  // The one for bytes, which can be read right into the memory of who asks. `pending` holds who waits for that: where in which buffer, how much is in it (`filled`) and what it is for.
  const moved = b => { if (b.detached) refuse('the memory is gone'); return b.transfer(); };
  const copy = (to, at, from, off, len) => new Uint8Array(to).set(new Uint8Array(from, off, len), at);
  const unask = c => { if (c.asked) { c.asked.c = undefined; c.asked.view = null; c.asked = null; } };
  const stock = (c, b, off, len) => { c.q.l.push({ b, off, len }); c.q.total += len; };
  const stockCopy = (c, b, off, len) => { let x; try { x = b.slice(off, off + len); } catch (e) { fails(c, e); throw e; } stock(c, x, 0, len); };
  const spill = (c, d) => { if (d.filled > 0) stockCopy(c, d.b, d.off, d.filled); c.pending.shift(); };
  const drained = c => { if (c.q.total === 0 && c.ending) { forget(c); streamClose(c.s); } else more(c); };
  const next = (c, q) => { const x = c.q.l[c.q.i++]; if (c.q.i === c.q.l.length) { c.q.l = []; c.q.i = 0; } c.q.total -= x.len; drained(c); q.chunk(new Uint8Array(x.b, x.off, x.len)); };
  function fill(c, d) {
    const most = Math.min(c.q.total, d.len - d.filled), whole = d.filled + most - (d.filled + most) % d.size, ready = whole >= d.min;
    let left = ready ? whole - d.filled : most;
    while (left > 0) {
      const x = c.q.l[c.q.i], k = Math.min(left, x.len);
      copy(d.b, d.off + d.filled, x.b, x.off, k);
      if (k === x.len) { c.q.l[c.q.i++] = undefined; if (c.q.i === c.q.l.length) { c.q.l = []; c.q.i = 0; } } else { x.off += k; x.len -= k; }
      c.q.total -= k; d.filled += k; left -= k;
    }
    return ready;
  }
  const asView = d => new d.C(moved(d.b), d.off, d.filled / d.size);
  const hand = (s, d) => { const end = s.state === 'closed', q = s.reader.reqs.shift(), v = asView(d); if (end) q.close(d.how === 'into' ? v : undefined); else q.chunk(v); };
  const serve = c => { const l = []; while (c.pending.length && c.q.total > 0) { const d = c.pending[0]; if (!fill(c, d)) break; c.pending.shift(); l.push(d); } return l; };
  function putBytes(c, v) {
    const s = c.s; if (c.ending || s.state !== 'readable') return;
    const { buffer, byteOffset: off, byteLength: len } = v; if (buffer.detached) refuse('the memory is gone');
    const b = moved(buffer), d = c.pending[0];
    if (d) { if (d.b.detached) refuse('the memory that was asked for is gone'); unask(c); d.b = moved(d.b); if (d.how === 'none') spill(c, d); }
    if (s.reader && !s.reader.into) {
      while (s.reader.reqs.length && c.q.total > 0) next(c, s.reader.reqs.shift());
      if (!s.reader || s.reader.reqs.length === 0) stock(c, b, off, len); else { if (c.pending.length) c.pending.shift(); s.reader.reqs.shift().chunk(new Uint8Array(b, off, len)); }
    } else if (s.reader) { stock(c, b, off, len); for (const d of serve(c)) hand(s, d); } else stock(c, b, off, len);
    more(c);
  }
  function endBytes(c) {
    const s = c.s; if (c.ending || s.state !== 'readable') return;
    if (c.q.total > 0) { c.ending = true; return; }
    const d = c.pending[0]; if (d && d.filled % d.size !== 0) { const e = type('the bytes end within a number'); fails(c, e); throw e; }
    forget(c); streamClose(s);
  }
  function readInto(c, view, min, q) {
    const s = c.s, C = view instanceof DataView ? DataView : G[Object.getPrototypeOf(Uint8Array.prototype).__lookupGetter__(Symbol.toStringTag).call(view)], size = C.BYTES_PER_ELEMENT ?? 1, { byteOffset: off, byteLength: len } = view;
    let b; try { b = moved(view.buffer); } catch (e) { q.error(e); return; }
    const d = { b, all: b.byteLength, off, len, filled: 0, min: min * size, size, C, how: 'into' };
    if (c.pending.length) { c.pending.push(d); s.reader.reqs.push(q); return; }
    if (s.state === 'closed') { q.close(new C(b, off, 0)); return; }
    if (c.q.total > 0) {
      if (fill(c, d)) { const v = asView(d); drained(c); q.chunk(v); return; }
      if (c.ending) { const e = type('there are not so many bytes'); fails(c, e); q.error(e); return; }
    }
    c.pending.push(d); s.reader.reqs.push(q); more(c);
  }
  function respond(c, len) {
    const s = c.s, d = c.pending[0]; unask(c);
    if (s.state === 'closed') {
      if (d.how === 'none') c.pending.shift();
      if (s.reader?.into) { const l = []; while (l.length < s.reader.reqs.length) l.push(c.pending.shift()); for (const x of l) hand(s, x); }
    } else {
      d.filled += len;
      if (d.how === 'none') { spill(c, d); for (const x of serve(c)) hand(s, x); }
      else if (d.filled >= d.min) {
        c.pending.shift();
        const rest = d.filled % d.size; if (rest > 0) stockCopy(c, d.b, d.off + d.filled - rest, rest);
        d.filled -= rest; const l = serve(c); hand(s, d); for (const x of l) hand(s, x);
      }
    }
    more(c);
  }
  function bytes(s, start, pullF, cancelF, h, auto) {
    const c = s.c = { kind: 'bytes', s, q: line(), started: false, ending: false, pulling: false, again: false, high: h, pullF, cancelF, pending: [], asked: null };
    c.cancel = why => { unask(c); c.pending = []; c.q = line(); const p = c.cancelF(why); forget(c); return p; };
    c.release = () => { if (c.pending.length) { c.pending[0].how = 'none'; c.pending.length = 1; } };
    c.read = q => {
      if (c.q.total > 0) { next(c, q); return; }
      if (auto !== undefined) { let b; try { b = new ArrayBuffer(auto); } catch (e) { q.error(e); return; } c.pending.push({ b, all: auto, off: 0, len: auto, filled: 0, min: 1, size: 1, C: Uint8Array, how: 'auto' }); }
      s.reader.reqs.push(q); more(c);
    };
    some(ReadableByteStreamController, c); begins(c, start);
  }
  const request = c => { if (!c.asked && c.pending.length) { const d = c.pending[0]; c.asked = { kind: 'request', c, view: new Uint8Array(d.b, d.off + d.filled, d.len - d.filled) }; some(ReadableStreamBYOBRequest, c.asked); } return c.asked?.me ?? null; };
  class ReadableByteStreamController {
    constructor() { secret(); }
    get byobRequest() { return request(own(this, 'bytes', 'controller')); }
    get desiredSize() { return wants(own(this, 'bytes', 'controller')); }
    close() { const c = own(this, 'bytes', 'controller'); if (!mayPut(c)) refuse('the stream has ended'); endBytes(c); }
    enqueue(v) { const c = own(this, 'bytes', 'controller'); if (!ArrayBuffer.isView(v)) refuse('a stream of bytes takes views'); if (v.byteLength === 0 || v.buffer.byteLength === 0) refuse('there is nothing in the view'); if (!mayPut(c)) refuse('the stream has ended'); putBytes(c, v); }
    error(e) { fails(own(this, 'bytes', 'controller'), e); }
  }
  function answered(c, len) {
    const d = c.pending[0];
    if (c.s.state === 'closed') { if (len !== 0) refuse('the stream has ended'); } else { if (len === 0) refuse('there have to be some bytes'); if (d.filled + len > d.len) throw out('there is no room for so many bytes'); }
    d.b = moved(d.b); respond(c, len);
  }
  function answeredWith(c, v) {
    const d = c.pending[0], len = v.byteLength;
    if (c.s.state === 'closed') { if (len !== 0) refuse('the stream has ended'); } else if (len === 0) refuse('there have to be some bytes');
    if (d.off + d.filled !== v.byteOffset) throw out('the view starts somewhere else'); if (d.all !== v.buffer.byteLength) throw out('this is other memory'); if (d.filled + len > d.len) throw out('there is no room for so many bytes');
    d.b = moved(v.buffer); respond(c, len);
  }
  class ReadableStreamBYOBRequest {
    constructor() { secret(); }
    get view() { return own(this, 'request', 'request').view; }
    respond(len) { const q = own(this, 'request', 'request'); if (!arguments.length) refuse('`respond` takes a number'); len = Math.trunc(+len); if (!(len >= 0 && len <= Number.MAX_SAFE_INTEGER)) refuse('this is no such number'); if (!q.c) refuse('this was answered already'); if (q.view.buffer.detached) refuse('the memory is gone'); answered(q.c, len); }
    respondWithNewView(v) { const q = own(this, 'request', 'request'); if (!ArrayBuffer.isView(v)) refuse('`respondWithNewView` takes a view'); if (!q.c) refuse('this was answered already'); if (v.buffer.detached) refuse('the memory is gone'); answeredWith(q.c, v); }
  }

  const fresh = s => { s = Object.assign(s ?? {}, { kind: 'stream', state: 'readable', reader: undefined, error: undefined, disturbed: false }); return s; };
  const inner = (start, pullF, cancelF, h = 1, sizeF = () => 1) => { const s = fresh(); some(ReadableStream, s); usual(s, start, pullF, cancelF, h, sizeF); return s; };
  const innerBytes = (start, pullF, cancelF) => { const s = fresh(); some(ReadableStream, s); bytes(s, start, pullF, cancelF, 0); return s; };
  const pipeOptions = o => { o = dict(o, 'what goes with it'); const r = { abort: !!o.preventAbort, cancel: !!o.preventCancel, close: !!o.preventClose, signal: o.signal }; if (r.signal !== undefined && !(r.signal instanceof AbortSignal)) refuse('`signal` is no signal'); return r; };
  class ReadableStream {
    constructor(source, how) {
      if (source !== undefined && !isObject(source)) refuse('a source is an object');
      const st = strategy(how), o = source ?? {};
      let auto = o.autoAllocateChunkSize; if (auto !== undefined) { auto = Math.trunc(+auto); if (!(auto >= 0 && auto <= Number.MAX_SAFE_INTEGER)) refuse('`autoAllocateChunkSize` is no such number'); }
      const cancel = fn(o, 'cancel'), pullF = fn(o, 'pull'), start = fn(o, 'start'); let kind = o.type;
      if (kind !== undefined && (kind = String(kind)) !== 'bytes') refuse(`there is no type \`${kind}\` of streams`);
      const s = fresh(); some2(this, s);
      const starts = () => start === undefined ? undefined : Reflect.apply(start, source, [s.c.me]), pulls = pullF === undefined ? nothing : () => call(pullF, source, s.c.me), cancels = cancel === undefined ? nothing : why => call(cancel, source, why);
      if (kind === 'bytes') { if (st.size !== undefined) throw out('bytes have a size of their own'); const h = high(st, 0); if (auto === 0) refuse('`autoAllocateChunkSize` is at least 1'); bytes(s, starts, pulls, cancels, h, auto); }
      else usual(s, starts, pulls, cancels, high(st, 1), st.size === undefined ? () => 1 : v => (0, st.size)(v));
    }
    static from(all) { return fromAll(all).me; }
    get locked() { return !!own(this, 'stream', 'stream').reader; }
    cancel(why) { return safely(() => { const s = own(this, 'stream', 'stream'); if (s.reader) refuse('the stream is being read'); return streamCancel(s, why); }); }
    getReader(o) { const s = own(this, 'stream', 'stream'), mode = dict(o, 'what goes with it').mode; if (mode === undefined) return new ReadableStreamDefaultReader(this); if (String(mode) !== 'byob') refuse(`there is no mode \`${mode}\``); return new ReadableStreamBYOBReader(this); }
    pipeThrough(pair, o) {
      const s = own(this, 'stream', 'stream'); if (!isObject(pair)) refuse('a pair of streams was expected');
      const { readable } = pair; own(readable, 'stream', 'stream to read from'); const { writable } = pair, w = own(writable, 'sink', 'stream to write to'), how = pipeOptions(o);
      if (s.reader || w.writer) refuse('the stream is in use already');
      quiet(pipe(s, w, how)); return readable;
    }
    pipeTo(to, o) { return safely(() => { const s = own(this, 'stream', 'stream'), w = own(to, 'sink', 'stream to write to'), how = pipeOptions(o); if (s.reader || w.writer) refuse('the stream is in use already'); return pipe(s, w, how); }); }
    tee() { const s = own(this, 'stream', 'stream'); return (s.c.kind === 'bytes' ? teeBytes(s) : teeUsual(s)).map(x => x.me); }
    values(o) { const s = own(this, 'stream', 'stream'), keep = !!dict(o, 'what goes with it').preventCancel, it = make(Steps); it[O] = { kind: 'steps', r: readerOf(s, false), keep, last: null, over: false }; return it; }
  }
  const Steps = make(Object.getPrototypeOf(Object.getPrototypeOf(async function* () {}).prototype), {
    next: { value: { next() { return safely(() => { const i = own(this, 'steps', 'iterator'), go = () => stepOf(i); return i.last = i.last ? on(i.last, go, go) : go(); }); } }.next, writable: true, enumerable: true, configurable: true },
    return: { value: { return(v) { return safely(() => {
      const i = own(this, 'steps', 'iterator'), go = () => { if (i.over) return good({ value: v, done: true }); i.over = true; const p = i.r.s && !i.keep ? streamCancel(i.r.s, v) : nothing(); if (i.r.s) letGo(i.r); return on(p, () => ({ value: v, done: true })); };
      return i.last = i.last ? on(i.last, go, go) : go();
    }); } }.return, writable: true, enumerable: true, configurable: true },
    [Symbol.toStringTag]: { value: 'ReadableStream AsyncIterator', configurable: true },
  });
  function stepOf(i) {
    if (i.over) return good({ value: undefined, done: true });
    const d = wait();
    read(i.r, { chunk: value => asJob(() => d.ok({ value, done: false })), close: () => { i.over = true; letGo(i.r); d.ok({ value: undefined, done: true }); }, error: e => { i.over = true; letGo(i.r); d.no(e); } });
    return d.p;
  }
  function fromAll(all) {
    if (!isObject(all)) refuse('this has no items to go through');
    let make1 = all[Symbol.asyncIterator]; const slow = make1 !== undefined && make1 !== null; if (!slow) make1 = all[Symbol.iterator];
    if (typeof make1 !== 'function') refuse('this has no items to go through');
    const it = Reflect.apply(make1, all, []); if (!isObject(it)) refuse('this has no items to go through');
    const step = it.next, checked = v => { if (!isObject(v)) refuse('the answer of an iterator is an object'); return v; };
    const settled = v => slow ? good(v) : safely(() => { checked(v); const end = v.done; return on(good(v.value), value => ({ value, done: end })); });
    const s = inner(() => {}, () => { let p; try { p = settled(Reflect.apply(step, it, [])); } catch (e) { return wrong(e); } return on(p, v => { if (checked(v).done) ends(s.c); else enqueue(s.c, v.value); }); }, why => {
      let p; try { const f = it.return; if (f === undefined || f === null) return nothing(); p = settled(Reflect.apply(f, it, [why])); } catch (e) { return wrong(e); } return on(p, v => { checked(v); });
    }, 0);
    return s;
  }
  function teeUsual(s) {
    const r = readerOf(s, false), off = [false, false], why = [], end = wait(), b = []; let reading = false, again = false;
    const pullB = () => {
      if (reading) { again = true; return nothing(); }
      reading = true;
      read(r, {
        chunk: v => asJob(() => { again = false; for (const i of [0, 1]) if (!off[i]) try { enqueue(b[i].c, v); } catch (_) {} reading = false; if (again) pullB(); }),
        close: () => { reading = false; for (const i of [0, 1]) if (!off[i]) ends(b[i].c); if (!off[0] || !off[1]) end.ok(); },
        error: () => { reading = false; },
      });
      return nothing();
    };
    for (const i of [0, 1]) b[i] = inner(() => {}, pullB, e => { off[i] = true; why[i] = e; if (off[1 - i]) end.ok(streamCancel(s, why)); return end.p; });
    on(r.closed.p, undefined, e => { fails(b[0].c, e); fails(b[1].c, e); if (!off[0] || !off[1]) end.ok(); });
    return b;
  }
  function teeBytes(s) {
    let r = readerOf(s, false), reading = false; const off = [false, false], again = [false, false], why = [], end = wait(), b = [];
    const watch = me => on(me.closed.p, undefined, e => { if (me !== r) return; fails(b[0].c, e); fails(b[1].c, e); if (!off[0] || !off[1]) end.ok(); });
    const twin = v => { try { return new Uint8Array(v.buffer.slice(v.byteOffset, v.byteOffset + v.byteLength)); } catch (e) { fails(b[0].c, e); fails(b[1].c, e); end.ok(streamCancel(s, e)); return null; } };
    const anew = () => { reading = false; if (again[0]) pullB(0); else if (again[1]) pullB(1); };
    const plain = () => {
      if (r.into) { letGo(r); r = readerOf(s, false); watch(r); }
      read(r, {
        chunk: v => asJob(() => { again[0] = again[1] = false; let v2 = v; if (!off[0] && !off[1] && !(v2 = twin(v))) return; if (!off[0]) putBytes(b[0].c, v); if (!off[1]) putBytes(b[1].c, v2); anew(); }),
        close: () => { reading = false; for (const i of [0, 1]) if (!off[i]) endBytes(b[i].c); for (const i of [0, 1]) if (b[i].c.pending.length) answered(b[i].c, 0); if (!off[0] || !off[1]) end.ok(); },
        error: () => { reading = false; },
      });
    };
    const into = (view, i) => {
      if (!r.into) { letGo(r); r = readerOf(s, true); watch(r); }
      const mine = b[i], other = b[1 - i], q = {
        chunk: v => asJob(() => {
          again[0] = again[1] = false; const offMine = off[i], offOther = off[1 - i];
          if (!offOther) { const v2 = twin(v); if (!v2) return; if (!offMine) answeredWith(mine.c, v); putBytes(other.c, v2); } else if (!offMine) answeredWith(mine.c, v);
          anew();
        }),
        close: v => {
          reading = false; const offMine = off[i], offOther = off[1 - i];
          if (!offMine) endBytes(mine.c); if (!offOther) endBytes(other.c);
          if (v !== undefined) { if (!offMine) answeredWith(mine.c, v); if (!offOther && other.c.pending.length) answered(other.c, 0); }
          if (!offMine || !offOther) end.ok();
        },
        error: () => { reading = false; },
      };
      s.disturbed = true; if (s.state === 'errored') q.error(s.error); else readInto(s.c, view, 1, q);
    };
    const pullB = i => { if (reading) { again[i] = true; return nothing(); } reading = true; const q = request(b[i].c); if (q === null) plain(); else into(q[O].view, i); return nothing(); };
    for (const i of [0, 1]) b[i] = innerBytes(() => {}, () => pullB(i), e => { off[i] = true; why[i] = e; if (off[1 - i]) end.ok(streamCancel(s, why)); return end.p; });
    watch(r); return b;
  }
  function pipe(s, w, how) {
    const r = readerOf(s, false), x = writerOf(w); s.disturbed = true;
    let over = false, now = nothing();
    const { p: all, ok, no } = P.withResolvers ? (() => { const d = P.withResolvers(); return { p: d.promise, ok: d.resolve, no: d.reject }; })() : wait();
    const stop = () => { const e = how.signal.reason, l = []; if (!how.abort) l.push(() => w.state === 'writable' ? sinkAbort(w, e) : nothing()); if (!how.cancel) l.push(() => s.state === 'readable' ? streamCancel(s, e) : nothing()); leave(() => P.all(l.map(f => f())), true, e); };
    const written = () => { const was = now; return on(now, () => was !== now ? written() : undefined); };
    const final = (bad, e) => { letGoOf(x); letGo(r); how.signal?.removeEventListener('abort', stop); if (bad) no(e); else ok(); };
    const leave = (act, bad, e) => {
      if (over) return; over = true;
      const rest = () => act ? on(act(), () => final(bad, e), e2 => final(true, e2)) : final(bad, e);
      if (w.state === 'writable' && !closing(w)) on(written(), rest); else rest();
    };
    if (how.signal) { if (how.signal.aborted) { stop(); return all; } how.signal.addEventListener('abort', stop); }
    const lost = (me, p, f) => { if (me.state === 'errored') f(me.error); else on(p, undefined, f); };
    lost(s, r.closed.p, e => how.abort ? leave(null, true, e) : leave(() => sinkAbort(w, e), true, e));
    lost(w, x.closed.p, e => how.cancel ? leave(null, true, e) : leave(() => streamCancel(s, e), true, e));
    const ended = () => how.close ? leave() : leave(() => closing(w) || w.state === 'closed' ? nothing() : w.state === 'errored' ? wrong(w.error) : sinkClose(w));
    if (s.state === 'closed') ended(); else on(r.closed.p, ended, () => {});
    if (closing(w) || w.state === 'closed') { const e = type('the stream to write to has ended'); if (how.cancel) leave(null, true, e); else leave(() => streamCancel(s, e), true, e); }
    const step = () => over ? good(true) : on(x.ready.p, () => new P((ok, no) => read(r, { chunk: v => asJob(() => { now = on(write(x, v), () => {}, () => {}); ok(false); }), close: () => ok(true), error: no })));
    const loop = end => { if (!end) on(step(), loop, () => {}); };
    loop(false);
    return all;
  }

  // ── writing ──
  const closing = w => !!(w.closeAsked || w.closeGoing);
  function sinkAbort(w, why) {
    if (w.state === 'closed' || w.state === 'errored') return nothing();
    w.c.stop.abort(why);
    if (w.state === 'closed' || w.state === 'errored') return nothing();
    if (w.abort) return w.abort.d.p;
    const was = w.state === 'erroring', d = wait(); w.abort = { d, was, why: was ? undefined : why };
    if (!was) goesWrong(w, why);
    return d.p;
  }
  function sinkClose(w) {
    if (w.state === 'closed' || w.state === 'errored') return wrong(type('the stream has ended'));
    const d = w.closeAsked = wait(); if (w.writer && w.full && w.state === 'writable') w.writer.ready.ok();
    put(w.c.q, END, 0); onward(w.c); return d.p;
  }
  const END = Symbol(), readyFails = (x, e) => { if (x.ready.on) x.ready.no(e); else x.ready = failed(e); quiet(x.ready.p); }, closedFails = (x, e) => { if (x.closed.on) x.closed.no(e); else x.closed = failed(e); quiet(x.closed.p); };
  function goesWrong(w, e) { w.state = 'erroring'; w.error = e; if (w.writer) readyFails(w.writer, e); if (!w.writing && !w.closeGoing && w.c.started) wentWrong(w); }
  function wentWrong(w) {
    w.state = 'errored'; w.c.q = line(); const l = w.reqs; w.reqs = []; for (const d of l) d.no(w.error);
    const a = w.abort, rest = () => { if (w.closeAsked) { w.closeAsked.no(w.error); w.closeAsked = undefined; } if (w.writer) { w.writer.closed.no(w.error); quiet(w.writer.closed.p); } };
    if (!a) { rest(); return; } w.abort = undefined;
    if (a.was) { a.d.no(w.error); rest(); return; }
    const p = w.c.abortF(a.why); forgetSink(w.c);
    on(p, () => { a.d.ok(); rest(); }, e => { a.d.no(e); rest(); });
  }
  const refusedBy = (w, e) => { if (w.state === 'writable') goesWrong(w, e); else wentWrong(w); };
  const setFull = (w, full) => { if (w.writer && full !== w.full) { if (full) w.writer.ready = wait(); else w.writer.ready.ok(); } w.full = full; };
  const forgetSink = c => { c.writeF = c.closeF = c.abortF = c.sizeF = undefined; }, room = c => c.high - c.q.total;
  const errorSink = (c, e) => { if (c.w.state === 'writable') { forgetSink(c); goesWrong(c.w, e); } };
  function onward(c) {
    const w = c.w; if (!c.started || w.writing) return;
    if (w.state === 'erroring') { wentWrong(w); return; }
    if (c.q.n === 0) return;
    const v = c.q.l[c.q.i][0];
    if (v === END) {
      w.closeGoing = w.closeAsked; w.closeAsked = undefined; pull(c.q);
      const p = c.closeF(); forgetSink(c);
      on(p, () => { w.closeGoing.ok(); w.closeGoing = undefined; if (w.state === 'erroring') { w.error = undefined; if (w.abort) { w.abort.d.ok(); w.abort = undefined; } } w.state = 'closed'; w.writer?.closed.ok(); },
        e => { w.closeGoing.no(e); w.closeGoing = undefined; if (w.abort) { w.abort.d.no(e); w.abort = undefined; } refusedBy(w, e); });
      return;
    }
    w.writing = w.reqs.shift();
    on(c.writeF(v), () => { w.writing.ok(); w.writing = undefined; pull(c.q); if (!closing(w) && w.state === 'writable') setFull(w, room(c) <= 0); onward(c); },
      e => { if (w.state === 'writable') forgetSink(c); w.writing.no(e); w.writing = undefined; refusedBy(w, e); });
  }
  function writerOf(w) {
    if (w.writer) refuse('the stream is being written already');
    const x = w.writer = { kind: 'writer', w };
    if (w.state === 'writable') { x.ready = !closing(w) && w.full ? wait() : done(); x.closed = wait(); }
    else if (w.state === 'erroring') { x.ready = failed(w.error); x.closed = wait(); }
    else if (w.state === 'closed') { x.ready = done(); x.closed = done(); }
    else { x.ready = failed(w.error); x.closed = failed(w.error); }
    return x;
  }
  function letGoOf(x) { const e = type('the writer was let go'); readyFails(x, e); closedFails(x, e); x.w.writer = undefined; x.w = undefined; }
  function write(x, v) {
    const w = x.w, c = w.c; let size = 1;
    if (c.sizeF) try { size = c.sizeF(v); } catch (e) { errorSink(c, e); }
    if (w !== x.w) return wrong(type('the writer was let go'));
    if (w.state === 'errored') return wrong(w.error);
    if (closing(w) || w.state === 'closed') return wrong(type('the stream has ended'));
    if (w.state === 'erroring') return wrong(w.error);
    const d = wait(); w.reqs.push(d);
    try { put(c.q, v, size); } catch (e) { errorSink(c, e); return d.p; }
    if (!closing(w) && w.state === 'writable') setFull(w, room(c) <= 0);
    onward(c); return d.p;
  }
  function sink(w, start, writeF, closeF, abortF, h, sizeF) {
    Object.assign(w, { kind: 'sink', state: 'writable', error: undefined, writer: undefined, reqs: [], writing: undefined, closeAsked: undefined, closeGoing: undefined, abort: undefined, full: false });
    const c = w.c = { kind: 'sinkc', w, q: line(), stop: new AbortController(), started: false, sizeF, high: h, writeF, closeF, abortF };
    some(WritableStreamDefaultController, c); setFull(w, room(c) <= 0);
    const v = start(); on(anew1(v), () => { c.started = true; onward(c); }, e => { c.started = true; refusedBy(w, e); });
  }
  class WritableStreamDefaultController {
    constructor() { secret(); }
    get signal() { return own(this, 'sinkc', 'controller').stop.signal; }
    error(e) { errorSink(own(this, 'sinkc', 'controller'), e); }
  }
  class WritableStream {
    constructor(to, how) {
      if (to !== undefined && !isObject(to)) refuse('a sink is an object');
      const st = strategy(how), o = to ?? {}, abort = fn(o, 'abort'), close = fn(o, 'close'), start = fn(o, 'start'); if (o.type !== undefined) throw out('`type` is not in use yet');
      const writeF = fn(o, 'write'), w = {}; some2(this, w);
      sink(w, () => start === undefined ? undefined : Reflect.apply(start, to, [w.c.me]), writeF === undefined ? nothing : v => call(writeF, to, v, w.c.me), close === undefined ? nothing : () => call(close, to), abort === undefined ? nothing : why => call(abort, to, why), high(st, 1), st.size === undefined ? () => 1 : v => (0, st.size)(v));
    }
    get locked() { return !!own(this, 'sink', 'stream').writer; }
    abort(why) { return safely(() => { const w = own(this, 'sink', 'stream'); if (w.writer) refuse('the stream is being written'); return sinkAbort(w, why); }); }
    close() { return safely(() => { const w = own(this, 'sink', 'stream'); if (w.writer) refuse('the stream is being written'); if (closing(w)) refuse('the stream is being closed'); return sinkClose(w); }); }
    getWriter() { own(this, 'sink', 'stream'); return new WritableStreamDefaultWriter(this); }
  }
  const held = me => { const x = own(me, 'writer', 'writer'); if (!x.w) refuse('the writer was let go'); return x; };
  class WritableStreamDefaultWriter {
    constructor(s) { some2(this, writerOf(own(s, 'sink', 'stream to write to'))); }
    get closed() { return safely(() => own(this, 'writer', 'writer').closed.p); }
    get desiredSize() { const { w } = held(this); return w.state === 'errored' || w.state === 'erroring' ? null : w.state === 'closed' ? 0 : room(w.c); }
    get ready() { return safely(() => own(this, 'writer', 'writer').ready.p); }
    abort(why) { return safely(() => sinkAbort(held(this).w, why)); }
    close() { return safely(() => { const { w } = held(this); if (closing(w)) refuse('the stream is being closed'); return sinkClose(w); }); }
    releaseLock() { const x = own(this, 'writer', 'writer'); if (x.w) letGoOf(x); }
    write(v) { return safely(() => write(held(this), v)); }
  }

  // ── from one to the other ──
  const flood = (t, on1) => { t.turn?.ok(); t.turn = wait(); t.full = on1; }, forgetPair = c => { c.stepF = c.flushF = c.cancelF = undefined; };
  const spoilSink = (t, e) => { forgetPair(t.c); errorSink(t.w.c, e); if (t.full) flood(t, false); }, spoil = (t, e) => { fails(t.s.c, e); spoilSink(t, e); };
  function pair(t, start, stepF, flushF, cancelF, high1, size1, high2, size2) {
    const first = wait(), c = t.c = { kind: 'pairc', t, stepF, flushF, cancelF, end: undefined }; t.kind = 'pair'; t.w = {}; some(WritableStream, t.w); t.s = fresh(); some(ReadableStream, t.s); some(TransformStreamDefaultController, c);
    const step = v => on(c.stepF(v), undefined, e => { spoil(t, e); throw e; });
    const once = (f, ok, no) => { if (c.end) return c.end.p; const d = c.end = wait(), p = f(); forgetPair(c); on(p, () => ok(d), e => { no(e); d.no(e); }); return d.p; };
    t.full = undefined; t.turn = undefined;
    sink(t.w, () => first.p, v => t.full ? on(t.turn.p, () => { if (t.w.state === 'erroring') throw t.w.error; return step(v); }) : step(v),
      () => once(() => c.flushF(), d => { if (t.s.state === 'errored') d.no(t.s.error); else { ends(t.s.c); d.ok(); } }, e => fails(t.s.c, e)),
      why => once(() => c.cancelF(why), d => { if (t.s.state === 'errored') d.no(t.s.error); else { fails(t.s.c, why); d.ok(); } }, e => fails(t.s.c, e)), high1, size1);
    const freed = e => { errorSink(t.w.c, e); if (t.full) flood(t, false); };
    usual(t.s, () => first.p, () => { flood(t, false); return t.turn.p; }, why => once(() => c.cancelF(why), d => { if (t.w.state === 'errored') d.no(t.w.error); else { freed(why); d.ok(); } }, freed), high2, size2);
    flood(t, true); first.ok(start());
  }
  function give(c, v) {
    const { t } = c, to = t.s.c; if (!mayPut(to)) refuse('the stream has ended');
    try { enqueue(to, v); } catch (e) { spoilSink(t, e); throw t.s.error; }
    const full = !(mayPut(to) && to.started && (asks(t.s) > 0 || wants(to) > 0)); if (full !== t.full) flood(t, true);
  }
  class TransformStreamDefaultController {
    constructor() { secret(); }
    get desiredSize() { return wants(own(this, 'pairc', 'controller').t.s.c); }
    enqueue(v) { give(own(this, 'pairc', 'controller'), v); }
    error(e) { spoil(own(this, 'pairc', 'controller').t, e); }
    terminate() { const { t } = own(this, 'pairc', 'controller'); ends(t.s.c); spoilSink(t, type('the stream was ended')); }
  }
  class TransformStream {
    constructor(by, how1, how2) {
      if (by !== undefined && !isObject(by)) refuse('what changes a stream is an object');
      const a = strategy(how1), b = strategy(how2), o = by ?? {}, cancel = fn(o, 'cancel'), flush = fn(o, 'flush'), kind1 = o.readableType, start = fn(o, 'start'), step = fn(o, 'transform'), kind2 = o.writableType;
      if (kind1 !== undefined || kind2 !== undefined) throw out('there are no types here yet');
      const h2 = high(b, 0), h1 = high(a, 1), one = f => f === undefined ? () => 1 : v => (0, f)(v), t = {}; some2(this, t);
      pair(t, () => start === undefined ? undefined : Reflect.apply(start, by, [t.c.me]), step === undefined ? v => { try { give(t.c, v); return nothing(); } catch (e) { return wrong(e); } } : v => call(step, by, v, t.c.me), flush === undefined ? nothing : () => call(flush, by, t.c.me), cancel === undefined ? nothing : why => call(cancel, by, why), h1, one(a.size), h2, one(b.size));
    }
    get readable() { return own(this, 'pair', 'pair of streams').s.me; }
    get writable() { return own(this, 'pair', 'pair of streams').w.me; }
  }

  // Those that come ready-made: `step` and `flush` are given a function that hands on what came out.
  const ready = (x, more1, step, flush) => { const t = { ...more1 }; some2(x, t); const to = v => give(t.c, v); pair(t, () => {}, v => call(step, null, v, to), () => call(flush, null, to), nothing, 1, () => 1, 0, () => 1); };
  const both = C => { for (const [k, f] of [['readable', 's'], ['writable', 'w']]) define(C.prototype, k, { get: { get [k]() { return own(this, 'pair', C.name)[f].me; } }.__lookupGetter__(k), enumerable: true, configurable: true }); return C; };
  class TextDecoderStream {
    constructor(name = 'utf-8', o = {}) { const d = new TextDecoder(name, o); ready(this, { d }, (v, to) => { if (!(v instanceof ArrayBuffer) && !ArrayBuffer.isView(v)) refuse('bytes were expected'); const s = d.decode(v, { stream: true }); if (s) to(s); }, to => { const s = d.decode(); if (s) to(s); }); }
    get encoding() { return own(this, 'pair', 'TextDecoderStream').d.encoding; } get fatal() { return own(this, 'pair', 'TextDecoderStream').d.fatal; } get ignoreBOM() { return own(this, 'pair', 'TextDecoderStream').d.ignoreBOM; }
  }
  // Half of a letter waits for the other half.
  class TextEncoderStream {
    constructor() { let half = ''; ready(this, {}, (v, to) => { let s = half + String(v); half = /[\ud800-\udbff]$/.test(s) ? s.slice(-1) : ''; if (half) s = s.slice(0, -1); if (s) to(n.encode(s)); }, to => { if (half) to(n.encode('\ufffd')); }); }
    get encoding() { own(this, 'pair', 'TextEncoderStream'); return 'utf-8'; }
  }
  const FORMS = ['deflate', 'deflate-raw', 'gzip'], form = f => { f = String(f); if (!FORMS.includes(f)) { if (f === 'brotli' || f === 'zstd') n.missing(`\`${f}\` in a stream`); refuse(`there is no format \`${f}\``); } return f; };
  // The bytes that came, joined when they are looked at.
  const pile = () => { let l = [], size = 0; return { get size() { return size; }, add(v) { if (!(v instanceof ArrayBuffer) && !ArrayBuffer.isView(v)) refuse('bytes were expected'); const b = bytesOf(v).slice(); size += b.length; l.push(b); return b.length; }, all() { if (l.length !== 1) { const a = new Uint8Array(size); let at = 0; for (const b of l) { a.set(b, at); at += b.length; } l = [a]; } return l[0].buffer; } }; };
  // Pieces of a size that is good to go on with.
  const cut = (b, to) => { for (let i = 0; i < b.byteLength; i += 65536) to(new Uint8Array(b.slice(i, i + 65536))); };
  // All of it is packed at the end.
  class CompressionStream { constructor(f) { if (!arguments.length) refuse('a format is missing'); f = form(f); const p = pile(); ready(this, {}, v => { p.add(v); }, to => cut(n.pack(f, p.all()), to)); } }
  // Each time it starts from the front: at every piece while that is little work, and else when there is half as much again.
  class DecompressionStream {
    constructor(f) {
      if (!arguments.length) refuse('a format is missing'); f = form(f); const p = pile(); let sent = 0, work = 0, tried = 0, end = false;
      const look = to => { tried = p.size; const [how, took, b] = n.unpack(f, p.all(), sent); work += p.size; sent += b.byteLength; cut(b, to); if (how === 2) refuse(`this is not in the format \`${f}\``); if (how === 0) { end = true; if (took < p.size) refuse('there is something behind the end'); } };
      ready(this, {}, (v, to) => { const k = p.add(v); if (k && end) refuse('there is something behind the end'); if (k && (work < 4 * p.size + 1e6 || p.size >= tried * 1.5)) look(to); }, to => { if (!end && p.size > tried) look(to); if (!end) refuse('the end is missing'); });
    }
  }
  const sizers = C => { const f = C === CountQueuingStrategy ? { size() { return 1; } }.size : { size(v) { return v.byteLength; } }.size; define(C.prototype, 'size', { get: { get size() { own(this, C.name, C.name); return f; } }.__lookupGetter__('size'), enumerable: true, configurable: true }); return C; };
  const mark = (x, C, o) => { if (!isObject(o) || o.highWaterMark === undefined) refuse('`highWaterMark` is missing'); some2(x, { kind: C.name, high: +o.highWaterMark }); };
  class CountQueuingStrategy { constructor(o) { mark(this, CountQueuingStrategy, o); } get highWaterMark() { return own(this, 'CountQueuingStrategy', 'strategy').high; } }
  class ByteLengthQueuingStrategy { constructor(o) { mark(this, ByteLengthQueuingStrategy, o); } get highWaterMark() { return own(this, 'ByteLengthQueuingStrategy', 'strategy').high; } }
  for (const C of [TextDecoderStream, TextEncoderStream, CompressionStream, DecompressionStream]) both(C);
  sizers(CountQueuingStrategy); sizers(ByteLengthQueuingStrategy);
  const all = { ReadableStream, ReadableStreamDefaultReader, ReadableStreamBYOBReader, ReadableStreamDefaultController, ReadableByteStreamController, ReadableStreamBYOBRequest, WritableStream, WritableStreamDefaultWriter, WritableStreamDefaultController, TransformStream, TransformStreamDefaultController, ByteLengthQueuingStrategy, CountQueuingStrategy, TextDecoderStream, TextEncoderStream, CompressionStream, DecompressionStream };
  for (const C of Object.values(all)) tagged(listed(C));
  define(ReadableStream.prototype, Symbol.asyncIterator, { value: ReadableStream.prototype.values, writable: true, configurable: true });
  return { ...all, state: x => x[O], spend: x => { const s = x[O]; s.disturbed = true; if (!s.reader) readerOf(s); }, of: b => { let at = 0; return new ReadableStream({ type: 'bytes', pull(c) { if (at < b.length) { c.enqueue(b.slice(at, at + 65536)); at += 65536; } if (at >= b.length) { c.close(); c.byobRequest?.respond(0); } } }); } };
}
