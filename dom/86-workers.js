// ── workers ──

// A worker is a window without a page around it: it has a realm of its own, runs on the clock of the page, and all that belongs to a window is
// taken away again before its script starts. Who hired it keeps `h`, which both sides have in hand; what is called on it runs where it was made.
//
// `importScripts` has to answer at once, and files come from the host in their own time. So what a script names there is fetched before it runs. When it
// asks for something else before it has run to its end, it is let go, and starts anew once that file is there: nobody has heard anything of it by
// then, as what it sends waits for that end.
const MOST_TRIES = 50;
function hire(to, kind, name, heard, shared = false) {
  const h = { to, kind, name, shared, w: -1, got: new Map(), list: [], open: 0, tries: 0, ready: false, dead: false,
    // What comes from the worker.
    said(data, _, moved) { const x = copied(data, moved); later(() => { if (!h.dead) heard.said(...x); }); },
    // `say` puts it on the console, when nobody takes care of it.
    failed(o, say) { later(() => { if (!h.dead) heard.failed(o, say); }); },
    isReady() { h.ready = true; for (const [what, x] of h.list.splice(0)) n.tellFrame(h.w, what, ...x); },
    wants(key, ...how) { later(() => { if (h.dead) return; dismiss(h); h.tries++; fetchFor(h, key, ...how); }); },
    isOver() { later(() => letGo(h)); },
  };
  h.broken = () => { h.dead = true; heard.broken(); };
  const u = new URL(to), far = u.protocol !== 'blob:' && u.protocol !== 'data:' && n.origin() !== (u.protocol === 'file:' ? 'file://' : u.origin);
  if (far) { n.say('error', `the worker \`${to}\` is of another site`); later(h.broken); } else fetchFor(h, to);
  return h;
}
function letGo(h) { h.dead = true; h.list = []; dismiss(h); }
// What it had locked or was changing in a database is let go first.
function dismiss(h) { if (h.w >= 0) { n.tellFrame(h.w, 'over'); n.closeWorker(h.w); } h.w = -1; }
function fetchFor(h, key, kind = 'script', url = key, method = 'GET', sent = '', data = null) {
  h.open++;
  const done = (status, headers, body, at, words) => { h.open--; if (h.dead) return; h.got.set(key, { status, words, headers, type: headerIn(headers, 'content-type'), body, url: at, read: kind !== 'script' }); if (!h.open) startWorker(h); }, near = atHand(url);
  // What the worker asks for itself says that it is the one asking.
  if (near) later(() => done(...near)); else ask(kind, url, method, sent, data, done, undefined, key === h.to ? undefined : { referrer: h.to });
}
const isGood = x => x.status !== 0 && x.status < 400;
const isCode = (url, x) => /^https?:/.test(url) ? JS.test(x.type.split(';')[0].trim().toLowerCase()) : !/^(audio|image|video)\/|^text\/csv/i.test(x.type);
const scriptOf = x => x.code ??= new TextDecoder().decode(x.body);
function startWorker(h) {
  const x = h.got.get(h.to);
  if (!isGood(x) || !isCode(h.to, x)) { h.broken(); return; }
  if (h.kind === 'classic') for (const [url, y] of [...h.got]) {
    if (y.read || !isGood(y)) continue;
    y.read = true;
    for (const [, list] of scriptOf(y).matchAll(/\bimportScripts\s*\(([^()]*)\)/g)) for (const [, , name] of list.matchAll(/(["'`])((?:(?!\1)[^\\\n$])*)\1/g)) { const to = URL.parse(name, h.to)?.href; if (to && !h.got.has(to) && !atHand(to)) fetchFor(h, to); }
  }
  if (h.open) return;
  h.w = n.openWorker(h.to);
  if (h.w < 0) h.broken(); else n.tellFrame(h.w, 'workFor', h);
}
function sendWorker(h, what, x) { if (h.dead) return; if (h.ready) n.tellFrame(h.w, what, ...x); else h.list.push([what, x]); }
function workerKind(o) { const k = o?.type === undefined ? 'classic' : String(o.type); if (k !== 'classic' && k !== 'module') refuse(`\`${k}\` is no kind of worker`); return k; }
function workerAt(url) { const to = address(String(url)); if (to === null) bad(`\`${url}\` is not an address`, 'SyntaxError'); return to; }

class Worker extends EventTarget {
  constructor(url, o) {
    need(arguments.length, 1);
    opts(o);
    super();
    this[OF] = hire(workerAt(url), workerKind(o), String(o?.name ?? ''), {
      said: (data, ports) => { deliver(this, data, { ports }); },
      // From a worker in a worker it goes on to whoever hired that one.
      failed: (o, say) => { const ev = trust(new ErrorEvent('error', { ...o, error: null, cancelable: true })); send(this, ev); if (!ev.defaultPrevented) { if (hired) hired.failed(o, say); else say(); } },
      broken: () => { fire(this, 'error', { cancelable: true }); },
    });
  }
  postMessage(v, o) { need(arguments.length, 1); sendWorker(this[OF], 'heard', copied(v, movedIn(o))); }
  terminate() { letGo(this[OF]); }
}
handlers(Worker.prototype, 'message messageerror error');
const movedIn = o => o === null || typeof o !== 'object' ? undefined : typeof o[Symbol.iterator] === 'function' ? o : o.transfer;

class SharedWorker extends EventTarget {
  constructor(url, o) {
    need(arguments.length, 1);
    super();
    const some = o !== null && typeof o === 'object', to = workerAt(url), c = new MessageChannel();
    this[OF] = c.port1;
    n.tellFrame(0, 'shareWorker', to, workerKind(some ? o : undefined), String((some ? o.name : o) ?? ''), n.origin(), c.port2, () => { later(() => { fire(this, 'error', { cancelable: true }); }); });
  }
  get port() { return this[OF]; }
}
handlers(SharedWorker.prototype, 'error');
// The page itself hires those that are shared, and has them for as long as it is there.
const shares = new Map();
function shareWorker(to, kind, name, origin, port, broken) {
  const key = [origin, to, name].join('\n');
  let h = shares.get(key);
  if (!h || h.dead) { const users = []; h = hire(to, kind, name, { said() {}, failed(_, say) { say(); }, broken() { for (const f of users) f(); } }, true); h.users = users; shares.set(key, h); }
  if (h.kind !== kind) { broken(); return; }
  h.users.push(broken);
  sendWorker(h, 'joined', [copied(null, [port])[1]]);
}

// ── in a worker ──

// Who hired this window, when it is a worker; what it sends before its script has run to the end; and whether it has closed itself.
let hired = null, held = null, leaving = false;
function workFor(h) {
  hired = h; held = [];
  // What the server of its script said of who it tells.
  const said = [...(h.got.get(h.to).headers ?? '').matchAll(/^referrer-policy:(.*)$/gim)].map(m => m[1]).join(',');
  if (said) n.setReferrerPolicy(said, false);
  workerMaker()(h);
  later(() => {
    const src = scriptOf(h.got.get(h.to));
    if (h.kind === 'module') { try { n.addModule(h.to, src); } catch (e) { h.broken(); return; } runModule(h.to, ok => { if (ok === null) h.broken(); else workerReady(); }); return; }
    S.busy++;
    try { n.runScript(h.to, src); } catch (e) {
      // One that cannot be read never was a worker.
      if (e instanceof SyntaxError && !isScript(src)) { n.report(e); h.broken(); return; }
      complain(e);
    } finally { S.busy--; checkpoint(); }
    workerReady();
  });
}
function isScript(src) { try { madeFrom('', src); return true; } catch (_) { return false; } }
function workerReady() { const l = held; held = null; if (!l) return; for (const x of l) hired.said(...x); hired.isReady(); if (leaving) hired.isOver(); }
function heard(v, _, moved) { const [data, ports] = copied(v, moved); later(() => { deliver(G, data, { ports }); }); }
function joined(moved) { const ports = copied(null, moved)[1]; later(() => { fire(G, 'connect', { data: '', ports, source: ports[0] }, kinds.MessageEvent); }); }
function bringScripts(list) {
  if (hired.kind === 'module') refuse('a module has `import` for this');
  const h = hired, urls = list.map(s => address(String(s)) ?? bad(`\`${s}\` is not an address`, 'SyntaxError'));
  for (const url of urls) {
    let x = h.got.get(url);
    if (!x) { const near = atHand(url); if (near) x = { status: near[0], type: /^content-type: (.*)/.exec(near[1])?.[1] ?? '', body: near[2] }; }
    if (!x) x = wanted('`importScripts` of a file its script does not name', url);
    if (!x || !isGood(x) || (x.type !== '' && !isCode('http://', x))) bad(`the script \`${url}\` did not come`, 'NetworkError');
    n.runScript(url, scriptOf(x));
  }
}
// What a script waits for, by its key; nothing when it has run to its end already.
function wanted(what, key, ...how) {
  const h = hired, x = h.got.get(key);
  if (x) return x;
  if (held && h.tries < MOST_TRIES) { h.wants(key, ...how); n.halt(); }
  n.missing(`${what}, once a worker has started,`);
}
// The same thing asked for twice is fetched twice.
let asks = 0;
function atOnce(...how) { return wanted('an `XMLHttpRequest` that is waited for', `${++asks} ${how[0]}`, 'fetch', ...how); }
// Takes away what only a window has, and gives what only a worker has.
// later: n G shown define tagged handlers make EventTarget navigator URL refuse bringScripts shutWorker sendUp lazily inLines fontSet setOn
function workerMaker() {
  return h => {
  const gone = /^(HTML|SVG|CSS|MathML|XPath|XML(Doc|Ser)|on|inner|outer|screen|scroll|page|DOM(Impl|Par|Tok|StringM)|(Mouse|Pointer|Wheel|Drag|Keyboard|Input|Focus|Composition|Text|Touch|UI|PopState|HashChange|PageTransition|BeforeUnload|Submit|FormData|Toggle|Command|Storage|Transition|Animation|AnimationPlayback|MediaQueryList|Clipboard|Device\w+|ContentVis\w+|Navigat\w+|Track)Event$)/;
  const more = 'MediaSession MediaMetadata CredentialsContainer Credential TouchList Plugin MimeType VideoPlaybackQuality Touch Geolocation GeolocationPositionError CookieStore CookieChangeEvent cookieStore CDATASection ProcessingInstruction NavigationPrecommitController Clipboard ClipboardItem UserActivation Node CharacterData Text Comment DocumentType DocumentFragment ShadowRoot Document Element NodeList RadioNodeList NamedNodeMap Attr Window Location History Storage Navigator NodeFilter TreeWalker NodeIterator AbstractRange StaticRange Range Selection ValidityState CaretPosition DataTransfer DataTransferItem DataTransferItemList ElementInternals CustomStateSet MediaList StyleSheet StyleSheetList CanvasRenderingContext2D WebKitCSSMatrix MediaQueryList Animation AnimationEffect AnimationTimeline DocumentTimeline ScrollTimeline ViewTimeline CSSStyleValue CSSNumericValue CSSUnitValue CSSMathValue CSSMathSum CSSMathProduct CSSMathMin CSSMathMax CSSMathNegate CSSMathInvert CSSMathClamp CSSNumericArray KeyframeEffect CustomElementRegistry MutationObserver MutationRecord ResizeObserver ResizeObserverEntry ResizeObserverSize IntersectionObserver IntersectionObserverEntry Image Option Audio WebKitMutationObserver PerformanceNavigationTiming PerformancePaintTiming PerformanceTiming PerformanceNavigation PluginArray MimeTypeArray ScreenOrientation HTMLDocument Screen SharedWorker Highlight HighlightRegistry Navigation NavigationHistoryEntry NavigationDestination NavigationTransition NavigationActivation VisualViewport event clientInformation window frames document history customElements opener status screenX screenY screenLeft screenTop devicePixelRatio requestIdleCallback cancelIdleCallback getComputedStyle matchMedia getSelection alert confirm prompt print open stop focus blur moveTo resizeTo moveBy resizeBy length parent top frameElement closed visualViewport localStorage sessionStorage navigation'.split(' ');
  for (const k of Object.getOwnPropertyNames(G)) if (gone.test(k) || more.includes(k)) delete G[k];
  lazily(inLines, 'FileReaderSync');
  if (h.shared) { delete G.requestAnimationFrame; delete G.cancelAnimationFrame; }
  const hang = (name, value) => define(G, name, { value, writable: true, configurable: true }), only = name => ({ [name]: class { constructor() { refuse('Illegal constructor'); } } })[name];
  const name = h.shared ? 'SharedWorkerGlobalScope' : 'DedicatedWorkerGlobalScope', All = only('WorkerGlobalScope'), Own = only(name), Place = only('WorkerLocation'), Nav = only('WorkerNavigator');
  Object.setPrototypeOf(All, EventTarget); Object.setPrototypeOf(All.prototype, EventTarget.prototype); Object.setPrototypeOf(Own, All); Object.setPrototypeOf(Own.prototype, All.prototype);
  handlers(All.prototype, 'error languagechange offline online rejectionhandled unhandledrejection');
  handlers(Own.prototype, h.shared ? 'connect' : 'message messageerror');
  Object.setPrototypeOf(G, Own.prototype);
  hang('WorkerGlobalScope', All); hang(name, Own); hang('WorkerLocation', Place); hang('WorkerNavigator', Nav);
  const at = new URL(h.to), place = make(Place.prototype);
  for (const k of ['href', 'origin', 'protocol', 'host', 'hostname', 'port', 'pathname', 'search', 'hash']) define(Place.prototype, k, { get() { return at[k]; }, enumerable: true, configurable: true });
  define(Place.prototype, 'toString', { value() { return at.href; }, writable: true, enumerable: true, configurable: true });
  const nav = make(Nav.prototype);
  for (const k of ['deviceMemory', 'userAgentData', 'connection', 'mediaCapabilities', 'appCodeName', 'appName', 'appVersion', 'platform', 'product', 'userAgent', 'language', 'languages', 'onLine', 'hardwareConcurrency', 'permissions', 'locks', 'storage']) if (k in navigator) define(Nav.prototype, k, { get: () => navigator[k], enumerable: true, configurable: true });
  const said = (k, value) => define(G, k, { get: () => value, enumerable: true, configurable: true });
  said('location', place); said('navigator', nav); said('fonts', fontSet);
  define(G, 'self', { get: () => G, set() {}, enumerable: true, configurable: true });
  define(G, 'name', { get: () => h.name, set(v) { setOn(this, 'name', v, true); }, enumerable: true, configurable: true });
  const calls = { importScripts(...list) { bringScripts(list); }, close() { shutWorker(); } };
  if (h.shared) delete G.postMessage; else calls.postMessage = function postMessage(v, o) { sendUp(arguments.length, v, o); };
  for (const [k, f] of Object.entries(calls)) define(G, k, { value: f, writable: true, enumerable: true, configurable: true });
  for (const C of [All, Own, Place, Nav]) { tagged(C); shown[C.name] = C; }
  };
}
function sendUp(got, v, o) { need(got, 1); const x = copied(v, movedIn(o)); if (held) held.push(x); else hired.said(...x); }
// The rest of the script that calls this still runs.
function shutWorker() { if (leaving) return; leaving = true; if (!held) asJob(() => hired.isOver()); }
