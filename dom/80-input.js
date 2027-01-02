// ── focus ──

// When someone last pressed something, which lets scripts open things for a while, once.
let actedAt = -1e9, everActed = false;
const hasActed = () => everActed;
const isActing = () => n.clock() - actedAt < 5000;
function spendAct() { if (!isActing()) bad('only what someone does can open this', 'NotAllowedError'); actedAt = -1e9; }
// `startAt`: where Tab goes on from when nothing has the focus: what had it last, or was clicked.
let focused = null, startAt = null, backwards = false, byKeys = true;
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
function canTake(x) { return canFocus(x) || (x?.nodeType === 1 && n.here(x) && x !== document.documentElement && x !== document.body && !n.off(x) && !n.isSkipped(x, false) && ((x.localName === 'dialog' && x.open) || (x.localName === 'video' && x.hasAttribute('controls')) || rollsOver(x))); }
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
  if (old) { if (n.menu() === old) n.closeMenu(); if (dater && picksFrom(old)) { if (dater.isOpen() === old) dater.close(); if (isDated(old)) dater.leave(old); } if (n.canType(old) && old.localName === 'input') showCaret(old, 0); }
  // While the old one is told that it lost the focus nothing has it. Who gives it to another one there has the last word.
  focused = null;
  if (old) {
    lit(old, false);
    changedLast(old);
    if (!focused) fire(old, 'blur', { composed: true, relatedTarget: x, view: G }, FocusEvent);
    if (!focused) fire(old, 'focusout', { bubbles: true, composed: true, relatedTarget: x, view: G }, FocusEvent);
    if (focused) return focused === x;
    if (x && !n.here(x)) return false;
  }
  focused = x; if (x) startAt = x;
  stoodIn = []; for (let at = x?.parentNode; at; at = at.parentNode ?? at.host) stoodIn.push(at);
  // Someone may be in the page of a frame, or go there.
  if (o !== WAIT && x) { const w = x.localName === 'iframe' ? n.frameOf(x) : -1; if (w >= 0 && n.isNear(w)) n.tellFrame(w, 'takeKeys'); else takeKeys(); }
  if (focused !== x) return;
  if (x && n.edited(x) && !n.canType(x)) { const r = selection[NOW](); if (!r || !x.contains(r.startContainer)) { let t = x; while (t.firstChild && !isText(t)) t = t.firstChild; if (isText(t) && /[^ \t\r\n\f]/.test(t.data)) selection.collapse(t, t.data.search(/[^ \t\r\n\f]/)); else selection.collapse(x, 0); } }
  if (isField(x)) selection[STOOD](x);
  // Backwards one comes to the button of a field for dates, which has no caret, so the page's selection stays.
  if (isDated(x)) { if (!backwards) { selection[STOOD](x, true); lastField = x; } dates().come(x, backwards); }
  else if (isField(x) && lastField !== x) { lastField = x; pickedSoon(x); }
  lit(x, true, x?.localName === 'iframe' ? false : o?.focusVisible ?? (keys || byKeys || (x && (isField(x) || n.edited(x) || x.localName === 'select' || isDated(x)))));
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
function focusSeen(x, o, keys = false) { if (focused === x) return; focusOn(x, keys, o); if (focused === x && x && !o?.preventScroll) intoView(x, NEEDED); if (focused === x && !keys && isField(x)) { const [a, b] = caretOf(x); showCaret(x, x[QUIET] === 'backward' ? a : b); } }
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
// What the user changed says whether it is right from then on (`:user-valid`).
function tried(at, ev) { if (ev.isTrusted) n.setBit(at, 2048, true); }
// Finds who has something to do with a click, does what comes before it, and gives back what comes after.
function startAction(way) {
  for (const at of way) {
    if (!isNode(at) || at.nodeType !== 1) continue;
    const tag = at.localName;
    if (tag === 'input') {
      const t = n.type(at);
      if (t === 'hidden') continue;
      // A field for text does nothing with it: a button around it does.
      if (isField(at) && at.closest('button, a[href], summary')) continue;
      // Whoever hears of the click may make another kind of it.
      const after = ev => {
        const t = n.type(at);
        if (ev.defaultPrevented || n.off(at)) return;
        if (t === 'submit' || t === 'image' || t === 'reset') { at[NOW] = ev.isTrusted || !(ev instanceof PointerEvent) ? [Math.round(ev.offsetX) || 0, Math.round(ev.offsetY) || 0] : [0, 0]; const f = n.form(at); if (!f) pressButton(at, 'button', ev.target); else if (t === 'reset') resetForm(f); else submitForm(f, at, ev.isTrusted); }
        else if (t === 'color') { if (n.here(at) && isActing()) dates().open(at); }
        else if (t === 'button') pressButton(at, t, ev.target, ev.isTrusted);
      };
      if (t === 'checkbox') { const was = at.checked, half = at.indeterminate; tick(at, !was); at.indeterminate = false; return ev => { if (ev.defaultPrevented) { tick(at, was); at.indeterminate = half; } else if (n.type(at) !== t) after(ev); else if (n.here(at)) { tried(at, ev); fire(at, 'input', { bubbles: true, composed: true }); fire(at, 'change', { bubbles: true }); } }; }
      if (t === 'radio') { const was = n.group(at).find(x => x.checked); if (was === at) return () => {}; tick(at, true); return ev => { if (ev.defaultPrevented) { tick(at, false); if (was) tick(was, true); } else if (n.type(at) !== t) after(ev); else if (n.here(at)) { tried(at, ev); fire(at, 'input', { bubbles: true, composed: true }); fire(at, 'change', { bubbles: true }); } }; }
      return after;
    }
    if (tag === 'button') return ev => {
      if (!ev.defaultPrevented && !n.off(at)) pressButton(at, at.type, ev.target, ev.isTrusted);
    };
    if ((tag === 'a' || tag === 'area') && at.hasAttribute('href')) return ev => { if (!ev.defaultPrevented) follow(at, ev); };
    if (tag === 'summary' && at.parentNode?.localName === 'details' && firstSummary(at.parentNode) === at) return ev => { if (!ev.defaultPrevented) at.parentNode.open = !at.parentNode.open; };
    if (tag === 'label') { const to = at.control; if (!to || way.includes(to)) continue; const inside = way.slice(0, way.indexOf(at)); if (inside.some(isBusy)) return null; return ev => { if (!ev.defaultPrevented && !n.off(to)) {
      // Whoever picks some of its text by dragging does not mean the control, and with two clicks it is not given the focus.
      const some = ev.isTrusted && ev.detail > 0 && !selection.isCollapsed && at.contains(selection.anchorNode);
      if (some && ev.detail === 1) return;
      if (!some) focusOn(to, false);
       const on = new PointerEvent('click', { bubbles: true, cancelable: true, composed: true, view: G, detail: ev.detail, clientX: ev.clientX, clientY: ev.clientY, screenX: ev.screenX, screenY: ev.screenY, ctrlKey: ev.ctrlKey, shiftKey: ev.shiftKey, altKey: ev.altKey, metaKey: ev.metaKey, pointerId: ev.pointerId, pointerType: ev.pointerType });
      send(to, ev.isTrusted ? trust(on) : on); } }; }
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
const isMute = x => x.localName !== 'fieldset' && n.off(x.localName === 'option' ? x.closest('select') ?? x : x);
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
  for (const y of out) if (waitsFor(y, name + 'leave')) mouse(y, name + 'leave', { ...quiet, relatedTarget: to }, C);
  if (to) mouse(to, name + 'over', { ...o, relatedTarget: from }, C);
  for (const y of into) if (waitsFor(y, name + 'enter')) mouse(y, name + 'enter', { ...quiet, relatedTarget: from }, C);
}
// As in Chromium, one that nothing on it waits for is not told, but for listeners that capture further out, the window not counted.
function waitsFor(y, type) {
  if (y[HEARS]?.[type]?.length || writtenHandler(y, type)) return true;
  for (let at = y.parentNode; at; at = at.parentNode ?? at.host) if (at[HEARS]?.[type]?.some(x => x.capture)) return true;
  return false;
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
  const field = kind === 'up' && button === 0 && presses[0]?.field;
  toPointer(kind, x, y, button, mods);
  // What was picked in a field is told of after the click.
  if (field && field === focused && isField(field)) { const [a, b] = caretOf(field); if (a !== b) fire(field, 'select', { bubbles: true }); }
}
function toPointer(kind, x, y, button, mods) {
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
    // A press beside the list closes it and goes on to the page, as in Chromium; on its own field it does not open it again.
    else if (kind === 'down') { if (to) return; n.closeMenu(); shutList = open; }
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
  if (kind === 'move') { tellPointer(at, 'pointermove', { ...o, ...POINTER, button: -1 }); at = stillThere(way); if (!tap?.quiet && !mute) mouse(at, 'mousemove', o); const g = pressed && last.buttons & 1 && pressed.grab; if (g && farEnough(g, x, y)) { pressed.grab = null; pressed.pick = null; if (lift(g, mods, at)) return; } if (pressed?.list && last.buttons & 1) dragOption(pressed.list, at); else if (pressed && last.buttons & 1) { drag(at, x); if (picking) pickTo(x, y); else if (pressed.from !== undefined && n.here(pressed.field)) { const r = pressed.field.getBoundingClientRect(), k = y < r.top ? 0 : y > r.bottom ? pressed.field.value.length : n.letterAt(pressed.field, x, y), a = pressed.from; if (k !== a || caretOf(pressed.field)[0] !== caretOf(pressed.field)[1]) { pickBy(pressed.field, Math.min(a, k), Math.max(a, k), k < a ? 'backward' : 'forward'); showCaret(pressed.field, k); } } } return; }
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
    if (goes ? !isMute(at) && !mouse(at, 'mousedown', { ...o, button, detail: again }) : true) { if (button === 2) askMenu(at, { ...o, button }); return; }
    const had = focused, kept = lastField, to = upFrom(found).find(z => canFocus(z) || (z.localName === 'dialog' && z.open) || (n.shadowOf(z) && n.shade(n.shadowOf(z), 1)));
    startAt = found;
    if (button === 0 && to?.localName === 'input' && n.type(to) === 'range') drag(to, x, true);
    focusOn(to ?? null, false);
    if (button === 2) askMenu(n.here(at) ? at : document.documentElement, { ...o, button });
    if (button !== 0) return;
    if (to && opensList(to)) { if (to !== shutList) n.openMenu(to); shutList = null; return; }
    shutList = null;
    if (isDated(to)) { dates().press(to, x); return; }
    if (standsOpen(to)) { const o = found.closest('option'); if (o && !n.off(to) && pressed) { pressed.list = to; pressOption(to, o, m); } return; }
    // What is picked stays so until it is clear that it is not to be dragged.
    const grab = pressed && again === 1 && !m.shiftKey ? grabAt(found, x, y) : null;
    if (grab) { grab.x = x; grab.y = y; pressed.grab = grab; if (grab.sort === 'field' || grab.sort === 'text') { pressed.pick = { found, to, x, y }; return; } }
    if (to && pressed) { pressed.field = to; putCaret(to, x, y, again, had === to || (!!to && kept === to)); }
    if (!to || !FIELDS[to.localName]) pickFrom(found, x, y, again, m.shiftKey, had); else picking = null;
    return;
  }
  const p = presses[button];
  presses[button] = undefined;
  if (p?.pick && p.pick.x === x && p.pick.y === y) { const { found, to } = p.pick; if (to && n.here(to)) putCaret(to, x, y, 1); if (n.here(found) && (!to || !FIELDS[to.localName])) { if (n.edited(found)) pickFrom(found, x, y, 1, false, null, true); else selection.removeAllRanges(); } }
  if (pressed === p) { pressed = null; picking = null; }
  if (p) for (const z of upFrom(p.at)) n.setBit(z, 2, false);
  tellPointer(at, last.buttons ? 'pointermove' : 'pointerup', { ...o, ...POINTER, button });
  at = stillThere(way);
  if (!isMute(at) && !tap?.quiet && !mute) mouse(at, 'mouseup', { ...o, button, detail: p ? p.count : 1 });
  if (p?.list && upFrom(found).includes(p.list)) toldList(p.list);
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
// `first`: at the press, which does nothing on the thumb itself.
function drag(at, x, first) { const f = pressed && pressed.at; if (!f || f.localName !== 'input' || n.type(f) !== 'range' || n.off(f)) return; const r = f.getBoundingClientRect(), lo = +f.min || 0, hi = f.max === '' ? 100 : +f.max, was = f.value; if (first && Math.abs(x - r.left - 8 - (was - lo) / (hi - lo || 1) * (r.width - 16)) <= 8) return; if (!typedAt.has(f)) typedAt.set(f, was); f.value = String(lo + (hi - lo) * Math.min(1, Math.max(0, (x - r.left - 8) / Math.max(1, r.width - 16)))); if (f.value !== was) fire(f, 'input', { bubbles: true, composed: true }); }
// ── what is picked with the pointer, and copied ──

const LETTER = /[\p{L}\p{M}\p{N}_]/u;
// The word at a place: the letters after it, or the run of spaces or signs there; at the end what is before it.
function wordAt(v, k) {
  const kind = c => c === undefined ? 0 : LETTER.test(c) ? 1 : /\s/.test(c) ? 2 : 3, sort = kind(v[k]) || kind(v[k - 1]);
  let a = k, b = k;
  if (v[k] === '\n') return [k, k + 1];
  while (a > 0 && kind(v[a - 1]) === sort) a--;
  while (b < v.length && kind(v[b]) === sort) b++;
  return [a, b];
}
const isBlock = x => x.nodeType === 1 && !/^(inline|contents|none)/.test(getComputedStyle(x).display);
// Where picking starts: at the letter under the pointer, with its word or its whole block at the second and third press.
let picking = null;
// `quiet` is for a press on what was picked, which only leaves the caret there.
function pickFrom(at, x, y, count, on, had, quiet) {
  picking = null;
  if (at.closest?.('button, select, input, textarea') && !n.edited(at)) return;
  if (at.localName === 'img') return;
  // Something that can be dragged goes along with the pointer, and what cannot be picked leaves alone what is.
  if (pressed?.grab && !pressed.pick || n.unpicked(at)) return;
  let within = at; while (within && !(within.nodeType === 1 && n.edited(within))) within = within.parentNode;
  const host = within && edits().hostOf(within), bare = !host && at.nodeType === 1 && !at.firstElementChild && !/\S/.test(at.textContent) && isBlock(at), p = host ? n.placeIn(host, x, y) ?? [host, 0] : bare ? [at, 0] : besideBox(besideList(n.placeAt(x, y, true), x), at, x, y);
  line.upper = !!p?.[2];
  if (host) edits().forget();
  if (!p) { selection.removeAllRanges(); return; }
  if (!quiet && !fire(isText(p[0]) && isOnText(p[0], x, y) ? p[0] : at, 'selectstart', { bubbles: true, cancelable: true })) return;
  const [node, k] = p;
  if (on && selection.rangeCount && !isField(had) && (!host || had && host.contains(had))) { selection.extend(node, k); picking = { ends: [[selection.anchorNode, selection.anchorOffset]], host }; return; }
  if (count === 2 && isText(node) && k === node.length && !node.nextSibling) {
    // Past the last letter of a block it is the end of that, or the last word when nothing comes after it.
    const l = shownParts(), next = l[l.indexOf(node) + 1];
    if (host) selection.collapse(node, k); else if (next) selection.setBaseAndExtent(node, k, next.parentNode, 0); else { const [a, b] = wordAt(node.data, k); selection.setBaseAndExtent(node, a, node, b); }
    return;
  }
  if (count === 2 && isText(node)) { const [a, b] = wordAt(node.data, k); selection.setBaseAndExtent(node, a, node, b); picking = { ends: [[node, a], [node, b]], words: true, host }; return; }
  if (count >= 3) { let b = isText(node) ? node.parentNode : node; while (b !== host && b.parentNode && b.parentNode.nodeType === 1 && !isBlock(b)) b = b.parentNode; selection.selectAllChildren(b); return; }
  selection.collapse(node, k); line.upper = !!p[2];
  picking = { ends: [[node, k]], host };
}
// Nothing is picked within a list: the place is before or after it.
function besideList(p, x) {
  const s = p && (p[0].nodeType === 1 ? p[0] : p[0].parentNode)?.closest?.('select');
  if (!s) return p;
  const r = s.getBoundingClientRect();
  return [s.parentNode, [...s.parentNode.childNodes].indexOf(s) + +(x > r.left + r.width / 2)];
}
const BOXES = 'input, select, textarea, img, video, canvas, iframe, button';
// The place in a line where a control or a picture may be nearer than the letters.
function besideBox(p, at, x, y) {
  if (at?.matches?.(BOXES)) at = at.parentNode;
  if (at?.nodeType !== 1 || (p && isText(p[0]) && isOnText(p[0], x, y))) return p;
  const l = [...at.querySelectorAll(BOXES)].filter(b => !b.parentNode.closest('button') && !n.edited(b.parentNode)).map(b => [b, b.getBoundingClientRect()]).filter(b => b[1].width);
  if (!l.length) return p;
  if (p && !at.contains(p[0])) p = null;
  // Those in the line the point is in; without any, and no letters either, the nearest one.
  let row = l.filter(b => y >= b[1].top && y < b[1].bottom), best = Infinity, got = p;
  if (!row.length) { if (p) return p; const far = b => Math.max(b[1].top - y, y - b[1].bottom, 0), least = Math.min(...l.map(far)); row = l.filter(b => far(b) === least); }
  const top = Math.min(...row.map(b => b[1].top)), end = Math.max(...row.map(b => b[1].bottom));
  if (p && isText(p[0])) { const r = caretIn(p[0], p[1]); if (r && r.bottom > top && r.top < end) best = Math.abs(x - r.left); }
  for (const [b, r] of l) {
    const far = Math.max(r.left - x, x - r.right, 0);
    if (r.bottom <= top || r.top >= end || far >= best) continue;
    const after = !(b.localName === 'button' && n.off(b)) && (y >= end || y >= top && x > r.left + r.width / 2), i = [...b.parentNode.childNodes].indexOf(b) + +after;
    best = far; got = [b.parentNode, i];
    if (b.localName === 'button') { let t = b; while (t && !isText(t)) t = after ? t.lastChild : t.firstChild; if (t) got = [t, after ? t.length : 0]; }
  }
  return got;
}
function isOnText(t, x, y) { const r = document.createRange(); r.selectNodeContents(t); return [...r.getClientRects()].some(b => x >= b.left && x < b.right && y >= b.top && y < b.bottom); }
function pickTo(x, y) {
  x = Math.min(Math.max(x, 0), G.innerWidth - 1); y = Math.min(Math.max(y, 0), G.innerHeight - 1);
  const p = picking.host ? n.here(picking.host) ? n.placeIn(picking.host, x, y) : null : besideBox(besideList(n.placeAt(x, y, true), x), n.at(x, y), x, y);
  if (!p || !n.here(picking.ends[0][0])) return;
  let [node, k] = p; const [a, b = a] = picking.ends, back = compare(node, k, a[0], a[1]) < 0, from = back ? b : a;
  if (picking.words && isText(node)) { const w = wordAt(node.data, k); k = back ? w[0] : w[1]; }
  if (selection.focusNode !== node || selection.focusOffset !== k || selection.anchorNode !== from[0] || selection.anchorOffset !== from[1]) selection.setBaseAndExtent(from[0], from[1], node, k);
}
function pickAll() { const at = focused; if (isDated(at)) return; if (isField(at)) allOf(at); else { const h = at && n.edited(at) ? edits().hostOf(at) : null; if (h) edits().pickAll(h); else pickPage(); } }
function allOf(at) { if (fire(at, 'selectstart', { bubbles: true, cancelable: true })) pickBy(at, 0, typedText(at).length); }
// The texts, controls and pictures there are to see, in their order.
function shownParts() {
  const l = [];
  const go = x => { for (const y of x.childNodes) if (isText(y)) { if (/[^ \t\r\n\f]/.test(y.data) && n.measure(x, 6)) l.push(y); } else if (y.nodeType === 1) { if (/^(input|select|textarea|img|video|canvas|iframe|object|embed|audio|svg)$/.test(y.localName)) { if (n.measure(y, 6)) l.push(y); } else go(y); } };
  go(document.body ?? document.documentElement);
  return l;
}
// All of the page, from the first thing to see to the last.
function pickPage() {
  const top = document.body ?? document.documentElement, l = shownParts();
  if (!fire(top, 'selectstart', { bubbles: true, cancelable: true })) return;
  if (!l.length) { selection.selectAllChildren(top); return; }
  const a = l[0], b = l.at(-1), at = x => [...x.parentNode.childNodes].indexOf(x);
  const from = isText(a) ? [a, a.data.search(/[^ \t\r\n\f]/)] : [a.parentNode, at(a)], to = isText(b) ? [b, b.data.replace(/[ \t\r\n\f]+$/, '').length] : [b.parentNode, at(b) + 1];
  // What can be edited is not gone into from outside.
  const inside = p => { const x = isText(p[0]) ? p[0].parentNode : p[0]; return n.edited(x) ? edits().hostOf(x) : null; };
  const h = inside(from); if (h && h !== inside(to)) selection.removeAllRanges(); else if (h !== inside(to)) selection.collapse(...from); else selection.setBaseAndExtent(...from, ...to);
}
// Hands what is picked to the host, unless a script has something else to hand over. False when there is nothing.
function copyOut(cut) {
  const at = isField(focused) ? focused : null, to = at ?? (selection.rangeCount ? selection.anchorNode.nodeType === 1 ? selection.anchorNode : selection.anchorNode.parentNode : document.body), all = new DataTransfer();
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

let shutList = null;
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
// A `<select>` that shows its options in the page. `from` is where a run of them was begun, `to` where it goes to, `kept` what was on then, `on` what the run becomes,
// `told` what was on when the page was last told, and `now` what this left behind: when that is no longer so, a script has been there.
const standsOpen = x => x?.localName === 'select' && (x.multiple || x.size > 1), listRuns = new WeakMap(), ticksOf = at => n.options(at).map(x => +x.selected).join('');
function runOf(at) { let r = listRuns.get(at); const now = ticksOf(at); if (!r || r.now !== now) { r = { from: null, to: null, kept: now, on: true, told: now, now }; listRuns.set(at, r); } return r; }
function setRun(at, r, alone) {
  const l = n.options(at), i = l.indexOf(r.from), j = l.indexOf(r.to), a = Math.min(i, j), b = Math.max(i, j);
  if (!at.multiple) { if (at.selectedIndex !== j) at.selectedIndex = j; }
  else l.forEach((x, k) => { if (n.off(x)) return; const on = k >= a && k <= b ? r.on : !alone && r.kept[k] === '1'; if (x.selected !== on) x.selected = on; });
  r.now = ticksOf(at);
}
function pressOption(at, o, m) {
  const r = runOf(at), one = at.multiple && (m.ctrlKey || m.metaKey) && !m.shiftKey, more = at.multiple && m.shiftKey;
  r.told = r.now;
  if (n.off(o)) return;
  r.on = !(one && o.selected);
  if (more && !r.from) r.from = n.options(at).find(x => x.selected) ?? null;
  if (!more || !r.from) { r.from = o; r.kept = r.now; }
  r.to = o; setRun(at, r, !one);
}
function dragOption(at, x) {
  const o = x.closest?.('option'), r = listRuns.get(at);
  if (!o || !r?.from || o === r.to || n.off(o) || !n.options(at).includes(o)) return;
  r.to = o; if (!at.multiple) r.from = o;
  setRun(at, r, false);
}
function toldList(at) { const r = listRuns.get(at), now = ticksOf(at); if (!r || r.told === now) return; r.told = now; fire(at, 'input', { bubbles: true, composed: true }); fire(at, 'change', { bubbles: true }); }
function listKey(at, k, m, text) {
  const l = n.options(at), good = x => !n.off(x) && !x.hidden, r = runOf(at), page = Math.max(1, (at.size || 4) - 1);
  if ((m.ctrlKey || m.metaKey) && k.toLowerCase() === 'a') { if (!at.multiple) return true; r.told = r.now; r.from = l[0]; r.to = l.at(-1); r.on = true; setRun(at, r, true); toldList(at); return true; }
  const last = r.to ? l.indexOf(r.to) : l.findLastIndex(x => x.selected), top = r.to ? last : l.findIndex(x => x.selected);
  let i = -1;
  if (k === 'ArrowDown') i = l.findIndex((x, j) => j > last && good(x)); else if (k === 'ArrowUp') i = l.findLastIndex((x, j) => (top < 0 || j < top) && good(x));
  else if (k === 'PageDown') { i = l.findIndex((x, j) => j >= last + page && good(x)); if (i < 0) i = l.findLastIndex(good); } else if (k === 'PageUp') { i = top < 0 ? -1 : l.findLastIndex((x, j) => j <= top - page && good(x)); if (i < 0) i = l.findIndex(good); }
  else if (k === 'Home') i = l.findIndex(good); else if (k === 'End') i = l.findLastIndex(good);
  else if (text && k !== ' ') { i = optionBy(at, top, k, true); if (i < 0) return true; } else return false;
  if (i < 0) return true;
  r.told = r.now; r.on = true; r.to = l[i];
  const more = at.multiple && m.shiftKey && !text;
  if (!more || !r.from) { r.from = l[i]; r.kept = '0'.repeat(l.length); }
  setRun(at, r, !more);
  const a = l[i].getBoundingClientRect(), b = at.getBoundingClientRect();
  if (a.top < b.top) at.scrollTop -= b.top - a.top; else if (a.bottom > b.bottom) at.scrollTop += a.bottom - b.bottom;
  toldList(at); return true;
}
// Anything but these keys puts someone at the start of the line below.
function putCaret(at, x, y, count, had) { if (!n.canType(at) && !isField(at)) return; const k = n.letterAt(at, x, y), v = at.value; if (count === 3) return pickBy(at, 0, v.length); if (count === 2) { const [a, b] = wordAt(v, k); return pickBy(at, a, b); } if (last.mods.shiftKey && had) { const [a, b] = caretOf(at), from = at[QUIET] === 'backward' ? b : a; pickBy(at, Math.min(from, k), Math.max(from, k), k < from ? 'backward' : 'forward'); pressed.from = from; return; } pickBy(at, k, k); pressed.from = k; }
// `quiet` is when a frame in here had nothing left to scroll, `fixed` when this page does not scroll by hand.
// Whether somebody on the way may keep the wheel from scrolling: else the event says that it cannot be stopped.
function holdsWheel(at) {
  for (const y of [...upFrom(at), document, G]) {
    for (const type of ['wheel', 'mousewheel']) if (y[HEARS]?.[type]?.some(x => !x.passive && !x.on)) return true;
    if (y !== G && y !== document && y !== document.documentElement && y !== document.body && (writtenHandler(y, 'wheel') || writtenHandler(y, 'mousewheel'))) return true;
  }
  return false;
}
function wheel(x, y, dx, dy, mods, quiet, fixed) {
  if (n.menu()) { if (n.menuAt(x, y)) { n.menuWheel(dy); return true; } n.closeMenu(); }
  if (dater?.isOpen() && dater.wheel(x, y, dy)) return true;
  const at = n.at(x, y) ?? document.documentElement;
  if (!at) return true;
  if (!quiet && !mouse(at, 'wheel', { clientX: x, clientY: y, deltaX: dx, deltaY: dy, cancelable: holdsWheel(at), ...modsOf(mods) }, kinds.WheelEvent)) return true;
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
// A click by a key is the user's, with the keys that are held.
function keyClick(at, m) { if (!n.off(at)) send(at, trust(new PointerEvent('click', { bubbles: true, cancelable: true, composed: true, view: G, detail: 0, pointerId: -1, ...m }))); }
function key(kind, k, code, mods, repeat) {
  const at = focused ?? document.body ?? document.documentElement, m = modsOf(mods);
  if (!at) return false;
  const o = { key: k, code: code || (/^[a-z]$/i.test(k) ? 'Key' + k.toUpperCase() : /^\d$/.test(k) ? 'Digit' + k : k === ' ' ? 'Space' : k), keyCode: codeOf(k), which: codeOf(k), repeat, bubbles: true, cancelable: true, composed: true, view: G, ...m };
  // From the first key on it shows where the focus is, also when that came by the mouse.
  if (focused && kind === 'down' && !m.ctrlKey && !m.altKey && !m.metaKey && !/^(Shift|Control|Alt|Meta|CapsLock)$/.test(k)) n.setBit(focused, 8, true);
  byKeys = true; if (k !== 'Escape') { actedAt = n.clock(); everActed = true; }
  const list = n.menu();
  // The keys are for the list alone while it is open, also when they come up.
  if (list && kind === 'up') return true;
  if (list) {
    // Enter or Tab take what is lit and click the field. Tab stays on it.
    if (k === 'Escape') { n.closeMenu(); return true; }
    if (k === 'Enter' || k === 'Tab' || (k === ' ' && n.clock() - soughtAt > 1000)) { settleMenu(list, n.menuLit()); if (k !== ' ') keyClick(list, m); return true; }
    else { const l = n.options(list), to = optionBy(list, l.indexOf(n.menuLit()), k, [...k].length === 1 && !m.ctrlKey && !m.metaKey); if (to >= 0) n.menuLit(l[to], true); return true; }
  }
  if (dater?.isOpen() && kind !== 'up') { dater.cardKey(k, m); return true; }
  if (kind === 'up') { const goes = fire(at, 'keyup', o, KeyboardEvent); if (goes && k === ' ' && isButton(at) && pressed === at && !(at.localName === 'input' && n.type(at) === 'radio' && at.checked)) keyClick(at, m); pressed = null; return goes; }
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
  const tag = at.localName, types = n.canType(at) || (isField(at) && !n.off(at)), type = tag === 'input' ? n.type(at) : tag;
  if (k === 'ContextMenu' || (k === 'F10' && m.shiftKey)) { menuByKey(at, m); return true; }
  if (type !== tag && isDated(at) && dates().key(at, k, m, text)) return true;
  if (k === 'Tab') { backwards = m.shiftKey; const to = nextFocus(m.shiftKey); backwards = false; return to; }
  if (k === 'Escape') return closeTop();
  if (types && (tag === 'textarea' || TEXTS[type] || type === 'number')) {
    if (k === 'Delete' && m.shiftKey && !m.ctrlKey) return copyOut(true);
    if (m.ctrlKey || m.metaKey) {
      const key = k.toLowerCase(), v = typedText(at), [a, b] = caretOf(at), from = at[QUIET] === 'backward' ? a : b, other = from === a ? b : a;
      if (key === 'a') { allOf(at); return true; }
      if (key === 'c' || key === 'x') return copyOut(key === 'x');
      if (key === 'z' || key === 'y') { edits().turnBack(key === 'y' || m.shiftKey); return true; }
      if (k === 'ArrowLeft' || k === 'ArrowRight' || k === 'Home' || k === 'End') { const to = k === 'Home' ? 0 : k === 'End' ? v.length : n.wordFrom(v, from, k === 'ArrowLeft'); m.shiftKey ? pickBy(at, Math.min(to, other), Math.max(to, other), to < other ? 'backward' : 'forward') : pickBy(at, to, to); showCaret(at, to); return true; }
      if ((k === 'Backspace' || k === 'Delete') && !at.readOnly) { const to = a === b ? n.wordFrom(v, a, k === 'Backspace') : b, from = a; type_in(at, '', a !== b ? k === 'Delete' ? 'deleteContentForward' : 'deleteContentBackward' : k === 'Delete' ? 'deleteWordForward' : 'deleteWordBackward', false, [Math.min(from, to), Math.max(from, to)]); return true; }
      return false;
    }
    if (text) { type_in(at, k, 'insertText'); return true; }
    const v = typedText(at), a = n.caret(at)?.[0] ?? v.length, b = n.caret(at)?.[1] ?? v.length;
    switch (k) {
      case 'Enter': if (tag === 'textarea') { type_in(at, '\n', 'insertLineBreak'); return true; } break;
      case 'Backspace': if (a !== b) type_in(at, '', 'deleteContentBackward'); else { const w = a && [...new Intl_segments(v.slice(0, a))].at(-1).length; type_in(at, '', 'deleteContentBackward', false, [a - w, a]); } return true;
      case 'Delete': if (a !== b) type_in(at, '', 'deleteContentForward'); else type_in(at, '', 'deleteContentForward', false, [b, b + (b < v.length ? [...new Intl_segments(v.slice(b))][0].length : 0)]); return true;
      case 'ArrowLeft': case 'ArrowRight': { const back = k === 'ArrowLeft', from = (at[QUIET] || 'none') === 'backward' ? a : b, other = from === a ? b : a; let to = from; if (a !== b && !m.shiftKey) to = back ? a : b; else if (back && from > 0) to = from - (v.codePointAt(from - 2) > 0xFFFF ? 2 : 1); else if (!back && from < v.length) to = from + (v.codePointAt(from) > 0xFFFF ? 2 : 1); if (m.shiftKey) pickBy(at, Math.min(to, other), Math.max(to, other), to < other ? 'backward' : 'forward'); else pickBy(at, to, to); showCaret(at, to); return true; }
      case 'PageUp': case 'PageDown': {
        if (tag !== 'textarea') break;
        const back = (at[QUIET] || 'none') === 'backward', other = back ? b : a, lines = Math.max(1, Math.floor(at.clientHeight * 0.875 / (parseFloat(getComputedStyle(at).lineHeight) || parseFloat(getComputedStyle(at).fontSize) * 1.2)));
        let to = back ? a : b;
        for (let i = 0; i < lines; i++) { const [k2, x, end] = n.lineMove(at, to, k === 'PageUp' ? -1 : 1, line.column, line.upper); line.column = x; line.upper = end; if (k2 === to) break; to = k2; }
        m.shiftKey ? pickBy(at, Math.min(to, other), Math.max(to, other), to < other ? 'backward' : 'forward') : pickBy(at, to, to);
        showCaret(at, to, line.upper); return true;
      }
      case 'Home': case 'End': case 'ArrowUp': case 'ArrowDown': {
        if (/^A/.test(k) && tag !== 'textarea') { if (type === 'number') break; }
        const back = (at[QUIET] || 'none') === 'backward', from = back ? a : b, other = back ? b : a, [to, x, end] = n.lineMove(at, from, { Home: -2, End: 2, ArrowUp: -1, ArrowDown: 1 }[k], line.column, line.upper || (a !== b && !back));
        if (/^A/.test(k)) line.column = x;
        m.shiftKey ? pickBy(at, Math.min(to, other), Math.max(to, other), to < other ? 'backward' : 'forward') : pickBy(at, to, to);
        line.upper = end; showCaret(at, to, end); return true;
      }
    }
  }
  if (type === 'range' && /^(Home|End|Page(Up|Down))$/.test(k)) {
    const was = at.value, lo = +at.min || 0, hi = at.max === '' ? 100 : +at.max, far = Math.max((hi - lo) / 10, +at.step || 1);
    at.value = String(k === 'Home' ? lo : k === 'End' ? hi : +was + (k === 'PageUp' ? far : -far));
    if (at.value !== was) { fire(at, 'input', { bubbles: true, composed: true }); fire(at, 'change', { bubbles: true }); }
    return true;
  }
  if ((type === 'number' || type === 'range') && !at.readOnly) { const by = { ArrowUp: 1, ArrowDown: -1, ArrowRight: type === 'range' ? 1 : 0, ArrowLeft: type === 'range' ? -1 : 0 }[k]; if (by) { const was = at.value; stepBy(at, by); if (at.value !== was && type === 'number') { const now = at.value; n.setValue(at, was); if (!fire(at, 'beforeinput', { bubbles: true, composed: true, cancelable: true, inputType: 'insertText', data: now }, InputEvent) || focused !== at) return true; n.setValue(at, now); at[IN] = true; showCaret(at, now.length, now.length); } if (at.value !== was) { n.setBit(at, 2048, true); fire(at, 'input', { bubbles: true, composed: true }); fire(at, 'change', { bubbles: true }); } return true; } }
  if (type === 'radio' && /^Arrow/.test(k)) { const g = n.group(at).filter(x => !n.off(x)), i = g.indexOf(at), to = g[(i + (k === 'ArrowUp' || k === 'ArrowLeft' ? g.length - 1 : 1)) % g.length]; if (to && to !== at) { focusOn(to, true); keyClick(to, m); } return true; }
  if (standsOpen(at) && listKey(at, k, m, text)) return true;
  if (tag === 'select' && !standsOpen(at)) { if (opensList(at) && ((k === ' ' && n.clock() - soughtAt > 1000) || k === 'F4' || (m.altKey && (k === 'ArrowDown' || k === 'ArrowUp')))) { n.openMenu(at); return true; } const i = at.selectedIndex, to = optionBy(at, i, k, text); if (to >= 0 && to !== i) choose(at, to); return to >= 0; }
  // The first step of picking with the keys says so.
  if (!types && m.shiftKey && MOVES[k] && selection.rangeCount && selection.isCollapsed && n.edited(at) && !fire(selection.anchorNode, 'selectstart', { bubbles: true, cancelable: true })) return true;
  const host = !types && n.edited(at) ? edits().hostOf(selection[NOW]() && at.contains(selection.anchorNode) ? selection.anchorNode : at) ?? edits().hostOf(at) : null;
  if (host && !((m.ctrlKey || m.metaKey) && /^[acx]$/i.test(k)) && edits().key(host, k, m, text)) return true;
  if (host && text) return false;
  if (k === 'Enter') {
    if (tag === 'a' || isButton(at) && type !== 'checkbox' && type !== 'radio') { keyClick(at, m); return true; }
    if (tag === 'input' || standsOpen(at)) { if (isField(at) && !at.readOnly && !fire(at, 'beforeinput', { bubbles: true, composed: true, cancelable: true, inputType: 'insertLineBreak', data: null }, InputEvent)) return true; const f = n.form(at); changedLast(at); if (types) typedAt.set(at, at.value); if (f) { const by = n.controls(f).find(x => (x.localName === 'button' && x.type === 'submit') || (x.localName === 'input' && ['submit', 'image'].includes(n.type(x)))); if (by) { keyClick(by, m); } else if (n.controls(f).filter(x => x.localName === 'input' && isField(x)).length === 1 && isField(at)) submitForm(f, null, true); return true; } }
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
// A field that had to scroll for the caret to be seen says so, once a turn.
const scrolledFields = new Set();
function showCaret(at, i, upper) { if (!n.showCaret(at, i, upper) || scrolledFields.has(at)) return; scrolledFields.add(at); later(() => { scrolledFields.delete(at); fire(at, 'scroll'); }); }
// What a number field takes of what is typed between `left` and `right`: what can still become a number, as in Chromium.
function numberLetters(s, left, right) {
  let out = '';
  for (const c of s.replace(/[^\d.eE+-]/g, '')) {
    const e = /e/i.test(left + right), afterE = /e$/i.test(left);
    if (c === '.' ? left.includes('.') || right.includes('.') || /e/i.test(left) || /(^|[^e])[+-]/i.test(right)
      : c === 'e' || c === 'E' ? e || right.includes('.')
      : c === '+' || c === '-' ? /[+-].*[+-]/.test(left + right) || (e && left !== '' && !afterE) || /^[+-]/.test(right) || (c === '+' && e && left === '')
      : /^[+-]/.test(right) && (left === '' || afterE)) continue;
    left += c; out += c;
  }
  return out;
}
// `span`: from where to where it goes in place of what is there, when that is not what is picked.
function type_in(at, s, how, quiet, span) {
  if (isDated(at)) { dates().take(at, s, how === 'insertText'); return; }
  if (!typedAt.has(at) && !at.readOnly) typedAt.set(at, at.value);
  if (at.readOnly && how !== 'insertText') return;
  const o = { bubbles: true, composed: true, inputType: how, data: how === 'insertText' || how === 'insertFromPaste' || how === 'insertFromDrop' ? s : null };
  if (!quiet && !fire(at, 'beforeinput', { ...o, cancelable: true }, InputEvent)) return;
  if (at.readOnly) return;
  aimless(at);
  const v = typedText(at), was = n.caret(at) ?? [v.length, v.length], [a, b] = span ?? was, most = parseInt(at.getAttribute('maxlength'), 10);
  if (most >= 0) s = s.slice(0, Math.max(0, most - (v.length - (b - a))));
  if (at.localName === 'input' && n.type(at) === 'number' && s) { s = numberLetters(s, v.slice(0, a), v.slice(b)); if (!s) return; }
  if (at.localName !== 'textarea') s = s.replace(/[\r\n]/g, '');
  if (!s && a === b) return;
  // A number that is not finished yet stays as it is typed.
  n.setValue(at, v.slice(0, a) + s + v.slice(b)); n.setCaret(at, a + s.length, a + s.length); at[IN] = true; if (was[0] !== a + s.length || was[1] !== a + s.length) pickedSoon(at); showCaret(at, a + s.length); line.upper = false;
  edits().typed(at, v, was, how === 'insertText' && s.length < 3 || how === 'insertLineBreak' ? 1 : /^delete(Content|Word)/.test(how) ? 2 : 0);
  fire(at, 'input', o, InputEvent);
}
function choose(at, k) { at.selectedIndex = k; n.setBit(at, 2048, true); fire(at, 'input', { bubbles: true, composed: true }); fire(at, 'change', { bubbles: true }); }
// More text than a key gives: pasted, or from what puts characters together.
function text(s) { const at = focused; if (!at) return false; if (n.canType(at)) { type_in(at, s, 'insertText'); return true; } const host = n.edited(at) && selection[NOW]() ? edits().hostOf(at.contains(selection.anchorNode) ? selection.anchorNode : at) : null; if (!host) return false; edits().type(host, s.replace(/\r\n?/g, '\n')); return true; }
// Of radio buttons that belong together Tab goes to one: the one that is on, or else the first. From one of them it goes on past the others.
function inTurn(x, back) {
  const g = n.group(x).filter(y => !n.off(y)), on = g.find(y => y.checked), first = on ?? (back ? g.at(-1) : g[0]);
  return first ? x === first && !(focused && !on && g.includes(focused)) : true;
}
const holdsFocusable = x => { for (const y of n.kidElements(x)) if ((canFocus(y) && n.measure(y, 6)) || holdsFocusable(y)) return true; return false; };
function nextFocus(back) {
  const modal = topmost.findLast(x => n.bit(x, 64)), from = modal ?? document, list = [];
  let mark = -1;
  const go = r => { for (const x of n.kidElements(r)) { if (x === startAt) mark = list.length; const t = x.getAttribute('tabindex'); if ((canFocus(x) || (t === null && rollsOver(x) && x !== document.documentElement && x !== document.body && canTake(x) && !holdsFocusable(x))) && !(parseInt(t, 10) < 0) && n.measure(x, 6) && (x === focused || !(x.localName === 'input' && n.type(x) === 'radio') || inTurn(x, back))) list.push(x); if (x.hasAttribute('inert')) continue; const s = n.shadowOf(x); if (s) go(s); go(x); } };
  go(from);
  const rank = x => Math.max(0, parseInt(x?.getAttribute?.('tabindex'), 10) || 0);
  const order = list.map((x, i) => [rank(x) || Infinity, i, x]).sort((a, b) => a[0] === b[0] ? a[1] - b[1] : a[0] - b[0]).map(x => x[2]);
  const i = order.indexOf(focused);
  const to = i >= 0 ? order[back ? i - 1 : i + 1] : mark < 0 ? order.at(back ? -1 : 0) : fromPlace();
  // From what was only clicked it goes on in the order of the page. From what took the focus and let go of it, as from something with its `tabindex`.
  function fromPlace() {
    if (!(startAt.nodeType === 1 && canFocus(startAt)) || parseInt(startAt.getAttribute('tabindex'), 10) < 0) return list[back ? mark - 1 : mark + (list[mark] === startAt ? 1 : 0)];
    const k = rank(startAt), same = back ? list.slice(0, mark).findLast(x => rank(x) === k) : list.slice(mark + (list[mark] === startAt ? 1 : 0)).find(x => rank(x) === k);
    if (same) return same;
    if (back) return order.findLast(x => rank(x) && (!k || rank(x) < k));
    return k ? order.find(x => rank(x) > k) ?? list.find(x => !rank(x)) : undefined;
  }
  if (!to) {
    // Past the last one in a frame comes what is after the frame, and past the last one of the page what the host has.
    focusOn(null, true); startAt = null;
    if (isInner()) { n.tellHolder(n.thisFrame(), 'tabOn', back); return true; }
    return false;
  }
  if (to.localName === 'iframe' && n.frameOf(to) >= 0) { focused = to; n.tellFrame(n.frameOf(to), 'tabIn', back); return true; }
  focusSeen(to, null, true);
  if (to.localName === 'input' && isField(to)) { const [a, b] = caretOf(to), long = typedText(to).length; n.setCaret(to, 0, long); if ((a || b !== long) && focused === to) fire(to, 'select', { bubbles: true }); }
  intoView(to, { block: 'nearest' });
  return true;
}
