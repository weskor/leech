// ── addresses ──

// What the page was written in when that is not UTF-8: questions to a server go by that.
let writtenIn = '';
// What scripts give is sent in UTF-8, whatever the page is written in.
const plainAddress = v => URL.parse(v, document.baseURI)?.href ?? null;
const address = v => URL.parse(writtenIn ? n.addressBy(String(v), writtenIn) : v, document.baseURI)?.href ?? null;
class URL {
  constructor(text, base) { const p = n.url(String(text), base === undefined ? null : String(base)); if (!p) throw new TypeError(`\`${text}\` is not an address`); this[OF] = p; }
  static parse(text, base = undefined) { if (!arguments.length) refuse(FEW); try { return new URL(text, base); } catch (_) { return null; } }
  static canParse(text, base = undefined) { if (!arguments.length) refuse('`canParse` takes an address'); return URL.parse(text, base) !== null; }
  static createObjectURL(b) { if (kindIn(b) !== 'Blob' && kindIn(b) !== 'File') refuse('`createObjectURL` takes a `Blob`'); const key = 'blob:' + G.location.origin + '/' + crypto.randomUUID(); S.blobs.set(key, b); return key; }
  static revokeObjectURL(key) { if (!arguments.length) refuse(FEW); key = String(key); S.blobs.delete(key); }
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
  append(k, v) { if (arguments.length < 2) refuse(FEW); this[LISTS].push([usv(k), usv(v)]); this[WAIT](); }
  delete(k, v) { if (!arguments.length) refuse(FEW); k = usv(k); if (v !== undefined) v = usv(v); this[LISTS] = this[LISTS].filter(x => x[0] !== k || (v !== undefined && x[1] !== v)); this[WAIT](); }
  get(k) { if (!arguments.length) refuse(FEW); k = usv(k); return this[LISTS].find(x => x[0] === k)?.[1] ?? null; }
  getAll(k) { if (!arguments.length) refuse(FEW); k = usv(k); return this[LISTS].filter(x => x[0] === k).map(x => x[1]); }
  has(k, v) { if (!arguments.length) refuse(FEW); k = usv(k); if (v !== undefined) v = usv(v); return this[LISTS].some(x => x[0] === k && (v === undefined || x[1] === v)); }
  set(k, v) { if (arguments.length < 2) refuse(FEW); k = usv(k); v = usv(v); let done = false; this[LISTS] = this[LISTS].filter(x => { if (x[0] !== k) return true; if (done) return false; done = true; x[1] = v; return true; }); if (!done) this[LISTS].push([k, v]); this[WAIT](); }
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

class TextEncoder {
  get encoding() { return 'utf-8'; }
  encode(s = '') { return n.encode(String(s)); }
  encodeInto(s, to) { if (!(to instanceof Uint8Array)) refuse('`encodeInto` takes a `Uint8Array`'); s = String(s); let b = n.encode(s), read = s.length; if (b.length > to.length) { let k = to.length; while (k > 0 && (b[k] & 0xC0) === 0x80) k--; b = b.subarray(0, k); read = n.decode(b, false).length; } to.set(b); return { read, written: b.length }; }
}
const bytesOf = v => v instanceof ArrayBuffer ? new Uint8Array(v) : ArrayBuffer.isView(v) ? new Uint8Array(v.buffer, v.byteOffset, v.byteLength) : n.encode(String(v));
const tables = new Map(), MANY_BYTES = /^(big5|shift_jis|euc-jp|iso-2022-jp|euc-kr|gbk|gb18030)$/;
function fromPlain(b, name) {
  let s = '';
  if (name.startsWith('utf-16')) { const big = name === 'utf-16be'; for (let i = 0; i + 1 < b.length; i += 2) s += String.fromCharCode(big ? b[i] << 8 | b[i + 1] : b[i + 1] << 8 | b[i]); if (b.length % 2) s += '\ufffd'; return s.toWellFormed(); }
  // Programs from before there were typed arrays carry bytes in this one.
  if (name === 'x-user-defined') { for (const c of b) s += String.fromCharCode(c < 128 ? c : 0xF700 + c); return s; }
  let t = tables.get(name); if (!t) tables.set(name, t = n.lettersOf(name));
  for (const c of b) s += c < 128 ? String.fromCharCode(c) : t[c - 128];
  return s;
}
class TextDecoder {
  constructor(name = 'utf-8', o) { name = String(name).replace(/^[\t\n\f\r ]+|[\t\n\f\r ]+$/g, ''); const known = n.charsetOf(name); if (!known) throw new RangeError(`the encoding \`${name}\` is not known`); this[OF] = { encoding: known, fatal: !!o?.fatal, ignoreBOM: !!o?.ignoreBOM, rest: null, on: false, mode: 0 }; }
  // What is left of a letter that goes on waits in `rest`, `mode` is what ISO-2022-JP is at, and `on` says that this is not the start.
  decode(v, o) {
    const me = this[OF], more = !!o?.stream, first = !me.on && !me.ignoreBOM, many = MANY_BYTES.test(me.encoding);
    let b = v === undefined || (v.buffer ?? v).detached ? new Uint8Array(0) : bytesOf(v), s;
    if (me.rest) { const all = new Uint8Array(me.rest.length + b.length); all.set(me.rest); all.set(b, me.rest.length); b = all; me.rest = null; }
    const fail = () => { me.on = false; me.rest = null; me.mode = 0; throw new TypeError('these bytes are not a text'); };
    if (many) {
      const [text, used, mode, bad] = n.decodeMany(me.encoding, b, more, me.mode);
      if (bad && me.fatal) fail();
      if (more && +used < b.length) me.rest = b.slice(+used);
      me.mode = more ? +mode : 0; s = text;
    }
    else if (me.encoding !== 'utf-8') { const odd = more && me.encoding.startsWith('utf-16') ? b.length % 2 : 0; if (odd) { me.rest = b.slice(-1); b = b.slice(0, -1); } s = fromPlain(b, me.encoding); if (me.fatal && s.includes('\ufffd')) fail(); }
    else {
      if (more) { let k = b.length, back = 0; while (back < 3 && k > 0 && (b[k - 1] & 0xC0) === 0x80) { k--; back++; } if (k > 0 && b[k - 1] >= 0xC0 && back < (b[k - 1] >= 0xF0 ? 3 : b[k - 1] >= 0xE0 ? 2 : 1)) { me.rest = b.slice(k - 1); b = b.slice(0, k - 1); } }
      s = n.decode(b, me.fatal);
      if (s === null) fail();
    }
    me.on = more && (me.on || s !== '');
    return first && s[0] === '\ufeff' && me.encoding.startsWith('utf') ? s.slice(1) : s;
  }
}
n.slots(TextDecoder.prototype, 'encoding fatal ignoreBOM');
const utfOf = b => { const s = n.decode(b, false); return s[0] === '\ufeff' ? s.slice(1) : s; };
// A letter for every byte.
const asLatin = b => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return s; };
// What a blob or a file knows is in `[OF]`, and its bytes, which never change, in `[IN]`.
const typed = v => { v = String(v ?? ''); return /[^\x20-\x7e]/.test(v) ? '' : v.toLowerCase(); };
// A place in a `Blob` is the nearest whole number, the even one from half way.
const wholeAt = v => { if (v === undefined) return v; const x = +v, r = Math.round(x); return r !== r ? 0 : r - x === 0.5 && r % 2 ? r - 1 : r; };
const blobOf = (bytes, type) => { const b = make(Blob.prototype); b[IN] = bytes; b[OF] = { type }; return b; };
const fileOf = f => { const x = make(File.prototype); x[IN] = f[IN]; x[OF] = f[OF]; return x; };
const ownTurn = () => isGone() ? null : new Promise(go => later(go));
class Blob {
  constructor(parts = undefined, o = undefined) {
    if (parts !== undefined && (parts === null || (typeof parts !== 'object' && typeof parts !== 'function') || typeof parts[Symbol.iterator] !== 'function')) refuse('a `Blob` takes a list of parts');
    if (o !== undefined && o !== null && typeof o !== 'object' && typeof o !== 'function') refuse('what goes with a `Blob` is an object');
    const list = parts === undefined ? [] : Array.from(parts, p => p instanceof Blob || p instanceof ArrayBuffer || ArrayBuffer.isView(p) ? p : usv(p)), ends = o?.endings, type = o?.type;
    if (ends !== undefined && !['transparent', 'native'].includes(`${ends}`)) refuse(`\`${ends}\` is no value of \`endings\``);
    const l = list.map(p => p instanceof Blob ? p[IN] : p instanceof ArrayBuffer ? p.detached ? n.encode('') : new Uint8Array(p) : ArrayBuffer.isView(p) ? p.buffer.detached ? n.encode('') : bytesOf(p) : n.encode(`${ends}` === 'native' ? p.replace(/\r\n?/g, '\n') : p));
    if (l.length === 1 && (typeof list[0] === 'string' || list[0] instanceof Blob)) this[IN] = l[0];
    else { const all = this[IN] = new Uint8Array(l.reduce((k, b) => k + b.length, 0)); let at = 0; for (const b of l) { all.set(b, at); at += b.length; } }
    this[OF] = { type: typed(type) };
  }
  get size() { return this[IN].length; }
  // What is in one comes in a turn of its own, as from a file: never between a script and its `load`, where SystemJS looks for what the script said.
  async arrayBuffer() { const b = this[IN]; await ownTurn(); return b.slice().buffer; }
  async bytes() { const b = this[IN]; await ownTurn(); return b.slice(); }
  async text() { const b = this[IN]; await ownTurn(); return utfOf(b); }
  slice(a, b, type) { return blobOf(this[IN].subarray(wholeAt(a), wholeAt(b)), type === undefined ? '' : typed(`${type}`)); }
  stream() { return streamOf(this[IN]); }
}
class File extends Blob {
  constructor(parts, name, o = undefined) { if (arguments.length < 2) refuse('a `File` takes a list of parts and a name'); if (parts === undefined) refuse('a `File` takes a list of parts'); super(parts, o); const at = o?.lastModified; this[OF] = { ...this[OF], name: usv(name), lastModified: at === undefined ? Date.now() : Math.trunc(+at) || 0, webkitRelativePath: '' }; }
  get lastModifiedDate() { return new Date(this.lastModified); }
}
n.slots(Blob.prototype, 'type'); n.slots(File.prototype, 'name lastModified webkitRelativePath');
S.blobs ??= new Map();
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
handlers(MessagePort.prototype, 'message messageerror close');
{ const d = Object.getOwnPropertyDescriptor(MessagePort.prototype, 'onmessage'); define(MessagePort.prototype, 'onmessage', { ...d, set(f) { d.set.call(this, f); this.start(); } }); }
// The end of a channel that another window had, as one of this window.
function movedPort(x) { const y = new MessagePort(WAIT), other = x[OF]; if (other && other !== x) { y[OF] = other; other[OF] = y; } if (x[WAIT]) y[WAIT] = x[WAIT]; x[OF] = null; return y; }
class MessageChannel { constructor() { const port1 = new MessagePort(WAIT), port2 = new MessagePort(WAIT); port1[OF] = port2; port2[OF] = port1; this[OF] = { port1, port2 }; } }
n.slots(MessageChannel.prototype, 'port1 port2');
S.channels ??= [];
class BroadcastChannel extends EventTarget {
  constructor(name) { if (!arguments.length) refuse('a channel needs a name'); super(); this[OF] = { name: String(name), origin: n.origin() }; this[IN] = n.thisFrame(); S.channels.push(this); }
  postMessage(v) { if (!arguments.length) refuse('`postMessage` takes a message'); if (this[STOP]) bad('the channel is closed', 'InvalidStateError'); cloned(v); for (const c of [...S.channels]) if (c !== this && c[OF].name === this[OF].name && c[OF].origin === this[OF].origin && n.isOpen(c[IN])) c[NOW](v, this[OF].origin); }
  close() { this[STOP] = true; drop(S.channels, this); }
  [NOW](v, from) { const data = cloned(v); later(() => { if (!this[STOP]) deliver(this, data, { origin: seenOrigin(from) }); }); }
}
n.slots(BroadcastChannel.prototype, 'name');
handlers(BroadcastChannel.prototype, 'message messageerror');

const kindIn = x => x === null || typeof x !== 'object' ? '' : n.kindOf(x) || String(x[Symbol.toStringTag] ?? '');
const VIEWS = { Int8Array, Uint8Array, Uint8ClampedArray, Int16Array, Uint16Array, Int32Array, Uint32Array, Float32Array, Float64Array, BigInt64Array, BigUint64Array, ...(typeof Float16Array === 'function' ? { Float16Array } : {}) };
function structuredClone(v, o) { const w = callsOf(this); if (w) return w.structuredClone(v, o); if (!arguments.length) refuse('`structuredClone` takes what to copy'); opts(o); return copied(v, Array.isArray(o) ? o : o?.transfer)[0]; }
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
      case 'ArrayBuffer': if (x.detached) bad('the bytes of this buffer were handed on', 'DataCloneError'); y = keep(x.resizable ? new ArrayBuffer(x.byteLength, { maxByteLength: x.maxByteLength }) : new ArrayBuffer(x.byteLength)); new Uint8Array(y).set(new Uint8Array(x)); return y;
      case 'View': { const C = VIEWS[x[Symbol.toStringTag]] ?? DataView, how = n.follows(x); if (how === null) bad('the bytes of this view are gone', 'DataCloneError'); return keep(how ? new C(go(x.buffer), x.byteOffset) : new C(go(x.buffer), x.byteOffset, x.length ?? x.byteLength)); }
      case 'Error': { if (x[OF] && 'quota' in x) return keep(new QuotaExceededError(x.message, { quota: x.quota ?? undefined, requested: x.requested ?? undefined })); const d = Object.getOwnPropertyDescriptor(x, 'message'), message = d && 'value' in d ? `${d.value}` : x[OF] ? x.message : ''; y = keep(new ({ TypeError, RangeError, SyntaxError, ReferenceError, EvalError, URIError }[x.name] || Error)(message)); if (!d || !('value' in d)) delete y.message; if ('cause' in x) define(y, 'cause', { value: go(x.cause), writable: true, configurable: true }); if (x[OF] && WRONGS[x.name] !== undefined) y = keep(new DOMException(x.message, x.name)); return y; }
      case 'Boxed': return keep(Object(x.valueOf()));
      case 'File': return keep(fileOf(x));
      case 'Blob': return keep(blobOf(x[IN], x[OF].type));
      case 'DOMPoint': case 'DOMPointReadOnly': case 'DOMRect': case 'DOMRectReadOnly': case 'DOMMatrix': case 'DOMMatrixReadOnly': case 'DOMQuad': { const k = kindIn(x), C = G[k]; return keep(/Point|Rect/.test(k) ? new C(...x[OF]) : C[/Quad/.test(k) ? 'fromQuad' : 'fromMatrix'](x)); }
      case 'ImageData': return keep(new ImageData(go(x.data), x.width, x.height));
      case 'CryptoKey': return keep(inSecret()[3](x));
      case 'MessagePort': if (moved?.has(x)) { y = keep(movedPort(x)); moved.set(x, y); return y; } break;
      case 'FileList': return keep(fixed([...x].map(go), FileList));
      case 'OffscreenCanvas': if (moved?.has(x)) { y = keep(movedCanvas(x)); moved.set(x, y); return y; } break;
      case 'ImageBitmap': if (!x[OF]) bad('the picture was closed', 'DataCloneError'); y = keep(copiedBitmap(x, moved?.has(x))); if (moved?.has(x)) moved.set(x, y); return y;
      case 'Object': case '': case 'Arguments': y = keep({}); for (const k of Object.keys(x)) y[k] = go(x[k]); return y;
    }
    if (x[OF] === undefined && (typeof x[Symbol.toStringTag] !== 'string' || !(kindIn(x) in shown) && !/^(Readable|Writable|Transform)Stream/.test(kindIn(x)) && !['Promise', 'WeakMap', 'WeakSet', 'WeakRef'].includes(kindIn(x)))) { y = keep({}); for (const k of Object.keys(x)) y[k] = go(x[k]); return y; }
    bad('this cannot be cloned', 'DataCloneError');
  };
  return go(v);
}
