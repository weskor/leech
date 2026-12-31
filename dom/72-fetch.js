// ── asking for things ──

// What waits for an answer of the host, by its number, and what hears of a line that stays open.
const waiting = new Map(), openLines = new Map();
// `how` has what else the host goes by: the `mode` and `redirect` of a `fetch`, and who asks (`referrer`, an address) by what `policy`, when that is not the window's own say.
function ask(kind, url, method, headers, body, f, by, how) { const id = n.ask(kind, url, method, headers, body, by, how?.mode, how?.redirect, how?.referrer, how?.policy, how?.credentials); waiting.set(id, f); return id; }
function answer(id, status, headers, body, url, words) { const f = waiting.get(id); if (!f) return; waiting.delete(id); f(status, headers, body, url, words); }
const POLICIES = ['no-referrer', 'no-referrer-when-downgrade', 'same-origin', 'origin', 'strict-origin', 'origin-when-cross-origin', 'strict-origin-when-cross-origin', 'unsafe-url'];
// What `referrerpolicy` on an element says of what it asks for.
function policyOf(x) { const p = x?.getAttribute?.('referrerpolicy')?.toLowerCase(); return POLICIES.includes(p) ? { policy: p } : undefined; }
// Who asks and by what policy, for where an element leads: a pair, or nothing for what the window says itself.
function toldBy(x) { if ((x?.getAttribute?.('rel') ?? '').toLowerCase().split(/\s+/).includes('noreferrer')) return ['', 'no-referrer']; const p = policyOf(x); return p && [n.referring()[0], p.policy]; }
// What an answer says under a name, in small letters.
function headerIn(headers, name) { for (const l of headers.split('\n')) { const k = l.indexOf(':'); if (k > 0 && l.slice(0, k).trim().toLowerCase() === name) return l.slice(k + 1).trim(); } return ''; }
// `data:` and `blob:` need nobody.
function atHand(url) {
  if (url.startsWith('blob:')) { const b = S.blobs.get(url.split('#')[0]); return b ? [200, `content-type: ${b[OF].type}\ncontent-length: ${b[IN].length}`, b[IN]] : [0, '', new Uint8Array(0)]; }
  if (url.startsWith('data:')) return dataAtHand(url);
  return null;
}
// What a `data:` address holds, by the steps of the fetch standard: a part behind `#` is no part of it, `%XX` stands for a byte.
function dataAtHand(url) {
  const whole = url.split('#', 1)[0], k = whole.indexOf(',');
  if (k < 0) return [0, '', new Uint8Array(0)];
  const type = whole.slice(5, k).replace(/^[\t\n\f\r ]+|[\t\n\f\r ]+$/g, ''), said = type.replace(/; *base64$/i, ''), coded = said !== type, rest = whole.slice(k + 1);
  let body;
  if (rest.includes('%')) {
    const from = n.encode(rest);
    let to = 0;
    for (let i = 0; i < from.length; i++) {
      let c = from[i];
      if (c === 37) { const two = String.fromCharCode(from[i + 1] ?? 0, from[i + 2] ?? 0); if (/^[0-9a-f]{2}$/i.test(two)) { c = parseInt(two, 16); i += 2; } }
      from[to++] = c;
    }
    body = from.subarray(0, to);
  }
  if (coded) body = n.fromBase64((body ? asLatin(body) : rest).replace(/[\t\n\f\r ]+/g, ''));
  else body = body ? body.slice() : n.encode(rest);
  if (body === null) return [0, '', new Uint8Array(0)];
  const kind = mimeOf(said.startsWith(';') ? 'text/plain' + said : said);
  return [200, `content-type: ${kind ? kind.text : 'text/plain;charset=US-ASCII'}`, body];
}
// The kind of a file as it is told: `type/kind; name=value`.
function mimeOf(s) {
  const m = /^[\t\n\r ]*([\w!#$%&'*+.^`|~-]+\/[\w!#$%&'*+.^`|~-]+)[\t\n\r ]*(;.*)?$/s.exec(s ?? '');
  if (!m) return null;
  const with_ = new Map();
  for (const p of (m[2] ?? '').matchAll(/;[\t\n\r ]*([^;=]*)(?:=(?:"((?:[^"\\]|\\.)*)"?[^;]*|([^;]*)))?/gs)) { const k = p[1].toLowerCase(), v = p[2] !== undefined ? p[2].replace(/\\(.)/gs, '$1') : (p[3] ?? '').trimEnd(); if (/^[\w!#$%&'*+.^`|~-]+$/.test(k) && (v !== '' || p[2] !== undefined) && !/[^\t\x20-\x7e\x80-\xff]/.test(v) && !with_.has(k)) with_.set(k, v); }
  const kind = m[1].toLowerCase();
  return { kind, with_, text: kind + [...with_].map(([k, v]) => `;${k}=${/^[\w!#$%&'*+.^`|~-]+$/.test(v) ? v : `"${v.replace(/["\\]/g, '\\$&')}"`}`).join('') };
}
// The bytes of a body and the type that goes with them.
function bodyOf(b) {
  if (b === null || b === undefined) return [null, null];
  if (typeof b === 'string') return [n.encode(b), 'text/plain;charset=UTF-8'];
  if (b instanceof URLSearchParams) return [n.encode(b.toString()), 'application/x-www-form-urlencoded;charset=UTF-8'];
  if (b instanceof Blob) return [b[IN], b[OF].type || null];
  if (b instanceof FormData) {
    const edge = '----fleam' + crypto.randomUUID().replace(/-/g, ''), parts = [], quoted = s => s.replace(/\r\n?|\n/g, '%0D%0A').replace(/"/g, '%22');
    for (const [k, v] of b[OF]) { const name = quoted(k.replace(/\r\n?|\n/g, '\r\n')); if (typeof v === 'string') parts.push(`--${edge}\r\nContent-Disposition: form-data; name="${name}"\r\n\r\n${v.replace(/\r\n?|\n/g, '\r\n')}\r\n`); else parts.push(`--${edge}\r\nContent-Disposition: form-data; name="${name}"; filename="${quoted(v.name)}"\r\nContent-Type: ${v.type || 'application/octet-stream'}\r\n\r\n`, v, '\r\n'); }
    parts.push(`--${edge}--\r\n`);
    return [new Blob(parts)[IN], 'multipart/form-data; boundary=' + edge];
  }
  if (b instanceof ArrayBuffer || ArrayBuffer.isView(b)) return [bytesOf(b).slice(), null];
  return [n.encode(usv(b)), 'text/plain;charset=UTF-8'];
}
function fetch(from) { const w = callsOf(this); return w ? w.fetch(...arguments) : inFetch().get(...arguments); }
let fetches = null;
const inFetch = () => fetches ??= makeFetch();
lazily(inFetch, 'Headers Request Response');
// later: n ownTurn Blob isUnaltered G refuse listed tagged also define OF IN WAIT LISTS ask waiting atHand bodyOf mimeOf asLatin bytesOf usv plainAddress address document isStream inStreams streamOf blobOf utfOf later AbortSignal joinSignals onAbort drop FormData URLSearchParams File URL
function makeFetch() {
  const TOKEN = /^[\w!#$%&'*+.^`|~-]+$/;
  const narrow = (v, what) => { v = `${v}`; if (/[^\0-\xff]/.test(v)) refuse(`${what} has a letter that takes more than a byte`); return v; };
  // Headers a script may not set, as they belong to whoever sends them.
  const HELD = /^(accept-charset|accept-encoding|access-control-request-(headers|method|private-network)|connection|content-length|cookie2?|date|dnt|expect|host|keep-alive|origin|referer|set-cookie|te|trailer|transfer-encoding|upgrade|via|proxy-.*|sec-.*)$/;
  const isHeld = (k, v) => HELD.test(k) || (/^x-(http-method(-override)?|method-override)$/.test(k) && v.split(',').some(w => /^(connect|trace|track)$/i.test(w.trim())));
  const plainOnes = (k, v) => v.length <= 128 && (/^(accept|accept-language|content-language)$/.test(k) || (k === 'content-type' && /^(application\/x-www-form-urlencoded|multipart\/form-data|text\/plain)$/.test(mimeOf(v)?.kind ?? '')));
  // Whether it may be changed: `true` for yes, `false` for a change that goes by without a word.
  function may(h, k, v) {
    if (h.guard === 'fixed') refuse('these headers cannot be changed');
    if (h.guard === 'request' || h.guard === 'plain') return !isHeld(k, v) && (h.guard === 'request' || plainOnes(k, v));
    return h.guard !== 'response' || !/^set-cookie2?$/.test(k);
  }
  const nameOf = k => { k = narrow(k, 'the name of a header'); if (!TOKEN.test(k)) refuse(`\`${k}\` cannot be the name of a header`); return k.toLowerCase(); };
  const valueOf = v => { v = narrow(v, 'the value of a header').replace(/^[\t\n\r ]+|[\t\n\r ]+$/g, ''); if (/[\0\r\n]/.test(v)) refuse('this cannot be the value of a header'); return v; };
  const put = (h, k, v) => { const l = h.all.get(k); if (l) l.push(v); else h.all.set(k, [v]); h.list = null; };
  const inOrder = h => h.list ??= [...h.all].sort((a, b) => a[0] < b[0] ? -1 : 1).flatMap(([k, l]) => k === 'set-cookie' ? l.map(v => [k, v]) : [[k, l.join(', ')]]);
  const mine = (x, C) => { const h = x?.[OF]; if (!(x instanceof C) || !h) refuse('Illegal invocation'); return h; };
  function fill(x, from) {
    if (from === undefined) return;
    if ((typeof from !== 'object' && typeof from !== 'function') || from === null) refuse('headers are an object or a list');
    if (from instanceof Headers && from[Symbol.iterator] === Headers.prototype[Symbol.iterator]) { for (const [k, v] of inOrder(from[OF])) x.append(k, v); return; }
    const by = from[Symbol.iterator];
    if (by !== undefined && by !== null) { for (const p of [...from]) { if ((typeof p !== 'object' && typeof p !== 'function') || p === null) refuse('a name and a value were expected'); const two = [...p]; if (two.length !== 2) refuse('a name and a value were expected'); x.append(two[0], two[1]); } return; }
    const all = new Map(); for (const k of Reflect.ownKeys(from)) if (Object.getOwnPropertyDescriptor(from, k)?.enumerable) all.set(narrow(k, 'the name of a header'), narrow(from[k], 'the value of a header'));
    for (const [k, v] of all) x.append(k, v);
  }
  class Headers {
    constructor(from) { this[OF] = { all: new Map(), guard: '', list: null }; fill(this, from); }
    append(k, v) { const h = mine(this, Headers); if (arguments.length < 2) refuse('`append` takes a name and a value'); k = nameOf(k); v = valueOf(v); if (may(h, k, v)) put(h, k, v); }
    set(k, v) { const h = mine(this, Headers); if (arguments.length < 2) refuse('`set` takes a name and a value'); k = nameOf(k); v = valueOf(v); if (may(h, k, v)) { h.all.delete(k); put(h, k, v); } }
    get(k) { const h = mine(this, Headers); if (!arguments.length) refuse('`get` takes a name'); return h.all.get(nameOf(k))?.join(', ') ?? null; }
    has(k) { const h = mine(this, Headers); if (!arguments.length) refuse('`has` takes a name'); return h.all.has(nameOf(k)); }
    delete(k) { const h = mine(this, Headers); if (!arguments.length) refuse('`delete` takes a name'); k = nameOf(k); if (may(h, k, '')) { h.all.delete(k); h.list = null; } }
    getSetCookie() { return [...mine(this, Headers).all.get('set-cookie') ?? []]; }
    forEach(f, self) { if (typeof f !== 'function') refuse('`forEach` takes a function'); for (const [k, v] of this) f.call(self, v, k, this); }
    // Goes on where it was, also when something is added on the way.
    *entries() { const h = mine(this, Headers); for (let i = 0; i < inOrder(h).length; i++) yield [...inOrder(h)[i]]; }
    *keys() { for (const [k] of this.entries()) yield k; }
    *values() { for (const [, v] of this.entries()) yield v; }
  }
  tagged(listed(Headers)); define(Headers.prototype, Symbol.iterator, { value: Headers.prototype.entries, writable: true, configurable: true });
  const guarded = (guard, from) => { const x = new Headers(); x[OF].guard = guard; fill(x, from); return x; };
  const headed = h => inOrder(h[OF]).map(([k, v]) => `${k}: ${v}`).join('\r\n');
  // The headers that came. Cookies are not for scripts.
  function unheaded(s) { const x = new Headers(), h = x[OF]; for (const l of s.split(/\r?\n/)) { const k = l.indexOf(':'), name = l.slice(0, k).toLowerCase(); if (k > 0 && TOKEN.test(name) && !/^set-cookie2?$/.test(name)) put(h, name, l.slice(k + 1).trim()); } return x; }

  // ── bodies ──
  // What a request or an answer brings is in `[IN]`: nothing, or `{ bytes, stream, spent }`. The bytes are there unless a script gave a stream.
  const state = s => inStreams().state(s);
  const isUsed = b => !!b && (b.spent || (b.stream !== null && state(b.stream).disturbed)), isShut = b => !!b && (isUsed(b) || (b.stream !== null && !!state(b.stream).reader));
  function hold(b) {
    if (isStream(b)) { if (state(b).disturbed || state(b).reader) refuse('the stream was read already'); return [{ bytes: null, stream: b, spent: false }, null]; }
    const [bytes, type] = bodyOf(b);
    return [bytes === null ? null : { bytes, stream: null, spent: false, far: b instanceof Blob }, type];
  }
  async function take(x) {
    const b = x?.[IN];
    if (b === undefined) refuse('Illegal invocation');
    if (isShut(b)) refuse('the body was read already');
    if (b === null) return new Uint8Array(0);
    if (b.bytes !== null) { b.spent = true; if (b.stream) inStreams().spend(b.stream); if (b.far) await ownTurn(); return b.bytes; }
    const r = b.stream.getReader(), l = []; let size = 0;
    for (;;) { const { done, value } = await r.read(); if (done) break; if (!(value instanceof Uint8Array)) refuse('the stream of a body has to give bytes'); l.push(value); size += value.length; }
    const all = new Uint8Array(size); let at = 0; for (const p of l) { all.set(p, at); at += p.length; } return all;
  }
  // Another one with the same in it: both can be read.
  function split(x) {
    const b = x[IN]; if (isShut(b)) refuse('the body was read already');
    if (b === null || b.bytes !== null) return b && { bytes: b.bytes, stream: null, spent: false, far: b.far };
    const [one, two] = b.stream.tee(); b.stream = one; return { bytes: null, stream: two, spent: false };
  }
  const typeOf = x => mimeOf(x[OF].headers[OF].all.get('content-type')?.join(', '));
  // The parts of a form, each with its own headers.
  function parted(b, edge) {
    const s = asLatin(b), f = new FormData(), utf = t => utfOf(Uint8Array.from(t, c => c.charCodeAt(0))), wrong = () => refuse('the body is no form');
    let i = s.startsWith('--' + edge) ? 0 : s.indexOf('\r\n--' + edge) + 2; if (i === 1) wrong();
    for (;;) {
      i += edge.length + 2;
      if (s.startsWith('--', i)) return f;
      while (s[i] === ' ' || s[i] === '\t') i++;
      if (!s.startsWith('\r\n', i)) wrong();
      const head = s.indexOf('\r\n\r\n', i), end = s.indexOf('\r\n--' + edge, Math.max(head + 2, i)); if (head < 0 || end < 0) wrong();
      const heads = s.slice(i + 2, head), at = /(?:^|\r\n)content-disposition:[ \t]*form-data\b([^\r\n]*)/i.exec(heads)?.[1] ?? wrong(), said = k => { const m = new RegExp(`;[ \\t]*${k}="([^"]*)"`, 'i').exec(at) ?? new RegExp(`;[ \\t]*${k}=([^;\\s]*)`, 'i').exec(at); return m && utf(m[1].replace(/%0D%0A/gi, '\r\n').replace(/%22/g, '"')); };
      const name = said('name') ?? wrong(), file = said('filename'), from = head + 4;
      if (file === null) f.append(name, utfOf(b.subarray(from, Math.max(from, end)))); else f.append(name, new File([b.subarray(from, Math.max(from, end))], file, { type: /(?:^|\r\n)content-type:[ \t]*([^\r\n]*)/i.exec(heads)?.[1].trim() ?? 'text/plain' }));
      i = end + 2;
    }
  }
  const bodied = {
    async arrayBuffer() { return (await take(this)).slice().buffer; },
    async blob() { const b = await take(this); return blobOf(b.slice(), typeOf(this)?.text ?? ''); },
    async bytes() { return (await take(this)).slice(); },
    async formData() {
      const b = await take(this), type = typeOf(this);
      if (type?.kind === 'multipart/form-data' && type.with_.has('boundary')) return parted(b, type.with_.get('boundary'));
      if (type?.kind !== 'application/x-www-form-urlencoded') refuse('the body is no form');
      const f = new FormData(); for (const [k, v] of new URLSearchParams(n.decode(b, false))) f.append(k, v); return f;
    },
    async json() { return JSON.parse(utfOf(await take(this))); },
    async text() { return utfOf(await take(this)); },
    get body() { const b = this[IN]; if (b === undefined) refuse('Illegal invocation'); if (b === null) return null; if (!b.stream) { b.stream = streamOf(b.bytes); if (b.spent) inStreams().spend(b.stream); } return b.stream; },
    get bodyUsed() { if (this[IN] === undefined) refuse('Illegal invocation'); return isUsed(this[IN]); },
  };

  // ── requests ──
  const WORDS = { referrerPolicy: ['', 'no-referrer', 'no-referrer-when-downgrade', 'same-origin', 'origin', 'strict-origin', 'origin-when-cross-origin', 'strict-origin-when-cross-origin', 'unsafe-url'], mode: ['cors', 'no-cors', 'same-origin', 'navigate'], credentials: ['same-origin', 'include', 'omit'], cache: ['default', 'no-store', 'reload', 'no-cache', 'force-cache', 'only-if-cached'], redirect: ['follow', 'error', 'manual'], priority: ['auto', 'high', 'low'], duplex: ['half'] };
  class Request {
    constructor(from, o) {
      if (!arguments.length) refuse('a request needs an address');
      if (o !== undefined && o !== null && typeof o !== 'object' && typeof o !== 'function') refuse('what goes with a request is an object');
      o ??= {};
      const old = from instanceof Request ? from : null, was = old?.[OF];
      const url = old ? was.url : plainAddress(usv(from)) ?? refuse(`\`${from}\` is not an address`);
      if (!old && /^\w+:\/\/[^/?#]*@/.test(url)) refuse('an address with a name and password in it cannot be asked for');
      if (o.window !== undefined && o.window !== null) refuse('`window` can only be null');
      const q = { url, method: 'GET', headers: null, destination: '', referrer: was?.referrer ?? 'about:client', isHistoryNavigation: false, isReloadNavigation: false, from: was ? was.from : [] };
      for (const k of Object.keys(WORDS)) { let v = o[k]; if (v !== undefined) { v = `${v}`; if (!WORDS[k].includes(v)) refuse(`\`${v}\` is no value of \`${k}\``); } q[k] = v ?? was?.[k] ?? WORDS[k][0]; }
      if (o.mode !== undefined && q.mode === 'navigate') refuse('a script cannot ask for `navigate`');
      if (q.cache === 'only-if-cached' && q.mode !== 'same-origin') refuse('`only-if-cached` is for `same-origin` only');
      if (o.referrer !== undefined) { const r = `${o.referrer}`; if (r === '') q.referrer = ''; else { const at = address(r) ?? refuse(`\`${r}\` is not an address`); q.referrer = at === 'about:client' || new URL(at).origin !== n.origin() ? 'about:client' : at; } }
      q.integrity = o.integrity !== undefined ? `${o.integrity}` : was?.integrity ?? ''; q.keepalive = o.keepalive !== undefined ? !!o.keepalive : was?.keepalive ?? false;
      if (o.method !== undefined) { const m = `${o.method}`; if (!TOKEN.test(m) || /^(connect|trace|track)$/i.test(m)) refuse(`\`${m}\` cannot be asked with`); q.method = /^(delete|get|head|options|post|put)$/i.test(m) ? m.toUpperCase() : m; } else if (was) q.method = was.method;
      const signal = o.signal;
      if (signal !== undefined) { if (signal !== null && !(signal instanceof AbortSignal)) refuse('`signal` is a signal'); q.from = signal ? [signal] : []; }
      if (q.mode === 'no-cors' && !/^(GET|HEAD|POST)$/.test(q.method)) refuse(`\`no-cors\` does not go with \`${q.method}\``);
      this[OF] = q; this[IN] = null;
      q.headers = guarded(q.mode === 'no-cors' ? 'plain' : 'request', o.headers !== undefined ? o.headers : was?.headers);
      const given = o.body !== undefined && o.body !== null;
      if ((given || (old && old[IN])) && (q.method === 'GET' || q.method === 'HEAD')) refuse(`a request with \`${q.method}\` has no body`);
      if (given) {
        const [b, type] = hold(o.body);
        if (b.bytes === null) { if (o.duplex === undefined) refuse('a stream as a body needs `duplex: "half"`'); if (q.keepalive) refuse('`keepalive` does not go with a stream'); }
        this[IN] = b; if (type && !q.headers.has('content-type')) q.headers.append('content-type', type);
      } else if (old && old[IN]) { if (isShut(old[IN])) refuse('the body was read already'); const b = old[IN]; this[IN] = { bytes: b.bytes, stream: b.bytes === null ? b.stream.pipeThrough(new (inStreams().TransformStream)()) : null, spent: false }; b.spent = true; if (b.stream && b.bytes !== null) inStreams().spend(b.stream); }
    }
    get signal() { const q = mine(this, Request); return q.signal ??= joinSignals(q.from, new AbortSignal(WAIT)); }
    clone() { mine(this, Request); const two = split(this), r = Object.create(Request.prototype), q = this[OF]; r[OF] = { ...q, headers: guarded(q.headers[OF].guard, q.headers), from: [this.signal], signal: undefined }; r[IN] = two; return r; }
  }
  n.slots(Request.prototype, 'method url headers destination referrer referrerPolicy mode credentials cache redirect integrity keepalive isReloadNavigation isHistoryNavigation duplex');
  // ── answers ──
  const EMPTY = [101, 204, 205, 304];
  // One that did not come from a script.
  function made(b, o) { const r = Object.create(Response.prototype); r[OF] = { type: 'basic', url: '', status: 200, statusText: '', redirected: false, ...o, headers: o.headers ?? new Headers() }; r[OF].headers[OF].guard = 'fixed'; r[IN] = b === null ? null : { bytes: b, stream: null, spent: false }; return r; }
  class Response {
    constructor(b = null, o = {}) {
      o ??= {}; if (typeof o !== 'object' && typeof o !== 'function') refuse('what goes with an answer is an object');
      const status = o.status === undefined ? 200 : o.status & 65535, text = o.statusText === undefined ? '' : narrow(o.statusText, '`statusText`');
      if (status < 200 || status > 599) throw new RangeError(`${status} is no status`);
      if (/[^\t\x20-\x7e\x80-\xff]/.test(text)) refuse('this cannot be a `statusText`');
      this[OF] = { type: 'default', url: '', status, statusText: text, redirected: false, headers: guarded('response', o.headers) };
      const [x, type] = hold(b); this[IN] = x;
      if (x && EMPTY.includes(status)) refuse(`an answer with ${status} has no body`);
      if (type && !this[OF].headers.has('content-type')) this[OF].headers.append('content-type', type);
    }
    get ok() { const { status } = mine(this, Response); return status >= 200 && status < 300; }
    clone() { mine(this, Response); const two = split(this), r = Object.create(Response.prototype), q = this[OF]; r[OF] = { ...q, headers: guarded('', q.headers) }; r[OF].headers[OF].guard = q.headers[OF].guard; r[IN] = two; return r; }
    static json(v, o) { const s = JSON.stringify(v); if (s === undefined) refuse('this cannot be written as JSON'); const h = new Headers(o?.headers); if (!h.has('content-type')) h.set('content-type', 'application/json'); return new Response(s, { status: o?.status, statusText: o?.statusText, headers: h }); }
    static error() { return made(null, { type: 'error', status: 0 }); }
    static redirect(to, status = 302) { const url = plainAddress(usv(to)) ?? refuse(`\`${to}\` is not an address`); if (![301, 302, 303, 307, 308].includes(+status)) throw new RangeError(`${status} is no status that leads on`); const r = new Response(null, { headers: { location: url } }); r[OF].status = +status; r[OF].headers[OF].guard = 'fixed'; return r; }
  }
  n.slots(Response.prototype, 'type url redirected status statusText headers');
  also([Request, Response], bodied);
  for (const C of [Request, Response]) tagged(listed(C));

  function get(from, o) {
    return new Promise((ok, no) => {
      const r = new Request(from, o), q = r[OF], url = q.url, stops = q.from, over = stops.find(s => s.aborted);
      if (over) { no(over.reason); return; }
      if (q.mode === 'same-origin' && !/^(data|blob):/.test(url) && new URL(url).origin !== n.origin()) refuse(`\`${url}\` is of another site`);
      let id = 0, ended = false;
      // Pages show or compare the words of Chromium, so which file it was is told apart from them.
      const fail = () => { n.say('error', `\`${url}\` could not be fetched`); no(new TypeError('Failed to fetch')); };
      const stop = () => { if (ended) return; ended = true; if (waiting.delete(id)) n.unask(id); no(stops.find(s => s.aborted).reason); };
      for (const s of stops) onAbort(s, stop);
      const done = (status, headers, body, at, words) => {
        if (ended) return;
        ended = true; for (const s of stops) drop(s[OF].then, stop);
        if (status === 0) return fail();
        // A host that did not follow hands back the answer that leads on.
        const moved = !!at && at !== url.split('#')[0] && at !== url, leads = moved || [301, 302, 303, 307, 308].includes(status);
        if (leads && q.redirect === 'error') return fail();
        if (leads && q.redirect === 'manual') return ok(made(null, { type: 'opaqueredirect', status: 0, url }));
        // Nothing of another site may be read with `no-cors`. An answer without a single header is one the host has emptied for that.
        if (q.mode === 'no-cors' && !/^(data|blob):/.test(url) && (headers === '' || new URL(at || url).origin !== n.origin())) return q.integrity ? fail() : ok(made(null, { type: 'opaque', status: 0 }));
        if (q.integrity && !isUnaltered(q.integrity, body ?? '')) return fail();
        ok(made(EMPTY.includes(status) || q.method === 'HEAD' ? null : body, { status, statusText: words ?? '', headers: unheaded(headers), url: (at || url).split('#')[0], redirected: moved }));
      };
      const go = body => { if (ended) return; const near = atHand(url); if (near) { if (url.startsWith('blob:') && q.method !== 'GET') near[0] = 0; done(...near, undefined, near[0] === 200 ? 'OK' : ''); } else id = ask('fetch', url, q.method, headed(q.headers), body, done, undefined, { mode: q.mode, redirect: q.redirect, referrer: q.referrer === 'about:client' ? undefined : q.referrer, policy: q.referrerPolicy || undefined, credentials: q.credentials === 'same-origin' ? undefined : q.credentials }); };
      const b = r[IN];
      // A stream is read to its end first, as the host takes a body in one piece.
      if (b === null || b.bytes !== null) go(b && b.bytes); else take(r).then(go, e => { if (!ended) { ended = true; no(e); } });
    });
  }
  return { Headers, Request, Response, get, made, headed, unheaded, nameOf, valueOf, isHeld, TOKEN };
}
