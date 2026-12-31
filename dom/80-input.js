// ── focus ──

// When someone last pressed something, which lets scripts open things for a while, once.
let actedAt = -1e9, everActed = false;
const hasActed = () => everActed;
const isActing = () => n.clock() - actedAt < 5000;
function spendAct() { if (!isActing()) bad('only what someone does can open this', 'NotAllowedError'); actedAt = -1e9; }
let focused = null, backwards = false, byKeys = true;
const topmost = [];
const drop = (l, x) => { const k = l.indexOf(x); if (k >= 0) l.splice(k, 1); };
const FIELDS = { input: 1, select: 1, textarea: 1, button: 1 };
// Those whose `tabIndex` is 0 when nothing says another number.
const TABBED = { __proto__: null, a: 1, area: 1, button: 1, frame: 1, iframe: 1, input: 1, object: 1, select: 1, textarea: 1 };
// The first summary of a details, which is the one that opens it.
function isSummary(x) { if (x.localName !== 'summary' || x.parentNode?.localName !== 'details') return false; for (let y = x.previousElementSibling; y; y = y.previousElementSibling) if (y.localName === 'summary') return false; return true; }
function canFocus(x) {
  if (!x || x.nodeType !== 1 || !n.here(x) || n.off(x)) return false;
  const tag = x.localName;
  if (tag === 'input' && n.type(x) === 'hidden') return false;
  if (x[MAKES]?.own && n.off(x)) return false;
  if (n.isSkipped(x, false)) return false;
  return !!FIELDS[tag] || x.hasAttribute('tabindex') || ((tag === 'a' || tag === 'area') && x.hasAttribute('href')) || (tag === 'a' && !!x.ownerSVGElement && x.hasAttribute('xlink:href')) || (tag === 'summary' && isSummary(x)) || (x.hasAttribute('contenteditable') && n.edited(x)) || tag === 'iframe';
}
// What a script can give the focus besides those, and Tab too when nothing in it takes it, but a click does not.
function rollsOver(x) { if (x.scrollHeight <= x.clientHeight && x.scrollWidth <= x.clientWidth) return false; const c = getComputedStyle(x), goes = v => v === 'auto' || v === 'scroll'; return goes(c.overflowY) && x.scrollHeight > x.clientHeight || goes(c.overflowX) && x.scrollWidth > x.clientWidth; }
function canTake(x) { return canFocus(x) || (x?.nodeType === 1 && n.here(x) && x !== document.documentElement && x !== document.body && !n.isSkipped(x, false) && ((x.localName === 'dialog' && x.open) || (x.localName === 'video' && x.hasAttribute('controls')) || rollsOver(x))); }
let litAround = [], litHosts = [];
// A part of a drawing has no box of its own: it is there when the drawing is and nothing from it up to that is taken out.
function isShownPart(x) { if (getComputedStyle(x).visibility !== 'visible') return false; let y = x; for (; y.ownerSVGElement; y = y.parentElement ?? y.parentNode.host) if (getComputedStyle(y).display === 'none') return false; return isShown(y); }
// Whether there is something of it to see. What is in a canvas stands for what is drawn on it.
const isShown = x => { if (x.ownerSVGElement) return isShownPart(x); if (n.measure(x, 6)) return true; const c = x.closest('canvas'); if (!c || c === x || !n.measure(c, 6)) return false; for (let y = x; y !== c; y = y.parentElement) if (getComputedStyle(y).display === 'none') return false; return true; };
function lit(x, on, seen) {
  // A frame is not what has the focus: that is in it, or its page.
  if (!x || x.localName === 'iframe') return;
  n.setBit(x, 4, on); n.setBit(x, 8, on && seen);
  // What it stood in is remembered, as it can be gone from there by the time it goes out.
  for (const at of litAround) n.setBit(at, 16, false);
  for (const at of litHosts) n.setBit(at, 4, false);
  litAround = []; litHosts = [];
  if (on) for (let at = x; at; at = at.nodeType === 11 ? at.host : at.assignedSlot ?? at.parentNode) if (at.nodeType === 1) { n.setBit(at, 16, true); litAround.push(at); } 
  // Only a shadow that it stands in itself gives its host the focus, not one it is shown in by a slot.
  if (on) for (let r = n.root(x, false); n.isShadow(r); r = n.root(r.host, false)) { n.setBit(r.host, 4, true); litHosts.push(r.host); }
}
// `always` is for a dialog, which takes the focus when nothing in it does. False when the element cannot have it.
function focusOn(x, keys, o, always) {
  if (x) {
    // A host that hands the focus on never has it itself, and nothing changes when nothing in it takes it.
    const s = !always && n.shadowOf(x);
    if (s && n.shade(s, 1)) { if (focused && holdsFlat(x, focused)) return; x = firstFocus(x, true) ?? firstFocus(x, false); if (!x) return false; }
    if (!(always || canTake(x)) || !isShown(x) || shutOut(x)) return false;
  }
  const old = focused;
  if (old === x) return;
  if (nav) nav.focused = true;
  if (old) { changedLast(old); if (n.menu() === old) n.closeMenu(); if (dater && picksFrom(old)) { if (dater.isOpen() === old) dater.close(); if (isDated(old)) dater.leave(old); } if (n.canType(old) && old.localName === 'input') n.showCaret(old, 0); }
  focused = x;
  stoodIn = []; for (let at = x?.parentNode; at; at = at.parentNode ?? at.host) stoodIn.push(at);
  // Someone may be in the page of a frame, or go there.
  if (o !== WAIT && x) { const w = x.localName === 'iframe' ? n.frameOf(x) : -1; if (w >= 0 && n.isNear(w)) n.tellFrame(w, 'takeKeys'); else takeKeys(); }
  if (focused !== x) return;
  if (x && n.edited(x) && !n.canType(x)) { const r = selection[NOW](); if (!r || !x.contains(r.startContainer)) selection.collapse(x, 0); }
  if (isDated(x)) dates().come(x, backwards);
  else if (x && n.canType(x) && lastField !== x) { lastField = x; pickedSoon(x); }
  lit(old, false); lit(x, true, x?.localName === 'iframe' ? false : o?.focusVisible ?? (keys || byKeys || (x && (n.canType(x) || n.edited(x)))));
  if (old) { fire(old, 'blur', { composed: true, relatedTarget: x, view: G }, FocusEvent); if (focused === x) fire(old, 'focusout', { bubbles: true, composed: true, relatedTarget: x, view: G }, FocusEvent); }
  if (x && focused === x) { fire(x, 'focus', { composed: true, relatedTarget: old, view: G }, FocusEvent); if (focused === x) fire(x, 'focusin', { bubbles: true, composed: true, relatedTarget: old, view: G }, FocusEvent); }
}
// Tells the painter what is picked, or where someone types, right before the page is drawn.
function pickedNow() {
  glowNow();
  const at = (focused && n.here(focused)) ? focused : null;
  if (isDated(at)) return n.pickNow(null);
  if (at && n.canType(at)) { const [a, b] = caretOf(at); if (a === b && at.readOnly) return n.pickNow(null); return n.pickNow(at, a, at, b, true, line.upper); }
  const r = selection[NOW]();
  if (!r || (r.collapsed && !(at && n.edited(at) && at.contains(r.startContainer)))) return n.pickNow(null);
  n.pickNow(r.startContainer, r.startOffset, r.endContainer, r.endOffset, false, line.upper);
}
function focusSeen(x, o, keys = false) { if (focused === x) return; focusOn(x, keys, o); if (focused === x && x && !o?.preventScroll) intoView(x, NEEDED); }
// What has the focus is gone or cannot have it any more. One that was taken out hears of it as if it still stood where it was: `stoodIn` has what was around it.
let lastField = null, stoodIn = [];
function lostFocus() {
  const x = focused, o = { composed: true, relatedTarget: null, view: G }, up = n.here(x) ? null : stoodIn.find(y => n.here(y)), top = up ? n.root(x, false) : null;
  focused = null; lit(x, false);
  if (top) top[STOOD] = up;
  try { changedLast(x); fire(x, 'blur', o, FocusEvent); fire(x, 'focusout', { ...o, bubbles: true }, FocusEvent); } finally { if (top) delete top[STOOD]; }
}
// A field that someone typed in says so when it is left.
const typedAt = new WeakMap();
function changedLast(x) { if (typedAt.has(x)) { const was = typedAt.get(x); typedAt.delete(x); if (x.value !== was) n.setBit(x, 2048, true); if (x.value !== was) fire(x, 'change', { bubbles: true }); } }

// ── what a click does ──

const BUSY = 'a[href], audio[controls], button, details, embed, iframe, img[usemap], input:not([type=hidden i]), label, select, textarea, video[controls]';
const isBusy = x => x.nodeType === 1 && x.namespaceURI === SPACES[0] && x.matches(BUSY);
// Finds who has something to do with a click, does what comes before it, and gives back what comes after.
function startAction(way) {
  for (const at of way) {
    if (!isNode(at) || at.nodeType !== 1) continue;
    const tag = at.localName;
    if (tag === 'input') {
      const t = n.type(at);
      if (t === 'hidden') continue;
      // Whoever hears of the click may make another kind of it.
      const after = ev => {
        const t = n.type(at);
        if (ev.defaultPrevented || n.off(at)) return;
        if (t === 'submit' || t === 'image' || t === 'reset') { at[NOW] = ev.isTrusted || !(ev instanceof PointerEvent) ? [Math.round(ev.offsetX) || 0, Math.round(ev.offsetY) || 0] : [0, 0]; const f = n.form(at); if (!f) pressButton(at, 'button', ev.target); else if (t === 'reset') resetForm(f); else submitForm(f, at, ev.isTrusted); }
        else if (t === 'color') { if (n.here(at) && isActing()) dates().open(at); }
        else if (t === 'button') pressButton(at, t, ev.target, ev.isTrusted);
      };
      if (t === 'checkbox') { const was = at.checked, half = at.indeterminate; tick(at, !was); at.indeterminate = false; return ev => { if (ev.defaultPrevented) { tick(at, was); at.indeterminate = half; } else if (n.type(at) !== t) after(ev); else if (n.here(at)) { fire(at, 'input', { bubbles: true, composed: true }); fire(at, 'change', { bubbles: true }); } }; }
      if (t === 'radio') { const was = n.group(at).find(x => x.checked); if (was === at) return () => {}; tick(at, true); return ev => { if (ev.defaultPrevented) { tick(at, false); if (was) tick(was, true); } else if (n.type(at) !== t) after(ev); else if (n.here(at)) { fire(at, 'input', { bubbles: true, composed: true }); fire(at, 'change', { bubbles: true }); } }; }
      return after;
    }
    if (tag === 'button') return ev => {
      if (!ev.defaultPrevented && !n.off(at)) pressButton(at, at.type, ev.target, ev.isTrusted);
    };
    if ((tag === 'a' || tag === 'area') && at.hasAttribute('href')) return ev => { if (!ev.defaultPrevented) follow(at, ev); };
    if (tag === 'summary' && at.parentNode?.localName === 'details' && firstSummary(at.parentNode) === at) return ev => { if (!ev.defaultPrevented) at.parentNode.open = !at.parentNode.open; };
    if (tag === 'label') { const to = at.control; if (!to || way.includes(to)) continue; const inside = way.slice(0, way.indexOf(at)); if (inside.some(isBusy)) return null; return ev => { if (!ev.defaultPrevented && !n.off(to)) { focusOn(to, false); send(to, trust(new PointerEvent('click', { bubbles: true, cancelable: true, composed: true, view: G }))); } }; }
  }
  return null;
}
function follow(a, ev) {
  sendPlans();
  const to = a instanceof HTMLElement ? a.href : address(a.getAttribute('href')) ?? '';
  if (/^javascript:/i.test(to)) { try { n.runScript('javascript:', decodeURIComponent(to.slice(11))); } catch (e) { complain(e); } return; }
  const w = aimAt(a.getAttribute('target') || undefined), file = a.hasAttribute('download'), user = ev.isTrusted;
  const rel = (a.getAttribute('rel') ?? '').toLowerCase().split(/\s+/), mute = rel.includes('noreferrer'), ref = toldBy(a);
  // Whoever follows a link by hand gets a page of the host's, unless that wants all windows here.
  if (w < 0 || ev.ctrlKey || ev.metaKey || ev.shiftKey) { const name = a.getAttribute('target') ?? document.querySelector('base[target]')?.getAttribute('target') ?? '', alone = mute || rel.includes('noopener') || (/^_blank$/i.test(name) && !rel.includes('opener')); if (file || to === '' || ev.ctrlKey || ev.metaKey || ev.shiftKey || !n.popups()[1]) { const who = ref ?? refersTo(); n.go(to, file ? 'download' : 'open', '', undefined, undefined, undefined, who[0], who[1]); } else openAt(to, name, { alone, user, ref }); return; }
  if (file) { setOut({ how: 'push', url: to, by: a, user, file: a.getAttribute('download'), go: () => n.go(to, 'download', a.getAttribute('download') ?? '') }); return; }
  if (w === n.thisFrame()) goTo(to, false, { by: a, user, ref }); else sendWindow(w, to, false, 'get', '', null, { by: a, user, ref });
}
// ── the pointer ──

// What was pressed is nothing any more, so that no click comes of it.
function unpress() { presses = []; pressed = null; }
// `mute`: the page refused the press as a pointer, so it gets none as a mouse until the button is up.
let over = [], mute = false, presses = [], pressed = null, lastClick = null, last = { here: false, x: -1, y: -1, buttons: 0, mods: {} };
const modsOf = k => ({ ctrlKey: !!(k & 1), shiftKey: !!(k & 2), altKey: !!(k & 4), metaKey: !!(k & 8) });
// Only events of the pointer itself have parts of a pixel.
const WHOLE = /^(click|auxclick|contextmenu)$/;
function mouse(at, type, o, C = MouseEvent) { if (C === MouseEvent || WHOLE.test(type)) o = { ...o, clientX: Math.floor(o.clientX), clientY: Math.floor(o.clientY), screenX: Math.floor(o.screenX), screenY: Math.floor(o.screenY) }; return send(at, trust(new C(type, { bubbles: true, cancelable: true, composed: true, view: G, ...o }))); }
const POINTER = { pointerId: 1, pointerType: 'mouse', isPrimary: true };
// Tells of the pointer, but for a tap, of which that is told already.
const tellPointer = (at, type, o) => tap ? true : mouse(at, type, o, PointerEvent);
const upFrom = x => { const l = []; for (let at = x; at; at = at.nodeType === 11 ? at.host : at.assignedSlot ?? at.parentNode) if (at.nodeType === 1) l.push(at); return l; };
const stillThere = way => way.find(y => n.here(y)) ?? document.documentElement;
// What a pointer leaves and what it comes to: `was` is what it was over, the innermost first. Of what is gone from the page nothing is told, but it comes anew to what is there in its place.
function crossing(was, x) {
  const now = upFrom(x), on = was.filter(y => n.here(y)), gone = was.length > 0 && on[0] !== was[0], from = gone ? null : on[0] ?? null, to = now[0] ?? null;
  return from === to && !gone ? null : { now, from, to, out: on.filter(y => !now.includes(y)), into: now.filter(y => !on.includes(y)).reverse() };
}
function boundary({ from, to, out, into }, o, name, C) {
  const quiet = { ...o, bubbles: false, cancelable: false, composed: false };
  if (from) mouse(from, name + 'out', { ...o, relatedTarget: to }, C);
  for (const y of out) mouse(y, name + 'leave', { ...quiet, relatedTarget: to }, C);
  if (to) mouse(to, name + 'over', { ...o, relatedTarget: from }, C);
  for (const y of into) mouse(y, name + 'enter', { ...quiet, relatedTarget: from }, C);
}
// The mouse is over `x` now; `between` comes after what is told of it as a pointer, and before what is told of it as a mouse.
function hover(x, o, between) {
  const was = over, c = crossing(was, x);
  if (c) {
    over = c.now;
    for (const y of was) if (!over.includes(y)) n.setBit(y, 1, false);
    for (const y of c.into) n.setBit(y, 1, true);
    o = { ...o, movementX: 0, movementY: 0 };
    if (!tap) boundary(c, { ...o, ...POINTER, button: o.button ?? -1 }, 'pointer', PointerEvent);
  }
  between?.();
  if (c && !tap?.quiet) boundary(c, { ...o, button: 0 }, 'mouse', MouseEvent);
}
// After something was scrolled a mouse at rest is over what is there now, as if it had moved, but nobody hears of a move. Not with a button down.
function restOver() {
  slid = false;
  if (!last.here || last.buttons || isHeld(1) || n.menu()) return;
  const { x, y, mods } = last;
  hover(n.at(x, y) ?? document.documentElement, { clientX: x, clientY: y, screenX: x, screenY: y, buttons: 0, ...mods });
}
// `kind` is `move`, `down`, `up` or `leave`, `button` 0 to 2 as in `MouseEvent`, `mods` 1 for control, 2 shift, 4 alt, 8 meta.
function pointer(kind, x, y, button, mods) {
  const was = holders.get(1).at;
  byPointer(kind, x, y, button, mods);
  // Whoever held it has let it go, and it is over what is there again.
  if (was && !holders.get(1).at && kind === 'up') hover(n.at(x, y) ?? document.documentElement, { clientX: x, clientY: y, screenX: x, screenY: y, buttons: last.buttons, button, ...modsOf(mods) });
}
function byPointer(kind, x, y, button, mods) {
  const m = modsOf(mods), bit = [1, 4, 2][button] ?? 0;
  const o = { clientX: x, clientY: y, screenX: x, screenY: y, movementX: kind === 'move' && last.x >= 0 ? Math.floor(x) - Math.floor(last.x) : 0, movementY: kind === 'move' && last.x >= 0 ? Math.floor(y) - Math.floor(last.y) : 0, ...m };
  last = { here: kind !== 'leave' && !tap, x, y, buttons: kind === 'down' ? last.buttons | bit : kind === 'up' ? last.buttons & ~bit : last.buttons, mods: m };
  o.buttons = last.buttons;
  if (kind === 'leave') { hover(null, o); return; }
  byKeys = false;
  if (kind !== 'move') { actedAt = n.clock(); everActed = true; line.column = null; line.upper = false; }
  const open = n.menu();
  if (open) {
    const to = n.menuAt(x, y);
    if (kind === 'move') { if (to && to !== true) n.menuLit(to); if (to) return; }
    else if (kind === 'down') { if (!to) { n.closeMenu(); unpress(); } return; }
    else if (to) { unpress(); if (to !== true) settleMenu(open, to); return; }
  }
  if (dater?.isOpen() && dater.point(kind, x, y)) { if (kind !== 'move') unpress(); return; }
  if (!tap && kind !== 'enter') settleHold(1, { ...o, ...POINTER, button: kind === 'move' ? -1 : button, movementX: 0, movementY: 0 });
  const found = isHeld(1) ?? n.at(x, y) ?? document.documentElement;
  if (!found) return;
  hover(found, o);
  // It went on to a frame in here.
  if (kind === 'enter') return;
  const way = upFrom(found);
  let at = found;
  if (kind === 'move') { tellPointer(at, 'pointermove', { ...o, ...POINTER, button: -1 }); at = stillThere(way); if (!tap?.quiet && !mute) mouse(at, 'mousemove', o); const g = pressed && last.buttons & 1 && pressed.grab; if (g && farEnough(g, x, y)) { pressed.grab = null; pressed.pick = null; if (lift(g, mods, at)) return; } if (pressed && last.buttons & 1) { drag(at, x); if (picking) pickTo(x, y); else if (pressed.from !== undefined && n.here(pressed.field)) { const k = n.letterAt(pressed.field, x, y), a = pressed.from; if (k !== a || caretOf(pressed.field)[0] !== caretOf(pressed.field)[1]) { picked(pressed.field, Math.min(a, k), Math.max(a, k), k < a ? 'backward' : 'forward'); n.showCaret(pressed.field, k); } } } return; }
  if (kind === 'down') {
    if (at.localName !== 'iframe') takeKeys();
    pressedLast = at;
    const goes = tap ? !tap.quiet : tellPointer(at, last.buttons === bit ? 'pointerdown' : 'pointermove', { ...o, ...POINTER, button, pressure: 0.5 }) && !mute;
    if (!goes && !tap) mute = true;
    at = stillThere(way);
    const again = lastClick && lastClick.at === found && lastClick.button === button && n.clock() - lastClick.time < 500 && Math.abs(lastClick.x - x) + Math.abs(lastClick.y - y) < 6 ? lastClick.count + 1 : 1;
    // With the left button down another one is a press of its own.
    const one = presses[button] = { at, count: again, button }, main = button === 0 || !(last.buttons & 1);
    if (main) { pressed = one; for (const y of upFrom(at)) n.setBit(y, 2, true); }
    if (goes ? !n.off(at) && !mouse(at, 'mousedown', { ...o, button, detail: again }) : true) { if (button === 2) askMenu(at, { ...o, button }); return; }
    const to = upFrom(found).find(z => canFocus(z) || (n.shadowOf(z) && n.shade(n.shadowOf(z), 1)));
    const label = !to && found.closest?.('label')?.control;
    if (!label) focusOn(to ?? null, false);
    if (button === 2) askMenu(n.here(at) ? at : document.documentElement, { ...o, button });
    if (button !== 0) return;
    if (to && opensList(to)) { n.openMenu(to); return; }
    if (isDated(to)) { dates().press(to, x); return; }
    // What is picked stays so until it is clear that it is not to be dragged.
    const grab = pressed && again === 1 && !m.shiftKey ? grabAt(found, x, y) : null;
    if (grab) { grab.x = x; grab.y = y; pressed.grab = grab; if (grab.sort === 'field' || grab.sort === 'text') { pressed.pick = { found, to, x, y }; return; } }
    if (to && pressed) { pressed.field = to; putCaret(to, x, y, again); }
    if (!to || !FIELDS[to.localName]) pickFrom(found, x, y, again, m.shiftKey); else picking = null;
    if (to && to.localName === 'input' && n.type(to) === 'range') drag(to, x);
    return;
  }
  const p = presses[button];
  presses[button] = undefined;
  if (p?.pick && p.pick.x === x && p.pick.y === y) { const { found, to } = p.pick; if (to && n.here(to)) putCaret(to, x, y, 1); if (n.here(found) && (!to || !FIELDS[to.localName])) pickFrom(found, x, y, 1, false); }
  if (pressed === p) { pressed = null; picking = null; }
  if (p) for (const z of upFrom(p.at)) n.setBit(z, 2, false);
  tellPointer(at, last.buttons ? 'pointermove' : 'pointerup', { ...o, ...POINTER, button });
  at = stillThere(way);
  if (!n.off(at) && !tap?.quiet && !mute) mouse(at, 'mouseup', { ...o, button, detail: p ? p.count : 1 });
  if (!last.buttons) mute = false;
  const holder = isHeld(1);
  if (!tap && !last.buttons) { holders.get(1).wants = null; settleHold(1, { ...o, ...POINTER, button }); }
  if (p && p.button === 0 && (topmost.length || document.querySelector('dialog[open]'))) pressedOutside(p.at, found, x, y);
  if (p && typedAt.has(p.at) && p.at.localName === 'input' && n.type(p.at) === 'range') changedLast(p.at);
  if (!p || p.button !== button) return;
  const ups = upFrom(p.at), both = holder ?? upFrom(found).find(z => ups.includes(z));
  if (!both || !n.here(both)) return;
  lastClick = { at: found, button, x, y, count: p.count, time: n.clock() };
  if (upFrom(both).some(z => FIELDS[z.localName] && n.off(z))) return;
  if (button === 0) { mouse(both, 'click', { ...o, ...(tap ?? POINTER), button, detail: p.count }, PointerEvent); if (p.count === 2) mouse(both, 'dblclick', { ...o, button, detail: 2 }); }
  else { mouse(both, 'auxclick', { ...o, ...POINTER, button, detail: p.count }, PointerEvent); }
}
function drag(at, x) { const f = pressed && pressed.at; if (!f || f.localName !== 'input' || n.type(f) !== 'range' || n.off(f)) return; const r = f.getBoundingClientRect(), lo = +f.min || 0, hi = f.max === '' ? 100 : +f.max, was = f.value; if (!typedAt.has(f)) typedAt.set(f, was); f.value = String(lo + (hi - lo) * Math.min(1, Math.max(0, (x - r.left - 8) / Math.max(1, r.width - 16)))); if (f.value !== was) fire(f, 'input', { bubbles: true, composed: true }); }
// ── what is picked with the pointer, and copied ──

const LETTER = /[\p{L}\p{M}\p{N}_]/u;
// The word around a place: the letters there, or else the run of spaces or signs.
function wordAt(v, k) {
  const kind = c => c === undefined ? 0 : LETTER.test(c) ? 1 : /\s/.test(c) ? 2 : 3, sort = kind(v[k]) === 1 || !k ? kind(v[k]) : kind(v[k - 1]) === 1 ? 1 : kind(v[k]) || kind(v[k - 1]);
  let a = k, b = k;
  while (a > 0 && kind(v[a - 1]) === sort) a--;
  while (b < v.length && kind(v[b]) === sort) b++;
  return [a, b];
}
const isBlock = x => x.nodeType === 1 && !/^(inline|contents|none)/.test(getComputedStyle(x).display);
// Where picking starts: at the letter under the pointer, with its word or its whole block at the second and third press.
let picking = null;
function pickFrom(at, x, y, count, on) {
  picking = null;
  if (at.closest?.('button, select, input, textarea, summary, label') && !n.edited(at)) return;
  // Something that can be dragged goes along with the pointer, and what cannot be picked leaves alone what is.
  if (pressed?.grab && !pressed.pick || n.unpicked(at)) return;
  let within = at; while (within && !(within.nodeType === 1 && n.edited(within))) within = within.parentNode;
  const host = within && edits().hostOf(within), p = host ? n.placeIn(host, x, y) ?? [host, 0] : n.placeAt(x, y, true);
  line.upper = !!p?.[2];
  if (host) edits().forget();
  if (!p) { selection.removeAllRanges(); return; }
  if (!fire(p[0], 'selectstart', { bubbles: true, cancelable: true })) return;
  const [node, k] = p;
  if (on && selection.rangeCount) { selection.extend(node, k); picking = { ends: [[selection.anchorNode, selection.anchorOffset]], host }; return; }
  if (count === 2 && isText(node)) { const [a, b] = wordAt(node.data, k); selection.setBaseAndExtent(node, a, node, b); picking = { ends: [[node, a], [node, b]], words: true, host }; return; }
  if (count >= 3) { let b = isText(node) ? node.parentNode : node; while (b !== host && b.parentNode && b.parentNode.nodeType === 1 && !isBlock(b)) b = b.parentNode; selection.selectAllChildren(b); return; }
  selection.collapse(node, k); line.upper = !!p[2];
  picking = { ends: [[node, k]], host };
}
function pickTo(x, y) {
  x = Math.min(Math.max(x, 0), G.innerWidth - 1); y = Math.min(Math.max(y, 0), G.innerHeight - 1);
  const p = picking.host ? n.here(picking.host) ? n.placeIn(picking.host, x, y) : null : n.placeAt(x, y, true);
  if (!p || !n.here(picking.ends[0][0])) return;
  let [node, k] = p; const [a, b = a] = picking.ends, back = compare(node, k, a[0], a[1]) < 0, from = back ? b : a;
  if (picking.words && isText(node)) { const w = wordAt(node.data, k); k = back ? w[0] : w[1]; }
  if (selection.focusNode !== node || selection.focusOffset !== k || selection.anchorNode !== from[0] || selection.anchorOffset !== from[1]) selection.setBaseAndExtent(from[0], from[1], node, k);
}
function pickAll() { const at = focused; if (isDated(at)) return; if (at && n.canType(at)) picked(at, 0, at.value.length); else { const h = at && n.edited(at) ? edits().hostOf(at) : null; if (h) edits().pickAll(h); else selection.selectAllChildren(document.body ?? document.documentElement); } }
// Hands what is picked to the host, unless a script has something else to hand over. False when there is nothing.
function copyOut(cut) {
  const at = focused && n.canType(focused) ? focused : null, to = at ?? (selection.rangeCount ? selection.anchorNode.nodeType === 1 ? selection.anchorNode : selection.anchorNode.parentNode : document.body), all = new DataTransfer();
  if (!to) return false;
  const [a, b] = at ? caretOf(at) : [0, 0], goes = fire(to, cut ? 'cut' : 'copy', { bubbles: true, cancelable: true, composed: true, clipboardData: all }, kinds.ClipboardEvent);
  const s = !goes ? all.getData('text/plain') : at ? n.type(at) === 'password' ? '' : at.value.slice(a, b) : selection.toString(), html = !goes ? all.getData('text/html') : at || selection.isCollapsed ? '' : pickedMarkup();
  if (!s && !html) return false;
  n.go(s, 'copy', html);
  if (cut && goes) { if (at && !at.readOnly) type_in(at, '', 'deleteByCut'); else if (!at && n.edited(to)) edits().takeOut(edits().hostOf(to), true, 'letter', 'deleteByCut'); }
  return true;
}

// What is picked as markup, with the elements around it that say how it looks.
function pickedMarkup() {
  const r = selection[NOW](), top = r.commonAncestorContainer; let p = r.cloneContents();
  for (let at = top.nodeType === 1 ? top : top.parentNode; at && at.nodeType === 1 && /^(a|abbr|b|code|del|em|h[1-6]|i|ins|kbd|li|ol|pre|s|samp|small|strike|strong|sub|sup|table|tbody|td|tfoot|th|thead|tr|u|ul|var)$/.test(at.localName); at = at.parentNode) { const c = at.cloneNode(false), q = n.piece(); c.appendChild(p); q.appendChild(c); p = q; }
  const d = n.element('div', 0); d.appendChild(p); return d.innerHTML;
}

// ── the list of a `<select>` ──

const opensList = x => x.localName === 'select' && !x.multiple && !(x.size > 1) && !n.off(x);
function settleMenu(at, to) { n.closeMenu(); const k = to ? n.options(at).indexOf(to) : -1; if (k >= 0 && k !== at.selectedIndex) choose(at, k); }
// The option a key brings someone to.
function optionBy(at, i, k, text) {
  const l = n.options(at), good = x => !n.off(x) && !x.hidden;
  if (k === 'ArrowDown' || k === 'ArrowRight') return l.findIndex((x, j) => j > i && good(x));
  if (k === 'ArrowUp' || k === 'ArrowLeft') return l.findLastIndex((x, j) => j < i && good(x));
  if (k === 'Home' || k === 'PageUp') return l.findIndex(good);
  if (k === 'End' || k === 'PageDown') return l.findLastIndex(good);
  if (!text) return -1;
  // Letters soon after each other make one word; the same one again goes on to the next.
  const now = n.clock(); sought = now - soughtAt < 1000 ? sought + k.toLowerCase() : k.toLowerCase(); soughtAt = now;
  const same = [...sought].every(c => c === sought[0]), s = same ? sought[0] : sought, starts = x => good(x) && x.text.trim().toLowerCase().startsWith(s), next = l.findIndex((x, j) => (same ? j > i : j >= i) && starts(x));
  return next >= 0 ? next : l.findIndex(starts);
}
let sought = '', soughtAt = -1e9;
// Anything but these keys puts someone at the start of the line below.
function putCaret(at, x, y, count) { if (!n.canType(at) && !(at.localName === 'input' && TEXTS[n.type(at)])) return; const k = n.letterAt(at, x, y), v = at.value; if (count === 3) return picked(at, 0, v.length); if (count === 2) { const [a, b] = wordAt(v, k); return picked(at, a, b); } if (last.mods.shiftKey) { const [a, b] = caretOf(at), from = at[QUIET] === 'backward' ? b : a; picked(at, Math.min(from, k), Math.max(from, k), k < from ? 'backward' : 'forward'); pressed.from = from; return; } picked(at, k, k); pressed.from = k; }
// `quiet` is when a frame in here had nothing left to scroll, `fixed` when this page does not scroll by hand.
function wheel(x, y, dx, dy, mods, quiet, fixed) {
  if (n.menu()) { if (n.menuAt(x, y)) { n.menuWheel(dy); return true; } n.closeMenu(); }
  if (dater?.isOpen() && dater.wheel(x, y, dy)) return true;
  const at = n.at(x, y) ?? document.documentElement;
  if (!at) return true;
  if (!quiet && !mouse(at, 'wheel', { clientX: x, clientY: y, deltaX: dx, deltaY: dy, ...modsOf(mods) }, kinds.WheelEvent)) return true;
  for (const z of upFrom(at)) if (!rollsOver(z) && z !== document.body && n.measure(z, 7)) { const a = n.scrolled(z, 1), b = n.scrolled(z, 0); scrollBox(z, b + dx, a + dy, true, 'instant'); if (n.scrolled(z, 1) !== a || n.scrolled(z, 0) !== b) return true; }
  if (fixed) return false;
  const was = [G.scrollX, G.scrollY];
  G.scrollBy({ left: dx, top: dy, behavior: 'instant' });
  // At its end the page around a frame goes on.
  return G.scrollX !== was[0] || G.scrollY !== was[1];
}

// ── keys ──

const CODES = { Enter: 13, Tab: 9, Escape: 27, Backspace: 8, Delete: 46, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, Home: 36, End: 35, PageUp: 33, PageDown: 34, ' ': 32, Shift: 16, Control: 17, Alt: 18, Meta: 91, ContextMenu: 93, CapsLock: 20, Insert: 45 };
const SIGN_KEYS = { ';': 186, ':': 186, '=': 187, '+': 187, ',': 188, '<': 188, '-': 189, _: 189, '.': 190, '>': 190, '/': 191, '?': 191, '`': 192, '~': 192, '[': 219, '{': 219, '\\': 220, '|': 220, ']': 221, '}': 221, "'": 222, '"': 222, ')': 48, '!': 49, '@': 50, '#': 51, $: 52, '%': 53, '^': 54, '&': 55, '*': 56, '(': 57 };
const codeOf = k => CODES[k] ?? SIGN_KEYS[k] ?? (/^F\d+$/.test(k) ? 111 + +k.slice(1) : k.length === 1 ? k.toUpperCase().charCodeAt(0) : 0);
function key(kind, k, code, mods, repeat) {
  const at = focused ?? document.body ?? document.documentElement, m = modsOf(mods);
  if (!at) return false;
  const o = { key: k, code: code || (/^[a-z]$/i.test(k) ? 'Key' + k.toUpperCase() : /^\d$/.test(k) ? 'Digit' + k : k === ' ' ? 'Space' : k), keyCode: codeOf(k), which: codeOf(k), repeat, bubbles: true, cancelable: true, composed: true, view: G, ...m };
  // From the first key on it shows where the focus is, also when that came by the mouse.
  if (focused && kind === 'down' && !m.ctrlKey && !m.altKey && !m.metaKey && !/^(Shift|Control|Alt|Meta|CapsLock)$/.test(k)) n.setBit(focused, 8, true);
  byKeys = true; if (k !== 'Escape') { actedAt = n.clock(); everActed = true; }
  const list = n.menu();
  if (list && kind !== 'up') {
    if (k === 'Escape') { n.closeMenu(); return true; }
    if (k === 'Enter' || k === 'Tab' || (k === ' ' && n.clock() - soughtAt > 1000)) { settleMenu(list, n.menuLit()); if (k !== 'Tab') return true; }
    else { const l = n.options(list), to = optionBy(list, l.indexOf(n.menuLit()), k, [...k].length === 1 && !m.ctrlKey && !m.metaKey); if (to >= 0) n.menuLit(l[to], true); return true; }
  }
  if (dater?.isOpen() && kind !== 'up') { dater.cardKey(k, m); return true; }
  if (kind === 'up') { const goes = fire(at, 'keyup', o, KeyboardEvent); if (goes && k === ' ' && isButton(at) && pressed === at) at.click(); pressed = null; return goes; }
  if (!fire(at, 'keydown', o, KeyboardEvent)) return false;
  const text = k.length === 1 || [...k].length === 1, plain = !m.ctrlKey && !m.metaKey && !m.altKey;
  if ((text || k === 'Enter') && plain && !fire(at, 'keypress', { ...o, charCode: k === 'Enter' ? 13 : k.codePointAt(0), keyCode: k === 'Enter' ? 13 : k.codePointAt(0) }, KeyboardEvent)) return false;
  return doKey(focused ?? at, k, m, text && plain);
}
const isButton = x => x.localName === 'button' || x.localName === 'summary' || (x.localName === 'input' && ['button', 'submit', 'reset', 'checkbox', 'radio', 'image', 'color', 'file'].includes(n.type(x)));
// Where across the arrows up and down try to stay, and whether someone is at the end of a line that goes on below and not at the start of that.
const line = { column: null, upper: false };
function doKey(at, k, m, text) {
  if (!/^(Arrow(Up|Down)|Page.*)$/.test(k)) line.column = null;
  const tag = at.localName, types = n.canType(at), type = tag === 'input' ? n.type(at) : tag;
  if (k === 'ContextMenu' || (k === 'F10' && m.shiftKey)) { menuByKey(at, m); return true; }
  if (type !== tag && isDated(at) && dates().key(at, k, m, text)) return true;
  if (k === 'Tab') { backwards = m.shiftKey; nextFocus(m.shiftKey); backwards = false; return true; }
  if (k === 'Escape') return closeTop();
  if (types && (tag === 'textarea' || TEXTS[type] || type === 'number')) {
    if (k === 'Delete' && m.shiftKey && !m.ctrlKey) return copyOut(true);
    if (m.ctrlKey || m.metaKey) {
      const key = k.toLowerCase(), v = at.value, [a, b] = caretOf(at), from = at[QUIET] === 'backward' ? a : b, other = from === a ? b : a;
      if (key === 'a') { at.select(); return true; }
      if (key === 'c' || key === 'x') return copyOut(key === 'x');
      if (key === 'z' || key === 'y') { edits().turnBack(key === 'y' || m.shiftKey); return true; }
      if (k === 'ArrowLeft' || k === 'ArrowRight' || k === 'Home' || k === 'End') { const to = k === 'Home' ? 0 : k === 'End' ? v.length : n.wordFrom(v, from, k === 'ArrowLeft'); m.shiftKey ? picked(at, Math.min(to, other), Math.max(to, other), to < other ? 'backward' : 'forward') : picked(at, to, to); n.showCaret(at, to); return true; }
      if ((k === 'Backspace' || k === 'Delete') && !at.readOnly) { const to = a === b ? n.wordFrom(v, a, k === 'Backspace') : b, from = a; type_in(at, '', a !== b ? k === 'Delete' ? 'deleteContentForward' : 'deleteContentBackward' : k === 'Delete' ? 'deleteWordForward' : 'deleteWordBackward', false, [Math.min(from, to), Math.max(from, to)]); return true; }
      return false;
    }
    if (text) { type_in(at, k, 'insertText'); return true; }
    const v = at.value, a = n.caret(at)?.[0] ?? v.length, b = n.caret(at)?.[1] ?? v.length;
    switch (k) {
      case 'Enter': if (tag === 'textarea') { type_in(at, '\n', 'insertLineBreak'); return true; } break;
      case 'Backspace': if (a !== b) type_in(at, '', 'deleteContentBackward'); else { const w = a && [...new Intl_segments(v.slice(0, a))].at(-1).length; type_in(at, '', 'deleteContentBackward', false, [a - w, a]); } return true;
      case 'Delete': if (a !== b) type_in(at, '', 'deleteContentForward'); else type_in(at, '', 'deleteContentForward', false, [b, b + (b < v.length ? [...new Intl_segments(v.slice(b))][0].length : 0)]); return true;
      case 'ArrowLeft': case 'ArrowRight': { const back = k === 'ArrowLeft', from = (at[QUIET] || 'none') === 'backward' ? a : b, other = from === a ? b : a; let to = from; if (a !== b && !m.shiftKey) to = back ? a : b; else if (back && from > 0) to = from - (v.codePointAt(from - 2) > 0xFFFF ? 2 : 1); else if (!back && from < v.length) to = from + (v.codePointAt(from) > 0xFFFF ? 2 : 1); if (m.shiftKey) picked(at, Math.min(to, other), Math.max(to, other), to < other ? 'backward' : 'forward'); else picked(at, to, to); n.showCaret(at, to); return true; }
      case 'PageUp': case 'PageDown': {
        if (tag !== 'textarea') break;
        const back = (at[QUIET] || 'none') === 'backward', other = back ? b : a, lines = Math.max(1, Math.floor(at.clientHeight * 0.875 / (parseFloat(getComputedStyle(at).lineHeight) || parseFloat(getComputedStyle(at).fontSize) * 1.2)));
        let to = back ? a : b;
        for (let i = 0; i < lines; i++) { const [k2, x, end] = n.lineMove(at, to, k === 'PageUp' ? -1 : 1, line.column, line.upper); line.column = x; line.upper = end; if (k2 === to) break; to = k2; }
        m.shiftKey ? picked(at, Math.min(to, other), Math.max(to, other), to < other ? 'backward' : 'forward') : picked(at, to, to);
        n.showCaret(at, to, line.upper); return true;
      }
      case 'Home': case 'End': case 'ArrowUp': case 'ArrowDown': {
        if (/^A/.test(k) && tag !== 'textarea') { if (type === 'number') break; }
        const back = (at[QUIET] || 'none') === 'backward', from = back ? a : b, other = back ? b : a, [to, x, end] = n.lineMove(at, from, { Home: -2, End: 2, ArrowUp: -1, ArrowDown: 1 }[k], line.column, line.upper || (a !== b && !back));
        if (/^A/.test(k)) line.column = x;
        m.shiftKey ? picked(at, Math.min(to, other), Math.max(to, other), to < other ? 'backward' : 'forward') : picked(at, to, to);
        line.upper = end; n.showCaret(at, to, end); return true;
      }
    }
  }
  if ((type === 'number' || type === 'range') && !at.readOnly) { const by = { ArrowUp: 1, ArrowDown: -1, ArrowRight: type === 'range' ? 1 : 0, ArrowLeft: type === 'range' ? -1 : 0 }[k]; if (by) { const was = at.value; stepBy(at, by); if (at.value !== was && type === 'number') { const now = at.value; n.setValue(at, was); if (!fire(at, 'beforeinput', { bubbles: true, composed: true, cancelable: true, inputType: 'insertReplacementText', data: now }, InputEvent) || focused !== at) return true; n.setValue(at, now); at[IN] = true; n.showCaret(at, now.length, now.length); } if (at.value !== was) { fire(at, 'input', { bubbles: true, composed: true }); fire(at, 'change', { bubbles: true }); } return true; } }
  if (type === 'radio' && /^Arrow/.test(k)) { const g = n.group(at).filter(x => !n.off(x)), i = g.indexOf(at), to = g[(i + (k === 'ArrowUp' || k === 'ArrowLeft' ? g.length - 1 : 1)) % g.length]; if (to && to !== at) { focusOn(to, true); to.click(); } return true; }
  if (tag === 'select' && !at.multiple) { if (opensList(at) && ((k === ' ' && n.clock() - soughtAt > 1000) || k === 'F4' || (m.altKey && (k === 'ArrowDown' || k === 'ArrowUp')))) { n.openMenu(at); return true; } const i = at.selectedIndex, to = optionBy(at, i, k, text); if (to >= 0 && to !== i) choose(at, to); return to >= 0; }
  const host = !types && n.edited(at) ? edits().hostOf(selection[NOW]() && at.contains(selection.anchorNode) ? selection.anchorNode : at) ?? edits().hostOf(at) : null;
  if (host && !((m.ctrlKey || m.metaKey) && /^[acx]$/i.test(k)) && edits().key(host, k, m, text)) return true;
  if (host && text) return false;
  if (k === 'Enter') {
    if (tag === 'a' || isButton(at) && type !== 'checkbox' && type !== 'radio') { at.click(); return true; }
    if (tag === 'input') { const f = n.form(at); changedLast(at); if (types) typedAt.set(at, at.value); if (f) { const by = n.controls(f).find(x => (x.localName === 'button' && x.type === 'submit') || (x.localName === 'input' && ['submit', 'image'].includes(n.type(x)))); if (by) { if (!n.off(by)) by.click(); } else if (n.controls(f).filter(x => x.localName === 'input' && (TEXTS[n.type(x)] || n.type(x) === 'number' || isDated(x))).length < 2) submitForm(f, null); return true; } }
    return false;
  }
  if (k === ' ' && isButton(at)) { pressed = at; return true; }
  // With shift what is picked grows, also where nobody can type.
  if (!types && !host && m.shiftKey && MOVES[k] && !selection.isCollapsed) { edits().modify('extend', ...MOVES[k][+(m.ctrlKey || m.metaKey)]); return true; }
  if (m.ctrlKey || m.metaKey) { const key = k.toLowerCase(); if (key === 'a') { pickAll(); return true; } if (key === 'c' || key === 'x') return copyOut(key === 'x'); if (!/^(Home|End)$/.test(k)) return false; }
  if (!types && !m.altKey) return scrollKey(focused ?? ((pressedLast && n.here(pressedLast)) ? pressedLast : document.body ?? document.documentElement), k, m.shiftKey);
  return false;
}
const MOVES = { ArrowLeft: [['left', 'character'], ['left', 'word']], ArrowRight: [['right', 'character'], ['right', 'word']], ArrowUp: [['backward', 'line'], ['backward', 'paragraph']], ArrowDown: [['forward', 'line'], ['forward', 'paragraph']], Home: [['backward', 'lineboundary'], ['backward', 'documentboundary']], End: [['forward', 'lineboundary'], ['forward', 'documentboundary']] };
// What someone sees as one letter, near enough: accents and what is joined to it go along.
class Intl_segments { constructor(s) { this.s = s; } *[Symbol.iterator]() { let at = ''; for (const c of this.s) { if (at && (/^[\p{M}\u200d\ufe0f\u{1f3fb}-\u{1f3ff}]$/u.test(c) || at.endsWith('\u200d'))) at += c; else { if (at) yield at; at = c; } } if (at) yield at; } }
// `span`: from where to where it goes in place of what is there, when that is not what is picked.
function type_in(at, s, how, quiet, span) {
  if (isDated(at)) { dates().take(at, s, how === 'insertText'); return; }
  if (!typedAt.has(at)) typedAt.set(at, at.value);
  const o = { bubbles: true, composed: true, inputType: how, data: how === 'insertText' || how === 'insertFromPaste' || how === 'insertFromDrop' ? s : null };
  if (!quiet && !fire(at, 'beforeinput', { ...o, cancelable: true }, InputEvent)) return;
  const v = at.value, was = n.caret(at) ?? [v.length, v.length], [a, b] = span ?? was, most = parseInt(at.getAttribute('maxlength'), 10);
  if (most >= 0) s = s.slice(0, Math.max(0, most - (v.length - (b - a))));
  if (at.localName !== 'textarea') s = s.replace(/[\r\n]/g, '');
  if (!s && a === b) return;
  // A number that is not finished yet stays as it is typed.
  n.setValue(at, v.slice(0, a) + s + v.slice(b)); n.setCaret(at, a + s.length, a + s.length); at[IN] = true; n.showCaret(at, a + s.length); line.upper = false;
  edits().typed(at, v, was, how === 'insertText' && s.length < 3 || how === 'insertLineBreak' ? 1 : /^delete(Content|Word)/.test(how) ? 2 : 0);
  fire(at, 'input', o, InputEvent);
}
function choose(at, k) { at.selectedIndex = k; fire(at, 'input', { bubbles: true, composed: true }); fire(at, 'change', { bubbles: true }); }
// More text than a key gives: pasted, or from what puts characters together.
function text(s) { const at = focused; if (!at) return false; if (n.canType(at)) { type_in(at, s, 'insertText'); return true; } const host = n.edited(at) && selection[NOW]() ? edits().hostOf(at.contains(selection.anchorNode) ? selection.anchorNode : at) : null; if (!host) return false; edits().type(host, s.replace(/\r\n?/g, '\n')); return true; }
// Of radio buttons that belong together Tab goes to one: the one that is on, or else the first. From one of them it goes on past the others.
function inTurn(x, back) {
  const g = n.group(x).filter(y => !n.off(y)), on = g.find(y => y.checked), first = on ?? g[0];
  return first ? x === first && !(focused && !on && g.includes(focused)) : true;
}
const holdsFocusable = x => { for (const y of n.kidElements(x)) if ((canFocus(y) && n.measure(y, 6)) || holdsFocusable(y)) return true; return false; };
function nextFocus(back) {
  const modal = topmost.findLast(x => n.bit(x, 64)), from = modal ?? document, list = [];
  const go = r => { for (const x of n.kidElements(r)) { const t = x.getAttribute('tabindex'); if ((canFocus(x) || (t === null && rollsOver(x) && x !== document.documentElement && x !== document.body && canTake(x) && !holdsFocusable(x))) && !(parseInt(t, 10) < 0) && n.measure(x, 6) && (x === focused || !(x.localName === 'input' && n.type(x) === 'radio') || inTurn(x, back))) list.push(x); if (x.hasAttribute('inert')) continue; const s = n.shadowOf(x); if (s) go(s); go(x); } };
  go(from);
  const order = list.map((x, i) => [Math.max(0, parseInt(x.getAttribute('tabindex'), 10) || 0) || Infinity, i, x]).sort((a, b) => a[0] === b[0] ? a[1] - b[1] : a[0] - b[0]).map(x => x[2]);
  const i = order.indexOf(focused);
  // Past the last one in a frame comes what is after the frame.
  if (isInner() && (back ? i <= 0 && (i === 0 || !order.length) : i === order.length - 1)) { if (focused) focusOn(null, true); n.tellHolder(n.thisFrame(), 'tabOn', back); return; }
  if (!order.length) return;
  const to = order[i < 0 ? (back ? order.length - 1 : 0) : (i + (back ? order.length - 1 : 1)) % order.length];
  if (to.localName === 'iframe' && n.frameOf(to) >= 0) { focused = to; n.tellFrame(n.frameOf(to), 'tabIn', back); return; }
  focusSeen(to, null, true);
  if (to.localName === 'input' && TEXTS[n.type(to)]) n.setCaret(to, 0, to.value.length);
  intoView(to, { block: 'nearest' });
}
