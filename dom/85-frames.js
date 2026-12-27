// ── windows in frames ──

// Windows go by numbers, 0 is that of the page itself. `live_frames.blood` tells what each of them has to itself.
const GOES = hidden('goes');
const isWindow = x => x !== null && typeof x === 'object' && (x === G || outsides.has(x) || n.isWindow(x));

// What scripts here see of window `w`: the window itself, or when it is of another origin only what anybody may use of it.
function windowOf(w) {
  if (w < 0) return null;
  if (n.isNear(w)) return n.frameWindow(w);
  for (const [x, k] of outsides) if (k === w) return x;
  const x = outside(w);
  outsides.set(x, w);
  return x;
}
const outsides = new Map();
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
    get window() { return me; }, get self() { return me; }, get frames() { return me; }, get location() { return at; }, set location(v) { to(v); }, get closed() { return !n.isOpen(w); }, get length() { return n.frames(w).length; },
    get top() { return n.isOpen(w) ? windowOf(0) : null; }, get parent() { return windowOf(n.frameAround(w)); }, opener: null, close() {}, focus() {}, blur() {}, postMessage(...list) { if (!list.length) refuse('`postMessage` takes a message'); post(w, list, n.thisFrame()); },
  };
  const kid = k => { const l = n.frames(w); return typeof k !== 'string' ? undefined : /^\d+$/.test(k) ? l[k] : l.find(x => n.frameName(x) === k && k !== ''); };
  const me = new Proxy(own, {
    ...stays(shut),
    get(o, k) { if (FOR_ALL.includes(k)) return o[k]; const x = kid(k); return x !== undefined ? windowOf(x) : quiet(k) ? undefined : shut(); },
    set(o, k, v) { if (k !== 'location') shut(); to(v); return true; },
    has: (o, k) => FOR_ALL.includes(k) || quiet(k) || kid(k) !== undefined || shut(),
    getOwnPropertyDescriptor(o, k) { const x = kid(k); return x !== undefined && !FOR_ALL.includes(k) ? { value: windowOf(x), writable: false, enumerable: false, configurable: true } : listOf(o, k); },
    ownKeys: () => [...n.frames(w).keys()].map(String).concat(FOR_ALL, 'then', Symbol.toStringTag, Symbol.hasInstance, Symbol.isConcatSpreadable),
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
  if (n.openFrame(x) < 0) return;
  const s = x.getAttribute('srcdoc'), src = x.getAttribute('src')?.trim() ?? '';
  // An empty page is there at once, and so is its `load`.
  if (s === null && (src === '' || isBlank(src))) { if (x.hasAttribute('onload')) { coming.add(x); later(() => frameLoaded(x)); } else fire(x, 'load'); return; }
  loadFrame(x);
}
function frameWent(x) { comesNow(x); coming.delete(x); x[GOES] = (x[GOES] ?? 0) + 1; n.closeFrame(x); later(atEnd); }
function loadFrame(x) {
  const src = x.getAttribute('src')?.trim() ?? '';
  const to = x.hasAttribute('srcdoc') ? 'about:srcdoc' : src === '' ? 'about:blank' : address(src) ?? 'about:blank';
  if (!isLazy(x) || isBlank(to) || n.isBarred('allow-scripts')) { goFrame(x, to); return; }
  // One with `loading="lazy"` waits until it is near the window, as pictures do.
  comesNow(x);
  farOff.set(x, to);
  nearby ??= new IntersectionObserver(l => { for (const e of l) if (e.isIntersecting) comesNear(e.target); }, { rootMargin: '1250px', scrollMargin: '1250px' });
  nearby.observe(x);
}
const farOff = new Map();
let nearby = null;
function comesNow(x) { const to = farOff.get(x); if (to !== undefined) { farOff.delete(x); nearby.unobserve(x); } return to; }
function comesNear(x) { const to = comesNow(x); if (to !== undefined && x.isConnected) goFrame(x, to); }
// The page in frame `x` goes to another address. `from` is the window that wants it, whose origin an empty page has.
function goFrame(x, to, how = 'get', body = '', kind = null, from = -1) {
  comesNow(x);
  const turn = x[GOES] = (x[GOES] ?? 0) + 1, still = () => x[GOES] === turn && n.frameOf(x) >= 0;
  if (/^javascript:/i.test(to)) { later(() => { if (still()) { const s = n.tellFrame(n.frameOf(x), 'runAddress', to); if (typeof s === 'string') fillFrame(x, s, 'about:blank', from); else if (!loaded) frameLoaded(x); } }); return; }
  coming.add(x);
  if (from < 0 && n.isInside(to)) { n.say('error', `the page \`${to}\` is not shown in an \`<iframe>\` of itself`); to = 'about:blank'; }
  if (/^about:/i.test(to)) { later(() => { if (still()) fillFrame(x, /^about:srcdoc/i.test(to) ? x.getAttribute('srcdoc') ?? '' : '', to, from); }); return; }
  const done = (status, headers, got, url) => { if (!still()) return; url ||= to; if (to.includes('#') && !url.includes('#')) url += to.slice(to.indexOf('#')); if (status === 0) n.say('error', `the page \`${to}\` of an \`<iframe>\` did not come`); fillFrame(x, status === 0 ? '' : markupOf(headers, got, url), status === 0 ? to : url, from); };
  const near = atHand(to);
  if (near) { later(() => done(...near, to)); return; }
  ask('frame', to, how === 'post' ? 'POST' : 'GET', kind ? `content-type: ${kind}` : '', typeof body === 'string' ? body === '' ? null : n.encode(body) : body, done);
}
function fillFrame(x, markup, url, from) { if (n.fillFrame(x, markup, url, from)) return; files.set(x, true); soonFiles(); }
const plainly = s => s.replace(/[&<"]/g, c => ({ '&': '&amp;', '<': '&lt;', '"': '&quot;' })[c]);
// What came is a page, or a picture or text that gets one around it.
function markupOf(headers, body, url) {
  const type = /^content-type:\s*([^;\r\n]*)/im.exec(headers)?.[1].trim().toLowerCase() ?? '';
  if (type.startsWith('image/') || (type === '' && /\.(png|jpe?g|gif|webp|avif|bmp|svg)([?#]|$)/i.test(url))) return `<!DOCTYPE html><body style="margin: 0"><img src="${plainly(url)}">`;
  const text = new TextDecoder().decode(body);
  if (type === '' || type === 'text/html' || type === 'application/xhtml+xml') return text;
  if (type.startsWith('text/') || /\b(json|javascript|xml)$/.test(type)) return `<!DOCTYPE html><body><pre style="white-space: pre-wrap">${plainly(text)}</pre>`;
  n.missing(`\`${type}\` in an \`<iframe>\``);
  return '';
}
// What the frames themselves say to the page around them, by their element.
function frameLoaded(x) { coming.delete(x); if (n.frameOf(x) >= 0) fire(x, 'load'); atEnd(); }
function frameGoes(x, to, how, body, kind, from) { goFrame(x, how === 'reload' && /^about:srcdoc/i.test(to) ? 'about:srcdoc' : to, how, body, kind, from); }
function frameFocus(x) { if (focused !== x) focusOn(x, false, WAIT, true); }

// This window goes somewhere: a frame by the one around it, the page itself by the host.
function travel(to, how, body = '', kind = null) { const w = n.thisFrame(); if (w === 0) n.go(to, how, body, kind); else if (w > 0) n.tellHolder(w, 'frameGoes', to, how, body, kind, w); }
// Which window a `target` means: -1 for a new one.
function aimAt(name) { name = name ?? (n.based() ? document.querySelector('base[target]')?.getAttribute('target') : '') ?? ''; const k = name.toLowerCase(); return k === '' || k === '_self' ? n.thisFrame() : k === '_parent' ? n.frameAround() : k === '_top' ? 0 : k[0] === '_' ? -1 : n.frameNamed(name); }
function sendWindow(w, to, instead) {
  if (!maySend(w)) return;
  if (/^javascript:/i.test(to) && !n.isNear(w)) return;
  if (w === 0) n.tellFrame(0, 'goTo', to, instead); else if (w > 0) { if (to.includes('#') && n.isNear(w)) n.tellFrame(w, 'goTo', to, instead); else n.tellHolder(w, 'frameGoes', to, instead ? 'replace' : 'get', '', null, n.thisFrame()); }
}
// A frame in a `sandbox` may take only itself and what is in it elsewhere.
function maySend(w) {
  if (n.isAbove(w) || !n.isBarred(w === 0 ? 'allow-top-navigation' : '')) return true;
  n.say('error', 'a frame in a `sandbox` may not take the page around it elsewhere');
  return false;
}
function runAddress(to) { if (n.isBarred('allow-scripts')) return; try { return n.runScript('javascript:', plus(to.slice(11).replace(/\+/g, '%2B'))); } catch (e) { complain(e); } }

// ── writing a page ──

// The text written since `document.open`, and the scripts in it whose turn has not come. All of it is read again for every piece, and what is new
// goes behind what is there: nodes stay the same ones.
let opened = null, waits = [], runs = false, pieces = 0;
function openPage() {
  if (opened !== null || (state === 'loading' && !loaded)) return;
  const me = n.thisFrame();
  if (me > 0) n.tellHolder(me, 'frameOpened');
  opened = ''; pieces = 0; waits = []; runs = false; loaded = false; state = 'loading';
  G[HEARS] = undefined; document[HEARS] = undefined;
  document.replaceChildren();
}
function writePage(s) {
  if (opened === null) {
    if (current && state !== 'complete') { n.say('warn', 'what a script that came later writes with `document.write` is left out'); return; }
    openPage();
  }
  if (opened === true) return;
  if (current && current.isConnected) {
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
  const x = current;
  let w = penned.get(x);
  if (!w) penned.set(x, w = { end: x, text: '', put: [], all: 0 });
  w.text += s; w.all += s.length;
  readWritten(x, w, false);
}
function readWritten(x, w, all) {
  const s = all ? w.text : finished(w.text);
  if (s === '' || !w.end.parentNode) return;
  const up = w.end.parentNode, into = up.nodeType === 1 ? up : document.body, p = n.read(into, s, true, true), left = n.leftOpen(), open = !all && left > 0;
  if (all && left > 1) n.missing('an element that `document.write` leaves open for what follows');
  if (open && n.tagged(p, 'script').length) return;
  for (const k of w.put) k.remove();
  const list = [...p.childNodes];
  if (open) w.put = list; else { w.text = w.text.slice(s.length); w.put = []; }
  if (!list.length) return;
  // The first thing that is seen ends the `<head>`.
  const seen = up.localName === 'head' && up === document.head ? list.findIndex(k => k.nodeType === 1 ? !HEADED.has(k.localName) : k.nodeType === 3 && k.data.trim() !== '') : -1;
  if (seen >= 0 && !document.body) n.giveBack(0);
  const was = writes, last = w.end; writes = true;
  try {
    if (seen < 0) w.end.after(...list);
    else { if (seen > 0) w.end.after(...list.slice(0, seen)); document.body.prepend(...list.slice(seen)); }
  } finally { writes = was; }
  // Behind what a script among them wrote itself.
  let end = open ? last : list[list.length - 1];
  while (penned.get(end)?.end.parentNode && penned.get(end).end !== end) end = penned.get(end).end;
  w.end = end;
}
const HEADED = new Set(['base', 'basefont', 'bgsound', 'link', 'meta', 'noscript', 'script', 'style', 'template', 'title']);
// A tag or a script that is not finished yet waits for the rest.
function finished(s) {
  const k = s.lastIndexOf('<'); if (k >= 0 && !s.includes('>', k)) s = s.slice(0, k);
  const i = s.search(/<script\b(?![\s\S]*<\/script)/i);
  return i >= 0 ? s.slice(0, i) : s;
}
function putPage(all) {
  const p = n.page(all ? opened : finished(opened), true);
  for (const x of n.tagged(p, 'script')) n.setRan(x, false);
  grow(document, p);
}
function grow(at, p) {
  const have = [...n.kids(at)], next = [...n.kids(p)];
  let i = 0;
  while (i < next.length && i < have.length && have[i].nodeType === next[i].nodeType && have[i].nodeName === next[i].nodeName) {
    const a = have[i], b = next[i++];
    if (a.nodeType === 3 && a.data !== b.data && b.data.startsWith(a.data)) a.data = b.data;
    else if (a.nodeType === 1 && a.localName !== 'iframe' && (a.localName !== 'script' || !n.ran(a))) { for (const k of b.getAttributeNames()) if (!a.hasAttribute(k) && at === document) a.setAttribute(k, b.getAttribute(k)); grow(a, b); }
  }
  for (; i < next.length; i++) at.appendChild(next[i]);
}
function runWaiting() {
  if (runs) return;
  const x = waits.shift();
  if (!x) { if (opened === true) { opened = null; endPage(); } return; }
  runs = true;
  start(x, () => { runs = false; runWaiting(); });
}
function closePage() { if (opened === null || opened === true) return; putPage(true); opened = true; runWaiting(); }
function endPage() { setState('interactive'); fire(document, 'DOMContentLoaded', { bubbles: true }); later(atEnd); }
function frameOpened(x) { x[GOES] = (x[GOES] ?? 0) + 1; coming.add(x); }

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
  for (let w = me; w > 0; w = n.frameAround(w)) n.tellHolder(w, 'frameFocus');
  fire(G, 'focus');
}
function keysWent() { fire(G, 'blur'); }
function leave() { fire(G, 'pagehide', { persisted: false }, kinds.PageTransitionEvent); if (n.thisFrame() < 0) return; fire(G, 'unload'); databases?.letGo(); keepers?.letGo(); for (const x of n.tagged(document, 'iframe')) n.closeFrame(x); timers = []; frames = []; idle = []; soon = []; lookers.clear(); }
// Tab at the end of what is in a frame goes on in the page around it.
function tabOn(x, back) { focused = x; takeKeys(); nextFocus(back); }
function tabIn(back) { takeKeys(); if (focused) focusOn(null, true); nextFocus(back); }
const ofFrame = (name, get, set) => define(G, name, { get, set: set ?? function (v) { define(G, name, { value: v, writable: true, configurable: true, enumerable: true }); }, enumerable: true, configurable: true });
function hangFrames() {
  ofFrame('length', () => n.frames().length); ofFrame('parent', () => windowOf(n.frameAround()));
  define(G, 'top', { get: () => n.thisFrame() < 0 ? null : windowOf(0), enumerable: true, configurable: true });
  ofFrame('frameElement', () => n.frameHolder()); ofFrame('closed', () => n.thisFrame() < 0, () => {}); ofFrame('name', () => n.frameName(), v => { n.frameName(null, String(v)); });
}
