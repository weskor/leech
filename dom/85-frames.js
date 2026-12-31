// ── windows in frames ──

// Windows go by numbers, 0 is that of the page itself. `live_frames.blood` tells what each of them has to itself.
const GOES = hidden('goes');
// Whether it is being told that its page came. A page that is written anew meanwhile tells nothing when it is done, or a handler that writes one would be asked for ever.
const TOLD = hidden('told'), HUSH = hidden('hush');
function tellLoaded(x) { if (x[HUSH]) { x[HUSH] = false; return; } x[TOLD] = true; try { fire(x, 'load'); } finally { x[TOLD] = false; } }
const isWindow = x => x !== null && typeof x === 'object' && (x === G || n.isWindow(x) || outsides().has(x));

// What scripts here see of window `w`: the window itself, or when it is of another origin only what anybody may use of it.
function windowOf(w) {
  if (w < 0) return null;
  // What was given out once stays the window of that frame, whatever page is in it: pages ask `e.source === frame.contentWindow`.
  for (const [x, k] of outsides()) if (k === w) return x;
  if (n.isNear(w) && !goesFar.has(w)) return n.frameWindow(w);
  const x = outside(w);
  outsides().set(x, w);
  return x;
}
// All windows of one origin see the same ones, as they hand them to each other; one without an origin has its own. Which those are is found out once.
let seenOutside = null;
function outsides() {
  if (seenOutside) return seenOutside;
  const o = n.origin(), all = S.outsides ??= new Map();
  if (o === 'null') return seenOutside = new Map();
  if (!all.has(o)) all.set(o, new Map());
  return seenOutside = all.get(o);
}
// Frames with their first, empty page that are on their way to another origin.
const goesFar = new Set();
// The window that opened window `w`, as long as it is there and neither wants to be rid of the other.
function openerOf(w) { const by = w > 0 && S.tree ? tree().of(w)?.opener ?? -1 : -1; return by >= 0 && n.isOpen(by) ? windowOf(by) : null; }
// One that has been told to close counts as closed right away.
const isShut = w => !n.isOpen(w) || (S.tree?.of(w)?.closing ?? false);
const FOR_ALL = ['window', 'self', 'location', 'close', 'closed', 'focus', 'blur', 'frames', 'length', 'top', 'opener', 'parent', 'postMessage'];
const stays = f => Object.freeze({ get: () => { f(); }, set() { f(); }, has() { f(); }, getPrototypeOf: () => null, setPrototypeOf: (_, p) => p === null, isExtensible: () => true, preventExtensions: () => false, defineProperty() { f(); }, deleteProperty() { f(); } });
const shut = () => bad('that window is of another origin', 'SecurityError');
const quiet = k => k === 'then' || k === Symbol.toStringTag || k === Symbol.hasInstance || k === Symbol.isConcatSpreadable;
const listOf = (o, k) => o[k] === undefined && quiet(k) ? { value: undefined, writable: false, enumerable: false, configurable: true } : Object.hasOwn(o, k) ? { ...Object.getOwnPropertyDescriptor(o, k), enumerable: false, configurable: true } : shut();
function outside(w) {
  const to = v => { const u = address(String(v)); if (u === null) bad(`\`${v}\` is not an address`, 'SyntaxError'); sendWindow(w, u, false); };
  const place = { replace(v) { const u = address(String(v)); if (u === null) bad(`\`${v}\` is not an address`, 'SyntaxError'); sendWindow(w, u, true); }, set href(v) { to(v); } };
  const at = new Proxy(place, { ...stays(shut), get(o, k) { return k === 'replace' ? o.replace : quiet(k) ? undefined : shut(); }, set(o, k, v) { if (k !== 'href') shut(); to(v); return true; }, has: (o, k) => k in o || quiet(k) || shut(), getOwnPropertyDescriptor: listOf, ownKeys: () => ['replace', 'href', 'then', Symbol.toStringTag, Symbol.hasInstance, Symbol.isConcatSpreadable] });
  const own = {
    get window() { return me; }, get self() { return me; }, get frames() { return me; }, get location() { return at; }, set location(v) { to(v); }, get closed() { return isShut(w); }, get length() { return n.frames(w).length; },
    get top() { return n.isOpen(w) ? windowOf(n.topFrame(w)) : null; }, get parent() { return windowOf(n.frameAround(w)); }, get opener() { return openerOf(w); }, close() { closeWindow(w); }, focus() {}, blur() {}, postMessage(...list) { if (!list.length) refuse('`postMessage` takes a message'); post(w, list, n.callingFrame()); },
  };
  const kid = k => { const l = n.frames(w); return typeof k !== 'string' ? undefined : /^\d+$/.test(k) ? l[k] : l.find(x => n.frameName(x) === k && k !== ''); };
  // While the page in it is of this origin, all of that window is there. `any` does what `f` does with the window, or else `g`.
  const OWN = ['window', 'self', 'frames', 'postMessage', 'close', 'closed'], any = (f, g) => n.isNear(w) ? f(n.frameWindow(w)) : g();
  const far = {
    ...stays(shut),
    get(o, k) { if (FOR_ALL.includes(k)) return o[k]; const x = kid(k); return x !== undefined ? windowOf(x) : quiet(k) ? undefined : shut(); },
    set(o, k, v) { if (k !== 'location') shut(); to(v); return true; },
    has: (o, k) => FOR_ALL.includes(k) || quiet(k) || kid(k) !== undefined || shut(),
    getOwnPropertyDescriptor(o, k) { const x = kid(k); return x !== undefined && !FOR_ALL.includes(k) ? { value: windowOf(x), writable: false, enumerable: false, configurable: true } : listOf(o, k); },
    ownKeys: () => [...n.frames(w).keys()].map(String).concat(FOR_ALL, 'then', Symbol.toStringTag, Symbol.hasInstance, Symbol.isConcatSpreadable),
  };
  const me = new Proxy(own, {
    ...far,
    get: (o, k) => OWN.includes(k) ? o[k] : any(g => g[k], () => far.get(o, k)),
    set: (o, k, v) => any(g => { g[k] = v; return true; }, () => far.set(o, k, v)),
    has: (o, k) => any(g => k in g, () => far.has(o, k)),
    getOwnPropertyDescriptor: (o, k) => any(g => { const d = Object.getOwnPropertyDescriptor(g, k); return d && { ...d, configurable: true }; }, () => far.getOwnPropertyDescriptor(o, k)),
    defineProperty: (o, k, d) => any(g => Reflect.defineProperty(g, k, d), () => far.defineProperty()),
    deleteProperty: (o, k) => any(g => Reflect.deleteProperty(g, k), () => far.deleteProperty()),
    getPrototypeOf: () => any(g => Object.getPrototypeOf(g), () => null),
    ownKeys: () => any(g => Reflect.ownKeys(g), () => far.ownKeys()),
  });
  return me;
}

// ── what a frame shows ──

// Frames that are still to load, which the load of this page waits for.
const coming = new Set();
// Those of the page itself whose turn has not come, as a script before them is still at work.
const unread = new Set();
const isBlank = s => /^about:blank([?#]|$)/i.test(s);
const isLazy = x => x.getAttribute('loading')?.toLowerCase() === 'lazy';
function frameCame(x) {
  const w = n.openFrame(x);
  if (w < 0) return;
  const own = tree().add(w, me());
  const s = x.getAttribute('srcdoc'), src = x.getAttribute('src')?.trim() ?? '';
  // Where it was when somebody was here before.
  if (own.back) { own.back = false; const p = tree().now(own); if (p.slot.key !== undefined || !isBlank(p.url)) { goFrame(x, p.url, 'traverse', '', null, -1, { to: p }); return; } }
  // An empty page is there at once, and so is its `load`.
  if (s === null && (src === '' || isBlank(src))) { if (src !== '') blankAt(w, src); if (x.hasAttribute('onload')) { coming.add(x); later(() => frameLoaded(x)); } else tellLoaded(x); return; }
  loadFrame(x);
}
// An empty page can have an address that says more, as `about:blank#a`.
function blankAt(w, to) { if (/[?#]/.test(to)) { tree().of(w).all[0].url = to; n.tellFrame(w, 'saysAt', to); } }
const saysAt = to => { n.setAddress(to); };
// Who the page that comes is told of, and by what policy: the pair a `ref` is.
function refersTo() { return n.referring(); }
// What that comes to at `to`. An empty page is told as one of the same site.
const toldAt = (who, to) => n.referrerFor(who[0], who[1], /^about:/i.test(to) ? who[0] : to);
function frameWent(x) { x[HUSH] = false; const w = n.frameOf(x); comesNow(x); coming.delete(x); x[GOES] = (x[GOES] ?? 0) + 1; if (w >= 0) { n.closeFrame(w); tree().drop(w); goesFar.delete(w); } later(atEnd); }
function loadFrame(x) {
  const src = x.getAttribute('src')?.trim() ?? '';
  const to = x.hasAttribute('srcdoc') ? 'about:srcdoc' : src === '' ? 'about:blank' : address(src) ?? 'about:blank';
  if (!isLazy(x) || isBlank(to) || n.isBarred('allow-scripts')) { turnFrame(x, to); return; }
  // One with `loading="lazy"` waits until it is near the window, as pictures do.
  comesNow(x);
  farOff.set(x, to);
  nearby ??= new IntersectionObserver(l => { for (const e of l) if (e.isIntersecting) comesNear(e.target); }, { rootMargin: '1250px', scrollMargin: '1250px' });
  nearby.observe(x);
}
const farOff = new Map();
let nearby = null;
function comesNow(x) { const to = farOff.get(x); if (to !== undefined) { farOff.delete(x); nearby.unobserve(x); } return to; }
function comesNear(x) { const to = comesNow(x); if (to !== undefined && n.here(x)) turnFrame(x, to); }
// The page in it hears of that, when it is of the same site.
function turnFrame(x, to) { const w = n.frameOf(x), how = frameHow(x, to); if (w >= 0 && !tree().of(w)?.blank && n.isAwake(w) && n.isNear(w) && !/^javascript:/i.test(to)) n.tellFrame(w, 'goTo', to, how === 'replace', { from: n.thisFrame(), ref: toldBy(x) ?? refersTo(), sure: true }); else goFrame(x, to, how); }
// A page that was not all there yet, or that comes once more, leaves no place behind.
const frameHow = (x, to) => { const w = tree().of(n.frameOf(x)); return coming.has(x) || !w || w.blank || tree().now(w).url === to ? 'replace' : 'get'; };
// What holds a window: its `<iframe>`, or for one that a script opened a record with its number, which the page itself has.
const WIN = S.win ??= Symbol();
const holderOf = x => typeof x === 'number' ? S.pops?.get(x) ?? { [WIN]: x } : x, winOf = x => x[WIN] ?? n.frameOf(x);
// The page in frame `x` goes to another address. `from` is the window that wants it, whose origin an empty page has. `o` may have `to`, the place it goes back to, `ref`, what
// `document.referrer` is to say, and `instead`, when something that is sent leaves no place behind.
function goFrame(x, to, how = 'get', body = '', kind = null, from = -1, o = null) {
  comesNow(x);
  const own = x[WIN] === undefined, w = winOf(x), me = tree().of(w);
  if (!me) return;
  x[HUSH] = false;
  if (how !== 'traverse' && how !== 'reload') how = how === 'replace' || me.blank || o?.instead ? 'replace' : 'push';
  let turn = x[GOES] = (x[GOES] ?? 0) + 1; const still = () => x[GOES] === turn && winOf(x) >= 0 && tree().of(winOf(x)) === me;
  if (/^javascript:/i.test(to)) { later(() => { if (still()) { const s = n.tellFrame(winOf(x), 'runAddress', to); if (typeof s === 'string') fillFrame(x, s, tree().now(me).url, from, 'replace', o); else if (own && (!loaded || turn === 1)) frameLoaded(x); } }); return; }
  // Nobody is here to be asked, so it goes on whatever the page says.
  if (n.heard('beforeunload')) { if (tree().asks(me)) n.say('warn', 'the page wants somebody to be asked before it goes (`beforeunload`)'); if (!still()) return; }
  if (own) coming.add(x);
  if (own && me.blank && /^https?:/i.test(to) && new URL(to).origin !== location.origin) goesFar.add(w);
  if (own && from < 0 && n.isInside(to)) { n.say('error', `the page \`${to}\` is not shown in an \`<iframe>\` of itself`); to = 'about:blank'; }
  const back = o?.to ?? (how === 'reload' ? tree().now(me) : null), who = o?.ref || (own && toldBy(x)) || refersTo();
  if (/^about:/i.test(to)) { later(() => { if (still()) fillFrame(x, /^about:srcdoc/i.test(to) ? back?.doc.markup ?? (own ? x.getAttribute('srcdoc') : null) ?? '' : '', to, from, how, o); }); return; }
  const done = (status, headers, got, url) => {
    if (!still()) return;
    url ||= to; if (to.includes('#') && !url.includes('#')) url += to.slice(to.indexOf('#'));
    // Nothing to show, or a file to keep: the page stays.
    if (status === 204 || status === 205 || /^content-disposition:\s*attachment/im.test(headers ?? '')) { if (status > 205 || status < 204) n.go(url, 'download', ''); if (own) { coming.delete(x); later(atEnd); } return; }
    if (status === 0) n.say('error', `the page \`${to}\` ${own ? 'of an `<iframe>`' : 'of a window'} did not come`);
    const type = typeOf(headers, url);
    const [text, set] = status === 0 ? [''] : markupOf(headers, got, url);
    fillFrame(x, text, status === 0 ? to : url, from, how, status === 0 ? { ...o, ref: who } : { ...o, ref: who, set, type: type || undefined, policy: [...(headers ?? '').matchAll(/^referrer-policy:(.*)$/gim)].map(m => m[1]).join(',') });
  };
  const near = atHand(to);
  if (near) { later(() => done(...near, to)); return; }
  const id = ask(own ? 'frame' : 'page', to, how === 'push' && kind !== null || o?.post ? 'POST' : 'GET', kind ? `content-type: ${kind}` : '', typeof body === 'string' ? body === '' ? null : n.encode(body) : body, done, undefined, { referrer: who[0], policy: who[1] || 'strict-origin-when-cross-origin' });
  if (!own) n.askedBy(id, from < 0 ? 0 : from, w);
}
function fillFrame(x, markup, url, from, how, o) {
  const w = winOf(x), me = tree().of(w), turn = x[GOES], back = how === 'traverse' ? o.to : how === 'reload' ? tree().now(me) : null;
  const p = back ?? tree().place(url, tree().page(), 0);
  // What `navigation.navigate` was given for the page that comes.
  if (o?.mark !== undefined) p.mark = S.copy(o.mark);
  p.doc.type = o?.type; p.doc.policy = o?.policy;
  if (back) p.url = url;
  // The page that is there goes first. What hears of that can take the window away, or have it go elsewhere.
  const stays = me.blank && !me.solid && n.keepsWindow(w, url, from < 0 ? n.thisFrame() : from);
  if (!stays && n.isAwake(w) && !n.leaveFrame(w, { how, at: p })) return;
  if (x[GOES] !== turn || !tree().enter(me, how, p, /^about:srcdoc/i.test(url) ? markup : null)) return;
  if (n.fillFrame(w, markup, url, from < 0 ? n.thisFrame() : from, toldAt(o?.ref || refersTo(), url), stays, o?.set, p.doc.policy) || x[WIN] !== undefined) return;
  me.loads = true; files.set(x, true); soonFiles();
}
const plainly = s => s.replace(/[&<"]/g, c => ({ '&': '&amp;', '<': '&lt;', '"': '&quot;' })[c]);
// What came is a page, or a picture or text that gets one around it.
const typeOf = (headers, url) => /^content-type:\s*([^;\r\n]*)/im.exec(headers)?.[1].trim().toLowerCase() || (/\.(png|jpe?g|gif|webp|avif|bmp|svg)([?#]|$)/i.exec(url)?.[1].toLowerCase().replace(/^/, 'image/').replace(/jpg$/, 'jpeg').replace(/svg$/, 'svg+xml') ?? '');
function markupOf(headers, body, url) {
  const type = typeOf(headers, url);
  if (type.startsWith('video/') || type.startsWith('audio/')) return [`<!DOCTYPE html><body style="margin: 0"><video controls src="${plainly(url)}"></video>`, ''];
  if (type.startsWith('image/')) return [`<!DOCTYPE html><body style="margin: 0"><img src="${plainly(url)}">`, ''];
  const [text, set, strange] = n.frameText(body, /^content-type:\s*([^\r\n]*)/im.exec(headers)?.[1] ?? '', URL.parse(url)?.origin === G.location.origin);
  if (strange) n.missing(`the encoding \`${strange}\` of a page`);
  if (type === '' || type === 'text/html' || type === 'application/xhtml+xml') return [text, set];
  if (type.startsWith('text/') || /\b(json|javascript|xml)$/.test(type)) return [`<!DOCTYPE html><body><pre style="white-space: pre-wrap">${plainly(text)}</pre>`, set];
  n.missing(`\`${type}\` in an \`<iframe>\``);
  return ['', ''];
}
// What the frames themselves say to the page around them, by their element, and windows that were opened to the page itself, by their number.
function frameLoaded(x) { x = holderOf(x); if (x[WIN] !== undefined) return; coming.delete(x); if (n.frameOf(x) >= 0) tellLoaded(x); atEnd(); }
function frameGoes(x, to, how, body, kind, from, o) { goFrame(holderOf(x), to, how, body, kind, from, o); }
function frameStops(x) { x = holderOf(x); x[GOES] = (x[GOES] ?? 0) + 1; if (coming.delete(x) | (x[WIN] === undefined && files.delete(x))) later(atEnd); }
function frameFocus(x) { if (typeof x !== 'number' && focused !== x) focusOn(x, false, WAIT, true); }

// This window goes somewhere: a frame by the one around it, one that was opened by the page itself, and that by the host.
function travel(to, how, body = '', kind = null, o = null) {
  const w = n.thisFrame();
  if (w > 0) n.tellHolder(w, 'frameGoes', to, how, body, kind, o?.from ?? w, { ref: o?.ref ?? refersTo(), to: o?.to, instead: o?.instead, post: o?.post, mark: o?.mark });
  else if (w === 0) { const asks = n.heard('beforeunload') && tree().asks(me()), who = o?.ref ?? refersTo(); if (!isGone()) n.go(to, how, body, kind, 0, asks, who[0], who[1]); }
}
// Whether something is around this window.
const isInner = () => n.thisFrame() !== n.topFrame();
// Which window a `target` means: -1 for a new one.
function aimAt(name) { name = name ?? (n.based() ? document.querySelector('base[target]')?.getAttribute('target') : '') ?? ''; const k = name.toLowerCase(); return k === '' || k === '_self' ? n.thisFrame() : k === '_parent' ? n.frameAround() : k === '_top' ? n.topFrame() : k === '_blank' ? -1 : n.frameNamed(name); }
function sendWindow(w, to, instead, how = 'get', body = '', kind = null, o = null) {
  if (!maySend(w)) return;
  const near = n.isNear(w);
  if (w >= 0) { S.went ??= []; S.went[w] = (S.went[w] ?? 0) + 1; }
  if (/^javascript:/i.test(to) && !near) return;
  const more = { from: n.thisFrame(), ref: o?.ref ?? refersTo(), post: o?.post, sure: true };
  // One of the same site hears of it by itself.
  if (near) { Object.assign(more, { user: o?.user, by: o?.by, data: o?.data, body, kind }); n.tellFrame(w, 'goTo', to, instead, more); return; }
  // What a page of another site asks for is said there only when it stays the same page.
  if (/#/.test(to) && n.isAwake(w)) { n.tellFrame(w, 'goTo', to, instead, { ...more, far: true, by: null, sends: how, body, kind }); return; }
  const there = tree().of(w); more.instead = instead || !there || there.blank || tree().now(there).url === to;
  if (w === 0) n.tellFrame(0, 'travel', to, how === 'get' && instead ? 'replace' : how, body, kind, more); else n.tellHolder(w, 'frameGoes', to, how, body, kind, n.thisFrame(), more);
}
// A frame in a `sandbox` may take only itself and what is in it elsewhere, and the windows it opened.
function maySend(w) {
  if (w < 0) return false;
  if (n.isAbove(w) || !n.isBarred(w === n.topFrame() ? 'allow-top-navigation' : '') || tree().of(w)?.opener === n.thisFrame()) return true;
  n.say('error', 'a frame in a `sandbox` may not take the page around it elsewhere');
  return false;
}
function runAddress(to) { if (n.isBarred('allow-scripts')) return; try { return n.runScript('javascript:', plus(to.slice(11).replace(/\+/g, '%2B'))); } catch (e) { complain(e); } }

// ── windows that scripts open ──

// What `open` is asked for in its third text, by the steps of the standard.
function wishesIn(s) { const out = new Map(); for (const [, k, v] of s.matchAll(/([^\t\n\f\r ,=]+)(?:[\t\n\f\r ]*=[\t\n\f\r =]*([^\t\n\f\r ,=]*))?/g)) { const name = { screenx: 'left', screeny: 'top', innerwidth: 'width', innerheight: 'height' }[k.toLowerCase()] ?? k.toLowerCase(); out.set(name, (v ?? '').toLowerCase()); } return out; }
const isMeant = (l, k, usual) => { if (!l.has(k)) return usual; const v = l.get(k); return v === '' || v === 'yes' || v === 'true' || (parseInt(v) || 0) !== 0; };
const isPopup = l => { if (!l.size) return false; if (l.has('popup')) return isMeant(l, 'popup'); if (!isMeant(l, 'location', false) && !isMeant(l, 'toolbar', false)) return true; return !isMeant(l, 'menubar', false) || !isMeant(l, 'resizable', true) || !isMeant(l, 'scrollbars', false) || !isMeant(l, 'status', false); };
function openWindow(to, name, s, from) {
  if (isGone() || leavings) return null;
  let at = '';
  if (to !== '') { at = URL.parse(to, from === n.thisFrame() || !n.isNear(from) ? document.baseURI : n.tellFrame(from, 'baseNow'))?.href; if (at === undefined) bad(`\`${to}\` is not an address`, 'SyntaxError'); }
  const l = wishesIn(s), mute = isMeant(l, 'noreferrer', false), alone = mute || isMeant(l, 'noopener', false), ref = mute ? ['', 'no-referrer'] : from === n.thisFrame() || !n.isNear(from) || at === '' ? undefined : n.tellFrame(from, 'refersTo'), own = /^_(self|parent|top)$/i.test(name), w = name === '' || (alone && !own) ? -1 : aimAt(name);
  if (w >= 0) {
    if (at !== '') sendWindow(w, at, false, 'get', '', null, { user: isActing(), ref });
    if (alone) return null;
    // Who opens a window again is who opened it.
    if (w > 0 && w !== n.thisFrame()) tree().of(w).opener = n.thisFrame();
    return windowOf(w);
  }
  l.delete('noopener'); l.delete('noreferrer');
  const k = openAt(at, name, { alone, wishes: l, ref });
  return k < 0 || alone ? null : windowOf(k);
}
// A window of its own at `to`: its number, or -1 when the host sees to it, or nobody does.
function openAt(to, name, { alone = false, wishes: l = null, ref, user = false, how = 'get', body = '', kind = null } = {}) {
  if (n.isBarred('allow-popups')) { n.say('error', 'a frame in a `sandbox` without `allow-popups` opens no window'); return -1; }
  const [most, lone, unasked] = n.popups(), mine = n.thisFrame();
  if (!unasked && !user && most > 0 && !isActing()) { n.say('error', `the window for \`${to}\` is not opened, as nobody did something that asks for it`); return -1; }
  const side = (k, i) => { const v = parseInt(l?.get(k)); return v ? Math.max(100, v) : n.wholeSize()[i]; };
  const w = most > 0 && (lone || !alone) ? n.openWindow(name[0] === '_' && /^_blank$/i.test(name) ? '' : name, side('width', 0), side('height', 1), alone || !n.isBarred('allow-popups-to-escape-sandbox')) : -1;
  if (w < 0) { if (most > 0 && !alone) n.say('error', `the window for \`${to}\` is not opened here, as there are ${most} already`); const who = ref ?? refersTo(); n.go(to, how === 'post' ? how : 'open', body, kind, undefined, undefined, who[0], who[1]); return -1; }
  actedAt = -1e9;
  const it = tree().add(w, null, alone ? null : mine);
  it.popup = !!l && isPopup(l);
  // One that knows who opened it begins with what that one has kept for as long as it is open.
  if (!alone) for (const [k, m] of [...S.session ?? []]) if (k.endsWith(` ${n.topFrame()}`)) S.session.set(k.slice(0, k.lastIndexOf(' ') + 1) + w, new Map(m));
  (S.pops ??= new Map()).set(w, { [WIN]: w });
  n.go(to, 'window', name, null, w);
  if (to !== '' && !isBlank(to)) n.tellHolder(w, 'frameGoes', to, how, body, kind, mine, { ref: ref ?? refersTo(), post: how === 'post' });
  else if (to !== '') { blankAt(w, to); it.solid = true; }
  return w;
}
// All windows but the first were opened by a script.
function closeWindow(w) {
  const it = tree().of(w);
  if (w === 0) { n.go('', 'close', ''); return; }
  if (!it || it.up || it.closing) return;
  it.closing = true;
  S.later(() => { if (n.heard('beforeunload')) tree().asks(it); n.tellFrame(0, 'shutWindow', w); });
}
function shutWindow(w) { if (!n.isOpen(w)) return; const x = holderOf(w); x[GOES] = (x[GOES] ?? 0) + 1; n.go('', 'close', '', null, w); n.closeFrame(w); tree().drop(w); S.pops?.delete(w); }
const baseNow = () => document.baseURI;
S.later ??= f => { later(f); };
// The bars of a window: there is none here, but scripts ask for them to tell a popup.
let bars = null;
lazily(() => bars ??= makeBars(), 'BarProp locationbar menubar personalbar scrollbars statusbar toolbar');
// later: n refuse listed tagged make define isGone me
function makeBars() {
  class BarProp { constructor() { refuse('Illegal constructor'); } get visible() { return !isGone() && !(n.topFrame() > 0 && me().top.popup); } }
  tagged(listed(BarProp));
  const out = { BarProp }; for (const k of 'locationbar menubar personalbar scrollbars statusbar toolbar'.split(' ')) out[k] = make(BarProp.prototype);
  return out;
}

// ── writing a page ──

// The text written since `document.open`, and the scripts in it whose turn has not come. All of it is read again for every piece, and what is new
// goes behind what is there: nodes stay the same ones.
let opened = null, waits = [], runs = false, pieces = 0, docShut = false;
function openPage() {
  if (opened !== null || (state === 'loading' && !loaded)) return;
  const me = n.thisFrame();
  if (me > 0) { n.tellHolder(me, 'frameOpened'); tree().of(me).blank = false; }
  opened = ''; pieces = 0; waits = []; runs = false; loaded = false; state = 'loading';
  G[HEARS] = undefined; document[HEARS] = undefined;
  document.replaceChildren();
}
function writePage(s) {
  if (opened === null) {
    if (moduleRuns || state === 'loading' || (current && state !== 'complete')) { n.say('warn', 'what a script that came later writes with `document.write` is left out'); return; }
    openPage();
  }
  // After `document.close` only the scripts that still wait to run can add to it.
  if (docShut && !(current && n.here(current))) return;
  if (current && n.here(current)) {
    // What a script writes comes right after it.
    const text = current.textContent, end = opened.indexOf(text + '</script'), at = end < 0 ? opened.length : (opened.indexOf('>', end + text.length) + 1 || opened.length) + (penned.get(current)?.all ?? 0);
    opened = opened.slice(0, at) + s + opened.slice(at);
    writeBehind(s);
    return;
  }
  opened += s;
  // Many small pieces are put together until something waits for them.
  if (++pieces < 20) putPage(false); else if (pieces === 20) later(() => { if (opened !== null) { pieces = 0; putPage(false); } });
}
// What the script at work writes comes right after it, one piece behind the other. What is not finished yet waits for the rest, and elements that are
// still open are read again with what comes next, unless there is a script in them.
const penned = new WeakMap();
let writes = false;
function writeBehind(s) {
  const x = current ?? spot.x;
  if (!current && spot.held < 0) spot.held = n.holdBack(x);
  let w = penned.get(x);
  if (!w || !w.end.parentNode) {
    let end = x;
    // One that took itself off the page, with what it wrote, writes at the end of what was read so far.
    if (!n.here(x) && document.body) { end = document.createTextNode(''); document.body.append(end); }
    penned.set(x, w = { end, text: '', full: '', put: [], placed: [], scripts: false, inBody: false, hid: -1, late: null, all: 0 });
  }
  w.text += s; w.full += s; w.all += s.length;
  readWritten(x, w, false);
}
function readWritten(x, w, all) {
  const s = all ? w.text : finished(w.text);
  if (s === '' || !w.end.parentNode) return;
  const up = w.end.parentNode, into = up.nodeType === 1 ? up : document.body, p = n.read(into, s, true, true), left = n.leftOpen(), open = !all && left > 0;
  if (all && left > 1) n.missing('an element that `document.write` leaves open for what follows');
  if (open && n.tagged(p, 'script').length) return;
  showWritten(w);
  for (const k of w.put) k.remove();
  const list = [...p.childNodes];
  if (open) w.put = list; else { w.text = w.text.slice(s.length); w.put = []; w.placed.push(...list); }
  const own = n.tagged(p, 'script');
  if (own.length) w.scripts = true;
  if (own.length && !w.late) w.late = own.find(isLate) ?? null;
  // A `<body>` ends the `<head>` as well.
  const inHead = up === document.head;
  if (inHead && /<body[\s>]/i.test(s)) { w.inBody = true; if (!document.body) n.giveBack(0); }
  if (!list.length) return hideWritten(x, w);
  // The first thing that is seen ends the `<head>`.
  const seen = inHead && w.inBody ? 0 : inHead ? list.findIndex(k => k.nodeType === 1 ? !HEADED.has(k.localName) : k.nodeType === 3 && k.data.trim() !== '') : -1;
  if (seen >= 0) { w.inBody = true; if (!document.body) n.giveBack(0); }
  const was = writes, last = w.end; writes = true;
  try {
    if (seen < 0) w.end.after(...list);
    else { if (seen > 0) w.end.after(...list.slice(0, seen)); document.body.prepend(...list.slice(seen)); }
  } finally { writes = was; }
  // Behind what a script among them wrote itself.
  let end = open ? last : list[list.length - 1];
  while (penned.get(end)?.end.parentNode && penned.get(end).end !== end) end = penned.get(end).end;
  w.end = end;
  hideWritten(x, w);
}
// What comes after a script that is still to be fetched was not read yet, and neither is what follows on the page.
function hideWritten(x, w) { const last = w.put.at(-1) ?? w.end, at = w.late && n.here(w.late) ? w.late : w.inBody && holdsUp.has(x) && n.here(last) && last !== x ? last : null; if (at) w.hid = n.holdBack(at); }
function showWritten(w) { if (w.hid >= 0) n.giveBack(w.hid); w.hid = -1; }
const HEADED = new Set(['base', 'basefont', 'bgsound', 'link', 'meta', 'noscript', 'script', 'style', 'template', 'title']);
// The scripts that were written on the page, in their order, and those that are no longer there.
let sourced = [];
const dropped = new WeakSet();
function wroteAll(x, held) {
  const w = penned.get(x);
  if (w && (w.text !== '' || w.inBody)) try { return goOn(x, w, held); } catch (e) { complain(e); }
  return null;
}
// The script has run, and what it wrote last is open or not finished: what follows on the page goes on from there.
function goOn(x, w, held) {
  const at = held < 0 ? -1 : sourced.indexOf(x);
  showWritten(w);
  // What goes in the `<body>` ends the `<head>` for all that follows, so all of it is read again.
  const whole = w.inBody && !w.scripts, from = whole ? x : w.end;
  if (at >= 0 && (whole || !w.inBody && (w.end === x || w.end.parentNode === x.parentNode))) {
    if (whole) n.giveBack(held);
    for (const k of whole ? [...w.placed, ...w.put] : w.put) k.remove();
    w.put = [];
    const gone = n.writeOn(from, x, at, whole ? w.full : w.text, held);
    if (gone[0] !== x) { for (const k of gone) dropped.add(k); penned.delete(x); return from; }
  }
  if (whole && at >= 0) { w.text = w.full; w.end = x; }
  if (w.text !== '') readWritten(x, w, true);
  return null;
}
// A tag or a script that is not finished yet waits for the rest.
function finished(s) {
  const k = s.lastIndexOf('<'); if (k >= 0 && !s.includes('>', k)) s = s.slice(0, k);
  const i = s.search(/<script\b(?![\s\S]*<\/script)/i);
  return i >= 0 ? s.slice(0, i) : s;
}
// The scripts in the text that was written wait for their turn; one that a script makes does not.
const parsed = new WeakSet();
function putPage(all) {
  const p = n.page(all ? opened : finished(opened), true);
  for (const x of n.tagged(p, 'script')) { n.setRan(x, false); parsed.add(x); }
  grow(document, p);
}
function grow(at, p) {
  const have = [...n.kids(at)], next = [...n.kids(p)];
  let i = 0;
  while (i < next.length && i < have.length && have[i].nodeType === next[i].nodeType && have[i].nodeName === next[i].nodeName) {
    const a = have[i], b = next[i++];
    if (a.nodeType === 3 && a.data !== b.data && b.data.startsWith(a.data)) a.data = b.data;
    else if (a.nodeType === 1 && a.localName !== 'iframe' && (a.localName !== 'script' || !n.ran(a))) { for (const k of b.getAttributeNames()) if (!a.hasAttribute(k) && at === document) a.setAttribute(k, b.getAttribute(k)); grow(a, b); }
    else if (a.nodeType === 8 && b.nodeType === 8) a.data = b.data;
    if (next[i]?.nodeType === 8 && have[i] && have[i].nodeType !== 8) { at.insertBefore(next[i], have[i]); have.splice(i, 0, next[i]); }
  }
  for (; i < next.length; i++) at.appendChild(next[i]);
}
function runWaiting() {
  if (runs) return;
  const x = waits.shift();
  if (!x) { if (docShut) { docShut = false; opened = null; endPage(); } return; }
  runs = true;
  start(x, () => { runs = false; runWaiting(); });
}
function closePage() { if (opened === null || docShut) return; putPage(true); docShut = true; runWaiting(); }
function endPage() { setState('interactive'); fire(document, 'DOMContentLoaded', { bubbles: true }); later(atEnd); }
function frameOpened(x) { x = holderOf(x); if (x[WIN] !== undefined) return; if (x[TOLD]) x[HUSH] = true; x[GOES] = (x[GOES] ?? 0) + 1; coming.add(x); }

// ── messages ──

const seenOrigin = s => s === 'file://' ? 'null' : s;
// The origin a message is meant for; `null` for anyone.
function meantFor(to, from) { to = to === undefined ? '/' : String(to); if (to === '*') return null; if (to === '/') return n.origin(from); const u = URL.parse(to); if (!u) bad(`\`${to}\` is no origin`, 'SyntaxError'); return u.protocol === 'file:' ? 'file://' : u.origin; }
function post(w, [v, o, moved], from) {
  const some = o !== null && typeof o === 'object';
  if (some ? o.transfer === null : moved === null) refuse('`transfer` is no list');
  // It is copied by the window that gets it, so that what comes out is of its own classes.
  if (n.isOpen(w)) n.tellFrame(w, 'message', v, meantFor(some ? o.targetOrigin : o === undefined && arguments[1].length < 2 ? undefined : o, from), some ? o.transfer : moved, from); else copied(v, moved);
}
function message(v, to, moved, from) {
  const [data, ports] = copied(v, moved), origin = seenOrigin(n.origin(from)), source = windowOf(from);
  later(() => { if (to !== null && to !== n.origin()) { n.say('warn', `a message for \`${to}\` did not go to a window of \`${n.origin()}\``); return; } deliver(G, data, { origin, source, ports }); });
}
// `undefined` stays what it is.
function deliver(x, data, o) { const ev = trust(new kinds.MessageEvent('message', o)); ev[OF].data = data; send(x, ev); }
// What can be handed over, and when.
const HANDED = { MessagePort: x => !!x[OF], ArrayBuffer: x => !x.detached, ImageBitmap: x => !!x[OF], OffscreenCanvas: x => !x[OF]?.kind };
// A copy of `v`, the ports that go along, and all that does but for buffers.
function copied(v, moved) {
  const list = moved === undefined || moved === null ? [] : [...moved], went = new Map();
  if (new Set(list).size !== list.length) bad('something is handed over twice', 'DataCloneError');
  for (const x of list) if (x === null || typeof x !== 'object') refuse('only objects can be handed over'); else if (HANDED[kindIn(x)]?.(x) !== true) bad('this cannot be handed over', 'DataCloneError');
  for (const x of list) if (kindIn(x) !== 'ArrayBuffer') went.set(x, null);
  const data = cloned(v, went);
  for (const x of list) if (kindIn(x) === 'ArrayBuffer' && !x.detached) x.transfer();
  const all = list.filter(x => went.has(x)).map(x => went.get(x) ?? cloned(x, new Map([[x, null]])));
  return [data, Object.freeze(all.filter(x => kindIn(x) === 'MessagePort')), all];
}

// ── keys ──

// Keys go to this window from now on, and the frames it is in have the focus in theirs.
function takeKeys() {
  const me = n.thisFrame(), was = n.takeKeys();
  if (was === me || me < 0) return;
  if (was >= 0) n.tellFrame(was, 'keysWent');
  for (let w = me; w !== n.topFrame(w); w = n.frameAround(w)) n.tellHolder(w, 'frameFocus');
  fire(G, 'focus');
}
function keysWent() { fire(G, 'blur'); }
// This window goes: `o` says which page comes instead (`how`, and `at`, its place), or is `true` when it closes. While it hears of that nothing sets off.
let leavings = 0, unseen = false;
function leave(o) {
  leavings++;
  try {
    if (o !== true && S.tree && me()) { const here = at(); here.doc.mute = toldAt(refersTo(), n.address()) === '' && /^http/.test(here.url); here.scroll = [n.scrollX(), n.scrollY()]; if (n.heard('pageswap') && o) fire(G, 'pageswap', { activation: inNav().swaps(o.how, o.at) }, kinds.PageSwapEvent); }
    if (isGone()) return;
    fire(G, 'pagehide', { bubbles: true, cancelable: true, persisted: false, bubbles: true, cancelable: true }, kinds.PageTransitionEvent);
    if (isGone()) return;
    if (!unseen) { unseen = true; fire(document, 'visibilitychange', { bubbles: true }); }
    fire(G, 'unload');
  } finally { leavings--; if (nav && o === true) nav.detached(); }
  if (isGone()) return;
  databases?.letGo(); keepers?.letGo();
  for (const x of n.tagged(document, 'iframe')) { const w = n.frameOf(x); if (w >= 0) n.closeFrame(w); }
  timers = []; first = 0; frames = []; idle = []; soon = []; lookers.clear();
}
// Whether the page wants somebody to be asked before it goes. That counts only once somebody did something on it.
function beforeLeave() {
  leavings++;
  try { const ev = trust(new kinds.BeforeUnloadEvent('beforeunload', { cancelable: true })); send(G, ev, false); return hasActed() && (ev.defaultPrevented || ev.returnValue !== ''); } finally { leavings--; }
}
const mayLeave = () => !n.heard('beforeunload') || !tree().asks(me());
function farewell() { if (S.tree || n.frames().length || ['pagehide', 'unload', 'visibilitychange', 'pageswap'].some(k => n.heard(k))) leave(null); }
// Tab at the end of what is in a frame goes on in the page around it.
function tabOn(x, back) { focused = x; takeKeys(); nextFocus(back); }
function tabIn(back) { takeKeys(); if (focused) focusOn(null, true); nextFocus(back); }
const ofFrame = (name, get, set) => define(G, name, { get, set: set ?? function (v) { define(G, name, { value: v, writable: true, configurable: true, enumerable: true }); }, enumerable: true, configurable: true });
function hangFrames() {
  ofFrame('length', () => n.frames().length); ofFrame('parent', () => windowOf(n.frameAround()));
  define(G, 'top', { get: () => n.thisFrame() < 0 ? null : windowOf(n.topFrame()), enumerable: true, configurable: true });
  const by = () => isOuter() || isGone() ? null : openerOf(n.thisFrame());
  S.calls.get(G).opener = by;
  ofFrame('opener', function () { const w = callsOf(this); return w ? w.opener() : by(); }, v => { if (v === null) { if (!isGone() && !isOuter()) me().opener = null; } else define(G, 'opener', { value: v, writable: true, configurable: true, enumerable: true }); });
  ofFrame('frameElement', () => n.frameHolder()); ofFrame('closed', () => isGone() || (mine?.closing ?? false), () => {}); ofFrame('name', () => isGone() ? '' : n.frameName(), v => { v = String(v); if (!isGone()) n.frameName(null, v); });
}
