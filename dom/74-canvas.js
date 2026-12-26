// `<canvas>` for scripts: what the pen has to say back is kept here, the drawing is in Blood (`live_canvas.blood`).
// `this[OF]` of a context is its record: `h` the canvas in Blood, `s` what the pen has now, `kept` what `save` put away.
// On an element (or an `OffscreenCanvas`) it is `{ ctx, kind, h, soiled }`.

const PEN = () => ({ fillStyle: '#000000', strokeStyle: '#000000', globalAlpha: 1, globalCompositeOperation: 'source-over', lineWidth: 1, lineCap: 'butt', lineJoin: 'miter', miterLimit: 10, lineDashOffset: 0, shadowOffsetX: 0, shadowOffsetY: 0, shadowBlur: 0, shadowColor: 'rgba(0, 0, 0, 0)', imageSmoothingEnabled: true, imageSmoothingQuality: 'low', filter: 'none', font: '10px sans-serif', textAlign: 'start', textBaseline: 'alphabetic', direction: 'inherit', letterSpacing: '0px', wordSpacing: '0px', fontKerning: 'auto', fontStretch: 'normal', fontVariantCaps: 'normal', textRendering: 'auto', lang: 'inherit', dash: [], fillTurn: 0, strokeTurn: 0 });
const need = (got, least) => { if (got < least) refuse(`${least} arguments are needed, and there are ${got}`); };
const wholeOf = v => Math.trunc(finite(v));

class CanvasGradient {
  addColorStop(at, color) {
    need(arguments.length, 2);
    at = finite(at); color = String(color);
    if (at < 0 || at > 1) bad('a stop is between 0 and 1', 'IndexSizeError');
    if (!n.isColor(color)) bad(`\`${color}\` is no colour`, 'SyntaxError');
    const g = this[OF]; let k = g.at.length;
    while (k > 0 && g.at[k - 1] > at) k--;
    g.at.splice(k, 0, at); g.inks.splice(k, 0, color); g.turn++;
  }
}
class CanvasPattern { setTransform(m) { this[OF].m = matrixIn(m); this[OF].turn++; } }

function matrixIn(o) {
  if (o === undefined || o === null) return [1, 0, 0, 1, 0, 0];
  if (typeof o !== 'object') refuse('this is no matrix');
  return [['a', 'm11', 1], ['b', 'm12', 0], ['c', 'm21', 0], ['d', 'm22', 1], ['e', 'm41', 0], ['f', 'm42', 0]].map(([x, y, or]) => {
    const p = o[x], q = o[y];
    if (p !== undefined && q !== undefined && !Object.is(+p, +q) && +p !== +q) refuse(`\`${x}\` and \`${y}\` say different things`);
    return p !== undefined ? +p : q !== undefined ? +q : or;
  });
}

class TextMetrics {}
for (const [k, name] of ['width', 'actualBoundingBoxLeft', 'actualBoundingBoxRight', 'actualBoundingBoxAscent', 'actualBoundingBoxDescent', 'fontBoundingBoxAscent', 'fontBoundingBoxDescent', 'emHeightAscent', 'emHeightDescent', 'hangingBaseline', 'alphabeticBaseline', 'ideographicBaseline'].entries()) define(TextMetrics.prototype, name, { get() { return this[OF][k]; }, enumerable: true, configurable: true });

class ImageData {
  get data() { return this[OF][0]; }
  constructor(a, b, c, d) {
    need(arguments.length, 2);
    if (ArrayBuffer.isView(a)) {
      if (!(a instanceof Uint8ClampedArray)) refuse('an `ImageData` takes a `Uint8ClampedArray`');
      const w = b >>> 0;
      if (a.length === 0 || a.length % 4) bad('the data is no pixels', 'InvalidStateError');
      if (w === 0 || a.length / 4 % w) bad('the data does not fit the width', 'IndexSizeError');
      if (c !== undefined && c >>> 0 !== a.length / 4 / w) bad('the data does not fit the height', 'IndexSizeError');
      this[OF] = [a, w, a.length / 4 / w, colorSpace(d)];
    } else {
      const w = a >>> 0, h = b >>> 0;
      if (!w || !h) bad('an `ImageData` has a width and a height', 'IndexSizeError');
      if (w * h > 1e8) throw new RangeError('that is too large');
      this[OF] = [new Uint8ClampedArray(w * h * 4), w, h, colorSpace(c)];
    }
  }
  get width() { return this[OF][1]; }
  get height() { return this[OF][2]; }
  get colorSpace() { return this[OF][3]; }
  get pixelFormat() { return 'rgba-unorm8'; }
}
function colorSpace(o) { const v = o?.colorSpace; if (v === undefined) return 'srgb'; if (v !== 'srgb' && v !== 'display-p3') refuse(`\`${v}\` is no space for colours`); if (v !== 'srgb') n.missing('`display-p3` in canvases: its colours are taken for those of `srgb`'); return v; }

class ImageBitmap {
  get width() { return this[OF] ? this[OF].w : 0; }
  get height() { return this[OF] ? this[OF].h2 : 0; }
  close() { this[OF] = null; }
}
const bitmapOf = (h, w, h2, soiled) => { const b = make(ImageBitmap.prototype); b[OF] = { h, w, h2, soiled }; return b; };

// The canvas in Blood behind an element or an `OffscreenCanvas`, which is made when it is needed.
function slateOf(c, solid) {
  let r = c[OF];
  if (!r) r = c[OF] = { ctx: null, kind: '', h: null, soiled: false };
  if (!r.h) r.h = n.slate(c.width, c.height, !!solid, c instanceof HTMLCanvasElement ? c : null) ?? n.slate(0, 0, !!solid, null);
  return r;
}
// What a canvas on the page is drawn with from elsewhere, also from another window: the `OffscreenCanvas` has its pixels.
const GIVEN = 'given';
function movedCanvas(x) { const y = new OffscreenCanvas(x.width, x.height); y[OF] = x[OF]; x[OF] = { ctx: null, kind: GIVEN, h: null }; x[SPACED] = [0, 0]; return y; }
function copiedBitmap(x, gone) { const b = x[OF]; if (gone) x[OF] = null; return bitmapOf(gone ? b.h : n.slateFrom(b.h, 0, 0, b.w, b.h2), b.w, b.h2, b.soiled); }

// A canvas that gets a size, even the one it has, starts anew.
function sized(c) { const r = c[OF]; if (!r?.h || r.kind === GIVEN) return; if (r.shows) { r.shows.width = c.width; r.shows.height = c.height; } n.slateSize(r.h, c.width, c.height); r.soiled = false; if (r.kind === '2d') { r.ctx[OF].s = PEN(); r.ctx[OF].kept = []; } }

function contextOf(c, kind, o) {
  kind = String(kind);
  const had = c[OF];
  if (had?.kind === GIVEN) bad('the canvas was handed over', 'InvalidStateError');
  if (had?.kind) return had.kind === kind ? had.ctx : null;
  if (kind !== '2d' && kind !== 'bitmaprenderer') { n.missing(`a canvas of kind \`${kind}\``); return null; }
  const solid = o !== null && typeof o === 'object' && o.alpha !== undefined && !o.alpha;
  if (o !== null && typeof o === 'object') colorSpace(o);
  const r = slateOf(c, solid);
  r.kind = kind;
  r.ctx = make(kind === '2d' ? (c instanceof HTMLCanvasElement ? CanvasRenderingContext2D : OffscreenCanvasRenderingContext2D).prototype : ImageBitmapRenderingContext.prototype);
  r.ctx[OF] = { h: r.h, s: PEN(), kept: [], canvas: c, solid, of: r, often: !!o?.willReadFrequently };
  return r.ctx;
}

const dataType = (t, all) => { t = lowered(String(t ?? '')); return t === 'image/jpeg' || t === 'image/webp' ? t : 'image/png'; };
function packedOf(c, type, good) {
  if (!c.width || !c.height) return null;
  type = dataType(type);
  const b = n.packed(slateOf(c).h, type, typeof good === 'number' && good >= 0 && good <= 1 ? good : 0.92);
  return b && [b, type];
}
const unsoiled = c => { if (c[OF]?.soiled) bad('there is a picture of another site on this canvas', 'SecurityError'); };

class HTMLCanvasElement extends HTMLElement {
  getContext(kind, o) { need(arguments.length, 1); return contextOf(this, kind, o); }
  toDataURL(type, good) { unsoiled(this); const p = packedOf(this, type, good); return p ? `data:${p[1]};base64,${n.toBase64(p[0])}` : 'data:,'; }
  toBlob(f, type, good) { need(arguments.length, 1); if (typeof f !== 'function') refuse('`toBlob` takes a function'); unsoiled(this); const p = packedOf(this, type, good); later(() => out(f, undefined, p && new Blob([p[0]], { type: p[1] }))); }
  transferControlToOffscreen() { if (this[OF]?.kind) bad('the canvas is in use already', 'InvalidStateError'); const o = new OffscreenCanvas(this.width, this.height), r = slateOf(this, false); r.kind = GIVEN; o[OF] = { ctx: null, kind: '', h: r.h, soiled: false, shows: this }; return o; }
  captureStream() { n.missing('a film of a canvas'); bad('this is not supported', 'NotSupportedError'); }
  setAttribute(name, v) { super.setAttribute(name, v); if (this[OF] && (name = lowered(String(name)), name === 'width' || name === 'height')) sized(this); }
  removeAttribute(name) { const had = this.hasAttribute(name); super.removeAttribute(name); if (had && this[OF] && (name = lowered(String(name)), name === 'width' || name === 'height')) sized(this); }
}
element('Canvas', 'canvas', 'width#+300 height#+150', HTMLCanvasElement);

class OffscreenCanvas extends EventTarget {
  constructor(w, h) { super(); need(arguments.length, 2); this[SPACED] = [sizeIn(w), sizeIn(h)]; }
  get width() { return this[SPACED][0]; }
  set width(v) { this[SPACED][0] = sizeIn(v); sized(this); }
  get height() { return this[SPACED][1]; }
  set height(v) { this[SPACED][1] = sizeIn(v); sized(this); }
  getContext(kind, o) { need(arguments.length, 1); if (!['2d', 'webgl', 'webgl2', 'bitmaprenderer', 'webgpu'].includes(String(kind))) refuse(`\`${kind}\` is no kind of canvas`); return contextOf(this, kind, o); }
  convertToBlob(o = {}) { try { unsoiled(this); } catch (e) { return Promise.reject(e); } const p = packedOf(this, o.type, o.quality); return p ? Promise.resolve(new Blob([p[0]], { type: p[1] })) : Promise.reject(new DOMException('the canvas has no pixels', 'IndexSizeError')); }
  transferToImageBitmap() { const r = this[OF]; if (!r?.kind) bad('the canvas has no context', 'InvalidStateError'); if (!this.width || !this.height) bad('the canvas has no pixels', 'InvalidStateError'); const h = n.slateFrom(r.h, 0, 0, this.width, this.height); n.wipe(r.h); return bitmapOf(h, this.width, this.height, r.soiled); }
}
const sizeIn = v => { v = Math.trunc(finite(v)); if (v < 0 || v > 9007199254740991) refuse('this is no size'); return v; };
handlers(OffscreenCanvas.prototype, 'contextlost contextrestored');

class ImageBitmapRenderingContext {
  get canvas() { return this[OF].canvas; }
  transferFromImageBitmap(b) {
    need(arguments.length, 1);
    const r = this[OF];
    if (b !== null && !(b instanceof ImageBitmap)) refuse('this takes an `ImageBitmap`');
    if (b && !b[OF]) bad('the picture was closed', 'InvalidStateError');
    if (!b) { n.wipe(r.h); r.of.soiled = false; return; }
    n.slateSize(r.h, b.width, b.height); n.shot(r.h, b[OF].h, 0, 0, b.width, b.height, 0, 0, b.width, b.height);
    r.of.soiled = b[OF].soiled; b[OF] = null;
  }
}

// What a picture is: its canvas or element in Blood, its size, and whether it may be read. `null` when there is nothing to draw yet.
function pictureIn(x) {
  if (x instanceof classes.HTMLImageElement) {
    if (x[WAIT] === 'error') bad('the picture is broken', 'InvalidStateError');
    if (!x.complete || !x.naturalWidth || !x.naturalHeight) return null;
    let far = false;
    const u = URL.parse(x.currentSrc || x.src);
    if (u && u.protocol !== 'data:' && u.protocol !== 'blob:' && !x.hasAttribute('crossorigin')) far = u.protocol !== location.protocol || u.host !== location.host;
    const [w, h, d] = n.pictureSize(x); return { from: x, w: Math.round(w * d), h: Math.round(h * d), dense: d, soiled: far };
  }
  if (x instanceof HTMLCanvasElement || x instanceof OffscreenCanvas) {
    if (!x.width || !x.height) bad('the canvas has no pixels', 'InvalidStateError');
    const r = slateOf(x);
    return { from: r.h, w: x.width, h: x.height, soiled: r.soiled };
  }
  if (x instanceof ImageBitmap) { if (!x[OF]) bad('the picture was closed', 'InvalidStateError'); return { from: x[OF].h, w: x.width, h: x.height, soiled: x[OF].soiled }; }
  if (x instanceof classes.HTMLVideoElement) { n.missing('films on a canvas'); return null; }
  if (x instanceof SVGElement && x.localName === 'image') { n.missing('an `<image>` of a drawing on a canvas'); return null; }
  refuse('this is no picture');
}

// ── lines, on a canvas and on their own ──

const traced = {
  moveTo(x, y) { need(arguments.length, 2); n.step(lineOf(this), 1, +x, +y); },
  lineTo(x, y) { need(arguments.length, 2); n.step(lineOf(this), 2, +x, +y); },
  quadraticCurveTo(a, b, x, y) { need(arguments.length, 4); n.step(lineOf(this), 3, +a, +b, +x, +y); },
  bezierCurveTo(a, b, c, d, x, y) { need(arguments.length, 6); n.step(lineOf(this), 4, +a, +b, +c, +d, +x, +y); },
  closePath() { n.step(lineOf(this), 5); },
  arc(x, y, r, from, to, back = false) { need(arguments.length, 5); x = +x; y = +y; r = +r; from = +from; to = +to; if (!Number.isFinite(x + y + r + from + to)) return; if (r < 0) bad('a radius is not below 0', 'IndexSizeError'); n.step(lineOf(this), 6, x, y, r, r, 0, from, to, !!back); },
  ellipse(x, y, rx, ry, turn, from, to, back = false) { need(arguments.length, 7); [x, y, rx, ry, turn, from, to] = [+x, +y, +rx, +ry, +turn, +from, +to]; if (!Number.isFinite(x + y + rx + ry + turn + from + to)) return; if (rx < 0 || ry < 0) bad('a radius is not below 0', 'IndexSizeError'); n.step(lineOf(this), 6, x, y, rx, ry, turn, from, to, !!back); },
  arcTo(a, b, x, y, r) { need(arguments.length, 5); [a, b, x, y, r] = [+a, +b, +x, +y, +r]; if (!Number.isFinite(a + b + x + y + r)) return; if (r < 0) bad('a radius is not below 0', 'IndexSizeError'); n.step(lineOf(this), 7, a, b, x, y, r); },
  rect(x, y, w, h) { need(arguments.length, 4); n.step(lineOf(this), 9, +x, +y, +w, +h); },
  roundRect(x, y, w, h, radii = 0) {
    need(arguments.length, 4);
    [x, y, w, h] = [+x, +y, +w, +h];
    let l = radii !== null && typeof radii === 'object' && radii[Symbol.iterator] ? [...radii] : [radii];
    if (l.length < 1 || l.length > 4) throw new RangeError('a box has one to four radii');
    l = l.map(r => r !== null && typeof r === 'object' ? [+(r.x ?? 0), +(r.y ?? 0)] : [+r, +r]);
    if (![x, y, w, h, ...l.flat()].every(Number.isFinite)) return;
    if (l.flat().some(v => v < 0)) throw new RangeError('a radius is not below 0');
    const [a, b = a, c = a, d = b] = l;
    n.step(lineOf(this), 10, x, y, w, h, [...a, ...b, ...c, ...d]);
  },
};
const lineOf = x => x[OF].h;
const givenTo = (C, all) => { for (const k of Object.keys(all)) define(C.prototype, k, { value: all[k], writable: true, enumerable: true, configurable: true }); };

class Path2D {
  constructor(from) { this[OF] = { h: n.trail(from === undefined ? null : from instanceof Path2D ? from[OF].h : String(from)) }; }
  addPath(p, m) { need(arguments.length, 1); if (!(p instanceof Path2D)) refuse('this is no `Path2D`'); m = matrixIn(m); if (m.every(Number.isFinite)) n.trailAdd(this[OF].h, p === this ? n.trail(p[OF].h) : p[OF].h, m); }
}
givenTo(Path2D, traced);

// ── the context ──

const contexts = {};
const MIXES = new Set('source-over source-in source-out source-atop destination-over destination-in destination-out destination-atop lighter copy xor clear multiply screen overlay darken lighten color-dodge color-burn hard-light soft-light difference exclusion hue saturation color luminosity'.split(' '));
// A gradient or pattern that changed since goes to the pen again.
function inked(r, line) {
  const v = line ? r.s.strokeStyle : r.s.fillStyle, turn = line ? 'strokeTurn' : 'fillTurn';
  if (typeof v !== 'object' || r.s[turn] === v[OF].turn) return;
  const g = v[OF];
  if (g.of) n.penTiles(r.h, line, g.of, g.across, g.down, g.m); else n.penWash(r.h, line, g.kind, g.v, g.at, g.inks);
  r.s[turn] = g.turn;
}
const winding = r => { if (r === undefined) return false; r = String(r); if (r !== 'nonzero' && r !== 'evenodd') refuse(`\`${r}\` is no way to fill`); return r === 'evenodd'; };
const words = v => String(v).replace(/[\t\n\f\r\v]/g, ' ').replace(/\0/g, '');
const pathIn = v => { if (!(v instanceof Path2D)) refuse('this is no `Path2D`'); return v[OF].h; };
function wordsAt(ctx, how, text, x, y, most, given) { const r = ctx[OF]; inked(r, how === 1); n.inkWords(r.h, words(text), +x, +y, given && most !== undefined ? +most : null, how); }

const drawn = {
  save() { const r = this[OF]; if (r.kept.length < 10000) { r.kept.push({ ...r.s }); n.pen(r.h, 0); } },
  restore() { const r = this[OF], s = r.kept.pop(); if (s) { r.s = s; n.pen(r.h, 1); } },
  reset() { const r = this[OF]; r.s = PEN(); r.kept = []; r.of.soiled = false; n.slateSize(r.h, r.canvas.width, r.canvas.height); },
  isContextLost() { return false; },
  scale(x, y) { need(arguments.length, 2); x = +x; y = +y; if (Number.isFinite(x + y)) n.pen(this[OF].h, 3, x, 0, 0, y, 0, 0); },
  rotate(a) { need(arguments.length, 1); a = +a; if (Number.isFinite(a)) { const c = Math.cos(a), s = Math.sin(a); n.pen(this[OF].h, 3, c, s, -s, c, 0, 0); } },
  translate(x, y) { need(arguments.length, 2); x = +x; y = +y; if (Number.isFinite(x + y)) n.pen(this[OF].h, 3, 1, 0, 0, 1, x, y); },
  transform(a, b, c, d, e, f) { need(arguments.length, 6); const m = [+a, +b, +c, +d, +e, +f]; if (m.every(Number.isFinite)) n.pen(this[OF].h, 3, ...m); },
  setTransform(a, b, c, d, e, f) { if (arguments.length > 1) need(arguments.length, 6); const m = arguments.length > 1 ? [+a, +b, +c, +d, +e, +f] : matrixIn(a); if (m.every(Number.isFinite)) n.pen(this[OF].h, 2, ...m); },
  resetTransform() { n.pen(this[OF].h, 2, 1, 0, 0, 1, 0, 0); },
  getTransform() { return matrixOf(n.penTurn(this[OF].h)); },

  beginPath() { n.step(this[OF].h, 0); },
  fill(p, rule) { const r = this[OF], own = p instanceof Path2D; if (!own && arguments.length > 1) refuse('this is no `Path2D`'); rule = winding(own ? rule : p); inked(r, false); n.ink(r.h, false, own ? p[OF].h : null, rule); },
  stroke(p) { const r = this[OF], own = arguments.length ? pathIn(p) : null; inked(r, true); n.ink(r.h, true, own, false); },
  clip(p, rule) { const own = p instanceof Path2D; if (!own && arguments.length > 1) refuse('this is no `Path2D`'); n.clipTo(this[OF].h, own ? p[OF].h : null, winding(own ? rule : p)); },
  isPointInPath(...a) { need(a.length, 2); const p = typeof a[0] === 'object' && a[0] !== null || a.length > 3 ? pathIn(a.shift()) : null; need(a.length, 2); return n.inkAt(this[OF].h, p, +a[0], +a[1], winding(a[2]) ? 1 : 0); },
  isPointInStroke(...a) { need(a.length, 2); const p = a.length > 2 ? pathIn(a.shift()) : null; return n.inkAt(this[OF].h, p, +a[0], +a[1], 2); },
  fillRect(x, y, w, h) { need(arguments.length, 4); const r = this[OF]; inked(r, false); n.inkBox(r.h, 0, +x, +y, +w, +h); },
  strokeRect(x, y, w, h) { need(arguments.length, 4); const r = this[OF]; inked(r, true); n.inkBox(r.h, 1, +x, +y, +w, +h); },
  clearRect(x, y, w, h) { need(arguments.length, 4); n.inkBox(this[OF].h, 2, +x, +y, +w, +h); },
  setLineDash(l) { need(arguments.length, 1); l = Array.from(l, Number); if (l.some(v => !Number.isFinite(v) || v < 0)) return; if (l.length % 2) l = l.concat(l); this[OF].s.dash = l; n.penDash(this[OF].h, l); },
  getLineDash() { return this[OF].s.dash.slice(); },

  fillText(t, x, y, most) { need(arguments.length, 3); wordsAt(this, 0, t, x, y, most, arguments.length > 3); },
  strokeText(t, x, y, most) { need(arguments.length, 3); wordsAt(this, 1, t, x, y, most, arguments.length > 3); },
  measureText(t) {
    need(arguments.length, 1);
    const m = make(TextMetrics.prototype), v = n.inkWords(this[OF].h, words(t), 0, 0, null, 2) ?? [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [w, l, r, up, down, high, low, drop, em, under] = v;
    m[OF] = [w, l, r, up, down, high, low, em, under, (high + drop) * 0.8 - drop, -drop, -low]; return m;
  },

  createLinearGradient(a, b, c, d) { need(arguments.length, 4); return washed('linear', [a, b, c, d].map(finite)); },
  createRadialGradient(a, b, r, c, d, s) { need(arguments.length, 6); const v = [a, b, r, c, d, s].map(finite); if (v[2] < 0 || v[5] < 0) bad('a radius is not below 0', 'IndexSizeError'); return washed('radial', v); },
  createConicGradient(at, x, y) { need(arguments.length, 3); return washed('conic', [at, x, y].map(finite)); },
  createPattern(x, how) {
    need(arguments.length, 2);
    how = how === null ? '' : String(how);
    if (!['', 'repeat', 'repeat-x', 'repeat-y', 'no-repeat'].includes(how)) bad(`\`${how}\` is no way to repeat`, 'SyntaxError');
    const p = pictureIn(x);
    if (!p) return null;
    const h = n.slateFrom(p.from, 0, 0, p.w, p.h);
    if (!h) return null;
    const out = make(CanvasPattern.prototype);
    out[OF] = { of: h, across: how === '' || how === 'repeat' || how === 'repeat-x', down: how === '' || how === 'repeat' || how === 'repeat-y', m: [1, 0, 0, 1, 0, 0], turn: 1, soiled: p.soiled };
    return out;
  },
  drawImage(x, ...a) {
    need(arguments.length, 3);
    if (a.length !== 2 && a.length !== 4 && a.length !== 8) refuse('`drawImage` takes a picture with 2, 4 or 8 numbers');
    a = a.map(Number);
    const p = pictureIn(x);
    if (!p || !a.every(Number.isFinite)) return;
    const r = this[OF];
    if (p.soiled) r.of.soiled = true;
    const d = p.dense ?? 1; if (a.length === 8) n.shot(r.h, p.from, a[0] * d, a[1] * d, a[2] * d, a[3] * d, a[4], a[5], a[6], a[7]); else n.shot(r.h, p.from, 0, 0, p.w, p.h, a[0], a[1], a.length === 4 ? a[2] : p.w / d, a.length === 4 ? a[3] : p.h / d);
  },

  createImageData(a, b, o) { need(arguments.length, 1); if (!this?.[OF]) refuse('this is no canvas'); if (a instanceof ImageData && arguments.length === 1) return new ImageData(a.width, a.height); need(arguments.length, 2); a = Math.abs(wholeOf(a)); b = Math.abs(wholeOf(b)); return new ImageData(a, b, o); },
  getImageData(x, y, w, h, o) {
    need(arguments.length, 4);
    [x, y, w, h] = [x, y, w, h].map(wholeOf);
    if (!w || !h) bad('there are no pixels in that', 'IndexSizeError');
    if (this[OF].of.soiled) bad('there is a picture of another site on this canvas', 'SecurityError');
    if (w < 0) { x += w; w = -w; }
    if (h < 0) { y += h; h = -h; }
    const b = w * h > 1e8 ? null : n.pixels(this[OF].h, x, y, w, h);
    if (!b) throw new RangeError('that is too large');
    return new ImageData(new Uint8ClampedArray(b.buffer), w, h, o);
  },
  putImageData(d, x, y, px = 0, py = 0, pw = d?.width, ph = d?.height) {
    need(arguments.length, 3);
    if (!(d instanceof ImageData)) refuse('this is no `ImageData`');
    if (arguments.length > 3) need(arguments.length, 7);
    [x, y, px, py, pw, ph] = [x, y, px, py, pw, ph].map(wholeOf);
    if (d.data.length === 0) bad('the pixels are gone', 'InvalidStateError');
    if (pw < 0) { px += pw; pw = -pw; }
    if (ph < 0) { py += ph; ph = -ph; }
    if (px < 0) { pw += px; px = 0; }
    if (py < 0) { ph += py; py = 0; }
    pw = Math.min(pw, d.width - px); ph = Math.min(ph, d.height - py);
    if (pw > 0 && ph > 0) n.putPixels(this[OF].h, d.data, d.width, x, y, px, py, pw, ph);
  },
  getContextAttributes() { const r = this[OF]; return { alpha: !r.solid, colorSpace: 'srgb', colorType: 'unorm8', desynchronized: false, willReadFrequently: r.often }; },
};
const washed = (kind, v) => { const g = make(CanvasGradient.prototype); g[OF] = { kind, v, at: [], inks: [], turn: 1 }; return g; };

// What the pen has: how a script's value becomes one, `undefined` for one that is passed over, and what it is in Blood.
const oneOf = (all, blood) => [v => all.includes(v = String(v)) ? v : undefined, blood ? (h, v) => n.pen(h, blood, all.indexOf(v)) : null];
const word = what => [String, (h, v) => n.penWord(h, what, v)];
const PENS = {
  globalAlpha: [v => (v = +v) >= 0 && v <= 1 ? v : undefined, (h, v) => n.pen(h, 4, v)],
  globalCompositeOperation: [v => MIXES.has(v = String(v)) ? v : undefined, (h, v) => n.penWord(h, 'mode', v)],
  lineWidth: [v => (v = +v) > 0 && v < Infinity ? v : undefined, (h, v) => n.pen(h, 5, v)],
  miterLimit: [v => (v = +v) > 0 && v < Infinity ? v : undefined, (h, v) => n.pen(h, 6, v)],
  lineCap: oneOf(['butt', 'round', 'square'], 7), lineJoin: oneOf(['miter', 'round', 'bevel'], 8),
  lineDashOffset: [v => Number.isFinite(v = +v) ? v : undefined, (h, v) => n.pen(h, 9, v)],
  shadowBlur: [v => (v = +v) >= 0 && v < Infinity ? v : undefined, (h, v) => n.pen(h, 10, v)],
  shadowOffsetX: [v => Number.isFinite(v = +v) ? v : undefined, (h, v, s) => n.pen(h, 11, v, s.shadowOffsetY)],
  shadowOffsetY: [v => Number.isFinite(v = +v) ? v : undefined, (h, v, s) => n.pen(h, 11, s.shadowOffsetX, v)],
  shadowColor: word('shade'), filter: word('filter'), font: word('font'), letterSpacing: word('gap'), wordSpacing: word('word gap'),
  imageSmoothingEnabled: [Boolean, (h, v, s) => n.pen(h, 12, v ? (s.imageSmoothingQuality === 'low' ? 1 : 2) : 0)],
  imageSmoothingQuality: [v => ['low', 'medium', 'high'].includes(v = String(v)) ? v : undefined, (h, v, s) => n.pen(h, 12, s.imageSmoothingEnabled ? (v === 'low' ? 1 : 2) : 0)],
  textAlign: [v => ['start', 'end', 'left', 'right', 'center'].includes(v = String(v)) ? v : undefined, (h, v) => n.penWord(h, 'align', v)],
  textBaseline: [v => ['top', 'hanging', 'middle', 'alphabetic', 'ideographic', 'bottom'].includes(v = String(v)) ? v : undefined, (h, v) => n.penWord(h, 'base', v)],
  direction: [v => ['ltr', 'rtl', 'inherit'].includes(v = String(v)) ? v : undefined, (h, v) => n.penWord(h, 'way', v)],
  fontKerning: [v => ['auto', 'normal', 'none'].includes(v = String(v)) ? v : undefined, (h, v) => n.penWord(h, 'font-kerning', v)],
  fontStretch: [v => ['ultra-condensed', 'extra-condensed', 'condensed', 'semi-condensed', 'normal', 'semi-expanded', 'expanded', 'extra-expanded', 'ultra-expanded'].includes(v = String(v)) ? v : undefined, (h, v) => n.penWord(h, 'font-stretch', v)],
  fontVariantCaps: [v => ['normal', 'small-caps', 'all-small-caps', 'petite-caps', 'all-petite-caps', 'unicase', 'titling-caps'].includes(v = String(v)) ? v : undefined, (h, v) => n.penWord(h, 'font-variant-caps', v)],
  textRendering: oneOf(['auto', 'optimizeSpeed', 'optimizeLegibility', 'geometricPrecision']), lang: [String, null],
};
const WITH_FONT = ['letterSpacing', 'wordSpacing', 'fontKerning', 'fontStretch', 'fontVariantCaps'], PLAIN = PEN();

for (const C of [class CanvasRenderingContext2D {}, class OffscreenCanvasRenderingContext2D {}]) {
  contexts[C.name] = C;
  givenTo(C, traced); givenTo(C, drawn);
  define(C.prototype, 'canvas', { get() { return this[OF].canvas; }, enumerable: true, configurable: true });
  for (const [k, [read, tell]] of Object.entries(PENS)) define(C.prototype, k, {
    get() { return this[OF].s[k]; }, enumerable: true, configurable: true,
    set(v) {
      const r = this[OF];
      if ((v = read(v)) === undefined || v === r.s[k]) return;
      const said = tell ? tell(r.h, v, r.s) : undefined;
      if (typeof v === 'string' && tell && tell.length < 3 && said === undefined && !k.startsWith('line')) return;
      r.s[k] = typeof said === 'string' ? said : v;
      if (k === 'font') for (const w of WITH_FONT) if (r.s[w] !== PLAIN[w]) PENS[w][1](r.h, r.s[w]);
    },
  });
  for (const [k, what, turn] of [['fillStyle', 'fill', 'fillTurn'], ['strokeStyle', 'line', 'strokeTurn']]) define(C.prototype, k, {
    get() { return this[OF].s[k]; }, enumerable: true, configurable: true,
    set(v) {
      const r = this[OF];
      if (v instanceof CanvasGradient || v instanceof CanvasPattern) { r.s[k] = v; r.s[turn] = -1; if (v[OF].soiled) r.of.soiled = true; return; }
      if ((v = String(v)) === r.s[k]) return;
      const said = n.penWord(r.h, what, v);
      if (said !== undefined) r.s[k] = said;
    },
  });
}
const { CanvasRenderingContext2D, OffscreenCanvasRenderingContext2D } = contexts;
givenTo(CanvasRenderingContext2D, { drawFocusIfNeeded(a, b) { need(arguments.length, 1); if (arguments.length > 1) pathIn(a); if (!((b ?? a) instanceof Element)) refuse('this is no element'); } });

// ── pictures in hand ──

async function createImageBitmap(x, ...a) {
  if (!arguments.length) refuse('`createImageBitmap` takes a picture');
  const o = a.length === 1 || a.length === 5 ? a.pop() ?? {} : {};
  if (a.length !== 0 && a.length !== 4) refuse('a part of a picture has 4 numbers');
  const part = a.length ? a.map(wholeOf) : null;
  if (part && (!part[2] || !part[3])) throw new RangeError('a picture has a width and a height');
  if (o.resizeWidth === 0 || o.resizeHeight === 0) bad('a picture has a width and a height', 'InvalidStateError');
  let p;
  if (x instanceof Blob) {
    const at = new Image();
    at.src = `data:${x.type || 'image/png'};base64,${n.toBase64(await x.bytes())}`;
    try { await at.decode(); } catch (_) { bad('this is no picture', 'InvalidStateError'); }
    p = pictureIn(at);
  } else if (x instanceof ImageData) { const h = n.slate(x.width, x.height, false, null); if (h) n.putPixels(h, x.data, x.width, 0, 0, 0, 0, x.width, x.height); p = h && { from: h, w: x.width, h: x.height, soiled: false }; }
  else p = pictureIn(x);
  if (!p) bad('there is no picture yet', 'InvalidStateError');
  let [sx, sy, w, h] = part ?? [0, 0, p.w, p.h];
  if (w < 0) { sx += w; w = -w; }
  if (h < 0) { sy += h; h = -h; }
  let got = n.slateFrom(p.from, sx, sy, w, h);
  if (!got) bad('that is too large', 'InvalidStateError');
  const tw = o.resizeWidth ?? (o.resizeHeight ? Math.ceil(w * o.resizeHeight / h) : w), th = o.resizeHeight ?? (o.resizeWidth ? Math.ceil(h * o.resizeWidth / w) : h), flip = o.imageOrientation === 'flipY';
  if (tw !== w || th !== h || flip) {
    const to = n.slate(tw, th, false, null);
    if (!to) bad('that is too large', 'InvalidStateError');
    if (o.resizeQuality === 'pixelated') n.pen(to, 12, 0);
    if (flip) n.pen(to, 2, 1, 0, 0, -1, 0, th);
    n.shot(to, got, 0, 0, w, h, 0, 0, tw, th);
    got = to;
  }
  return bitmapOf(got, tw, th, p.soiled);
}
const drawings = { CanvasRenderingContext2D, OffscreenCanvasRenderingContext2D, CanvasGradient, CanvasPattern, TextMetrics, ImageData, ImageBitmap, ImageBitmapRenderingContext, OffscreenCanvas, Path2D };
