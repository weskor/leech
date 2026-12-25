// ── focus ──

let focused = null, byKeys = false, captured = null;
const topmost = [];
const drop = (l, x) => { const k = l.indexOf(x); if (k >= 0) l.splice(k, 1); };
const FIELDS = { input: 1, select: 1, textarea: 1, button: 1 };
function canFocus(x) {
  if (!x || x.nodeType !== 1 || !x.isConnected || n.off(x)) return false;
  const tag = x.localName;
  if (tag === 'input' && n.type(x) === 'hidden') return false;
  if (x[MAKES]?.own && n.off(x)) return false;
  return !!FIELDS[tag] || x.hasAttribute('tabindex') || ((tag === 'a' || tag === 'area') && x.hasAttribute('href')) || (tag === 'summary' && x.parentNode?.localName === 'details') || (x.hasAttribute('contenteditable') && n.edited(x)) || tag === 'iframe';
}
function lit(x, on, seen) {
  if (!x) return;
  n.setBit(x, 4, on); n.setBit(x, 8, on && seen);
  for (let at = x; at; at = at.nodeType === 11 ? at.host : at.parentNode) if (at.nodeType === 1) n.setBit(at, 16, on);
}
function focusOn(x, keys) {
  if (x) {
    const s = !canFocus(x) && n.shadowOf(x);
    if (s && s[IN] && s[IN].focus) x = n.find(s, '*').find(canFocus) ?? null;
    if (!canFocus(x) || !n.measure(x, 6) || x.closest('[inert]')) return;
  }
  const old = focused;
  if (old === x) return;
  if (old) changedLast(old);
  focused = x;
  lit(old, false); lit(x, true, keys || byKeys || (x && (n.canType(x) || n.edited(x))));
  if (old) { fire(old, 'blur', { composed: true, relatedTarget: x, view: G }, FocusEvent); if (focused === x) fire(old, 'focusout', { bubbles: true, composed: true, relatedTarget: x, view: G }, FocusEvent); }
  if (x && focused === x) { fire(x, 'focus', { composed: true, relatedTarget: old, view: G }, FocusEvent); if (focused === x) fire(x, 'focusin', { bubbles: true, composed: true, relatedTarget: old, view: G }, FocusEvent); }
}
function lostFocus() { const x = focused; focused = null; lit(x, false); }
function focusIn(top) { focusOn(n.find(top, '[autofocus]').find(canFocus) ?? n.find(top, '*').find(canFocus) ?? null, false); }
// A field that someone typed in says so when it is left.
const typedAt = new WeakMap();
function changedLast(x) { if (typedAt.has(x)) { const was = typedAt.get(x); typedAt.delete(x); if (x.value !== was) n.setBit(x, 2048, true); if (x.value !== was) fire(x, 'change', { bubbles: true }); } }

// ── what a click does ──

const BUSY = 'a[href], audio[controls], button, details, embed, iframe, img[usemap], input:not([type=hidden i]), label, select, textarea, video[controls], object[usemap]';
// Finds who has something to do with a click, does what comes before it, and gives back what comes after.
function startAction(way) {
  for (const at of way) {
    if (!isNode(at) || at.nodeType !== 1) continue;
    const tag = at.localName;
    if (tag === 'input') {
      const t = n.type(at);
      if (t === 'checkbox') { const was = at.checked, half = at.indeterminate; tick(at, !was); at.indeterminate = false; return ev => { if (ev.defaultPrevented) { tick(at, was); at.indeterminate = half; } else if (at.isConnected) { fire(at, 'input', { bubbles: true, composed: true }); fire(at, 'change', { bubbles: true }); } }; }
      if (t === 'radio') { const was = n.group(at).find(x => x.checked); if (was === at) return () => {}; tick(at, true); return ev => { if (ev.defaultPrevented) { tick(at, false); if (was) tick(was, true); } else if (at.isConnected) { fire(at, 'input', { bubbles: true, composed: true }); fire(at, 'change', { bubbles: true }); } }; }
      if (t === 'submit' || t === 'image' || t === 'reset') return ev => { at[NOW] = [Math.round(ev.offsetX) || 0, Math.round(ev.offsetY) || 0]; const f = n.form(at); if (f && !ev.defaultPrevented && !n.off(at)) t === 'reset' ? resetForm(f) : submitForm(f, at); };
      return () => {};
    }
    if (tag === 'button') return ev => {
      if (ev.defaultPrevented || n.off(at)) return;
      const f = n.form(at), t = at.type;
      if (f && t === 'submit' && !at.hasAttribute('commandfor')) { submitForm(f, at); return; }
      if (f && t === 'reset') { resetForm(f); return; }
      const to = at.commandForElement, how = at.getAttribute('command');
      if (to && how) { if (!fire(to, 'command', { cancelable: true, source: at, command: how }, kinds.CommandEvent)) return; if (how === 'show-modal') { if (!to.open) to.showModal(); } else if (how === 'close') to.close?.(at.value || undefined); else if (how === 'request-close') to.requestClose?.(at.value || undefined); else if (how === 'toggle-popover') to.togglePopover(); else if (how === 'show-popover') { if (!n.bit(to, 128)) to.showPopover(); } else if (how === 'hide-popover') { if (n.bit(to, 128)) to.hidePopover(); } return; }
      const p = at.popoverTargetElement;
      if (p && p.popover) { const on = n.bit(p, 128), want = at.getAttribute('popovertargetaction'); if (want === 'show' ? !on : want === 'hide' ? on : true) togglePopover(p, !on, false, at); }
    };
    if ((tag === 'a' || tag === 'area') && at.hasAttribute('href')) return ev => { if (!ev.defaultPrevented) follow(at, ev); };
    if (tag === 'summary' && at.parentNode?.localName === 'details' && at.parentNode.querySelector('summary') === at) return ev => { if (!ev.defaultPrevented) at.parentNode.open = !at.parentNode.open; };
    if (tag === 'label') { const to = at.control; if (!to || way.includes(to)) continue; const inside = way.slice(0, way.indexOf(at)); if (inside.some(x => x.nodeType === 1 && x.matches(BUSY))) return null; return ev => { if (!ev.defaultPrevented && !n.off(to)) { focusOn(to, false); send(to, trust(new PointerEvent('click', { bubbles: true, cancelable: true, composed: true, view: G }))); } }; }
  }
  return null;
}
function follow(a, ev) {
  const to = a.href;
  if (/^javascript:/i.test(to)) { try { n.runScript('javascript:', decodeURIComponent(to.slice(11))); } catch (e) { complain(e); } return; }
  const where = a.getAttribute('target') ?? '';
  if ((where && !/^_(self|parent|top)$/i.test(where)) || ev.ctrlKey || ev.metaKey || ev.shiftKey || a.hasAttribute('download')) { n.go(to, a.hasAttribute('download') ? 'download' : 'open', ''); return; }
  G.location.href = to;
}
function togglePopover(p, on, strict, source = null) {
  const kind = p.popover;
  if (kind === null) bad('the element is not a popover', 'NotSupportedError');
  if (n.bit(p, 128) === on) { if (strict && on) bad('the popover is open already', 'InvalidStateError'); return; }
  const o = { oldState: on ? 'closed' : 'open', newState: on ? 'open' : 'closed', source };
  if (!fire(p, 'beforetoggle', { ...o, cancelable: on }, kinds.ToggleEvent)) return;
  if (on) { if (kind !== 'manual') for (const x of [...topmost].reverse()) if (x.popover && x.popover !== 'manual' && !x.contains(p) && !(source && x.contains(source))) togglePopover(x, false); topmost.push(p); p[WAIT] = focused; const f = n.find(p, '[autofocus]').find(canFocus); n.setBit(p, 128, true); if (f) focusOn(f, false); }
  else { n.setBit(p, 128, false); drop(topmost, p); const back = p[WAIT]; p[WAIT] = null; if (back && back.isConnected && focused && p.contains(focused)) focusOn(back, false); }
  later(() => fire(p, 'toggle', o, kinds.ToggleEvent));
}

// ── the pointer ──

let over = [], pressed = null, lastClick = null, last = { x: -1, y: -1, buttons: 0, mods: {} };
const upFrom = x => { const l = []; for (let at = x; at; at = at.nodeType === 11 ? at.host : at.assignedSlot ?? at.parentNode) if (at.nodeType === 1) l.push(at); return l; };
const modsOf = k => ({ ctrlKey: !!(k & 1), shiftKey: !!(k & 2), altKey: !!(k & 4), metaKey: !!(k & 8) });
function mouse(at, type, o, C = MouseEvent) { return send(at, trust(new C(type, { bubbles: true, cancelable: true, composed: true, view: G, ...o }))); }
const POINTER = { pointerId: 1, pointerType: 'mouse', isPrimary: true };
function hover(x, o) {
  const now = upFrom(x), was = over, from = was[0] ?? null, to = now[0] ?? null;
  if (from === to) return;
  over = now;
  for (const y of was) if (!now.includes(y)) n.setBit(y, 1, false);
  for (const y of now) if (!was.includes(y)) n.setBit(y, 1, true);
  const quiet = { ...o, bubbles: false, cancelable: false };
  if (from) { mouse(from, 'pointerout', { ...o, ...POINTER, relatedTarget: to }, PointerEvent); for (const y of was) if (!now.includes(y)) mouse(y, 'pointerleave', { ...quiet, ...POINTER, relatedTarget: to }, PointerEvent); mouse(from, 'mouseout', { ...o, relatedTarget: to }); for (const y of was) if (!now.includes(y)) mouse(y, 'mouseleave', { ...quiet, relatedTarget: to }); }
  if (to) { mouse(to, 'pointerover', { ...o, ...POINTER, relatedTarget: from }, PointerEvent); for (const y of now.toReversed()) if (!was.includes(y)) mouse(y, 'pointerenter', { ...quiet, ...POINTER, relatedTarget: from }, PointerEvent); mouse(to, 'mouseover', { ...o, relatedTarget: from }); for (const y of now.toReversed()) if (!was.includes(y)) mouse(y, 'mouseenter', { ...quiet, relatedTarget: from }); }
}
// `kind` is `move`, `down`, `up` or `leave`, `button` 0 to 2 as in `MouseEvent`, `mods` 1 for control, 2 shift, 4 alt, 8 meta.
function pointer(kind, x, y, button, mods) {
  const m = modsOf(mods), bit = [1, 4, 2][button] ?? 0;
  const o = { clientX: x, clientY: y, screenX: x, screenY: y, movementX: x - last.x, movementY: y - last.y, ...m };
  last = { x, y, buttons: kind === 'down' ? last.buttons | bit : kind === 'up' ? last.buttons & ~bit : last.buttons, mods: m };
  o.buttons = last.buttons;
  if (kind === 'leave') { hover(null, o); return; }
  byKeys = false;
  const found = n.at(x, y) ?? document.documentElement;
  if (!found) return;
  hover(found, o);
  const at = captured && captured.isConnected ? captured : found;
  if (kind === 'move') { mouse(at, 'pointermove', { ...o, ...POINTER, button: -1 }, PointerEvent); mouse(at, 'mousemove', o); if (pressed && last.buttons & 1) drag(at, x); return; }
  if (kind === 'down') {
    const goes = mouse(at, 'pointerdown', { ...o, ...POINTER, button, pressure: 0.5 }, PointerEvent);
    const again = lastClick && lastClick.at === found && n.clock() - lastClick.time < 500 && Math.abs(lastClick.x - x) + Math.abs(lastClick.y - y) < 6 ? lastClick.count + 1 : 1;
    pressed = { at: found, count: again, button };
    for (const y of upFrom(found)) n.setBit(y, 2, true);
    if (goes ? !n.off(at) && !mouse(at, 'mousedown', { ...o, button, detail: again }) : true) return;
    // Outside of an open popover that closes it.
    for (const p of [...topmost].reverse()) if (p.popover && p.popover !== 'manual' && !upFrom(found).includes(p)) togglePopover(p, false);
    const to = upFrom(found).find(z => canFocus(z) || (n.shadowOf(z)?.[IN]?.focus));
    const label = !to && found.closest?.('label')?.control;
    if (!label) focusOn(to ?? null, false);
    if (to && button === 0) putCaret(to, x, y, again);
    if (to && to.localName === 'input' && n.type(to) === 'range') drag(to, x);
    return;
  }
  const p = pressed;
  pressed = null;
  if (p) for (const z of upFrom(p.at)) n.setBit(z, 2, false);
  mouse(at, 'pointerup', { ...o, ...POINTER, button }, PointerEvent);
  if (!n.off(at)) mouse(at, 'mouseup', { ...o, button, detail: p ? p.count : 1 });
  captured = null;
  if (p && typedAt.has(p.at) && p.at.localName === 'input' && n.type(p.at) === 'range') changedLast(p.at);
  if (!p || p.button !== button) return;
  const ups = upFrom(p.at), both = upFrom(found).find(z => ups.includes(z));
  if (!both || !both.isConnected) return;
  lastClick = { at: found, x, y, count: p.count, time: n.clock() };
  if (upFrom(both).some(z => FIELDS[z.localName] && n.off(z))) return;
  if (button === 0) { mouse(both, 'click', { ...o, ...POINTER, button, detail: p.count }, PointerEvent); if (p.count === 2) mouse(both, 'dblclick', { ...o, button, detail: 2 }); }
  else { mouse(both, 'auxclick', { ...o, ...POINTER, button, detail: p.count }, PointerEvent); if (button === 2) mouse(both, 'contextmenu', { ...o, ...POINTER, button }, PointerEvent); }
}
function drag(at, x) { const f = pressed && pressed.at; if (!f || f.localName !== 'input' || n.type(f) !== 'range' || n.off(f)) return; const r = f.getBoundingClientRect(), lo = +f.min || 0, hi = f.max === '' ? 100 : +f.max, was = f.value; if (!typedAt.has(f)) typedAt.set(f, was); f.value = String(lo + (hi - lo) * Math.min(1, Math.max(0, (x - r.left - 8) / Math.max(1, r.width - 16)))); if (f.value !== was) fire(f, 'input', { bubbles: true, composed: true }); }
function putCaret(at, x, y, count) { if (!n.canType(at) && !(at.localName === 'input' && TEXTS[n.type(at)])) return; const k = n.letterAt(at, x, y), v = at.value; if (count === 3) return picked(at, 0, v.length); if (count === 2) { let a = k, b = k; while (a > 0 && /[\p{L}\p{N}_]/u.test(v[a - 1])) a--; while (b < v.length && /[\p{L}\p{N}_]/u.test(v[b])) b++; return picked(at, a, b); } picked(at, k, k); }
function wheel(x, y, dx, dy, mods) {
  const at = n.at(x, y) ?? document.documentElement;
  if (!at || !mouse(at, 'wheel', { clientX: x, clientY: y, deltaX: dx, deltaY: dy, ...modsOf(mods) }, kinds.WheelEvent)) return;
  for (const z of upFrom(at)) if (!isScroller(z) && z !== document.body && n.measure(z, 7)) { const a = z.scrollTop, b = z.scrollLeft; scrollBox(z, b + dx, a + dy); if (z.scrollTop !== a || z.scrollLeft !== b) return; }
  G.scrollBy(dx, dy);
}

// ── keys ──

const CODES = { Enter: 13, Tab: 9, Escape: 27, Backspace: 8, Delete: 46, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, Home: 36, End: 35, PageUp: 33, PageDown: 34, ' ': 32, Shift: 16, Control: 17, Alt: 18, Meta: 91 };
const codeOf = k => CODES[k] ?? (/^F\d+$/.test(k) ? 111 + +k.slice(1) : k.length === 1 ? k.toUpperCase().charCodeAt(0) : 0);
function key(kind, k, code, mods, repeat) {
  const at = focused ?? document.body ?? document.documentElement, m = modsOf(mods);
  if (!at) return false;
  const o = { key: k, code: code || (/^[a-z]$/i.test(k) ? 'Key' + k.toUpperCase() : /^\d$/.test(k) ? 'Digit' + k : k === ' ' ? 'Space' : k), keyCode: codeOf(k), which: codeOf(k), repeat, bubbles: true, cancelable: true, composed: true, view: G, ...m };
  byKeys = true;
  if (kind === 'up') { const goes = fire(at, 'keyup', o, KeyboardEvent); if (goes && k === ' ' && isButton(at) && pressed === at) at.click(); pressed = null; return goes; }
  if (!fire(at, 'keydown', o, KeyboardEvent)) return false;
  const text = k.length === 1 || [...k].length === 1, plain = !m.ctrlKey && !m.metaKey && !m.altKey;
  if ((text || k === 'Enter') && plain && !fire(at, 'keypress', { ...o, charCode: k === 'Enter' ? 13 : k.codePointAt(0), keyCode: k === 'Enter' ? 13 : k.codePointAt(0) }, KeyboardEvent)) return false;
  return doKey(focused ?? at, k, m, text && plain);
}
const isButton = x => x.localName === 'button' || x.localName === 'summary' || (x.localName === 'input' && ['button', 'submit', 'reset', 'checkbox', 'radio', 'image', 'color', 'file'].includes(n.type(x)));
function doKey(at, k, m, text) {
  const tag = at.localName, types = n.canType(at), type = tag === 'input' ? n.type(at) : tag;
  if (k === 'Tab') { nextFocus(m.shiftKey); return true; }
  if (k === 'Escape') { const p = topmost.at(-1); if (p) { if (p.localName === 'dialog') p.requestClose(); else if (p.popover !== 'manual') togglePopover(p, false); return true; } return false; }
  if (types && (tag === 'textarea' || TEXTS[type] || type === 'number')) {
    if (m.ctrlKey || m.metaKey) { if (k.toLowerCase() === 'a') { at.select(); return true; } return false; }
    if (text) { type_in(at, k, 'insertText'); return true; }
    const v = at.value, a = n.caret(at)?.[0] ?? v.length, b = n.caret(at)?.[1] ?? v.length;
    switch (k) {
      case 'Enter': if (tag === 'textarea') { type_in(at, '\n', 'insertLineBreak'); return true; } break;
      case 'Backspace': if (a !== b) type_in(at, '', 'deleteContentBackward'); else if (a > 0) { const w = [...new Intl_segments(v.slice(0, a))].at(-1).length; n.setCaret(at, a - w, a); type_in(at, '', 'deleteContentBackward'); } return true;
      case 'Delete': if (a !== b) type_in(at, '', 'deleteContentForward'); else if (b < v.length) { n.setCaret(at, b, b + [...new Intl_segments(v.slice(b))][0].length); type_in(at, '', 'deleteContentForward'); } return true;
      case 'ArrowLeft': case 'ArrowRight': { const back = k === 'ArrowLeft', from = (at[QUIET] || 'none') === 'backward' ? a : b, other = from === a ? b : a; let to = from; if (a !== b && !m.shiftKey) to = back ? a : b; else if (back && from > 0) to = from - (v.codePointAt(from - 2) > 0xFFFF ? 2 : 1); else if (!back && from < v.length) to = from + (v.codePointAt(from) > 0xFFFF ? 2 : 1); if (m.shiftKey) picked(at, Math.min(to, other), Math.max(to, other), to < other ? 'backward' : 'forward'); else picked(at, to, to); return true; }
      case 'Home': case 'End': { let to; if (k === 'Home') to = tag === 'textarea' ? v.lastIndexOf('\n', a - 1) + 1 : 0; else { to = tag === 'textarea' ? v.indexOf('\n', b) : -1; if (to < 0) to = v.length; } m.shiftKey ? picked(at, Math.min(to, a), Math.max(to, b)) : picked(at, to, to); return true; }
      case 'ArrowUp': case 'ArrowDown': if (tag === 'textarea') { const s = v.lastIndexOf('\n', a - 1) + 1, col = a - s; let to; if (k === 'ArrowUp') { if (s === 0) to = 0; else { const p = v.lastIndexOf('\n', s - 2) + 1; to = Math.min(p + col, s - 1); } } else { const e = v.indexOf('\n', b); if (e < 0) to = v.length; else { const f = v.indexOf('\n', e + 1); to = Math.min(e + 1 + col, f < 0 ? v.length : f); } } picked(at, to, to); return true; }
    }
  }
  if ((type === 'number' || type === 'range') && !at.readOnly) { const by = { ArrowUp: 1, ArrowDown: -1, ArrowRight: type === 'range' ? 1 : 0, ArrowLeft: type === 'range' ? -1 : 0 }[k]; if (by) { const was = at.value; stepBy(at, by); if (at.value !== was) { fire(at, 'input', { bubbles: true, composed: true }); fire(at, 'change', { bubbles: true }); } return true; } }
  if (type === 'radio' && /^Arrow/.test(k)) { const g = n.group(at).filter(x => !n.off(x)), i = g.indexOf(at), to = g[(i + (k === 'ArrowUp' || k === 'ArrowLeft' ? g.length - 1 : 1)) % g.length]; if (to && to !== at) { focusOn(to, true); to.click(); } return true; }
  if (tag === 'select' && !at.multiple) { const l = n.options(at), i = at.selectedIndex; let to = -1; if (k === 'ArrowDown' || k === 'ArrowRight') to = l.findIndex((x, j) => j > i && !n.off(x)); else if (k === 'ArrowUp' || k === 'ArrowLeft') to = l.findLastIndex((x, j) => j < i && !n.off(x)); else if (k === 'Home') to = l.findIndex(x => !n.off(x)); else if (k === 'End') to = l.findLastIndex(x => !n.off(x)); else if (text) to = l.findIndex(x => !n.off(x) && x.text.toLowerCase().startsWith(k.toLowerCase())); if (to >= 0 && to !== i) choose(at, to); return to >= 0; }
  if (k === 'Enter') {
    if (tag === 'a' || isButton(at) && type !== 'checkbox' && type !== 'radio') { at.click(); return true; }
    if (tag === 'input') { const f = n.form(at); changedLast(at); if (types) typedAt.set(at, at.value); if (f) { const by = n.controls(f).find(x => (x.localName === 'button' && x.type === 'submit') || (x.localName === 'input' && ['submit', 'image'].includes(n.type(x)))); if (by) { if (!n.off(by)) by.click(); } else if (n.controls(f).filter(x => x.localName === 'input' && (TEXTS[n.type(x)] || n.type(x) === 'number')).length < 2) submitForm(f, null); return true; } }
    return false;
  }
  if (k === ' ' && isButton(at)) { pressed = at; return true; }
  if (n.edited(at)) { if (text || k === 'Enter' || k === 'Backspace') { editRich(at, k); return true; } return false; }
  const step = { ArrowDown: 40, ArrowUp: -40, PageDown: G.innerHeight * 0.875, PageUp: -G.innerHeight * 0.875, ' ': (m.shiftKey ? -1 : 1) * G.innerHeight * 0.875, Home: -1e9, End: 1e9 }[k];
  if (step && !types) { G.scrollBy(0, step); return true; }
  return false;
}
// What someone sees as one letter, near enough: accents and what is joined to it go along.
class Intl_segments { constructor(s) { this.s = s; } *[Symbol.iterator]() { let at = ''; for (const c of this.s) { if (at && (/^[\p{M}\u200d\ufe0f\u{1f3fb}-\u{1f3ff}]$/u.test(c) || at.endsWith('\u200d'))) at += c; else { if (at) yield at; at = c; } } if (at) yield at; } }
function type_in(at, s, how) {
  if (!typedAt.has(at)) typedAt.set(at, at.value);
  const o = { bubbles: true, composed: true, inputType: how, data: how === 'insertText' || how === 'insertFromPaste' ? s : null };
  if (!fire(at, 'beforeinput', { ...o, cancelable: true }, InputEvent)) return;
  const v = at.value, [a, b] = n.caret(at) ?? [v.length, v.length], most = parseInt(at.getAttribute('maxlength'), 10);
  if (most >= 0) s = s.slice(0, Math.max(0, most - (v.length - (b - a))));
  if (at.localName !== 'textarea') s = s.replace(/[\r\n]/g, '');
  // A number that is not finished yet stays as it is typed.
  n.setValue(at, v.slice(0, a) + s + v.slice(b)); n.setCaret(at, a + s.length, a + s.length); at[IN] = true;
  fire(at, 'input', o, InputEvent);
}
function editRich(at, k) {
  const s = selection, how = k === 'Enter' ? 'insertParagraph' : k === 'Backspace' ? 'deleteContentBackward' : 'insertText', o = { bubbles: true, composed: true, inputType: how, data: how === 'insertText' ? k : null };
  if (!fire(at, 'beforeinput', { ...o, cancelable: true }, InputEvent)) return;
  if (!s.rangeCount || !at.contains(s.anchorNode)) { let x = at; while (x.lastChild) x = x.lastChild; s.collapse(x, sizeOf(x)); }
  const r = s.getRangeAt(0);
  if (!r.collapsed) r.deleteContents(); else if (k === 'Backspace' && r.startContainer.nodeType === 3 && r.startOffset > 0) { const t = r.startContainer, i = r.startOffset; t.deleteData(i - 1, 1); s.collapse(t, i - 1); }
  if (k === 'Enter') { const br = n.element('br', 0); r.insertNode(br); s.collapse(br.parentNode, placeOf(br) + 1); }
  else if (k !== 'Backspace') { let t = r.startContainer, i = r.startOffset; if (t.nodeType !== 3) { const x = n.text(''); r.insertNode(x); t = x; i = 0; } t.insertData(i, k); s.collapse(t, i + k.length); }
  fire(at, 'input', o, InputEvent);
}
function choose(at, k) { at.selectedIndex = k; fire(at, 'input', { bubbles: true, composed: true }); fire(at, 'change', { bubbles: true }); }
// More text than a key gives: pasted, or from what puts characters together.
function text(s) { const at = focused; if (!at) return false; if (n.canType(at)) { type_in(at, s, 'insertText'); return true; } if (n.edited(at)) { for (const c of s) editRich(at, c === '\n' ? 'Enter' : c); return true; } return false; }
function nextFocus(back) {
  const modal = topmost.findLast(x => x.localName === 'dialog'), from = modal ?? document, list = [];
  const go = r => { for (const x of n.kidElements(r)) { const t = x.getAttribute('tabindex'); if (canFocus(x) && !(parseInt(t, 10) < 0) && n.measure(x, 6) && !(x.localName === 'input' && n.type(x) === 'radio' && !x.checked && n.group(x).some(y => y.checked))) list.push(x); if (x.hasAttribute('inert')) continue; const s = n.shadowOf(x); if (s) go(s); go(x); } };
  go(from);
  const order = list.map((x, i) => [Math.max(0, parseInt(x.getAttribute('tabindex'), 10) || 0) || Infinity, i, x]).sort((a, b) => a[0] === b[0] ? a[1] - b[1] : a[0] - b[0]).map(x => x[2]);
  if (!order.length) return;
  const i = order.indexOf(focused);
  const to = order[i < 0 ? (back ? order.length - 1 : 0) : (i + (back ? order.length - 1 : 1)) % order.length];
  focusOn(to, true);
  if (to.localName === 'input' && TEXTS[n.type(to)]) n.setCaret(to, 0, to.value.length);
  intoView(to, { block: 'nearest' });
}
