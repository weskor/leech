// ── lines that stay open, and files read bit by bit ──

let lined = null;
const inLines = () => lined ??= makeLines();
lazily(inLines, 'FileReader WebSocket EventSource');
// What the host says of a line, by the number it was asked for with: `open`, `text`, `bytes` or `close`.
function feed(id, what, data) { const f = openLines.get(id); if (!f) return; if (what === 'close') openLines.delete(id); f(what, data); }
// later: opts n G refuse bad listed tagged handlers steady OF IN ask waiting openLines mimeOf bytesOf usv document asLatin blobOf fire deliver later copied headerIn kinds EventTarget Blob TextDecoder URL setTimeout clearTimeout
function makeLines() {
  // A mark at the start says what a text is in, whatever was asked for.
  const markedAs = x => x[0] === 0xfe && x[1] === 0xff ? 'utf-16be' : x[0] === 0xff && x[1] === 0xfe ? 'utf-16le' : x[0] === 0xef && x[1] === 0xbb && x[2] === 0xbf ? 'utf-8' : '';
  class FileReader extends EventTarget {
    constructor() { super(); this[OF] = { readyState: 0, result: null, error: null, turn: 0 }; }
    readAsArrayBuffer(b) { read(this, b, x => x.slice().buffer); }
    readAsBinaryString(b) { read(this, b, asLatin); }
    readAsText(b, set) { read(this, b, x => { const mark = markedAs(x); if (mark) return new TextDecoder(mark).decode(x); for (const k of [set, mimeOf(b.type)?.with_.get('charset')]) if (k !== undefined) try { return new TextDecoder(k).decode(x); } catch (_) {} return new TextDecoder().decode(x); }); }
    readAsDataURL(b) { read(this, b, x => `data:${b.type || 'application/octet-stream'};base64,${n.toBase64(x)}`); }
    abort() { const s = this[OF]; if (s.readyState !== 1) { s.result = null; return; } s.readyState = 2; s.result = null; const turn = ++s.turn; tell(this, 'abort', 0); if (s.turn === turn) tell(this, 'loadend', 0); }
  }
  const tell = (x, type, size) => fire(x, type, { lengthComputable: size > 0, loaded: size, total: size }, kinds.ProgressEvent);
  function read(x, b, f) {
    if (!(b instanceof Blob)) refuse('a `FileReader` reads a `Blob`');
    const s = x[OF]; if (s.readyState === 1) bad('it is reading already', 'InvalidStateError');
    s.readyState = 1; s.result = s.error = null; const turn = ++s.turn, on = () => s.turn === turn, bytes = b[IN];
    later(() => { if (!on()) return; tell(x, 'loadstart', 0); later(() => {
      if (!on()) return; if (bytes.length) tell(x, 'progress', bytes.length); if (!on()) return;
      s.result = f(bytes); s.readyState = 2; tell(x, 'load', bytes.length); if (on()) tell(x, 'loadend', bytes.length);
    }); });
  }
  // For workers, which may wait.
  class FileReaderSync { readAsArrayBuffer(b) { return at(b).slice().buffer; } readAsBinaryString(b) { return asLatin(at(b)); } readAsText(b, set) { const x = at(b); return new TextDecoder(markedAs(x) || (set ?? mimeOf(b.type)?.with_.get('charset'))).decode(x); } readAsDataURL(b) { return `data:${b.type || 'application/octet-stream'};base64,${n.toBase64(at(b))}`; } }
  const at = b => b instanceof Blob ? b[IN] : refuse('a `FileReaderSync` reads a `Blob`');
  n.slots(FileReader.prototype, 'readyState result error'); steady(FileReader, 'EMPTY LOADING DONE'); handlers(FileReader.prototype, 'loadstart progress load abort error loadend');

  // ── sockets ──
  const TOKEN = /^[\w!#$%&'*+.^`|~-]+$/;
  const refused = new Map();
  class WebSocket extends EventTarget {
    constructor(to, names = []) {
      if (!arguments.length) refuse('a `WebSocket` needs an address');
      super();
      const url = URL.parse(usv(to), document.baseURI) ?? bad(`\`${to}\` is not an address`, 'SyntaxError');
      if (url.protocol === 'http:') url.protocol = 'ws:'; else if (url.protocol === 'https:') url.protocol = 'wss:';
      if (!/^wss?:$/.test(url.protocol)) bad(`\`${to}\` is no address for a \`WebSocket\``, 'SyntaxError'); if (url.hash || url.href.endsWith('#')) bad('the address of a `WebSocket` has no `#`', 'SyntaxError');
      names = typeof names === 'object' && names !== null && Symbol.iterator in names ? Array.from(names, String) : [String(names)];
      if (names.some((k, i) => !TOKEN.test(k) || names.findIndex(w => w.toLowerCase() === k.toLowerCase()) !== i)) bad('these are no names of protocols, or one is there twice', 'SyntaxError');
      const s = this[OF] = { url: url.href, readyState: 0, bufferedAmount: 0, extensions: '', protocol: '', binaryType: 'blob', id: 0 };
      s.id = ask('socket', s.url, 'GET', names.length ? `sec-websocket-protocol: ${names.join(', ')}` : '', null, () => { openLines.delete(s.id); n.missing('`WebSocket`, as the host opened no line,');
        // Who tries again and again hears ever later that it failed, up to 5 s, as in Chromium: a page that starts anew at every `close` would go round for ever.
        const times = refused.get(url.host) ?? 0; refused.set(url.host, times + 1); setTimeout(() => over(1006, ''), times ? Math.min(5000, 50 * 2 ** (times - 1)) : 0); });
      const over = (code, reason) => { if (s.readyState === 3) return; s.readyState = 3; if (code === 1006) fire(this, 'error'); fire(this, 'close', { code, reason, wasClean: code !== 1006 }, kinds.CloseEvent); }, origin = url.origin;
      openLines.set(s.id, (what, b) => {
        if (what === 'open') { waiting.delete(s.id); if (s.readyState !== 0) return; s.readyState = 1; refused.delete(url.host); s.protocol = n.decode(b, false); fire(this, 'open'); }
        else if (what === 'close') { waiting.delete(s.id); const m = /^(\d+) ?(.*)$/s.exec(n.decode(b, false)); over(m ? +m[1] : 1006, m ? m[2] : ''); }
        else if (s.readyState === 1) deliver(this, what === 'text' ? n.decode(b, false) : s.binaryType === 'blob' ? blobOf(b, '') : b.slice().buffer, { origin });
      });
    }
    get binaryType() { return this[OF].binaryType; } set binaryType(v) { v = String(v); if (v === 'blob' || v === 'arraybuffer') this[OF].binaryType = v; }
    send(v) {
      const s = this[OF]; if (!arguments.length) refuse('`send` takes something to send'); if (s.readyState === 0) bad('it is not open yet', 'InvalidStateError');
      const plain = !(v instanceof Blob || v instanceof ArrayBuffer || ArrayBuffer.isView(v)), b = plain ? n.encode(usv(v)) : v instanceof Blob ? v[IN] : bytesOf(v);
      if (s.readyState === 1) n.tell(s.id, 'send', plain ? 'text' : 'bytes', s.url, b); else s.bufferedAmount += b.length;
    }
    close(code, reason = '') {
      const s = this[OF]; if (code !== undefined) { code = Math.min(65535, Math.max(0, Math.round(+code) || 0)); if (code !== 1000 && (code < 3000 || code > 4999)) bad('the code is 1000, or from 3000 to 4999', 'InvalidAccessError'); }
      const b = n.encode(usv(reason)); if (b.length > 123) bad('the reason takes more than 123 bytes', 'SyntaxError');
      if (s.readyState > 1) return; const early = s.readyState === 0; s.readyState = 2;
      n.tell(s.id, 'shut', code === undefined ? '' : String(code), s.url, b);
      if (early) { openLines.delete(s.id); waiting.delete(s.id); later(() => { s.readyState = 3; fire(this, 'error'); fire(this, 'close', { code: 1006, reason: '', wasClean: false }, kinds.CloseEvent); }); }
    }
  }
  n.slots(WebSocket.prototype, 'url readyState bufferedAmount extensions protocol'); steady(WebSocket, 'CONNECTING OPEN CLOSING CLOSED'); handlers(WebSocket.prototype, 'open error close message');

  // ── a file that goes on and on ──
  class EventSource extends EventTarget {
    constructor(to, o) { if (!arguments.length) refuse('an `EventSource` needs an address'); opts(o); super(); const url = URL.parse(usv(to), document.baseURI) ?? bad(`\`${to}\` is not an address`, 'SyntaxError'); this[OF] = { url: url.href, readyState: 0, withCredentials: !!o?.withCredentials, id: 0, last: '', wait: 3000, timer: 0 }; dial(this, url.origin); }
    close() { const s = this[OF]; if (s.readyState === 2) return; s.readyState = 2; clearTimeout(s.timer); if (openLines.delete(s.id)) { waiting.delete(s.id); n.tell(s.id, 'shut', '', s.url, null); } }
  }
  function dial(x, origin) {
    const s = x[OF], d = new TextDecoder(); let rest = '', text = '', type = '', last = s.last, cr = false;
    const line = l => {
      if (l === '') { s.last = last; if (text !== '') { const o = { data: text.slice(0, -1), origin, lastEventId: last }; fire(x, type || 'message', o, kinds.MessageEvent); } text = type = ''; return; }
      const k = l.indexOf(':'); if (k === 0) return; const name = k < 0 ? l : l.slice(0, k), v = k < 0 ? '' : l.slice(l[k + 1] === ' ' ? k + 2 : k + 1);
      if (name === 'event') type = v; else if (name === 'data') text += v + '\n'; else if (name === 'id') { if (!v.includes('\0')) last = v; } else if (name === 'retry' && /^\d+$/.test(v)) s.wait = +v;
    };
    const eat = b => { let t = d.decode(b, { stream: true }); if (t === '') return; if (cr && t[0] === '\n') t = t.slice(1); cr = t.endsWith('\r'); const l = (rest + t).split(/\r\n|\r|\n/); rest = l.pop(); for (const w of l) { if (s.readyState === 2) return; line(w); } };
    const fail = () => { if (s.readyState === 2) return; s.readyState = 2; if (openLines.delete(s.id)) n.tell(s.id, 'shut', '', s.url, null); fire(x, 'error'); };
    const again = () => { if (s.readyState === 2) return; s.readyState = 0; s.timer = setTimeout(() => dial(x, origin), s.wait); fire(x, 'error'); };
    const open = (status, headers) => { if (status !== 200 || mimeOf(headerIn(headers, 'content-type'))?.kind !== 'text/event-stream') { fail(); return false; } s.readyState = 1; fire(x, 'open'); return s.readyState === 1; };
    // An answer in one piece is one that ended, and is asked for again.
    s.id = ask('stream', s.url, 'GET', `accept: text/event-stream\r\ncache-control: no-store${s.last ? `\r\nlast-event-id: ${s.last}` : ''}`, null, (status, headers, body) => { openLines.delete(s.id); if (status === 0) { n.missing('`EventSource`, as the host opened no line,'); fail(); } else if (open(status, headers)) { eat(body); again(); } });
    openLines.set(s.id, (what, b) => {
      if (s.readyState === 2) return;
      if (what === 'open') { waiting.delete(s.id); const t = n.decode(b, false), k = t.indexOf('\n'); open(parseInt(t) || 0, k < 0 ? '' : t.slice(k + 1)); }
      else if (what === 'close') { waiting.delete(s.id); again(); } else eat(b);
    });
  }
  n.slots(EventSource.prototype, 'url withCredentials readyState'); steady(EventSource, 'CONNECTING OPEN CLOSED'); handlers(EventSource.prototype, 'open message error');
  for (const C of [FileReader, FileReaderSync, WebSocket, EventSource]) tagged(listed(C));
  return { FileReader, FileReaderSync, WebSocket, EventSource };
}
