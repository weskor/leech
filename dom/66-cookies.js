// ── cookies ──
// One jar for all windows. A cookie knows the host it is for, and by `below` whether those under it get it too. `hear` has the windows whose `cookieStore` was looked at.
S.jar ??= { all: [], hear: [], made: 0 };
// They go by the address the page came from, whatever `history` says later.
const cookieFrom = n.address();
function jarPlace() {
  const o = n.origin(); if (o === 'null') bad('a page without an origin has no cookies', 'SecurityError');
  const host = new URL(o).hostname, at = URL.parse(cookieFrom)?.pathname ?? '/', path = /^https?:/.test(cookieFrom) ? at : '/';
  return { host, safe: !o.startsWith('http:') || /^(localhost|127\.[\d.]+|\[::1\])$|\.localhost$/.test(host), path, file: path.slice(0, path.lastIndexOf('/')) || '/' };
}
const hostUnder = (host, d) => host === d || (host.endsWith('.' + d) && d.includes('.') && !/^[\d.]+$|^\[/.test(host));
const onCookiePath = (path, p) => path === p || (path.startsWith(p) && (p.endsWith('/') || path[p.length] === '/'));
const seesCookie = (w, c) => (c.below ? hostUnder(w.host, c.host) : w.host === c.host) && onCookiePath(w.path, c.path) && (!c.secure || w.safe);
// Those a window sees, with the longest path first and then the oldest.
function cookiesOf(w) {
  takeCookies();
  const now = Date.now(); S.jar.all = S.jar.all.filter(c => c.expires === null || c.expires > now);
  return S.jar.all.filter(c => seesCookie(w, c)).sort((a, b) => b.path.length - a.path.length || a.made - b.made);
}
const cookieSize = s => new TextEncoder().encode(s).length, ODD_COOKIE = /[\0-\x08\x0a-\x1f\x7f]/;
// Whether the start of its name asks for something it does not have.
const wrongPrefix = c => { const s = (c.name || c.value).toLowerCase(); return s.startsWith('__http-') || s.startsWith('__host-http-') || (s.startsWith('__secure-') && !(c.name && c.secure)) || (s.startsWith('__host-') && !(c.name && c.secure && c.path === '/' && !c.below)); };
const tellJar = (c, gone) => { for (const x of S.jar.hear) if (n.isOpen(x.frame)) x.told(c, gone); };
// All that the host has in a jar of its own takes the place of what is here (`App.cookies`): a line for each, its parts with tabs between them.
function takeCookies() {
  const s = n.broughtCookies(); if (s === null) return;
  const J = S.jar, was = J.all, same = (a, b) => a.name === b.name && a.host === b.host && a.below === b.below && a.path === b.path; J.all = [];
  for (const l of s.split('\n')) {
    const p = l.split('\t'); if (p.length !== 8) continue;
    const c = { name: p[6], value: p[7], host: p[0], below: p[1] === '1', path: p[2], expires: p[4] === '' ? null : +p[4], secure: p[3] === '1', sameSite: p[5] || 'lax', partitioned: false, made: 0 }, old = was.find(x => same(x, c));
    c.made = old?.made ?? ++J.made; J.all.push(c); if (old?.value !== c.value) tellJar(c, false);
  }
  for (const c of was) if (!J.all.some(x => same(x, c))) tellJar(c, true);
}
// For the host, in the words a server would use.
const cookieLine = c => `${c.name}=${c.value}; path=${c.path}${c.below ? `; domain=${c.host}` : ''}${c.expires === null ? '' : `; expires=${new Date(c.expires).toUTCString()}`}${c.secure ? '; secure' : ''}; samesite=${c.sameSite}${c.partitioned ? '; partitioned' : ''}`;
function putCookie(c, w) {
  takeCookies();
  const J = S.jar, at = J.all.findIndex(x => x.name === c.name && x.host === c.host && x.below === c.below && x.path === c.path && x.partitioned === c.partitioned), old = J.all[at], now = Date.now();
  if (old?.secure && !w.safe) return;
  n.gaveCookie(cookieFrom, cookieLine(c));
  if (c.expires !== null && c.expires <= now) { if (old) { J.all.splice(at, 1); if (old.expires === null || old.expires > now) tellJar(old, true); } return; }
  // No longer than 400 days, and at most 180 for one host.
  if (c.expires !== null) c.expires = Math.min(c.expires, now + 34560000000);
  c.made = old ? old.made : ++J.made;
  if (old) J.all[at] = c; else { J.all.push(c); const near = J.all.filter(x => x.host === c.host); if (near.length > 180) drop(J.all, near[0]); }
  if (!old || ['value', 'expires', 'secure', 'sameSite', 'partitioned'].some(k => old[k] !== c[k])) tellJar(c, false);
}
// A date in a cookie: a time, a day, a month by its name and a year, in any order and always in Greenwich. All else is passed over.
function cookieDate(s) {
  let time, day, month, year;
  for (const t of s.split(/[\t\x20-\x2f\x3b-\x40\x5b-\x60\x7b-\x7e]+/)) {
    let m; if (!time && (m = /^(\d\d?):(\d\d?):(\d\d?)(?!\d)/.exec(t))) time = m.slice(1).map(Number);
    else if (day === undefined && (m = /^(\d\d?)(?!\d)/.exec(t))) day = +m[1];
    else if (month === undefined && (m = /^(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i.exec(t))) month = 'janfebmaraprmayjunjulaugsepoctnovdec'.indexOf(m[1].toLowerCase()) / 3;
    else if (year === undefined && (m = /^(\d{2,4})(?!\d)/.exec(t))) year = +m[1];
  }
  if (!time || day === undefined || month === undefined || year === undefined) return null;
  if (year < 100) year += year < 70 ? 2000 : 1900;
  return day < 1 || day > 31 || year < 1601 || time[0] > 23 || time[1] > 59 || time[2] > 59 ? null : Date.UTC(year, month, day, ...time);
}
const cookieText = () => cookiesOf(jarPlace()).map(c => c.name ? `${c.name}=${c.value}` : c.value).join('; ');
function setCookie(s) {
  const w = jarPlace(); if (ODD_COOKIE.test(s)) return;
  const [first, ...rest] = s.split(';'), trim = x => x.replace(/^[ \t]+|[ \t]+$/g, ''), k = first.indexOf('=');
  const c = { name: k < 0 ? '' : trim(first.slice(0, k)), value: trim(k < 0 ? first : first.slice(k + 1)), host: w.host, below: false, path: w.file, expires: null, secure: false, sameSite: 'lax', partitioned: false };
  if ((!c.name && (!c.value || c.value.includes('='))) || (c.name + c.value).includes('\t') || cookieSize(c.name + c.value) > 4096) return;
  let age = null, until = null, whole = false;
  for (const x of rest) {
    const i = x.indexOf('='), key = trim(i < 0 ? x : x.slice(0, i)).toLowerCase(), v = i < 0 ? '' : trim(x.slice(i + 1)); if (cookieSize(v) > 1024) continue;
    if (key === 'path') { whole = v === '/'; c.path = v[0] === '/' ? v : w.file; }
    else if (key === 'domain') { const d = v.replace(/^\./, '').toLowerCase(); c.below = d !== ''; c.host = d || w.host; }
    else if (key === 'max-age') { if (/^-?\d+$/.test(v)) age = +v; }
    else if (key === 'expires') { const t = cookieDate(v); if (t !== null) until = t; }
    else if (key === 'secure') c.secure = true;
    else if (key === 'samesite') c.sameSite = /^(strict|lax|none)$/i.test(v) ? v.toLowerCase() : 'lax';
    else if (key === 'partitioned') c.partitioned = true;
    else if (key === 'httponly') return;
  }
  if (c.below && !hostUnder(w.host, c.host)) return;
  if ((c.secure && !w.safe) || (!c.secure && (c.sameSite === 'none' || c.partitioned)) || wrongPrefix(c) || (!whole && /^__host-/i.test(c.name))) return;
  c.expires = age !== null ? (age <= 0 ? 0 : Date.now() + age * 1000) : until;
  putCookie(c, w);
}

let cookieJar = null;
const inCookies = () => cookieJar ??= makeCookies();
lazily(inCookies, 'CookieStore CookieChangeEvent');
define(G, 'cookieStore', { get: () => inCookies().it, set(v) { define(G, 'cookieStore', { value: v, writable: true, enumerable: true, configurable: true }); }, enumerable: true, configurable: true });
// later: n S refuse bad tagged handlers later Event EventTarget URL document cookieFrom jarPlace seesCookie hostUnder cookiesOf putCookie cookieSize wrongPrefix ODD_COOKIE WAIT OF
function makeCookies() {
  const options = o => { if (o !== undefined && o !== null && typeof o !== 'object' && typeof o !== 'function') refuse('this takes an object with options'); return o ?? {}; };
  const trim = x => String(x).replace(/^[ \t]+|[ \t]+$/g, ''), turn = () => new Promise(ok => later(ok));
  const item = c => ({ domain: c.below ? c.host : null, expires: c.expires, name: c.name, partitioned: c.partitioned, path: c.path, sameSite: c.sameSite, secure: c.secure, value: c.value });
  const gone = c => ({ domain: c.below ? c.host : null, name: c.name, partitioned: c.partitioned, path: c.path, sameSite: c.sameSite, secure: c.secure, value: undefined });
  const list = l => { if (l === undefined) return Object.freeze([]); if (l === null || typeof l !== 'object' || !l[Symbol.iterator]) refuse('this takes a list'); return Object.freeze([...l].map(x => ({ ...options(x) }))); };
  class CookieChangeEvent extends Event {
    constructor(type, o) { if (!arguments.length) refuse('an event needs a type'); super(type, options(o)); this[OF].changed = list(o?.changed); this[OF].deleted = list(o?.deleted); }
  }
  n.slots(CookieChangeEvent.prototype, 'changed deleted');
  // Which ones are asked for: a name, or an object with that and an address, which can only be the own one.
  function asked(o, any) {
    if (o !== undefined && o !== null && typeof o !== 'object' && typeof o !== 'function') return trim(o);
    o = options(o); const { name, url } = o;
    if (!any && name === undefined && url === undefined) refuse('a name or an address is needed');
    if (url !== undefined) { let u; try { u = new URL(String(url), document.baseURI); } catch { refuse('this is no address'); } const own = new URL(cookieFrom); u.hash = own.hash = ''; if (u.href !== own.href) refuse('the address has to be that of the page'); }
    return name === undefined ? null : trim(name);
  }
  // A cookie as `set` and `delete` make it, or what is wrong with it.
  function made(o, w) {
    const c = { name: trim(o.name), value: trim(o.value), host: w.host, below: false, path: '/', expires: null, secure: true, sameSite: 'strict', partitioned: !!o.partitioned };
    if (c.name.includes('=')) refuse('a name cannot have `=` in it');
    if (/[;\t]/.test(c.name + c.value) || ODD_COOKIE.test(c.name + c.value)) refuse('a cookie cannot have such a character in it');
    if (!c.name && c.value.includes('=')) refuse('a value without a name cannot have `=` in it');
    if (!c.name && !c.value && !o.gone) refuse('a cookie needs a name or a value');
    if (cookieSize(c.name + c.value) > 4096) refuse('the cookie is too long');
    if (o.domain !== undefined && o.domain !== null) {
      const d = String(o.domain).toLowerCase(); if (d[0] === '.') refuse('a domain cannot start with a dot'); if (cookieSize(d) > 1024) refuse('the domain is too long'); if (!hostUnder(w.host, d)) refuse('the domain has to be that of the page, or above it');
      c.host = d; c.below = true;
    }
    if (o.path !== undefined && o.path !== null) { const p = String(o.path); if (p && p[0] !== '/') refuse('a path starts with `/`'); if (cookieSize(p) > 1024) refuse('the path is too long'); c.path = p || w.file; }
    if (o.expires !== undefined && o.expires !== null) { c.expires = +o.expires; if (!isFinite(c.expires)) refuse('this is no time'); }
    if (o.maxAge !== undefined && o.maxAge !== null) { if (c.expires !== null) refuse('`expires` and `maxAge` do not go together'); const a = +o.maxAge; if (!isFinite(a)) refuse('this is no time'); c.expires = a <= 0 ? 0 : Date.now() + a * 1000; }
    if (o.sameSite !== undefined) { c.sameSite = String(o.sameSite); if (!['strict', 'lax', 'none'].includes(c.sameSite)) refuse(`\`${c.sameSite}\` is no value of \`sameSite\``); }
    if (wrongPrefix(c)) refuse('the start of this name asks for something else');
    return c;
  }
  const here = x => { if (!(x instanceof CookieStore)) refuse('this is no CookieStore'); if (!n.isOpen(n.thisFrame())) bad('the page is gone', 'InvalidStateError'); return jarPlace(); };
  class CookieStore extends EventTarget {
    constructor(key) { if (key !== WAIT) refuse('Illegal constructor'); super(); }
    async get(o) { const w = here(this), name = asked(o, false); await turn(); const c = cookiesOf(w).find(c => name === null || c.name === name); return c ? item(c) : null; }
    async getAll(o) { const w = here(this), name = asked(o, true); await turn(); return cookiesOf(w).filter(c => name === null || c.name === name).map(item); }
    async set(a, value) {
      const w = here(this); let o = a;
      if (arguments.length > 1) o = { name: a, value }; else { if (!arguments.length || (a !== null && typeof a !== 'object' && typeof a !== 'function')) refuse('a cookie needs a value'); const { domain, expires, maxAge, name, partitioned, path, sameSite, value } = a ?? {}; o = { domain, expires, maxAge, name, partitioned, path, sameSite, value }; if (name === undefined || value === undefined) refuse('a cookie needs a name and a value'); }
      const c = made(o, w); putCookie(c, w); await turn();
    }
    async delete(a) {
      if (!arguments.length) refuse('something is missing here');
      const w = here(this), o = a !== null && (typeof a === 'object' || typeof a === 'function') ? a : { name: a }; if (o.name === undefined) refuse('a name is needed');
      const c = made({ name: o.name, value: '', domain: o.domain, path: o.path, partitioned: o.partitioned, gone: true }, w); c.expires = 0; putCookie(c, w); await turn();
    }
  }
  handlers(CookieStore.prototype, 'change');
  for (const C of [CookieStore, CookieChangeEvent]) tagged(C);
  const it = new CookieStore(WAIT);
  const told = (c, away) => { let w; try { w = jarPlace(); } catch { return; } if (!seesCookie(w, c)) return; const o = away ? { deleted: [gone(c)] } : { changed: [item(c)] }; later(() => it.dispatchEvent(new CookieChangeEvent('change', o))); };
  S.jar.hear.push({ frame: n.thisFrame(), told });
  return { it, CookieStore, CookieChangeEvent };
}
