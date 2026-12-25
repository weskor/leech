// ── values with a unit ──

// The numbers among the typed values of CSS, as a timeline that goes by scrolling gives and takes them: with a unit, and sums of those. `attributeStyleMap` and the like are not there.
let units = null;
const inUnits = () => units ??= makeUnits();
for (const k of 'CSSStyleValue CSSNumericValue CSSUnitValue CSSMathValue CSSMathSum CSSMathProduct CSSMathMin CSSMathMax CSSMathNegate CSSMathInvert CSSMathClamp CSSNumericArray'.split(' ')) define(G, k, { get() { return inUnits().classes[k]; }, set(value) { define(G, k, { value, writable: true, configurable: true }); }, configurable: true });
for (const [k, u] of 'number percent em ex ch ic rem lh rlh vw vh vi vb vmin vmax svw svh lvw lvh dvw dvh cqw cqh cqi cqb cqmin cqmax cm mm Q in pt pc px deg grad rad turn s ms Hz kHz dpi dpcm dppx fr'.split(' ').map(k => [k, k])) define(CSS, k, { value(v) { return inUnits().made(+v, u.toLowerCase()); }, writable: true, enumerable: true, configurable: true });

// later: G define make refuse listed tagged n bad
function makeUnits() {
  const KEY = {}, SIZES = { px: ['length', 1], in: ['length', 96], cm: ['length', 96 / 2.54], mm: ['length', 96 / 25.4], q: ['length', 96 / 101.6], pt: ['length', 4 / 3], pc: ['length', 16], ms: ['time', 1], s: ['time', 1000], deg: ['angle', 1], grad: ['angle', 0.9], rad: ['angle', 180 / Math.PI], turn: ['angle', 360], hz: ['frequency', 1], khz: ['frequency', 1000], dppx: ['resolution', 96], dpi: ['resolution', 1], dpcm: ['resolution', 2.54] };
  const kindOf = u => SIZES[u]?.[0] ?? (u === 'number' ? null : u === 'percent' ? 'percent' : u === 'fr' ? 'flex' : 'length');
  class CSSStyleValue { constructor(key) { if (key !== KEY) refuse('Illegal constructor'); } }
  class CSSNumericValue extends CSSStyleValue {
    add(...l) { return summed([this, ...l.map(from)], false); }
    sub(...l) { return summed([this, ...l.map(x => minus(from(x)))], false); }
    mul(...l) { return times([this, ...l.map(from)]); }
    div(...l) { return times([this, ...l.map(x => { x = from(x); if (x instanceof CSSUnitValue && x.unit === 'number') { if (x.value === 0) throw new RangeError('nothing is divided by 0'); return made(1 / x.value, 'number'); } return x instanceof CSSMathInvert ? x.value : new CSSMathInvert(x); })]); }
    min(...l) { return least([this, ...l.map(from)], Math.min, CSSMathMin); }
    max(...l) { return least([this, ...l.map(from)], Math.max, CSSMathMax); }
    equals(...l) { return l.map(from).every(x => same(this, x)); }
    to(unit) {
      unit = String(unit).toLowerCase(); if (!UNIT.test(unit)) bad(`\`${unit}\` is no unit`, 'SyntaxError');
      const l = parts(this); if (l.length === 1 && l[0].unit === unit) return made(l[0].value, unit);
      const b = SIZES[unit]; let sum = 0; for (const x of l) { const a = SIZES[x.unit]; if (!a || !b || a[0] !== b[0]) refuse(`\`${x.unit}\` cannot become \`${unit}\``); sum += x.value * a[1] / b[1]; } return made(sum, unit);
    }
    toSum(...units) {
      const l = parts(this); if (!units.length) return new CSSMathSum(...l.sort((a, b) => a.unit < b.unit ? -1 : 1));
      const out = units.map(u => { u = String(u).toLowerCase(); if (!UNIT.test(u)) bad(`\`${u}\` is no unit`, 'SyntaxError'); let sum = 0; for (let i = l.length; i--;) { const a = SIZES[l[i].unit], b = SIZES[u]; if (l[i].unit === u) sum += l.splice(i, 1)[0].value; else if (a && b && a[0] === b[0]) sum += l.splice(i, 1)[0].value * a[1] / b[1]; } return made(sum, u); });
      if (l.length) refuse('something is left over'); return new CSSMathSum(...out);
    }
    type() { return typeOf(this); }
    static parse(text) { const x = parsed(String(text)); if (!x) bad(`\`${text}\` is no number`, 'SyntaxError'); return x; }
  }
  const UNIT = /^(number|percent|em|r?ex|r?cap|r?ch|r?ic|rem|r?lh|[sld]?v([whib]|min|max)|cq([whib]|min|max)|cm|mm|q|in|pt|pc|px|deg|grad|rad|turn|m?s|k?hz|dp(i|cm|px)|fr)$/;
  const digits = v => String(+v.toFixed(6)), short = u => u === 'percent' ? '%' : u === 'number' ? '' : u;
  class CSSUnitValue extends CSSNumericValue {
    #v; #unit;
    constructor(v, unit) { super(KEY); v = +v; unit = String(unit).toLowerCase(); if (!Number.isFinite(v) || !UNIT.test(unit)) refuse(`\`${unit}\` is no unit`); this.#v = v; this.#unit = unit; }
    get value() { return this.#v; } set value(v) { v = +v; if (!Number.isFinite(v)) refuse('a value is a number'); this.#v = v; }
    get unit() { return this.#unit; }
    toString() { return digits(this.#v) + short(this.#unit); }
  }
  class CSSNumericArray { #l; constructor(key, l) { if (key !== KEY) refuse('Illegal constructor'); this.#l = l; l.forEach((x, i) => define(this, i, { value: x, enumerable: true })); } get length() { return this.#l.length; } [Symbol.iterator]() { return this.#l[Symbol.iterator](); } entries() { return this.#l.entries(); } keys() { return this.#l.keys(); } values() { return this.#l.values(); } forEach(f, me) { this.#l.forEach((x, i) => f.call(me, x, i, this)); } }
  class CSSMathValue extends CSSNumericValue { get operator() { return OPS.get(this.constructor); } toString() { const t = written(this); return /^(calc|min|max|clamp)\(/.test(t) ? t : `calc(${t.replace(/^\((.*)\)$/s, '$1')})`; } }
  const several = check => class extends CSSMathValue { #l; constructor(...l) { super(KEY); if (!l.length) bad('it takes something', 'SyntaxError'); l = l.map(from); if (check) alike(l); this.#l = new CSSNumericArray(KEY, l); } get values() { return this.#l; } };
  const single = () => class extends CSSMathValue { #v; constructor(v) { super(KEY); this.#v = from(v); } get value() { return this.#v; } };
  class CSSMathSum extends several(true) {} class CSSMathProduct extends several(false) {} class CSSMathMin extends several(true) {} class CSSMathMax extends several(true) {}
  class CSSMathNegate extends single() {} class CSSMathInvert extends single() {}
  class CSSMathClamp extends CSSMathValue { #l; constructor(a, b, c) { super(KEY); this.#l = [a, b, c].map(from); alike(this.#l); } get lower() { return this.#l[0]; } get value() { return this.#l[1]; } get upper() { return this.#l[2]; } }
  const OPS = new Map([[CSSMathSum, 'sum'], [CSSMathProduct, 'product'], [CSSMathMin, 'min'], [CSSMathMax, 'max'], [CSSMathNegate, 'negate'], [CSSMathInvert, 'invert'], [CSSMathClamp, 'clamp']]);
  const made = (v, u) => new CSSUnitValue(v, u), from = x => x instanceof CSSNumericValue ? x : typeof x === 'number' ? made(x, 'number') : refuse('that is no number with a unit');
  const inside = x => x instanceof CSSMathNegate || x instanceof CSSMathInvert ? [x.value] : x instanceof CSSMathClamp ? [x.lower, x.value, x.upper] : x instanceof CSSUnitValue ? [] : [...x.values];
  function written(x) {
    if (x instanceof CSSUnitValue) return String(x);
    const l = inside(x).map(written);
    if (x instanceof CSSMathSum) return `(${l.reduce((a, b, i) => { const y = inside(x)[i]; return y instanceof CSSMathNegate ? `${a} - ${written(y.value)}` : `${a} + ${b}`; })})`;
    if (x instanceof CSSMathProduct) return `(${l.reduce((a, b, i) => { const y = inside(x)[i]; return y instanceof CSSMathInvert ? `${a} / ${written(y.value)}` : `${a} * ${b}`; })})`;
    return x instanceof CSSMathNegate ? `(-1 * ${l[0]})` : x instanceof CSSMathInvert ? `(1 / ${l[0]})` : `${x.operator}(${l.map(t => t.replace(/^\((.*)\)$/s, '$1')).join(', ')})`;
  }
  // What it measures, as powers: a length times a length has 2.
  function typeOf(x) {
    if (x instanceof CSSUnitValue) { const k = kindOf(x.unit); return k ? { [k]: 1 } : {}; }
    const l = inside(x).map(typeOf);
    if (x instanceof CSSMathInvert) return Object.fromEntries(Object.entries(l[0]).map(([k, v]) => [k, -v]));
    if (!(x instanceof CSSMathProduct)) return joined(l) ?? refuse('those cannot go together');
    const out = {}; for (const t of l) for (const k of Object.keys(t)) { out[k] = (out[k] ?? 0) + t[k]; if (!out[k]) delete out[k]; } return out;
  }
  // Percentages go with anything that is no plain number.
  function joined(l) { let out = l[0]; for (const t of l) { const a = Object.keys(out), b = Object.keys(t); if (JSON.stringify(out) === JSON.stringify(t)) continue; if (a.length !== 1 || b.length !== 1 || out[a[0]] !== t[b[0]]) return null; if (a[0] === 'percent') out = { ...t, percentHint: b[0] }; else if (b[0] !== 'percent' && a[0] !== b[0]) return null; } return out; }
  const alike = l => { if (!joined(l.map(typeOf))) refuse('those cannot go together'); };
  const minus = x => x instanceof CSSUnitValue ? made(-x.value, x.unit) : x instanceof CSSMathNegate ? x.value : new CSSMathNegate(x);
  function summed(l) { l = l.flatMap(x => x instanceof CSSMathSum ? inside(x) : [x]); return l.every(x => x instanceof CSSUnitValue && x.unit === l[0].unit) ? made(l.reduce((a, x) => a + x.value, 0), l[0].unit) : new CSSMathSum(...l); }
  function times(l) { l = l.flatMap(x => x instanceof CSSMathProduct ? inside(x) : [x]); const u = l.filter(x => !(x instanceof CSSUnitValue && x.unit === 'number')); return u.length < 2 && l.every(x => x instanceof CSSUnitValue) ? made(l.reduce((a, x) => a * x.value, 1), u[0]?.unit ?? 'number') : new CSSMathProduct(...l); }
  function least(l, by, Kind) { l = l.flatMap(x => x instanceof Kind ? inside(x) : [x]); return l.every(x => x instanceof CSSUnitValue && x.unit === l[0].unit) ? made(by(...l.map(x => x.value)), l[0].unit) : new Kind(...l); }
  const same = (a, b) => a.constructor === b.constructor && (a instanceof CSSUnitValue ? a.unit === b.unit && a.value === b.value : inside(a).length === inside(b).length && inside(a).every((x, i) => same(x, inside(b)[i])));
  // One value per unit that is in it. A product or a limit of more than one unit has none.
  function parts(x) {
    const by = new Map(), put = (v, u) => by.set(u, (by.get(u) ?? 0) + v);
    if (x instanceof CSSUnitValue) put(x.value, x.unit);
    else if (x instanceof CSSMathSum) for (const y of inside(x)) for (const z of parts(y)) put(z.value, z.unit);
    else if (x instanceof CSSMathNegate) for (const z of parts(x.value)) put(-z.value, z.unit);
    else {
      const l = inside(x).map(y => { const p = parts(y); if (p.length !== 1) refuse('it has more than one unit in it'); return p[0]; }), u = l.filter(y => y.unit !== 'number');
      if (x instanceof CSSMathInvert ? u.length : x instanceof CSSMathProduct ? u.length > 1 : l.some(y => y.unit !== l[0].unit)) refuse('it has more than one unit in it');
      const v = l.map(y => y.value); put(x instanceof CSSMathInvert ? 1 / v[0] : x instanceof CSSMathProduct ? v.reduce((a, b) => a * b, 1) : x instanceof CSSMathMin ? Math.min(...v) : x instanceof CSSMathMax ? Math.max(...v) : Math.max(v[0], Math.min(v[1], v[2])), (u[0] ?? l[0]).unit);
    }
    return [...by].map(([u, v]) => made(v, u));
  }
  function parsed(text) {
    const l = text.trim().match(/[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?(?:%|[a-z]+)?|[a-z]+\(|[(),*\/+-]|\s+|[^]/gi) ?? []; let i = 0, deep = 0;
    const blank = () => { let some = false; while (/^\s/.test(l[i] ?? '')) { i++; some = true; } return some; };
    const unit = () => { const m = /^([-+]?[\d.]+(?:e[-+]?\d+)?)(%|[a-z]+)?$/i.exec(l[i] ?? ''); if (!m || !UNIT.test((m[2] ?? '').replace('%', 'percent').toLowerCase() || 'number')) return null; i++; return made(+m[1], m[2] === '%' ? 'percent' : m[2] ?? 'number'); };
    const close = x => { blank(); return x && l[i] === ')' ? (i++, x) : null; };
    function one() {
      if (++deep > 100) return null;
      blank(); const t = (l[i] ?? '').toLowerCase();
      if (t === '(' || t === 'calc(') { i++; return close(sum()); }
      if (t === 'min(' || t === 'max(' || t === 'clamp(') { i++; const all = []; do { const x = sum(); if (!x) return null; all.push(x); blank(); } while (l[i] === ',' && ++i); if (l[i] !== ')' || (t === 'clamp(' && all.length !== 3)) return null; i++; return t === 'clamp(' ? new CSSMathClamp(...all) : t === 'min(' ? new CSSMathMin(...all) : new CSSMathMax(...all); }
      return unit();
    }
    function product() { const all = [one()]; for (; all.at(-1);) { const at = i; blank(); if (l[i] !== '*' && l[i] !== '/') { i = at; break; } const by = l[i++] === '/', x = one(); all.push(x && by ? new CSSMathInvert(x) : x); } return all.at(-1) && (all.length > 1 ? new CSSMathProduct(...all) : all[0]); }
    function sum() { const all = [product()]; for (; all.at(-1);) { const at = i, some = blank(); if (!some || (l[i] !== '+' && l[i] !== '-')) { i = at; break; } const less = l[i++] === '-'; if (!blank()) return null; const x = product(); all.push(x && less ? new CSSMathNegate(x) : x); } return all.at(-1) && (all.length > 1 ? new CSSMathSum(...all) : all[0]); }
    const whole = /^(calc|min|max|clamp)\($/i.test(l[0] ?? ''), x = whole ? one() : unit(); blank();
    return x && i === l.length ? (whole && /^calc/i.test(l[0]) && x instanceof CSSUnitValue ? new CSSMathSum(x) : x) : null;
  }
  for (const k of ['parse', 'parseAll']) if (!Object.hasOwn(CSSStyleValue, k)) define(CSSStyleValue, k, { value() { n.missing(`\`CSSStyleValue.${k}\``); refuse(`\`${k}\` is not supported`); }, writable: true, configurable: true });
  const classes = { CSSStyleValue, CSSNumericValue, CSSUnitValue, CSSMathValue, CSSMathSum, CSSMathProduct, CSSMathMin, CSSMathMax, CSSMathNegate, CSSMathInvert, CSSMathClamp, CSSNumericArray };
  for (const k of Object.keys(classes)) tagged(listed(classes[k]), k);
  return { classes, made, percent: v => made(v, 'percent') };
}
