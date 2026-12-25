// ── events ──

class Event {
  constructor(type, o) {
    if (arguments.length === 0) refuse('an event without a type');
    this.type = String(type);
    this.bubbles = !!(o && o.bubbles);
    this.cancelable = !!(o && o.cancelable);
    this.composed = !!(o && o.composed);
    this.target = null;
    this.currentTarget = null;
    this.eventPhase = 0;
    this.defaultPrevented = false;
    this.isTrusted = false;
    this.timeStamp = n.clock();
    this[STOP] = false; this[NOW] = false; this[QUIET] = false; this[PATH] = null;
  }
  get srcElement() { return this.target; }
  get returnValue() { return !this.defaultPrevented; }
  set returnValue(v) { if (!v) this.preventDefault(); }
  get cancelBubble() { return this[STOP]; }
  set cancelBubble(v) { if (v) this[STOP] = true; }
  preventDefault() { if (this.cancelable && !this[QUIET]) this.defaultPrevented = true; }
  stopPropagation() { this[STOP] = true; }
  stopImmediatePropagation() { this[STOP] = true; this[NOW] = true; }
  composedPath() {
    const list = this[PATH];
    if (!list || !this.currentTarget) return [];
    // What is in a closed shadow stays there.
    return list.filter(x => sees(this.currentTarget, x));
  }
  initEvent(type, bubbles, cancelable) { if (this[PATH]) return; this.type = String(type); this.bubbles = !!bubbles; this.cancelable = !!cancelable; this.defaultPrevented = false; }
}
for (const [k, v] of [['NONE', 0], ['CAPTURING_PHASE', 1], ['AT_TARGET', 2], ['BUBBLING_PHASE', 3]]) { define(Event, k, { value: v, enumerable: true }); define(Event.prototype, k, { value: v, enumerable: true }); }

// A kind of event: what else it has, with what that is when nobody says.
const kinds = { Event };
function kind(name, up, rest) {
  const keys = Object.keys(rest);
  const C = { [name]: class extends kinds[up] {
    constructor(type, o) { super(type, o); for (const k of keys) { const v = o ? o[k] : undefined; this[k] = v === undefined ? rest[k] : v; } }
  } }[name];
  define(C, 'length', { value: 1 });
  kinds[name] = tagged(C);
}
tagged(Event);
kind('CustomEvent', 'Event', { detail: null });
kinds.CustomEvent.prototype.initCustomEvent = function (type, bubbles, cancelable, detail) { this.initEvent(type, bubbles, cancelable); this.detail = detail; };
kind('UIEvent', 'Event', { view: null, detail: 0, which: 0 });
const MODS = { ctrlKey: false, shiftKey: false, altKey: false, metaKey: false };
const withKeys = C => { C.prototype.getModifierState = function (k) { return !!{ Control: this.ctrlKey, Shift: this.shiftKey, Alt: this.altKey, Meta: this.metaKey }[k]; }; };
kind('MouseEvent', 'UIEvent', { screenX: 0, screenY: 0, clientX: 0, clientY: 0, ...MODS, button: 0, buttons: 0, relatedTarget: null, movementX: 0, movementY: 0 });
withKeys(kinds.MouseEvent);
for (const [k, f] of [['x', e => e.clientX], ['y', e => e.clientY], ['pageX', e => e.clientX + G.scrollX], ['pageY', e => e.clientY + G.scrollY],
  ['offsetX', e => e.target && e.target.getBoundingClientRect ? e.clientX - e.target.getBoundingClientRect().left - (e.target.clientLeft || 0) : e.clientX],
  ['offsetY', e => e.target && e.target.getBoundingClientRect ? e.clientY - e.target.getBoundingClientRect().top - (e.target.clientTop || 0) : e.clientY],
  ['layerX', e => e.clientX], ['layerY', e => e.clientY]]) define(kinds.MouseEvent.prototype, k, { get() { return f(this); }, configurable: true, enumerable: true });
kind('PointerEvent', 'MouseEvent', { pointerId: 0, width: 1, height: 1, pressure: 0, tangentialPressure: 0, tiltX: 0, tiltY: 0, twist: 0, pointerType: '', isPrimary: false });
kinds.PointerEvent.prototype.getCoalescedEvents = function () { return []; };
kind('WheelEvent', 'MouseEvent', { deltaX: 0, deltaY: 0, deltaZ: 0, deltaMode: 0 });
kind('DragEvent', 'MouseEvent', { dataTransfer: null });
kind('KeyboardEvent', 'UIEvent', { key: '', code: '', location: 0, ...MODS, repeat: false, isComposing: false, charCode: 0, keyCode: 0 });
withKeys(kinds.KeyboardEvent);
kind('InputEvent', 'UIEvent', { data: null, isComposing: false, inputType: '', dataTransfer: null });
kinds.InputEvent.prototype.getTargetRanges = function () { return []; };
kind('FocusEvent', 'UIEvent', { relatedTarget: null });
kind('CompositionEvent', 'UIEvent', { data: '' });
kind('TouchEvent', 'UIEvent', { touches: [], targetTouches: [], changedTouches: [], ...MODS });
kind('ErrorEvent', 'Event', { message: '', filename: '', lineno: 0, colno: 0, error: undefined });
kind('PromiseRejectionEvent', 'Event', { promise: null, reason: undefined });
kind('MessageEvent', 'Event', { data: null, origin: '', lastEventId: '', source: null, ports: [] });
kind('PopStateEvent', 'Event', { state: null, hasUAVisualTransition: false });
kind('HashChangeEvent', 'Event', { oldURL: '', newURL: '' });
kind('PageTransitionEvent', 'Event', { persisted: false });
kind('BeforeUnloadEvent', 'Event', {});
kind('ProgressEvent', 'Event', { lengthComputable: false, loaded: 0, total: 0 });
kind('SubmitEvent', 'Event', { submitter: null });
kind('FormDataEvent', 'Event', { formData: null });
kind('ToggleEvent', 'Event', { oldState: '', newState: '', source: null });
kind('CommandEvent', 'Event', { command: '', source: null });
kind('CloseEvent', 'Event', { wasClean: false, code: 0, reason: '' });
kind('StorageEvent', 'Event', { key: null, oldValue: null, newValue: null, url: '', storageArea: null });
kind('TransitionEvent', 'Event', { propertyName: '', elapsedTime: 0, pseudoElement: '' });
kind('AnimationEvent', 'Event', { animationName: '', elapsedTime: 0, pseudoElement: '' });
kind('MediaQueryListEvent', 'Event', { media: '', matches: false });
kind('ClipboardEvent', 'Event', { clipboardData: null });
const { ErrorEvent, MouseEvent, PointerEvent, KeyboardEvent, InputEvent, FocusEvent, CustomEvent } = kinds;

class EventTarget {
  addEventListener(type, f, o) {
    if (arguments.length < 2) refuse('`addEventListener` takes a type and a function');
    if (f == null) return;
    const me = this ?? G, capture = typeof o === 'object' && o ? !!o.capture : !!o, once = !!(o && o.once), signal = o && o.signal;
    if (signal && signal.aborted) return;
    const all = me[HEARS] || (me[HEARS] = make(null));
    type = String(type);
    const list = all[type] || (all[type] = []);
    for (const x of list) if (x.f === f && x.capture === capture && !x.on) return;
    list.push({ f, capture, once, passive: !!(o && o.passive), on: false, gone: false });
    if (signal) signal.addEventListener('abort', () => me.removeEventListener(type, f, capture), { once: true });
  }
  removeEventListener(type, f, o) {
    const me = this ?? G, capture = typeof o === 'object' && o ? !!o.capture : !!o, list = me[HEARS] && me[HEARS][type];
    if (!list) return;
    for (let i = 0; i < list.length; i++) if (list[i].f === f && list[i].capture === capture && !list[i].on) { list[i].gone = true; me[HEARS][type] = list.toSpliced(i, 1); return; }
  }
  dispatchEvent(ev) {
    if (!(ev instanceof Event)) refuse('`dispatchEvent` takes an event');
    if (ev[PATH]) bad('the event is on its way already', 'InvalidStateError');
    ev.isTrusted = false;
    return send(this ?? G, ev);
  }
}
tagged(listed(EventTarget));

const isNode = x => x instanceof Node;
// Whether `x` can be seen from `at`: not when it stands in a closed shadow that `at` is not in.
function sees(at, x) {
  if (!isNode(x)) return true;
  for (let r = n.root(x, false); n.isShadow(r); r = n.root(r.host, false)) if (n.isClosed(r) && !(isNode(at) && within(at, r))) return false;
  return true;
}
// Whether `at` is in the tree of `r`, or in a shadow in it.
function within(at, r) { for (let k = n.root(at, false); ; k = n.root(k.host, false)) { if (k === r) return true; if (!n.isShadow(k)) return false; } }
// What `x` looks like from `at`: the host, when it stands in a shadow that `at` is not in.
function seenAs(x, at) { while (isNode(x)) { const r = n.root(x, false); if (!n.isShadow(r) || (isNode(at) && within(at, r))) return x; x = r.host; } return x; }

// Everything an event comes by, from the inside out.
function wayOf(target, ev) {
  const list = [target];
  if (!isNode(target)) return list;
  let at = target, apart = false;
  const home = n.root(target, false);
  for (;;) {
    let up;
    if (n.isShadow(at)) { if (at === home && !ev.composed) break; up = at.host; apart = true; }
    else { up = at.parentNode; if (up && up.nodeType === 1 && n.shadowOf(up)) { const s = slotOf(at); if (s) { up = s; apart = true; } } }
    if (!up) { if (at === document && ev.type !== 'load') list.push(G); break; }
    list.push(at = up);
  }
  list.apart = apart;
  return list;
}

function send(target, ev, act) {
  const way = wayOf(target, ev), last = way.length;
  ev[PATH] = way;
  // What a click does is known before anyone hears of it, as a box is ticked by then.
  const acts = act !== false && ev.type === 'click' && ev instanceof MouseEvent ? startAction(way) : null;
  const related = way.apart && ev.relatedTarget;
  for (let i = last - 1; i >= 0 && !ev[STOP]; i--) hearAt(way, i, target, ev, true, related);
  for (let i = 0; i < last && !ev[STOP]; i++) { if (i > 0 && !ev.bubbles && !(way.apart && seenAs(target, way[i]) === way[i])) continue; hearAt(way, i, target, ev, false, related); }
  ev.eventPhase = 0; ev.currentTarget = null; ev[PATH] = null; ev[STOP] = ev[NOW] = false;
  if (way.apart) { ev.target = seenAs(target, G); if (related) ev.relatedTarget = seenAs(related, G); }
  if (acts) acts(ev);
  return !ev.defaultPrevented;
}

function hearAt(way, i, target, ev, capture, related) {
  const at = way[i], list = at[HEARS] && at[HEARS][ev.type];
  const written = !capture && at[OF] === undefined ? writtenHandler(at, ev.type) : null;
  if (!list && !written) return;
  ev.target = way.apart ? seenAs(target, at) : target;
  if (related) ev.relatedTarget = seenAs(related, at);
  ev.currentTarget = at;
  ev.eventPhase = ev.target === at ? 2 : capture ? 1 : 3;
  const before = G.event;
  G.event = ev;
  if (written && callHandler(written, at, ev) === false) ev.preventDefault();
  if (list) for (const x of list.slice()) {
    if (x.gone || x.capture !== capture) continue;
    if (x.once) { x.gone = true; at[HEARS][ev.type] = at[HEARS][ev.type].filter(y => y !== x); }
    ev[QUIET] = x.passive;
    if (x.on) callHandler(x.f, at, ev);
    else if (typeof x.f === 'function') out(x.f, at, ev);
    else if (typeof x.f.handleEvent === 'function') out(x.f.handleEvent, x.f, ev);
    ev[QUIET] = false;
    if (ev[NOW]) break;
  }
  G.event = before;
}

function callHandler(f, at, ev) {
  if (ev.type === 'error' && ev instanceof ErrorEvent && at === G) { if (out(f, at, ev.message, ev.filename, ev.lineno, ev.colno, ev.error) === true) ev.preventDefault(); return; }
  if (out(f, at, ev) === false) ev.preventDefault();
}

// `onclick` and the like: what a script sets, and what is written in the page.
const HANDLERS = ('abort animationcancel animationend animationiteration animationstart auxclick beforeinput beforetoggle blur cancel canplay canplaythrough change click close command contextmenu copy cut dblclick drag dragend dragenter dragleave dragover dragstart drop durationchange ended error focus formdata gotpointercapture input invalid keydown keypress keyup load loadeddata loadedmetadata loadstart lostpointercapture mousedown mouseenter mouseleave mousemove mouseout mouseover mouseup paste pause play playing pointercancel pointerdown pointerenter pointerleave pointermove pointerout pointerover pointerup progress ratechange reset resize scroll scrollend securitypolicyviolation seeked seeking select selectionchange selectstart slotchange stalled submit suspend timeupdate toggle touchcancel touchend touchmove touchstart transitioncancel transitionend transitionrun transitionstart volumechange waiting wheel').split(' ');
const WINDOWS = 'afterprint beforeprint beforeunload hashchange languagechange message messageerror offline online pagehide pageshow popstate rejectionhandled storage unhandledrejection unload'.split(' ');
const ofWindow = new Set([...WINDOWS, 'blur', 'error', 'focus', 'load', 'resize', 'scroll']);

function handlers(proto, names) {
  for (const type of names) define(proto, 'on' + type, {
    configurable: true, enumerable: true,
    get() { const me = this ?? G, list = me[HEARS] && me[HEARS][type]; if (list) for (const x of list) if (x.on) return x.f; return writtenHandler(me, type) || null; },
    set(f) {
      const me = this ?? G, all = me[HEARS] || (me[HEARS] = make(null)), list = all[type] || (all[type] = []);
      if (typeof f !== 'function') f = null;
      // One that was set stands where the first stood, and covers what is written.
      const at = list.findIndex(x => x.on);
      if (at >= 0) { if (f) list[at].f = f; else { list[at].gone = true; all[type] = list.toSpliced(at, 1); } }
      else if (f) list.push({ f, capture: false, once: false, passive: false, on: true, gone: false });
      (me[LISTS] || (me[LISTS] = make(null)))['on' + type] = true;
    },
  });
}

const compiled = new Map();
function writtenHandler(at, type) {
  let from = at;
  if (at === G) { if (!ofWindow.has(type)) return null; from = document.body; if (!from) return null; }
  else if (!isNode(at) || at.nodeType !== 1 || (ofWindow.has(type) && at === document.body)) return null;
  const text = from.getAttribute('on' + type);
  if (text === null || (at[LISTS] && at[LISTS]['on' + type])) return null;
  const key = type === 'error' && at === G ? '!' + text : text;
  let f = compiled.get(key);
  if (f === undefined) {
    try { f = key === text ? new Function('event', text) : new Function('event', 'source', 'lineno', 'colno', 'error', text); } catch (e) { complain(e); f = null; }
    compiled.set(key, f);
  }
  return f;
}

// ── stopping things ──

class AbortSignal extends EventTarget {
  constructor(key) { if (key !== WAIT) refuse('Illegal constructor'); super(); this[OF] = { aborted: false, reason: undefined }; }
  get aborted() { return this[OF].aborted; }
  get reason() { return this[OF].reason; }
  throwIfAborted() { if (this.aborted) throw this.reason; }
  static abort(reason) { const s = new AbortSignal(WAIT); abort(s, reason); return s; }
  static timeout(ms) { const s = new AbortSignal(WAIT); setTimeout(() => abort(s, new DOMException('it took too long', 'TimeoutError')), ms); return s; }
  static any(list) { const s = new AbortSignal(WAIT); for (const x of list) { if (x.aborted) { abort(s, x.reason); break; } x.addEventListener('abort', () => abort(s, x.reason), { once: true }); } return s; }
}
handlers(AbortSignal.prototype, ['abort']);
function abort(s, reason) { if (s.aborted) return; s[OF].aborted = true; s[OF].reason = reason === undefined ? new DOMException('it was aborted', 'AbortError') : reason; send(s, trust(new Event('abort'))); }
class AbortController {
  constructor() { this[OF] = new AbortSignal(WAIT); }
  get signal() { return this[OF]; }
  abort(reason) { abort(this[OF], reason); }
}
tagged(AbortSignal); tagged(AbortController);
const trust = ev => { ev.isTrusted = true; return ev; };
const fire = (at, type, o, C = Event) => send(at, trust(new C(type, o)));
