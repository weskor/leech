// ── typed values ──

// What stands in a style as values with a type: `computedStyleMap()`, `attributeStyleMap`, `styleMap`, and the classes for words, transforms, pictures and what has a `var()` in it.
let typedKinds = null;
const inTyped = () => typedKinds ??= makeTyped();
for (const k of 'CSSKeywordValue CSSUnparsedValue CSSVariableReferenceValue CSSImageValue CSSTransformValue CSSTransformComponent CSSTranslate CSSRotate CSSScale CSSSkew CSSSkewX CSSSkewY CSSPerspective CSSMatrixComponent StylePropertyMapReadOnly StylePropertyMap'.split(' ')) define(G, k, { get() { return inTyped().classes[k]; }, set(value) { define(G, k, { value, writable: true, configurable: true }); }, configurable: true });
const MAPPED = Symbol();
const mapOf = (at, make) => at[MAPPED] ??= make();
for (const C of [HTMLElement, SVGElement, MathMLElement]) define(C.prototype, 'attributeStyleMap', { get() { return mapOf(styleOf(this), () => inTyped().written(styleOf(this))); }, enumerable: true, configurable: true });
define(CSSStyleRule.prototype, 'styleMap', { get() { return mapOf(this, () => inTyped().written(this.style)); }, enumerable: true, configurable: true });

// later: inUnits G CSS DOMMatrix DOMMatrixReadOnly define refuse listed tagged n bad cased
function makeTyped() {
  const { classes: { CSSStyleValue, CSSNumericValue, CSSUnitValue }, KEY, made, parsed } = inUnits();
  // Which property a value was read for: it fits in no other one.
  const FOR = new WeakMap(), COMMON = /^(initial|inherit|unset|revert|revert-layer)$/i, isOwn = k => k.startsWith('--');
  const PICTURES = /^(-webkit-)?(background-image|mask-image|list-style-image|border-image-source|content|cursor|shape-outside)$/;
  const LISTS = /^(-webkit-)?(background-(attachment|blend-mode|clip|image|origin|position(-[xy])?|repeat|size)|mask-(clip|composite|image|mode|origin|position|repeat|size)|(transition|animation)-[a-z]+|will-change|font-family|box-shadow|text-shadow|filter|backdrop-filter|(scroll|view)-timeline-[a-z]+|offset-rotate|grid-template-(rows|columns)|container-name|anchor-name|scroll-snap-type)$/;
  // Those that stand for more than one property, whose values have no kind of their own.
  const SHORT = /^(all|animation|background(-position)?|border(-(top|right|bottom|left|block|inline|block-start|block-end|inline-start|inline-end|width|style|color|radius|image|block-width|block-style|block-color|inline-width|inline-style|inline-color))?|column-rule|columns|container|contain-intrinsic-size|flex(-flow)?|font(-variant|-synthesis)?|gap|grid(-area|-column|-row|-template)?|(margin|padding|inset|scroll-margin|scroll-padding)(-block|-inline)?|list-style|marker|mask(-position)?|offset|outline|overflow|overscroll-behavior|place-(content|items|self)|text-(decoration|emphasis|box)|transition|(scroll|view)-timeline|animation-range)$/;
  const known = k => { k = cased(k); if (!isOwn(k) && !n.valid(k, 'inherit')) refuse(`\`${k}\` is no property`); return k; };
  // The pieces of a text between commas that stand in no bracket or quote.
  function split(t) { const out = ['']; let deep = 0, q = ''; for (let i = 0; i < t.length; i++) { const c = t[i]; if (c === '\\') { out[out.length - 1] += c + (t[++i] ?? ''); continue; } if (q) { if (c === q) q = ''; } else if (c === '"' || c === "'") q = c; else if (c === '(' || c === '[') deep++; else if (c === ')' || c === ']') deep--; else if (c === ',' && !deep) { out.push(''); continue; } out[out.length - 1] += c; } return out; }
  // Where the bracket that opens before `i` is closed.
  function shut(t, i) { let deep = 1, q = ''; for (; i < t.length; i++) { const c = t[i]; if (c === '\\') { i++; continue; } if (q) { if (c === q) q = ''; } else if (c === '"' || c === "'") q = c; else if (c === '(') deep++; else if (c === ')' && !--deep) return i; } return t.length; }
  const number = (x, what = 'a number') => { if (typeof x === 'number') x = made(x, 'number'); if (!(x instanceof CSSNumericValue)) refuse(`that is not ${what}`); return x; };
  const isOf = (x, kind) => { let t; try { t = x.type(); } catch { return false; } const l = Object.keys(t); return kind === 'number' ? l.length === 0 : l.length === 1 && t[l[0]] === 1 && (l[0] === kind || (kind === 'length' && l[0] === 'percent')); };
  const only = (x, kind) => { x = number(x); if (!isOf(x, kind)) refuse(`that is no ${kind}`); return x; };
  const isZero = x => x instanceof CSSUnitValue && x.value === 0;

  class CSSKeywordValue extends CSSStyleValue {
    #v; constructor(v) { super(KEY); this.value = v; }
    get value() { return this.#v; } set value(v) { v = String(v); if (!v) refuse('a word has letters'); this.#v = v; }
    toString() { return CSS.escape(this.#v); }
  }
  class CSSImageValue extends CSSStyleValue {}
  class CSSVariableReferenceValue {
    #v; #or; constructor(v, or = null) { if (or !== null && !(or instanceof CSSUnparsedValue)) refuse('what stands in for a variable is a `CSSUnparsedValue`'); this.variable = v; this.#or = or; }
    get variable() { return this.#v; } set variable(v) { v = String(v); if (!isOwn(v) || v.length < 3) refuse(`\`${v}\` is no variable`); this.#v = v; }
    get fallback() { return this.#or; }
    toString() { return `var(${this.#v}${this.#or ? ',' + this.#or : ''})`; }
  }
  // Lists whose items are had and set by number, and one more behind the last one.
  const LISTED = new WeakMap(), listOf = x => LISTED.get(x) ?? refuse('that is no list of values');
  function numbered(at, list, good) {
    const p = new Proxy(at, {
      get(o, k, me) { return typeof k === 'string' && /^\d+$/.test(k) ? list[k] : Reflect.get(o, k, me); },
      has(o, k) { return typeof k === 'string' && /^\d+$/.test(k) ? +k < list.length : Reflect.has(o, k); },
      set(o, k, v, me) { if (typeof k !== 'string' || !/^\d+$/.test(k)) return Reflect.set(o, k, v, me); v = good(v); if (+k > list.length) throw new RangeError('that is past the end'); list[+k] = v; return true; },
      ownKeys(o) { return [...list.keys()].map(String).concat(Reflect.ownKeys(o)); },
      getOwnPropertyDescriptor(o, k) { return typeof k === 'string' && /^\d+$/.test(k) ? +k < list.length ? { value: list[k], writable: true, enumerable: true, configurable: true } : undefined : Reflect.getOwnPropertyDescriptor(o, k); },
    });
    LISTED.set(p, list); return p;
  }
  const walks = C => { for (const k of ['entries', 'keys', 'values', 'forEach']) define(C.prototype, k, { value: k === 'forEach' ? function forEach(f, me) { listOf(this).forEach((x, i) => f.call(me, x, i, this)); } : { [k]() { return listOf(this)[k](); } }[k], writable: true, enumerable: true, configurable: true }); define(C.prototype, Symbol.iterator, { value: C.prototype.values, writable: true, configurable: true }); };
  const piece = x => x instanceof CSSVariableReferenceValue ? x : String(x);
  class CSSUnparsedValue extends CSSStyleValue {
    constructor(l) { super(KEY); return numbered(this, [...l].map(piece), piece); }
    get length() { return listOf(this).length; }
    toString() { const l = listOf(this); let out = ''; l.forEach((x, i) => { out += (i && typeof x === 'string' && typeof l[i - 1] === 'string' ? '/**/' : '') + x; }); return out; }
  }
  walks(CSSUnparsedValue);

  // ── transforms ──
  class CSSTransformComponent { #flat = true; constructor(key, flat) { if (key !== KEY) refuse('Illegal constructor'); this.#flat = flat; } get is2D() { return this.#flat; } set is2D(v) { this.#flat = !!v; } }
  const flatOnly = C => { const own = Object.getOwnPropertyDescriptor(CSSTransformComponent.prototype, 'is2D'); define(C.prototype, 'is2D', { get: own.get, set() {}, enumerable: true, configurable: true }); };
  const px = x => x.to('px').value, deg = x => x.to('deg').value, plain = x => x.to('number').value;
  class CSSTranslate extends CSSTransformComponent {
    #l; constructor(x, y, z) { super(KEY, z === undefined); if (z !== undefined && !(z instanceof CSSNumericValue && 'length' in z.type() && !('percent' in z.type()))) refuse('that is no length'); this.#l = [only(x, 'length'), only(y, 'length'), z ?? made(0, 'px')]; }
    get x() { return this.#l[0]; } set x(v) { this.#l[0] = only(v, 'length'); } get y() { return this.#l[1]; } set y(v) { this.#l[1] = only(v, 'length'); }
    get z() { return this.#l[2]; } set z(v) { v = only(v, 'length'); if ('percent' in v.type()) refuse('that is no length'); this.#l[2] = v; }
    toMatrix() { return new DOMMatrix().translate(px(this.x), px(this.y), this.is2D ? 0 : px(this.z)); }
    toString() { return this.is2D ? `translate(${this.x}, ${this.y})` : `translate3d(${this.x}, ${this.y}, ${this.z})`; }
  }
  class CSSRotate extends CSSTransformComponent {
    #l; #a; constructor(...l) { if (l.length !== 1 && l.length < 4) refuse('a rotation takes an angle, or three numbers and an angle'); super(KEY, l.length === 1); this.#l = l.length === 1 ? [0, 0, 1].map(v => made(v, 'number')) : l.slice(0, 3).map(v => only(v, 'number')); this.angle = l.length === 1 ? l[0] : l[3]; }
    get x() { return this.#l[0]; } set x(v) { this.#l[0] = only(v, 'number'); } get y() { return this.#l[1]; } set y(v) { this.#l[1] = only(v, 'number'); } get z() { return this.#l[2]; } set z(v) { this.#l[2] = only(v, 'number'); }
    get angle() { return this.#a; } set angle(v) { if (!(v instanceof CSSNumericValue)) refuse('that is no angle'); this.#a = only(v, 'angle'); }
    toMatrix() { return this.is2D ? new DOMMatrix().rotate(deg(this.#a)) : new DOMMatrix().rotateAxisAngle(plain(this.x), plain(this.y), plain(this.z), deg(this.#a)); }
    toString() { return this.is2D ? `rotate(${this.#a})` : `rotate3d(${this.x}, ${this.y}, ${this.z}, ${this.#a})`; }
  }
  class CSSScale extends CSSTransformComponent {
    #l; constructor(x, y, z) { super(KEY, z === undefined); this.#l = [only(x, 'number'), only(y, 'number'), z === undefined ? made(1, 'number') : only(z, 'number')]; }
    get x() { return this.#l[0]; } set x(v) { this.#l[0] = only(v, 'number'); } get y() { return this.#l[1]; } set y(v) { this.#l[1] = only(v, 'number'); } get z() { return this.#l[2]; } set z(v) { this.#l[2] = only(v, 'number'); }
    toMatrix() { return new DOMMatrix().scale(plain(this.x), plain(this.y), this.is2D ? 1 : plain(this.z)); }
    toString() { return !this.is2D ? `scale3d(${this.x}, ${this.y}, ${this.z})` : this.x.equals(this.y) ? `scale(${this.x})` : `scale(${this.x}, ${this.y})`; }
  }
  const slant = v => { if (!(v instanceof CSSNumericValue)) refuse('that is no angle'); return only(v, 'angle'); };
  const skewed = (a, b) => { const t = x => Math.tan(deg(x) * Math.PI / 180); return new DOMMatrix([1, b ? t(b) : 0, a ? t(a) : 0, 1, 0, 0]); };
  class CSSSkew extends CSSTransformComponent {
    #l; constructor(a, b) { super(KEY, true); this.#l = [slant(a), slant(b)]; }
    get ax() { return this.#l[0]; } set ax(v) { this.#l[0] = slant(v); } get ay() { return this.#l[1]; } set ay(v) { this.#l[1] = slant(v); }
    toMatrix() { return skewed(this.ax, this.ay); } toString() { return isZero(this.ay) ? `skew(${this.ax})` : `skew(${this.ax}, ${this.ay})`; }
  }
  class CSSSkewX extends CSSTransformComponent { #a; constructor(a) { super(KEY, true); this.#a = slant(a); } get ax() { return this.#a; } set ax(v) { this.#a = slant(v); } toMatrix() { return skewed(this.#a, null); } toString() { return `skewX(${this.#a})`; } }
  class CSSSkewY extends CSSTransformComponent { #a; constructor(a) { super(KEY, true); this.#a = slant(a); } get ay() { return this.#a; } set ay(v) { this.#a = slant(v); } toMatrix() { return skewed(null, this.#a); } toString() { return `skewY(${this.#a})`; } }
  for (const C of [CSSSkew, CSSSkewX, CSSSkewY]) flatOnly(C);
  class CSSPerspective extends CSSTransformComponent {
    #l; constructor(l) { super(KEY, false); this.length = l; }
    get length() { return this.#l; }
    set length(v) { if (typeof v === 'string') v = new CSSKeywordValue(v); if (v instanceof CSSKeywordValue) { if (v.value.toLowerCase() !== 'none') refuse('that is no length'); } else if (!(v instanceof CSSNumericValue) || !isOf(v, 'length') || 'percent' in v.type()) refuse('that is no length'); this.#l = v; }
    toMatrix() { const m = new DOMMatrix(); m.is2D; if (this.#l instanceof CSSKeywordValue) return m; m.m34 = -1 / Math.max(px(this.#l), 1); return m; }
    toString() { const l = this.#l; return `perspective(${l instanceof CSSUnitValue && l.value < 0 ? `calc(${l})` : l})`; }
  }
  flatOnly(CSSPerspective);
  class CSSMatrixComponent extends CSSTransformComponent {
    #m; constructor(m, o) { if (!(m instanceof DOMMatrixReadOnly)) refuse('that is no matrix'); super(KEY, o?.is2D ?? m.is2D); this.#m = DOMMatrix.fromMatrix(m); }
    get matrix() { return this.#m; } set matrix(m) { if (!(m instanceof DOMMatrix)) refuse('that is no matrix'); this.#m = m; }
    toMatrix() { const m = this.#m; return this.is2D ? new DOMMatrix([m.a, m.b, m.c, m.d, m.e, m.f]) : DOMMatrix.fromMatrix(m); }
    toString() { return String(this.toMatrix()); }
  }
  const part = x => { if (!(x instanceof CSSTransformComponent)) refuse('that is no part of a transform'); return x; };
  class CSSTransformValue extends CSSStyleValue {
    constructor(l) { l = [...l].map(part); if (!l.length) refuse('a transform has parts'); super(KEY); return numbered(this, l, part); }
    get length() { return listOf(this).length; } get is2D() { return listOf(this).every(x => x.is2D); }
    toMatrix() { return listOf(this).reduce((m, x) => m.multiply(x.toMatrix()), new DOMMatrix()); }
    toString() { return listOf(this).join(' '); }
  }
  walks(CSSTransformValue);

  function transformOf(text) {
    const out = []; let i = 0;
    for (; ;) {
      while (/\s/.test(text[i] ?? '')) i++;
      if (i >= text.length) break;
      const m = /^([a-z0-9]+)\(/i.exec(text.slice(i)); if (!m) return null;
      const end = shut(text, i + m[0].length), l = split(text.slice(i + m[0].length, end)).map(t => t.trim()), v = l.map(parsed), kind = m[1].toLowerCase(), zero = () => made(0, 'px'), num = x => made(x, 'number'); i = end + 1;
      const long = x => x instanceof CSSUnitValue && x.unit === 'number' && x.value === 0 ? zero() : x, turn = x => x instanceof CSSUnitValue && x.unit === 'number' && x.value === 0 ? made(0, 'deg') : x;
      try {
        if (kind === 'perspective' && /^none$/i.test(l[0])) out.push(new CSSPerspective(new CSSKeywordValue('none')));
        else if (v.some(x => !x)) return null;
        else if (kind === 'matrix' || kind === 'matrix3d') out.push(new CSSMatrixComponent(new DOMMatrix(v.map(plain))));
        else if (kind === 'translate') out.push(new CSSTranslate(long(v[0]), long(v[1] ?? zero())));
        else if (kind === 'translatex') out.push(new CSSTranslate(long(v[0]), zero())); else if (kind === 'translatey') out.push(new CSSTranslate(zero(), long(v[0]))); else if (kind === 'translatez') out.push(new CSSTranslate(zero(), zero(), long(v[0])));
        else if (kind === 'translate3d') out.push(new CSSTranslate(...v.map(long)));
        else if (kind === 'scale') out.push(new CSSScale(v[0], v[1] ?? v[0])); else if (kind === 'scalex') out.push(new CSSScale(v[0], num(1))); else if (kind === 'scaley') out.push(new CSSScale(num(1), v[0])); else if (kind === 'scalez') out.push(new CSSScale(num(1), num(1), v[0]));
        else if (kind === 'scale3d') out.push(new CSSScale(...v));
        else if (kind === 'rotate') out.push(new CSSRotate(turn(v[0]))); else if (kind === 'rotate3d') out.push(new CSSRotate(v[0], v[1], v[2], turn(v[3])));
        else if (/^rotate[xyz]$/.test(kind)) out.push(new CSSRotate(...[...'xyz'].map(c => num(kind.endsWith(c) ? 1 : 0)), turn(v[0])));
        else if (kind === 'skew') out.push(new CSSSkew(turn(v[0]), turn(v[1] ?? made(0, 'deg')))); else if (kind === 'skewx') out.push(new CSSSkewX(turn(v[0]))); else if (kind === 'skewy') out.push(new CSSSkewY(turn(v[0])));
        else if (kind === 'perspective') out.push(new CSSPerspective(long(v[0])));
        else return null;
      } catch { return null; }
    }
    return out.length ? new CSSTransformValue(out) : null;
  }

  // ── from text to a value and back ──
  function unparsed(t) {
    const out = []; let from = 0;
    for (const m of t.matchAll(/(?<![\w-])var\(/gi)) {
      if (m.index < from) continue;
      if (m.index > from) out.push(t.slice(from, m.index));
      const end = shut(t, m.index + 4), body = t.slice(m.index + 4, end), k = body.indexOf(','); from = end + 1;
      out.push(new CSSVariableReferenceValue((k < 0 ? body : body.slice(0, k)).trim(), k < 0 ? null : unparsed(body.slice(k + 1))));
    }
    if (from < t.length) out.push(t.slice(from)); return new CSSUnparsedValue(out);
  }
  const marked = (x, k) => { FOR.set(x, k); return x; };
  function valueOf(k, t) {
    if (COMMON.test(t.trim())) return new CSSKeywordValue(t.trim().toLowerCase());
    if (isOwn(k) || /(?<![\w-])(var|env|attr|if)\(/i.test(t)) return unparsed(t);
    t = t.trim(); if (SHORT.test(k)) return marked(new CSSStyleValue(KEY, t), k);
    if (k === 'transform' && !/^none$/i.test(t)) return transformOf(t) ?? marked(new CSSStyleValue(KEY, t), k);
    if (PICTURES.test(k) && t.slice(0, 4).toLowerCase() === 'url(' && shut(t, 4) === t.length - 1) return marked(new CSSImageValue(KEY, t), k);
    const x = /^[-+.\d]|^[a-z]+\(/i.test(t) ? parsed(t) : null; if (x) return x;
    // Colours are no words, but for the one that is not a colour yet.
    if (/^-?[a-z_][\w-]*$/i.test(t) && (/^(none|auto|currentcolor)$/i.test(t) || !/color$|^(fill|stroke)$/.test(k) || !n.valid('color', t))) return new CSSKeywordValue(t.toLowerCase() === 'currentcolor' ? 'currentcolor' : t);
    return marked(new CSSStyleValue(KEY, t), k);
  }
  const isList = k => LISTS.test(k), valuesOf = (k, t) => isList(k) && !/(?<![\w-])var\(/i.test(t) ? split(t).map(x => valueOf(k, x)) : [valueOf(k, t)];
  // The text for a value in this property, and a refusal when it does not go there.
  function textFor(k, v) {
    const no = () => refuse(`\`${v}\` is no value for \`${k}\``);
    if (!(v instanceof CSSStyleValue)) { v = String(v); if (isOwn(k) ? !v.trim() : !n.valid(k, v)) no(); return v; }
    const from = FOR.get(v); if (from && from !== k && !(v instanceof CSSImageValue && PICTURES.test(k))) no();
    let t = String(v);
    if (v instanceof CSSUnparsedValue || isOwn(k)) { if (!t) no(); return t; }
    if (v instanceof CSSTransformValue && k !== 'transform' || SHORT.test(k) && !from && !(v instanceof CSSKeywordValue && COMMON.test(t))) no();
    // `0` stands for a length as a text, but not as a number.
    if (v instanceof CSSUnitValue && v.unit === 'number' && v.value === 0 && !n.valid(k, '1') && !n.valid(k, '.5')) no();
    if (v instanceof CSSUnitValue && !n.valid(k, t) || v instanceof CSSUnitValue && v.unit === 'number' && !Number.isInteger(v.value) && !n.valid(k, t)) t = `calc(${t})`;
    if (!n.valid(k, t)) no(); return t;
  }
  function read(k, t, all) {
    k = known(k);
    if (t === false) refuse(`\`${k}\` is no property`);
    const l = valuesOf(k, t); if (all) return l;
    // More than one value is still one when there are no commas in it.
    return l[0];
  }
  const parse = (k, t, all) => { k = known(k); t = String(t); if (isOwn(k) ? !t : !n.valid(k, t)) refuse(`\`${t}\` is no value for \`${k}\``); return read(k, t, all); };
  define(CSSStyleValue, 'parse', { value: { parse(k, t) { if (arguments.length < 2) refuse('`parse` takes a property and a value'); return parse(k, t, false); } }.parse, writable: true, enumerable: true, configurable: true });
  define(CSSStyleValue, 'parseAll', { value: { parseAll(k, t) { if (arguments.length < 2) refuse('`parseAll` takes a property and a value'); return parse(k, t, true); } }.parseAll, writable: true, enumerable: true, configurable: true });

  // ── maps ──
  const HELD = new WeakMap(), heldIn = x => HELD.get(x) ?? refuse('that is no map of styles');
  class StylePropertyMapReadOnly {
    constructor(key) { if (key !== KEY) refuse('Illegal constructor'); }
    get(k) { const h = heldIn(this); k = known(k); const t = h.get(k); return t === '' ? undefined : read(k, t, false); }
    getAll(k) { const h = heldIn(this); k = known(k); const t = h.get(k); return t === '' ? [] : read(k, t, true); }
    has(k) { const h = heldIn(this); return h.get(known(k)) !== ''; }
    get size() { return heldIn(this).names().length; }
    *entries() { const h = heldIn(this); for (const k of ordered(h.names())) yield [k, read(k, h.get(k), true)]; }
    *keys() { yield* ordered(heldIn(this).names()); }
    *values() { for (const [, v] of this.entries()) yield v; }
    forEach(f, me) { for (const [k, v] of this.entries()) f.call(me, v, k, this); }
  }
  define(StylePropertyMapReadOnly.prototype, Symbol.iterator, { value: StylePropertyMapReadOnly.prototype.entries, writable: true, configurable: true });
  // Those of the browser, of its makers, and of the page, each by letter.
  const ordered = l => { const rank = k => isOwn(k) ? 2 : k[0] === '-' ? 1 : 0; return [...l].sort((a, b) => rank(a) - rank(b) || (a < b ? -1 : a > b ? 1 : 0)); };
  class StylePropertyMap extends StylePropertyMapReadOnly {
    set(k, ...l) {
      const h = heldIn(this); k = known(k); if (!l.length) refuse('a value is missing'); if (l.length > 1 && !isList(k)) refuse(`\`${k}\` takes one value`);
      const all = l.map(v => textFor(k, v)); if (l.length > 1 && l.some(v => v instanceof CSSUnparsedValue || /\bvar\(/i.test(v))) refuse('a `var()` stands for all of it'); h.set(k, all.join(', '));
    }
    append(k, ...l) {
      const h = heldIn(this); k = known(k); if (!l.length) return; if (isOwn(k) || !isList(k)) refuse(`\`${k}\` is no list`);
      if (l.some(v => v instanceof CSSUnparsedValue || /\bvar\(/i.test(v))) refuse('a `var()` stands for all of it');
      const had = h.get(k); if (/\bvar\(/i.test(had)) refuse('a `var()` stands for all of it'); const all = l.map(v => textFor(k, v)); h.set(k, [...had ? [had] : [], ...all].join(', '));
    }
    delete(k) { heldIn(this).set(known(k), ''); }
    clear() { heldIn(this).clear(); }
  }
  const held = (C, h) => { const x = new C(KEY); HELD.set(x, h); return x; };
  // A size with one side says so: the `auto` for the other one is only how a style writes it.
  const oneSide = (k, t) => k === 'background-size' || k === 'mask-size' ? t.replace(/(?<!auto) auto(?=,|$)/g, '') : t;
  const written = s => held(StylePropertyMap, { get: k => oneSide(k, s.getPropertyValue(k)), names: () => [...n.styleNames(s)], set: (k, t) => t ? s.setProperty(k, t) : s.removeProperty(k), clear: () => { s.cssText = ''; } });
  const computed = at => { const s = G.getComputedStyle(at); return held(StylePropertyMapReadOnly, { get: k => n.here(at) ? n.computedAsSaid(at, k) || (isOwn(k) ? '' : s.getPropertyValue(k)) : '', names: () => n.here(at) ? [...n.styleNames(s)] : [] }); };
  const classes = { CSSKeywordValue, CSSUnparsedValue, CSSVariableReferenceValue, CSSImageValue, CSSTransformValue, CSSTransformComponent, CSSTranslate, CSSRotate, CSSScale, CSSSkew, CSSSkewX, CSSSkewY, CSSPerspective, CSSMatrixComponent, StylePropertyMapReadOnly, StylePropertyMap };
  for (const k of Object.keys(classes)) tagged(listed(classes[k]), k);
  return { classes, written, computed };
}
