// ── animations in drawings ──

// When each of them runs is settled here, by the clock of its outermost `<svg>`; what that comes to is worked out in `sway.blood`.
let smil = null;
const SWINGS = Symbol();
const inSmil = () => smil ??= makeSmil();
// For what scripts ask of a drawing. Without motion the page stands as they all leave it (`smil.blood`), and there is nothing to set.
const smilOn = () => { const mark = n.actsMark(); if (mark) inSmil().look(mark); return n.motion(); };
const topDrawing = el => { let at = el.localName === 'svg' ? el : el.ownerSVGElement; while (at?.ownerSVGElement) at = at.ownerSVGElement; return at; };
// later: n G kind kinds fire later isHeard toHear topDrawing SVGElement SWINGS
function makeSmil() {
  kind('TimeEvent', 'Event', { view: null, detail: 0 });
  // All times are whole millionths of a second. What goes on for ever ends at `EVER`.
  const EVER = Infinity, FAR = 1e15, acts = new Map(), lines = new Map(), groups = new Map(), dirty = new Set();
  let mark = 0, next = -1, eager = false, deep = 0;

  // ── what is written ──
  const UNITS = { h: 3600e6, min: 60e6, s: 1e6, ms: 1e3 };
  // What is further away than can be counted never comes.
  const far = t => t < FAR ? Math.round(t) : null;
  const clock = s => {
    let m = /^(?:(\d+):)?([0-5]\d):([0-5]\d(?:\.\d+)?)$/.exec(s = s.trim());
    if (m) return far((((m[1] ?? 0) * 60 + +m[2]) * 60 + +m[3]) * 1e6);
    m = /^\+?(\d+\.?\d*|\.\d+)\s*(h|min|s|ms)?$/.exec(s); return m ? far(m[1] * UNITS[m[2] ?? 's']) : null;
  };
  const plain = s => s.replace(/\\(.)/g, '$1');
  // One time of a `begin` or `end`: a moment, or what it waits for.
  function condition(t, list) {
    if (t === 'indefinite') return { list, open: true };
    const at = /^-/.test(t) ? clock(t.slice(1)) : clock(t);
    if (at !== null) return { list, at: t[0] === '-' ? -at : at };
    let off = 0; const m = /^(.*?[^\s+-])\s*([+-])\s*([\d:.]+\s*(?:h|min|s|ms)?)$/.exec(t);
    if (m) { off = clock(m[3]); if (off === null) return null; if (m[2] === '-') off = -off; t = m[1]; }
    if (/^accessKey\(/i.test(t)) { n.missing('an animation in a drawing that a key starts or ends (`accessKey`)'); return null; }
    let dot = t.length; while (--dot >= 0) if (t[dot] === '.' && t[dot - 1] !== '\\') break;
    const ref = dot < 0 ? null : plain(t.slice(0, dot)), name = plain(t.slice(dot + 1)), many = /^repeat\((\d+)\)$/.exec(name);
    if (ref === '' || !name || /\s/.test(name)) return null;
    if (ref !== null && (name === 'begin' || name === 'end')) return { list, ref, edge: name, off };
    if (many) return +many[1] ? { list, ref, edge: 'repeat', nth: +many[1], off } : null;
    return { list, ref, event: name, off };
  }
  const word = (a, name) => (a.el.getAttribute(name) ?? '').trim();
  function read(a) {
    const count = word(a, 'repeatCount'), long = word(a, 'repeatDur'), dur = clock(word(a, 'dur'));
    a.dur = dur > 0 ? dur : EVER;
    const many = count === 'indefinite' ? EVER : +count > 0 && +count < EVER ? +count : null, whole = long === 'indefinite' ? EVER : clock(long) || null;
    a.natural = many === null && whole === null ? a.dur : Math.min(many === null ? EVER : a.dur * many, whole ?? EVER);
    if (a.natural < EVER) a.natural = Math.round(a.natural);
    a.min = clock(word(a, 'min')) || 0; a.max = clock(word(a, 'max')) || EVER; if (a.min > a.max) { a.min = 0; a.max = EVER; }
    a.restart = word(a, 'restart') || 'always'; a.freeze = word(a, 'fill') === 'freeze'; a.ending = a.el.hasAttribute('end');
    const tag = a.el.localName; let name = word(a, 'attributeName').replace(/^xlink:/, '');
    if (tag === 'animateMotion') name = ' motion'; else if (tag === 'animateTransform' && !/^(gradient|pattern)Transform$/.test(name)) name = 'transform';
    a.name = name;
    // What is written there takes the place of what was; what came by an event or a script stays.
    for (const c of a.conds) drop(a, c);
    a.conds = [];
    for (const list of ['begins', 'ends']) {
      a[list] = a[list].filter(x => x.by);
      const s = a.el.getAttribute(list.slice(0, -1));
      if (s === null) { if (list === 'begins') a.begins.push({ t: 0 }); continue; }
      for (const t of s.split(';')) { const c = t.trim() && condition(t.trim(), list); if (!c) continue; if (c.at !== undefined) a[list].push({ t: c.at }); else a.conds.push(c); }
    }
    a.open = a.conds.some(c => c.list === 'ends' && (c.open || c.event));
  }
  // Lets go of what one of these waits for.
  function drop(a, c) {
    if (c.base) { c.base.deps = c.base.deps.filter(d => d.c !== c); a[c.list] = a[c.list].filter(x => x.c !== c); c.base = null; }
    if (c.on) { c.on.removeEventListener(c.event, c.f); c.on = null; }
  }
  // Finds what it waits for, also when that came later or has another name now.
  function link(a) {
    const root = n.root(a.el, false), find = id => root.getElementById?.(id) ?? null;
    const h = a.el.getAttribute('href') ?? a.el.getAttribute('xlink:href'), up = a.el.parentNode;
    const to = h ? (h[0] === '#' ? find(h.slice(1)) : null) : up?.nodeType === 1 ? up : null;
    aim(a, to instanceof SVGElement && a.name ? to : null);
    for (const c of a.conds) {
      if (c.open) continue;
      const on = c.ref === null ? c.event ? a.target : null : find(c.ref);
      if (c.event) {
        if (c.on === on) continue;
        drop(a, c); c.on = on;
        if (on) { toHear(c.event); c.f ??= () => { if (acts.has(a.el)) add(a, c.list, now(a.line) + c.off, true); }; on.addEventListener(c.event, c.f); }
      } else {
        const base = (on && acts.get(on)) ?? null;
        if (c.base === base) continue;
        drop(a, c); c.base = base;
        if (base) { base.deps.push({ a, c }); if (base.last) tellOne(base, base.last, false, a, c); if (base.now) tellOne(base, base.now, false, a, c); }
      }
    }
  }
  function aim(a, to) {
    if (a.target === to && a.key === a.name) return;
    if (a.target) { const g = groups.get(a.target)?.get(a.key); g.delete(a); dirty.add(g); }
    a.target = to; a.key = a.name;
    if (!to) return;
    if (!groups.has(to)) groups.set(to, new Map());
    const all = groups.get(to); if (!all.has(a.key)) { const g = new Set(); g.to = to; g.name = a.key; all.set(a.key, g); }
    all.get(a.key).add(a); dirty.add(all.get(a.key));
  }

  // ── when it runs ──
  const after = (l, t, past) => { let out = EVER; for (const x of l) if (x.t < out && (past ? x.t > t : x.t >= t)) out = x.t; return out; };
  // Where an interval that starts at `b` ends; `null` when only times before that are left.
  function endOf(a, b) {
    let t = EVER;
    if (a.ends.length) { t = after(a.ends, b, true); if (t === EVER && a.ending && !a.open && !a.conds.some(c => c.list === 'ends' && c.edge && !a.ends.some(x => x.c === c))) return null; }
    const e = b + Math.max(Math.min(a.natural, t - b, a.max), Math.min(a.min, EVER));
    return a.restart === 'always' ? Math.min(e, after(a.begins, b, true)) : e;
  }
  function resolve(a) {
    if (a.last && a.restart === 'never') return null;
    let from = a.last ? a.last.e : -EVER, past = !!a.last && a.last.b === a.last.e;
    for (let k = 0; k < 5000; k++) {
      const b = after(a.begins, from, past); if (b === EVER) return null;
      const e = endOf(a, b); if (e === null) return null;
      // One that is over before the drawing starts never was.
      if (a.last || e > 0) return { b, e };
      from = e; past = e <= b;
    }
    return null;
  }
  // Tells those that wait for this one when an interval of it begins and ends, or that there is none after all.
  let told = [];
  const tell = (a, iv, gone) => { for (const d of a.deps.slice()) tellOne(a, iv, gone, d.a, d.c); };
  function tellOne(a, iv, gone, to, c) {
    const l = to[c.list], k = l.findIndex(x => x.iv === iv && x.c === c);
    const t = (gone ? EVER : c.edge === 'begin' ? iv.b : c.edge === 'end' ? iv.e : a.dur * c.nth < iv.e - iv.b ? iv.b + a.dur * c.nth : EVER) + c.off;
    if (t === EVER) { if (k < 0) return; l.splice(k, 1); } else if (k < 0) { l.push({ t, iv, c }); if (l.length > 60) prune(to, c.list); } else if (l[k].t === t) return; else l[k].t = t;
    told.push(to);
  }
  // Two that start each other for ever leave more and more behind.
  function prune(a, list) { const old = a.last; if (old) a[list] = a[list].filter(x => !x.iv || x.t >= old.b); }
  function settle() {
    if (deep) return;
    deep = 1;
    let left = 2000;
    while (told.length) { const a = told.shift(); if (--left < 0) { told = []; n.missing('that animations in a drawing go on setting each other off'); break; } renew(a); }
    deep = 0;
  }
  const change = (a, iv) => { if (iv.b === a.now.b && iv.e === a.now.e) return; a.now.b = iv.b; a.now.e = iv.e; tell(a, a.now); };
  // Its times changed.
  function renew(a) {
    if (!a.line || !acts.has(a.el)) return;
    a.line.next = -EVER;
    if (a.on) { change(a, { b: a.now.b, e: Math.max(endOf(a, a.now.b) ?? EVER, a.line.t) }); return; }
    const iv = resolve(a), was = a.now;
    if (was && iv) change(a, iv); else if (was) { a.now = null; tell(a, was, true); } else if (iv) { a.now = iv; tell(a, iv); }
  }
  function add(a, list, t, by) {
    // What does not run cannot be ended.
    if (list === 'ends' && !a.on) return;
    a[list].push({ t, by }); told.push(a); settle();
  }
  const touch = a => { if (a.target) dirty.add(groups.get(a.target).get(a.key)); };
  const say = (a, type, detail = 0) => { if (isHeard(type)) later(() => fire(a.el, type, { view: G, detail }, kinds.TimeEvent)); };
  // With a `min` it can run on after all there is to play.
  const spare = a => a.natural < a.now.e - a.now.b;
  const edge = a => !a.now ? EVER : a.on ? Math.min(a.now.e, a.round, spare(a) && !a.spent ? a.now.b + a.natural : EVER) : a.now.b;
  const rounds = a => { const at = a.line.t - a.now.b; a.nth = Math.max(Math.floor(at / a.dur), 0) || 0; a.round = eager && a.dur < EVER ? a.now.b + (a.nth + 1) * a.dur : EVER; };
  function cross(a, quiet) {
    if (!a.on) { a.on = true; a.spent = false; a.held = null; if (!quiet) say(a, 'beginEvent'); rounds(a); touch(a); return; }
    if (a.now.e <= a.line.t) {
      const iv = a.last = a.now; a.on = false; a.now = null; a.held = a.freeze ? iv : null;
      if (!quiet) say(a, 'endEvent');
      touch(a); told.push(a); settle(); return;
    }
    if (spare(a) && !a.spent && a.now.b + a.natural <= a.line.t) { a.spent = true; a.round = EVER; touch(a); return; }
    a.nth++; a.round = a.now.b + (a.nth + 1) * a.dur; if (!quiet) say(a, 'repeatEvent', a.nth);
  }
  function advance(line, to, quiet) {
    let left = 20000;
    for (;;) {
      let t = EVER;
      for (const a of line.acts) t = Math.min(t, edge(a));
      if (t > to || t === EVER) { line.next = t; break; }
      if (--left < 0) { n.missing('more than 20,000 starts and ends of the animations in a drawing at once'); line.next = EVER; break; }
      line.t = Math.max(t, line.t);
      for (const a of [...line.acts]) if (edge(a) <= line.t) cross(a, quiet);
    }
    line.t = Math.max(to, line.t);
  }
  // Sets the clock of a drawing. Who starts or ends in between is not told, as nobody was there.
  function seek(line, to) {
    const was = [...line.acts].map(a => [a, a.on ? a.now.b : null]);
    if (to < line.t) {
      line.t = 0;
      for (const a of line.acts) { a.on = false; a.now = a.last = a.held = null; for (const l of ['begins', 'ends']) a[l] = a[l].filter(x => !x.iv || !line.acts.has(x.c.base)); touch(a); }
      for (const a of line.acts) told.push(a);
      settle();
    }
    advance(line, to, true);
    for (const [a, b] of was) { const at = a.on ? a.now.b : null; if (at === b) continue; if (b !== null) say(a, 'endEvent'); if (at !== null) say(a, 'beginEvent'); }
  }

  // ── clocks ──
  const now = line => !line.on ? 0 : line.paused ? line.at : Math.max(Math.round((n.clock() - line.from) * 1000), line.t);
  const set = line => n.swingLine(line.svg, line.from, line.at, line.paused);
  function lineOf(svg) { let l = svg[SWINGS]; if (!l) { l = svg[SWINGS] = { svg, from: 0, at: 0, paused: false, on: false, t: 0, next: -EVER, acts: new Set() }; } lines.set(svg, l); return l; }
  function start(line) {
    line.on = true; line.from = n.clock() - line.at / 1000; set(line);
    for (const a of line.acts) told.push(a);
    settle();
    if (line.at > 0) seek(line, line.at); else advance(line, 0, false);
  }

  // ── what is there ──
  // Looks again at what is on the page, when something of it changed.
  function look(to) {
    if (to === mark) return;
    mark = to;
    const all = to ? n.acts() : [], has = new Set(all);
    for (const [el, a] of acts) if (!has.has(el)) { for (const c of a.conds) drop(a, c); for (const d of a.deps) { d.c.base = null; d.a[d.c.list] = d.a[d.c.list].filter(x => x.c !== d.c); told.push(d.a); } aim(a, null); a.line.acts.delete(a); acts.delete(el); if (!a.line.acts.size && !a.line.svg.isConnected) lines.delete(a.line.svg); }
    const fresh = [];
    let k = 0;
    for (const el of all) {
      const svg = topDrawing(el); if (!svg) continue;
      let a = acts.get(el), said = n.actText(el);
      if (!a) { a = { el, line: null, target: null, key: '', name: '', begins: [], ends: [], conds: [], deps: [], now: null, last: null, held: null, on: false, round: EVER, nth: 0, said: null }; acts.set(el, a); }
      a.order = k++;
      const line = lineOf(svg);
      if (a.line !== line) { a.line?.acts.delete(a); a.line = line; line.acts.add(a); }
      if (a.said !== said) { a.said = said; read(a); fresh.push(a); touch(a); }
    }
    for (const a of acts.values()) link(a);
    // Those that wait for others come after them.
    for (const a of fresh) if (a.line.on) told.push(a);
    settle();
  }
  // Hands over what works on what.
  function give() {
    for (const g of dirty) {
      const l = [];
      for (const a of g) { const iv = a.on ? a.spent && !a.freeze ? null : a.now : a.held; if (iv) l.push([a, iv.b, a.on && !a.spent ? -1 : Math.min(iv.e - iv.b, a.natural)]); }
      l.sort((x, y) => x[1] - y[1] || x[0].order - y[0].order);
      if (l.length || g.given) n.swing(g.to, g.name, l.map(x => x[0].el), l.map(x => x[0].line.svg), l.flatMap(x => [x[1], x[0].dur === EVER ? -1 : x[0].dur, x[2]]));
      g.given = l.length > 0;
      if (!g.size) { const all = groups.get(g.to); all.delete(g.name); if (!all.size) groups.delete(g.to); }
    }
    dirty.clear();
  }
  const wakes = () => { if (!eager && isHeard('repeatEvent')) { eager = true; for (const a of acts.values()) if (a.on) { rounds(a); a.line.next = -EVER; } } };
  const actOf = el => acts.get(el) ?? null;
  return {
    look,
    due() {
      if (!acts.size && !dirty.size) return -1;
      if (dirty.size || n.swingWakes()) return 0;
      let at = next;
      for (const l of lines.values()) { if (!l.on && l.acts.size) return 0; if (!l.on || l.next === EVER) continue; if (l.paused) { if (l.next <= l.at) return 0; continue; } const t = l.next < 0 ? 0 : l.from + l.next / 1000; at = at < 0 ? t : Math.min(at, t); }
      return at;
    },
    step(t0) {
      if (!acts.size && !dirty.size) return;
      wakes();
      for (const l of [...lines.values()]) {
        if (!l.on) { if (l.acts.size) start(l); }
        if (!l.on) continue;
        // It may be held up behind something that no frame came by.
        if (l.paused) { if (l.next <= l.at) advance(l, l.at, false); continue; }
        const to = Math.max(Math.round((t0 - l.from) * 1000), l.t);
        if (t0 >= l.from + l.next / 1000) advance(l, Math.max(to, l.next), false); else l.t = to;
      }
      give(); next = n.swung(t0);
    },
    // ── for scripts ──
    time(svg) { const l = lineOf(svg); return (l.on ? now(l) : l.at) / 1e6; },
    hold(svg, yes) { const l = lineOf(svg); if (l.paused === yes) return; if (yes) { if (l.on) l.at = now(l); } else l.from = n.clock() - l.at / 1000; l.paused = yes; set(l); next = 0; },
    held: svg => lineOf(svg).paused,
    set(svg, t) { const l = lineOf(svg), to = Math.min(Math.max(Math.round(t * 1e6), 0), FAR); l.at = to; if (!l.on) return; l.from = n.clock() - to / 1000; set(l); wakes(); seek(l, to); give(); n.swingStale(n.clock()); next = 0; },
    add(el, list, off) { const a = actOf(el); if (a) { add(a, list, now(a.line) + (off === undefined ? 0 : Math.round(off * 1e6)), true); next = 0; } },
    starts: el => { const a = actOf(el); return a?.now ? a.now.b / 1e6 : null; },
    round: el => { const a = actOf(el), t = clock(el.getAttribute('dur') ?? ''); return (a ? a.dur : t > 0 ? t : EVER) / 1e6; },
  };
}
