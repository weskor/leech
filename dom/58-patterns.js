// ── patterns for addresses ──

let patternKinds = null;
lazily(() => patternKinds ??= makePatterns(), 'URLPattern');
// By the steps of the URL Pattern standard: a pattern is read into parts, one list for each part of an address, and every list becomes a regular expression.
// later: refuse define listed tagged URL
function makePatterns() {
  const KEYS = ['protocol', 'username', 'password', 'hostname', 'port', 'pathname', 'search', 'hash'], P = Symbol();
  const PORTS = { http: '80', https: '443', ws: '80', wss: '443', ftp: '21' }, WAYS = ['http', 'https', 'ws', 'wss', 'ftp', 'file'];
  const START = /[$_\p{ID_Start}]/u, NAME = /[$\u200C\u200D\p{ID_Continue}]/u;
  const reg = s => s.replace(/[.+*?^${}()[\]|/\\]/g, '\\$&'), pat = s => s.replace(/[+*?:{}()\\]/g, '\\$&');

  // A pattern in pieces of one meaning: `t` says which, `v` what is in it, `i` where it stands. Read kindly, what is wrong becomes a piece of its own.
  function pieces(s, kindly) {
    const c = [...s], l = [];
    let i = 0;
    const add = (t, from, to, v) => { l.push({ t, i: from, v: v ?? c.slice(from, to).join('') }); i = to; }, wrong = (from, to, why) => { if (!kindly) refuse(why); add('bad', from, to); };
    while (i < c.length) {
      const x = c[i], at = i;
      if (x === '*') add('any', i, i + 1);
      else if (x === '+' || x === '?') add('mod', i, i + 1);
      else if (x === '\\') { if (i === c.length - 1) wrong(i, i + 1, 'a pattern ends in `\\`'); else add('escaped', i, i + 2, c[i + 1]); }
      else if (x === '{') add('open', i, i + 1);
      else if (x === '}') add('close', i, i + 1);
      else if (x === ':') { let k = i + 1; while (k < c.length && (k === i + 1 ? START : NAME).test(c[k])) k++; if (k === i + 1) wrong(i, k, 'a name is missing after `:`'); else add('name', i, k, c.slice(i + 1, k).join('')); }
      else if (x === '(') {
        let deep = 1, k = i + 1, why = '';
        while (k < c.length && !why) {
          const y = c[k];
          if (y > '\x7f') why = 'an expression has only plain letters';
          else if (k === i + 1 && y === '?') why = 'an expression does not start with `?`';
          else if (y === '\\') { if (k === c.length - 1 || c[k + 1] > '\x7f') why = 'an expression ends too soon'; else k += 2; }
          else if (y === ')') { k++; if (--deep === 0) break; }
          else if (y === '(') { deep++; if (c[k + 1] !== '?') why = 'an expression has no groups to keep in it'; k++; }
          else k++;
        }
        if (!why && deep) why = 'an expression has no end';
        if (!why && k === i + 2) why = 'an expression is empty';
        if (why) wrong(at, at + 1, why); else add('reg', at, k, c.slice(at + 1, k - 1).join(''));
      }
      else add('char', i, i + 1);
    }
    l.push({ t: 'end', i: c.length, v: '' });
    return l;
  }

  const PLAIN = { stop: '', before: '' }, HOST = { stop: '.', before: '' }, PATHS = { stop: '/', before: '/' };
  // What a part takes by itself: all up to the next `stop`.
  const upTo = o => `[^${reg(o.stop)}]+?`;
  // The parts of a pattern: `kind` is text, some (up to the next stop), all or reg.
  function partsOf(s, o, clean) {
    const l = pieces(s), parts = [], names = new Set();
    let i = 0, text = '', count = 0;
    const take = t => l[i].t === t ? l[i++] : null, flush = () => { if (text !== '') { parts.push({ kind: 'text', name: '', before: '', value: clean(text), after: '', mod: '' }); text = ''; } };
    const words = () => { let r = ''; for (;;) { const x = take('char') ?? take('escaped'); if (!x) return r; r += x.v; } };
    const regOr = name => take('reg') ?? (name ? null : take('any')), modifier = () => (take('mod') ?? take('any'))?.v ?? '';
    const add = (before, name, r, after, mod) => {
      if (!name && !r && !mod) { text += before; return; }
      flush();
      if (!name && !r) { if (before !== '') parts.push({ kind: 'text', name: '', before: '', value: clean(before), after: '', mod }); return; }
      let v = !r ? upTo(o) : r.t === 'any' ? '.*' : r.v;
      const kind = v === upTo(o) ? 'some' : v === '.*' ? 'all' : 'reg'; if (kind !== 'reg') v = '';
      const called = name ? name.v : String(count++);
      if (names.has(called)) refuse(`\`${called}\` is in the pattern twice`); names.add(called);
      parts.push({ kind, name: called, before: clean(before), value: v, after: clean(after), mod });
    };
    while (i < l.length) {
      const c = take('char'), name = take('name'), r = regOr(name);
      if (name || r) { let before = c?.v ?? ''; if (before !== '' && before !== o.before) { text += before; before = ''; } flush(); add(before, name, r, '', modifier()); continue; }
      const fixed = c ?? take('escaped'); if (fixed) { text += fixed.v; continue; }
      if (take('open')) { const before = words(), name = take('name'), r = regOr(name), after = words(); if (!take('close')) refuse('a `{` has no `}`'); add(before, name, r, after, modifier()); continue; }
      flush(); if (!take('end')) refuse(`\`${l[i].v}\` stands where it means nothing`);
    }
    return parts;
  }
  function asRegExp(parts, o, loose) {
    let s = '^'; const names = [];
    for (const p of parts) {
      if (p.kind === 'text') { s += p.mod ? `(?:${reg(p.value)})${p.mod}` : reg(p.value); continue; }
      names.push(p.name);
      const v = p.kind === 'some' ? upTo(o) : p.kind === 'all' ? '.*' : p.value, a = reg(p.before), b = reg(p.after), many = p.mod === '*' || p.mod === '+';
      if (a === '' && b === '') s += many ? `((?:${v})${p.mod})` : `(${v})${p.mod}`;
      else if (!many) s += `(?:${a}(${v})${b})${p.mod}`;
      else s += `(?:${a}((?:${v})(?:${b}${a}(?:${v}))*)${b})${p.mod === '*' ? '?' : ''}`;
    }
    let r; try { r = new RegExp(s + '$', loose ? 'vi' : 'v'); } catch (e) { refuse(String(e.message)); }
    return [r, names];
  }
  function asText(parts, o) {
    let s = '';
    parts.forEach((p, i) => {
      if (p.kind === 'text') { s += p.mod ? `{${pat(p.value)}}${p.mod}` : pat(p.value); return; }
      const named = !/^\d/.test(p.name), was = parts[i - 1], next = parts[i + 1];
      let group = p.after !== '' || (p.before !== '' && p.before !== o.before);
      if (!group && named && p.kind === 'some' && !p.mod && next && next.before === '' && next.after === '') group = next.kind === 'text' ? NAME.test([...next.value][0]) : /^\d/.test(next.name);
      if (!group && p.before === '' && was?.kind === 'text' && o.before !== '' && was.value.endsWith(o.before)) group = true;
      s += (group ? '{' : '') + pat(p.before) + (named ? ':' + p.name : '');
      if (p.kind === 'reg') s += `(${p.value})`;
      else if (p.kind === 'some') { if (!named) s += `(${upTo(o)})`; }
      else s += !named && (!was || was.kind === 'text' || was.mod || group || p.before !== '') ? '*' : '(.*)';
      if (p.kind === 'some' && named && p.after !== '' && NAME.test([...p.after][0])) s += '\\';
      s += pat(p.after) + (group ? '}' : '') + p.mod;
    });
    return s;
  }
  function compiled(s, clean, o, loose) { const parts = partsOf(s, o, clean), [r, names] = asRegExp(parts, o, loose); return { r, names, s: asText(parts, o), groups: parts.some(p => p.kind === 'reg') }; }

  // Each part of an address as it is written in one.
  const parsed = s => URL.parse(s) ?? refuse(`\`${s}\` is not an address`);
  const clean = {
    protocol: v => v === '' ? v : /^[a-z][a-z0-9+.-]*$/i.test(v) ? parsed(v + '://dummy.invalid/').protocol.slice(0, -1) : refuse(`\`${v}\` is no protocol`),
    username: v => { const u = new URL('https://dummy.invalid'); u.username = v; return u.username; },
    password: v => { const u = new URL('https://dummy.invalid'); u.password = v; return u.password; },
    hostname: (v, way) => {
      if (v === '') return v;
      v = v.replace(/[\t\n\r]/g, '').replace(way && !WAYS.includes(way) ? /[/?#].*$/s : /[/?#\\].*$/s, '');
      if (v === '' || /[@]/.test(v) || (v[0] !== '[' && v.includes(':'))) refuse('this is no name of a host');
      return parsed((way && way !== 'file' ? way : 'https') + '://' + v).hostname;
    },
    six: v => /^[0-9a-f[\]:]*$/i.test(v) ? v.toLowerCase() : refuse('this is no address of a host'),
    port: (v, way) => {
      if (v === '') return v;
      v = /^\d*/.exec(v.replace(/[\t\n\r]/g, ''))[0];
      if (v === '' || +v > 65535) refuse('this is no port');
      v = String(+v); return PORTS[way] === v ? '' : v;
    },
    pathname: v => { if (v === '') return v; const u = new URL('https://dummy.invalid'), slash = v[0] === '/'; u.pathname = slash ? v : '/-' + v; return slash ? u.pathname : u.pathname.slice(2); },
    opaque: v => { if (v === '') return v; const u = parsed('data:' + v.replace(/[?#]/g, c => encodeURIComponent(c))); return u.pathname; },
    search: v => { if (v === '') return v; const u = new URL('https://dummy.invalid'); u.search = v; return u.search.slice(1); },
    hash: v => { if (v === '') return v; const u = new URL('https://dummy.invalid'); u.hash = v; return u.hash.slice(1); },
  };

  // The parts of an address that is a pattern as a whole.
  function split(s) {
    const l = pieces(s, true), c = [...s], out = {};
    let from = 0, i = 0, inc = 1, deep = 0, six = 0, special = false, state = 'init';
    const at = k => l[k] ?? l[l.length - 1], is = (k, v) => { const x = at(k); return x.v === v && (x.t === 'char' || x.t === 'escaped' || x.t === 'bad'); };
    const text = () => c.slice(at(from).i, at(i).i).join('');
    const go = (to, skip) => {
      if (state !== 'init' && state !== 'authority' && state !== 'done') out[state] = text();
      if (state !== 'init' && to !== 'done') {
        const early = ['protocol', 'authority', 'username', 'password'].includes(state);
        if (early && ['port', 'pathname', 'search', 'hash'].includes(to) && out.hostname === undefined) out.hostname = '';
        if ((early || state === 'hostname' || state === 'port') && (to === 'search' || to === 'hash') && out.pathname === undefined) out.pathname = special ? '/' : '';
        if (to === 'hash' && state !== 'search' && out.search === undefined) out.search = '';
      }
      state = to; i += skip; from = i; inc = 0;
    };
    const back = to => { i = from; inc = 0; state = to; };
    const slash = () => is(i, '/'), hash = () => is(i, '#'), name = () => is(i, '@');
    const query = () => { if (is(i, '?')) return true; if (at(i).v !== '?') return false; const p = l[i - 1]; return !p || !['name', 'reg', 'close', 'any'].includes(p.t); };
    const rest = () => { if (slash()) go('pathname', 0); else if (query()) go('search', 1); else if (hash()) go('hash', 1); };
    while (i < l.length) {
      inc = 1;
      if (l[i].t === 'end') {
        if (state === 'init') { back('init'); if (hash()) go('hash', 1); else if (query()) go('search', 1); else go('pathname', 0); i += inc; continue; }
        if (state === 'authority') { back('hostname'); continue; }
        go('done', 0); break;
      }
      if (l[i].t === 'open') { deep++; i++; continue; }
      if (deep > 0) { if (l[i].t === 'close') deep--; else { i++; continue; } }
      switch (state) {
        case 'init': if (is(i, ':')) back('protocol'); break;
        case 'protocol': if (is(i, ':')) { const k = compiled(text(), clean.protocol, PLAIN); special = WAYS.some(w => k.r.test(w)); if (is(i + 1, '/') && is(i + 2, '/')) go('authority', 3); else go(special ? 'authority' : 'pathname', 1); } break;
        case 'authority': if (name()) back('username'); else if (slash() || query() || hash()) back('hostname'); break;
        case 'username': if (is(i, ':')) go('password', 1); else if (name()) go('hostname', 1); break;
        case 'password': if (name()) go('hostname', 1); break;
        case 'hostname': if (is(i, '[')) six++; else if (is(i, ']')) six--; else if (is(i, ':') && six === 0) go('port', 1); else rest(); break;
        case 'port': rest(); break;
        case 'pathname': if (query()) go('search', 1); else if (hash()) go('hash', 1); break;
        case 'search': if (hash()) go('hash', 1); break;
      }
      i += inc;
    }
    if (out.hostname !== undefined && out.port === undefined) out.port = '';
    return out;
  }

  // What is given in parts, filled up from the address it stands on. For a pattern the parts stay as they are written.
  function filled(o, asPattern, start) {
    const r = { ...start }, has = (...l) => l.some(k => o[k] !== undefined), base = o.baseURL === undefined ? null : parsed(o.baseURL), esc = s => asPattern ? pat(s) : s;
    if (base) {
      if (!has('protocol')) r.protocol = esc(base.protocol.slice(0, -1));
      if (!asPattern && !has('protocol', 'hostname', 'port', 'username')) r.username = base.username;
      if (!asPattern && !has('protocol', 'hostname', 'port', 'username', 'password')) r.password = base.password;
      if (!has('protocol', 'hostname')) r.hostname = esc(base.hostname);
      if (!has('protocol', 'hostname', 'port')) r.port = base.port;
      if (!has('protocol', 'hostname', 'port', 'pathname')) r.pathname = esc(base.pathname);
      if (!has('protocol', 'hostname', 'port', 'pathname', 'search')) r.search = esc(base.search.slice(1));
      if (!has('protocol', 'hostname', 'port', 'pathname', 'search', 'hash')) r.hash = esc(base.hash.slice(1));
    }
    if (has('protocol')) { const v = o.protocol.replace(/:$/, ''); r.protocol = asPattern ? v : clean.protocol(v); }
    for (const k of ['username', 'password']) if (has(k)) r[k] = asPattern ? o[k] : clean[k](o[k]);
    if (has('hostname')) r.hostname = asPattern ? o.hostname : clean.hostname(o.hostname, r.protocol);
    if (has('port')) r.port = asPattern ? o.port : clean.port(o.port, r.protocol);
    if (has('pathname')) {
      let v = o.pathname; const whole = v !== '' && (v[0] === '/' || (asPattern && /^[\\{]\//.test(v)));
      if (base && !whole && base.pathname[0] === '/') { const b = esc(base.pathname); v = b.slice(0, b.lastIndexOf('/') + 1) + v; }
      r.pathname = asPattern ? v : !r.protocol || WAYS.includes(r.protocol) ? clean.pathname(v) : clean.opaque(v);
    }
    if (has('search')) { const v = o.search.replace(/^\?/, ''); r.search = asPattern ? v : clean.search(v); }
    if (has('hash')) { const v = o.hash.replace(/^#/, ''); r.hash = asPattern ? v : clean.hash(v); }
    return r;
  }
  const given = v => { const o = {}; if (v == null) return o; if (typeof v !== 'object' && typeof v !== 'function') refuse('an address or its parts were expected'); for (const k of [...KEYS, 'baseURL']) if (v[k] !== undefined) o[k] = String(v[k]).toWellFormed(); return o; };
  const isText = v => typeof v !== 'object' && typeof v !== 'function' && v !== undefined || v instanceof URL || v instanceof String;

  class URLPattern {
    constructor(what = {}, base, o) {
      if (base !== undefined && (typeof base === 'object' || typeof base === 'function') && o === undefined && !(base instanceof URL)) { o = base; base = undefined; }
      let init;
      if (isText(what)) { init = split(String(what).toWellFormed()); if (base !== undefined) init.baseURL = String(base); else if (init.protocol === undefined) refuse('a pattern without a protocol needs an address to stand on'); }
      else { if (base !== undefined) refuse('parts have their `baseURL` in them'); init = given(what); }
      const r = filled(init, true, {}), loose = !!o?.ignoreCase, all = this[P] = {};
      for (const k of KEYS) r[k] ??= '*';
      if (WAYS.includes(r.protocol) && PORTS[r.protocol] === r.port) r.port = '';
      for (const k of ['protocol', 'username', 'password']) all[k] = compiled(r[k], clean[k], PLAIN);
      all.hostname = compiled(r.hostname, /^(\[|[{\\]\[)/.test(r.hostname) && r.hostname.length > 1 ? clean.six : v => clean.hostname(v), HOST);
      all.port = compiled(r.port, v => clean.port(v), PLAIN);
      all.pathname = WAYS.some(w => all.protocol.r.test(w)) ? compiled(r.pathname, clean.pathname, PATHS, loose) : compiled(r.pathname, clean.opaque, PLAIN, loose);
      for (const k of ['search', 'hash']) all[k] = compiled(r[k], clean[k], PLAIN, loose);
    }
    get hasRegExpGroups() { return KEYS.some(k => this[P][k].groups); }
    test(what = {}, base) { return found(this[P], what, base) !== null; }
    exec(what = {}, base) { return found(this[P], what, base); }
  }
  for (const k of KEYS) define(URLPattern.prototype, k, { get: { get [k]() { return this[P][k].s; } }.__lookupGetter__(k), enumerable: true, configurable: true });
  function found(all, what, base) {
    let r; const inputs = [];
    if (isText(what)) {
      what = String(what).toWellFormed(); inputs.push(what); if (base !== undefined) inputs.push(base = String(base));
      const u = URL.parse(what, base); if (!u) return null;
      r = { protocol: u.protocol.slice(0, -1), username: u.username, password: u.password, hostname: u.hostname, port: u.port, pathname: u.pathname, search: u.search.slice(1), hash: u.hash.slice(1) };
    } else {
      if (base !== undefined) refuse('parts have their `baseURL` in them');
      const o = given(what); inputs.push(o);
      try { r = filled(o, false, Object.fromEntries(KEYS.map(k => [k, '']))); } catch (_) { return null; }
    }
    const out = { inputs };
    for (const k of KEYS) { const { r: re, names } = all[k], m = re.exec(r[k]); if (!m) return null; const groups = {}; names.forEach((x, i) => { groups[x] = m[i + 1]; }); out[k] = { input: r[k], groups }; }
    return out;
  }
  return { URLPattern: tagged(listed(URLPattern)) };
}
