// ── events ──

// What an event knows is in `ev[OF]`, and read through getters of its class, as in browsers.
class Event {
  constructor(type, o) {
    if (arguments.length === 0) refuse('an event without a type');
    if (o !== undefined && o !== null && typeof o !== 'object' && typeof o !== 'function') refuse('what goes with an event is an object');
    const s = this[OF] = make(null);
    s.type = String(type);
    s.bubbles = !!(o && o.bubbles); s.cancelable = !!(o && o.cancelable); s.composed = !!(o && o.composed);
    s.target = null; s.currentTarget = null; s.eventPhase = 0; s.defaultPrevented = false; s.trusted = false; s.ready = true;
    s.timeStamp = Math.max(n.clock(), .1);
    this[STOP] = false; this[NOW] = false; this[QUIET] = false; this[PATH] = null;
    define(this, 'isTrusted', TRUSTED);
  }
  get type() { return this[OF].type; }
  get target() { return this[OF].target; }
  get srcElement() { return this[OF].target; }
  get currentTarget() { return this[OF].currentTarget; }
  get eventPhase() { return this[OF].eventPhase; }
  get bubbles() { return this[OF].bubbles; }
  get cancelable() { return this[OF].cancelable; }
  get composed() { return this[OF].composed; }
  get defaultPrevented() { return this[OF].defaultPrevented; }
  get timeStamp() { return this[OF].timeStamp; }
  get returnValue() { return !this[OF].defaultPrevented; }
  set returnValue(v) { if (!v) this.preventDefault(); }
  get cancelBubble() { return this[STOP]; }
  set cancelBubble(v) { if (v) this[STOP] = true; }
  preventDefault() { const s = this[OF]; if (s.cancelable && !this[QUIET]) s.defaultPrevented = true; }
  stopPropagation() { this[STOP] = true; }
  stopImmediatePropagation() { this[STOP] = true; this[NOW] = true; }
  composedPath() {
    const list = this[PATH], at = this[OF].currentTarget;
    if (!list || !at) return [];
    // What is in a closed shadow stays there, by how it all was when the event set out: `doors` has 1 for a closed shadow, 2 for a slot in one.
    const doors = this[SPACED];
    if (!doors) return [...list];
    const i = list.indexOf(at), out = [at];
    let deep = 0;
    for (let k = list.length - 1; k >= i; k--) { deep += doors[k] & 1; if (k > i && doors[k] & 2) deep--; }
    const walk = (k, step, into, from) => { for (let now = deep, most = deep; k >= 0 && k < list.length; k += step) { if (doors[k] & into) now++; if (now <= most) step < 0 ? out.unshift(list[k]) : out.push(list[k]); if (doors[k] & from) most = Math.min(most, --now); } };
    walk(i - 1, -1, 1, 2); walk(i + 1, 1, 2, 1);
    return out;
  }
  initEvent(type, bubbles, cancelable) {
    if (arguments.length === 0) refuse('an event without a type');
    if (this[PATH]) return;
    const s = this[OF];
    s.type = String(type); s.bubbles = !!bubbles; s.cancelable = !!cancelable; s.defaultPrevented = false; s.trusted = false; s.ready = true; s.target = null;
    this[STOP] = this[NOW] = false;
  }
}
const TRUSTED = { get: { get isTrusted() { return this[OF].trusted; } }.__lookupGetter__('isTrusted'), enumerable: true, configurable: false };
steady(Event, 'NONE CAPTURING_PHASE AT_TARGET BUBBLING_PHASE');
listed(Event);

// A kind of event: what else it has, with what that is when nobody says. Numbers, texts and answers stay what they are.
const kinds = { Event };
const toInt = (v, bits) => { v = +v; if (!isFinite(v)) return 0; v = Math.trunc(v) % 2 ** bits; return v >= 2 ** (bits - 1) ? v - 2 ** bits : v < -(2 ** (bits - 1)) ? v + 2 ** bits : v; };
const REALS = new Set(['pressure', 'tangentialPressure', 'width', 'height', 'deltaX', 'deltaY', 'deltaZ', 'elapsedTime', 'loaded', 'total', 'clientX', 'clientY', 'screenX', 'screenY', 'movementX', 'movementY', 'altitudeAngle', 'azimuthAngle']);
function asField(k, was, v) {
  if (v === undefined) return was;
  if (k === 'elapsedTime' && !Number.isFinite(+v)) refuse('`elapsedTime` is a number');
  if (typeof was === 'number') return REALS.has(k) ? +v : k === 'button' ? toInt(v, 16) : k === 'code' ? (+v & 0xFFFF) : toInt(v, 32);
  if (typeof was === 'string') return String(v);
  if (typeof was === 'boolean') return !!v;
  if (k === 'ports') { if (v === null || typeof v !== 'object') refuse('`ports` is a list'); const all = [...v]; for (const p of all) if (!(p instanceof MessagePort)) refuse('`ports` holds something other than a port'); return Object.freeze(all); }
  if (v !== null && (k === 'view' ? !isWindow(v) : k === 'relatedTarget' || k === 'source' ? !(v instanceof EventTarget) && !isNode(v) && !isWindow(v) : k === 'targetTouches' ? typeof v !== 'object' : false)) refuse(`\`${k}\` cannot be that`);
  return v;
}
function kind(name, up, rest, keyed, more, needs) {
  if (typeof more === 'string') { needs = more; more = null; }
  const keys = Object.keys(rest).sort();
  const C = { [name]: class extends kinds[up] {
    constructor(type, o) { if (!arguments.length) refuse('an event without a type'); if (needs && (!o || o[needs] === undefined)) refuse(`this event needs \`${needs}\``); super(type, o); const s = this[OF]; for (const k of keys) s[k] = asField(k, rest[k], o ? o[k] : undefined); if (keyed && o) for (const k of LOCKS) if (o['modifier' + k]) (s.locks ??= []).push(k); if (more && o) more(s, o); }
  } }[name];
  if (keys.length) n.slots(C.prototype, keys.join(' '));
  if (keyed) C.prototype.getModifierState = getModifierState;
  define(C, 'length', { value: 1 });
  kinds[name] = tagged(C);
}
// `initMouseEvent` and the like: all fields in a row.
const starts = (name, how, ...keys) => define(kinds[name].prototype, how, { value: { [how](type, bubbles, cancelable, ...rest) { if (arguments.length === 0) refuse('an event without a type'); if (this[PATH]) return; this.initEvent(type, bubbles, cancelable); keys.forEach((k, i) => { const was = kinds[name][NOW][k]; this[OF][k] = asField(k, was, rest[i]); }); } }[how], writable: true, configurable: true, enumerable: true });
tagged(Event);
kind('CustomEvent', 'Event', { detail: null });
kind('UIEvent', 'Event', { view: null, detail: 0, which: 0 });
const MODS = { ctrlKey: false, shiftKey: false, altKey: false, metaKey: false };
const LOCKS = ['AltGraph', 'CapsLock', 'Fn', 'FnLock', 'Hyper', 'NumLock', 'ScrollLock', 'Super', 'Symbol', 'SymbolLock'];
function getModifierState(k) { const s = this[OF]; k = String(k); return !!{ Control: s.ctrlKey, Shift: s.shiftKey, Alt: s.altKey, Meta: s.metaKey }[k] || !!s.locks?.includes(k); }
kind('MouseEvent', 'UIEvent', { screenX: 0, screenY: 0, clientX: 0, clientY: 0, ...MODS, button: 0, buttons: 0, relatedTarget: null, movementX: 0, movementY: 0 }, true);
const placed = (e, k) => { const t = e.target, r = t && t.getBoundingClientRect ? t.getBoundingClientRect() : null; return r ? (k ? e.clientY - r.top - (t.clientTop || 0) : e.clientX - r.left - (t.clientLeft || 0)) : k ? e.clientY + G.scrollY : e.clientX + G.scrollX; };
for (const [k, f] of [['x', e => e.clientX], ['y', e => e.clientY], ['pageX', e => e.clientX + G.scrollX], ['pageY', e => e.clientY + G.scrollY], ['offsetX', e => placed(e, 0)], ['offsetY', e => placed(e, 1)],
  ['layerX', e => e.clientX], ['layerY', e => e.clientY], ['which', e => e[OF].which || (e[OF].type === 'mousemove' && !e.buttons ? 0 : e.button + 1)]]) define(kinds.MouseEvent.prototype, k, { get() { return f(this); }, configurable: true, enumerable: true });
for (const [k, outs] of [['fromElement', true], ['toElement', false]]) define(kinds.MouseEvent.prototype, k, { get() { return /^mouse(out|leave)$/.test(this.type) === outs ? this.target : this.relatedTarget; }, configurable: true, enumerable: true });
kind('PointerEvent', 'MouseEvent', { pointerId: 0, width: 1, height: 1, pressure: 0, tangentialPressure: 0, tiltX: 0, tiltY: 0, twist: 0, altitudeAngle: Math.PI / 2, azimuthAngle: 0, pointerType: '', isPrimary: false, persistentDeviceId: 0 }, false, leans);
// How a pen leans can be told by two tilts or by two angles: what is left out follows from the other.
function leans(s, o) {
  const none = x => x === undefined, fits = (list, what) => { const all = [...list ?? []]; for (const e of all) if (!(e instanceof kinds.PointerEvent)) throw new TypeError(`${what} holds something other than a PointerEvent`); return all; };
  if (o.coalescedEvents !== undefined || o.predictedEvents !== undefined) s.others = [fits(o.coalescedEvents, 'coalescedEvents'), fits(o.predictedEvents, 'predictedEvents')];
  if (none(o.altitudeAngle) && none(o.azimuthAngle)) { if (!none(o.tiltX) || !none(o.tiltY)) leansBy(s); } else if (none(o.tiltX) && none(o.tiltY)) {
    const up = Math.tan(s.altitudeAngle), side = a => Math.abs(a) < 1e-9 ? 0 : s.altitudeAngle === 0 ? (a > 0 ? 90 : -90) : Math.round(Math.atan(a / up) * 180 / Math.PI) || 0;
    s.tiltX = side(Math.cos(s.azimuthAngle)); s.tiltY = side(Math.sin(s.azimuthAngle));
  }
}
function leansBy(s) {
  const x = s.tiltX * Math.PI / 180, y = s.tiltY * Math.PI / 180, flat = Math.abs(s.tiltX) === 90 || Math.abs(s.tiltY) === 90;
  let at = 0;
  if (s.tiltX === 0) at = s.tiltY > 0 ? Math.PI / 2 : s.tiltY < 0 ? 3 * Math.PI / 2 : 0;
  else if (s.tiltY === 0) at = s.tiltX < 0 ? Math.PI : 0;
  else if (!flat) { at = Math.atan2(Math.tan(y), Math.tan(x)); if (at < 0) at += 2 * Math.PI; }
  s.azimuthAngle = at;
  s.altitudeAngle = flat ? 0 : s.tiltX === 0 ? Math.PI / 2 - Math.abs(y) : s.tiltY === 0 ? Math.PI / 2 - Math.abs(x) : Math.atan(1 / Math.sqrt(Math.tan(x) ** 2 + Math.tan(y) ** 2));
}
kinds.PointerEvent.prototype.getCoalescedEvents = function getCoalescedEvents() {
  const s = this[OF];
  if (s.others) return [...s.others[0]];
  if (!this.isTrusted || s.type !== 'pointermove') return [];
  // Every move is told of by itself here, so there is only that one.
  if (!s.itself) { const e = {}; for (const k in s) if (k in kinds.PointerEvent.prototype) e[k] = s[k]; s.itself = trust(new kinds.PointerEvent(s.type, e)); s.itself[OF].target = s.target; }
  return [s.itself];
};
kinds.PointerEvent.prototype.getPredictedEvents = function getPredictedEvents() { return [...this[OF].others?.[1] ?? []]; };
kind('WheelEvent', 'MouseEvent', { deltaX: 0, deltaY: 0, deltaZ: 0, deltaMode: 0 });
// What a wheel said before there were pixels: 120 for a step, which is 100 pixels here.
for (const [k, f] of [['wheelDeltaX', e => e.deltaX], ['wheelDeltaY', e => e.deltaY], ['wheelDelta', e => e.deltaY || e.deltaX]]) define(kinds.WheelEvent.prototype, k, { get() { return Math.trunc(f(this) * (this.isTrusted ? -1.2 : 1)) || 0; }, configurable: true, enumerable: true });
steady(kinds.WheelEvent, 'DOM_DELTA_PIXEL DOM_DELTA_LINE DOM_DELTA_PAGE');
kind('DragEvent', 'MouseEvent', { dataTransfer: null });
kind('KeyboardEvent', 'UIEvent', { key: '', code: '', location: 0, ...MODS, repeat: false, isComposing: false, charCode: 0, keyCode: 0 }, true);
steady(kinds.KeyboardEvent, 'DOM_KEY_LOCATION_STANDARD DOM_KEY_LOCATION_LEFT DOM_KEY_LOCATION_RIGHT DOM_KEY_LOCATION_NUMPAD');
define(kinds.KeyboardEvent.prototype, 'which', { get() { const s = this[OF]; return s.which || s.keyCode || s.charCode; }, configurable: true, enumerable: true });
kind('InputEvent', 'UIEvent', { data: null, isComposing: false, inputType: '', dataTransfer: null, targetRanges: null });
delete kinds.InputEvent.prototype.targetRanges;
kinds.InputEvent.prototype.getTargetRanges = function getTargetRanges() { return this.isTrusted && !this.eventPhase ? [] : [...(this[OF].targetRanges ?? [])]; };
kind('FocusEvent', 'UIEvent', { relatedTarget: null });
kind('CompositionEvent', 'UIEvent', { data: '' });
kind('TextEvent', 'UIEvent', { data: '' });
kind('TouchEvent', 'UIEvent', { touches: [], targetTouches: [], changedTouches: [], ...MODS });
kind('ErrorEvent', 'Event', { message: '', filename: '', lineno: 0, colno: 0, error: undefined });
kind('PromiseRejectionEvent', 'Event', { promise: null, reason: undefined }, false, 'promise');
kind('MessageEvent', 'Event', { data: null, origin: '', lastEventId: '', source: null, ports: Object.freeze([]) });
kind('PopStateEvent', 'Event', { state: null, hasUAVisualTransition: false });
kind('HashChangeEvent', 'Event', { oldURL: '', newURL: '' });
kind('PageTransitionEvent', 'Event', { persisted: false });
kind('BeforeUnloadEvent', 'Event', {});
kind('PageSwapEvent', 'Event', { activation: null, viewTransition: null });
kind('PageRevealEvent', 'Event', { viewTransition: null });
define(kinds.BeforeUnloadEvent.prototype, 'returnValue', { get() { return this[OF].back ?? ''; }, set(v) { this[OF].back = String(v); }, configurable: true, enumerable: true });
kind('ProgressEvent', 'Event', { lengthComputable: false, loaded: 0, total: 0 });
kind('SubmitEvent', 'Event', { submitter: null });
kind('SecurityPolicyViolationEvent', 'Event', { documentURI: '', referrer: '', blockedURI: '', violatedDirective: '', effectiveDirective: '', originalPolicy: '', sourceFile: '', sample: '', disposition: 'enforce', statusCode: 0, lineNumber: 0, columnNumber: 0 });
kind('FormDataEvent', 'Event', { formData: null }, false, 'formData');
kinds.FormDataEvent = tagged(class FormDataEvent extends kinds.FormDataEvent { constructor(type, o) { super(type, o); if (!(o.formData instanceof FormData)) refuse('`formData` is no `FormData`'); } });
kind('ContentVisibilityAutoStateChangeEvent', 'Event', { skipped: false });
kind('ToggleEvent', 'Event', { oldState: '', newState: '', source: null });
kind('CommandEvent', 'Event', { command: '', source: null });
kind('CloseEvent', 'Event', { wasClean: false, code: 0, reason: '' });
kind('StorageEvent', 'Event', { key: null, oldValue: null, newValue: null, url: '', storageArea: null });
kind('TransitionEvent', 'Event', { propertyName: '', elapsedTime: 0, pseudoElement: '', animation: null });
kind('AnimationEvent', 'Event', { animationName: '', elapsedTime: 0, pseudoElement: '', animation: null });
kind('MediaQueryListEvent', 'Event', { media: '', matches: false });
kind('ClipboardEvent', 'Event', { clipboardData: null });
kind('DeviceMotionEvent', 'Event', { acceleration: null, accelerationIncludingGravity: null, rotationRate: null, interval: 0 });
kind('DeviceOrientationEvent', 'Event', { alpha: null, beta: null, gamma: null, absolute: false });
for (const [name, rest] of [['CustomEvent', { detail: null }], ['UIEvent', { view: null, detail: 0 }], ['CompositionEvent', { view: null, data: '' }], ['TextEvent', { view: null, data: 'undefined' }],
  ['MouseEvent', { view: null, detail: 0, screenX: 0, screenY: 0, clientX: 0, clientY: 0, ctrlKey: false, altKey: false, shiftKey: false, metaKey: false, button: 0, relatedTarget: null }],
  ['KeyboardEvent', { view: null, key: '', location: 0, ctrlKey: false, altKey: false, shiftKey: false, metaKey: false }], ['MessageEvent', { data: null, origin: '', lastEventId: '', source: null, ports: Object.freeze([]) }],
  ['StorageEvent', { key: null, oldValue: null, newValue: null, url: '', storageArea: null }]]) { kinds[name][NOW] = rest; starts(name, 'init' + name, ...Object.keys(rest)); }
const { ErrorEvent, MouseEvent, PointerEvent, KeyboardEvent, InputEvent, FocusEvent, CustomEvent } = kinds;

// Moving a finger or a wheel over the whole page scrolls it at once, so nobody can keep that from happening without asking for it.
const EAGER = new Set(['touchstart', 'touchmove', 'wheel', 'mousewheel']);
const isPassive = (me, type, asked) => asked !== undefined ? !!asked : EAGER.has(type) && (me === G || me === document || (isNode(me) && (me === document.documentElement || me === document.body)));
const hears = make(null);
function toHear(type) { if (!hears[type]) { hears[type] = true; n.hear(type); if (type === 'rejectionhandled') n.hearLate(); } }
class EventTarget {
  addEventListener(type, f, o) {
    if (arguments.length < 2) refuse('`addEventListener` takes a type and a function');
    if (f !== null && f !== undefined && typeof f !== 'object' && typeof f !== 'function') refuse('that cannot hear an event');
    const me = this ?? G, some = o !== null && (typeof o === 'object' || typeof o === 'function'), capture = some ? !!o.capture : !!o, once = some && !!o.once, asked = some ? o.passive : undefined, signal = some ? o.signal : undefined;
    if (signal !== undefined && (signal === null || typeof signal !== 'object' || typeof signal[OF]?.aborted !== 'boolean')) refuse('`signal` takes an `AbortSignal`');
    if (f === null || f === undefined || (signal && signal.aborted)) return;
    const all = me[HEARS] || (me[HEARS] = make(null));
    type = String(type);
    toHear(type);
    const list = all[type] || (all[type] = []);
    for (const x of list) if (x.f === f && x.capture === capture && !x.on) return;
    list.push({ f, capture, once, passive: isPassive(me, type, asked), on: false, gone: false, early: writtenText(me, type) === null });
    if (signal) onAbort(signal, () => EventTarget.prototype.removeEventListener.call(me, type, f, capture));
  }
  removeEventListener(type, f, o) {
    if (arguments.length < 2) refuse('`removeEventListener` takes a type and a function');
    if (f !== null && f !== undefined && typeof f !== 'function' && typeof f !== 'object') refuse('the listener is no function');
    const me = this ?? G, capture = o !== null && typeof o === 'object' ? !!o.capture : !!o, list = me[HEARS] && me[HEARS][type = String(type)];
    if (!list) return;
    for (let i = 0; i < list.length; i++) if (list[i].f === f && list[i].capture === capture && !list[i].on) { list[i].gone = true; me[HEARS][type] = list.toSpliced(i, 1); return; }
  }
  dispatchEvent(ev) {
    if (ev === null || typeof ev !== 'object' || ev[STOP] === undefined) refuse('`dispatchEvent` takes an event');
    if (ev[PATH]) bad('the event is on its way already', 'InvalidStateError');
    if (!ev[OF].ready) bad('the event was never given a type', 'InvalidStateError');
    ev[OF].trusted = false;
    return send(this ?? G, ev);
  }
}
tagged(listed(EventTarget));

const isNode = x => n.isNode(x) || x instanceof Attr;
// Whether `at` is in the tree of `r`, or in a shadow in it.
function within(at, r) { for (let k = n.root(at, false); ; k = n.root(k.host, false)) { if (k === r) return true; if (!n.isShadow(k)) return false; } }
// What `x` looks like from `at`: the host, when it stands in a shadow that `at` is not in.
function seenAs(x, at) { while (isNode(x)) { const r = n.root(x, false); if (!n.isShadow(r) || (isNode(at) && within(at, r))) return x; x = r.host; } return x; }

// Everything an event comes by, from the inside out. `aims` says for each what the target is seen from there, or nothing where that is
// the same as further in, and `related` the same for the other element. An event that would tell nothing about either stops there.
const STOOD = Symbol();
function wayOf(target, ev) {
  // `source` of a popover goes the same way, but whoever is asked for hears of it also when it looks like the source from there.
  const list = [target], from = isNode(ev[OF].source), other = ev[OF].relatedTarget ?? (from ? ev[OF].source : null);
  let related = other && seenAs(other, target);
  if (other && !from && related === target && target !== other) return null;
  const aims = [target], others = [related], doors = [0], s = ev[OF];
  if (isNode(target)) {
    const home = n.root(target, false);
    let at = target, aim = target, past = false;
    for (;;) {
      let up, door = 0;
      if (n.isShadow(at)) { if (at === home && !s.composed) break; up = at.host; }
      else { up = at.parentNode; if (up && up.nodeType === 1 && n.shadowOf(up)) { const s = slotOf(at); if (s) { up = s; if (n.isClosed(n.root(s, false))) door = 2; } } }
      if (!up && at[STOOD]) { up = at[STOOD]; past = true; }
      if (!up) { if (at === document && s.type !== 'load') { list.push(G); aims.push(null); others.push(other && seenAs(other, G)); doors.push(0); } break; }
      if (other) related = seenAs(other, up);
      if (past || within(up, n.root(aim, false))) aims.push(null);
      else if (up === related) break;
      else aims.push(aim = up);
      if (n.isShadow(up) && n.isClosed(up)) door |= 1;
      list.push(up); others.push(related); doors.push(door); at = up;
    }
  }
  // What a request belongs to hears of it as well.
  else for (let up = target[OVER]; up; up = up[OVER]) { list.push(up); aims.push(null); others.push(null); doors.push(0); }
  // Afterwards what stands in a shadow is not to be found in the event.
  let last = aims.length - 1;
  while (!aims[last]) last--;
  const inside = x => isNode(x) && n.isShadow(n.root(x, false));
  return { list, aims, others, doors: doors.some(x => x) ? doors : null, hides: inside(aims[last]) || (!from && inside(others[last])), from: from ? other : null };
}

const ABOUT_PAGE = new Set(['load', 'pageshow', 'pagehide', 'unload', 'beforeunload']);
function send(target, ev, act) {
  const s = ev[OF], way = wayOf(target, ev);
  if (!way) { s.target = s.relatedTarget = null; ev[STOP] = ev[NOW] = false; return !s.defaultPrevented; }
  const { list, aims, others } = way, last = list.length;
  ev[PATH] = list; ev[SPACED] = way.doors;
  // What a click does is known before anyone hears of it, as a box is ticked by then.
  const acts = act !== false && s.type === 'click' && s.button !== undefined ? startAction(s.bubbles ? list : [target]) : null;
  const other = s.relatedTarget;
  let aim = null;
  const seen = aims.map(x => aim = x ?? aim);
  // What the window hears of its page has that for its target.
  if (target === G && s.trusted && !hired && ABOUT_PAGE.has(s.type)) seen[0] = document;
  for (let i = last - 1; i >= 0; i--) { if (ev[STOP]) break; hearAt(list[i], seen[i], others[i], ev, true, aims[i] ? 2 : 1); }
  // What a form does stays inside it, also where a script has put one form in another.
  const own = s.trusted && (s.type === 'submit' || s.type === 'reset');
  for (let i = 0; i < last; i++) { if (ev[STOP] || (own && i && list[i].localName === 'form')) break; if (aims[i]) hearAt(list[i], seen[i], others[i], ev, false, 2); else if (s.bubbles) hearAt(list[i], seen[i], others[i], ev, false, 3); }
  s.eventPhase = 0; s.currentTarget = null; ev[PATH] = null; ev[STOP] = ev[NOW] = false;
  s.target = seen[last - 1]; if (other) s.relatedTarget = others[last - 1]; if (way.from) s.source = seenAs(way.from, null);
  if (way.hides) { s.target = null; if (other) s.relatedTarget = null; }
  if (acts) acts(ev);
  return !s.defaultPrevented;
}

// The names some events had before they were agreed on.
const OLDER = { animationend: 'webkitAnimationEnd', animationiteration: 'webkitAnimationIteration', animationstart: 'webkitAnimationStart', transitionend: 'webkitTransitionEnd', wheel: 'mousewheel' };
const isHeard = type => n.heard(type) || (OLDER[type] !== undefined && n.heard(OLDER[type]));
let hearing;
define(G, 'event', { get() { return hearing; }, set(v) { setOn(this, 'event', v, true); }, enumerable: true, configurable: true });
function hearAt(at, target, related, ev, capture, phase) {
  const s = ev[OF], all = at[HEARS], list = all && all[s.type];
  if (list) settleWritten(at, s.type, list);
  const written = !capture && (at[OF] === undefined || isNode(at)) ? writtenHandler(at, s.type) : null;
  if (!list && !written) { if (s.trusted && all && OLDER[s.type] && all[OLDER[s.type]]) { const was = s.type; s.type = OLDER[was]; hearAt(at, target, related, ev, capture, phase); s.type = was; } return; }
  s.target = target;
  if (related) { if (s.relatedTarget) s.relatedTarget = related; else s.source = related; }
  s.currentTarget = at;
  s.eventPhase = phase;
  const before = hearing;
  hearing = isNode(at) && n.isShadow(n.root(at, false)) ? undefined : ev;
  // What is written has its turn where it was when it was written, among those that scripts added.
  let due = written !== null;
  const placed = due && list && list.some(x => x.written);
  if (list) for (const x of list.slice()) {
    if (due && (placed ? x.written : !x.early)) { due = false; ev[QUIET] = false; callHandler(written, at, ev); if (ev[NOW]) break; }
    if (x.written) continue;
    if (x.gone || x.capture !== capture) continue;
    if (x.once) { x.gone = true; all[s.type] = all[s.type].filter(y => y !== x); }
    ev[QUIET] = x.passive;
    if (x.on) callHandler(x.f, at, ev);
    else if (typeof x.f === 'function') out(x.f, at, ev);
    else out(hearWith, x.f, ev);
    ev[QUIET] = false;
    if (ev[NOW]) break;
  }
  if (due && !ev[NOW]) callHandler(written, at, ev);
  hearing = before;
}
function hearWith(ev) { const f = this.handleEvent; if (typeof f !== 'function') refuse('`handleEvent` is no function'); f.call(this, ev); }

function callHandler(f, at, ev) {
  if (typeof f !== 'function') return;
  if (ev.type === 'error' && ev[OF].lineno !== undefined && at === G) { if (out(f, at, ev.message, ev.filename, ev.lineno, ev.colno, ev.error) === true) ev.preventDefault(); return; }
  const said = out(f, at, ev);
  // What this one answers is what to ask somebody.
  if (ev.type === 'beforeunload' && ev instanceof kinds.BeforeUnloadEvent) { if (said !== undefined && said !== null) { ev.preventDefault(); if (ev.returnValue === '') ev.returnValue = said; } } else if (said === false && !(ev.type === 'beforeunload' && at === G)) ev.preventDefault();
}

// `onclick` and the like: what a script sets, and what is written in the page.
// Not those of touching: sites take `'ontouchstart' in window` for a screen without a pointer.
const HANDLERS = 'abort animationcancel animationend animationiteration animationstart auxclick beforeinput beforematch beforetoggle blur cancel canplay canplaythrough change click close command contextlost contextmenu contextrestored copy cuechange cut dblclick drag dragend dragenter dragleave dragover dragstart drop durationchange emptied ended error focus formdata gotpointercapture input invalid keydown keypress keyup load loadeddata loadedmetadata loadstart lostpointercapture mousedown mouseenter mouseleave mousemove mouseout mouseover mouseup mousewheel paste pause play playing pointercancel pointerdown pointerenter pointerleave pointermove pointerout pointerover pointerup progress ratechange reset resize scroll scrollend securitypolicyviolation seeked seeking select selectionchange selectstart slotchange stalled submit suspend timeupdate toggle transitioncancel transitionend transitionrun transitionstart volumechange waiting webkitAnimationEnd webkitAnimationIteration webkitAnimationStart webkitTransitionEnd wheel';
const WINDOWS = 'afterprint beforeprint beforeunload hashchange languagechange message messageerror offline online pagehide pagereveal pageshow pageswap popstate rejectionhandled storage unhandledrejection unload', BOTH = 'blur error focus load resize scroll';
const ofWindow = new Set([...WINDOWS.split(' '), ...BOTH.split(' ')]);
// What a `<body>` has of these belongs to the window.
const hearer = (me, type) => me === undefined || me === null || (ofWindow.has(type) && me !== G && me.localName === 'body') ? G : me;
const heardBy = (at, type) => { const me = hearer(at, type), list = me[HEARS] && me[HEARS][type]; if (list) { settleWritten(me, type, list); for (const x of list) if (x.on && !x.written) return x.f; } return writtenHandler(me, type, me === G && at ? at : G) || null; };
function hearBy(at, type, f) {
  const me = hearer(at, type), all = me[HEARS] || (me[HEARS] = make(null)), list = all[type] || (all[type] = []);
  if (typeof f !== 'function' && (typeof f !== 'object' || !f)) f = null; else toHear(type);
  // One that was set stands where the first stood, and covers what is written.
  const i = list.findIndex(x => x.on);
  if (i >= 0) { if (f) { list[i].f = f; list[i].written = false; } else { list[i].gone = true; all[type] = list.toSpliced(i, 1); } }
  else if (f) {
    const text = writtenText(me, type), k = text === null || me[LISTS]?.['on' + type] ? -1 : list.findIndex(x => !x.early);
    list.splice(k < 0 ? list.length : k, 0, { f, capture: false, once: false, passive: isPassive(me, type), on: true, gone: false, early: text === null });
  }
  (me[LISTS] || (me[LISTS] = make(null)))['on' + type] = { text: writtenText(me, type) };
}
// What an attribute has for an event, or `null`.
function writtenText(at, type) {
  if (!n.heard(type)) return null;
  const from = at === G ? hired || !ofWindow.has(type) ? null : document.body : isNode(at) && at.nodeType === 1 ? at : null;
  return from ? from.getAttribute(SAID_AS[type] ?? 'on' + type) : null;
}
// What a script set holds until the attribute becomes another one, which then has the same place.
function settleWritten(at, type, list) {
  const own = at[LISTS] && at[LISTS]['on' + type];
  if (!own || own.text === writtenText(at, type)) return;
  delete at[LISTS]['on' + type];
  for (const x of list) if (x.on) { x.f = null; x.written = true; }
}
const handlers = (proto, names) => n.handlers(proto, names, heardBy, hearBy);
// All kinds of elements and the page have the same ones, made once.
const HEARING = make(null);
handlers(HEARING, HANDLERS);
const FULL = 'fullscreenchange fullscreenerror webkitfullscreenchange webkitfullscreenerror';

const compiled = new Map();
// `onchange="submit()"` calls what the element has, then its form, then the document. Looking there for every name is slow, so only a text with such a name in it gets them around it.
function aroundOf(at, text) {
  const form = IN_FORM.has(at.localName) || at[MAKES]?.own ? n.form(at) : null;
  for (const [w] of text.matchAll(/(?<![\w$.])[A-Za-z_$][\w$]*/g)) if (!USUAL_NAMES.has(w) && (w in at || w in document || (form && w in form))) return [document, form ?? {}, at];
  return null;
}
const IN_FORM = new Set(['button', 'fieldset', 'input', 'object', 'output', 'select', 'textarea', 'img']);
const USUAL_NAMES = new Set(['document', 'window', 'this', 'event', 'return', 'if', 'else', 'var', 'let', 'const', 'function', 'true', 'false', 'null', 'new', 'typeof', 'try', 'catch', 'location', 'console', 'self']);
function compile(text, type, takes, around) {
  // It goes by its name for others only: one in it means that of the page.
  const own = text.includes('on' + type), whole = `function ${own ? '' : 'on' + type}(${takes}) {\n${text}\n}`, named = f => own ? Object.defineProperty(f, 'name', { value: 'on' + type }) : f;
  try {
    // A bracket too many must not end the function here.
    if (text.includes('}')) try { madeFrom(takes, text); } catch (e) { n.runScript(document.URL, `(${whole})`); throw e; }
    return named(around ? n.runScript(document.URL, `(function(a, b, c) { with (a) with (b) with (c) return ${whole} })`)(...around) : n.runScript(document.URL, `(${whole})`));
  } catch (e) { complain(e); return null; }
}
// Those of animations in drawings are called `beginEvent` and written `onbegin`.
const SAID_AS = { __proto__: null, beginEvent: 'onbegin', endEvent: 'onend', repeatEvent: 'onrepeat', begin: '', end: '', repeat: '' };
function writtenHandler(at, type, by = G) {
  if (!n.heard(type) || n.isBarred('allow-scripts')) return null;
  let from = at;
  if (at === G) { if (!ofWindow.has(type)) return null; from = by === G ? document.body : by; if (!from) return null; }
  else if (type === 'readystatechange' || type === 'visibilitychange' || !isNode(at) || at.nodeType !== 1 || documentOf(at) !== document || (ofWindow.has(type) && at === document.body)) return null;
  const text = from.getAttribute(SAID_AS[type] ?? 'on' + type), set = at[LISTS] && at[LISTS]['on' + type];
  if (text === null || (set && set.text === text)) return null;
  const key = type === 'error' && at === G ? '!' + text : text;
  const around = at === G ? null : aroundOf(at, text);
  if (around) {
    const own = at[LISTS] || (at[LISTS] = make(null)), had = own['=' + type];
    if (had && had.text === text) return had.f;
    own['=' + type] = { text, f: null };
    return own['=' + type].f = compile(text, type, 'event', around);
  }
  let f = compiled.get(key);
  if (f === undefined) {
    compiled.set(key, null);
    f = compile(text, type, key === text ? 'event' : 'event, source, lineno, colno, error');
    compiled.set(key, f);
  }
  return f;
}

// ── stopping things ──

class AbortSignal extends EventTarget {
  constructor(key) { if (key !== WAIT) refuse('Illegal constructor'); super(); this[OF] = { aborted: false, reason: undefined, then: [], after: [], from: null }; }
  get aborted() { return this[OF].aborted; }
  get reason() { return this[OF].reason; }
  throwIfAborted() { if (this.aborted) throw this.reason; }
  static abort(reason) { const s = new AbortSignal(WAIT); abort(s, reason); return s; }
  static timeout(ms) { const s = new AbortSignal(WAIT); setTimeout(() => abort(s, new DOMException('it took too long', 'TimeoutError')), ms); return s; }
  static any(list) { return joinSignals(list, new AbortSignal(WAIT)); }
}
handlers(AbortSignal.prototype, 'abort');
// A signal that goes along with others.
function joinSignals(list, s) {
  list = [...list];
  for (const x of list) if (!(x instanceof AbortSignal)) refuse('`any` takes signals');
  const done = list.find(x => x.aborted);
  s[OF].from = [];
  if (done) { s[OF].aborted = true; s[OF].reason = done.reason; return s; }
  for (const x of list) for (const y of x[OF].from ?? [x]) if (!s[OF].from.includes(y)) { s[OF].from.push(y); y[OF].after.push(s); }
  return s;
}
const onAbort = (s, f) => { s[OF].then.push(f); };
function abort(s, reason) {
  if (s.aborted) return;
  reason = reason === undefined ? new DOMException('it was aborted', 'AbortError') : reason;
  const all = [s, ...s[OF].after.filter(x => !x.aborted)];
  for (const x of all) { x[OF].aborted = true; x[OF].reason = reason; }
  for (const x of all) { for (const f of x[OF].then.splice(0)) f(); send(x, trust(new Event('abort'))); }
}
class AbortController {
  constructor() { this[OF] = new AbortSignal(WAIT); }
  get signal() { return this[OF]; }
  abort(reason) { abort(this[OF], reason); }
}
tagged(AbortSignal); tagged(AbortController);
const trust = ev => { ev[OF].trusted = true; return ev; };
const fire = (at, type, o, C = Event) => send(at, trust(new C(type, o)));
