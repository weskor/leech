// What can be edited with `contenteditable`: typing, taking out, moving about, bringing back. All of it is read when someone first does so.

let editor;
const edits = () => editor ??= makeEditor();
const typing = () => focused && n.canType(focused) ? focused : null;
// What the host hands in for the next paste or drop, or for a script that reads the clipboard.
let handed = null;
function hand(type, name, data) { handed ??= new DataTransfer(); if (name) handed.items.add(new File([data], name, { type })); else handed.setData(type, new TextDecoder().decode(data)); }
function takeHanded() { const all = handed ?? new DataTransfer(); handed = null; return all; }
function paste() {
  const all = takeHanded(), field = focused && n.canType(focused) ? focused : null, r = selection[NOW](), a = r?.startContainer;
  const to = field ?? (a ? a.nodeType === 1 ? a : a.parentNode : document.body);
  if (!to || !fire(to, 'paste', { bubbles: true, cancelable: true, composed: true, clipboardData: closed(all) }, kinds.ClipboardEvent)) return !!to;
  if (field) { const s = all.getData('text/plain').replace(/\r\n?/g, '\n'); if (s && !field.readOnly) type_in(field, s, 'insertFromPaste'); return !!s; }
  const host = r && n.edited(to) ? edits().hostOf(to) : null;
  return !!host && edits().insert(host, all, 'insertFromPaste');
}
// Data that can be read and not changed.
function closed(all) { all[OF].shut = true; return all; }

// later: unasked n G OF NOW WAIT document selection Range StaticRange InputEvent DataTransfer DOMParser fire getComputedStyle compare inWhole placeOf isText isLetters isBlock line scrollBox isScroller type_in caretOf picked focusOn copyOut pickAll
function makeEditor() {
  // The steps `n.walk` knows, as in live_edit.blood.
  const LEFT = 0, RIGHT = 1, BACK = 2, ON = 3, WORD_BACK = 4, WORD_ON = 5, UP = 6, DOWN = 7, LINE_START = 8, LINE_END = 9, PARA_START = 10, PARA_END = 11, TOP = 12, BOTTOM = 13, STAY = 14;
  const WHOLE = 'img, input, select, textarea, video, audio, canvas, object, embed, iframe, hr, svg, math, meter, progress, table, [contenteditable="false" i]';
  const BLANK = /[ \t\n\r\f]/, SPACE = /[ \t\n\r\f\u00a0]/;
  let unit = 'div';

  // ── what stands where ──

  function hostOf(x) { let h = null; for (let at = x.nodeType === 1 ? x : x.parentNode; at && at.nodeType === 1; at = at.parentNode) if (n.edited(at)) h = at; else if (h) break; return h; }
  const looks = x => getComputedStyle(x.nodeType === 1 ? x : x.parentNode);
  const folds = x => !/^(pre$|pre-wrap|break)/.test(looks(x).whiteSpace), breaks = x => !/^(pre|break)/.test(looks(x).whiteSpace);
  const plain = host => /^plaintext-only$/i.test(host.getAttribute('contenteditable') ?? '');
  const blockOf = (x, host) => { let at = x.nodeType === 1 ? x : x.parentNode; while (at !== host && !isBlock(at)) at = at.parentNode; return at; };
  const cellOf = (x, host) => { for (let at = x; at && at !== host; at = at.parentNode) if (/^(td|th|caption)$/.test(at.localName)) return at; return host; };
  const isBr = x => x?.nodeType === 1 && x.localName === 'br', isWhole = x => x.nodeType === 1 && x.matches(WHOLE);
  // What comes before or after a place in its line: a text with something in it, a `<br>` or something whole; null at an end of the block.
  function beside(x, k, block, back) {
    for (;;) {
      if (isText(x) && (back ? k > 0 : k < x.length)) return x;
      const y = isText(x) ? null : x.childNodes[back ? k - 1 : k];
      if (y) { if (y.nodeType === 1 && (isBr(y) || isWhole(y))) return y; if (y.nodeType === 1 && isBlock(y)) return null; x = y; k = back ? isText(y) ? y.length : y.childNodes.length : 0; if (y.nodeType !== 1 && !isText(y)) { x = y.parentNode; k = placeOf(y) + (back ? 0 : 1); } continue; }
      if (x === block || !x.parentNode) return null;
      k = placeOf(x) + (back ? 0 : 1); x = x.parentNode;
    }
  }
  // Nothing to be seen in it but perhaps the `<br>` that keeps it open.
  function bare(x) {
    let ends = 0;
    const look = y => { for (const z of y.childNodes) { if (isText(z)) { if (z.length && (!/^[ \t\n\r\f]*$/.test(z.data) || !folds(z))) return false; } else if (z.nodeType === 1) { if (isBr(z)) { if (ends++) return false; } else if (isWhole(z) || !look(z)) return false; } } return true; };
    return look(x);
  }
  const where = () => { const s = selection, r = s[NOW](); return r ? [s.anchorNode, s.anchorOffset, s.focusNode, s.focusOffset] : null; };
  const same = (a, b) => !!a && !!b && a.every((x, i) => x === b[i]);
  const go = ([x, k]) => selection.collapse(x, k);
  // Where the mark is, or the start of what is picked, as `n.walk` has it.
  function place(host, end) {
    const r = selection[NOW](), [x, k] = end ? [r.endContainer, r.endOffset] : [r.startContainer, r.startOffset];
    // Editors hold a place open by letters that nobody sees.
    if (isText(x) && /^[\u200b\u2060\ufeff]+$/.test(x.data)) return [x, k];
    const at = n.walk(host, x, k, STAY, null, line.upper)?.slice(0, 2) ?? [x, k];
    if (end || r.collapsed) return at;
    // What is picked starts at its first letter, not at the end of what comes before that.
    const next = n.around(host, x, k)?.[1];
    return next && next[4] && next[0] === 0 ? [next[1], next[2]] : at;
  }
  const settled = (host, [x, k]) => n.walk(host, x, k, STAY, null, false)?.slice(0, 2) ?? [x, k];

  // ── changes, and taking them back ──

  let step = null, kept = null;
  const done = [], undone = [];
  function put(up, x, next = null) { if (x.parentNode) take(x); up.insertBefore(x, next); step.ops.push([0, up, x, next]); }
  function take(x) { step.ops.push([1, x.parentNode, x, x.nextSibling]); x.parentNode.removeChild(x); }
  function letters(t, at, count, s) { if (!count && !s) return; step.ops.push([2, t, at, t.data.slice(at, at + count), s]); t.replaceData(at, count, s); }
  const replay = {
    put(up, x, next) { if (!x.contains(up) && (!next || next.parentNode === up)) up.insertBefore(x, next); },
    take(x) { if (x.parentNode) x.parentNode.removeChild(x); },
    letters(t, at, had, s) { if (t.data.slice(at, at + had.length) === had) t.replaceData(at, had.length, s); },
  };
  // `kind` 1 types and 2 takes out, a piece at a time: such changes go back together when nothing else came between.
  function act(host, kind, f) {
    const from = where(), last = done.at(-1), joins = kind && last && last.kind && last.host === host && !(kind === 2 && last.kind === 1) && same(last.to, from);
    step = joins ? last : { host, ops: [], from, to: null, kind };
    const s = step;
    try { f(); } finally { step = null; }
    s.kind = kind; s.to = where();
    if (!s.ops.length) return false;
    if (!joins) { done.push(s); if (done.length > 300) done.shift(); }
    undone.length = 0;
    return true;
  }
  // The same for a field, whose text is one value.
  function typed(at, was, caret, kind) {
    const last = done.at(-1), now = at.value;
    if (was === now) return;
    undone.length = 0;
    if (kind && last && last.field === at && last.kind && !(kind === 2 && last.kind === 1) && last.now === was && last.to[0] === caret[0] && last.to[1] === caret[1]) { last.now = now; last.to = caretOf(at); last.kind = kind; return; }
    done.push({ field: at, host: at, was, now, from: caret, to: caretOf(at), kind });
    if (done.length > 300) done.shift();
  }
  function turnBack(again) {
    const [list, other] = again ? [undone, done] : [done, undone], how = again ? 'historyRedo' : 'historyUndo';
    let s;
    while ((s = list.at(-1)) && !(n.here(s.host) && (!s.field || (n.canType(s.host) && s.host.value === (again ? s.was : s.now))))) list.pop();
    if (!s) return false;
    if (!ask(s.field ? null : s.host, how, null, null, null, s.host)) return true;
    list.pop(); other.push(s); s.kind = 0; kept = null;
    if (s.field) { n.setValue(s.host, again ? s.now : s.was); picked(s.host, ...(again ? s.to : s.from)); }
    else {
      for (const [k, x, a, b, c] of again ? s.ops : s.ops.toReversed()) if (!s.host.contains(x)) continue; else if (k === 2) again ? replay.letters(x, a, b, c) : replay.letters(x, a, c, b); else if ((k === 0) === again) replay.put(x, a, b); else replay.take(a);
      const to = again ? s.to : s.from;
      if (to && [0, 2].every(i => n.here(to[i]))) selection.setBaseAndExtent(to[0], Math.min(to[1], sized(to[0])), to[2], Math.min(to[3], sized(to[2])));
    }
    focusOn(s.host, true);
    tell(s.host, how);
    return true;
  }
  const sized = x => isLetters(x) ? x.length : x.childNodes.length;

  // ── the page is asked before and told after ──

  const ranges = () => { const r = selection[NOW](); return r ? [new StaticRange(r)] : []; };
  let quiet = false;
  function ask(host, how, data = null, all = null, at = null, to = host) {
    if (!quiet && !fire(to, 'beforeinput', { bubbles: true, composed: true, cancelable: true, inputType: how, data, dataTransfer: all, targetRanges: host ? at ?? ranges() : [] }, InputEvent)) return false;
    const r = selection[NOW]();
    return !host || (n.here(host) && !!r && host.contains(r.startContainer) && host.contains(r.endContainer));
  }
  function tell(host, how, data = null, all = null) { reveal(host); fire(host, 'input', { bubbles: true, composed: true, inputType: how, data, dataTransfer: all }, InputEvent); }
  // Scrolls until the place where someone types can be seen.
  function reveal(host) {
    const r = selection[NOW](), at = r && n.markRect(host, selection.focusNode, selection.focusOffset, line.upper);
    if (!at) return;
    let [x, y, h] = at;
    for (let up = host.contains(selection.focusNode) ? selection.focusNode.nodeType === 1 ? selection.focusNode : selection.focusNode.parentNode : host; up && up.nodeType === 1; up = up.parentNode) {
      if (isScroller(up) || up === document.body || (up.scrollHeight <= up.clientHeight && up.scrollWidth <= up.clientWidth) || !n.measure(up, 7)) continue;
      const b = up.getBoundingClientRect(), [left, high, w, h1] = [0, 1, 2, 3].map(k => n.measure(up, k, true)), t = b.top + high, l = b.left + left, by = y < t ? y - t : Math.max(0, y + h - t - h1), over = x < l ? x - l : Math.max(0, x + 1 - l - w);
      if (!by && !over) continue;
      const was = [n.scrolled(up, 0), n.scrolled(up, 1)];
      scrollBox(up, was[0] + over, was[1] + by, false, 'instant'); x -= n.scrolled(up, 0) - was[0]; y -= n.scrolled(up, 1) - was[1];
    }
    const by = y < 0 ? y : Math.max(0, y + h - G.innerHeight);
    if (by) G.scrollBy({ top: by, behavior: 'instant' });
  }

  // ── taking out ──

  // Parts what is around a place until it stands right in `top`.
  function split(x, k, top) {
    while (x !== top) {
      const up = x.parentNode, size = sized(x);
      if (k > 0 && k < size) {
        if (isText(x)) { const t = n.text(x.data.slice(k)); letters(x, k, size - k, ''); put(up, t, x.nextSibling); }
        else { const c = x.cloneNode(false); put(up, c, x.nextSibling); for (const y of [...x.childNodes].slice(k)) put(c, y); }
      }
      k = placeOf(x) + (k > 0 || (!size && isText(x)) ? 1 : 0); x = up;
    }
    return [x, k];
  }
  // A place in the text next to it, when there is one.
  const inText = ([x, k]) => { if (isText(x)) return [x, k]; const a = x.childNodes[k - 1], b = x.childNodes[k]; return a && isText(a) ? [a, a.length] : b && isText(b) ? [b, 0] : [x, k]; };
  const ROWS = /^(tbody|thead|tfoot|tr|td|th|caption)$/;
  // Takes out all between two places and joins what is left of the first and the last block. Gives the place where it was.
  function cut(a, i, b, j, host) {
    const A = blockOf(a, host), B = blockOf(b, host), apart = cellOf(a, host) !== cellOf(b, host), o = { a, i, b, j }, gone = [];
    // Spaces that nobody saw do not come up when what hid them goes.
    if (isText(a) && i && folds(a) && !/[^ \t\n\r\f]/.test(a.data.slice(0, i))) { const y = beside(a, 0, A, true); if (!y || isBr(y)) { letters(a, 0, i, ''); if (b === a) j -= i; i = 0; } }
    if (isText(b) && folds(b) && /^[ \t\n\r\f]+$/.test(b.data.slice(j)) && !beside(b, b.length, B, false)) letters(b, j, b.length - j, '');
    let top = a; while (!top.contains(b)) top = top.parentNode;
    if (a === b && isLetters(a)) letters(a, i, j - i, '');
    else {
      const look = (x, all) => { for (const y of x.childNodes) if (all || inWhole(y, o)) { if (ROWS.test(y.localName)) look(y, true); else gone.push(y); } else if (y.contains(a) || y.contains(b)) look(y); };
      if (!isText(top)) look(top);
      const stays = b.contains(a) ? [...b.childNodes].find(y => y.contains(a)) : null;
      if (isLetters(a)) letters(a, i, a.length - i, '');
      if (isLetters(b)) letters(b, 0, j, '');
      for (const x of gone) take(x);
      for (let x = b; x !== host && !x.contains(a) && n.here(x) && !isBlock(x) && (isText(x) ? !x.length : !x.childNodes.length);) { const up = x.parentNode; b = up; take(x); x = up; }
      if (!isLetters(b)) j = b === a ? i : stays ? placeOf(stays) + 1 : 0; else j = 0;
    }
    let at = [a, i];
    if (A !== B && n.here(B) && !apart) at = join(at, b, j, A, B, host);
    return tidy(at, host);
  }
  // Brings the line that starts at `b` to the end of the one in `A`.
  function join([a, i], b, j, A, B, host) {
    const [, from] = split(b, j, B), run = [];
    let y = B.childNodes[from], ender = null;
    for (; y && !(y.nodeType === 1 && isBlock(y)); y = y.nextSibling) { if (isBr(y)) { ender = y; break; } run.push(y); }
    if (run.some(x => !isText(x) || x.length) && bare(A)) { for (const x of [...A.childNodes]) if (!x.contains(B)) take(x); a = A; i = 0; }
    const [, k] = split(a, i, A), next = A.childNodes[k] ?? null;
    const had = A.childNodes[k - 1];
    for (const x of run) put(A, x, next);
    if (ender) take(ender);
    for (let x = B; x !== host && n.here(x) && !x.contains(A) && !x.firstElementChild && !/[^ \t\n\r\f]/.test(x.textContent);) { const up = x.parentNode; take(x); x = up; }
    // Two texts that now touch become one.
    if (had && isText(had) && run[0] && isText(run[0])) { const len = had.length; letters(had, len, 0, run[0].data); take(run[0]); return [had, len]; }
    if (had && !isText(had) && isText(a) && n.here(a)) return [a, a.length];
    return [A, had && had.parentNode === A ? placeOf(had) + 1 : 0];
  }
  // After something was taken out: elements in a line that are empty go, and are remembered for what is typed next; an empty line gets a `<br>`.
  function tidy([x, k], host) {
    const wraps = [];
    if (isText(x) && !x.length && x !== host) { const up = x.parentNode; k = placeOf(x); take(x); x = up; }
    while (x !== host && x.nodeType === 1 && !x.childNodes.length && !isBlock(x) && !isWhole(x)) { const up = x.parentNode; wraps.unshift(x.cloneNode(false)); k = placeOf(x); take(x); x = up; }
    const block = blockOf(x, host);
    if (bare(block)) {
      let br = block.querySelector('br');
      if (!br) { for (const y of [...block.childNodes]) take(y); put(block, br = n.element('br', 0)); }
      x = br.parentNode; k = placeOf(br);
    } else if (!beside(x, k, block, true) && !beside(x, k, block, false)) { const [y, i] = isText(x) ? split(x, k, x.parentNode) : [x, k]; put(y, n.element('br', 0), y.childNodes[i] ?? null); x = y; k = i;
    } else if ((isBr(beside(x, k, block, true)) || (isText(x) && k && x.data[k - 1] === '\n' && !folds(x))) && !beside(x, k, block, false)) { const [y, i] = isText(x) ? split(x, k, x.parentNode) : [x, k]; put(y, n.element('br', 0), y.childNodes[i] ?? null); x = y; k = i; }
    [x, k] = inText([x, k]);
    if (isText(x)) k = even(x, k, k, block);
    kept = wraps.length ? { x, k, wraps } : null;
    return [x, k];
  }
  // Spaces that would run together or fall away at an edge become ones that do not. Looks at those from `from` to `to`, and gives back `to`.
  function even(t, from, to, block) {
    if (!folds(t)) return to;
    const s = t.data;
    let a = from, b = to;
    while (a > 0 && SPACE.test(s[a - 1])) a--;
    while (b < s.length && SPACE.test(s[b])) b++;
    if (a === b) return to;
    const before = a ? null : beside(t, 0, block, true), edge = !a && (!before || isBr(before) || (isText(before) && /[ \t\n\r\f]$/.test(before.data)));
    const now = s.slice(a, b).replace(/[ \t\n\r\f\u00a0]+/g, (w, at) => {
      const first = !at && edge, last = a + at + w.length === s.length;
      return w.length === 1 ? first || last ? '\u00a0' : ' ' : [...w].map((_, i) => i % 2 && !(last && i === w.length - 1) ? ' ' : '\u00a0').join('');
    });
    if (now !== s.slice(a, b)) { let i = 0; while (now[i] === s[a + i]) i++; let j = now.length; while (now[j - 1] === s[a + j - 1]) j--; letters(t, a + i, j - i, now.slice(i, j)); }
    return to;
  }
  // Takes out what is picked, or `r`, an array of two places.
  function clear(host, r) { const [a, i, b, j] = r ?? [...place(host), ...place(host, true)]; if (a === b && i === j) return [a, i]; if (compare(a, i, b, j) > 0) return [a, i]; return cut(a, i, b, j, host); }

  // ── putting in ──

  function write(host, s, over) {
    let [x, k] = place(host);
    const block = blockOf(x, host), next = beside(x, k, block, false), prev = beside(x, k, block, true);
    const filler = isBr(next) && (!prev || isBr(prev)) && !beside(next.parentNode, placeOf(next) + 1, block, false) ? next : null;
    let wraps = kept && n.here(kept.x) && kept.k <= sized(kept.x) ? kept : null;
    if (wraps && (wraps.x !== x || wraps.k !== k)) { const [y, i] = settled(host, [wraps.x, wraps.k]); if (y !== x || i !== k) wraps = null; }
    kept = null;
    // What is typed at either end of a link is not part of it, but what takes the place of something in it is.
    if (!wraps && !over) for (let at = x; at !== block; at = at.parentNode) if (at.localName === 'a' && at.hasAttribute('href') && at !== host) { let y = x, i = k; while (y !== at && i === sized(y)) { i = placeOf(y) + 1; y = y.parentNode; } if (y !== at || i !== sized(at)) { y = x; i = k; while (y !== at && !i) { i = placeOf(y); y = y.parentNode; } if (y === at && !i) { x = at.parentNode; k = placeOf(at); } break; } { x = at.parentNode; k = placeOf(at) + 1; const z = x.childNodes[k]; if (z && isText(z)) { x = z; k = 0; } else { const t = n.text(''); put(x, t, z ?? null); x = t; k = 0; } } break; }
    if (wraps) {
      x = wraps.x; k = wraps.k;
      let top = x;
      if (wraps.off) for (let at = x; at !== block; at = at.parentNode) if (wraps.off.test(at.localName)) top = at.parentNode;
      if (isText(top)) top = top.parentNode;
      [x, k] = split(x, k, top);
      const t = n.text(''); let el = t;
      for (const w of wraps.wraps.toReversed()) { const c = w.cloneNode(false); c.appendChild(el); el = c; }
      put(x, el, x.childNodes[k] ?? null); x = t; k = 0;
    } else [x, k] = inText([x, k]);
    if (!isText(x)) { const t = n.text(''); put(x, t, x.childNodes[k] ?? null); x = t; k = 0; }
    const fold = folds(x);
    // Spaces that were not seen would come up beside a letter.
    if (fold && k < x.length && BLANK.test(x.data[k]) && ((k && BLANK.test(x.data[k - 1])) || (/^[ \t\n\r\f]+$/.test(x.data.slice(k)) && !beside(x, x.length, block, false)))) { let e = k; while (e < x.length && BLANK.test(x.data[e])) e++; letters(x, k, e - k, ''); }
    if (!fold && k === x.length - 1 && x.data[k] === '\n' && (!k || x.data[k - 1] === '\n') && !beside(x, x.length, block, false)) letters(x, k, 1, '');
    letters(x, k, 0, s);
    if (filler && n.here(filler)) { let up = filler.parentNode; take(filler); while (up !== block && !up.childNodes.length && !isBlock(up)) { const on = up.parentNode; take(up); up = on; } }
    if (fold) even(x, k, k + s.length, block);
    return [x, k + s.length];
  }
  const block = () => n.element(unit, 0);
  // The deepest element at the start of a block.
  const inmost = x => { while (x.firstChild && x.firstChild.nodeType === 1 && !isBr(x.firstChild) && !isWhole(x.firstChild)) x = x.firstChild; return x.firstChild && isText(x.firstChild) ? [x.firstChild, 0] : [x, 0]; };
  function fill(x) { if (!bare(x) || x.querySelector('br')) return; let to = x; while (to.firstElementChild) to = to.firstElementChild; for (const y of [...to.childNodes]) take(y); put(to, n.element('br', 0)); }
  function newBlock(host, [x, k]) {
    const b = blockOf(x, host), name = b.localName;
    kept = null;
    if (/^(td|th|caption|pre|summary)$/.test(name) || (b === host && (!isBlock(host) || /^(p|h[1-6]|dt)$/.test(name)))) return newLine(host, [x, k]);
    if (b === host) {
      const [, i] = split(x, k, host), rest = [], before = beside(host, i, host, true);
      for (let y = host.childNodes[i]; y && !(y.nodeType === 1 && isBlock(y)); y = y.nextSibling) { rest.push(y); if (isBr(y)) break; }
      const d = block(), empty = rest.every(y => isBr(y) || (isText(y) && !y.length));
      if (!before || isBr(before)) {
        put(host, d, rest[0] ?? host.childNodes[i] ?? null); put(d, n.element('br', 0));
        if (!empty) return inText([host, placeOf(rest[0])]);
        const e = block(); put(host, e, d.nextSibling); put(e, n.element('br', 0)); for (const y of rest) take(y);
        return [e, 0];
      }
      if (rest.length && isBr(rest.at(-1))) take(rest.pop());
      put(host, d, rest[0] ?? host.childNodes[i] ?? null); for (const y of rest) put(d, y);
      fill(d);
      if (isText(x) && x.length) even(x, x.length, x.length, b);
      const at = inmost(d); if (isText(at[0])) even(at[0], 0, 0, d);
      return at;
    }
    const li = name === 'li' ? b : b.parentNode !== host && b.parentNode.localName === 'li' && !b.nextElementSibling ? b.parentNode : null;
    if (li && li !== host && bare(li)) return outOfList(li, host);
    const prev = beside(x, k, b, true), outer = li && li !== host ? li : b, atEnd = !beside(x, k, b, false) || (isBr(beside(x, k, b, false)) && !beside(beside(x, k, b, false).parentNode, placeOf(beside(x, k, b, false)) + 1, b, false) && !!beside(x, k, b, true) && !isBr(beside(x, k, b, true)));
    if ((atEnd || bare(b)) && /^h[1-6]$/.test(name) && outer === b) { const d = block(); put(b.parentNode, d, b.nextSibling); put(d, n.element('br', 0)); return [d, 0]; }
    let carry = null, at = x, i = k;
    for (;;) {
      if (isText(at)) { if (i < at.length) { carry = n.text(at.data.slice(i)); letters(at, i, at.length - i, ''); } i = placeOf(at) + 1; at = at.parentNode; continue; }
      const c = at.cloneNode(false), rest = [...at.childNodes].slice(i);
      if (carry) put(c, carry);
      for (const y of rest) put(c, y);
      // Nobody goes on typing in a link on the next line.
      if (at.localName === 'a' && !c.textContent && !c.querySelector(WHOLE)) carry = null; else carry = c;
      if (at === outer) { put(outer.parentNode, c, outer.nextSibling); break; }
      i = placeOf(at) + 1; at = at.parentNode;
    }
    if (atEnd) { for (const y of [...carry.querySelectorAll('br')]) take(y); }
    if (li && carry.nodeType === 1 && carry.firstElementChild && isBlock(carry.firstElementChild)) fill(carry.firstElementChild);
    if (isBr(prev) && n.here(b) && b.contains(prev)) put(prev.parentNode, n.element('br', 0), prev.nextSibling);
    fill(b); fill(carry);
    if (isText(x) && n.here(x) && x.length) even(x, x.length, x.length, b);
    const to = inmost(carry);
    if (isText(to[0])) even(to[0], 0, 0, blockOf(to[0], host));
    return to;
  }
  // An empty item leaves its list: for the one around that, or for the page.
  function outOfList(li, host) {
    const list = li.parentNode;
    if (list === host || !list.parentNode) return [li, 0];
    const up = list.parentNode, after = [...list.childNodes].slice(placeOf(li) + 1), nested = up.localName === 'li' && up !== host, d = nested ? n.element('li', 0) : block();
    put(nested ? up.parentNode : up, d, nested ? up.nextSibling : list.nextSibling);
    put(d, n.element('br', 0));
    if (after.some(y => y.nodeType === 1)) { const c = list.cloneNode(false); if (nested) put(d, c); else put(up, c, d.nextSibling); for (const y of after) put(c, y); }
    take(li);
    if (!list.firstElementChild) take(list);
    return [d, 0];
  }
  function newLine(host, [x, k]) {
    const b = blockOf(x, host), next = beside(x, k, b, false);
    kept = null;
    if (!breaks(x)) {
      [x, k] = inText([x, k]);
      if (!isText(x)) { const t = n.text(''); put(x, t, x.childNodes[k] ?? null); x = t; k = 0; }
      if (isBr(next) && !beside(next.parentNode, placeOf(next) + 1, b, false)) take(next);
      const last = !beside(x, k, b, false);
      letters(x, k, 0, last ? '\n\n' : '\n');
      return [x, k + 1];
    }
    const br = n.element('br', 0);
    if (isText(x)) { const up = x.parentNode; [x, k] = split(x, k, up); }
    put(x, br, x.childNodes[k] ?? null);
    k++;
    if (!next) put(x, n.element('br', 0), br.nextSibling);
    const y = x.childNodes[k];
    if (y && isText(y)) { even(y, 0, 0, b); return [y, 0]; }
    return [x, k];
  }

  // ── what someone does ──

  function putLines(host, s, over, pasted) { s.split('\n').forEach((part, i) => { if (i) go(plain(host) || (pasted && !breaks(place(host)[0])) ? newLine(host, place(host)) : newBlock(host, place(host))); if (part) go(write(host, part, over && !i)); }); }
  // How letters are to look goes along to the next line.
  function carry(f, host) { const had = kept; go(f(host, place(host))); if (had) { const [x, k] = place(host), wraps = had.wraps.filter(w => w.localName !== 'a'); if (wraps.length || had.off) kept = { ...had, x, k, wraps }; } }
  function type(host, s, how = 'insertText', data = s, all = null) {
    if (!ask(host, how, data, all)) return;
    if (act(host, how === 'insertText' ? 1 : 0, () => { const over = !selection.isCollapsed; if (over) go(clear(host)); putLines(host, s, over); })) moved();
    tell(host, how, data, all);
  }
  function enter(host, soft) {
    if (plain(host) && !quiet) soft = true;
    const how = soft ? 'insertLineBreak' : 'insertParagraph';
    if (!ask(host, how)) return;
    act(host, 1, () => { if (!selection.isCollapsed) go(clear(host)); carry(soft ? newLine : newBlock, host); });
    moved(); tell(host, how);
  }
  const moved = () => { line.column = null; line.upper = false; };
  // What of a letter goes at once: an accent goes before the letter it stands on, but what is joined goes whole.
  function lastPart(s) { return /^\P{M}(?!\u200d)[\p{M}]+$/u.test(s) && !/[\ufe0f\u20e3]/.test(s) ? [...s].at(-1).length : s.length; }
  // The two places between which something goes, or null when there is nothing.
  function aimed(host, back, by) {
    const r = selection[NOW]();
    if (!r.collapsed) return [...place(host), ...place(host, true)];
    const here = place(host), [x, k] = here;
    if (by !== 'letter') { const to = n.walk(host, x, k, by === 'word' ? back ? WORD_BACK : WORD_ON : back ? LINE_START : LINE_END, null, line.upper); if (!to || (to[0] === x && to[1] === k)) return null; return back ? [to[0], to[1], x, k] : [x, k, to[0], to[1]]; }
    const near = n.around(host, x, k)?.[back ? 0 : 1];
    if (!near) return null;
    const [sort, y, from, to, joined] = near;
    if (sort === 0 && joined) { const s = y.data.slice(from, to), part = back ? lastPart(s) : s.length; return back ? [y, to - part, y, to] : [y, from, y, from + part]; }
    if ((sort === 1 || sort === 2 || sort === 3) && (joined || !back || sort !== 3)) { const z = n.around(host, x, k)[1]; if (sort !== 2 || (back && !joined && z && blockOf(z[1], host) === blockOf(y, host)) || (!back && joined && beside(y, to, blockOf(y, host), false))) return [y, from, y, to]; }
    if (sort === 3 && back && isBlock(y.childNodes[from])) { const b = blockOf(x, host); return b !== host && bare(b) ? [b.parentNode, placeOf(b), b.parentNode, placeOf(b) + 1] : [y, from, y, to]; }
    const over = n.walk(host, x, k, back ? BACK : ON, null, line.upper);
    if (!over || (over[0] === x && over[1] === k)) return null;
    return back ? [over[0], over[1], x, k] : [x, k, over[0], over[1]];
  }
  function takeOut(host, back, by = 'letter', how) {
    const picks = !selection.isCollapsed;
    if (picks) by = 'letter';
    how ??= 'delete' + { letter: 'Content', word: 'Word', line: 'SoftLine' }[by] + (back ? 'Backward' : 'Forward');
    const r = aimed(host, back, by), [x, k] = place(host);
    if (!ask(host, how, null, null, [r ? new StaticRange({ startContainer: r[0], startOffset: r[1], endContainer: r[2], endOffset: r[3] }) : new StaticRange({ startContainer: x, startOffset: k, endContainer: x, endOffset: k })])) return;
    const did = act(host, how === 'deleteByCut' || how === 'deleteByDrag' ? 0 : back || picks ? 2 : 1, () => {
      const r = aimed(host, back, by), here = place(host), b = blockOf(here[0], host), li = b.localName === 'li' ? b : b.parentNode?.localName === 'li' && b !== host ? b.parentNode : null;
      if (back && !picks && li && li !== host && bare(li) && (!r || !li.previousElementSibling)) { go(outOfList(li, host)); return; }
      if (!r) { if (back && !picks && b !== host && bare(host) && !li) { for (const y of [...host.childNodes]) take(y); go([host, 0]); } return; }
      if (cellOf(r[0], host) !== cellOf(r[2], host) && !picks) { if (cellOf(here[0], host) === host) go(back ? [r[0], r[1]] : [r[2], r[3]]); return; }
      const [a, i, c, j] = r, thing = !isText(a) && a === c && j === i + 1 ? a.childNodes[i] : null;
      // Something whole that stands as a block goes by itself.
      if (thing && !isBr(thing) && isBlock(thing)) { take(thing); go(tidyAround(host, here)); return; }
      const to = clear(host, r);
      if (kept) { kept.wraps = kept.wraps.filter(w => w.localName !== 'a'); if (!kept.wraps.length) kept = null; }
      go(to[1] ? to : settled(host, to));
    });
    if (did) { moved(); tell(host, how); }
  }
  const tidyAround = (host, [x, k]) => n.here(x) ? [x, Math.min(k, sized(x))] : [host, 0];

  // ── bringing in what was copied or dragged ──

  const NEVER = 'script, style, meta, link, title, base, template, noscript, object, embed, iframe, frame';
  function cleaned(html) {
    const d = unasked(() => new DOMParser().parseFromString(html.replace(/^.*<!--\s*StartFragment\s*-->/s, '').replace(/<!--\s*EndFragment\s*-->.*$/s, ''), 'text/html')), p = n.piece();
    for (const x of [...d.querySelectorAll(NEVER)]) x.remove();
    for (const x of d.querySelectorAll('*')) for (const { name, value } of [...x.attributes]) if (/^on/i.test(name) || (/^(href|src|action|formaction|xlink:href)$/i.test(name) && /^\s*javascript:/i.test(value)) || name === 'contenteditable') x.removeAttribute(name);
    const look = x => { for (const y of [...x.childNodes]) if (y.nodeType === 8) y.remove(); else look(y); };
    if (d.body) { look(d.body); for (const x of [...d.body.childNodes]) p.appendChild(x); }
    return p;
  }
  // The text of a piece as someone reads it, near enough.
  function textOf(p) {
    let s = '';
    const look = x => { for (const y of x.childNodes) if (isText(y)) s += y.data; else if (isBr(y)) s += '\n'; else { const b = BLOCKS.test(y.localName); if (b && s && !s.endsWith('\n')) s += '\n'; look(y); if (b && s && !s.endsWith('\n')) s += '\n'; } };
    look(p);
    return BLOCKS.test(p.lastChild?.localName) ? s.replace(/\n$/, '') : s;
  }
  function insert(host, all, how, quietly) {
    const text = all.getData('text/plain').replace(/\r\n?/g, '\n'), html = plain(host) ? '' : all.getData('text/html');
    if (!text && !html) return false;
    if (!quietly && !ask(host, how, null, all)) return true;
    if (html) act(host, 0, () => { if (!selection.isCollapsed) go(clear(host)); go(place2(host, cleaned(html))); });
    else act(host, 0, () => { const over = !selection.isCollapsed; if (over) go(clear(host)); putLines(host, text, over, true); });
    moved(); tell(host, how, null, all);
    return true;
  }
  const BLOCKS = /^(address|article|aside|blockquote|center|dd|details|dialog|dir|div|dl|dt|fieldset|figcaption|figure|footer|form|h[1-6]|header|hgroup|hr|li|main|menu|nav|ol|p|pre|section|table|ul)$/;
  // Puts a piece in: what stands in a line goes in the line, blocks between the two halves of the one someone was in.
  function place2(host, p) {
    const kids = [...p.childNodes].filter(x => !(isText(x) && !x.data.trim() && (BLOCKS.test(x.previousSibling?.localName) || BLOCKS.test(x.nextSibling?.localName))));
    let [x, k] = place(host);
    if (!kids.length) return [x, k];
    const b = blockOf(x, host), first = kids[0];
    kept = null;
    if (!kids.some(y => BLOCKS.test(y.localName)) || !isBlock(host) || (b === host && !beside(x, k, b, true) && !beside(x, k, b, false))) {
      const next = beside(x, k, b, false), filler = isBr(next) && !beside(x, k, b, true) && !beside(next.parentNode, placeOf(next) + 1, b, false) ? next : null;
      const [y, i] = isText(x) ? split(x, k, x.parentNode) : [x, k], at = y.childNodes[i] ?? null;
      for (const z of kids) put(y, z, at);
      if (filler) take(filler);
      const last = kids.at(-1), after = last.nextSibling, before = first.previousSibling;
      let to = lastIn(last);
      if (isText(last) && after && isText(after)) { letters(last, last.length, 0, after.data); take(after); }
      if (isText(first) && before && isText(before)) { const len = before.length; letters(before, len, 0, first.data); if (to[0] === first) to = [before, len + to[1]]; take(first); }
      return to;
    }
    // Items go among the items.
    if (kids.length === 1 && /^(ul|ol)$/.test(first.localName) && (b.localName === 'li' || (b !== host && b.parentNode.localName === 'li')) && b.parentNode !== host) kids.splice(0, 1, ...[...first.children]);
    const simple = y => /^(p|div)$/.test(y.localName) && ![...y.children].some(z => BLOCKS.test(z.localName)), groups = [];
    for (const y of kids) if (BLOCKS.test(y.localName)) groups.push({ el: y, in: simple(y) ? [...y.childNodes] : null }); else if (groups.length && !groups.at(-1).el) groups.at(-1).in.push(y); else groups.push({ el: null, in: [y] });
    if (groups.length === 1 && groups[0].in && !(b !== host && bare(b))) { const q = n.piece(); for (const y of groups[0].in) q.appendChild(y); return place2(host, q); }
    const empty = b !== host && bare(b), rest = empty ? null : newBlock(host, [x, k]);
    let right = rest && blockOf(rest[0], host);
    if (li(right) && groups[0].el?.localName === 'li') right = right.parentNode;
    const left = b === host ? right.previousSibling : li(b) && right?.localName === 'li' ? b.parentNode : b, up = (right ?? b).parentNode, next = right ?? b.nextSibling;
    if (!empty && groups[0].in && left && left.nodeType === 1 && isBlock(left)) { if (bare(left)) { const br = left.querySelector('br'); if (br) take(br); } for (const y of groups.shift().in) put(left, y); }
    else if (!empty && left && left.nodeType === 1 && isBlock(left) && bare(left)) take(left);
    let end = null;
    if (right && !bare(right) && groups.length && groups.at(-1).in) {
      const g = groups.pop(), last = g.in.at(-1);
      if (g.el) { const at = right.childNodes.length ? [...right.childNodes] : []; put(up, g.el, next); for (const y of at) put(g.el, y); take(right); right = g.el; } else for (const y of g.in) put(right, y, right.firstChild === y ? null : n.here(rest[0]) && right.contains(rest[0]) ? [...right.childNodes].find(z => z.contains(rest[0])) ?? null : null);
      if (last) end = lastIn(last);
    }
    const before = right ?? next;
    for (const g of groups) { let el = g.el; if (!el) { el = b === host ? block() : b.cloneNode(false); el.removeAttribute('id'); for (const y of g.in) el.appendChild(y); } put(up, el, before); end ??= null; g.at = el; }
    if (empty) take(b);
    end ??= groups.length ? lastIn(groups.at(-1).at) : left && n.here(left) ? lastIn(left) : rest;
    if (right && bare(right) && !right.contains(end[0])) take(right);
    return end;
  }
  const li = x => x && x.parentNode?.localName === 'li' && x.localName !== 'li';
  const lastIn = x => { while (x.lastChild && !isWhole(x)) x = x.lastChild; return isText(x) ? [x, x.length] : isBr(x) || isWhole(x) ? [x.parentNode, placeOf(x) + 1] : [x, sized(x)]; };

  // ── how letters look ──

  const STYLES = {
    bold: { how: 'formatBold', tag: 'b', like: /^(b|strong)$/, is: s => +s.fontWeight >= 600 || s.fontWeight === 'bold', off: 'font-weight: normal' },
    italic: { how: 'formatItalic', tag: 'i', like: /^(i|em)$/, is: s => s.fontStyle !== 'normal', off: 'font-style: normal' },
    underline: { how: 'formatUnderline', tag: 'u', like: /^u$/, is: (s, x) => lined(x, 'underline') },
    strikethrough: { how: 'formatStrikeThrough', tag: 'strike', like: /^(strike|s|del)$/, is: (s, x) => lined(x, 'line-through') },
  };
  const lined = (x, what) => { for (let at = x; at && at.nodeType === 1; at = at.parentNode) { if (getComputedStyle(at).textDecorationLine.includes(what)) return true; if (isBlock(at)) break; } return false; };
  const styled = (o, x) => { const at = x.nodeType === 1 ? x : x.parentNode; return !!o.is(getComputedStyle(at), at); };
  // The texts in what is picked, with from where to where.
  function pickedTexts(host) {
    const [a, i] = place(host), [b, j] = place(host, true), out = [];
    const look = x => { if (isText(x)) { const from = x === a ? i : 0, to = x === b ? j : x.length; if (from < to && compare(x, to, a, i) > 0 && compare(x, from, b, j) < 0 && (/[^ \t\n\r\f]/.test(x.data) || !isBlock(x.parentNode))) out.push([x, from, to]); } else if (!isWhole(x)) for (const y of x.childNodes) look(y); };
    look(host);
    return out;
  }
  // Parts the elements around `x`, up to its block, that are like `like`, and lets `x` out of the middle one.
  function liftOut(x, like, host) {
    for (let at = x.parentNode; at !== host && !isBlock(at);) {
      const up = at.parentNode;
      if (!like.test(at.localName)) { at = up; continue; }
      let y = x; while (y.parentNode !== at) y = y.parentNode;
      // The parts before and after it.
      const [, from] = split(x, 0, at); if (from) { split(at, from, up); at = x.parentNode; while (!like.test(at.localName)) at = at.parentNode; }
      y = x; while (y.parentNode !== at) { const k = placeOf(y) + 1; if (k < y.parentNode.childNodes.length) split(y.parentNode, k, y.parentNode.parentNode); y = y.parentNode; }
      if (placeOf(y) + 1 < at.childNodes.length) split(at, placeOf(y) + 1, at.parentNode);
      const next = at.parentNode;
      for (const z of [...at.childNodes]) put(next, z, at);
      take(at); at = next;
    }
  }
  function isStyled(host, name) {
    const o = STYLES[name], r = selection[NOW]();
    if (r.collapsed) { const [x, k] = place(host); if (kept && kept.x === x && kept.k === k && (kept.off || kept.wraps.length)) return kept.wraps.some(w => o.like.test(w.localName)) || (!(kept.off && kept.off.test(o.tag)) && styled(o, x)); return styled(o, x); }
    const all = pickedTexts(host);
    return all.length > 0 && all.every(([x]) => styled(o, x));
  }
  function format(host, name) {
    const o = STYLES[name], r = selection[NOW](), was = isStyled(host, name);
    if (!ask(host, o.how)) return;
    if (r.collapsed) {
      const [x, k] = place(host), had = kept && kept.x === x && kept.k === k ? kept : { x, k, wraps: [], off: null };
      const wraps = had.wraps.filter(w => !o.like.test(w.localName));
      let off = had.off;
      if (was) { let up = null; for (let at = x.nodeType === 1 ? x : x.parentNode; at !== host && !isBlock(at); at = at.parentNode) if (o.like.test(at.localName)) up = at; if (up) { off = o.like; for (let at = x.nodeType === 1 ? x : x.parentNode; at !== up; at = at.parentNode) if (!o.like.test(at.localName)) wraps.unshift(at.cloneNode(false)); } }
      else wraps.push(n.element(o.tag, 0));
      kept = { x, k, wraps, off };
      return;
    }
    const back = compare(selection.anchorNode, selection.anchorOffset, selection.focusNode, selection.focusOffset) > 0;
    act(host, 0, () => {
      const all = pickedTexts(host), parts = [];
      for (const [t, from, to] of all) {
        let x = t;
        if (to < t.length) split(t, to, t.parentNode);
        if (from) { const [up, i] = split(t, from, t.parentNode); x = up.childNodes[i]; }
        parts.push(x);
      }
      for (const x of parts) {
        if (!was) {
          if (styled(o, x)) continue;
          const prev = x.previousSibling, el = prev && prev.nodeType === 1 && prev.localName === o.tag && !prev.attributes.length && parts.includes(prev.lastChild) ? prev : n.element(o.tag, 0);
          if (el !== prev) put(x.parentNode, el, x);
          put(el, x);
          continue;
        }
        liftOut(x, o.like, host);
        if (styled(o, x) && o.off) { const el = n.element('span', 0); el.setAttribute('style', o.off + ';'); put(x.parentNode, el, x); put(el, x); }
      }
      if (parts.length) { const ends = [parts[0], 0, parts.at(-1), parts.at(-1).length]; selection.setBaseAndExtent(...(back ? [...ends.slice(2), ...ends.slice(0, 2)] : ends)); }
    });
    tell(host, o.how);
  }

  // ── moving about ──

  // One step of the end that moves; `on` leaves the other end where it is.
  function move(top, how, on) {
    const s = selection, r = s[NOW]();
    if (!r) return false;
    kept = null;
    let x = s.focusNode, k = s.focusOffset;
    if (!on && !r.collapsed) {
      const back = how === LEFT || how === BACK || how === UP || how === WORD_BACK || how === LINE_START || how === TOP || how === PARA_START, to = back ? [r.startContainer, r.startOffset] : [r.endContainer, r.endOffset];
      if (how <= ON) { const at = n.walk(top, ...to, STAY); if (at) to.splice(0, 2, at[0], at[1]); moved(); s.collapse(...to); return true; }
    }
    if (how !== UP && how !== DOWN) line.column = null;
    const got = n.walk(top, x, k, how, line.column, line.upper);
    if (!got) return false;
    if (how === UP || how === DOWN) line.column = got[2];
    const [y, i, , end] = got, column = line.column, was = y === s.focusNode && i === s.focusOffset;
    if (on) { if (r.collapsed) { const at = n.walk(top, x, k, STAY, null, false); if (at && at[0] === y && at[1] === i) { if (x !== y || k !== i) s.collapse(y, i); } else s.extend(y, i); } else if (!was) s.extend(y, i); } else if (!was || !r.collapsed) s.collapse(y, i);
    line.column = column; line.upper = end;
    n.redraw();
    return true;
  }
  const MOVES = { ArrowLeft: LEFT, ArrowRight: RIGHT, ArrowUp: UP, ArrowDown: DOWN, Home: LINE_START, End: LINE_END };
  function key(host, k, m, text) {
    const word = m.ctrlKey || m.metaKey;
    if (!selection[NOW]() || !host.contains(selection.anchorNode)) selection.collapse(host, 0);
    if (k in MOVES && !m.altKey) {
      let how = MOVES[k];
      if (word) how = { [LEFT]: WORD_BACK, [RIGHT]: WORD_ON, [UP]: PARA_START, [DOWN]: PARA_END, [LINE_START]: TOP, [LINE_END]: BOTTOM }[how];
      if (word && (how === WORD_BACK || how === WORD_ON) && looks(selection.focusNode).direction === 'rtl') how = WORD_BACK + WORD_ON - how;
      move(host, how, m.shiftKey); reveal(host);
      return true;
    }
    if (k === 'PageUp' || k === 'PageDown') {
      const box = scroller(host), far = Math.max(20, (box ? box.clientHeight : G.innerHeight) * 0.875), from = n.markRect(host, selection.focusNode, selection.focusOffset, line.upper);
      for (let i = 0; from && i < 500; i++) { const a = selection.focusNode, b = selection.focusOffset; move(host, k === 'PageUp' ? UP : DOWN, m.shiftKey); const at = n.markRect(host, selection.focusNode, selection.focusOffset, line.upper); if (!at || Math.abs(at[1] - from[1]) + at[2] > far || (a === selection.focusNode && b === selection.focusOffset)) break; }
      reveal(host);
      return true;
    }
    if (k === 'Backspace' || k === 'Delete') { if (k === 'Delete' && m.shiftKey && !word) return copyOut(true); takeOut(host, k === 'Backspace', word ? 'word' : 'letter'); return true; }
    if (k === 'Enter' && !word) { enter(host, m.shiftKey); return true; }
    if (word && !m.altKey) {
      const c = k.toLowerCase();
      if (c === 'z') { turnBack(m.shiftKey); return true; }
      if (c === 'y') { turnBack(true); return true; }
      if (!m.shiftKey && (c === 'b' || c === 'i' || c === 'u') && !plain(host)) { format(host, { b: 'bold', i: 'italic', u: 'underline' }[c]); return true; }
      return false;
    }
    if (text) { type(host, k); return true; }
    return false;
  }
  function scroller(x) { for (let at = x; at && at.nodeType === 1; at = at.parentNode) if (!isScroller(at) && at !== document.body && at.scrollHeight > at.clientHeight && n.measure(at, 7)) return at; return null; }
  function modify(alter, way, by) {
    const r = selection[NOW](), on = /^extend$/i.test(alter);
    if (!r || (!on && !/^move$/i.test(alter))) return;
    way = String(way).toLowerCase(); by = String(by).toLowerCase();
    if (!['forward', 'backward', 'left', 'right'].includes(way)) return;
    const rtl = () => looks(selection.focusNode).direction === 'rtl', back = way === 'backward' || way === (rtl() ? 'right' : 'left'), seen = way === 'left' || way === 'right';
    const how = { character: seen ? way === 'left' ? LEFT : RIGHT : back ? BACK : ON, word: back ? WORD_BACK : WORD_ON, line: back ? UP : DOWN, lineboundary: back ? LINE_START : LINE_END, paragraphboundary: back ? PARA_START : PARA_END, documentboundary: back ? TOP : BOTTOM }[by];
    const top = hostOf(selection.focusNode) ?? document.body ?? document.documentElement;
    if (by === 'paragraph') { move(top, back ? PARA_START : PARA_END, on); move(top, back ? BACK : ON, on); return; }
    if (how === undefined) { if (by === 'sentence' || by === 'sentenceboundary') n.missing(`\`modify\` of a selection by \`${by}\``); return; }
    move(top, how, on);
  }

  // ── `execCommand`: what editors of today still ask for ──

  const COMMANDS = 'inserttext insertparagraph insertlinebreak inserthtml delete forwarddelete bold italic underline strikethrough undo redo selectall copy cut createlink unlink defaultparagraphseparator stylewithcss'.split(' ');
  const here = () => { const r = selection[NOW](), h = r && hostOf(r.startContainer); return h && h.contains(r.endContainer) ? h : null; };
  function command(field, name, value) {
    const k = String(name).toLowerCase(), v = value === undefined ? '' : String(value);
    if (k === 'copy' || k === 'cut') return copyOut(k === 'cut');
    if (k === 'selectall') { pickAll(); return true; }
    if (k === 'defaultparagraphseparator') { if (!/^(p|div)$/i.test(v)) return false; unit = v.toLowerCase(); return true; }
    if (k === 'stylewithcss') { if (!/^false$/i.test(v)) n.missing('`styleWithCSS` of `execCommand`'); return true; }
    if (!COMMANDS.includes(k)) { n.missing(`execCommand('${name}')`); return false; }
    const host = here(), was = quiet;
    quiet = true;
    try {
      if (k === 'undo' || k === 'redo') return turnBack(k === 'redo');
      if (field) {
        const [a, b] = caretOf(field), s = field.value;
        if (k === 'inserttext') { type_in(field, v, 'insertText', true); return true; }
        if (k === 'insertlinebreak' || k === 'insertparagraph') { if (field.localName !== 'textarea') return false; type_in(field, '\n', 'insertLineBreak', true); return true; }
        if (k === 'delete' || k === 'forwarddelete') { if (a === b) { const back = k === 'delete'; if (back ? !a : b === s.length) return true; n.setCaret(field, back ? a - 1 : a, back ? a : a + 1); } type_in(field, '', k === 'delete' ? 'deleteContentBackward' : 'deleteContentForward', true); return true; }
        if (k === 'inserthtml') { type_in(field, textOf(cleaned(v)), 'insertText', true); return true; }
        return false;
      }
      if (!host) return false;
      if (STYLES[k]) { if (plain(host)) return false; format(host, k); return true; }
      if (k === 'inserttext') type(host, v); else if (k === 'insertparagraph') enter(host, false); else if (k === 'insertlinebreak') enter(host, true);
      else if (k === 'delete') takeOut(host, true); else if (k === 'forwarddelete') takeOut(host, false);
      else if (k === 'inserthtml') { act(host, 0, () => { const over = !selection.isCollapsed; if (over) go(clear(host)); const q = cleaned(v); if (plain(host)) putLines(host, textOf(q), over); else go(place2(host, q)); }); tell(host, ''); }
      else if (k === 'createlink' || k === 'unlink') { if (selection.isCollapsed || plain(host) || (k === 'createlink' && !v)) return false; link(host, k === 'createlink' ? v : null); }
      return true;
    } finally { quiet = was; }
  }
  function link(host, to) {
    act(host, 0, () => {
      const parts = pickedTexts(host).map(([t, from, end]) => { let x = t; if (end < t.length) split(t, end, t.parentNode); if (from) { const [up, i] = split(t, from, t.parentNode); x = up.childNodes[i]; } return x; });
      for (const x of parts) {
        const a = x.parentNode.closest('a');
        if (a && host.contains(a) && a !== host) liftOut(x, /^a$/, host);
        if (to === null) continue;
        const prev = x.previousSibling, el = prev && prev.localName === 'a' && parts.includes(prev.lastChild) ? prev : n.element('a', 0);
        if (el !== prev) { el.setAttribute('href', to); put(x.parentNode, el, x); }
        put(el, x);
      }
      if (parts.length) selection.setBaseAndExtent(parts[0], 0, parts.at(-1), parts.at(-1).length);
    });
    tell(host, to === null ? '' : 'insertLink');
  }
  const query = {
    supported: name => COMMANDS.includes(String(name).toLowerCase()),
    enabled(field, name) { const k = String(name).toLowerCase(), h = here(); if (k === 'undo') return done.length > 0; if (k === 'redo') return undone.length > 0; if (k === 'selectall') return true; if (k === 'copy' || k === 'cut') { const some = field ? caretOf(field)[0] < caretOf(field)[1] : !selection.isCollapsed; return some && (k === 'copy' || !!field || !!h); } return COMMANDS.includes(k) && (field ? !STYLES[k] && !/link$/.test(k) : !!h && !((STYLES[k] || /link$/.test(k)) && plain(h))); },
    state(name) { const k = String(name).toLowerCase(), h = here(); return !!STYLES[k] && !!h && isStyled(h, k); },
    value(name) { const k = String(name).toLowerCase(); return k === 'defaultparagraphseparator' ? unit : STYLES[k] ? String(query.state(k)) : ''; },
  };
  function pickEvery(host) { const a = n.walk(host, host, 0, TOP, null, false), b = n.walk(host, host, 0, BOTTOM, null, false); if (a && b) selection.setBaseAndExtent(a[0], a[1], b[0], b[1]); else selection.selectAllChildren(host); }
  return { hostOf, pickAll: pickEvery, key, type, enter, takeOut, insert, typed, turnBack, modify, move, reveal, command, query, clear: host => { act(host, 0, () => go(clear(host))); }, forget: () => { kept = null; }, act, plain };
}
