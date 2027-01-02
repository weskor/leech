// ── fields for dates, times and colours ──

// What someone does in a field for a date or time, and what opens to pick one or a colour (`live_card.blood` draws it). Read when it is first used.
let dater;
const dates = () => dater ??= makeDates();
const isDated = x => x?.localName === 'input' && /^(date|month|week|time|datetime-local)$/.test(n.type(x));
const picksFrom = x => isDated(x) || (x?.localName === 'input' && n.type(x) === 'color');

// later: n G DAY toNumber fromNumber stepsOf offStep dayOf fire toldAgain
function makeDates() {
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], HALVES = ['AM', 'PM'];
  const pad = (x, w) => String(x).padStart(w, '0'), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), wrap = (x, m) => ((x % m) + m) % m;
  const now = () => new Date(), today = () => { const d = now(); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY; };
  const ymd = k => { const d = new Date(k * DAY); return [d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()]; }, dayNumber = (y, m, d) => dayOf(y, m, d) / DAY;
  const lastOf = (y, m) => new Date(Date.UTC(2000 + (y % 400), m, 0)).getUTCDate();

  // ── the parts of a field ──

  // What is typed so far, by field: `vals` by the letter of the part, `on` the part someone is at, where the one after the last is the picture. `held` is the value it goes with.
  const states = new WeakMap();
  const PARTS = { M: [1, 12, 2, 'mm'], D: [1, 31, 2, 'dd'], Y: [1, 275760, 4, 'yyyy'], N: [1, 12, 0, '---------', MONTHS], W: [1, 53, 2, '--'], h: [1, 12, 2, '--'], m: [0, 59, 2, '--'], s: [0, 59, 2, '--'], f: [0, 999, 3, '---'], a: [1, 2, 0, '--', HALVES] };
  function valuesOf(type, v) {
    const o = {}, day = /^(\d{4,})-(\d\d)(?:-(\d\d))?/.exec(v), clock = /(\d\d):(\d\d)(?::(\d\d)(?:\.(\d{1,3}))?)?$/.exec(v), week = /^(\d+)-W(\d\d)$/.exec(v);
    if (week) { o.Y = +week[1]; o.W = +week[2]; }
    if (day) { o.Y = +day[1]; o[type === 'month' ? 'N' : 'M'] = +day[2]; if (day[3]) o.D = +day[3]; }
    if (clock) { const h = +clock[1]; o.h = h % 12 || 12; o.a = h < 12 ? 1 : 2; o.m = +clock[2]; o.s = +(clock[3] ?? 0); o.f = +(clock[4] ?? '0').padEnd(3, '0'); }
    return o;
  }
  // The pieces of a field in their order: a letter for a part, anything longer or else for a sign.
  function piecesOf(at, type, vals) {
    const clock = () => { const q = stepsOf(at, type), fine = q.step % 1000 !== 0 || q.base % 1000 !== 0 && at.hasAttribute('min') || !!vals.f, secs = fine || q.step % 60000 !== 0 || q.base % 60000 !== 0 && at.hasAttribute('min') || !!vals.s; return ['h', '=:', 'm', ...(secs ? ['=:', 's'] : []), ...(fine ? ['=.', 'f'] : []), '=\u202f', 'a']; };
    const day = ['M', '=/', 'D', '=/', 'Y'];
    return type === 'date' ? day : type === 'time' ? clock() : type === 'month' ? ['N', '= ', 'Y'] : type === 'week' ? ['=Week ', 'W', '=, ', 'Y'] : [...day, '=, ', ...clock()];
  }
  function stateOf(at) {
    const type = n.type(at), v = at.value;
    let s = states.get(at);
    if (!s || s.type !== type || s.held !== v) { const vals = valuesOf(type, v), l = piecesOf(at, type, vals); s = { type, held: v, vals, pieces: l, fields: l.filter(x => x.length === 1), on: s && s.type === type ? s.on : -1, typed: '', at: 0 }; if (s.on > s.fields.length) s.on = 0; states.set(at, s); }
    return s;
  }
  const maxYear = (at, type) => { const x = toNumber(type, at.getAttribute('max')); return Number.isNaN(x) ? 275760 : type === 'month' ? 1970 + Math.floor(x / 12) : new Date(x).getUTCFullYear(); };
  const minYear = (at, type) => { const x = toNumber(type, at.getAttribute('min')); return Number.isNaN(x) ? 1 : type === 'month' ? 1970 + Math.floor(x / 12) : new Date(x).getUTCFullYear(); };
  function textOf(s, k) { const v = s.vals[k], p = PARTS[k]; return v === undefined ? k === 'Y' && s.type !== 'date' && s.type !== 'datetime-local' ? '----' : p[3] : p[4] ? p[4][v - 1] : pad(v, p[2]); }
  function valueOf(s) {
    const o = s.vals;
    if (s.fields.some(k => o[k] === undefined)) return '';
    const clock = () => `${pad(o.h % 12 + (o.a === 2 ? 12 : 0), 2)}:${pad(o.m, 2)}${s.fields.includes('s') ? ':' + pad(o.s, 2) : ''}${s.fields.includes('f') ? '.' + pad(o.f, 3) : ''}`, y = pad(o.Y, 4);
    const v = s.type === 'date' ? `${y}-${pad(o.M, 2)}-${pad(o.D, 2)}` : s.type === 'month' ? `${y}-${pad(o.N, 2)}` : s.type === 'week' ? `${y}-W${pad(o.W, 2)}` : s.type === 'time' ? clock() : `${y}-${pad(o.M, 2)}-${pad(o.D, 2)}T${clock()}`;
    return Number.isNaN(toNumber(s.type, v)) ? '' : v;
  }
  function show(at) {
    const s = stateOf(at);
    if (s.on < 0 && (s.held !== '' || !partly(at))) { n.showParts(at); return; }
    let k = -1;
    n.showParts(at, s.pieces.map(x => x.length > 1 ? ' -' + x.slice(1) : (k++, x + (k === s.on ? '*' : '-') + textOf(s, x))).join('\n'));
  }
  // Something was typed but it is no date yet.
  function partly(at) { const s = states.get(at); return !!s && s.held === '' && at.value === '' && s.fields.some(k => s.vals[k] !== undefined); }
  function say(at, v) { n.setValue(at, v); n.setBit(at, 2048, true); fire(at, 'input', { bubbles: true, composed: true }); fire(at, 'change', { bubbles: true }); }
  function settle(at, s) { const v = valueOf(s); s.held = v; const was = at.value; if (v !== was) { n.setValue(at, v); s.held = at.value; show(at); say(at, v); } else show(at); }
  function put(at, s, k, v) { if (v === undefined) delete s.vals[k]; else s.vals[k] = v; settle(at, s); }
  function moveTo(at, s, k) { s.on = k; s.typed = ''; show(at); }
  const shut = at => at.readOnly || n.off(at);

  // Text that comes in at once: a whole value as scripts write it, or letter by letter when someone types it.
  function take(at, s, typed) {
    const v = String(s).trim();
    if (shut(at)) return;
    if (!Number.isNaN(toNumber(n.type(at), v))) { if (v !== at.value) { n.setValue(at, v); forget(at); say(at, at.value); } }
    else if (typed) for (const c of v.slice(0, 40)) if (c !== ' ') key(at, c, {}, true);
  }
  // A key in a field: true when something was done with it. Chromium's page selection changes when another part is picked.
  function key(at, k, m, text) {
    const done = partKey(at, k, m, text), s = states.get(at);
    if (done && s && s.on >= 0 && s.on < s.fields.length) { if (s.on !== s.had) toldAgain(); s.had = s.on; }
    return done;
  }
  function partKey(at, k, m, text) {
    const s = stateOf(at), last = s.fields.length;
    if (shut(at)) return false;
    if (s.on < 0) s.on = 0;
    if (k === 'Tab') { const to = s.on + (m.shiftKey ? -1 : 1); if (to < 0 || to > last) return false; moveTo(at, s, to); return true; }
    if ((k === 'ArrowDown' && m.altKey) || k === 'F4' || (k === ' ' && text) || (k === 'Enter' && s.on === last)) { open(at); return true; }
    if (k === 'ArrowLeft' || k === 'ArrowRight') { const by = (k === 'ArrowLeft') === (getDirection(at) === 'rtl') ? 1 : -1; moveTo(at, s, clamp(s.on + by, 0, last - 1)); return true; }
    if (s.on === last) return false;
    const part = s.fields[s.on], [lo, hi, wide, , names] = PARTS[part], was = s.vals[part];
    if (k === 'ArrowUp' || k === 'ArrowDown') {
      const up = k === 'ArrowUp', year = part === 'Y', a = year ? minYear(at, s.type) : lo, b = year ? maxYear(at, s.type) : hi;
      let to = was === undefined ? year && !at.hasAttribute(up ? 'min' : 'max') ? now().getFullYear() : up ? a : b : was + (up ? 1 : -1);
      if (to < a || to > b) to = up ? a : b;
      s.typed = ''; put(at, s, part, to); return true;
    }
    if (k === 'Backspace' || k === 'Delete') { s.typed = ''; put(at, s, part, undefined); return true; }
    if (!text) return false;
    if (names) {
      const t = n.clock(), c = k.toLowerCase(); s.typed = t - s.at < 1000 ? s.typed + c : c; s.at = t;
      // The same letter again goes on to the next one.
      const same = [...s.typed].every(x => x === c), from = (was ?? 0) - (!same && was !== undefined ? 1 : 0), l = names.map((x, i) => names[(from + i) % names.length]), begins = z => l.find(x => x.toLowerCase().startsWith(z)), got = begins(same ? c : s.typed) ?? (names === HALVES ? begins(c) : undefined);
      if (got) put(at, s, part, names.indexOf(got) + 1);
      return true;
    }
    if (!/^\d$/.test(k)) return false;
    const most = part === 'Y' ? maxYear(at, s.type) : hi, long = String(pad(most, wide)).length;
    if (s.typed.length >= long) s.typed = s.typed.slice(1 - long);
    s.typed += k;
    const v = +s.typed, on = s.on, goes = s.typed.length >= long || v * 10 > most, typed = s.typed;
    put(at, s, part, v >= lo ? Math.min(v, hi) : undefined);
    const after = states.get(at);
    if (after === s && s.on === on && s.typed === typed && goes && on + 1 < last) moveTo(at, s, on + 1);
    return true;
  }
  const getDirection = at => G.getComputedStyle(at).direction;
  // Someone comes to a field, `back` by its end, or leaves it. `x` is where the pointer was put on it.
  function come(at, back) { if (shut(at)) return; const s = stateOf(at); s.on = back ? s.fields.length : 0; s.had = back ? -1 : 0; s.typed = ''; show(at); }
  function leave(at) { const s = stateOf(at); s.on = -1; s.typed = ''; show(at); }
  function press(at, x) { if (shut(at)) return; const k = n.partAt(at, x); const s = stateOf(at); moveTo(at, s, k === -2 ? s.fields.length : Math.max(0, k)); if (k === -2) open(at); else s.had = s.on; }
  function forget(at) { const s = states.get(at); if (!s) return; const on = s.on; states.delete(at); if (on >= 0) stateOf(at).on = on; show(at); }

  // ── what opens ──

  // `type`, `was` the value from before, `cur` the day, month or week someone is at (in days, months or the days of Mondays), `view` the month that shows, `ring` what the keys go to, `lit` what the pointer is on.
  let card = null;
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const good = (at, type, x) => { const q = stepsOf(at, type); return !(x < q.lo) && !(x > q.hi) && !offStep(x, q); };
  // From a number of the picker to that of the field, and whether it can be chosen there.
  const inField = c => c.type === 'date' || c.type === 'week' ? c.cur * DAY : c.cur;
  function allowed(c, cur) {
    if (c.type === 'datetime-local') { const q = stepsOf(c.at, c.type); return !(cur * DAY + DAY - 1 < q.lo) && !(cur * DAY > q.hi) && cur >= dayNumber(1, 1, 1); }
    return cur * (c.type === 'month' ? 1 : DAY) >= toNumber(c.type, c.type === 'month' ? '0001-01' : c.type === 'week' ? '0001-W01' : '0001-01-01') && good(c.at, c.type, c.type === 'month' ? cur : cur * DAY);
  }
  const monthOf = (c, cur) => { if (c.type === 'month') return cur + 1970 * 12; const [y, m] = ymd(c.type === 'week' ? cur + 3 : cur); return y * 12 + m - 1; };
  // The nearest that can be chosen from `cur` on, going the way of `by`.
  function snap(c, cur, by) { const unit = c.type === 'week' ? 7 : 1; for (let i = 0; i < 800; i++, cur += unit * (by < 0 ? -1 : 1)) if (allowed(c, cur)) return cur; return null; }
  const mondayOf = d => d - wrap(d + 3, 7);
  function weekText(d) { return fromNumber('week', d * DAY); }

  function open(at) {
    const type = n.type(at);
    if (at.list) n.missing('what a `<datalist>` suggests for a date, time or colour');
    if (type === 'color') card = { at, type, was: at.value, ring: 0, ...hsvOf(at) };
    else {
      const v = at.value, vals = valuesOf(type, v), x = toNumber(type, v);
      card = { at, type, was: v, ring: 'grid', lit: '', picks: false };
      if (type !== 'time') {
        const t = today(), ideal = Number.isNaN(x) ? type === 'month' ? (now().getFullYear() - 1970) * 12 + now().getMonth() : type === 'week' ? mondayOf(t) : t : type === 'month' ? x : Math.floor(x / DAY);
        card.set = !Number.isNaN(x); card.cur = snap(card, ideal, 1) ?? snap(card, ideal, -1) ?? ideal; card.view = monthOf(card, card.cur);
      }
      if (type === 'time' || type === 'datetime-local') {
        const d = now(), s = piecesOf(at, type, vals).filter(k => 'hmsfa'.includes(k));
        card.clock = v === '' ? { h: d.getHours() % 12 || 12, m: d.getMinutes(), s: s.includes('s') ? d.getSeconds() : 0, f: s.includes('f') ? d.getMilliseconds() : 0, a: d.getHours() < 12 ? 1 : 2 } : { h: vals.h, m: vals.m, s: vals.s, f: vals.f, a: vals.a };
        card.cols = s; card.set ||= v !== ''; card.tops = {};
        if (type === 'time') card.ring = 'h';
      }
    }
    draw();
  }
  // Whoever listens hears of every step by `input`, and once by `change` when it closes.
  function close() { const c = card; card = null; n.closeCard(); if (c && n.here(c.at) && c.at.value !== c.was) fire(c.at, 'change', { bubbles: true }); }
  const isOpen = () => { const at = n.card(); if (!at) card = null; return card ? at : null; };
  function apply(at, v) {
    if (v === at.value) return;
    if (n.type(at) === 'color') at.value = v; else { n.setValue(at, v); forget(at); }
    n.setBit(at, 2048, true); fire(at, 'input', { bubbles: true, composed: true });
  }
  function commit() {
    const c = card, o = c.clock, clock = o && `${pad(o.h % 12 + (o.a === 2 ? 12 : 0), 2)}:${pad(o.m, 2)}${c.cols.includes('s') ? ':' + pad(o.s, 2) : ''}${c.cols.includes('f') ? '.' + pad(o.f, 3) : ''}`;
    c.set = true;
    apply(c.at, c.type === 'time' ? clock : c.type === 'month' ? fromNumber('month', c.cur) : c.type === 'week' ? weekText(c.cur) : fromNumber('date', c.cur * DAY) + (o ? 'T' + clock : ''));
  }
  function goTo(cur, by) { const to = snap(card, cur, by); if (to === null) return; card.cur = to; const [a, b] = [ymd(to), ymd(to + 6)].map(([y, m]) => y * 12 + m - 1); if (card.type !== 'week' || (a !== card.view && b !== card.view)) card.view = monthOf(card, to); commit(); }

  // ── a colour ──

  function hsvOf(at) {
    const [r, g, b, a] = n.colour(at.value)?.split(' ').map(Number) ?? [0, 0, 0, 1], hi = Math.max(r, g, b), lo = Math.min(r, g, b), d = hi - lo;
    return { h: d ? wrap((hi === r ? (g - b) / d : hi === g ? 2 + (b - r) / d : 4 + (r - g) / d) * 60, 360) : 0, s: hi ? d / hi : 0, v: hi, alpha: a };
  }
  function rgbOf(c) { const f = k => { const x = wrap(k + c.h / 60, 6); return Math.round(clamp(c.v - c.v * c.s * Math.max(0, Math.min(x, 4 - x, 1)), 0, 1) * 255); }; return [f(5), f(3), f(1)]; }
  const hexOf = l => '#' + l.map(x => pad(x.toString(16), 2)).join('');
  function paint(c) { const hex = hexOf(rgbOf(c)); apply(c.at, c.at.hasAttribute('alpha') && c.alpha < 1 ? hex + pad(Math.round(c.alpha * 255).toString(16), 2) : hex); }
  function setRgb(c, l) { const keep = c.h; Object.assign(c, hsvOf({ value: hexOf(l) }), { alpha: c.alpha }); if (!c.s) c.h = keep; paint(c); }

  // ── how it looks ──

  const LOOK = `<!doctype html><style>* { margin: 0; box-sizing: border-box } :root { color-scheme: SCHEME } body { font: 13px/1.4 system-ui, sans-serif; color: light-dark(#222, #eee); background: light-dark(#fff, #3b3b3b) }
    #card { width: max-content; border: 1px solid light-dark(#bfbfbf, #777); display: flex } b, i { font: inherit; display: block; text-align: center; border-radius: 3px } .top { display: flex; align-items: center; padding: 8px 8px 4px 12px; gap: 4px } .top b { width: 26px; height: 24px; line-height: 24px }
    .top .title { width: auto; margin-right: auto; padding: 0 6px 0 0; font-weight: 600 } .days { display: grid; grid-template-columns: repeat(7, 30px); padding: 0 10px } .days i { line-height: 24px; color: light-dark(#6b6b6b, #aaa) } .days b { line-height: 26px; height: 26px; margin: 1px }
    .week { grid-template-columns: 44px repeat(7, 30px) } .week .row { grid-column: 1 / -1; display: grid; grid-template-columns: subgrid; border-radius: 3px } .wide { display: grid; grid-template-columns: repeat(4, 56px); gap: 6px; padding: 4px 10px 10px } .wide b { line-height: 32px } .far { color: light-dark(#9a9a9a, #888) } .no { opacity: .35 } .lit { background: light-dark(#ececec, #555) } .now { outline: 1px solid light-dark(#8f8f8f, #aaa); outline-offset: -1px }
    .on { background: light-dark(#0066dd, #6aa5f0); color: light-dark(#fff, #111) } .ring { outline: 2px solid light-dark(#111, #fff); outline-offset: -1px } .foot { display: flex; justify-content: space-between; padding: 6px 8px 8px } .foot b { padding: 0 8px; line-height: 24px; color: light-dark(#0057c2, #8ab8ff) }
    .cols { display: flex; padding: 6px; gap: 2px } .cols + .cols { border-left: 1px solid light-dark(#ddd, #666) } .cols div { width: 44px } .cols b { height: 30px; line-height: 30px } .hue { height: 12px; border-radius: 6px; background: linear-gradient(90deg, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00) }
    .sv { width: 232px; height: 140px; position: relative } .knob { position: absolute; width: 14px; height: 14px; margin: -7px; border: 2px solid #fff; border-radius: 50%; box-shadow: 0 0 0 1px #0008 } .line { display: flex; gap: 12px; align-items: center; padding: 12px } .line > div { flex: 1; position: relative } .cup { width: 28px; height: 28px; border-radius: 50%; border: 1px solid #8888; flex: none }
    .nums { display: flex; gap: 8px; padding: 0 12px 12px } .nums b { flex: 1; border: 1px solid light-dark(#aaa, #888); line-height: 24px } .nums i { color: light-dark(#6b6b6b, #aaa) } .nums div { flex: 1 }</style>`;
  const box = (key, text, ...cls) => `<b data-k="${key}" class="${cls.filter(Boolean).join(' ')}${card.lit === key ? ' lit' : ''}${card.ring === key ? ' ring' : ''}">${text}</b>`;
  function head(title, prev, next) { return `<div class=top>${box('title', title + ' \u25be', 'title')}${box('prev', '\u2191', !prev && 'no')}${box('next', '\u2193', !next && 'no')}</div>`; }
  function grid(c) {
    const y = Math.floor(c.view / 12), m = c.view % 12, foot = `<div class=foot>${box('clear', 'Clear', c.at.required && 'no')}${box('today', c.type === 'month' ? 'This month' : c.type === 'week' ? 'This week' : 'Today')}</div>`;
    if (c.type === 'month' || c.picks) {
      const here = (now().getFullYear()) * 12 + now().getMonth(), at = c.picks ? monthOf(c, c.cur) : c.cur + 1970 * 12;
      return head(String(y), y > 1, y < 275760) + `<div class=wide>${MONTHS.map((x, i) => { const k = y * 12 + i; return box('M' + k, x.slice(0, 3), k === at && c.set && 'on', k === here && 'now', !c.picks && !allowed(c, k - 1970 * 12) && 'no'); }).join('')}</div>` + (c.picks ? '' : foot);
    }
    const first = dayNumber(y, m + 1, 1), weeks = c.type === 'week', from = weeks ? mondayOf(first) : first - wrap(first + 4, 7), t = today(), names = weeks ? ['Week', 'M', 'T', 'W', 'T', 'F', 'S', 'S'] : ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
    let out = names.map(x => `<i>${x}</i>`).join('');
    const cell = (k, more) => { const [, mm, d] = ymd(k); return weeks ? `<i class="${mm - 1 === m ? '' : 'far'}" style="color: inherit">${d}</i>` : box('d' + k, d, mm - 1 !== m && 'far', k === c.cur && c.set && 'on', k === t && 'now', !allowed(c, k) && 'no', more); };
    for (let w = 0; w < 6; w++) { const k = from + w * 7; if (weeks) { const key = 'w' + k; out += `<div data-k="${key}" class="row${k === c.cur && c.set ? ' on' : ''}${c.lit === key ? ' lit' : ''}${allowed(c, k) ? '' : ' no'}"><i style="color: inherit">${+weekText(k).slice(-2)}</i>`; } for (let i = 0; i < 7; i++) out += cell(k + i); if (weeks) out += '</div>'; }
    return head(`${MONTHS[m]} ${y}`, y * 12 + m > 12, true) + `<div class="days${weeks ? ' week' : ''}${c.ring === 'grid' && !c.set ? '' : ''}">${out}</div>` + foot;
  }
  // Seven lines of a column of the clock; the chosen one stands on top until it is scrolled.
  const rowsOf = (k, c) => k === 'a' ? [1, 2] : Array.from({ length: k === 'h' ? 12 : k === 'f' ? 10 : 60 }, (_, i) => k === 'h' ? i + 1 : k === 'f' ? i * 100 : i);
  function clockColumns(c) {
    return `<div class=cols>${c.cols.map(k => { let l = rowsOf(k, c); if (k === 'f' && !l.includes(c.clock.f)) l = [c.clock.f, ...l].sort((a, b) => a - b); const from = c.tops[k] ?? l.indexOf(c.clock[k]);
      return `<div data-k="col${k}">${Array.from({ length: Math.min(7, l.length) }, (_, i) => { const v = k === 'a' ? l[i] : l[wrap(from + i, l.length)]; return box(k + v, k === 'a' ? HALVES[v - 1] : pad(v, k === 'f' ? 3 : 2), v === c.clock[k] && c.set && 'on', v === c.clock[k] && c.ring === k && 'ring'); }).join('')}</div>`; }).join('')}</div>`;
  }
  function colours(c) {
    const l = rgbOf(c), hex = hexOf(l), ring = k => c.ring === k ? ' ring' : '';
    return `<div><div class="sv${ring(0)}" data-k=sv style="background: linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, transparent), hsl(${c.h} 100% 50%)"><div class=knob style="left: ${c.s * 100}%; top: ${(1 - c.v) * 100}%; background: ${hex}"></div></div>
      <div class=line><div class=cup style="background: ${hex}; flex: none"></div><div class="hue${ring(1)}" data-k=hue><div class=knob style="left: ${c.h / 3.6}%; top: 6px; background: hsl(${c.h} 100% 50%)"></div></div></div>
      <div class=nums>${['R', 'G', 'B'].map((x, i) => `<div><b data-k="n${i}" class="${ring(2 + i)}">${l[i]}</b><i>${x}</i></div>`).join('')}</div></div>`;
  }
  function draw() { const c = card; if (c) n.openCard(c.at, LOOK + `<div id=card>${c.type === 'color' ? colours(c) : (c.type === 'time' ? '' : `<div>${grid(c)}</div>`) + (c.cols ? clockColumns(c) : '')}</div>`); }

  // ── what someone does in it ──

  function act(key) {
    const c = card, k = key[0], v = +key.slice(1);
    if (key === 'prev' || key === 'next') { const by = (key === 'next' ? 1 : -1) * (c.type === 'month' || c.picks ? 12 : 1); c.view = Math.max(12, c.view + by); return draw(); }
    if (key === 'title') { if (c.type !== 'month') { c.picks = !c.picks; draw(); } return; }
    if (key === 'clear') { if (c.at.required) return; apply(c.at, ''); if (card === c) close(); return; }
    if (key === 'today') { c.picks = false; const t = today(), to = c.type === 'month' ? (now().getFullYear() - 1970) * 12 + now().getMonth() : c.type === 'week' ? mondayOf(t) : t; if (!allowed(c, to)) return; c.cur = to; commit(); return close(); }
    if (k === 'M' && (c.type === 'month' || c.picks)) {
      if (c.picks) { const [y, m] = [Math.floor(v / 12), v % 12]; c.picks = false; c.view = y * 12 + m; const d = c.type === 'week' ? mondayOf(dayNumber(y, m + 1, 4)) : dayNumber(y, m + 1, Math.min(ymd(c.cur)[2], lastOf(y, m + 1))); goTo(d, 1); return draw(); }
      if (!allowed(c, v - 1970 * 12)) return; c.cur = v - 1970 * 12; commit(); return close();
    }
    if (k === 'd' || k === 'w') { if (!allowed(c, v)) return; c.cur = v; c.view = monthOf(c, v); commit(); return c.type === 'datetime-local' ? draw() : close(); }
    if (c.cols?.includes(k)) { c.clock[k] = v; c.ring = k; c.tops[k] = undefined; commit(); draw(); }
  }
  // The pointer while something is open: true when it is on it. `down` elsewhere closes it, as a menu does.
  let held = null;
  // A press beside what is open closes it and goes on to the page, as in Chromium, but not one that would open it again.
  function away(x, y) { const { at, type } = card; close(); return n.at(x, y) === at && (type === 'color' || n.partAt(at, x) === -2); }
  function point(kind, x, y) {
    const c = card, on = n.cardAt(x, y);
    if (c.type === 'color') {
      if (kind === 'down') { if (!on) return away(x, y); held = on === true ? null : on[0]; if (/^n/.test(held)) { c.ring = 2 + +held[1]; c.typed = ''; return draw(), true; } }
      const drags = held && (kind === 'down' || kind === 'move') ? n.cardAt(x, y, held) : null;
      if (drags) { const [, a, b] = drags; if (held === 'sv') { c.ring = 0; c.s = clamp(a, 0, 1); c.v = 1 - clamp(b, 0, 1); paint(c); } if (held === 'hue') { c.ring = 1; c.h = Math.min(359.9, clamp(a, 0, 1) * 360); paint(c); } if (card) draw(); }
      if (kind === 'up') held = null;
      return !!on || !!drags || kind !== 'move';
    }
    if (kind === 'down') { if (!on) return away(x, y); held = on === true ? '' : on[0]; return true; }
    const key = on && on !== true && !on[0].startsWith('col') ? on[0] : '';
    if (kind === 'move') { if (key !== c.lit) { c.lit = key; draw(); } return !!on; }
    const was = held; held = null;
    if (on && key && was === key) act(key);
    return !!on || was !== null;
  }
  function wheel(x, y, dy) {
    const c = card, on = n.cardAt(x, y);
    if (!on) { close(); return false; }
    if (c.type === 'color' || on === true || !dy) return true;
    const way = dy > 0 ? 1 : -1, k = on[0].startsWith('col') ? on[0][3] : on[0][0];
    if (c.cols?.includes(k) && k !== 'a' && !/^(title|prev|next|clear|today)$/.test(on[0])) { const l = rowsOf(k, c); c.tops[k] = wrap((c.tops[k] ?? Math.max(0, l.indexOf(c.clock[k]))) + way * 3, l.length); draw(); } else if (c.type !== 'time') act(way > 0 ? 'next' : 'prev');
    return true;
  }
  function cardKey(k, m) {
    const c = card, by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k];
    if (k === 'Escape' || (k === 'F4')) { if (k === 'Escape' && c.at.value !== c.was) { const at = c.at, was = c.was; apply(at, was); if (card === c) open(at); } else close(); return; }
    if (c.type === 'color') {
      if (k === 'Enter') return close();
      if (k === 'Tab') { c.ring = wrap(c.ring + (m.shiftKey ? -1 : 1), 5); c.typed = ''; return draw(); }
      const l = rgbOf(c), i = c.ring - 2, far = m.shiftKey ? 10 : 1;
      if (by && c.ring === 0) { c.s = clamp(c.s + by[0] * far / 100, 0, 1); c.v = clamp(c.v - by[1] * far / 100, 0, 1); paint(c); }
      else if (by && c.ring === 1) { c.h = clamp(c.h + (by[0] - by[1]) * far, 0, 359); paint(c); }
      else if (by && by[1]) { l[i] = clamp(l[i] - by[1] * far, 0, 255); c.typed = ''; setRgb(c, l); }
      else if (i >= 0 && (/^\d$/.test(k) || k === 'Backspace')) { c.typed = k === 'Backspace' ? (c.typed || String(l[i])).slice(0, -1) : +((c.typed ?? '') + k) > 255 ? k : (c.typed ?? '') + k; l[i] = +c.typed; setRgb(c, l); }
      if (card) draw();
      return;
    }
    if (k === 'Tab') { const l = [...(c.type === 'time' ? [] : ['grid', 'clear', 'today', 'title', 'prev', 'next']), ...(c.cols ?? [])]; if (c.type === 'datetime-local') l.splice(1, 5, 'clear', 'today', ...c.cols, 'title', 'prev', 'next'), l.length = 6 + c.cols.length; c.ring = l[wrap(l.indexOf(c.ring) + (m.shiftKey ? -1 : 1), l.length)]; return draw(); }
    if (k === 'Enter' && (c.ring === 'grid' || c.cols?.includes(c.ring))) { commit(); if (card === c) close(); return; }
    if (k === 'Enter' || k === ' ') { if (c.ring === 'grid' || c.cols?.includes(c.ring)) commit(); else act(c.ring); if (card === c) draw(); return; }
    if (c.cols?.includes(c.ring)) {
      const l = rowsOf(c.ring, c), i = l.indexOf(c.clock[c.ring]), j = c.cols.indexOf(c.ring);
      if (by && by[0]) c.ring = c.cols[clamp(j + by[0], 0, c.cols.length - 1)];
      else if (by || k === 'Home' || k === 'End') { const to = k === 'Home' ? 0 : k === 'End' ? l.length - 1 : i < 0 ? by[1] > 0 ? Math.max(0, l.findIndex(x => x > c.clock[c.ring])) : l.findLastIndex(x => x < c.clock[c.ring]) : wrap(i + by[1], l.length); c.clock[c.ring] = l.at(to); c.tops[c.ring] = undefined; commit(); }
      if (card === c) draw();
      return;
    }
    if (c.ring !== 'grid') return;
    const months = c.type === 'month', weeks = c.type === 'week';
    if (by) goTo(c.cur + (months ? by[0] + by[1] * 4 : weeks ? (by[0] + by[1]) * 7 : by[0] + by[1] * 7), by[0] + by[1]);
    else if (/^(Page|Home|End)/.test(k)) {
      const way = k === 'PageDown' ? 1 : -1, [y, mm, d] = months ? [] : ymd(c.cur), start = v => dayNumber(Math.floor(v / 12), v % 12 + 1, 1);
      if (months) goTo(k === 'Home' ? c.cur - wrap(c.cur, 12) : k === 'End' ? c.cur - wrap(c.cur, 12) + 11 : c.cur + 12 * way, k === 'Home' ? 1 : k === 'End' ? -1 : way);
      else if (k[0] === 'P') { const v = c.view + way, l = weeks ? c.cur - mondayOf(start(c.view)) : 0; goTo(weeks ? mondayOf(start(v)) + l : dayNumber(Math.floor(v / 12), v % 12 + 1, Math.min(d, lastOf(Math.floor(v / 12), v % 12 + 1))), way); }
      else if (weeks) goTo(k === 'Home' ? mondayOf(start(c.view)) : mondayOf(start(c.view + 1) - 1), k === 'Home' ? 1 : -1);
      else goTo(k === 'Home' ? dayNumber(y, mm, 1) : dayNumber(y, mm, lastOf(y, mm)), k === 'Home' ? 1 : -1);
    }
    if (card === c) draw();
  }
  const covers = (x, y) => !!n.cardAt(x, y);
  return { key, take, covers, come, leave, press, forget, partly, open, close, isOpen, point, wheel, cardKey };
}
