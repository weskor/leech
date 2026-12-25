// ── addresses ──

const address = v => URL.parse(v, document.baseURI)?.href ?? null;
class URL {
  constructor(text, base) { const p = n.url(String(text), base === undefined ? null : String(base)); if (!p) throw new TypeError(`\`${text}\` is not an address`); this[OF] = p; }
  static parse(text, base) { try { return new URL(text, base); } catch (_) { return null; } }
  static canParse(text, base) { return URL.parse(text, base) !== null; }
  static createObjectURL(b) { const key = 'blob:' + G.location.origin + '/' + crypto.randomUUID(); S.blobs.set(key, b); return key; }
  static revokeObjectURL(key) { S.blobs.delete(key); }
  get href() { return this[OF][8]; }
  set href(v) { const p = n.url(String(v), null); if (!p) throw new TypeError(`\`${v}\` is not an address`); this[OF] = p; this[IN]?.[NOW](p[6].slice(1)); }
  get origin() { return this[OF][9]; }
  get protocol() { return this[OF][0] + ':'; }
  get username() { return this[OF][1]; } get password() { return this[OF][2]; }
  get hostname() { return this[OF][3]; } get port() { return this[OF][4]; }
  get host() { return this[OF][3] + (this[OF][4] ? ':' + this[OF][4] : ''); }
  get pathname() { return this[OF][5]; } get search() { return this[OF][6]; } get hash() { return this[OF][7]; }
  set protocol(v) { this[STOP]('protocol', v); } set username(v) { this[STOP]('username', v); } set password(v) { this[STOP]('password', v); }
  set hostname(v) { this[STOP]('hostname', v); } set port(v) { this[STOP]('port', v); } set host(v) { this[STOP]('host', v); }
  set pathname(v) { this[STOP]('pathname', v); } set hash(v) { this[STOP]('hash', v); }
  set search(v) { this[STOP]('search', v); this[IN]?.[NOW](this.search.slice(1)); }
  [STOP](part, v) { this[OF] = n.urlWith(this[OF][8], part, String(v).toWellFormed()) ?? this[OF]; }
  get searchParams() { if (!this[IN]) { const s = this[IN] = new URLSearchParams(this.search); s[OF] = this; } return this[IN]; }
  toString() { return this.href; }
  toJSON() { return this.href; }
}
listed(URL);
const plus = s => { s = s.replace(/\+/g, ' '); try { return decodeURIComponent(s); } catch (_) { return n.unescape(s); } };
const percent = s => encodeURIComponent(s.toWellFormed()).replace(/%20/g, '+').replace(/[!'()~]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase());
const usv = v => String(v).toWellFormed();
class URLSearchParams {
  constructor(from = '') {
    this[OF] = null;
    if ((typeof from === 'object' || typeof from === 'function') && from !== null) {
      if (typeof from[Symbol.iterator] === 'function') this[LISTS] = [...from].map(p => { const two = [...p]; if (two.length !== 2) refuse('a name and a value were expected'); return [usv(two[0]), usv(two[1])]; });
      else { const all = new Map(); for (const k of Reflect.ownKeys(from)) if (Object.getOwnPropertyDescriptor(from, k)?.enumerable) all.set(usv(k), usv(from[k])); this[LISTS] = [...all]; }
    }
    else this[NOW](usv(from).replace(/^\?/, ''));
  }
  [NOW](s) { this[LISTS] = s === '' ? [] : s.split('&').filter(Boolean).map(p => { const k = p.indexOf('='); return k < 0 ? [plus(p), ''] : [plus(p.slice(0, k)), plus(p.slice(k + 1))]; }); }
  [WAIT]() { const u = this[OF]; if (u) { const s = this.toString(); u[STOP]('search', s); } }
  get size() { return this[LISTS].length; }
  append(k, v) { this[LISTS].push([usv(k), usv(v)]); this[WAIT](); }
  delete(k, v) { k = usv(k); if (v !== undefined) v = usv(v); this[LISTS] = this[LISTS].filter(x => x[0] !== k || (v !== undefined && x[1] !== v)); this[WAIT](); }
  get(k) { k = usv(k); return this[LISTS].find(x => x[0] === k)?.[1] ?? null; }
  getAll(k) { k = usv(k); return this[LISTS].filter(x => x[0] === k).map(x => x[1]); }
  has(k, v) { k = usv(k); if (v !== undefined) v = usv(v); return this[LISTS].some(x => x[0] === k && (v === undefined || x[1] === v)); }
  set(k, v) { k = usv(k); v = usv(v); let done = false; this[LISTS] = this[LISTS].filter(x => { if (x[0] !== k) return true; if (done) return false; done = true; x[1] = v; return true; }); if (!done) this[LISTS].push([k, v]); this[WAIT](); }
  sort() { this[LISTS].sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0); this[WAIT](); }
  forEach(f, self) { for (const [k, v] of this) f.call(self, v, k, this); }
  // Goes on where it was, also when something is taken out on the way.
  *entries() { for (let i = 0; i < this[LISTS].length; i++) yield [this[LISTS][i][0], this[LISTS][i][1]]; }
  *keys() { for (const [k] of this.entries()) yield k; }
  *values() { for (const [, v] of this.entries()) yield v; }
  [Symbol.iterator]() { return this.entries(); }
  toString() { return this[LISTS].map(([k, v]) => percent(k) + '=' + percent(v)).join('&'); }
}
listed(URLSearchParams);

// ── bytes and texts ──

class TextEncoder { get encoding() { return 'utf-8'; } encode(s = '') { return n.encode(String(s)); } encodeInto(s, to) { const b = n.encode(String(s)).subarray(0, to.length); to.set(b); return { read: s.length, written: b.length }; } }
const bytesOf = v => v instanceof ArrayBuffer ? new Uint8Array(v) : ArrayBuffer.isView(v) ? new Uint8Array(v.buffer, v.byteOffset, v.byteLength) : n.encode(String(v));
// Letters of one byte, where they differ from the first 256 of Unicode, and those of two.
const LATIN = '\u20ac\x81\u201a\u0192\u201e\u2026\u2020\u2021\u02c6\u2030\u0160\u2039\u0152\x8d\u017d\x8f\x90\u2018\u2019\u201c\u201d\u2022\u2013\u2014\u02dc\u2122\u0161\u203a\u0153\x9d\u017e\u0178';
function fromPlain(b, name) {
  let s = '';
  if (name === 'windows-1252') for (const c of b) s += c >= 128 && c < 160 ? LATIN[c - 128] : String.fromCharCode(c);
  else { const big = name === 'utf-16be'; for (let i = 0; i + 1 < b.length; i += 2) s += String.fromCharCode(big ? b[i] << 8 | b[i + 1] : b[i + 1] << 8 | b[i]); if (b.length % 2) s += '\ufffd'; s = s.toWellFormed(); }
  return s;
}
const ENCODINGS = { 'utf-8': 'utf-8 utf8 unicode-1-1-utf-8 unicode11utf8 unicode20utf8 x-unicode20utf8', 'utf-16le': 'utf-16le utf-16 ucs-2 unicode csunicode iso-10646-ucs-2 unicodefeff', 'utf-16be': 'utf-16be unicodefffe', 'windows-1252': 'windows-1252 latin1 iso-8859-1 iso8859-1 iso88591 ascii us-ascii l1 cp1252 x-cp1252 cp819 ansi_x3.4-1968' };
class TextDecoder {
  constructor(name = 'utf-8', o = {}) { name = String(name).trim().toLowerCase(); const known = Object.keys(ENCODINGS).find(k => ENCODINGS[k].split(' ').includes(name)); if (!known) { n.missing(`the encoding \`${name}\``); throw new RangeError(`the encoding \`${name}\` is not known`); } this.encoding = known; this.fatal = !!o.fatal; this.ignoreBOM = !!o.ignoreBOM; this[IN] = null; }
  decode(v, o) {
    let b = v === undefined ? new Uint8Array(0) : bytesOf(v);
    if (this[IN]) { const all = new Uint8Array(this[IN].length + b.length); all.set(this[IN]); all.set(b, this[IN].length); b = all; this[IN] = null; }
    if (this.encoding !== 'utf-8') { const odd = o?.stream && this.encoding !== 'windows-1252' ? b.length % 2 : 0; if (odd) { this[IN] = b.slice(-1); b = b.slice(0, -1); } const s = fromPlain(b, this.encoding); return !this.ignoreBOM && s[0] === '\ufeff' ? s.slice(1) : s; }
    if (o && o.stream) { let k = b.length, back = 0; while (back < 3 && k > 0 && (b[k - 1] & 0xC0) === 0x80) { k--; back++; } if (k > 0 && b[k - 1] >= 0xC0 && back < (b[k - 1] >= 0xF0 ? 3 : b[k - 1] >= 0xE0 ? 2 : 1)) { this[IN] = b.slice(k - 1); b = b.slice(0, k - 1); } }
    const s = n.decode(b, this.fatal);
    if (s === null) throw new TypeError('these bytes are not a text');
    return !this.ignoreBOM && s[0] === '\ufeff' ? s.slice(1) : s;
  }
}
class Blob {
  constructor(parts = [], o = {}) { const l = [...parts].map(p => p instanceof Blob ? p[OF] : bytesOf(p)), all = new Uint8Array(l.reduce((k, b) => k + b.length, 0)); let at = 0; for (const b of l) { all.set(b, at); at += b.length; } this[OF] = all; define(this, 'type', { value: String(o.type ?? '').toLowerCase(), enumerable: true }); }
  get size() { return this[OF].length; }
  arrayBuffer() { return Promise.resolve(this[OF].slice().buffer); }
  bytes() { return Promise.resolve(this[OF].slice()); }
  text() { return Promise.resolve(n.decode(this[OF], false)); }
  slice(a, b, type) { return new Blob([this[OF].slice(a, b)], { type }); }
  stream() { return new ReadableStream(this[OF]); }
}
class File extends Blob { constructor(parts, name, o = {}) { super(parts, o); this.name = String(name); this.lastModified = o.lastModified ?? Date.now(); this.webkitRelativePath = ''; } }
S.blobs ??= new Map();
class FileReader extends EventTarget {
  constructor() { super(); this.readyState = 0; this.result = null; this.error = null; }
  [NOW](b, f) { this.readyState = 1; later(() => { if (this.readyState !== 1) return; this.result = f(b[OF]); this.readyState = 2; fire(this, 'load'); fire(this, 'loadend'); }); }
  readAsText(b) { this[NOW](b, x => n.decode(x, false)); } readAsArrayBuffer(b) { this[NOW](b, x => x.slice().buffer); } readAsDataURL(b) { this[NOW](b, x => `data:${b.type || 'application/octet-stream'};base64,${n.toBase64(x)}`); } readAsBinaryString(b) { this[NOW](b, x => Array.from(x, c => String.fromCharCode(c)).join('')); }
  abort() { this.readyState = 2; this.result = null; fire(this, 'abort'); }
}
handlers(FileReader.prototype, ['load', 'loadend', 'loadstart', 'progress', 'error', 'abort']);
// All of it is there at once, so a stream is one piece.
class ReadableStream {
  constructor(from = {}) {
    this[LISTS] = []; this[STOP] = false; this[WAIT] = []; this.locked = false;
    if (from instanceof Uint8Array) { if (from.length) this[LISTS].push(from); this[STOP] = true; return; }
    const me = this, c = { desiredSize: 1, enqueue(v) { me[LISTS].push(v); me[NOW](); }, close() { me[STOP] = true; me[NOW](); }, error(e) { me[IN] = [e]; me[NOW](); } };
    this[OF] = [from, c];
    if (from.start) from.start(c);
  }
  [NOW]() { while (this[WAIT].length) { if (this[LISTS].length) this[WAIT].shift()[0]({ value: this[LISTS].shift(), done: false }); else if (this[IN]) this[WAIT].shift()[1](this[IN][0]); else if (this[STOP]) this[WAIT].shift()[0]({ value: undefined, done: true }); else break; } }
  getReader() { const me = this; if (me.locked) refuse('the stream is being read already'); me.locked = true; return { read: () => new Promise((ok, no) => { me[WAIT].push([ok, no]); me[NOW](); if (me[WAIT].length && me[OF] && me[OF][0].pull) Promise.resolve(me[OF][0].pull(me[OF][1])).catch(e => { me[IN] = [e]; me[NOW](); }); }), releaseLock() { me.locked = false; }, cancel(e) { return me.cancel(e); }, closed: new Promise(() => {}) }; }
  cancel(e) { this[STOP] = true; this[LISTS] = []; if (this[OF] && this[OF][0].cancel) this[OF][0].cancel(e); this[NOW](); return Promise.resolve(); }
  async *[Symbol.asyncIterator]() { const r = this.getReader(); for (;;) { const { value, done } = await r.read(); if (done) return; yield value; } }
  tee() { const l = this[LISTS]; const a = new ReadableStream(), b = new ReadableStream(); for (const x of [a, b]) { x[LISTS] = [...l]; x[STOP] = true; } return [a, b]; }
  async pipeTo(to, o = {}) {
    const r = this.getReader(), w = to.getWriter();
    try { for (;;) { const { value, done } = await r.read(); if (done) break; await w.write(value); } }
    catch (e) { if (!o.preventAbort) await w.abort(e).catch(() => {}); throw e; } finally { r.releaseLock(); }
    if (!o.preventClose) await w.close();
  }
  pipeThrough(t, o) { this.pipeTo(t.writable, o).catch(() => {}); return t.readable; }
  static from(all) { const it = all[Symbol.asyncIterator]?.() ?? all[Symbol.iterator](); return new ReadableStream({ async pull(c) { const { value, done } = await it.next(); if (done) c.close(); else c.enqueue(value); } }); }
}
// One piece goes in after the other; there is no limit to how many wait.
class WritableStream {
  constructor(to = {}) {
    this.locked = false; this[STOP] = null; this[OF] = to; this[IN] = { error: e => { this[STOP] ??= [e]; }, signal: new AbortSignal(WAIT) };
    this[WAIT] = to.start ? Promise.resolve(to.start(this[IN])) : Promise.resolve();
    this[WAIT].catch(e => { this[STOP] ??= [e]; });
  }
  [NOW](f) { const p = this[WAIT].then(() => { if (this[STOP]) throw this[STOP][0]; return f(); }); this[WAIT] = p.catch(e => { this[STOP] ??= [e]; }); return p; }
  getWriter() { return new WritableStreamDefaultWriter(this); }
  close() { return this[NOW](() => this[OF].close?.()).then(() => { this[STOP] ??= [new TypeError('the stream is closed')]; }); }
  abort(e) { if (this[STOP]) return Promise.resolve(); this[STOP] = [e]; return Promise.resolve(this[OF].abort?.(e)).then(() => {}); }
}
class WritableStreamDefaultWriter {
  constructor(s) { if (!(s instanceof WritableStream)) refuse('a stream to write to was expected'); if (s.locked) refuse('the stream is being written already'); s.locked = true; this[OF] = s; this[STOP] = Promise.withResolvers(); this[STOP].promise.catch(() => {}); }
  get closed() { return this[STOP].promise; }
  get ready() { const s = this[OF]; return s[STOP] ? Promise.reject(s[STOP][0]) : Promise.resolve(); }
  get desiredSize() { return this[OF][STOP] ? null : 1; }
  write(v) { const s = this[OF]; if (!s) return Promise.reject(new TypeError('the stream was let go')); return s[NOW](() => s[OF].write?.(v, s[IN])).then(() => {}); }
  close() { return this[OF].close().then(() => { this[STOP].resolve(); }, e => { this[STOP].reject(e); throw e; }); }
  abort(e) { this[STOP].reject(e); return this[OF].abort(e); }
  releaseLock() { if (this[OF]) this[OF].locked = false; this[OF] = null; }
}
class CountQueuingStrategy { constructor(o) { this.highWaterMark = o.highWaterMark; } size() { return 1; } }
class ByteLengthQueuingStrategy { constructor(o) { this.highWaterMark = o.highWaterMark; } size(v) { return v.byteLength; } }
class TransformStream {
  constructor(t = {}) {
    let c;
    this.readable = new ReadableStream({ start(x) { c = x; } });
    c.terminate = () => c.close();
    const started = t.start ? Promise.resolve(t.start(c)) : null;
    this.writable = new WritableStream({
      start: () => started,
      async write(v) { try { if (t.transform) await t.transform(v, c); else c.enqueue(v); } catch (e) { c.error(e); throw e; } },
      async close() { try { if (t.flush) await t.flush(c); } catch (e) { c.error(e); throw e; } c.close(); },
      abort(e) { c.error(e); },
    });
  }
}
class TextDecoderStream extends TransformStream { constructor(name, o) { const d = new TextDecoder(name, o); super({ transform(v, c) { const s = d.decode(v, { stream: true }); if (s) c.enqueue(s); }, flush(c) { const s = d.decode(); if (s) c.enqueue(s); } }); this.encoding = d.encoding; } }
// Half of a letter waits for the other half.
class TextEncoderStream extends TransformStream { constructor() { let half = ''; super({ transform(v, c) { let s = half + String(v); half = /[\ud800-\udbff]$/.test(s) ? s.slice(-1) : ''; if (half) s = s.slice(0, -1); if (s) c.enqueue(n.encode(s)); }, flush(c) { if (half) c.enqueue(n.encode('\ufffd')); } }); this.encoding = 'utf-8'; } }

// ── asking for things ──

class Headers {
  constructor(from) { this[OF] = new Map(); if (from) for (const [k, v] of from instanceof Headers || Array.isArray(from) || typeof from[Symbol.iterator] === 'function' ? from : Object.entries(from)) this.append(k, v); }
  append(k, v) { k = String(k).toLowerCase(); v = String(v).trim(); if (!/^[\w!#$%&'*+.^`|~-]+$/.test(k)) refuse(`\`${k}\` cannot be the name of a header`); this[OF].set(k, this[OF].has(k) ? `${this[OF].get(k)}, ${v}` : v); }
  set(k, v) { this.delete(k); this.append(k, v); }
  get(k) { return this[OF].get(String(k).toLowerCase()) ?? null; }
  has(k) { return this[OF].has(String(k).toLowerCase()); }
  delete(k) { this[OF].delete(String(k).toLowerCase()); }
  getSetCookie() { return []; }
  forEach(f, self) { for (const [k, v] of this) f.call(self, v, k, this); }
  *entries() { for (const x of [...this[OF]].sort((a, b) => a[0] < b[0] ? -1 : 1)) yield x; }
  *keys() { for (const [k] of this) yield k; }
  *values() { for (const [, v] of this) yield v; }
  [Symbol.iterator]() { return this.entries(); }
}
// The bytes of a body and the type that goes with them.
function bodyOf(b) {
  if (b == null) return [null, null];
  if (typeof b === 'string') return [n.encode(b), 'text/plain;charset=UTF-8'];
  if (b instanceof URLSearchParams) return [n.encode(b.toString()), 'application/x-www-form-urlencoded;charset=UTF-8'];
  if (b instanceof Blob) return [b[OF], b.type || null];
  if (b instanceof FormData) {
    const edge = '----leech' + crypto.randomUUID().replace(/-/g, ''), parts = [];
    for (const [k, v] of b) { const name = String(k).replace(/"/g, '%22'); if (typeof v === 'string') parts.push(`--${edge}\r\nContent-Disposition: form-data; name="${name}"\r\n\r\n${v}\r\n`); else parts.push(`--${edge}\r\nContent-Disposition: form-data; name="${name}"; filename="${v.name}"\r\nContent-Type: ${v.type || 'application/octet-stream'}\r\n\r\n`, v, '\r\n'); }
    parts.push(`--${edge}--\r\n`);
    return [new Blob(parts)[OF], 'multipart/form-data; boundary=' + edge];
  }
  if (b instanceof ArrayBuffer || ArrayBuffer.isView(b)) return [bytesOf(b).slice(), null];
  if (b instanceof ReadableStream) { const l = b[LISTS].map(bytesOf); return [new Blob(l)[OF], null]; }
  return [n.encode(String(b)), 'text/plain;charset=UTF-8'];
}
class Body {
  get body() { const b = this[OF]; if (b === null) return null; return this[IN] || (this[IN] = new ReadableStream(b)); }
  get bodyUsed() { return !!this[STOP] || !!(this[IN] && this[IN].locked); }
  async [NOW]() { if (this.bodyUsed) refuse('the body was read already'); this[STOP] = this[OF] !== null; return this[OF] ?? new Uint8Array(0); }
  async bytes() { return (await this[NOW]()).slice(); }
  async arrayBuffer() { return (await this[NOW]()).slice().buffer; }
  async text() { return new TextDecoder().decode(await this[NOW]()); }
  async json() { return JSON.parse(await this.text()); }
  async blob() { return new Blob([await this[NOW]()], { type: this.headers.get('content-type') ?? '' }); }
  async formData() { const f = new FormData(); for (const [k, v] of new URLSearchParams(await this.text())) f.append(k, v); return f; }
}
class Request extends Body {
  constructor(from, o = {}) {
    super();
    const old = from instanceof Request ? from : null;
    this.url = old ? old.url : address(String(from)) ?? refuse(`\`${from}\` is not an address`);
    this.method = String(o.method ?? old?.method ?? 'GET').toUpperCase();
    this.headers = new Headers(o.headers ?? old?.headers);
    this.signal = o.signal ?? old?.signal ?? new AbortSignal(WAIT);
    for (const [k, v] of [['mode', 'cors'], ['credentials', 'same-origin'], ['cache', 'default'], ['redirect', 'follow'], ['referrer', 'about:client'], ['integrity', ''], ['keepalive', false], ['destination', '']]) this[k] = o[k] ?? old?.[k] ?? v;
    const [b, type] = o.body != null ? bodyOf(o.body) : [old ? old[OF] : null, null];
    if (b !== null && (this.method === 'GET' || this.method === 'HEAD')) refuse(`a request with \`${this.method}\` has no body`);
    this[OF] = b;
    if (type && !this.headers.has('content-type')) this.headers.set('content-type', type);
  }
  clone() { return new Request(this); }
}
class Response extends Body {
  constructor(b = null, o = {}) { super(); this.status = o.status ?? 200; if (this.status !== 0 && (this.status < 200 || this.status > 599)) throw new RangeError('no such status'); this.statusText = o.statusText ?? ''; this.headers = new Headers(o.headers); this.url = ''; this.type = 'default'; this.redirected = false; if (b instanceof ReadableStream) { this[OF] = null; this[IN] = b; this[NOW] = async () => { const l = []; for await (const x of b) l.push(bytesOf(x)); return new Blob(l)[OF]; }; } else { const [x, type] = bodyOf(b); this[OF] = x; if (type && !this.headers.has('content-type')) this.headers.set('content-type', type); } }
  get ok() { return this.status >= 200 && this.status < 300; }
  clone() { if (this.bodyUsed) refuse('the body was read already'); const r = new Response(this[OF], this); r.url = this.url; r.type = this.type; return r; }
  static json(v, o = {}) { const r = new Response(JSON.stringify(v), o); r.headers.set('content-type', 'application/json'); return r; }
  static error() { const r = new Response(); r.status = 0; r.type = 'error'; return r; }
  static redirect(to, status = 302) { return new Response(null, { status, headers: { location: address(to) } }); }
}
// What waits for an answer of the host, by its number.
const waiting = new Map();
function ask(kind, url, method, headers, body, f) { const id = n.ask(kind, url, method, headers, body); waiting.set(id, f); return id; }
function answer(id, status, headers, body, url) { const f = waiting.get(id); if (!f) return; waiting.delete(id); f(status, headers, body, url); }
const headed = h => [...h].map(([k, v]) => `${k}: ${v}`).join('\r\n');
const unheaded = s => { const h = new Headers(); for (const l of s.split(/\r?\n/)) { const k = l.indexOf(':'); if (k > 0) try { h.append(l.slice(0, k), l.slice(k + 1)); } catch (_) {} } return h; };
// `data:` and `blob:` need nobody.
function atHand(url) {
  if (url.startsWith('blob:')) { const b = S.blobs.get(url); return b ? [200, `content-type: ${b.type}`, b[OF]] : [0, '', new Uint8Array(0)]; }
  if (url.startsWith('data:')) { const k = url.indexOf(','), type = url.slice(5, k), rest = url.slice(k + 1); return [200, `content-type: ${type.replace(/;base64$/i, '') || 'text/plain;charset=US-ASCII'}`, /;base64$/i.test(type) ? n.fromBase64(plus(rest.replace(/\+/g, '%2B'))) ?? new Uint8Array(0) : n.encode(plus(rest.replace(/\+/g, '%2B')))]; }
  return null;
}
function fetch(from, o) {
  return new Promise((ok, no) => {
    const r = new Request(from, o);
    if (r.signal.aborted) { no(r.signal.reason); return; }
    const done = (status, headers, body, url) => {
      if (status === 0) { no(new TypeError(`\`${r.url}\` could not be fetched`)); return; }
      const a = new Response(status === 204 || status === 304 ? null : body, { status: Math.max(200, status), headers: unheaded(headers) });
      a.url = url || r.url; a.type = 'basic'; a.redirected = a.url !== r.url; ok(a);
    };
    const near = atHand(r.url);
    if (near) { done(...near); return; }
    const id = ask('fetch', r.url, r.method, headed(r.headers), r[OF], done);
    r.signal.addEventListener('abort', () => { if (waiting.delete(id)) { n.unask(id); no(r.signal.reason); } });
  });
}
class XMLHttpRequestEventTarget extends EventTarget {}
handlers(XMLHttpRequestEventTarget.prototype, ['loadstart', 'progress', 'abort', 'error', 'load', 'timeout', 'loadend']);
class XMLHttpRequestUpload extends XMLHttpRequestEventTarget {}
class XMLHttpRequest extends XMLHttpRequestEventTarget {
  constructor() { super(); Object.assign(this, { readyState: 0, status: 0, statusText: '', responseType: '', timeout: 0, withCredentials: false, responseURL: '', upload: new XMLHttpRequestUpload() }); this[OF] = null; this[IN] = null; }
  open(method, url, async = true) { if (!async && !hired) n.missing('an `XMLHttpRequest` that is waited for: it goes on without waiting'); this[OF] = { now: !async && hired !== null, method: String(method).toUpperCase(), url: address(String(url)) ?? bad(`\`${url}\` is not an address`, 'SyntaxError'), headers: new Headers(), id: 0 }; this[IN] = null; this.status = 0; this[NOW](1); }
  [NOW](k) { this.readyState = k; fire(this, 'readystatechange'); }
  setRequestHeader(k, v) { if (this.readyState !== 1) bad('it is not open', 'InvalidStateError'); this[OF].headers.append(k, v); }
  overrideMimeType() {}
  send(b) {
    if (this.readyState !== 1 || this[OF].id) bad('it is not open', 'InvalidStateError');
    const q = this[OF], [body, type] = q.method === 'GET' || q.method === 'HEAD' ? [null, null] : bodyOf(b);
    if (type && !q.headers.has('content-type')) q.headers.set('content-type', type);
    fire(this, 'loadstart');
    const done = (status, headers, data, url) => {
      if (this[OF] !== q) return;
      if (status === 0) { this[NOW](4); fire(this, 'error', {}, kinds.ProgressEvent); fire(this, 'loadend', {}, kinds.ProgressEvent); return; }
      this.status = status; this.responseURL = url || q.url; this[LISTS] = unheaded(headers); this[NOW](2); this[IN] = data; this[NOW](3); const o = { lengthComputable: true, loaded: data.length, total: data.length }; fire(this, 'progress', o, kinds.ProgressEvent); this[NOW](4); fire(this, 'load', o, kinds.ProgressEvent); fire(this, 'loadend', o, kinds.ProgressEvent);
    };
    const near = atHand(q.url);
    if (q.now) { q.id = -1; const x = near ? { status: near[0], headers: near[1], body: near[2], url: q.url } : atOnce(q.url, q.method, headed(q.headers), body); if (!x || x.status === 0) { this[OF] = { ...q }; this[NOW](4); bad(`\`${q.url}\` did not come`, 'NetworkError'); } done(x.status, x.headers, x.body, x.url); return; }
    if (near) { q.id = -1; later(() => done(...near)); } else q.id = ask('fetch', q.url, q.method, headed(q.headers), body, done);
    if (this.timeout > 0) setTimeout(() => { if (this[OF] === q && waiting.delete(q.id)) { n.unask(q.id); this[NOW](4); fire(this, 'timeout'); fire(this, 'loadend'); } }, this.timeout);
  }
  abort() { const q = this[OF]; if (q && q.id && this.readyState !== 4) { waiting.delete(q.id); n.unask(q.id); this[OF] = { ...q }; this[NOW](4); fire(this, 'abort'); fire(this, 'loadend'); } this.readyState = 0; this.status = 0; }
  getResponseHeader(k) { return this[LISTS]?.get(k) ?? null; }
  getAllResponseHeaders() { return this[LISTS] ? [...this[LISTS]].map(([k, v]) => `${k}: ${v}\r\n`).join('') : ''; }
  get responseText() { if (this.responseType !== '' && this.responseType !== 'text') bad('the answer is not a text', 'InvalidStateError'); return this[IN] ? n.decode(this[IN], false) : ''; }
  get responseXML() { n.missing('`responseXML`'); return null; }
  get response() { const t = this.responseType; if (t === '' || t === 'text') return this.responseText; if (!this[IN] || this.readyState !== 4) return null; if (t === 'json') try { return JSON.parse(n.decode(this[IN], false)); } catch (_) { return null; } if (t === 'arraybuffer') return this[MAKES] || (this[MAKES] = this[IN].slice().buffer); if (t === 'blob') return new Blob([this[IN]], { type: this.getResponseHeader('content-type') ?? '' }); return new DOMParser().parseFromString(n.decode(this[IN], false), 'text/html'); }
}
for (const [k, v] of [['UNSENT', 0], ['OPENED', 1], ['HEADERS_RECEIVED', 2], ['LOADING', 3], ['DONE', 4]]) for (const o of [XMLHttpRequest, XMLHttpRequest.prototype]) define(o, k, { value: v, enumerable: true });
handlers(XMLHttpRequest.prototype, ['readystatechange']);
// Lines that stay open are not there: they fail as if nobody answered.
class WebSocket extends EventTarget { constructor(url) { super(); n.missing('`WebSocket`'); this.url = String(url); this.readyState = 3; this.binaryType = 'blob'; this.bufferedAmount = 0; this.protocol = this.extensions = ''; later(() => { fire(this, 'error'); fire(this, 'close', { code: 1006 }, kinds.CloseEvent); }); } send() { bad('it is not open', 'InvalidStateError'); } close() {} }
for (const [k, v] of [['CONNECTING', 0], ['OPEN', 1], ['CLOSING', 2], ['CLOSED', 3]]) for (const o of [WebSocket, WebSocket.prototype]) define(o, k, { value: v });
handlers(WebSocket.prototype, ['open', 'message', 'error', 'close']);
class EventSource extends EventTarget { constructor(url) { super(); n.missing('`EventSource`'); this.url = String(url); this.readyState = 2; later(() => fire(this, 'error')); } close() {} }
handlers(EventSource.prototype, ['open', 'message', 'error']);
// The two ends of a channel know each other. What comes before anyone listens waits in `[WAIT]`.
class MessagePort extends EventTarget {
  constructor(key) { if (key !== WAIT) refuse('Illegal constructor'); super(); this[WAIT] = []; this[OF] = null; this[HEARS] = make(null); }
  postMessage(v, o) {
    if (!arguments.length) refuse('`postMessage` takes a message');
    const moved = Array.isArray(o) ? o : o?.transfer, to = this[OF];
    if (moved && [...moved].includes(this)) bad('a port cannot go through itself', 'DataCloneError');
    if (to && to !== this) to[NOW](v, moved); else copied(v, moved);
  }
  start() { if (this[WAIT]) { const l = this[WAIT]; this[WAIT] = null; for (const x of l) this[STOP](x); } }
  close() { const to = this[OF]; this[OF] = null; if (to && to !== this) { to[OF] = null; } }
  [NOW](v, moved) { const x = copied(v, moved); if (this[WAIT]) this[WAIT].push(x); else this[STOP](x); }
  [STOP]([data, ports]) { later(() => { deliver(this, data, { ports }); }); }
}
handlers(MessagePort.prototype, ['message', 'messageerror', 'close']);
{ const d = Object.getOwnPropertyDescriptor(MessagePort.prototype, 'onmessage'); define(MessagePort.prototype, 'onmessage', { ...d, set(f) { d.set.call(this, f); this.start(); } }); }
// The end of a channel that another window had, as one of this window.
function movedPort(x) { const y = new MessagePort(WAIT), other = x[OF]; if (other && other !== x) { y[OF] = other; other[OF] = y; } if (x[WAIT]) y[WAIT] = x[WAIT]; x[OF] = null; return y; }
class MessageChannel { constructor() { const a = this.port1 = new MessagePort(WAIT), b = this.port2 = new MessagePort(WAIT); a[OF] = b; b[OF] = a; } }
S.channels ??= [];
class BroadcastChannel extends EventTarget {
  constructor(name) { if (!arguments.length) refuse('a channel needs a name'); super(); define(this, 'name', { value: String(name), enumerable: true }); this[OF] = n.origin(); this[IN] = n.thisFrame(); S.channels.push(this); }
  postMessage(v) { if (this[STOP]) bad('the channel is closed', 'InvalidStateError'); cloned(v); for (const c of [...S.channels]) if (c !== this && c.name === this.name && c[OF] === this[OF] && n.isOpen(c[IN])) c[NOW](v, this[OF]); }
  close() { this[STOP] = true; drop(S.channels, this); }
  [NOW](v, from) { const data = cloned(v); later(() => { if (!this[STOP]) deliver(this, data, { origin: seenOrigin(from) }); }); }
}
handlers(BroadcastChannel.prototype, ['message', 'messageerror']);

const kindIn = x => x === null || typeof x !== 'object' ? '' : n.kindOf(x) || String(x[Symbol.toStringTag] ?? '');
const VIEWS = { Int8Array, Uint8Array, Uint8ClampedArray, Int16Array, Uint16Array, Int32Array, Uint32Array, Float32Array, Float64Array, BigInt64Array, BigUint64Array, ...(typeof Float16Array === 'function' ? { Float16Array } : {}) };
function structuredClone(v, o) { return copied(v, Array.isArray(o) ? o : o?.transfer)[0]; }
// A copy made of the classes of this window, whichever one `v` is from. `moved` has the ports that go along, and gets what they become.
function cloned(v, moved) {
  const seen = new Map();
  const go = x => {
    if (typeof x === 'symbol' || typeof x === 'function') bad('this cannot be cloned', 'DataCloneError');
    if (typeof x !== 'object' || x === null) return x;
    if (seen.has(x)) return seen.get(x);
    let y;
    const keep = z => { seen.set(x, z); return z; };
    if (isNode(x) || isWindow(x)) bad('this cannot be cloned', 'DataCloneError');
    if (Array.isArray(x)) { y = keep(new Array(x.length)); for (const k of Object.keys(x)) y[k] = go(x[k]); return y; }
    switch (kindIn(x)) {
      case 'Date': return keep(new Date(+x));
      case 'RegExp': return keep(new RegExp(x.source, x.flags));
      case 'Map': y = keep(new Map()); for (const [k, w] of [...x]) y.set(go(k), go(w)); return y;
      case 'Set': y = keep(new Set()); for (const w of [...x]) y.add(go(w)); return y;
      case 'ArrayBuffer': if (x.detached) bad('the bytes of this buffer were handed on', 'DataCloneError'); y = keep(new ArrayBuffer(x.byteLength)); new Uint8Array(y).set(new Uint8Array(x)); return y;
      case 'View': { const C = VIEWS[x[Symbol.toStringTag]]; return keep(C ? new C(go(x.buffer), x.byteOffset, x.length) : new DataView(go(x.buffer), x.byteOffset, x.byteLength)); }
      case 'Error': y = keep(new ({ TypeError, RangeError, SyntaxError, ReferenceError, EvalError, URIError }[x.name] || Error)(x.message)); if (!Object.hasOwn(x, 'message')) delete y.message; if ('cause' in x) define(y, 'cause', { value: go(x.cause), writable: true, configurable: true }); if (x[OF] && WRONGS[x.name] !== undefined) y = keep(new DOMException(x.message, x.name)); return y;
      case 'Boxed': return keep(Object(x.valueOf()));
      case 'File': return keep(new File([x[OF]], x.name, { type: x.type, lastModified: x.lastModified }));
      case 'Blob': return keep(new Blob([x[OF]], { type: x.type }));
      case 'ImageData': return keep(new ImageData(go(x.data), x.width, x.height));
      case 'MessagePort': if (moved?.has(x)) { y = keep(movedPort(x)); moved.set(x, y); return y; } break;
      case 'FileList': return keep(fixed([...x].map(go), FileList));
      case 'OffscreenCanvas': if (moved?.has(x)) { y = keep(movedCanvas(x)); moved.set(x, y); return y; } break;
      case 'ImageBitmap': if (!x[OF]) bad('the picture was closed', 'DataCloneError'); y = keep(copiedBitmap(x, moved?.has(x))); if (moved?.has(x)) moved.set(x, y); return y;
      case 'Object': case '': case 'Arguments': y = keep({}); for (const k of Object.keys(x)) y[k] = go(x[k]); return y;
    }
    if (typeof x[Symbol.toStringTag] !== 'string' || !(kindIn(x) in shown) && !['Promise', 'WeakMap', 'WeakSet', 'WeakRef'].includes(kindIn(x))) { y = keep({}); for (const k of Object.keys(x)) y[k] = go(x[k]); return y; }
    bad('this cannot be cloned', 'DataCloneError');
  };
  return go(v);
}
