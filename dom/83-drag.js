// ── dragging and dropping ──

// What is being dragged is held by the engine of the host (`live_drag.blood`), as it can go from one window to another or come from outside: every window is told with
// `dragStep` what happens on it. A press that may become a drag knows what it would take along (`pressed.grab`).
let hauled = null, below = null, fetched = null;
const EFFECTS = { none: '', copy: 'c', link: 'l', move: 'm', copyLink: 'cl', copyMove: 'cm', linkMove: 'lm', all: 'clm', uninitialized: 'clm' };
const mayDo = (may, eff) => eff !== 'none' && EFFECTS[may].includes(eff[0]);
const usual = may => may === 'uninitialized' || may === 'all' ? 'copy' : ['move', 'copy', 'link'].find(x => mayDo(may, x)) ?? 'none';

const hits = (l, x, y) => [...l].some(r => x >= r.left && x < r.right && y >= r.top && y < r.bottom);
// What a press at this place takes along when the pointer goes on: a picked text, or the innermost thing that can be dragged.
function grabAt(found, x, y) {
  const field = upFrom(found).find(z => n.canType(z));
  if (field) { if (field !== focused || n.type(field) === 'password') return null; const [a, b] = caretOf(field), k = n.letterAt(field, x, y); return a < b && k >= a && k < b ? { at: field, sort: 'field', from: a, to: b } : null; }
  // Nothing goes along with a press in a field or in what can be edited, but for what is in there itself.
  const way = upFrom(found), stop = way.findIndex(z => /^(select|textarea)$/.test(z.localName) || (z.localName === 'input' && TEXTS[n.type(z)]) || (n.edited(z) && !n.edited(z.parentNode)));
  const thing = (stop < 0 ? way : way.slice(0, stop)).find(z => { const v = lowered(z.getAttribute('draggable') ?? ''); return v === 'true' || (v !== 'false' && (z.localName === 'img' || (z.localName === 'a' && z.hasAttribute('href')))); });
  if (!(thing && lowered(thing.getAttribute('draggable') ?? '') === 'true') && !selection.isCollapsed) {
    const r = selection[NOW]();
    if (r && hits(r.getClientRects(), x, y)) { const p = n.placeAt(x, y, false); return { at: p && isText(p[0]) ? p[0] : found, sort: 'text' }; }
  }
  return thing ? { at: thing, sort: lowered(thing.getAttribute('draggable') ?? '') === 'true' ? 'thing' : thing.localName } : null;
}
const farEnough = (g, x, y) => Math.abs(x - g.x) > 3 || Math.abs(y - g.y) > 3;

function dragEvent(at, type, x, y, buttons, mods, all, related) { return mouse(at, type, { clientX: x, clientY: y, screenX: x, screenY: y, buttons, ...modsOf(mods), dataTransfer: all, relatedTarget: related ?? null, cancelable: !/leave|end/.test(type) }, DragEvent); }

// Starts a drag: false when there is nothing to it or the page does not want it.
function lift(g, mods, now) {
  const all = new DataTransfer(), o = all[OF], put = (t, s) => all.setData(t, s);
  o.may = 'uninitialized';
  let shown = g.at, rect;
  if (g.sort === 'field') put('text/plain', g.at.value.slice(g.from, g.to));
  else if (g.sort === 'text') { put('text/html', pickedMarkup()); put('text/plain', selection.toString()); const l = [...selection[NOW]().getClientRects()]; rect = l.length && [Math.min(...l.map(r => r.left)), Math.min(...l.map(r => r.top)), Math.max(...l.map(r => r.right)), Math.max(...l.map(r => r.bottom))]; }
  else for (const z of upFrom(g.at)) {
    if (z.localName === 'a' && z.hasAttribute('href') && z.draggable && !all.types.includes('text/uri-list')) { put('text/uri-list', z.href); put('text/plain', z.href); const c = z.cloneNode(true); c.setAttribute('href', z.href); put('text/html', c.outerHTML); }
    if (z.localName === 'img' && z.draggable && z.currentSrc) { put('text/uri-list', z.currentSrc); const c = z.cloneNode(false); c.setAttribute('src', z.currentSrc); put('text/html', c.outerHTML); }
  }
  const el = isText(g.at) ? g.at.parentNode : g.at;
  if (g.sort === 'thing') rect = null;
  hauled = { at: g.at, sort: g.sort, all, from: g.from, to: g.to, host: g.sort === 'text' && n.edited(el) ? edits().hostOf(el) : null };
  if (!dragEvent(g.at, 'dragstart', g.x, g.y, 1, mods, all)) { hauled = null; return false; }
  o.shut = 'hidden';
  for (const x of o.list) { const d = x[OF]; n.dragAdd(d.type, d.kind === 'file' ? d.what.name : '', d.kind === 'file' ? d.what[OF] : n.encode(d.what)); }
  const [pic, dx, dy] = o.shown ?? [];
  if (pic && !pic.isConnected && !(pic.localName === 'img' && pic.naturalWidth * pic.naturalHeight <= 1)) n.missing('`setDragImage` with something that is not on the page');
  if (rect) n.dragBegin(o.may, null, g.x - rect[0], g.y - rect[1], g.x, g.y, ...rect); else { const r = (pic ?? shown).getBoundingClientRect(); n.dragBegin(o.may, pic ? pic.isConnected ? pic : null : shown, pic ? dx : g.x - r.left, pic ? dy : g.y - r.top, g.x, g.y); }
  const p = pressed, had = isHeld(1);
  unpress(); picking = null; lastClick = null;
  if (p) for (const z of upFrom(p.at)) n.setBit(z, 2, false);
  last.buttons = 0;
  const from = had ?? now;
  if (from.isConnected) for (const t of ['pointercancel', 'pointerout']) mouse(from, t, { ...POINTER, clientX: g.x, clientY: g.y, button: 0, cancelable: false }, PointerEvent);
  for (const z of upFrom(from)) mouse(z, 'pointerleave', { ...POINTER, clientX: g.x, clientY: g.y, button: 0, cancelable: false, bubbles: false }, PointerEvent);
  holders.get(1).wants = null; settleHold(1, { ...POINTER, clientX: g.x, clientY: g.y });
  return true;
}

// The data of the drag for an event on this window: `how` says what it lets a page do.
function dragData(how) {
  const [id, may] = n.dragNow();
  if (fetched?.id !== id) fetched = { id, list: n.dragItems().map(([type, name, data]) => new DataTransferItem(WAIT, name === '' ? 'string' : 'file', type, name === '' ? n.decode(data, false) : new File([data], name, { type }))) };
  const all = new DataTransfer(), o = all[OF];
  const rank = x => x.kind === 'file' ? 4 : ({ 'text/plain': 0, 'text/uri-list': 1, 'text/html': 2 })[x.type] ?? 3;
  o.list = fetched.list.toSorted((a, b) => rank(a) - rank(b));
  restocked(o);
  o.may = how === 'read' ? may : may === 'uninitialized' ? 'all' : may;
  o.drop = usual(may); o.shut = how;
  return all;
}
// Where a drop at this place would go when the page says nothing: a field, one for files, or what can be edited.
function takesDrop(at, x, y) {
  for (const z of upFrom(at)) {
    if (z.localName === 'input' && n.type(z) === 'file') return !n.off(z) && fetched.list.some(i => i.kind === 'file') ? { file: z } : null;
    if (n.canType(z)) return z.readOnly || n.off(z) || !fetched.list.some(i => i.kind === 'string') ? null : { field: z, k: n.letterAt(z, x, y) };
    if (FIELDS[z.localName]) return null;
  }
  if (!n.edited(at) || !fetched.list.some(i => i.kind === 'string' && /^text\/(plain|html|uri-list)$/.test(i.type))) return null;
  const host = edits().hostOf(at), p = n.placeIn(host, x, y) ?? [host, 0];
  return { host, x: p[0], k: p[1], upper: !!p[2] };
}
// What was dragged goes along when it comes out of something that can be edited here, and control is not down.
const goesAlong = (to, mods) => !to.file && !!hauled && (hauled.sort === 'field' ? !hauled.at.readOnly && !n.off(hauled.at) : !!hauled.host) && !(mods & 1);

let landing = 'none', lands = null;
// `kind`: `drag` and `end` for the window it comes from, `over`, `leave` and `drop` for the one the pointer is on. Answers with what a drop would do.
function dragStep(kind, x, y, mods, first, eff) {
  if (kind === 'drag') { if (hauled) { const o = hauled.all[OF]; o.drop = 'none'; if (hauled.at.isConnected) dragEvent(hauled.at, 'drag', x, y, first ? 0 : 1, mods, hauled.all); } return 'none'; }
  if (kind === 'end') { const h = hauled; hauled = null; fetched = null; if (h) { h.all[OF].drop = eff; if (h.at.isConnected) dragEvent(h.at, 'dragend', x, y, 0, mods, h.all); } return 'none'; }
  if (kind === 'leave') { const was = below; below = null; lands = null; landing = 'none'; n.dragMark(); if (was?.isConnected) { const all = dragData('hidden'); all[OF].drop = 'none'; all[OF].may = n.dragNow()[1]; dragEvent(was, 'dragleave', x, y, 0, mods, all); } if (!hauled) fetched = null; return 'none'; }
  if (kind === 'over') {
    const to = n.at(x, y) ?? document.documentElement, was = below, fresh = to !== was, may = n.dragNow()[1];
    if (!to) return 'none';
    const say = type => {
      const all = dragData('hidden'), goes = dragEvent(to, type, x, y, 1, mods, all, fresh ? was : null);
      lands = null;
      if (!goes) return landing = mayDo(may, all.dropEffect) ? all.dropEffect : 'none';
      lands = takesDrop(to, x, y);
      if (!lands) return landing = 'none';
      return landing = goesAlong(lands, mods) && mayDo(may, 'move') ? 'move' : mayDo(may, 'copy') ? 'copy' : usual(may);
    };
    if (fresh) { below = to; say('dragenter'); if (was?.isConnected) { const all = dragData('hidden'); all[OF].drop = 'none'; dragEvent(was, 'dragleave', x, y, 1, mods, all, to); } }
    if (!fresh || first) say('dragover');
    const p = landing !== 'none' && lands?.host?.isConnected && lands.x.isConnected ? n.markRect(lands.host, lands.x, lands.k, lands.upper) : null;
    if (p) n.dragMark(...p); else if (lands?.field) n.dragMark(lands.field, lands.k); else n.dragMark();
    return landing;
  }
  // It is let go here.
  const at = below, to = lands, does = landing;
  below = null; lands = null; landing = 'none'; n.dragMark();
  if (!at?.isConnected || does === 'none') return 'none';
  const all = dragData('read');
  all[OF].drop = does;
  const goes = dragEvent(at, 'drop', x, y, 1, mods, all);
  if (goes && to) settleDrop(to, all, goesAlong(to, mods) && does === 'move');
  if (!hauled) fetched = null;
  return does;
}
function settleDrop(to, given, moves) {
  if (to.file) { const l = given.files; if (!to.file.isConnected) return; to.file.files = to.file.multiple ? l : fixed([...l].slice(0, 1), FileList); fire(to.file, 'input', { bubbles: true, composed: true }); fire(to.file, 'change', { bubbles: true }); return; }
  const all = dragData('read');
  all[OF].drop = 'none';
  if (to.field) {
    const s = (all.getData('text/plain') || all.getData('url')).replace(/\r\n?/g, '\n');
    let k = to.k;
    if (moves) { if (hauled.sort === 'field') { const { at, from, to: end } = hauled; if (at === to.field && k >= from && k <= end) return; type_in(at, '', 'deleteByDrag', false, [from, end]); if (at === to.field && k > end) k -= end - from; } else edits().takeOut(hauled.host, true, 'letter', 'deleteByDrag'); }
    if (!to.field.isConnected) return;
    focusOn(to.field, false); picked(to.field, k, k);
    const was = to.field.value.length;
    type_in(to.field, s, 'insertFromDrop');
    const now = caretOf(to.field)[1]; if (now > k && to.field.value.length !== was) picked(to.field, k, now);
    return;
  }
  const r = document.createRange();
  if (!to.x.isConnected) return;
  r.setStart(to.x, Math.min(to.k, to.x.nodeType === 1 ? to.x.childNodes.length : to.x.length));
  if (moves) {
    // Let go on itself: nothing happens.
    if (hauled.host) { const s = selection[NOW](); if (s && s.isPointInRange(r.startContainer, r.startOffset)) { selection.collapse(r.startContainer, r.startOffset); return; } }
    if (hauled.sort === 'field') type_in(hauled.at, '', 'deleteByDrag', false, [hauled.from, hauled.to]); else edits().takeOut(hauled.host, true, 'letter', 'deleteByDrag');
  }
  if (!to.host.isConnected || !to.host.contains(r.startContainer)) return;
  selection.setBaseAndExtent(r.startContainer, r.startOffset, r.startContainer, r.startOffset);
  focusOn(to.host, false);
  if (!all.types.includes('text/plain') && !all.types.includes('text/html')) all[OF].list.push(new DataTransferItem(WAIT, 'string', 'text/plain', all.getData('url')));
  // What came is picked: it starts after as many letters as stood before it.
  const before = document.createRange(); before.setStart(to.host, 0); before.setEnd(r.startContainer, r.startOffset);
  let left = before.toString().length;
  if (!edits().insert(to.host, all, 'insertFromDrop') || !to.host.contains(selection.focusNode) || !selection.isCollapsed) return;
  const walk = document.createTreeWalker(to.host, 4);
  while (walk.nextNode() && walk.currentNode.length <= left) left -= walk.currentNode.length;
  const [x, k] = [selection.focusNode, selection.focusOffset];
  if (isText(walk.currentNode) && walk.currentNode.length > left) selection.setBaseAndExtent(walk.currentNode, left, x, k);
}
