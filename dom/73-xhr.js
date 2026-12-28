// ── XMLHttpRequest ──

let xhrs = null;
const inXhr = () => xhrs ??= makeXhr();
lazily(inXhr, 'XMLHttpRequestEventTarget XMLHttpRequestUpload XMLHttpRequest');
// later: unasked n G refuse bad listed tagged handlers steady make OF IN WAIT ask waiting HEARS atHand atOnce bodyOf mimeOf usv plainAddress address inFetch blobOf fire kinds later hired EventTarget Document DOMParser XMLSerializer DOMException TextDecoder setTimeout clearTimeout
function makeXhr() {
  const { headed, unheaded, isHeld, TOKEN } = inFetch();
  class XMLHttpRequestEventTarget extends EventTarget { constructor(key) { if (key !== WAIT) refuse('Illegal constructor'); super(); } }
  handlers(XMLHttpRequestEventTarget.prototype, 'loadstart progress abort error load timeout loadend');
  class XMLHttpRequestUpload extends XMLHttpRequestEventTarget { constructor(key) { super(key); } }
  const tell = (x, type, size = 0, total = size) => fire(x, type, { lengthComputable: total > 0, loaded: size, total }, kinds.ProgressEvent);
  // What it knows is in `[OF]`, of which `q` is the request at work: when that is another one or none, the old one has nothing more to say.
  const step = (x, k) => { x[OF].readyState = k; fire(x, 'readystatechange'); };
  const own = x => { const s = x?.[OF]; if (!s || !(x instanceof XMLHttpRequest)) refuse('Illegal invocation'); return s; };
  const empty = s => { s.status = 0; s.statusText = ''; s.responseURL = ''; s.headers = null; s.got = null; s.text = null; s.made = undefined; };
  const sends = s => s.q !== null && s.q.sent;
  // Those that are on their way, for `window.stop()`. Scripts hear of it in their own time.
  const running = new Set();
  function stopSent() { for (const x of running) { const s = x[OF], q = s.q; later(() => { if (s.q === q) fail(x, 'abort'); }); } }
  function quit(s) { const q = s.q; if (!q) return; running.delete(q.of); if (waiting.delete(q.id)) n.unask(q.id); clearTimeout(q.timer); s.q = null; }
  // It came to nothing: by a mistake, by the clock or because it was called off.
  function fail(x, type) {
    const s = x[OF], up = s.q.hears && !s.q.up; quit(s); empty(s);
    s.readyState = 4; const turn = s.turn; fire(x, 'readystatechange'); if (s.turn !== turn) return;
    if (up) { tell(s.upload, type); tell(s.upload, 'loadend'); }
    // All of them come, also when one that heard of it has opened the next.
    tell(x, type); tell(x, 'loadend');
  }
  function arm(x) { const s = x[OF], q = s.q; if (!sends(s)) return; clearTimeout(q.timer); if (s.timeout > 0) q.timer = setTimeout(() => { if (s.q === q) fail(x, 'timeout'); }, Math.max(0, q.at + s.timeout - n.clock())); }
  const type = s => mimeOf(s.over ?? s.headers?.get('content-type')) ?? { kind: 'text/xml', with_: new Map(), text: 'text/xml', none: true };
  function read(s) {
    if (s.text !== null) return s.text;
    let set = type(s).with_.get('charset'); if (set === undefined && s.responseType === '' && /[/+]xml$/.test(type(s).kind)) set = /^\s*<\?xml[^>]*\sencoding=["']([\w.:-]+)["']/.exec(n.decode(s.got.subarray(0, 200), false))?.[1].replace(/^utf-16(le|be)?$/i, 'utf-8'); // Whoever can read that line does not have two bytes per letter.
    let d; try { d = new TextDecoder(set ?? 'utf-8'); } catch (_) { d = new TextDecoder(); }
    const text = d.decode(s.got); if (s.readyState === 4) s.text = text; return text;
  }
  function paper(s) {
    if (s.made !== undefined) return s.made;
    const kind = type(s).kind; let d = null;
    if (kind === 'text/html') { if (s.responseType === 'document') { let text, set; if (type(s).with_.has('charset')) text = read(s); else [text, set] = n.frameText(s.got, '', false); d = new DOMParser().parseFromString(text, 'text/html'); if (set && !/^windows-1252$/.test(set)) (d[IN] ??= {}).charset = set; } }
    else if (/^(text|application)\/xml$|\+xml$/.test(kind) && s.got.length) { d = unasked(() => new DOMParser().parseFromString(read(s), kind === 'application/xhtml+xml' || kind === 'image/svg+xml' ? kind : 'application/xml')); if (d.getElementsByTagName('parsererror').length) d = null; }
    return s.made = d;
  }
  const waits = 'an `XMLHttpRequest` that is waited for';
  class XMLHttpRequest extends XMLHttpRequestEventTarget {
    constructor() { super(WAIT); this[OF] = { readyState: 0, status: 0, statusText: '', responseURL: '', responseType: '', timeout: 0, withCredentials: false, upload: new XMLHttpRequestUpload(WAIT), q: null, turn: 0, headers: null, got: null, text: null, made: undefined, over: null }; }
    open(method, url, now = true, user = null, word = null) {
      const s = own(this); if (arguments.length < 2) refuse('`open` takes a method and an address');
      method = `${method}`; if (!TOKEN.test(method)) bad(`\`${method}\` cannot be asked with`, 'SyntaxError'); if (/^(connect|trace|track)$/i.test(method)) bad(`\`${method}\` cannot be asked with`, 'SecurityError');
      if (/^(delete|get|head|options|post|put)$/i.test(method)) method = method.toUpperCase();
      const to = plainAddress(usv(url)) ?? bad(`\`${url}\` is not an address`, 'SyntaxError');
      now = arguments.length < 3 || !!now;
      if (user !== null && user !== undefined && `${user}` !== '' || word !== null && word !== undefined && `${word}` !== '') n.missing('a name and a password in `open` of an `XMLHttpRequest`');
      if (!now && !hired && (s.timeout || s.responseType)) bad(`${waits} takes no \`timeout\` and no \`responseType\``, 'InvalidAccessError');
      quit(s); empty(s); s.turn++;
      s.q = { now: !now && hired !== null, waits: !now && !hired, method, url: to, headers: new (inFetch().Headers)(), id: 0, sent: false, body: null, up: false, at: 0, timer: 0 };
      if (s.readyState !== 1) step(this, 1);
    }
    setRequestHeader(k, v) {
      const s = own(this); if (arguments.length < 2) refuse('`setRequestHeader` takes a name and a value'); if (s.readyState !== 1 || !s.q || s.q.sent) bad('it is not open', 'InvalidStateError');
      k = `${k}`; v = `${v}`; if (/[^\0-\xff]/.test(k + v)) refuse('a header has a letter that takes more than a byte'); v = v.replace(/^[\t\n\r ]+|[\t\n\r ]+$/g, ''); if (!TOKEN.test(k)) bad(`\`${k}\` cannot be the name of a header`, 'SyntaxError'); if (/[^\x01-\x09\x0b\x0c\x0e-\xff]/.test(v)) bad('this cannot be the value of a header', 'SyntaxError');
      if (!isHeld(k.toLowerCase(), v)) s.q.headers.append(k, v);
    }
    overrideMimeType(v) { const s = own(this); if (!arguments.length) refuse('`overrideMimeType` takes a type'); if (s.readyState > 2) bad('the answer is there already', 'InvalidStateError'); s.over = mimeOf(`${v}`)?.text ?? 'application/octet-stream'; }
    send(b) {
      const s = own(this), q = s.q; if (s.readyState !== 1 || !q || q.sent) bad('it is not open', 'InvalidStateError');
      if (q.method !== 'GET' && q.method !== 'HEAD' && b !== null && b !== undefined) {
        let kind; if (!hired && b instanceof Document) { kind = `${b.contentType === 'text/html' ? 'text/html' : 'application/xml'};charset=UTF-8`; b = new XMLSerializer().serializeToString(b); }
        const said = q.headers.get('content-type'), text = typeof b === 'string', [body, usual] = bodyOf(b); q.body = body;
        if (said === null) { if (kind ?? usual) q.headers.set('content-type', kind ?? usual); }
        else if (text) { const m = mimeOf(said); if (m?.with_.has('charset') && m.with_.get('charset').toLowerCase() !== 'utf-8') { m.with_.set('charset', 'UTF-8'); q.headers.set('content-type', m.kind + [...m.with_].map(([k, v]) => `;${k}=${v}`).join('')); } }
      }
      q.sent = true; q.at = n.clock();
      // What goes up is told only to those who listened when it set off.
      q.hears = q.body !== null && Object.values(s.upload[HEARS] ?? {}).some(l => l.length > 0);
      const done = (status, headers, data, at, words) => {
        if (s.q !== q) return;
        if (status === 0) return q.now ? undefined : fail(this, 'error');
        const on = () => s.q === q;
        if (q.hears) { q.up = true; const k = q.body.length; for (const w of ['progress', 'load', 'loadend']) if (!q.now) tell(s.upload, w, k); if (!on()) return; }
        s.status = status; s.statusText = words ?? ''; s.responseURL = (at || q.url).split('#')[0]; s.headers = unheaded(headers); s.got = q.method === 'HEAD' ? new Uint8Array(0) : data;
        // How long the server said it is, which need not be how much came of it.
        const total = Number(s.headers.get('content-length') ?? 0) || 0;
        if (q.now) { s.q = null; step(this, 4); tell(this, 'load', data.length, total); tell(this, 'loadend', data.length, total); return; }
        step(this, 2); if (!on()) return;
        if (s.got.length) { step(this, 3); if (!on()) return; } tell(this, 'progress', data.length, total); if (!on()) return;
        clearTimeout(q.timer); running.delete(q.of); s.q = null; const turn = s.turn;
        step(this, 4); if (s.turn !== turn) return; tell(this, 'load', data.length, total); if (s.turn === turn) tell(this, 'loadend', data.length, total);
      };
      const near = atHand(q.url);
      if (near && q.url.startsWith('blob:') && q.method !== 'GET') near[0] = 0;
      let had = null;
      if (q.waits) {
        if (near) q.now = true;
        else {
          had = n.heldAnswer(q.method, q.url, headed(q.headers), q.body);
          if (had) q.now = true; else if (had === null) n.missing(`${waits}: it goes on without waiting`); else { s.q = null; empty(s); s.readyState = 4; return; }
        }
      }
      if (q.now) { const x = had ? { status: had[0], headers: had[1], body: had[2], url: had[3], words: had[4] } : near ? { status: near[0], headers: near[1], body: near[2], url: q.url, words: near[0] === 200 ? 'OK' : '' } : atOnce(q.url, q.method, headed(q.headers), q.body); if (!x || x.status === 0) { s.q = null; empty(s); s.readyState = 4; bad(`\`${q.url}\` did not come`, 'NetworkError'); } done(x.status, x.headers, x.body, x.url, x.words); return; }
      q.of = this; running.add(this);
      tell(this, 'loadstart'); if (s.q === q && q.hears) tell(s.upload, 'loadstart', 0, q.body.length);
      if (s.q !== q) return;
      if (near) { q.id = -1; later(() => done(...near, undefined, near[0] === 200 ? 'OK' : '')); } else q.id = ask('fetch', q.url, q.method, headed(q.headers), q.body, done, 'xmlhttprequest', s.withCredentials ? { credentials: 'include' } : undefined);
      arm(this);
    }
    abort() { const s = own(this); if (sends(s)) fail(this, 'abort'); if (s.readyState === 4) { empty(s); s.readyState = 0; } }
    getResponseHeader(k) { const s = own(this); if (!arguments.length) refuse('`getResponseHeader` takes a name'); return TOKEN.test(`${k}`) ? s.headers?.get(k) ?? null : null; }
    getAllResponseHeaders() { const s = own(this); return s.headers ? [...s.headers].map(([k, v]) => `${k}: ${v}\r\n`).join('') : ''; }
    get timeout() { return own(this).timeout; } set timeout(v) { const s = own(this); if (s.q?.waits) bad(`${waits} takes no \`timeout\``, 'InvalidAccessError'); s.timeout = v >>> 0; arm(this); }
    get withCredentials() { return own(this).withCredentials; } set withCredentials(v) { const s = own(this); if (s.readyState > 1 || sends(s)) bad('it was sent already', 'InvalidStateError'); s.withCredentials = !!v; }
    get responseType() { return own(this).responseType; }
    set responseType(v) { const s = own(this); v = `${v}`; if (!['', 'arraybuffer', 'blob', 'document', 'json', 'text'].includes(v) || (v === 'document' && hired)) return; if (s.readyState > 2) bad('the answer is there already', 'InvalidStateError'); s.responseType = v; }
    get responseText() { const s = own(this); if (s.responseType !== '' && s.responseType !== 'text') bad('the answer is not a text', 'InvalidStateError'); return s.got && s.readyState > 2 ? read(s) : ''; }
    get responseXML() { const s = own(this); if (s.responseType !== '' && s.responseType !== 'document') bad('the answer is no document', 'InvalidStateError'); return s.got && s.readyState === 4 && !hired ? paper(s) : null; }
    get response() {
      const s = own(this), t = s.responseType;
      if (t === '' || t === 'text') return s.got && s.readyState > 2 ? read(s) : '';
      if (!s.got || s.readyState !== 4) return null; if (t === 'document') return paper(s);
      if (s.made === undefined) { if (t === 'arraybuffer') s.made = s.got.slice().buffer; else if (t === 'blob') s.made = blobOf(s.got, type(s).none ? s.over ?? 'text/xml' : type(s).text); else { const x = n.decode(s.got, false); try { s.made = JSON.parse(x.charCodeAt(0) === 0xfeff ? x.slice(1) : x); } catch (_) { s.made = null; } } }
      return s.made;
    }
  }
  n.slots(XMLHttpRequest.prototype, 'readyState status statusText responseURL upload');
  handlers(XMLHttpRequest.prototype, 'readystatechange');
  for (const C of [XMLHttpRequestEventTarget, XMLHttpRequestUpload, XMLHttpRequest]) tagged(listed(C));
  steady(XMLHttpRequest, 'UNSENT OPENED HEADERS_RECEIVED LOADING DONE');
  return { XMLHttpRequestEventTarget, XMLHttpRequestUpload, XMLHttpRequest, stopSent };
}
