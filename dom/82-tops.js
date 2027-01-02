// ── what stands on top of the page ──

// `topmost` has the open modal dialogs and popovers in the order of opening. The step names are those of the HTML standard.
const isAuto = p => p.popover === 'auto' || p.popover === 'hint';
// The kind it was opened as: the attribute can be another by now.
const openAs = kind => topmost.filter(x => x[PATH] === kind);
const upFlat = x => x.assignedSlot ?? (x.parentNode?.nodeType === 11 ? x.parentNode.host ?? null : x.parentNode?.nodeType === 1 ? x.parentNode : null);
const holdsFlat = (top, x) => { for (let at = x; at; at = upFlat(at)) if (at === top) return true; return false; };
// Whether nobody can get at an element: by `inert`, or as a modal dialog is open and this is not in it.
function shutOut(x) {
  const modal = topmost.findLast(t => n.bit(t, 64));
  let inside = !modal;
  for (let at = x; at; at = upFlat(at)) { if (at.hasAttribute('inert')) return true; if (at === modal) inside = true; }
  return !inside;
}
// `toggle` comes later, once for all that happened until then and at the turn of the last of it. A dialog that is a popover too has one for each.
const toggles = new Map(), togglesOfPopovers = new Map();
function soonToggle(x, was, now, source = null, all = toggles) {
  const o = { oldState: all.get(x)?.oldState ?? was, newState: now, composed: !!source, source };
  all.set(x, o);
  onceReached(x, () => later(() => { if (all.get(x) === o) { all.delete(x); fire(x, 'toggle', o, kinds.ToggleEvent); } }));
}
function mayToggle(p, on, strict) {
  if (p.popover === null) { if (strict) bad('the element is not a popover', 'NotSupportedError'); return false; }
  if (n.bit(p, 128) !== on) return false;
  if (!n.here(p) || (p.localName === 'dialog' && n.bit(p, 64))) { if (strict) bad('the popover cannot be opened or closed here', 'InvalidStateError'); return false; }
  return true;
}
// The open popover that one belongs to: it stands in it, or was opened from it.
function popoverAround(p, list, source) {
  let best = -1;
  for (const from of [upFlat(p), source]) for (let at = from; at; at = upFlat(at)) { const k = list.indexOf(at); if (k >= 0) { best = Math.max(best, k); break; } }
  return list[best] ?? null;
}
// Closes all that is above `keep`; with none, everything that closes by itself.
function hidePopovers(keep, kind, refocus, tell) {
  const kinds = kind === 'hint' ? ['hint'] : ['hint', 'auto'];
  if (keep && !topmost.includes(keep)) return;
  for (let tries = 0; tries < 1000; tries++) {
    const list = topmost.filter(x => kinds.includes(x[PATH])), k = keep ? topmost.indexOf(keep) : -1, x = list.at(-1);
    if (!x || (keep && (k < 0 || topmost.indexOf(x) <= k))) return;
    hidePopover(x, refocus, tell, false, null, true);
    if (topmost.includes(x)) return;
  }
}
// Closes what was opened from a popover that closes itself.
function hideFrom(p, refocus, tell) {
  const from = x => { for (let at = x[SPACED]; at; at = at[SPACED]) if (at === p) return true; return false; };
  for (const x of topmost.slice(topmost.indexOf(p) + 1).reverse()) if (topmost.includes(x) && x[PATH] !== 'manual' && x[PATH] !== 'modal' && (x[PATH] === p[PATH] || from(x))) hidePopover(x, refocus, tell, false, null, true);
}
function showPopover(p, strict, source = null) {
  if (!mayToggle(p, false, strict) || p[STOP]) return;
  p[STOP] = true;
  // One in a `hint` is one as well.
  const kind = p.popover, seen = source && seenAs(source, p), as = kind === 'auto' && popoverAround(p, topmost.filter(x => x[PATH] === 'hint'), source) ? 'hint' : kind, before = focused, home = p.ownerDocument;
  const mayStill = () => { if (p.ownerDocument === home) return mayToggle(p, false, strict); if (strict) bad('the popover went to another page while it was opened', 'InvalidStateError'); return false; };
  let around = null;
  try {
    if (!fire(p, 'beforetoggle', { oldState: 'closed', newState: 'open', cancelable: true, composed: !!seen, source: seen }, kinds.ToggleEvent)) return;
    if (!mayStill()) return;
    if (kind !== 'manual') {
      around = popoverAround(p, topmost.filter(x => x[PATH] === 'auto' || (as === 'hint' && x[PATH] === 'hint')), source);
      hidePopovers(around, as === 'hint' && !around ? 'hint' : as, false, true);
      if (p.popover !== kind) { if (strict) bad('the popover became another kind while it was opened', 'InvalidStateError'); return; }
      if (!mayStill()) return;
    }
  } finally { p[STOP] = false; }
  const first = !topmost.some(x => x[PATH] === 'auto' || x[PATH] === 'hint');
  p[PATH] = as; p[WAIT] = null; p[SPACED] = around;
  topmost.push(p);
  n.setBit(p, 128, true);
  if (source) n.openedBy(p, source);
  if (p.localName === 'dialog') focusIn(p);
  else { const f = p.hasAttribute('autofocus') ? p : firstFocus(p, true, true); if (f) focusOn(f, false, null, f === p && !handsFocus(p)); }
  if (first && kind !== 'manual' && p.popover !== null) p[WAIT] = before;
  soonToggle(p, 'closed', 'open', seen, togglesOfPopovers);
}
function hidePopover(p, refocus, tell, strict, source = null, alone = false) {
  if (!mayToggle(p, true, strict)) return;
  if (source) source = seenAs(source, p);
  if (!alone && p[PATH] !== 'manual') { hideFrom(p, refocus, tell); if (!mayToggle(p, true, strict)) return; }
  if (tell) {
    fire(p, 'beforetoggle', { oldState: 'open', newState: 'closed', composed: !!source, source }, kinds.ToggleEvent);
    if (!alone && p[PATH] !== 'manual' && topmost.at(-1) !== p) hideFrom(p, refocus, false);
    if (!mayToggle(p, true, strict)) return;
  }
  const back = p[WAIT], inside = focused && holdsFlat(p, focused);
  letDown(p);
  if (tell) soonToggle(p, 'open', 'closed', source, togglesOfPopovers);
  if (back && refocus && inside && n.here(back)) focusOn(back, false);
}
function letDown(p) { n.setBit(p, 128, false); n.setBit(p, 64, false); drop(topmost, p); p[WAIT] = null; p[PATH] = null; p[SPACED] = null; }
// An element left the page.
function leftPage(x) { if (!topmost.includes(x)) return; if (n.bit(x, 128) && x[PATH] !== 'manual') hideFrom(x, false, false); letDown(x); }

// The first element in `top` that takes the focus, or the first with `autofocus`.
// One with a `tabindex` below 0 takes it as well, as in Chromium: the cookie dialog of Cookiebot goes by that.
const handsFocus = x => { const s = n.shadowOf(x); return !!s && n.shade(s, 1); };
function firstFocus(top, asked, bare) {
  // What a slot shows is looked at where the slot stands.
  const kids = top.localName === 'slot' && n.isShadow(n.root(top, false)) ? slottedDeep(top).filter(x => x.nodeType === 1) : n.kidElements((!bare && n.shadowOf(top)) || top);
  for (const x of kids) {
    if (x.hasAttribute('inert')) continue;
    const s = n.shadowOf(x);
    if (!asked || x.hasAttribute('autofocus')) { if (canFocus(x) && n.measure(x, 6)) return x; if (asked && s && n.shade(s, 1)) return firstFocus(x, true) ?? firstFocus(x, false); }
    if (asked && x.localName === 'dialog') continue;
    const y = firstFocus(x, asked);
    if (y) return y;
  }
  return null;
}
let autoDone = false;
// The elements with `autofocus` that had their chance.
const autoPassed = new WeakSet();
// The first that was said to have `autofocus` and can take the focus gets it, once. Nothing does when a script or the address was before it.
function flushAutofocus() {
  const asked = n.focusAsked();
  if (!asked.length) return;
  if (focused || document.querySelector(':target')) { autoDone = true; return; }
  for (const x of asked) {
    if (autoPassed.has(x) || !n.here(x) || x.ownerDocument !== document || !x.hasAttribute('autofocus')) continue;
    autoPassed.add(x);
    focusSeen(x);
    if (focused) { autoDone = true; return; }
  }
}
function focusIn(top) {
  autoDone = true;
  const shut = n.shadowOf(top) && !handsFocus(top), f = top.hasAttribute('autofocus') || shut ? top : firstFocus(top, true) ?? firstFocus(top, false) ?? top;
  if (focusOn(f, false, null, f === top && !handsFocus(top)) === false && focused && shutOut(focused)) focusOn(null, false);
}

// ── dialogs ──

function openDialog(d, modal) {
  if (d.open) { if (modal === n.bit(d, 64)) return; bad('the dialog is open already', 'InvalidStateError'); }
  if (modal && !n.here(d)) bad('the dialog is not on the page', 'InvalidStateError');
  if (modal && n.bit(d, 128)) bad('the dialog is open as a popover', 'InvalidStateError');
  if (!fire(d, 'beforetoggle', { oldState: 'closed', newState: 'open', cancelable: true }, kinds.ToggleEvent)) return;
  if (d.open || (modal && (!n.here(d) || n.bit(d, 128)))) return;
  soonToggle(d, 'closed', 'open');
  d.open = true;
  const before = focused;
  if (modal) { drop(topmost, d); d[PATH] = 'modal'; n.setBit(d, 64, false); topmost.push(d); n.setBit(d, 64, true); }
  hidePopovers(popoverAround(d, openAs('auto'), null), 'auto', false, true);
  d[WAIT] = before;
  if (n.here(d)) focusIn(d);
}
function closeDialog(d, v) {
  if (!d.open) return;
  fire(d, 'beforetoggle', { oldState: 'open', newState: 'closed' }, kinds.ToggleEvent);
  if (!d.open) return;
  soonToggle(d, 'open', 'closed');
  const modal = n.bit(d, 64), back = d[WAIT], inside = focused && holdsFlat(d, focused);
  if (inside && !(back && n.here(back))) lostFocus();
  d.open = false;
  if (modal) letDown(d); else d[WAIT] = null;
  if (v !== undefined) d[OF] = String(v);
  if (back && (modal || inside)) { if (n.here(back)) focusOn(back, false); }
  later(() => fire(d, 'close'));
}
const asksToClose = new Set();
function askToClose(d, v) {
  if (!d.open || asksToClose.has(d)) return;
  asksToClose.add(d);
  try { if (fire(d, 'cancel', { cancelable: true })) closeDialog(d, v); } finally { asksToClose.delete(d); }
}
const closedBy = d => { const v = lowered(d.getAttribute('closedby') ?? ''); return v === 'any' || v === 'none' || v === 'closerequest' ? v : n.bit(d, 64) ? 'closerequest' : 'none'; };
// Escape, or going back on a phone: what is on top goes first.
function closeTop() {
  const x = topmost.findLast(t => t[PATH] !== 'manual') ?? n.find(document, 'dialog[open]').findLast(d => closedBy(d) !== 'none');
  if (!x) return false;
  if (x.localName === 'dialog' && !n.bit(x, 128)) { if (closedBy(x) !== 'none') askToClose(x); } else hidePopover(x, true, true, false);
  return true;
}
// A press outside of what is open closes it. `down` and `up` are what was pointed at, and both have to be outside.
function topAt(x) {
  const list = topmost.filter(t => t[PATH] === 'auto' || t[PATH] === 'hint');
  let best = -1;
  for (let at = x; at; at = upFlat(at)) { best = Math.max(best, list.indexOf(at)); const by = at.localName === 'button' || at.localName === 'input' ? at.popoverTargetElement ?? at.commandForElement : null; if (by) best = Math.max(best, list.indexOf(by)); }
  return list[best] ?? null;
}
function pressedOutside(down, up, x, y) {
  const a = topAt(down), b = topAt(up);
  if (a === b) hidePopovers(a, 'auto', false, true);
  const d = topmost.findLast(t => n.bit(t, 64)) ?? n.find(document, 'dialog[open]').findLast(t => closedBy(t) === 'any');
  if (!d || closedBy(d) !== 'any') return;
  const r = d.getBoundingClientRect(), within = x >= r.left && x < r.right && y >= r.top && y < r.bottom;
  if (!within && (down === d || !holdsFlat(d, down)) && (up === d || !holdsFlat(d, up))) askToClose(d);
}

// Who has the focus and is not shown any more loses it, once per picture.
function fixFocus() { if (focused && !(isShown(focused) && (canTake(focused) || focused.localName === 'dialog' || focused.hasAttribute('popover')) && !shutOut(focused))) lostFocus(); }

// ── details ──

const seenOpen = new WeakSet();
function detailsChanged(x, open) {
  if (open && n.here(x)) seenOpen.add(x);
  soonToggle(x, open ? 'closed' : 'open', open ? 'open' : 'closed');
  const name = x.getAttribute('name');
  if (open && name) for (const y of n.find(n.root(x, false), 'details[open][name]')) if (y !== x && y.getAttribute('name') === name) y.open = false;
}
function detailsCame(x) {
  if (!x.open) return;
  // One that is only put in another place said so before.
  const had = seenOpen.has(x); seenOpen.add(x);
  if (!onlyOne(x) && !had) soonToggle(x, 'closed', 'open');
}
// Closes `x` when another one of its name was open before it.
function onlyOne(x) {
  const name = x.getAttribute('name');
  if (!name || !n.find(n.root(x, false), 'details[open][name]').some(y => y !== x && seenOpen.has(y) && y.getAttribute('name') === name)) return false;
  x.open = false;
  return true;
}
// Opens the `<details>` around what somebody goes to.
// What hides `x` is opened, all of it found first, as somebody who hears of it may change the page.
function openAround(x) {
  const all = [];
  for (let at = x; at; at = upFlat(at)) { if (at.nodeType === 1 && isUntilFound(at.getAttribute('hidden'))) all.push([at, true]); const d = at.parentNode; if (d?.localName === 'details' && !d.open && firstSummary(d) !== at) all.push([d, false]); }
  for (const [at, hidden] of all) {
    if (!n.here(at) || !at.contains(x)) return;
    if (!hidden) { if (at.open) return; at.open = true; continue; }
    if (!isUntilFound(at.getAttribute('hidden'))) return;
    fire(at, 'beforematch', { bubbles: true });
    if (!n.here(at) || !isUntilFound(at.getAttribute('hidden'))) return;
    at.removeAttribute('hidden');
  }
}
const firstSummary = d => n.kidElements(d).find(x => x.localName === 'summary');

// ── buttons that open and close ──

const COMMANDS = {
  'show-modal': (d, at) => { if (!d.open) openDialog(d, true); }, close: (d, at) => closeDialog(d, at.getAttribute('value') ?? undefined), 'request-close': (d, at) => askToClose(d, at.getAttribute('value') ?? undefined),
  'show-popover': (p, at) => { if (!n.bit(p, 128)) showPopover(p, false, at); }, 'hide-popover': (p, at) => hidePopover(p, true, true, false, at), 'toggle-popover': (p, at) => n.bit(p, 128) ? hidePopover(p, true, true, false, at) : showPopover(p, false, at),
};
function pressButton(at, t, from, user) {
  const f = n.form(at);
  if (f && t === 'submit') { submitForm(f, at, user); return; }
  if (f && t === 'reset') { resetForm(f); return; }
  // One that does not say what it is does nothing in a form once it has a command.
  if (f && !/^button$/i.test(at.getAttribute('type') ?? '')) return;
  const to = at.commandForElement;
  if (to) {
    const how = at.getAttribute('command') ?? '', word = how.toLowerCase(), own = how.startsWith('--');
    // Popover commands are said to any element, those of a dialog to a dialog only.
    if (!own && !(COMMANDS[word] && (word.endsWith('popover') || to.localName === 'dialog'))) return;
    if (!fire(to, 'command', { cancelable: true, source: seenAs(at, to), command: own ? how : word }, kinds.CommandEvent) || own || !n.here(to)) return;
    if (word.endsWith('popover') && to.popover == null) return;
    COMMANDS[word](to, at);
    return;
  }
  const p = at.popoverTargetElement, want = lowered(at.getAttribute('popovertargetaction') ?? '');
  if (p && p.popover != null && !(from && at !== p && holdsFlat(at, p) && holdsFlat(p, from))) COMMANDS[want === 'show' || want === 'hide' ? want + '-popover' : 'toggle-popover'](p, at);
}
