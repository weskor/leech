// ── motion ──

// Transitions, animations and `Element.animate` all are an `Animation` with a `KeyframeEffect`, as the standard has it. The time is that of the last frame. What moves on an element goes to
// `n.moveSet` as steps between two ends, and the cascade works out what lies between them (`moves.blood`). All but these lines is read when a page first moves something.
kind('AnimationPlaybackEvent', 'Event', { currentTime: null, timelineTime: null });
let motion = null;
const inMotion = () => motion ??= makeMotion(), motionOn = () => motion;
const MOTIONS = 'Animation CSSAnimation CSSTransition AnimationEffect KeyframeEffect AnimationTimeline DocumentTimeline ScrollTimeline ViewTimeline'.split(' ');
for (const k of MOTIONS) define(G, k, { get() { return inMotion().classes[k]; }, set(value) { setOn(this, k, value, false); }, configurable: true });
// All that moves on the page, or on one element and what is in it.
function motionsOf(at, o) { n.settleMoves(); return motion ? motion.list(at, o) : []; }

// later: n G define make refuse bad hidden tagged listed handlers fire isHeard later kinds kebab camel complain EventTarget DOMException Element CSS inUnits swapped swapNode swapText document
function makeMotion() {
  const S = hidden('moves'), KEY = {}, PSEUDO = ['', '::before', '::after', '::marker', '::backdrop'];
  let time = n.clock(), serial = 0, queue = [], starting = [];
  // Those that do something or still may, the lists of elements that something moves on, and transitions that came where they were going.
  const live = new Set(), spots = new Map(); let done = new Map();
  const parts = new Map(), partsOf = k => { let l = parts.get(k); if (!l) parts.set(k, l = n.parts(k)); return l; };
  const wrongState = text => bad(text, 'InvalidStateError');

  // ── how far something is ──

  const lasts = t => { const d = t.duration === 'auto' ? 0 : t.duration; return d === 0 || t.iterations === 0 ? 0 : d * t.iterations; };
  // What it goes by: a timeline of its own that scrolls (`line`), whose time is in percent and null while there is nothing to scroll, or that of the page.
  const lineOf = s => s.clock && s.clock[S].line ? s.clock[S] : null, timeOf = s => { const l = s.clock ? lineOf(s) : null; return !s.clock ? null : l ? l.at : time; };
  const near = (a, b) => Math.abs(a - b) < 1e-7;
  // All it says of time, spread over the part of the way it goes by.
  function timingOf(s) {
    const t = s.effect[S].t, l = lineOf(s); if (!l) return t;
    const had = s.spread, span = Math.max(0, s.to - s.from); if (had && had.t === t && had.span === span) return had.out;
    const out = { ...t, delay: 0, endDelay: 0, duration: 0 }, all = t.duration === 'auto' || t.duration === Infinity ? 0 : t.delay + lasts(t) + t.endDelay;
    if (t.duration === 'auto' || t.duration === Infinity) { if (t.iterations > 0 && t.iterations !== Infinity) out.duration = span / t.iterations; }
    else if (all > 0 && all !== Infinity) { const k = span / all; out.delay = t.delay * k; out.duration = t.duration * k; out.endDelay = t.endDelay * k; }
    s.spread = { t, span, out }; return out;
  }
  const endOf = s => { const t = s.effect && timingOf(s); return t ? Math.max(0, t.delay + lasts(t) + t.endDelay) : 0; };
  const nowOf = s => s.hold !== null ? s.hold : s.start === null || timeOf(s) === null ? null : (timeOf(s) - s.start) * s.rate;
  const speed = s => s.next ?? s.rate;
  function stateOf(s) {
    const at = nowOf(s);
    if (at === null && s.start === null && !s.wait) return 'idle';
    if (s.wait === 'pause' || (s.start === null && s.wait !== 'play')) return 'paused';
    return at !== null && ((speed(s) > 0 && at >= endOf(s)) || (speed(s) < 0 && at <= 0)) ? 'finished' : 'running';
  }
  // The phase it is in and how far it is in it: `p` from 0 to 1, or null when it does nothing.
  // `edge`: what scrolls is at its beginning (1) or its end (2) or both (3), where it still counts as on its way.
  function computed(t, at, back, edge) {
    if (edge && lasts(t) === 0) edge = 0;
    const d = t.duration === 'auto' ? 0 : t.duration, long = lasts(t), end = Math.max(0, t.delay + long + t.endDelay), a = Math.max(Math.min(t.delay, end), 0), b = Math.max(Math.min(t.delay + long, end), 0);
    const out = { phase: 'idle', p: null, nth: null, active: null, end, long };
    if (at === null) return out;
    if (edge !== undefined) { if (near(at, a)) at = a; else if (near(at, b)) at = b; }
    out.phase = at < a || (back && at === a && !(edge & 1)) ? 'before' : at > b || (!back && at === b && !(edge & 2)) ? 'after' : 'active';
    const fill = t.fill === 'auto' ? 'none' : t.fill;
    const x = out.phase === 'before' ? (fill === 'backwards' || fill === 'both' ? Math.max(at - t.delay, 0) : null) : out.phase === 'active' ? at - t.delay : fill === 'forwards' || fill === 'both' ? Math.max(Math.min(at - t.delay, long), 0) : null;
    out.active = x;
    if (x === null) return out;
    const round = v => { const r = Math.round(v); return edge !== undefined && Math.abs(v - r) < 1e-7 ? r : v; };
    const far = round((d === 0 ? (out.phase === 'before' ? 0 : t.iterations) : x / d) + t.iterationStart);
    let one = far === Infinity ? t.iterationStart % 1 : far % 1; if (edge !== undefined) one = Math.round(one * 1e13) / 1e13;
    if (one === 0 && out.phase !== 'before' && (edge === undefined ? x === long : near(x, long)) && t.iterations !== 0) one = 1;
    const nth = out.nth = out.phase === 'after' && t.iterations === Infinity ? Infinity : one === 1 ? Math.floor(far) - 1 : Math.floor(far);
    const turned = t.direction === 'reverse' || (t.direction !== 'normal' && (nth === Infinity ? t.direction === 'alternate-reverse' : (nth + (t.direction === 'alternate-reverse' ? 1 : 0)) % 2 === 1));
    // Steps that would be taken right here were not taken yet.
    out.left = (out.phase === 'before' && !turned) || (out.phase === 'after' && turned);
    out.p = n.ease(t.easing, turned ? 1 - one : one, out.left);
    return out;
  }
  const edgeOf = s => { const l = lineOf(s); if (!l) return undefined; if (!l.way) return 0; const at = nowOf(s), x = at === null ? null : s.start !== null && s.rate !== 0 ? at / s.rate + s.start : l.at, px = x === null ? 1 : l.way[2] + (l.way[3] - l.way[2]) * x / 100; return x === null ? 0 : (px <= 1e-6 ? 1 : 0) + (px >= l.way[15] - 1e-6 ? 2 : 0); };
  const farOf = s => s.effect ? computed(timingOf(s), nowOf(s), speed(s) < 0, edgeOf(s)) : { phase: 'idle', p: null, nth: null, active: null, end: 0, long: 0 };

  // ── keyframes ──

  const easing = v => { const t = n.easeText(String(v)); if (t === null) refuse(`\`${v}\` is no easing`); return t; };
  const oneOf = (v, list, name) => { v = String(v); if (!list.includes(v)) refuse(`\`${v}\` is no ${name}`); return v; };
  const JOINS = ['replace', 'add', 'accumulate'], nameOf = k => k === 'cssFloat' ? 'float' : k === 'cssOffset' ? 'offset' : k.startsWith('--') ? k : kebab(k);
  const isName = k => k !== 'offset' && k !== 'easing' && k !== 'composite' && k !== 'float' && !(k.includes('-') && !k.startsWith('--')) && partsOf(nameOf(k)).length > 0;
  const said = k => k === 'offset' ? 'cssOffset' : k === 'float' ? 'cssFloat' : k.startsWith('--') ? k : camel(k);
  function readFrames(v) {
    if (v === null || v === undefined) return [];
    if (typeof v !== 'object' && typeof v !== 'function') refuse('keyframes are a list or an object');
    const out = [], it = v[Symbol.iterator];
    const offset = x => { if (x === null || x === undefined) return null; const y = rangedOf(x); if (y !== null) x = y; if (typeof x === 'object') return x; x = +x; if (!Number.isFinite(x)) refuse('an offset is a number'); return x; };
    if (it !== undefined && it !== null) {
      for (const one of { [Symbol.iterator]: () => it.call(v) }) {
        if (one !== null && one !== undefined && typeof one !== 'object') refuse('a keyframe is an object');
        const o = one ?? {}, at = offset(o.offset), ease = o.easing === undefined ? 'linear' : String(o.easing), join = o.composite === undefined ? 'auto' : oneOf(o.composite, ['auto', ...JOINS], 'way to put it together');
        out.push({ at, ease, join, says: Object.keys(o).filter(isName).sort().map(k => [nameOf(k), String(o[k])]) });
      }
    } else {
      const list = x => x === undefined ? [] : x !== null && typeof x === 'object' && x[Symbol.iterator] ? [...x] : [x];
      const ats = list(v.offset).map(offset), eases = list(v.easing).map(String), joins = list(v.composite).map(x => oneOf(x, ['auto', ...JOINS], 'way to put it together')), by = new Map();
      for (const k of Object.keys(v).filter(isName).sort()) { const all = list(v[k]).map(String); all.forEach((x, i) => { const at = all.length === 1 ? 1 : i / (all.length - 1); if (!by.has(at)) by.set(at, { at: null, far: at, ease: 'linear', join: 'auto', says: [] }); by.get(at).says.push([nameOf(k), x]); }); }
      out.push(...[...by.values()].sort((a, b) => a.far - b.far));
      out.forEach((x, i) => { if (i < ats.length) x.at = ats[i]; x.ease = eases.length ? eases[i % eases.length] : 'linear'; x.join = joins.length ? joins[i % joins.length] : 'auto'; });
      for (const x of eases) easing(x);
    }
    let last = -Infinity;
    for (const x of out) { if (x.at !== null && typeof x.at !== 'object') { if (x.at < last || x.at < 0 || x.at > 1) refuse('offsets go up, from 0 to 1'); last = x.at; } x.ease = easing(x.ease); x.says = x.says.filter(([k, v]) => k.startsWith('--') || CSS.supports(k, v)); }
    return placed(out);
  }
  // A step that stands in a stretch of what scrolls: its name, and how far in it.
  function rangedOf(x) {
    if (typeof x === 'object' && x !== null && x.rangeName !== undefined) { const v = x.offset === undefined ? null : x.offset; if (v !== null && !(v instanceof inUnits().classes.CSSUnitValue && v.unit === 'percent')) refuse('the offset is a percentage'); x = `${x.rangeName} ${v === null ? '0%' : v}`; }
    if (typeof x !== 'string' || x.trim() === '' || !Number.isNaN(+x)) return null;
    if (/^\s*([-+\d.]|calc\()/i.test(x)) { let v; try { v = inUnits().classes.CSSNumericValue.parse(x); } catch { refuse(`\`${x}\` is no offset`); } v = v.to('percent').value / 100; if (v < 0 || v > 1) refuse('offsets go from 0 to 1'); return v; }
    const m = /^\s*([a-z-]+)\s+(-?[\d.]+(?:e-?\d+)?)%\s*$/i.exec(x); if (!m || n.lineWord('animation-range-start', m[1]) === null || m[1].toLowerCase() === 'normal') refuse(`\`${x}\` is no offset`);
    return { name: m[1].toLowerCase(), pct: +m[2] };
  }
  // Those without a place of their own stand evenly between the others.
  function placed(all) {
    const l = all.filter(x => x.at === null || typeof x.at !== 'object'); for (const x of all) x.far = null;
    l.forEach(x => { x.far = x.at; });
    if (l.length && l.at(-1).far === null) l.at(-1).far = 1;
    if (l.length > 1 && l[0].far === null) l[0].far = 0;
    for (let i = 0; i < l.length;) { let j = i + 1; while (j < l.length && l[j].far === null) j++; if (j < l.length) for (let k = i + 1; k < j; k++) l[k].far = l[i].far + (l[j].far - l[i].far) * (k - i) / (j - i); i = j; }
    return all;
  }
  // Where the steps with a stretch of their own stand, once it is known how far that goes. True when that is somewhere else than before.
  function steady(s) {
    const e = s.effect && s.effect[S]; if (!e || !e.frames.some(f => f.at !== null && typeof f.at === 'object')) return false;
    const l = lineOf(s), w = l && l.way, long = s.to - s.from; let some = false;
    for (const f of e.frames) if (f.at !== null && typeof f.at === 'object') { const far = w && long > 0 ? (n.linePlace(l.way, `${f.at.name} ${f.at.pct}%`, false, null) - s.from) / long : null; if (far !== f.far) { f.far = far; some = true; } }
    if (some) e.tracks = null; return some;
  }
  // By longhand, in order: how far, what, how it eases to the next, how it goes with what is there.
  function tracksOf(e) {
    if (e.tracks) return e.tracks;
    const out = new Map();
    for (const f of e.frames.some(f => f.at !== null && typeof f.at === 'object') ? e.frames.filter(f => f.far !== null).map((f, i) => [f, i]).sort((a, b) => a[0].far - b[0].far || (typeof b[0].at === 'object') - (typeof a[0].at === 'object') || a[1] - b[1]).map(x => x[0]) : e.frames) {
      const one = new Map();
      for (const [k, v] of [...f.says].sort((a, b) => partsOf(b[0]).length - partsOf(a[0]).length)) for (const p of partsOf(k)) one.set(p, typeof v === 'number' ? v : `${k}:${v}`);
      for (const [p, v] of one) { if (!out.has(p)) out.set(p, []); out.get(p).push([f.far, v, f.ease, f.join]); }
    }
    for (const l of out.values()) { if (l[0][0] > 0) l.unshift([0, null, e.usual ?? 'linear', 'replace']); if (l.at(-1)[0] < 1) l.push([1, null, 'linear', 'replace']); }
    return e.tracks = out;
  }
  function steps(e, { p, left }, firm, out) {
    const over = j => JOINS.indexOf(j === 'auto' ? e.composite : j);
    for (const [name, l] of tracksOf(e)) {
      let i = 0, t = 0;
      if (p < 0 && l[1][0] === 0) { out.push([name, l[0][1], over(l[0][3]), l[0][1], over(l[0][3]), 0, firm]); continue; }
      if (p >= 1 && l.at(-2)[0] === 1 && l.at(-1)[0] === 1) { const z = l.at(-1); out.push([name, z[1], over(z[3]), z[1], over(z[3]), 0, firm]); continue; }
      while (i + 2 < l.length && (l[i + 1][0] <= p || l[i + 1][0] === 0) && (l[i + 1][0] < 1 || l.at(-1)[0] > 1)) i++;
      const a = l[i], b = l[i + 1];
      t = b[0] === a[0] ? 1 : (p - a[0]) / (b[0] - a[0]);
      out.push([name, a[1], over(a[3]), b[1], over(b[3]), n.ease(a[2], t, !!left), firm]);
    }
  }

  const TIMES = { delay: 0, endDelay: 0, fill: 'auto', iterationStart: 0, iterations: 1, duration: 'auto', direction: 'normal', easing: 'linear' };
  function timed(o, had) {
    const t = { ...had };
    if (o === undefined || o === null) return t;
    if (typeof o === 'number') o = { duration: o }; else if (typeof o !== 'object') { o = { duration: +o }; }
    const real = (k, low) => { if (o[k] === undefined) return; const v = +o[k]; if (Number.isNaN(v) || (k !== 'iterations' && !Number.isFinite(v) && k !== 'duration') || (low && v < 0)) refuse(`\`${o[k]}\` is no ${k}`); t[k] = v; };
    real('delay'); real('endDelay'); real('iterationStart', true); real('iterations', true);
    if (o.duration !== undefined) { if (typeof o.duration === 'string') { if (o.duration !== 'auto') refuse(`\`${o.duration}\` is no duration`); t.duration = 'auto'; } else if (typeof o.duration === 'object' && o.duration !== null && o.duration instanceof inUnits().classes.CSSUnitValue) { const u = o.duration; if (u.unit === 'ms' || u.unit === 's') t.duration = u.value * (u.unit === 's' ? 1000 : 1); else refuse(`\`${u}\` is no duration`); } else real('duration', true); }
    if (o.fill !== undefined) t.fill = oneOf(o.fill, ['none', 'forwards', 'backwards', 'both', 'auto'], 'fill');
    if (o.direction !== undefined) t.direction = oneOf(o.direction, ['normal', 'reverse', 'alternate', 'alternate-reverse'], 'direction');
    if (o.easing !== undefined) t.easing = easing(o.easing);
    return t;
  }

  class AnimationEffect {
    constructor(key) { if (key !== KEY) refuse('Illegal constructor'); }
    getTiming() { return { ...this[S].t }; }
    getComputedTiming() {
      const e = this[S], s = e.by && e.by[S], at = s ? nowOf(s) : null, l = s && lineOf(s), t = l ? timingOf(s) : e.t, c = s ? farOf(s) : computed(t, at, false), of = x => l && x !== null ? inUnits().percent(x) : x;
      return { ...e.t, duration: of(t.duration === 'auto' ? 0 : t.duration), fill: t.fill === 'auto' ? 'none' : t.fill, activeDuration: of(c.long), endTime: of(c.end), localTime: of(at), progress: c.p, currentIteration: c.nth };
    }
    updateTiming(o) { const e = this[S], t = timed(typeof o === 'object' ? o : undefined, e.t); if (t.iterations === Infinity && t.iterations !== e.t.iterations && e.by && lineOf(e.by[S])) refuse('what scrolls has an end'); e.t = t; if (e.css && o) for (const k of Object.keys(TIMES)) if (o[k] !== undefined) e.own.add(k); touched(e); }
  }
  const targetOf = (at, p) => { if (at === null || at === undefined) return null; if (!(at instanceof Element)) refuse('what moves is an element'); return at; };
  const pseudoOf = p => { if (p === null || p === undefined) return 0; p = String(p); if (p === ':before' || p === ':after') p = ':' + p; const k = PSEUDO.indexOf(p); if (k > 0) return k; if (!/^::[\w-]+(\(.*\))?$/.test(p)) bad(`\`${p}\` is no pseudo-element`, 'SyntaxError'); n.missing(`animations on \`${p}\``); return -1; };
  // A part of a view transition is an element by itself, which only scripts know as something of the root.
  const isPart = p => p != null && /^::view-transition/i.test(p);
  function aimAt(e, p) { e.part = null; if (!isPart(p)) { e.code = pseudoOf(p); return; } e.part = String(p); const at = e.at === document.documentElement ? swapNode(e.part) : null; if (at) { e.at = at; e.code = 0; } else e.code = -1; }
  class KeyframeEffect extends AnimationEffect {
    constructor(target, frames, o) {
      if (!arguments.length) throw new TypeError('`KeyframeEffect` takes an element');
      super(KEY);
      if (target instanceof KeyframeEffect) { const e = target[S]; this[S] = { ...e, t: { ...e.t }, by: null, own: new Set(), css: null }; return; }
      const s = typeof o === 'object' && o !== null ? o : {};
      this[S] = { at: targetOf(target), code: 0, frames: [], tracks: null, t: timed(o, TIMES), composite: s.composite === undefined ? 'replace' : oneOf(s.composite, JOINS, 'way to put it together'), pile: s.iterationComposite === undefined ? 'replace' : oneOf(s.iterationComposite, ['replace', 'accumulate'], 'way to put rounds together'), by: null, own: new Set(), css: null };
      if (s.pseudoElement != null) aimAt(this[S], s.pseudoElement);
      if (this[S].pile === 'accumulate') n.missing('`iterationComposite: accumulate`');
      this[S].frames = readFrames(frames);
    }
    get target() { const { at } = this[S]; return at && swapped(at) ? document.documentElement : at; } set target(v) { const e = this[S]; v = targetOf(v); leave(e); e.at = v; if (e.part) aimAt(e, e.part); touched(e); }
    get pseudoElement() { const { at, part } = this[S]; return at && swapped(at) ? swapText(at) : part ? part : this[S].code ? PSEUDO[this[S].code] ?? null : null; } set pseudoElement(v) { const e = this[S]; if (!isPart(v)) pseudoOf(v); leave(e); if (e.at && swapped(e.at)) e.at = document.documentElement; aimAt(e, v); touched(e); }
    get composite() { return this[S].composite; } set composite(v) { const e = this[S]; v = String(v); if (!JOINS.includes(v)) return; e.composite = v; e.own.add('composite'); touched(e); }
    get iterationComposite() { return this[S].pile; } set iterationComposite(v) { v = String(v); if (v === 'accumulate') n.missing('`iterationComposite: accumulate`'); if (v === 'replace' || v === 'accumulate') this[S].pile = v; }
    getKeyframes() { n.settleMoves(); const e = this[S]; return e.frames.map(f => { const o = { offset: f.at !== null && typeof f.at === 'object' ? { rangeName: f.at.name, offset: inUnits().percent(f.at.pct) } : f.at, computedOffset: f.far, easing: f.ease, composite: f.join }; for (const [k, v] of f.goal ? groupAt(f.goal, true) ?? [] : f.says) o[said(k)] = typeof v === 'number' ? n.heldWord(v, k) : v; return o; }); }
    setKeyframes(v) { const e = this[S]; e.frames = readFrames(v); e.tracks = null; e.own.add('frames'); if (e.by) steady(e.by[S]); touched(e); }
  }
  // Something about it was changed by a script.
  function touched(e) { const s = e.by && e.by[S]; if (s) { s.spread = null; ends(s, false, false); wake(s); put(s); } }
  function leave(e) { const s = e.by && e.by[S]; if (s) drop(s); }

  class AnimationTimeline { constructor(key) { if (key !== KEY) refuse('Illegal constructor'); } 
    get currentTime() { const l = this[S]; if (l.line) { known(l); return l.at === null ? null : inUnits().percent(l.at); } calm(); return time - l.origin; }
    get duration() { return this[S].line ? inUnits().percent(100) : null; } }
  class DocumentTimeline extends AnimationTimeline { constructor(o) { super(KEY); const v = +(o?.originTime ?? 0); if (!Number.isFinite(v)) refuse('`originTime` is a number'); this[S] = { origin: v }; } }
  const clock = new DocumentTimeline();

  // ── what scrolls ──

  // All timelines that scroll and that somebody has in hand, and what `n.lineMark` said when they were measured. Those of rules are found again by the element and what they are called.
  let lines = [], mark = -1; const ofRules = new WeakMap(), parked = new Set();
  const axisOf = v => v === undefined ? 'block' : oneOf(v, ['block', 'inline', 'x', 'y'], 'axis');
  function insetOf(v) {
    const one = x => { x = String(x); const t = n.lineWord('view-timeline-inset', x, true); if (t === null || /\s/.test(x.trim().replace(/\(.*\)/, ''))) refuse(`\`${x}\` is no inset`); return t; };
    if (v === undefined || v === null) return 'auto';
    if (typeof v === 'string') { const t = n.lineWord('view-timeline-inset', v, true); if (t === null || t.includes(',')) refuse(`\`${v}\` is no inset`); return t; }
    if (v instanceof inUnits().classes.CSSNumericValue) return one(v);
    v = [...v]; if (v.length < 1 || v.length > 2) refuse('an inset has one or two sides'); return v.map(one).join(' ');
  }
  function begun(me, l) { me[S] = { line: true, at: null, way: null, node: null, code: 0, axis: 'block', inset: '', view: false, known: false, ...l }; lines.push(new WeakRef(me)); }
  class ScrollTimeline extends AnimationTimeline {
    constructor(o, own) {
      super(KEY); if (own) { if (own.key !== KEY) refuse('Illegal constructor'); begun(this, own); return; }
      const node = o?.source === undefined ? document.scrollingElement : o.source; if (node !== null && !(node instanceof Element)) refuse('the source is an element');
      begun(this, { node, axis: axisOf(o?.axis) });
    }
    get source() { const l = this[S]; return l.view ? l.node && n.linePort(l.node, l.code, l.axis === 'inline' || l.axis === 'x') : l.node; }
    get axis() { return this[S].axis; }
  }
  class ViewTimeline extends ScrollTimeline {
    constructor(o, own) {
      const node = own ? null : o?.subject ?? null; if (node !== null && !(node instanceof Element)) refuse('the subject is an element');
      super(null, own ?? { key: KEY, node, axis: axisOf(o?.axis), view: true, inset: insetOf(o?.inset) });
    }
    get subject() { return this[S].node; }
    get startOffset() { const l = this[S]; known(l); return l.way && inUnits().made(l.way[2], 'px'); }
    get endOffset() { const l = this[S]; known(l); return l.way && inUnits().made(l.way[3], 'px'); }
  }
  // Between two frames what it said stays, whatever is scrolled meanwhile.
  function known(l) { if (!l.known) measure(l); }
  function measure(l) { l.known = true; const had = l.way, w = l.node ? n.lineAt(l.node, l.code, l.view, l.axis, l.inset) : null; l.at = w && w[3] > w[2] ? (w[0] - w[2]) / (w[3] - w[2]) * 100 : null; if (had && w && w.every((x, i) => i === 0 || x === had[i])) had[0] = w[0]; else l.way = w; }
  // Which part of the way an animation goes by, and where it starts for that. `s.aimed` is the way that was worked out for: another list as soon as an end of it is elsewhere.
  function aim(s) {
    const l = lineOf(s); if (!l) return; known(l); s.aimed = l.way; s.rests = '';
    const at = s.effect && s.effect[S].at; s.from = l.way ? n.linePlace(l.way, s.first, false, at) : 0; s.to = l.way ? n.linePlace(l.way, s.last1, true, at) : 100;
    if (s.align && s.start !== null && l.at !== null) s.start = s.rate >= 0 ? s.from : s.to;
    steady(s);
  }
  // A frame: where everything is scrolled to now. What moves may also move what it goes by, so it is measured again after a layout, but not for ever.
  // `only`: nothing but the scrolling is another since the last look.
  let why = 0, rounds = 0, slid = 0, rest = -1, more = false, only = false;
  function anyLost() { for (const s of live) if (s.css && s.css.lost) return true; return false; }
  function tick() {
    if (!lines.length && !anyLost()) return;
    n.settleMoves(); const now = n.lineMark(lines.length > 0); if (now === mark) return; mark = now; const by = n.lineMark(false, 1); if (by === why) rounds++; else { why = by; rounds = 0; } slid = n.lineMark(false, 2); only = now - slid === rest; rest = now - slid;
    if (!only) for (const s of live) if (s.css?.at && s.css.word) rewire(s);
    lines = lines.filter(r => { const x = r.deref(); if (x) measure(x[S]); return x; });
    for (const s of live) if (!only || (lineOf(s) && lineOf(s).way !== s.aimed)) aim(s);
    for (const s of parked) if (timeOf(s) !== null) { parked.delete(s); starting.push(s); }
  }
  // The timeline that `animation-timeline` leads to for an animation of a rule. False when there is none by that name.
  function ruled(s) {
    const { word } = s.css, { at, code } = s.effect[S]; if (word === 'auto') return clock; if (word === 'none') return null;
    const got = n.lineFor(at, code, word); if (!got) return got === 0 ? null : undefined;
    const [view, node, of, axis, inset] = got, by = word.startsWith('--') ? node : at, key = `${view} ${word.startsWith('--') ? of : code} ${word}`;
    let all = ofRules.get(by); if (!all) ofRules.set(by, all = new Map());
    let t = all.get(key); const l = t && t[S];
    if (!t) all.set(key, t = new (view ? ViewTimeline : ScrollTimeline)(null, { key: KEY, node, code: of, axis, inset, view })); else if (l.node !== node || l.axis !== axis || l.inset !== inset) { Object.assign(l, { node, axis, inset }); measure(l); }
    return t;
  }
  function rewire(s) { if (s.css.lined || !s.effect) return; const t = ruled(s); s.css.lost = t === undefined || (t === null && s.css.word !== 'none'); if ((t ?? null) !== s.clock) changeClock(s, t ?? null); }
  function changeClock(s, v) {
    const was = stateOf(s), at = nowOf(s), end = endOf(s), part = at === null ? null : end > 0 && end !== Infinity ? at / end : s.part ?? 0, from = lineOf(s);
    s.clock = v; const to = lineOf(s);
    if (to) {
      apply(s); s.align = true; s.start = s.hold = null; aim(s);
      if (was === 'paused' && part !== null) s.hold = part * endOf(s); else if (was !== 'idle' && !s.wait) { s.ready = promise(); s.wait = 'play'; }
    } else if (from && !v) { s.align = false; s.part = part; s.start = null; s.hold = part === null || (s.css?.lost && was !== 'paused') ? null : part * endOf(s); if (s.css?.lost && was !== 'paused') s.wait = 'play'; } else if (from) { s.align = false; if (s.start !== null || part !== null) { s.hold = (part ?? 0) * endOf(s); s.start = null; if (was !== 'paused' && !s.wait) { s.ready = promise(); s.wait = 'play'; } } else if (s.wait === 'play') s.hold = 0; }
    else if (s.start !== null) s.hold = null;
    if (!to) steady(s);
    if (!v && s.css?.at && s.css.word === 'none' && s.hold === null) { s.hold = 0; s.start = null; }
    parked.delete(s); if (v && s.wait) starting.push(s);
    s.prev = null; ends(s, false, false); wake(s); put(s);
  }
  const outOf = (s, v) => v !== null && lineOf(s) ? inUnits().percent(v) : v;
  // A time a script gives: in percent for what scrolls, and otherwise in milliseconds.
  function into(s, v) {
    if (v === null || v === undefined) return null;
    const l = lineOf(s);
    if (typeof v === 'object' && v instanceof inUnits().classes.CSSUnitValue) { if (l ? v.unit !== 'percent' : !['ms', 's', 'number'].includes(v.unit)) refuse(`\`${v}\` is no time for this timeline`); return v.unit === 's' ? v.value * 1000 : v.value; }
    if (l) refuse('the time of what scrolls is in percent');
    v = +v; if (!Number.isFinite(v)) refuse('a time is a number'); return v;
  }
  // `animation-range`, as it is given by scripts, and as they get it back.
  function rangeIn(v, last) {
    if (v === undefined || v === null) return 'normal';
    if (typeof v === 'object' && !(v instanceof inUnits().classes.CSSStyleValue)) v = `${v.rangeName === undefined || v.rangeName === 'none' ? '' : v.rangeName} ${v.offset ?? ''}`.trim() || 'normal';
    const t = n.lineWord(last ? 'animation-range-end' : 'animation-range-start', String(v), true); if (t === null || t.includes(',')) refuse(`\`${v}\` is no end of a range`); return t;
  }
  function rangeOut(t, last) {
    if (t === 'normal') return t;
    const m = /^([a-z-]+)?\s*(.*)$/.exec(t), named = m[1] && n.lineWord('animation-range-start', m[1]) !== null, far = named ? m[2] || (last ? '100%' : '0%') : t, u = /^(-?[\d.]+)(%|[a-z]+)$/.exec(far);
    return { rangeName: named ? m[1] : 'none', offset: u ? inUnits().made(+u[1], u[2] === '%' ? 'percent' : u[2]) : inUnits().classes.CSSNumericValue.parse(far) };
  }
  // While nothing moves there are no frames, and the time is that of the page.
  // So too when all there is stands still or is over and holds its end: what starts now would else begin at the last frame, however long ago that was.
  function calm() { if (queue.length) return; if (live.size) { const next = due(); if (next === 0 || next > 0 && next <= n.clock()) return; } time = n.clock(); }

  // ── animations ──

  const promise = () => { let ok, no; const p = new Promise((a, b) => { ok = a; no = b; }); p.catch(() => {}); return { p, ok, no, over: false }; };
  const keep = s => { if (!s.over) { s.over = true; } };
  function apply(s) { if (s.next !== null) { s.rate = s.next; s.next = null; } }
  // What follows from its time: whether it is at its end, and stays there.
  function ends(s, jumped, sync) {
    const now = timeOf(s), free = jumped ? nowOf(s) : s.start === null || now === null ? null : (now - s.start) * s.rate, end = endOf(s);
    if (free !== null && s.start !== null && !s.wait) {
      if (s.rate > 0 && free >= end) s.hold = jumped ? free : s.prev === null ? end : Math.max(s.prev, end);
      else if (s.rate < 0 && free <= 0) s.hold = jumped ? free : s.prev === null ? 0 : Math.min(s.prev, 0);
      else if (s.rate !== 0) { if (jumped && s.hold !== null) s.start = now - s.hold / s.rate; s.hold = null; }
    }
    s.prev = nowOf(s);
    if (stateOf(s) === 'finished') {
      if (!s.fin.over) { if (sync) finishNow(s); else if (!s.asked) { s.asked = true; queueMicrotask(() => { s.asked = false; if (stateOf(s) === 'finished' && !s.fin.over) finishNow(s); }); } }
    } else if (s.fin.over) s.fin = promise();
  }
  function finishNow(s) { if (s.fin.over) return; s.fin.over = true; s.fin.ok(s.me); const told = { currentTime: outOf(s, nowOf(s)), timelineTime: outOf(s, timeOf(s)) }; if (s.clock) queue.push([s.start === null || lineOf(s) ? time : Math.min(time, s.rate === 0 ? time : s.start + (s.rate > 0 ? endOf(s) : 0) / s.rate), s, 0, () => fire(s.me, 'finish', told, kinds.AnimationPlaybackEvent)]); }
  // A step that waited for the next frame is taken.
  function begin(s) {
    const time = timeOf(s), line = lineOf(s); let at;
    if (line && time === null) { parked.add(s); return; }
    if (line && s.align && s.start === null) { apply(s); s.start = s.rate >= 0 ? s.from : s.to; if (s.wait === 'play') s.hold = null; }
    else if (line && s.align && s.next !== null) { apply(s); s.start = s.rate >= 0 ? s.from : s.to; }
    if (s.wait === 'play') {
      if (s.hold !== null) { apply(s); if (s.rate === 0) s.start = time; else { s.start = time - s.hold / s.rate; s.hold = null; } }
      else if (s.start !== null && s.next !== null) { const at = (time - s.start) * s.rate; apply(s); if (s.rate === 0) { s.hold = at; s.start = time; } else s.start = time - at / s.rate; }
    } else { at = nowOf(s); if (s.start !== null && s.hold === null) s.hold = at; apply(s); s.start = null; }
    s.wait = null; s.ready.over = true; s.ready.ok(s.me);
    if (!n.motion() && !line) hurry(s);
    ends(s, false, false);
  }
  // Without motion it is at its end at once.
  // One that sets off anew each time it ends, as a carousel that goes on by itself does, gets its time after eight rounds, or it would set off at every frame.
  // What a page does at the end of a long one, as going to the next picture of a carousel, is not to happen at once either.
  const chains = new Map();
  function tireless(s) {
    if (s.slow !== undefined) return s.slow;
    if (s.css?.kind === 'a' && isHeard('animationend')) { const e = endOf(s); if (e >= 2000 && e !== Infinity) return true; }
    const at = s.effect?.[S]?.at; if (!at) return false;
    if (chains.size > 1000) chains.clear();
    let r = chains.get(at); if (!r || time - r.time > 100) chains.set(at, r = { time, count: 0 });
    if (r.time !== time) { r.time = time; r.count++; }
    return s.slow = r.count > 8;
  }
  function hurry(s) { if (s.start === null || s.rate === 0 || s.still || s.hold !== null || tireless(s)) return; const e = endOf(s); if (e === Infinity) s.still = true; else { s.start = time - e / Math.abs(s.rate); if (s.rate < 0) s.start = time; } }
  function wake(s) { if (s.wait || stateOf(s) !== 'idle') live.add(s); }
  function play(s, rewind) {
    const was = s.wait, r = speed(s), at = nowOf(s), end = endOf(s); let seek = null;
    if (rewind) { if (r >= 0 && (at === null || at < 0 || at >= end)) seek = 0; else if (r < 0 && (at === null || at <= 0 || at > end)) { if (end === Infinity) wrongState('it has no end to start from'); seek = end; } }
    const line = lineOf(s); if (line && (rewind || s.start === null)) { s.align = true; s.start = null; seek = null; if (!was) s.ready = promise(); s.wait = 'play'; s.gone = false; live.add(s); parked.delete(s); starting.push(s); ends(s, false, false); put(s); return; }
    if (s.css?.lost) { s.wait = 'play'; live.add(s); return; }
    if (seek === null && s.start === null && at === null) seek = 0;
    if (seek !== null) { s.hold = seek; s.start = null; } else if (s.hold !== null) s.start = null;
    if (was) s.wait = null;
    if (s.hold === null && seek === null && was !== 'pause' && s.next === null) return;
    if (!was) s.ready = promise();
    s.wait = 'play'; s.gone = false; live.add(s); if (s.clock) starting.push(s);
    ends(s, false, false); put(s);
  }
  function pause(s) {
    if (s.wait === 'pause' || stateOf(s) === 'paused') return;
    const at = nowOf(s);
    if (at === null && lineOf(s)) s.align = true; else if (at === null) { if (speed(s) >= 0) s.hold = 0; else { if (endOf(s) === Infinity) wrongState('it has no end to start from'); s.hold = endOf(s); } }
    if (!s.wait) s.ready = promise();
    s.wait = 'pause'; live.add(s); if (s.clock) starting.push(s);
    ends(s, false, false); put(s);
  }
  function cancel(s) {
    if (stateOf(s) !== 'idle') {
      if (s.wait) { s.wait = null; apply(s); s.ready.no(new DOMException('it was cancelled', 'AbortError')); s.ready = promise(); s.ready.over = true; s.ready.ok(s.me); }
      s.fin.no(new DOMException('it was cancelled', 'AbortError')); s.fin = promise();
      const at = outOf(s, timeOf(s)); queue.push([-1, s, 1, () => fire(s.me, 'cancel', { currentTime: null, timelineTime: at }, kinds.AnimationPlaybackEvent)]);
    }
    if (s.css) tell(s, true);
    s.hold = s.start = null; s.prev = null; s.align = false; parked.delete(s);
    drop(s);
  }
  function setNow(s, v) {
    const now = timeOf(s); s.align = false;
    if (s.hold !== null || s.start === null || now === null || s.rate === 0) s.hold = v; else s.start = now - v / s.rate;
    if (now === null) s.start = null;
    s.prev = null;
  }
  const settled = s => { s.wait = null; if (!s.ready.over) { s.ready.over = true; s.ready.ok(s.me); } };
  function seek(s, v) {
    if (v === null || v === undefined) { if (nowOf(s) !== null) refuse('the time cannot be taken away'); return; }
    setNow(s, v);
    if (s.wait === 'pause') { s.hold = v; apply(s); s.start = null; settled(s); }
    ends(s, true, false); wake(s); put(s);
  }
  // `getComputedStyle` and the like bring CSS up to date first, so what a script asks an animation of CSS does too.
  const fresh = me => { const s = me[S]; if (s.css) { n.settleMoves(); if (s.css.at && s.css.word && s.css.word !== 'auto') { const m = n.lineMark(); if (m !== s.css.mark) { s.css.mark = m; rewire(s); } } } return s; };

  class Animation extends EventTarget {
    constructor(effect = null, line = clock) {
      super();
      if (effect !== null && !(effect instanceof AnimationEffect)) refuse('an `Animation` takes an effect');
      if (line !== null && !(line instanceof AnimationTimeline)) refuse('that is no timeline');
      calm();
      this[S] = { me: this, id: '', effect: null, clock: line, hold: null, start: null, rate: 1, next: null, wait: null, prev: null, ready: promise(), fin: promise(), asked: false, nth: ++serial, css: null, was: 'idle', wasNth: 0, still: false, gone: false, stays: false, first: 'normal', last1: 'normal', from: 0, to: 100, align: false, spread: null, part: null, stood: null };
      settled(this[S]); if (effect) this.effect = effect;
    }
    get id() { return this[S].id; } set id(v) { this[S].id = String(v); }
    get effect() { return this[S].effect; }
    set effect(v) { const s = this[S]; if (v === s.effect) return; if (v !== null && !(v instanceof AnimationEffect)) refuse('that is no effect'); if (s.effect) { if (s.css?.kind === 't' && s.css.at) off(s); drop(s); s.effect[S].by = null; } if (v && v[S].by) v[S].by.effect = null; s.effect = v; if (v) { v[S].by = this; s.spread = null; if (lineOf(s)) aim(s); else steady(s); } ends(s, false, false); wake(s); put(s); }
    get timeline() { return fresh(this).clock; }
    set timeline(v) { const s = this[S]; if (v === s.clock) return; if (v !== null && !(v instanceof AnimationTimeline)) refuse('that is no timeline'); calm(); if (s.css) { s.css.lined = true; s.css.lost = false; } changeClock(s, v); }
    get rangeStart() { return rangeOut(fresh(this).first, false); } set rangeStart(v) { this[S].first = rangeIn(v, false); reach(this[S], 'rangeStart'); }
    get rangeEnd() { return rangeOut(fresh(this).last1, true); } set rangeEnd(v) { this[S].last1 = rangeIn(v, true); reach(this[S], 'rangeEnd'); }
    get startTime() { const s = fresh(this); return outOf(s, s.start); }
    set startTime(v) { const s = fresh(this); v = into(s, v); calm(); const at = nowOf(s); apply(s); s.align = false; parked.delete(s); s.start = v; if (v !== null) { if (s.rate !== 0) s.hold = null; } else s.hold = at; s.prev = null; if (s.wait) settled(s); ends(s, true, false); wake(s); put(s); }
    get currentTime() { const s = fresh(this); if (!s.wait) calm(); return outOf(s, nowOf(s)); } set currentTime(v) { const s = fresh(this); v = into(s, v); calm(); seek(s, v); }
    get playbackRate() { return this[S].rate; }
    set playbackRate(v) { const s = this[S]; v = +v; if (!Number.isFinite(v)) refuse('a rate is a number'); s.next = null; const at = nowOf(s), was = s.rate, l = lineOf(s); s.rate = v; if (!l) { if (at !== null) seek(s, at); return; } if (s.align && s.start !== null) aim(s); else if (s.start !== null && (was < 0) !== (v < 0) && endOf(s) !== Infinity) s.start = endOf(s) - s.start; s.prev = null; ends(s, false, false); wake(s); put(s); }
    get playState() { return stateOf(fresh(this)); }
    get pending() { return fresh(this).wait !== null; }
    get replaceState() { return this[S].gone ? 'removed' : this[S].stays ? 'persisted' : 'active'; }
    get ready() { return fresh(this).ready.p; } get finished() { return fresh(this).fin.p; }
    get overallProgress() { const s = fresh(this), at = nowOf(s), e = endOf(s); return at === null || !s.effect ? null : e === 0 ? (at < 0 ? 0 : 1) : e === Infinity ? 0 : Math.min(1, Math.max(0, at / e)); }
    play() { calm(); const s = fresh(this); if (s.css) s.css.held = true; play(s, true); }
    pause() { calm(); const s = fresh(this); if (s.css) s.css.held = true; pause(s); }
    cancel() { cancel(fresh(this)); }
    finish() {
      const s = fresh(this), r = speed(s); calm();
      if (r === 0 || (r > 0 && endOf(s) === Infinity)) wrongState('it has no end');
      apply(s); const to = r > 0 ? endOf(s) : 0;
      setNow(s, to);
      if (s.start === null && timeOf(s) !== null) s.start = timeOf(s) - to / s.rate;
      if (s.wait && s.start !== null) { if (s.wait === 'pause') s.hold = null; settled(s); }
      wake(s); ends(s, true, true); put(s);
    }
    reverse() { const s = fresh(this); if (!s.clock || timeOf(s) === null) wrongState('it has no timeline'); calm(); const had = s.next; s.next = 0 - speed(s); try { play(s, true); } catch (e) { s.next = had; throw e; } }
    updatePlaybackRate(v) {
      const s = fresh(this), was = stateOf(s); v = +v; if (!Number.isFinite(v)) refuse('a rate is a number'); calm();
      const time = timeOf(s), free = s.start === null || time === null ? null : (time - s.start) * s.rate; s.next = v; if (s.wait) return;
      if (was === 'idle' || was === 'paused') apply(s); else if (was === 'finished') { if (free !== null) s.start = v === 0 ? time : time - free / v; apply(s); ends(s, false, false); put(s); } else play(s, false);
    }
    persist() { const s = this[S]; s.stays = true; if (s.gone) { s.gone = false; wake(s); put(s); } }
    commitStyles() {
      const s = fresh(this), e = s.effect && s.effect[S]; if (!e || !e.at) return;
      if (e.code || !e.at.style) bad('it has no `style`', 'NoModificationAllowedError'); if (!n.here(e.at)) wrongState('the element is not on the page');
      for (let x = e.at; x; x = x.parentElement) if (G.getComputedStyle(x).display === 'none') wrongState('the element is not shown');
      // As it is with those below it, and at its end also when it does not stay there.
      const own = computed({ ...timingOf(s), fill: 'both' }, nowOf(s), speed(s) < 0, edgeOf(s)); if (own.p === null) return;
      const at = spot(e, true), rows = [];
      for (const x of [...new Set([...at.all, s])].sort(order)) { const f = x === s ? own : farOf(x); if (f.p !== null) steps(x.effect[S], f, rank(x) === 0, rows); if (x === s) break; }
      n.moveSet(e.at, 0, rows); at.sent = null;
      const css = G.getComputedStyle(e.at), all = [...tracksOf(e).keys()].map(k => [k, css.getPropertyValue(k)]);
      send(e.at, 0, at);
      for (const [k, v] of all) if (v !== '') e.at.style.setProperty(k, v);
    }
  }
  handlers(Animation.prototype, 'finish cancel remove');
  class CSSAnimation extends Animation { constructor(key, e, name) { if (key !== KEY) refuse('Illegal constructor'); super(e); this[S].css = { kind: 'a', name, held: false }; } get animationName() { return this[S].css.name; } }
  class CSSTransition extends Animation { constructor(key, e, name) { if (key !== KEY) refuse('Illegal constructor'); super(e); this[S].css = { kind: 't', name }; } get transitionProperty() { return this[S].css.name; } }
  const classes = { Animation, CSSAnimation, CSSTransition, AnimationEffect, KeyframeEffect, AnimationTimeline, DocumentTimeline, ScrollTimeline, ViewTimeline };
  for (const [k, C] of Object.entries(classes)) tagged(listed(C), k);

  // ── what stands on an element ──

  const rank = s => s.css && s.css.at ? (s.css.kind === 't' ? 0 : 1) : 2;
  const order = (a, b) => rank(a) - rank(b) || a.nth - b.nth;
  function spot(e, add) { let l = spots.get(e.at); if (!l && add) spots.set(e.at, l = []); return l ? l[e.code] ??= add ? { all: new Set(), sent: '' } : undefined : undefined; }
  // Works out what an animation does now, with all others on the same element.
  function put(s) {
    s.rests = ''; s.stood = null;
    const e = s.effect && s.effect[S]; if (!e || !e.at || e.code < 0) return;
    const does = live.has(s) && !s.gone && !(s.still) && !(s.css && s.css.kind === 'a' && s.css.at && !n.motion() && !lineOf(s) && stateOf(s) !== 'paused') && farOf(s).p !== null, at = spot(e, does);
    if (!at) return;
    if (does) { at.all.add(s); if (at.all.size > 1) crowded = true; } else at.all.delete(s);
    send(e.at, e.code, at);
  }
  // Whether more than one ever stood on the same element.
  let crowded = false;
  // One that is on its way, stays in the same round and has its element for itself: all that changes is how far it is.
  function glide(s) {
    const e = s.effect && s.effect[S], c = s.css;
    if (!e || !e.at || e.code < 0 || slow || s.wait || s.hold !== null || s.start === null || !(s.rate > 0) || s.next !== null || !s.clock || s.clock[S].line || s.fin.over || s.gone || s.still || (c && (s.was !== 'active' || !n.motion()))) return false;
    const t = e.t, d = t.duration, at = (time - s.start) * s.rate, x = at - t.delay, long = d * t.iterations;
    if (!(d > 0) || d === Infinity || !(x > 0 && x < long) || at <= 0 || at >= t.delay + long + t.endDelay) return false;
    const far = x / d + t.iterationStart, nth = Math.floor(far), one = far - nth;
    if (one === 0 || (c && nth !== s.wasNth)) return false;
    const l = spots.get(e.at), there = l && l[e.code];
    if (!there || there.all.size !== 1 || !there.all.has(s)) return false;
    s.prev = at; s.last = x; s.rests = '';
    const back = t.direction === 'reverse' || (t.direction !== 'normal' && (nth + (t.direction === 'alternate-reverse' ? 1 : 0)) % 2 === 1), rows = [];
    steps(e, { p: n.ease(t.easing, back ? 1 - one : one, false), left: false }, rank(s) === 0, rows);
    const key = rows.length ? JSON.stringify(rows) : '';
    if (key !== there.sent) { there.sent = key; n.moveSet(e.at, e.code, rows.length ? rows : null); }
    return true;
  }
  // While the page is being looked at, what changes on it waits (`slow`).
  let slow = null;
  // While all of them are gone over, an element with several is worked out once, at the end (`bundle`).
  let bundle = null;
  function send(el, code, at) {
    if (slow) { slow.set(at, [el, code, at]); return; }
    if (bundle) { bundle.set(at, [el, code, at]); return; }
    const rows = [];
    for (const s of at.all.size > 1 ? [...at.all].sort(order) : at.all) { const f = farOf(s); if (f.p !== null) steps(s.effect[S], f, rank(s) === 0, rows); }
    const key = rows.length ? JSON.stringify(rows) : '';
    if (key === at.sent) return;
    at.sent = key; n.moveSet(el, code, rows.length ? rows : null);
    if (!at.all.size) { const l = spots.get(el); delete l[code]; if (l.every(x => !x)) spots.delete(el); }
  }
  function drop(s) { live.delete(s); const e = s.effect && s.effect[S]; if (!e || !e.at) return; const at = spot(e, false); if (at && at.all.delete(s)) send(e.at, e.code, at); }

  // ── frames ──

  // The events of CSS: what happened since the last time it was looked at.
  function tell(s, gone) {
    if (!s.effect) return;
    const e = s.effect[S], c = s.css, at = nowOf(s), t = timingOf(s), line = lineOf(s), f = gone ? { phase: 'idle', long: lasts(t) } : computed(t, at, speed(s) < 0, edgeOf(s)), was = s.was, long = f.long;
    let now = f.phase; if (c.kind === 't' && s.wait && (was === 'idle' || was === 'before') && now === 'active' && at <= Math.max(0, t.delay)) now = 'before';
    const from = Math.max(Math.min(-t.delay, long), 0), on = (type, x, when) => { const o = { bubbles: true, elapsedTime: line ? 0 : x / 1000, pseudoElement: swapped(e.at) ? swapText(e.at) : PSEUDO[e.code], animation: s.me }, C = c.kind === 't' ? 'TransitionEvent' : 'AnimationEvent'; o[c.kind === 't' ? 'propertyName' : 'animationName'] = c.shown ?? c.name; queue.push([when, s, 2, () => { if (isHeard(type)) fire(swapped(e.at) ? document.documentElement : e.at, type, o, kinds[C]); }]); };
    const place = x => s.start === null || s.rate === 0 || line ? time : s.start + x / s.rate, A = place(t.delay), Z = place(t.delay + long);
    if (c.kind === 't') {
      if (was === 'idle' && now !== 'idle') on('transitionrun', from, s.start ?? time);
      if (now === 'idle') { if (was !== 'idle' && was !== 'after') on('transitioncancel', s.last ?? 0, -1); }
      else if (was === 'idle' || was === 'before') { if (now === 'active' || now === 'after') on('transitionstart', from, A); if (now === 'after') on('transitionend', long, Z); }
      else if (was === 'active') { if (now === 'after') on('transitionend', long, Z); if (now === 'before') on('transitionend', 0, A); }
      else if (now === 'active') on('transitionstart', long, Z); else if (now === 'before') { on('transitionstart', long, Z); on('transitionend', 0, A); }
    } else {
      if (now === 'idle') { if (was !== 'idle' && was !== 'after') on('animationcancel', s.last ?? 0, -1); }
      else if (was === 'idle' || was === 'before') { if (now === 'active' || now === 'after') on('animationstart', from, A); if (now === 'after') on('animationend', long, Z); }
      else if (was === 'active') { if (now === 'after') on('animationend', long, Z); else if (now === 'before') on('animationend', 0, A); else if (f.nth !== s.wasNth) { const x = (s.wasNth > f.nth ? s.wasNth : f.nth) - t.iterationStart; on('animationiteration', Math.max(0, x) * t.duration, place(t.delay + x * t.duration)); } }
      else if (now === 'active') on('animationstart', long, Z); else if (now === 'before') { on('animationstart', long, Z); on('animationend', 0, A); }
    }
    s.was = now; if (f.nth !== null && f.nth !== undefined) s.wasNth = f.nth;
    if (at !== null) s.last = Math.max(0, Math.min(at - t.delay, long));
    if (c.kind === 't' && now === 'after' && c.at) { off(s); let l = done.get(e.at); if (!l) done.set(e.at, l = []); l.push([e.code, c.name, c.to]); }
  }
  // It ran its course: the rules have no hold on it any more, but it can still be asked about.
  function off(s) { const l = running.get(s.effect[S].at); if (l) { const k = l.indexOf(s); if (k >= 0) l.splice(k, 1); if (!l.length) running.delete(s.effect[S].at); } s.css.at = false; }

  // Whether it is before or after its stretch and stays there for now. One that is over is held at its end, so there the timeline itself is looked at.
  const restOf = s => {
    if (s.wait || s.start === null || !(s.rate > 0)) return '';
    const at = timeOf(s), p = farOf(s).phase; if (at === null || p === 'active' || (p === 'after' && !((at - s.start) * s.rate > endOf(s) + 1e-6))) return '';
    return `${p} ${stateOf(s)} ${s.gone}`;
  };
  // One that is paused, or that is over and holds its end, stays as it was at the last frame, until somebody does something to it (`put`).
  const stands = s => s.stood !== null && s.stood[0] === s.hold && s.stood[1] === s.rate && s.stood[2] === s.start && !s.wait && s.next === null && s.clock && !s.clock[S].line && time >= s.stood[3] && s.stood[4] === lively;
  let lively = true;
  const isOver = s => s.start !== null && s.rate > 0 && s.fin.over && (!s.css || s.was === 'after') && stateOf(s) === 'finished';
  // A frame: the time goes on, and what happened by then is told, the oldest first.
  function step(t) {
    time = t; tick(); more = false; settle(true);
    const moves = lively = n.motion(); if (!moves) for (const s of live) if (!s.wait && !lineOf(s)) hurry(s);
    bundle = new Map();
    try { for (const s of [...live]) {
      if (stands(s)) continue;
      // Before and after its stretch scrolling changes nothing of it.
      if (only && s.rests && lineOf(s) && s.rests === restOf(s)) continue;
      if (glide(s)) continue;
      if (!s.wait) ends(s, false, false); if (s.css && s.effect) tell(s, false); put(s); if (stateOf(s) === 'finished' && !lineOf(s) && (!s.effect || farOf(s).p === null) && (s.css?.kind === 'a' || (!s.wait && !s.css?.at))) live.delete(s);
      if (lineOf(s)) s.rests = restOf(s); else if (s.hold !== null && !s.wait && (s.start === null ? moves : isOver(s))) s.stood = [s.hold, s.rate, s.start, time, moves];
    } } finally { const l = bundle; bundle = null; for (const [, x] of l) send(...x); }
    replace();
    if (done.size && running.size === 0) { done = new Map(); tidy(); }
    n.jobs();
    const l = queue; queue = [];
    l.map((x, i) => [x, i]).sort((a, b) => a[0][0] - b[0][0] || order(a[0][1], b[0][1]) || a[0][2] - b[0][2] || a[1] - b[1]).forEach(([x]) => x[3]());
  }
  // Once more at the end of a frame, when a layout since moved what something goes by. What was scrolled meanwhile waits for the next.
  function again() { if ((!lines.length && !anyLost()) || n.lineMark(true) === mark || n.lineMark(false, 2) !== slid) return; tick(); settle(true); for (const s of live) if (lineOf(s)) put(s); more = true; }
  // One that stays where it ended is let go of when a later one does the same all over.
  function replace() {
    if (!crowded) return;
    for (const [, l] of spots) for (const at of l) {
      if (!at || at.all.size < 2) continue;
      const over = new Set(), all = [...at.all].sort(order).reverse(); let some = false;
      for (const s of all) { if (stateOf(s) !== 'finished' || s.css?.at || !s.clock || lineOf(s)) continue; const names = [...tracksOf(s.effect[S]).keys()]; if (!s.stays && names.length && names.every(k => over.has(k))) { s.gone = some = true; at.all.delete(s); live.delete(s); queue.push([time, s, 0, () => fire(s.me, 'remove', { currentTime: nowOf(s), timelineTime: time }, kinds.AnimationPlaybackEvent)]); } for (const k of names) over.add(k); }
      if (some) send(all[0].effect[S].at, all[0].effect[S].code, at);
    }
  }
  // Those that were started since get their time.
  // What scrolls is measured once per frame, so what goes by it sets off in one.
  function settle(frame) { let some = false; const later = []; while (starting.length) { const l = starting; starting = []; for (const s of l) if (s.wait) { if (!frame && lineOf(s)) { later.push(s); continue; } aim(s); begin(s); put(s); some = true; } } starting = later; return some; }
  // When there is something to do again: 0 for the next frame, -1 for never.
  function due() {
    if (more || queue.length || starting.length || (lines.length && n.lineMark(true) !== mark && (rounds < 10 || n.lineMark(false, 1) !== why))) return 0;
    let next = -1; const at = t => { next = next < 0 ? t : Math.min(next, t); };
    for (const s of live) {
      if (s.wait || !s.effect || (s.rests && lineOf(s)) || stands(s)) continue;
      const t = s.effect[S].t, c = farOf(s), now = nowOf(s), long = c.long;
      if (s.css && s.was !== c.phase && now !== null) return 0;
      if (s.still || stateOf(s) !== 'running' || s.rate === 0 || lineOf(s)) continue;
      if (c.phase === 'active') return 0;
      const goal = s.rate > 0 ? (c.phase === 'before' ? Math.max(0, t.delay) : c.end) : c.phase === 'after' ? Math.max(0, t.delay + long) : 0;
      if (goal !== Infinity) at(time + (goal - now) / s.rate);
    }
    return next;
  }

  // ── what CSS asks for ──

  // By element: the transitions that are on their way, and the animations of rules.
  const running = new Map(), acting = new Map();
  const transit = (el, code, name) => running.get(el)?.find(s => s.effect[S].code === code && s.css.name === name);
  function tidy() {
    const held = [], who = [];
    for (const [el, l] of running) for (const s of l) { held.push(s.css.from, s.css.to, s.css.back); who.push(el, s.effect[S].code); }
    for (const [, l] of done) for (const x of l) held.push(x[2]);
    for (const [el, l] of acting) l.forEach((x, code) => { if (x && x.length) who.push(el, code); });
    n.keepOnly(held, who);
  }
  const SHOWN = { offset: 'offset-distance', mask: 'mask-position', 'text-stroke': '-webkit-text-fill-color', markers: 'marker-start', 'grid-lines': 'grid-row-start', counters: 'counter-increment' };
  function go(el, code, name, from, to, back, far, long, delay, ease) {
    const e = new KeyframeEffect(null, null, { duration: long, delay, easing: ease, fill: 'backwards' });
    e[S].at = el; e[S].code = code; e[S].css = true;
    const frame = (far, v) => ({ at: far, far, ease: 'linear', join: 'replace', says: [[name, typeof v === 'string' ? v.slice(name.length + 1) : v]] });
    e[S].frames = [frame(0, from), frame(1, to)];
    const s = new CSSTransition(KEY, e, name)[S]; Object.assign(s.css, { at: true, from, to, back, far, shown: SHOWN[name] });
    if (!running.has(el)) running.set(el, []); running.get(el).push(s);
    play(s, true);
  }
  const stop = s => { cancel(s); off(s); };
  function turn([, el, code, name, met, was, now, to]) {
    // What an animation holds does not change by what is under it.
    for (const s of spots.get(el)?.[code]?.all ?? []) if (rank(s) > 0 && farOf(s).p !== null && tracksOf(s.effect[S]).has(name)) return;
    let r = transit(el, code, name); if (r && stateOf(r) === 'finished') { tell(r, false); r = undefined; }
    const m = n.runsOn(el, code, name), can = m && Math.max(m[0], 0) + m[1] > 0 && (met || m[3]);
    if (r) {
      const p = farOf(r).p ?? 0;
      if (now === null) now = `${name}:${n.customBetween(name, r.css.from.slice(name.length + 1), r.css.to.slice(name.length + 1), p)}`;
      const back = n.sameHeld(r.css.back, to, name), here = n.sameHeld(now, to, name), { to: end, far } = r.css;
      if (!can || here) { stop(r); return; }
      stop(r);
      if (back) { const f = Math.min(1, Math.abs(p * far + 1 - far)); go(el, code, name, now, to, end, f, Math.max(m[0], 0) * f, m[1] < 0 ? m[1] * f : m[1], m[2]); }
      else go(el, code, name, now, to, now, 1, Math.max(m[0], 0), m[1], m[2]);
    } else if (can && !done.get(el)?.some(x => x[0] === code && x[1] === name && n.sameHeld(x[2], to, name))) go(el, code, name, was, to, was, 1, Math.max(m[0], 0), m[1], m[2]);
  }
  // The animations of the browser itself, for view transitions. A group goes to where the element is by then (`goal`).
  const groupAt = (name, last) => { const l = n.swapWas(name, last); return l && [['transform', l[0]], ['width', l[1]], ['height', l[2]], ...l[3] === 'none' ? [] : [['backdrop-filter', l[3]]]]; };
  function ownFrames(name, ease) {
    const m = /^-ua-(?:view-transition-(fade-out|fade-in|group-anim-(.*))|mix-blend-mode-plus-lighter)$/s.exec(name); if (!m) return null;
    const at = (far, ...says) => ({ at: far, far, ease, join: 'auto', says });
    if (!m[1]) return [at(0, ['mix-blend-mode', 'plus-lighter']), at(1, ['mix-blend-mode', 'plus-lighter'])];
    if (m[1] === 'fade-out') return [at(1, ['opacity', '0'])]; if (m[1] === 'fade-in') return [at(0, ['opacity', '0'])];
    const was = groupAt(m[2], false); return was && [at(0, ...was), { ...at(1), goal: m[2] }];
  }
  function framesOf(name, ease) {
    const all = n.keyframes(name); if (!all) return ownFrames(name, ease);
    const by = new Map();
    for (const [far, span, ...l] of all) { const key = span ? `${span} ${far}` : far; if (!by.has(key)) by.set(key, { at: span ? { name: span, pct: far * 100 } : far, far: span ? null : far, ease, join: 'auto', says: [] }); const f = by.get(key); for (let i = 0; i < l.length; i += 2) { if (l[i] === 'animation-timing-function') f.ease = n.easeText(l[i + 1]) ?? f.ease; else if (l[i] === 'animation-composition') f.join = JOINS.includes(l[i + 1]) ? l[i + 1] : 'auto'; else if (partsOf(l[i]).length) { f.says = f.says.filter(x => x[0] !== l[i]); f.says.push([l[i], l[i + 1]]); } } }
    const l = [...by.values()]; return [...l.filter(f => f.far !== null).sort((a, b) => a.far - b.far), ...l.filter(f => f.far === null)];
  }
  function act(el, code, again) {
    let all = acting.get(el); if (!all) acting.set(el, all = []);
    const had = all[code] ?? [], left = new Set(had), out = [];
    const want = n.motions(el, code);
    for (let i = want.length - 1; i >= 0; i--) {
      const [name, ease, direction, fill, state, join, word, first, last, long, iterations, delay] = want[i], duration = long >= 0 ? long : word === 'auto' || word === 'none' ? 0 : 'auto';
      let s = [...left].findLast(x => x.css.name === name); if (s) left.delete(s);
      const t = { ...TIMES, duration, iterations, delay, direction, fill };
      if (!s) {
        const frames = framesOf(name, ease); if (!frames) continue;
        const e = new KeyframeEffect(null, null, { composite: join }); Object.assign(e[S], { at: el, code, css: true, frames, t, usual: ease });
        s = new CSSAnimation(KEY, e, name)[S]; Object.assign(s.css, { at: true, state, ease, word, lined: false, lost: false }); s.first = first; s.last1 = last; if (word !== 'auto') { const t = ruled(s); s.clock = t ?? null; s.css.lost = t === undefined || (t === null && word !== 'none'); } s.make = true; aim(s);
      } else {
        const e = s.effect && s.effect[S];
        if (e && e.css) { for (const k of Object.keys(t)) if (!e.own.has(k)) e.t[k] = t[k]; if (!e.own.has('composite')) e.composite = join; if ((again || s.css.ease !== ease) && !e.own.has('frames')) { const f = framesOf(name, ease); if (!f) { left.add(s); continue; } e.frames = f; e.usual = ease; e.tracks = null; } touched(e); }
        s.css.ease = ease;
        if (s.css.word !== word) { s.css.word = word; rewire(s); }
        if ((s.first !== first && !s.effect?.[S].own.has('rangeStart')) || (s.last1 !== last && !s.effect?.[S].own.has('rangeEnd'))) { if (!s.effect?.[S].own.has('rangeStart')) s.first = first; if (!s.effect?.[S].own.has('rangeEnd')) s.last1 = last; reach(s); }
        if (s.css.state !== state) { s.css.state = state; if (state === 'paused') pause(s); else if (stateOf(s) === 'paused') play(s, false); }
      }
      out.unshift(s);
    }
    for (const s of left) { cancel(s); s.css.at = false; }
    // They count in the order of their names in the list.
    for (const s of out) { if (s.make) { s.make = false; s.nth = ++serial; if (s.css.state === 'paused') pause(s); else play(s, true); } }
    if (out.some((s, i) => i && s.nth < out[i - 1].nth)) { const l = out.map(s => s.nth).sort((a, b) => a - b); out.forEach((s, i) => { s.nth = l[i]; }); for (const s of out) put(s); }
    all[code] = out; if (all.every(l => !l || !l.length)) acting.delete(el);
  }
  // It goes by another part of the way now.
  function reach(s, name) { if (name && s.effect) s.effect[S].own.add(name); if (!lineOf(s)) return; aim(s); s.prev = null; ends(s, false, false); wake(s); put(s); }
  // What `due_moves` saw become another one on the page.
  function moved(rows) {
    calm(); slow = new Map();
    for (const row of rows) try {
      const [what, el, code] = row;
      if (what === 0) { for (const s of [...running.get(el) ?? []]) if (s.effect[S].code === code) stop(s); const l = acting.get(el); if (l && l[code]) { for (const s of l[code]) { if (stateOf(s) === 'finished' && s.was === 'after') drop(s); else cancel(s); s.css.at = false; } l[code] = []; if (l.every(x => !x || !x.length)) acting.delete(el); } if (code === 0) done.delete(el); }
      else if (what === 1) { for (const s of [...running.get(el) ?? []]) if (s.effect[S].code === code && !n.runsOn(el, code, s.css.name)) stop(s); const l = done.get(el); if (l) done.set(el, l.filter(x => x[0] !== code || n.runsOn(el, code, x[1]))); }
      else if (what === 2) turn(row);
      else act(el, code, row[3]);
    } catch (e) { complain(e); }
    const l = slow; slow = null;
    for (const x of l.values()) send(...x);
    tidy();
  }

  function list(at, o) {
    const inside = o?.subtree, p = o?.pseudoElement, part = isPart(p), code = part || p === undefined || p === null ? -1 : pseudoOf(p), out = [], top = document.documentElement;
    for (const s of live) {
      const e = s.effect && s.effect[S]; if (!e || !e.at || s.gone) continue;
      const st = stateOf(s), lines = lineOf(s) || (s.css?.at && s.css.word && s.css.word !== 'auto'); if (st === 'idle' || (!lines && ((st === 'finished' && farOf(s).p === null) || (st !== 'finished' && farOf(s).phase === 'after' && farOf(s).p === null)))) continue;
      if (swapped(e.at)) { if (part ? at !== top || swapNode(p) !== e.at : at !== document && !(at === top && inside && code < 0)) continue; out.push(s); continue; }
      if (part) continue;
      if (at.nodeType === 9 || at.nodeType === 11 ? !(n.here(e.at) && e.at.getRootNode() === at) : inside ? !at.contains(e.at) : e.at !== at || e.code !== Math.max(code, 0)) continue;
      if (inside && code >= 0 && e.code !== code) continue;
      out.push(s);
    }
    const place = (a, b) => { const x = a.effect[S], y = b.effect[S]; if (rank(a) !== rank(b) || rank(a) === 2 || x.at === y.at) return rank(a) - rank(b) || (x.at === y.at ? x.code - y.code : 0) || (rank(a) === 0 && a.start === b.start ? (a.css.name < b.css.name ? -1 : 1) : a.nth - b.nth); if (swapped(x.at) !== swapped(y.at)) return swapped(x.at) ? 1 : -1; return x.at.compareDocumentPosition(y.at) & 4 ? -1 : 1; };
    return out.sort(place).map(s => s.me);
  }
  function animate(el, frames, o) {
    calm();
    const e = new KeyframeEffect(el, frames, o), a = new Animation(e, typeof o === 'object' && o && o.timeline !== undefined ? o.timeline : clock);
    if (typeof o === 'object' && o) { if (o.id !== undefined) a.id = o.id; if (o.rangeStart !== undefined) a.rangeStart = o.rangeStart; if (o.rangeEnd !== undefined) a.rangeEnd = o.rangeEnd; }
    play(a[S], true); return a;
  }
  // Whether anything still moves in a view transition, or stands still halfway.
  const swapping = () => { for (const s of live) { const e = s.effect && s.effect[S]; if (e && e.at && swapped(e.at) && (s.wait || ['running', 'paused'].includes(stateOf(s)))) return true; } return queue.some(x => { const e = x[1].effect && x[1].effect[S]; return e && e.at && swapped(e.at); }); };
  return { swapping, classes, clock, animate, list, moved, step, again, settle, calm, due, get time() { return time; } };
}
