// What else a hand does: pointers that an element holds on to, fingers, the menu of the right button, scrolling with the keys, and what a host may want to know.

// ── a pointer that belongs to an element ──

// By the number of a pointer: what holds it, and what wants to from the next event on. Number 1 is the mouse, and the others are fingers.
const holders = new Map([[1, { at: null, wants: null }]]);
const isHeld = id => { const h = holders.get(1); return id === 1 ? (h.at && n.here(h.at)) ? h.at : null : holders.get(id)?.at ?? null; };
const holdOf = id => holders.get(+id) ?? bad('there is no pointer with this number', 'NotFoundError');
function holdOn(at, id) { const h = holdOf(id); if (!n.here(at)) bad('only what is on the page can hold a pointer', 'InvalidStateError'); if (+id !== 1 || last.buttons) h.wants = at; }
function letGoOf(at, id) { const h = holdOf(id); if (h.wants === at) h.wants = null; }
const isHolding = (at, id) => !!at && holders.get(+id)?.wants === at;
// Who has it from now on is told right before the next event of the pointer.
function settleHold(id, o) {
  const h = holders.get(id), was = h.at;
  if (h.wants && !n.here(h.wants)) h.wants = null;
  if (was === h.wants) return;
  h.at = null;
  if (was) mouse(n.here(was) ? was : document, 'lostpointercapture', { ...o, cancelable: false }, PointerEvent);
  const to = h.wants;
  if (!(to && n.here(to))) { h.wants = null; return; }
  h.at = to;
  const got = () => mouse(to, 'gotpointercapture', { ...o, cancelable: false }, PointerEvent);
  if (id === 1) { hover(to, o, got); return; }
  const c = crossing(h.over, to);
  if (c) { h.over = c.now; boundary(c, o, 'pointer', PointerEvent); }
  got();
}

// ── the menu ──

// The page may show a menu of its own; when it does not, the host may.
function askMenu(at, o) { const goes = mouse(at, 'contextmenu', { ...POINTER, ...o }, PointerEvent); n.menuAsked(goes); return goes; }
function menuByKey(at, m) {
  const host = n.edited(at) && selection[NOW]() ? edits().hostOf(selection.anchorNode) : null, mark = host ? n.markRect(host, selection.focusNode, selection.focusOffset) : null;
  const r = at.getBoundingClientRect(), typed = n.canType(at), x = mark ? mark[0] : typed ? r.left + 4 : r.left + r.width / 2, y = mark ? mark[1] + mark[2] / 2 : r.top + r.height / 2;
  const cx = Math.round(Math.min(Math.max(x, 0), G.innerWidth)), cy = Math.floor(Math.min(Math.max(y, 0), G.innerHeight));
  askMenu(at, { clientX: cx, clientY: cy, screenX: cx, screenY: cy, button: -1, buttons: 0, ...m });
}

// ── scrolling with the keys ──

// The box around what has the focus, or was pressed last, goes first, and then those around it, up to the page and what that is in.
let pressedLast = null;
const pageStep = h => Math.floor(Math.max(1, h * 0.875));
function scrollKey(from, k, shift) {
  const by = h => ({ ArrowDown: [0, 40], ArrowUp: [0, -40], ArrowRight: [40, 0], ArrowLeft: [-40, 0], PageDown: [0, pageStep(h)], PageUp: [0, -pageStep(h)], ' ': [0, shift ? -pageStep(h) : pageStep(h)], Home: [0, -1e9], End: [0, 1e9] })[k];
  if (!by(1)) return false;
  for (const z of upFrom(from)) {
    if (isScroller(z) || z === document.body || !n.measure(z, 7)) continue;
    const [dx, dy] = by(n.measure(z, 3, true)), a = n.scrolled(z, 1), b = n.scrolled(z, 0);
    scrollBox(z, b + dx, a + dy, true, 'instant');
    if (n.scrolled(z, 1) !== a || n.scrolled(z, 0) !== b) return true;
  }
  const [dx, dy] = by(G.innerHeight), was = [G.scrollX, G.scrollY];
  G.scrollBy({ left: dx, top: dy, behavior: 'instant' });
  if (G.scrollX !== was[0] || G.scrollY !== was[1]) return true;
  if (isInner()) { n.tellHolder(n.thisFrame(), 'scrollKey', k, shift); return true; }
  return false;
}

// ── fingers ──

const fingers = new Map();
// Set while a tap is told as the mouse it also is, for pages that know only that: the pointer events for it have been.
let tap = null, fingerCount = 1;
kinds.Touch = tagged({ Touch: class { constructor(o) { if (!o || o.identifier === undefined || !o.target) refuse('a touch needs `identifier` and `target`'); this[OF] = o; } }}.Touch);
for (const [k, usual] of Object.entries({ identifier: 0, target: null, screenX: 0, screenY: 0, clientX: 0, clientY: 0, pageX: 0, pageY: 0, radiusX: 0, radiusY: 0, rotationAngle: 0, force: 0 })) define(kinds.Touch.prototype, k, { get() { return this[OF][k] ?? usual; }, enumerable: true, configurable: true });
const touchList = l => define(l, 'item', { value: k => l[k] ?? null });
function touchEvent(f, type, m, can = true) {
  const one = z => new kinds.Touch({ identifier: z.id, target: z.at, clientX: z.x, clientY: z.y, screenX: z.x, screenY: z.y, pageX: z.x + G.scrollX, pageY: z.y + G.scrollY, radiusX: 1, radiusY: 1, force: 1 });
  const all = [...fingers.values()].filter(z => z.touches).map(one), gone = type === 'touchend' || type === 'touchcancel', now = gone ? all.filter(z => z.identifier !== f.id) : all;
  return send(f.at, trust(new kinds.TouchEvent(type, { bubbles: true, cancelable: can, composed: true, view: G, ...m, touches: touchList(now), targetTouches: touchList(now.filter(z => z.target === f.at)), changedTouches: touchList(all.filter(z => z.identifier === f.id)) })));
}
// Whether the page leaves it to the browser what a finger does that goes this way.
function mayPan(at, across) {
  for (const z of upFrom(at)) {
    const v = G.getComputedStyle(z).touchAction;
    if (v !== 'auto' && v !== 'manipulation' && !(across ? /pan-(x|left|right)/ : /pan-(y|up|down)/).test(v)) return false;
    if (n.measure(z, 7) && !isScroller(z)) break;
  }
  return true;
}
function panBy(at, dx, dy) {
  for (const z of upFrom(at)) if (!isScroller(z) && z !== document.body && n.measure(z, 7)) { const a = n.scrolled(z, 1), b = n.scrolled(z, 0); scrollBox(z, b + dx, a + dy, true, 'instant'); if (n.scrolled(z, 1) !== a || n.scrolled(z, 0) !== b) return; }
  const was = [G.scrollX, G.scrollY];
  G.scrollBy({ left: dx, top: dy, behavior: 'instant' });
  if (isInner() && G.scrollX === was[0] && G.scrollY === was[1]) n.tellHolder(n.thisFrame(), 'panBy', dx, dy);
}
// The finger is taken from the page: what it goes on to do is scrolling.
function takeFinger(f, o) {
  f.taken = true;
  const e = { ...f.look, clientX: 0, clientY: 0, screenX: 0, screenY: 0, ...o, button: 0, buttons: 0 };
  endFinger(f, 'pointercancel', e);
}
function endFinger(f, how, e) {
  clearTimeout(f.wait); settleHold(f.pid, e);
  for (const y of upFrom(f.at)) n.setBit(y, 2, false);
  const at = holders.get(f.pid).at ?? f.at;
  mouse(at, how, { ...e, cancelable: how === 'pointerup' }, PointerEvent);
  const h = holders.get(f.pid), c = crossing(h.over, null);
  h.wants = null; settleHold(f.pid, e); holders.delete(f.pid);
  if (c) boundary(c, e, 'pointer', PointerEvent);
}
// `kind` is `down`, `move`, `up`, or `leave` when it is lost; `id` is the host's number for the finger.
function touch(kind, id, x, y, mods) {
  const m = modsOf(mods);
  let f = fingers.get(id);
  if (kind === 'down') {
    if (f) touch('leave', id, x, y, mods);
    actedAt = n.clock(); everActed = true; byKeys = false;
    f = { id, x, y, from: [x, y], at: n.at(x, y) ?? document.documentElement, pid: ++fingerCount, first: !fingers.size };
    fingers.set(id, f);
    f.list = !!(n.menu() || dater?.isOpen());
    if (f.list || !f.at) return;
    f.touches = true;
    f.look = { pointerId: f.pid, pointerType: 'touch', isPrimary: f.first };
    const e = { ...f.look, clientX: x, clientY: y, screenX: x, screenY: y, ...m, button: 0, buttons: 1, pressure: 1 };
    holders.set(f.pid, { at: null, wants: null, over: upFrom(f.at) });
    boundary(crossing([], f.at), e, 'pointer', PointerEvent);
    holders.get(f.pid).wants = f.at;
    f.goes = mouse(f.at, 'pointerdown', e, PointerEvent);
    for (const z of upFrom(f.at)) n.setBit(z, 2, true);
    f.still = !touchEvent(f, 'touchstart', m);
    if (!f.still && f.first) f.wait = setTimeout(() => { if (fingers.get(id) !== f || f.far || f.taken) return; f.long = true; if (askMenu(f.at, { ...f.look, clientX: f.x, clientY: f.y, screenX: f.x, screenY: f.y, button: 0, buttons: 0 })) takeFinger(f, m); }, 500);
    return;
  }
  if (!f) return;
  const dx = f.x - x, dy = f.y - y;
  f.x = x; f.y = y;
  if (kind === 'move' && !dx && !dy) return;
  if (Math.hypot(x - f.from[0], y - f.from[1]) > 15) f.far = true;
  if (kind !== 'move') fingers.delete(id);
  if (f.list) {
    if (kind === 'move') { if (f.far) wheel(x, y, 0, dy, mods); return; }
    if (kind === 'up' && !f.far) { pointer('move', x, y, 0, mods); pointer('down', x, y, 0, mods); pointer('up', x, y, 0, mods); }
    return;
  }
  const e = { ...f.look, clientX: x, clientY: y, screenX: x, screenY: y, ...m, button: 0, buttons: 0 };
  if (kind === 'move') {
    if (!f.taken) { settleHold(f.pid, { ...e, button: -1, buttons: 1, pressure: 1 }); mouse(holders.get(f.pid).at ?? n.at(x, y) ?? document.documentElement, 'pointermove', { ...e, button: -1, buttons: 1, pressure: 1, movementX: -dx, movementY: -dy }, PointerEvent); }
    if (!touchEvent(f, 'touchmove', m, !f.panned)) f.still = true;
    if (f.panned) { panBy(f.at, dx, dy); return; }
    if (!f.far || f.still || f.taken || fingers.size > 1) return;
    clearTimeout(f.wait);
    const [ax, ay] = [f.from[0] - x, f.from[1] - y], across = Math.abs(ax) > Math.abs(ay), far = Math.hypot(ax, ay), k = (far - 15) / far;
    if (!mayPan(f.at, across)) { f.still = true; return; }
    f.panned = true; takeFinger(f, m); panBy(f.at, across ? ax * k : 0, across ? 0 : ay * k);
    return;
  }
  if (!f.taken) { endFinger(f, kind === 'up' ? 'pointerup' : 'pointercancel', e); }
  fingers.set(id, f); const goes = touchEvent(f, kind === 'up' ? 'touchend' : 'touchcancel', m, !f.panned); fingers.delete(id);
  if (kind !== 'up' || !goes || f.still || f.far || f.taken || f.long || !f.first) return;
  tap = { ...f.look, quiet: !f.goes };
  try { pointer('move', x, y, 0, mods); pointer('down', x, y, 0, mods); pointer('up', x, y, 0, mods); } finally { tap = null; }
}

// ── what a host wants to know ──

// How the pointer looks: a name as `cursor` has them.
function cursorNow() {
  const { x, y } = last;
  if (n.menu() ? n.menuAt(x, y) : dater?.isOpen() && dater.covers(x, y)) return 'default';
  if (picking && !selection.isCollapsed) return 'text';
  const at = isHeld(1) ?? (x < 0 || y < 0 ? null : n.at(x, y));
  if (!at) return 'default';
  const all = G.getComputedStyle(at).cursor, v = all.slice(all.lastIndexOf(',') + 1).trim();
  if (/^url\(|^(-webkit-)?image-set\(/.test(all)) n.missing('a picture for `cursor`');
  if (v !== 'auto') return /^[a-z-]+$/.test(v) ? v : 'default';
  if (n.edited(at)) return 'text';
  if (n.unpicked(at)) return 'default';
  const p = n.placeAt(x, y, true);
  if (!p || !isText(p[0]) || !at.contains(p[0])) return 'default';
  const r = document.createRange(); r.selectNodeContents(p[0]);
  return [...r.getClientRects()].some(b => x >= b.left && x < b.right && y >= b.top && y < b.bottom) ? 'text' : 'default';
}
const KEYBOARDS = { email: 'email', tel: 'tel', url: 'url', number: 'decimal', search: 'search' };
// What keys a field wants on a screen, and what its Enter says; empty when nobody types.
function keysNow() {
  const at = focused;
  if (!(at && n.here(at)) || isDated(at) || !(n.canType(at) || n.edited(at)) || at.readOnly) return '\n';
  return `${at.inputMode || (at.localName === 'input' && KEYBOARDS[n.type(at)]) || 'text'}\n${at.enterKeyHint}`;
}
