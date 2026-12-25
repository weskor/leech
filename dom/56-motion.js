// ── motion ──

// Transitions, animations and `Element.animate` all are an `Animation` with a `KeyframeEffect`, as the standard has it. The time is that of the last frame. What moves on an element goes to
// `n.moveSet` as steps between two ends, and the cascade works out what lies between them (`moves.blood`). All but these lines is read when a page first moves something.
kind('AnimationPlaybackEvent', 'Event', { currentTime: null, timelineTime: null });
let motion = null;
const inMotion = () => motion ??= makeMotion();
const MOTIONS = 'Animation CSSAnimation CSSTransition AnimationEffect KeyframeEffect AnimationTimeline DocumentTimeline'.split(' ');
for (const k of MOTIONS) define(G, k, { get() { return inMotion().classes[k]; }, set(value) { define(G, k, { value, writable: true, configurable: true }); }, configurable: true });
// All that moves on the page, or on one element and what is in it.
function motionsOf(at, o) { n.settleMoves(); return motion ? motion.list(at, o) : []; }

// later: n G define make refuse bad hidden tagged listed handlers fire later kinds kebab camel complain EventTarget DOMException Element CSS
function makeMotion() {
  const S = hidden('moves'), KEY = {}, PSEUDO = ['', '::before', '::after', '::marker', '::backdrop'];
  let time = n.clock(), serial = 0, queue = [], starting = [];
  // Those that do something or still may, the lists of elements that something moves on, and transitions that came where they were going.
  const live = new Set(), spots = new Map(); let done = new Map();
  const parts = new Map(), partsOf = k => { let l = parts.get(k); if (!l) parts.set(k, l = n.parts(k)); return l; };
  const wrongState = text => bad(text, 'InvalidStateError');

  // ── how far something is ──

  const lasts = t => { const d = t.duration === 'auto' ? 0 : t.duration; return d === 0 || t.iterations === 0 ? 0 : d * t.iterations; };
  const endOf = s => { const t = s.effect && s.effect[S].t; return t ? Math.max(0, t.delay + lasts(t) + t.endDelay) : 0; };
  const nowOf = s => s.hold !== null ? s.hold : s.start === null || !s.clock ? null : (time - s.start) * s.rate;
  const speed = s => s.next ?? s.rate;
  function stateOf(s) {
    const at = nowOf(s);
    if (at === null && s.start === null && !s.wait) return 'idle';
    if (s.wait === 'pause' || (s.start === null && s.wait !== 'play')) return 'paused';
    return at !== null && ((speed(s) > 0 && at >= endOf(s)) || (speed(s) < 0 && at <= 0)) ? 'finished' : 'running';
  }
  // The phase it is in and how far it is in it: `p` from 0 to 1, or null when it does nothing.
  function computed(t, at, back) {
    const d = t.duration === 'auto' ? 0 : t.duration, long = lasts(t), end = Math.max(0, t.delay + long + t.endDelay), a = Math.max(Math.min(t.delay, end), 0), b = Math.max(Math.min(t.delay + long, end), 0);
    const out = { phase: 'idle', p: null, nth: null, active: null, end, long };
    if (at === null) return out;
    out.phase = at < a || (back && at === a) ? 'before' : at > b || (!back && at === b) ? 'after' : 'active';
    const fill = t.fill === 'auto' ? 'none' : t.fill;
    const x = out.phase === 'before' ? (fill === 'backwards' || fill === 'both' ? Math.max(at - t.delay, 0) : null) : out.phase === 'active' ? at - t.delay : fill === 'forwards' || fill === 'both' ? Math.max(Math.min(at - t.delay, long), 0) : null;
    out.active = x;
    if (x === null) return out;
    const far = (d === 0 ? (out.phase === 'before' ? 0 : t.iterations) : x / d) + t.iterationStart;
    let one = far === Infinity ? t.iterationStart % 1 : far % 1;
    if (one === 0 && out.phase !== 'before' && x === long && t.iterations !== 0) one = 1;
    const nth = out.nth = out.phase === 'after' && t.iterations === Infinity ? Infinity : one === 1 ? Math.floor(far) - 1 : Math.floor(far);
    const turned = t.direction === 'reverse' || (t.direction !== 'normal' && (nth === Infinity ? t.direction === 'alternate-reverse' : (nth + (t.direction === 'alternate-reverse' ? 1 : 0)) % 2 === 1));
    // Steps that would be taken right here were not taken yet.
    out.left = (out.phase === 'before' && !turned) || (out.phase === 'after' && turned);
    out.p = n.ease(t.easing, turned ? 1 - one : one, out.left);
    return out;
  }
  const farOf = s => s.effect ? computed(s.effect[S].t, nowOf(s), speed(s) < 0) : { phase: 'idle', p: null, nth: null, active: null, end: 0, long: 0 };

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
    const offset = x => { if (x === null || x === undefined) return null; x = +x; if (!Number.isFinite(x)) refuse('an offset is a number'); return x; };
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
    for (const x of out) { if (x.at !== null) { if (x.at < last || x.at < 0 || x.at > 1) refuse('offsets go up, from 0 to 1'); last = x.at; } x.ease = easing(x.ease); x.says = x.says.filter(([k, v]) => k.startsWith('--') || CSS.supports(k, v)); }
    return placed(out);
  }
  // Those without a place of their own stand evenly between the others.
  function placed(l) {
    l.forEach(x => { x.far = x.at; });
    if (l.length && l.at(-1).far === null) l.at(-1).far = 1;
    if (l.length > 1 && l[0].far === null) l[0].far = 0;
    for (let i = 0; i < l.length;) { let j = i + 1; while (j < l.length && l[j].far === null) j++; if (j < l.length) for (let k = i + 1; k < j; k++) l[k].far = l[i].far + (l[j].far - l[i].far) * (k - i) / (j - i); i = j; }
    return l;
  }
  // By longhand, in order: how far, what, how it eases to the next, how it goes with what is there.
  function tracksOf(e) {
    if (e.tracks) return e.tracks;
    const out = new Map();
    for (const f of e.frames) {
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
      if (p >= 1 && l.at(-2)[0] === 1) { const z = l.at(-1); out.push([name, z[1], over(z[3]), z[1], over(z[3]), 0, firm]); continue; }
      while (i + 2 < l.length && (l[i + 1][0] <= p || l[i + 1][0] === 0) && l[i + 1][0] < 1) i++;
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
    if (o.duration !== undefined) { if (typeof o.duration === 'string') { if (o.duration !== 'auto') refuse(`\`${o.duration}\` is no duration`); t.duration = 'auto'; } else if (typeof o.duration === 'object' && o.duration !== null) { n.missing('a duration that is no number'); t.duration = 'auto'; } else real('duration', true); }
    if (o.fill !== undefined) t.fill = oneOf(o.fill, ['none', 'forwards', 'backwards', 'both', 'auto'], 'fill');
    if (o.direction !== undefined) t.direction = oneOf(o.direction, ['normal', 'reverse', 'alternate', 'alternate-reverse'], 'direction');
    if (o.easing !== undefined) t.easing = easing(o.easing);
    return t;
  }

  class AnimationEffect {
    constructor(key) { if (key !== KEY) refuse('Illegal constructor'); }
    getTiming() { return { ...this[S].t }; }
    getComputedTiming() {
      const e = this[S], s = e.by && e.by[S], at = s ? nowOf(s) : null, c = computed(e.t, at, !!s && speed(s) < 0);
      return { ...e.t, duration: e.t.duration === 'auto' ? 0 : e.t.duration, fill: e.t.fill === 'auto' ? 'none' : e.t.fill, activeDuration: c.long, endTime: c.end, localTime: at, progress: c.p, currentIteration: c.nth };
    }
    updateTiming(o) { const e = this[S]; e.t = timed(typeof o === 'object' ? o : undefined, e.t); if (e.css && o) for (const k of Object.keys(TIMES)) if (o[k] !== undefined) e.own.add(k); touched(e); }
  }
  const targetOf = (at, p) => { if (at === null || at === undefined) return null; if (!(at instanceof Element)) refuse('what moves is an element'); return at; };
  const pseudoOf = p => { if (p === null || p === undefined) return 0; p = String(p); if (p === ':before' || p === ':after') p = ':' + p; const k = PSEUDO.indexOf(p); if (k > 0) return k; if (!/^::[\w-]+(\(.*\))?$/.test(p)) bad(`\`${p}\` is no pseudo-element`, 'SyntaxError'); n.missing(`animations on \`${p}\``); return -1; };
  class KeyframeEffect extends AnimationEffect {
    constructor(target, frames, o) {
      super(KEY);
      if (target instanceof KeyframeEffect) { const e = target[S]; this[S] = { ...e, t: { ...e.t }, by: null, own: new Set(), css: null }; return; }
      const s = typeof o === 'object' && o !== null ? o : {};
      this[S] = { at: targetOf(target), code: 0, frames: [], tracks: null, t: timed(o, TIMES), composite: s.composite === undefined ? 'replace' : oneOf(s.composite, JOINS, 'way to put it together'), pile: s.iterationComposite === undefined ? 'replace' : oneOf(s.iterationComposite, ['replace', 'accumulate'], 'way to put rounds together'), by: null, own: new Set(), css: null };
      if (s.pseudoElement != null) this[S].code = pseudoOf(s.pseudoElement);
      if (this[S].pile === 'accumulate') n.missing('`iterationComposite: accumulate`');
      this[S].frames = readFrames(frames);
    }
    get target() { return this[S].at; } set target(v) { const e = this[S]; v = targetOf(v); leave(e); e.at = v; touched(e); }
    get pseudoElement() { return this[S].code ? PSEUDO[this[S].code] ?? null : null; } set pseudoElement(v) { const e = this[S], k = pseudoOf(v); leave(e); e.code = k; touched(e); }
    get composite() { return this[S].composite; } set composite(v) { const e = this[S]; v = String(v); if (!JOINS.includes(v)) return; e.composite = v; e.own.add('composite'); touched(e); }
    get iterationComposite() { return this[S].pile; } set iterationComposite(v) { v = String(v); if (v === 'accumulate') n.missing('`iterationComposite: accumulate`'); if (v === 'replace' || v === 'accumulate') this[S].pile = v; }
    getKeyframes() { n.settleMoves(); const e = this[S]; return e.frames.map(f => { const o = { offset: f.at, computedOffset: f.far, easing: f.ease, composite: f.join }; for (const [k, v] of f.says) o[said(k)] = typeof v === 'number' ? n.heldWord(v, k) : v; return o; }); }
    setKeyframes(v) { const e = this[S]; e.frames = readFrames(v); e.tracks = null; e.own.add('frames'); touched(e); }
  }
  // Something about it was changed by a script.
  function touched(e) { const s = e.by && e.by[S]; if (s) { ends(s, false, false); wake(s); put(s); } }
  function leave(e) { const s = e.by && e.by[S]; if (s) drop(s); }

  class AnimationTimeline { constructor(key) { if (key !== KEY) refuse('Illegal constructor'); } get currentTime() { calm(); return time - (this[S] ?? 0); } }
  class DocumentTimeline extends AnimationTimeline { constructor(o) { super(KEY); const v = +(o?.originTime ?? 0); if (!Number.isFinite(v)) refuse('`originTime` is a number'); this[S] = v; } }
  const clock = new DocumentTimeline();
  // While nothing moves there are no frames, and the time is that of the page.
  function calm() { if (live.size === 0 && queue.length === 0) time = n.clock(); }

  // ── animations ──

  const promise = () => { let ok, no; const p = new Promise((a, b) => { ok = a; no = b; }); p.catch(() => {}); return { p, ok, no, over: false }; };
  const keep = s => { if (!s.over) { s.over = true; } };
  function apply(s) { if (s.next !== null) { s.rate = s.next; s.next = null; } }
  // What follows from its time: whether it is at its end, and stays there.
  function ends(s, jumped, sync) {
    const free = jumped ? nowOf(s) : s.start === null || !s.clock ? null : (time - s.start) * s.rate, end = endOf(s);
    if (free !== null && s.start !== null && !s.wait) {
      if (s.rate > 0 && free >= end) s.hold = jumped ? free : s.prev === null ? end : Math.max(s.prev, end);
      else if (s.rate < 0 && free <= 0) s.hold = jumped ? free : s.prev === null ? 0 : Math.min(s.prev, 0);
      else if (s.rate !== 0) { if (jumped && s.hold !== null) s.start = time - s.hold / s.rate; s.hold = null; }
    }
    s.prev = nowOf(s);
    if (stateOf(s) === 'finished') {
      if (!s.fin.over) { if (sync) finishNow(s); else if (!s.asked) { s.asked = true; queueMicrotask(() => { s.asked = false; if (stateOf(s) === 'finished' && !s.fin.over) finishNow(s); }); } }
    } else if (s.fin.over) s.fin = promise();
  }
  function finishNow(s) { if (s.fin.over) return; s.fin.over = true; s.fin.ok(s.me); if (s.clock) queue.push([s.start === null ? time : Math.min(time, s.rate === 0 ? time : s.start + (s.rate > 0 ? endOf(s) : 0) / s.rate), s, 0, () => fire(s.me, 'finish', { currentTime: nowOf(s), timelineTime: time }, kinds.AnimationPlaybackEvent)]); }
  // A step that waited for the next frame is taken.
  function begin(s) {
    if (s.wait === 'play') {
      if (s.hold !== null) { apply(s); if (s.rate === 0) s.start = time; else { s.start = time - s.hold / s.rate; s.hold = null; } }
      else if (s.start !== null && s.next !== null) { const at = (time - s.start) * s.rate; apply(s); if (s.rate === 0) { s.hold = at; s.start = time; } else s.start = time - at / s.rate; }
    } else { const at = nowOf(s); if (s.start !== null && s.hold === null) s.hold = at; apply(s); s.start = null; }
    s.wait = null; s.ready.over = true; s.ready.ok(s.me);
    if (!n.motion()) hurry(s);
    ends(s, false, false);
  }
  // Without motion it is at its end at once.
  function hurry(s) { if (s.start === null || s.rate === 0 || s.still || s.hold !== null) return; const e = endOf(s); if (e === Infinity) s.still = true; else { s.start = time - e / Math.abs(s.rate); if (s.rate < 0) s.start = time; } }
  function wake(s) { if (s.wait || stateOf(s) !== 'idle') live.add(s); }
  function play(s, rewind) {
    const was = s.wait, r = speed(s), at = nowOf(s), end = endOf(s); let seek = null;
    if (rewind) { if (r >= 0 && (at === null || at < 0 || at >= end)) seek = 0; else if (r < 0 && (at === null || at <= 0 || at > end)) { if (end === Infinity) wrongState('it has no end to start from'); seek = end; } }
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
    if (at === null) { if (speed(s) >= 0) s.hold = 0; else { if (endOf(s) === Infinity) wrongState('it has no end to start from'); s.hold = endOf(s); } }
    if (!s.wait) s.ready = promise();
    s.wait = 'pause'; live.add(s); if (s.clock) starting.push(s);
    ends(s, false, false); put(s);
  }
  function cancel(s) {
    if (stateOf(s) !== 'idle') {
      if (s.wait) { s.wait = null; apply(s); s.ready.no(new DOMException('it was cancelled', 'AbortError')); s.ready = promise(); s.ready.over = true; s.ready.ok(s.me); }
      s.fin.no(new DOMException('it was cancelled', 'AbortError')); s.fin = promise();
      const at = time; queue.push([-1, s, 1, () => fire(s.me, 'cancel', { currentTime: null, timelineTime: at }, kinds.AnimationPlaybackEvent)]);
    }
    if (s.css) tell(s, true);
    s.hold = s.start = null; s.prev = null;
    drop(s);
  }
  function setNow(s, v) {
    if (s.hold !== null || s.start === null || !s.clock || s.rate === 0) s.hold = v; else s.start = time - v / s.rate;
    if (!s.clock) s.start = null;
    s.prev = null;
  }
  const settled = s => { s.wait = null; if (!s.ready.over) { s.ready.over = true; s.ready.ok(s.me); } };
  function seek(s, v) {
    if (v === null) { if (nowOf(s) !== null) refuse('the time cannot be taken away'); return; }
    if (typeof v === 'object') n.missing('a time that is no number');
    v = +v; if (!Number.isFinite(v)) refuse('a time is a number');
    setNow(s, v);
    if (s.wait === 'pause') { s.hold = v; apply(s); s.start = null; settled(s); }
    ends(s, true, false); wake(s); put(s);
  }
  // `getComputedStyle` and the like bring CSS up to date first, so what a script asks an animation of CSS does too.
  const fresh = me => { const s = me[S]; if (s.css) n.settleMoves(); return s; };

  class Animation extends EventTarget {
    constructor(effect = null, line = clock) {
      super();
      if (effect !== null && !(effect instanceof AnimationEffect)) refuse('an `Animation` takes an effect');
      if (line !== null && !(line instanceof AnimationTimeline)) refuse('that is no timeline');
      calm();
      this[S] = { me: this, id: '', effect: null, clock: line, hold: null, start: null, rate: 1, next: null, wait: null, prev: null, ready: promise(), fin: promise(), asked: false, nth: ++serial, css: null, was: 'idle', wasNth: 0, still: false, gone: false, stays: false };
      settled(this[S]); if (effect) this.effect = effect;
    }
    get id() { return this[S].id; } set id(v) { this[S].id = String(v); }
    get effect() { return this[S].effect; }
    set effect(v) { const s = this[S]; if (v === s.effect) return; if (v !== null && !(v instanceof AnimationEffect)) refuse('that is no effect'); if (s.effect) { if (s.css?.kind === 't' && s.css.at) off(s); drop(s); s.effect[S].by = null; } if (v && v[S].by) v[S].by.effect = null; s.effect = v; if (v) v[S].by = this; ends(s, false, false); wake(s); put(s); }
    get timeline() { return this[S].clock; }
    set timeline(v) { const s = this[S]; if (v === s.clock) return; if (v !== null && !(v instanceof AnimationTimeline)) refuse('that is no timeline'); calm(); s.clock = v; if (s.start !== null) s.hold = null; if (v && s.wait) starting.push(s); ends(s, false, false); wake(s); put(s); }
    get startTime() { return fresh(this).start; }
    set startTime(v) { const s = fresh(this); if (v !== null) { v = +v; if (!Number.isFinite(v)) refuse('a time is a number'); } calm(); const at = nowOf(s); apply(s); s.start = v; if (v !== null) { if (s.rate !== 0) s.hold = null; } else s.hold = at; s.prev = null; if (s.wait) settled(s); ends(s, true, false); wake(s); put(s); }
    get currentTime() { const s = fresh(this); if (!s.wait) calm(); return nowOf(s); } set currentTime(v) { const s = fresh(this); calm(); seek(s, v); }
    get playbackRate() { return this[S].rate; }
    set playbackRate(v) { const s = this[S]; v = +v; if (!Number.isFinite(v)) refuse('a rate is a number'); s.next = null; const at = nowOf(s); s.rate = v; if (at !== null) seek(s, at); }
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
      if (s.start === null && s.clock) s.start = time - to / s.rate;
      if (s.wait && s.start !== null) { if (s.wait === 'pause') s.hold = null; settled(s); }
      wake(s); ends(s, true, true); put(s);
    }
    reverse() { const s = fresh(this); if (!s.clock) wrongState('it has no timeline'); calm(); const had = s.next; s.next = 0 - speed(s); try { play(s, true); } catch (e) { s.next = had; throw e; } }
    updatePlaybackRate(v) {
      const s = fresh(this), was = stateOf(s); v = +v; if (!Number.isFinite(v)) refuse('a rate is a number'); calm();
      const free = s.start === null || !s.clock ? null : (time - s.start) * s.rate; s.next = v; if (s.wait) return;
      if (was === 'idle' || was === 'paused') apply(s); else if (was === 'finished') { if (free !== null) s.start = v === 0 ? time : time - free / v; apply(s); ends(s, false, false); put(s); } else play(s, false);
    }
    persist() { const s = this[S]; s.stays = true; if (s.gone) { s.gone = false; wake(s); put(s); } }
    commitStyles() {
      const s = fresh(this), e = s.effect && s.effect[S]; if (!e || !e.at) return;
      if (e.code || !e.at.style) bad('it has no `style`', 'NoModificationAllowedError'); if (!e.at.isConnected) wrongState('the element is not on the page');
      for (let x = e.at; x; x = x.parentElement) if (G.getComputedStyle(x).display === 'none') wrongState('the element is not shown');
      // As it is with those below it, and at its end also when it does not stay there.
      const own = computed({ ...e.t, fill: 'both' }, nowOf(s), speed(s) < 0); if (own.p === null) return;
      const at = spot(e, true), rows = [];
      for (const x of [...new Set([...at.all, s])].sort(order)) { const f = x === s ? own : farOf(x); if (f.p !== null) steps(x.effect[S], f, rank(x) === 0, rows); if (x === s) break; }
      n.moveSet(e.at, 0, rows); at.sent = null;
      const css = G.getComputedStyle(e.at), all = [...tracksOf(e).keys()].map(k => [k, css.getPropertyValue(k)]);
      send(e.at, 0, at);
      for (const [k, v] of all) if (v !== '') e.at.style.setProperty(k, v);
    }
  }
  handlers(Animation.prototype, ['finish', 'cancel', 'remove']);
  class CSSAnimation extends Animation { constructor(key, e, name) { if (key !== KEY) refuse('Illegal constructor'); super(e); this[S].css = { kind: 'a', name, held: false }; } get animationName() { return this[S].css.name; } }
  class CSSTransition extends Animation { constructor(key, e, name) { if (key !== KEY) refuse('Illegal constructor'); super(e); this[S].css = { kind: 't', name }; } get transitionProperty() { return this[S].css.name; } }
  const classes = { Animation, CSSAnimation, CSSTransition, AnimationEffect, KeyframeEffect, AnimationTimeline, DocumentTimeline };
  for (const [k, C] of Object.entries(classes)) tagged(listed(C), k);

  // ── what stands on an element ──

  const rank = s => s.css && s.css.at ? (s.css.kind === 't' ? 0 : 1) : 2;
  const order = (a, b) => rank(a) - rank(b) || a.nth - b.nth;
  function spot(e, add) { let l = spots.get(e.at); if (!l && add) spots.set(e.at, l = []); return l ? l[e.code] ??= add ? { all: new Set(), sent: '' } : undefined : undefined; }
  // Works out what an animation does now, with all others on the same element.
  function put(s) {
    const e = s.effect && s.effect[S]; if (!e || !e.at || e.code < 0) return;
    const does = live.has(s) && !s.gone && !(s.still) && !(s.css && s.css.kind === 'a' && s.css.at && !n.motion()) && farOf(s).p !== null, at = spot(e, does);
    if (!at) return;
    if (does) at.all.add(s); else at.all.delete(s);
    send(e.at, e.code, at);
  }
  // While the page is being looked at, what changes on it waits (`slow`).
  let slow = null;
  function send(el, code, at) {
    if (slow) { slow.set(at, [el, code, at]); return; }
    const rows = [];
    for (const s of [...at.all].sort(order)) { const f = farOf(s); if (f.p !== null) steps(s.effect[S], f, rank(s) === 0, rows); }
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
    const e = s.effect[S], c = s.css, at = nowOf(s), f = gone ? { phase: 'idle', long: lasts(e.t) } : computed(e.t, at, speed(s) < 0), was = s.was, t = e.t, long = f.long;
    let now = f.phase; if (c.kind === 't' && s.wait && (was === 'idle' || was === 'before') && now === 'active' && at <= Math.max(0, t.delay)) now = 'before';
    const from = Math.max(Math.min(-t.delay, long), 0), on = (type, x, when) => { const o = { bubbles: true, elapsedTime: x / 1000, pseudoElement: PSEUDO[e.code], animation: s.me }, C = c.kind === 't' ? 'TransitionEvent' : 'AnimationEvent'; o[c.kind === 't' ? 'propertyName' : 'animationName'] = c.shown ?? c.name; queue.push([when, s, 2, () => fire(e.at, type, o, kinds[C])]); };
    const place = x => s.start === null || s.rate === 0 ? time : s.start + x / s.rate, A = place(t.delay), Z = place(t.delay + long);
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

  // A frame: the time goes on, and what happened by then is told, the oldest first.
  function step(t) {
    time = t; settle();
    if (!n.motion()) for (const s of live) if (!s.wait) hurry(s);
    for (const s of [...live]) { if (!s.wait) ends(s, false, false); if (s.css && s.effect) tell(s, false); put(s); if (stateOf(s) === 'finished' && (!s.effect || farOf(s).p === null) && (s.css?.kind === 'a' || (!s.wait && !s.css?.at))) live.delete(s); }
    replace();
    if (done.size && running.size === 0) { done = new Map(); tidy(); }
    n.jobs();
    const l = queue; queue = [];
    l.map((x, i) => [x, i]).sort((a, b) => a[0][0] - b[0][0] || order(a[0][1], b[0][1]) || a[0][2] - b[0][2] || a[1] - b[1]).forEach(([x]) => x[3]());
  }
  // One that stays where it ended is let go of when a later one does the same all over.
  function replace() {
    for (const [, l] of spots) for (const at of l) {
      if (!at || at.all.size < 2) continue;
      const over = new Set(), all = [...at.all].sort(order).reverse(); let some = false;
      for (const s of all) { if (stateOf(s) !== 'finished' || s.css?.at || !s.clock) continue; const names = [...tracksOf(s.effect[S]).keys()]; if (!s.stays && names.length && names.every(k => over.has(k))) { s.gone = some = true; at.all.delete(s); live.delete(s); queue.push([time, s, 0, () => fire(s.me, 'remove', { currentTime: nowOf(s), timelineTime: time }, kinds.AnimationPlaybackEvent)]); } for (const k of names) over.add(k); }
      if (some) send(all[0].effect[S].at, all[0].effect[S].code, at);
    }
  }
  // Those that were started since get their time.
  function settle() { while (starting.length) { const l = starting; starting = []; for (const s of l) if (s.wait) { begin(s); put(s); } } }
  // When there is something to do again: 0 for the next frame, -1 for never.
  function due() {
    if (queue.length || starting.length) return 0;
    let next = -1; const at = t => { next = next < 0 ? t : Math.min(next, t); };
    for (const s of live) {
      if (s.wait || !s.effect) continue;
      const t = s.effect[S].t, c = farOf(s), now = nowOf(s), long = c.long;
      if (s.css && s.was !== c.phase && now !== null) return 0;
      if (s.still || stateOf(s) !== 'running' || s.rate === 0) continue;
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
  function framesOf(name, ease) {
    const all = n.keyframes(name); if (!all) return null;
    const by = new Map();
    for (const [far, ...l] of all) { if (!by.has(far)) by.set(far, { at: far, far, ease, join: 'auto', says: [] }); const f = by.get(far); for (let i = 0; i < l.length; i += 2) { if (l[i] === 'animation-timing-function') f.ease = n.easeText(l[i + 1]) ?? f.ease; else if (l[i] === 'animation-composition') f.join = JOINS.includes(l[i + 1]) ? l[i + 1] : 'auto'; else if (partsOf(l[i]).length) { f.says = f.says.filter(x => x[0] !== l[i]); f.says.push([l[i], l[i + 1]]); } } }
    return [...by.values()].sort((a, b) => a.far - b.far);
  }
  function act(el, code, again) {
    let all = acting.get(el); if (!all) acting.set(el, all = []);
    const had = all[code] ?? [], left = new Set(had), out = [];
    const want = n.motions(el, code).filter(x => x[6] === 'auto');
    for (let i = want.length - 1; i >= 0; i--) {
      const [name, ease, direction, fill, state, join, , duration, iterations, delay] = want[i];
      let s = [...left].findLast(x => x.css.name === name); if (s) left.delete(s);
      const t = { ...TIMES, duration, iterations, delay, direction, fill };
      if (!s) {
        const frames = framesOf(name, ease); if (!frames) continue;
        const e = new KeyframeEffect(null, null, { composite: join }); Object.assign(e[S], { at: el, code, css: true, frames, t, usual: ease });
        s = new CSSAnimation(KEY, e, name)[S]; Object.assign(s.css, { at: true, state, ease }); s.make = true;
      } else {
        const e = s.effect && s.effect[S];
        if (e && e.css) { for (const k of Object.keys(t)) if (!e.own.has(k)) e.t[k] = t[k]; if (!e.own.has('composite')) e.composite = join; if ((again || s.css.ease !== ease) && !e.own.has('frames')) { const f = framesOf(name, ease); if (!f) { left.add(s); continue; } e.frames = f; e.usual = ease; e.tracks = null; } touched(e); }
        s.css.ease = ease;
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
    const inside = o?.subtree, p = o?.pseudoElement, code = p === undefined || p === null ? -1 : pseudoOf(p), out = [];
    for (const s of live) {
      const e = s.effect && s.effect[S]; if (!e || !e.at || s.gone) continue;
      const st = stateOf(s); if (st === 'idle' || (st === 'finished' && farOf(s).p === null) || (st !== 'finished' && farOf(s).phase === 'after' && farOf(s).p === null)) continue;
      if (at.nodeType === 9 || at.nodeType === 11 ? !(e.at.isConnected && e.at.getRootNode() === at) : inside ? !at.contains(e.at) : e.at !== at || e.code !== Math.max(code, 0)) continue;
      if (inside && code >= 0 && e.code !== code) continue;
      out.push(s);
    }
    const place = (a, b) => { const x = a.effect[S], y = b.effect[S]; if (rank(a) !== rank(b) || rank(a) === 2 || x.at === y.at) return rank(a) - rank(b) || (x.at === y.at ? x.code - y.code : 0) || (rank(a) === 0 && a.start === b.start ? (a.css.name < b.css.name ? -1 : 1) : a.nth - b.nth); return x.at.compareDocumentPosition(y.at) & 4 ? -1 : 1; };
    return out.sort(place).map(s => s.me);
  }
  function animate(el, frames, o) {
    calm();
    const e = new KeyframeEffect(el, frames, o), a = new Animation(e, typeof o === 'object' && o && o.timeline !== undefined ? o.timeline : clock);
    if (typeof o === 'object' && o && o.id !== undefined) a.id = o.id;
    play(a[S], true); return a;
  }
  return { classes, clock, animate, list, moved, step, settle, calm, due, get time() { return time; } };
}
