// ── drawings: the classes of SVG ──

const DRAWN = Symbol();
class SVGElement extends Element {
  get style() { return styleOf(this); }
  set style(v) { this.setAttribute('style', v); }
  get dataset() { return Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'dataset').get.call(this); }
  get ownerSVGElement() { let at = this.parentElement; while (at instanceof SVGElement && at.localName !== 'foreignObject') { if (at instanceof SVGSVGElement) return at; at = at.parentElement; } return null; }
  get viewportElement() { return this.ownerSVGElement; }
  get tabIndex() { return parseInt(this.getAttribute('tabindex'), 10) || 0; }
  set tabIndex(v) { this.setAttribute('tabindex', v | 0); }
  focus(o) { focusOn(this, false, o); }
  blur() { if (focused === this) focusOn(null, false); }
}
class SVGGraphicsElement extends SVGElement {
  getBBox(o) { if (o && (o.stroke || o.markers || o.clipped || o.fill === false)) n.missing('`getBBox` with lines, markers or clips'); const r = n.drawnBox(this); return r ? new DOMRect(...r) : new DOMRect(); }
  getCTM() { const m = this.getScreenCTM(); let top = this.ownerSVGElement; if (!m || !top) return m; while (top.ownerSVGElement) top = top.ownerSVGElement; const r = top.getBoundingClientRect(); m.e -= r.x + top.clientLeft; m.f -= r.y + top.clientTop; return m; }
  getScreenCTM() { const m = n.drawnWay(this); return m ? matrixOf(m) : this.isConnected && n.seen() ? matrixOf([1, 0, 0, 1, 0, 0]) : null; }
  get nearestViewportElement() { return this.ownerSVGElement; }
  get farthestViewportElement() { let at = this.ownerSVGElement; while (at?.ownerSVGElement) at = at.ownerSVGElement; return at; }
}
class SVGSVGElement extends SVGGraphicsElement {
  createSVGNumber() { return inDrawings().fresh('number'); } createSVGLength() { return inDrawings().fresh('length'); } createSVGAngle() { return inDrawings().fresh('angle'); }
  createSVGPoint() { return new DOMPoint(); } createSVGMatrix() { return matrixOf([1, 0, 0, 1, 0, 0]); } createSVGRect() { return new DOMRect(); }
  createSVGTransform() { return inDrawings().fresh('transform'); } createSVGTransformFromMatrix(m) { const t = inDrawings().fresh('transform'); t.setMatrix(m); return t; }
  getElementById(id) { return this.querySelector('#' + CSS.escape(id)); }
  // Animations stand at their end from the start, so there is nothing to hold up.
  pauseAnimations() {} unpauseAnimations() {} animationsPaused() { return false; } getCurrentTime() { return n.clock() / 1000; } setCurrentTime() { n.missing('`setCurrentTime` of a drawing'); }
  suspendRedraw() { return 1; } unsuspendRedraw() {} unsuspendRedrawAll() {} forceRedraw() {} deselectAll() { getSelection().removeAllRanges(); }
  get currentScale() { return 1; } set currentScale(v) { n.missing('`currentScale` of a drawing'); }
  get currentTranslate() { return this[DRAWN_AT] ??= new DOMPoint(); }
  getIntersectionList(r, at) { return inDrawings().meets(this, r, at, false); } getEnclosureList(r, at) { return inDrawings().meets(this, r, at, true); }
  checkIntersection(at, r) { return inDrawings().meet(this, at, r, false); } checkEnclosure(at, r) { return inDrawings().meet(this, at, r, true); }
}
const DRAWN_AT = Symbol();
class SVGGeometryElement extends SVGGraphicsElement {
  getTotalLength() { return n.pathLength(this); }
  getPointAtLength(at) { return new DOMPoint(...n.pathPoint(this, +at)); }
  isPointInFill(p) { const { x = 0, y = 0 } = named(p); return n.inShape(this, +x, +y, false); }
  isPointInStroke(p) { const { x = 0, y = 0 } = named(p); return n.inShape(this, +x, +y, true); }
}
class SVGTextContentElement extends SVGGraphicsElement {
  getNumberOfChars() { return lettersOf(this).length; }
  getComputedTextLength() { return lettersOf(this).reduce((k, l) => k + l[4], 0); }
  getSubStringLength(at, many) { const l = lettersOf(this); at >>>= 0; many >>>= 0; if (at >= l.length) bad('there is no such letter', 'IndexSizeError'); return l.slice(at, at + many).reduce((k, l) => k + l[4], 0); }
  getStartPositionOfChar(i) { const l = letterAt(this, i); return new DOMPoint(l[0], l[1]); }
  getEndPositionOfChar(i) { const l = letterAt(this, i); return new DOMPoint(l[2], l[3]); }
  getRotationOfChar(i) { return letterAt(this, i)[5]; }
  // The box around a letter, which may be turned.
  getExtentOfChar(i) { const [x, y, x2, y2, , deg, up, down] = letterAt(this, i), s = Math.sin(deg * Math.PI / 180), c = Math.cos(deg * Math.PI / 180), xs = [x + up * s, x - down * s, x2 + up * s, x2 - down * s], ys = [y - up * c, y + down * c, y2 - up * c, y2 + down * c], a = Math.min(...xs), b = Math.min(...ys); return new DOMRect(a, b, Math.max(...xs) - a, Math.max(...ys) - b); }
  getCharNumAtPosition(p) {
    const { x = 0, y = 0 } = named(p), l = lettersOf(this);
    for (let i = l.length - 1; i >= 0; i--) { const [ax, ay, , , w, deg, up, down] = l[i], r = -deg * Math.PI / 180, dx = x - ax, dy = y - ay, u = dx * Math.cos(r) - dy * Math.sin(r), v = dx * Math.sin(r) + dy * Math.cos(r); if (u >= 0 && u <= w && v >= -up && v <= down) return i; }
    return -1;
  }
  selectSubString(at, many) { const l = lettersOf(this); at >>>= 0; if (at >= l.length) bad('there is no such letter', 'IndexSizeError'); n.missing('`selectSubString` of a text in a drawing'); }
}
// For every letter where it starts and ends on the baseline, how far it goes, how it is turned, and how high and deep it reaches.
function lettersOf(at) { const l = n.drawnLetters(at), o = []; for (let i = 0; i < l.length; i += 8) o.push(l.slice(i, i + 8)); return o; }
const letterAt = (at, i) => lettersOf(at)[i >>> 0] ?? bad('there is no such letter', 'IndexSizeError');
class SVGTextPositioningElement extends SVGTextContentElement {}
class SVGGradientElement extends SVGElement {}
class SVGAnimationElement extends SVGElement {
  get targetElement() { const h = this.getAttribute('href') ?? this.getAttribute('xlink:href'); return h ? (h[0] === '#' ? n.root(this, false).getElementById?.(h.slice(1)) ?? null : null) : this.parentElement; }
  getCurrentTime() { return n.clock() / 1000; } getStartTime() { return 0; } getSimpleDuration() { const m = /^\s*([\d.]+)(ms|s|min|h)?\s*$/.exec(this.getAttribute('dur') ?? ''); if (!m) bad('it goes on without an end', 'NotSupportedError'); return m[1] * ({ ms: 0.001, min: 60, h: 3600 }[m[2]] ?? 1); }
  beginElement() { this.beginElementAt(0); } endElement() { this.endElementAt(0); } beginElementAt() { n.missing('starting an animation in a drawing by a script'); } endElementAt() { n.missing('ending an animation in a drawing by a script'); }
}
class SVGComponentTransferFunctionElement extends SVGElement {}
Object.assign(classes, { SVGElement, SVGGraphicsElement, SVGSVGElement, SVGGeometryElement, SVGTextContentElement, SVGTextPositioningElement, SVGGradientElement, SVGAnimationElement, SVGComponentTransferFunctionElement });
n.proto('svg:', SVGElement.prototype); n.proto('svg:svg', SVGSVGElement.prototype);
for (const [Up, names] of [[SVGGeometryElement, 'Path Rect Circle Ellipse Line Polyline Polygon'], [SVGGraphicsElement, 'G Use Image A Defs ForeignObject Switch'], [SVGTextPositioningElement, 'Text TSpan'], [SVGTextContentElement, 'TextPath'], [SVGGradientElement, 'LinearGradient RadialGradient'], [SVGAnimationElement, 'Animate AnimateMotion AnimateTransform Set'], [SVGComponentTransferFunctionElement, 'FEFuncA FEFuncB FEFuncG FEFuncR'],
  [SVGElement, 'Stop ClipPath Mask Pattern Marker Symbol Title Desc Metadata Style Script View Filter MPath FEBlend FEColorMatrix FEComponentTransfer FEComposite FEConvolveMatrix FEDiffuseLighting FEDisplacementMap FEDistantLight FEDropShadow FEFlood FEGaussianBlur FEImage FEMerge FEMergeNode FEMorphology FEOffset FEPointLight FESpecularLighting FESpotLight FETile FETurbulence']])
  for (const k of names.split(' ')) { const name = `SVG${k}Element`; classes[name] = { [name]: class extends Up {} }[name]; n.proto('svg:' + k.toLowerCase(), classes[name].prototype); }

// What an attribute says is an object that goes along with it, both ways: `x: 'L'` is a length. The objects and their classes are made when somebody asks.
let drawingParts = null;
const inDrawings = () => drawingParts ??= makeDrawings();
lazily(inDrawings, 'SVGNumber SVGLength SVGAngle SVGNumberList SVGLengthList SVGPointList SVGTransformList SVGStringList SVGPreserveAspectRatio SVGTransform SVGUnitTypes SVGAnimatedString SVGAnimatedNumber SVGAnimatedInteger SVGAnimatedBoolean SVGAnimatedEnumeration SVGAnimatedLength SVGAnimatedAngle SVGAnimatedRect SVGAnimatedPreserveAspectRatio SVGAnimatedNumberList SVGAnimatedLengthList SVGAnimatedTransformList');
function partOf(where, kind, names, usual) {
  for (const w of where.split(' ')) { const to = classes[`SVG${w}Element`].prototype; for (const k of names.split(' ')) n.pair(to, k, function () { const all = this[DRAWN] ??= make(null); return all[k] ??= inDrawings().of(this, k, kind, usual); }, k === 'className' ? function () {} : undefined); }
}
classes.SVGElement = SVGElement; n.pair(SVGElement.prototype, 'className', function () { const all = this[DRAWN] ??= make(null); return all.className ??= inDrawings().of(this, 'class', 'S'); }, function () {});
partOf('Graphics', 'T', 'transform'); partOf('Graphics', 'SL', 'requiredExtensions systemLanguage'); partOf('Geometry', 'N', 'pathLength');
partOf('SVG Rect Use Image ForeignObject Pattern', 'L', 'x y'); partOf('Rect Use Image ForeignObject Pattern', 'L', 'width height'); partOf('SVG', 'L', 'width height', '100%'); partOf('Rect Ellipse', 'L', 'rx ry');
partOf('Circle Ellipse', 'L', 'cx cy'); partOf('Circle', 'L', 'r'); partOf('Line', 'L', 'x1 y1 x2 y2'); partOf('Polyline Polygon', 'PL', 'points animatedPoints');
partOf('SVG Symbol View Marker Pattern', 'R', 'viewBox'); partOf('SVG Symbol View Marker Pattern Image FEImage', 'P', 'preserveAspectRatio');
partOf('Use Image A Gradient Pattern TextPath Script FEImage MPath', 'S', 'href'); partOf('A', 'S', 'target');
partOf('TextContent', 'L', 'textLength'); partOf('TextContent', 'E', 'lengthAdjust', 'spacing'); partOf('TextPositioning', 'LL', 'x y dx dy'); partOf('TextPositioning', 'NL', 'rotate'); partOf('TextPath', 'L', 'startOffset'); partOf('TextPath', 'E', 'method', 'align'); partOf('TextPath', 'E', 'spacing', 'exact'); partOf('TextPath', 'E', 'side', 'left');
partOf('Gradient', 'E', 'gradientUnits', 'objectBoundingBox'); partOf('Gradient', 'T', 'gradientTransform'); partOf('Gradient', 'E', 'spreadMethod', 'pad'); partOf('LinearGradient', 'L', 'x1 y1 y2', '0%'); partOf('LinearGradient', 'L', 'x2', '100%'); partOf('RadialGradient', 'L', 'cx cy r fx fy', '50%'); partOf('RadialGradient', 'L', 'fr', '0%'); partOf('Stop', 'N', 'offset');
partOf('Pattern', 'E', 'patternUnits', 'objectBoundingBox'); partOf('Pattern', 'E', 'patternContentUnits', 'userSpaceOnUse'); partOf('Pattern', 'T', 'patternTransform'); partOf('ClipPath', 'E', 'clipPathUnits', 'userSpaceOnUse');
partOf('Mask Filter', 'L', 'x y', '-10%'); partOf('Mask Filter', 'L', 'width height', '120%'); partOf('Mask', 'E', 'maskUnits', 'objectBoundingBox'); partOf('Mask', 'E', 'maskContentUnits', 'userSpaceOnUse'); partOf('Filter', 'E', 'filterUnits', 'objectBoundingBox'); partOf('Filter', 'E', 'primitiveUnits', 'userSpaceOnUse');
partOf('Marker', 'L', 'refX refY'); partOf('Marker', 'L', 'markerWidth markerHeight', '3'); partOf('Marker', 'E', 'markerUnits', 'strokeWidth'); partOf('Marker', 'E', 'orientType', 'angle'); partOf('Marker', 'A', 'orientAngle');
partOf('FEBlend FEColorMatrix FEComponentTransfer FEComposite FEConvolveMatrix FEDiffuseLighting FEDisplacementMap FEDropShadow FEFlood FEGaussianBlur FEImage FEMerge FEMorphology FEOffset FESpecularLighting FETile FETurbulence', 'F', 'x y width height result');
partOf('FEBlend FEColorMatrix FEComponentTransfer FEComposite FEConvolveMatrix FEDiffuseLighting FEDisplacementMap FEDropShadow FEGaussianBlur FEMergeNode FEMorphology FEOffset FESpecularLighting FETile', 'S', 'in1'); partOf('FEBlend FEComposite FEDisplacementMap', 'S', 'in2');
partOf('FEBlend', 'E', 'mode', 'normal'); partOf('FEColorMatrix', 'E', 'type', 'matrix'); partOf('FEColorMatrix', 'NL', 'values'); partOf('ComponentTransferFunction', 'E', 'type', 'identity'); partOf('ComponentTransferFunction', 'NL', 'tableValues'); partOf('ComponentTransferFunction', 'N', 'slope amplitude exponent', 1); partOf('ComponentTransferFunction', 'N', 'intercept offset');
partOf('FEComposite', 'E', 'operator', 'over'); partOf('FEComposite', 'N', 'k1 k2 k3 k4'); partOf('FEConvolveMatrix', 'I', 'orderX orderY', 3); partOf('FEConvolveMatrix', 'I', 'targetX targetY'); partOf('FEConvolveMatrix', 'NL', 'kernelMatrix'); partOf('FEConvolveMatrix', 'N', 'divisor', 1); partOf('FEConvolveMatrix', 'N', 'bias kernelUnitLengthX kernelUnitLengthY'); partOf('FEConvolveMatrix', 'E', 'edgeMode', 'duplicate'); partOf('FEConvolveMatrix', 'B', 'preserveAlpha');
partOf('FEDiffuseLighting FESpecularLighting', 'N', 'surfaceScale', 1); partOf('FEDiffuseLighting FESpecularLighting', 'N', 'kernelUnitLengthX kernelUnitLengthY'); partOf('FEDiffuseLighting', 'N', 'diffuseConstant', 1); partOf('FESpecularLighting', 'N', 'specularConstant specularExponent', 1); partOf('FEDistantLight', 'N', 'azimuth elevation'); partOf('FEPointLight FESpotLight', 'N', 'x y z'); partOf('FESpotLight', 'N', 'pointsAtX pointsAtY pointsAtZ limitingConeAngle'); partOf('FESpotLight', 'N', 'specularExponent', 1);
partOf('FEDisplacementMap', 'N', 'scale'); partOf('FEDisplacementMap', 'E', 'xChannelSelector yChannelSelector', 'A'); partOf('FEDropShadow', 'N', 'dx dy stdDeviationX stdDeviationY', 2); partOf('FEOffset', 'N', 'dx dy'); partOf('FEGaussianBlur', 'N', 'stdDeviationX stdDeviationY'); partOf('FEGaussianBlur', 'E', 'edgeMode', 'none'); partOf('FEMorphology', 'N', 'radiusX radiusY'); partOf('FEMorphology', 'E', 'operator', 'erode'); partOf('FETurbulence', 'N', 'baseFrequencyX baseFrequencyY seed'); partOf('FETurbulence', 'I', 'numOctaves', 1); partOf('FETurbulence', 'E', 'stitchTiles', 'noStitch'); partOf('FETurbulence', 'E', 'type', 'turbulence');

// later: n G refuse bad define listed tagged make named matrixOf document getComputedStyle DOMPoint DOMRect SVGElement NodeList OF WAIT classes
function makeDrawings() {
  const secret = v => { if (v !== WAIT) refuse('Illegal constructor'); }, finite = v => { v = +v; return isFinite(v) ? v : refuse('this takes a number'); };
  const word = v => { const a = Math.abs(v); return v === 0 ? '0' : Number.isInteger(v) && a < 1e15 ? String(v) : String(+v.toPrecision(Math.max(6, Math.ceil(Math.log10(a)) || 0))).replace('e+', 'e'); };
  const NUM = '[+-]?(?:\\d*\\.\\d+|\\d+)(?:e[+-]?\\d+)?', GAP = '\\s*,?\\s*', C = {}, OWN = {}, kinds = {};
  const made = (name, s) => { const x = new C[name](WAIT); x[OF] = s; s.me = x; return x; };
  const fixed = s => { if (s.ro) bad('this can only be read', 'NoModificationAllowedError'); };
  // An object that stands for an attribute, or for one item in it. It looks whether that was changed before it answers, and says so when it is changed itself.
  const fit = (s, v) => v && s.kind === kinds.length && v[0] < 0 && /^(width|height|r|rx|ry)$/.test(s.name) ? null : v;
  const look = s => { if (s.list) s.list.sync(); else if (s.at) { const raw = s.at.getAttribute(s.name); if (raw !== s.raw) { s.raw = raw; s.put((raw === null ? null : fit(s, s.kind.read(raw))) ?? s.kind.read(s.usual ?? '') ?? s.kind.zero()); } } };
  const said = s => { if (s.list) s.list.save(); else if (s.at) { const text = s.kind.write(s); s.raw = fit(s, s.v ?? []) ? text : undefined; s.at.setAttribute(s.name, text); } };
  const reads = (name, o, sets = {}) => {
    const K = C[name] ??= { [name]: class { constructor(k) { secret(k); } } }[name];
    const own = x => { const s = x?.[OF]; if (!s || !(x instanceof K)) refuse(`this is no ${name}`); look(s); return s; };
    for (const k of new Set([...Object.keys(o), ...Object.keys(sets)])) n.pair(K.prototype, k, function () { return o[k](own(this)); }, sets[k] && function (v) { const s = own(this); fixed(s); sets[k](s, v); said(s); });
    OWN[name] = own; return K;
  };
  const constants = (K, start, names, from = 0) => names.split(' ').forEach((k, i) => { for (const x of [K, K.prototype]) define(x, start + k, { value: from + i, enumerable: true }); });
  const simple = s => { s.put = v => { s.v = v; }; return s; };

  // ── numbers, lengths and angles ──
  reads('SVGNumber', { value: s => s.v }, { value(s, v) { s.v = finite(v); } });
  kinds.number = { is: x => x instanceof C.SVGNumber, make: () => { const s = simple({ v: 0 }); made('SVGNumber', s); return s; }, zero: () => 0, write: s => word(s.v), sep: ' ', copy: s => s.v,
    list: raw => { const l = raw.trim(); return l === '' ? [] : new RegExp(`^${NUM}(${GAP}${NUM})*$`, 'i').test(l) ? l.match(new RegExp(NUM, 'gi')).map(Number) : null; } };
  // A length is `[number, unit, unit as it is written]`.
  const UNITS = ['', '', '%', 'em', 'ex', 'px', 'cm', 'mm', 'in', 'pt', 'pc'], INCH = { px: 1, cm: 96 / 2.54, mm: 96 / 25.4, in: 96, pt: 4 / 3, pc: 16, q: 96 / 101.6 };
  const LENGTH = new RegExp(`^(${NUM})([a-z]*|%)$`, 'i'), MORE = /^(rem|ch|ic|cap|lh|rlh|q|[sld]?v(w|h|i|b|min|max))$/;
  const readLength = t => { const m = LENGTH.exec(t.trim()); if (!m) return null; const u = m[2].toLowerCase(), i = u === '' ? 1 : UNITS.indexOf(u); return i > 0 ? [+m[1], i, u] : MORE.test(u) ? [+m[1], 0, u] : null; };
  const across = name => /^(x|dx|cx|fx|rx|width|x1|x2|refX|markerWidth|startOffset|textLength)$/.test(name) ? 0 : /^(y|dy|cy|fy|ry|height|y1|y2|refY|markerHeight)$/.test(name) ? 1 : 2;
  let pen;
  // How long one of a unit is for the element it is on.
  function unitOf(s, u) {
    if (u === '') return 1; if (INCH[u]) return INCH[u]; const el = s.on;
    if (u === '%') {
      if (!el) return 1; const box = el.ownerSVGElement, v = box?.viewBox.baseVal; let w = 0, h = 0;
      if (el?.localName === 'svg' && !box) { const p = el.parentElement?.getBoundingClientRect(); w = p?.width ?? 0; h = p?.height ?? 0; } else if (v?.width) { w = v.width; h = v.height; } else if (box) { w = box.width.baseVal.value; h = box.height.baseVal.value; }
      return (s.way === 0 ? w : s.way === 1 ? h : Math.hypot(w, h) / Math.SQRT2) / 100;
    }
    const view = /^[sld]?v(.*)$/.exec(u)?.[1]; if (view) { const { innerWidth: w, innerHeight: h } = G; return { w, h, i: w, b: h, min: Math.min(w, h), max: Math.max(w, h) }[view] / 100; }
    const of = u[0] === 'r' ? document.documentElement : el?.isConnected ? el : null, css = of && getComputedStyle(of), size = css ? parseFloat(css.fontSize) : 16;
    if (u === 'em' || u === 'rem') return size; if (/lh$/.test(u)) return css && css.lineHeight !== 'normal' ? parseFloat(css.lineHeight) : size * 1.2;
    pen ??= new G.OffscreenCanvas(1, 1).getContext('2d'); pen.font = css ? `${css.fontStyle} ${css.fontWeight} ${css.fontSize} ${css.fontFamily}` : '16px serif'; const m = pen.measureText({ ch: '0', ex: 'x', cap: 'H', ic: '水' }[u]);
    return u === 'ch' || u === 'ic' ? m.width : m.actualBoundingBoxAscent;
  }
  const lengthIn = s => s.name === 'width' && s.on?.localName === 'svg' && s.v[1] === 2 && !s.on.ownerSVGElement ? s.on.getBoundingClientRect().width * s.v[0] / (s.raw === null ? 100 : s.v[0] || 1) : s.name === 'height' && s.on?.localName === 'svg' && s.v[1] === 2 && !s.on.ownerSVGElement ? s.on.getBoundingClientRect().height * s.v[0] / (s.raw === null ? 100 : s.v[0] || 1) : s.v[0] * unitOf(s, s.v[2]);
  reads('SVGLength', { unitType: s => s.v[1], value: lengthIn, valueInSpecifiedUnits: s => s.v[0], valueAsString: s => word(s.v[0]) + s.v[2] },
    { value(s, v) { v = finite(v); const k = unitOf(s, s.v[2]); if (!k) bad('there is nothing to go by', 'InvalidStateError'); s.v = [v / k, s.v[1], s.v[2]]; }, valueInSpecifiedUnits(s, v) { s.v = [finite(v), s.v[1], s.v[2]]; }, valueAsString(s, v) { s.v = readLength(String(v)) ?? bad(`\`${v}\` is no length`, 'SyntaxError'); } });
  const unitAt = u => { u = (+u || 0) & 0xFFFF; return u > 0 && u < 11 ? u : bad('there is no such unit', 'NotSupportedError'); };
  Object.assign(C.SVGLength.prototype, {
    newValueSpecifiedUnits(u, v) { if (arguments.length < 2) refuse('this takes a unit and a number'); const s = OWN.SVGLength(this); fixed(s); v = finite(v); u = unitAt(u); s.v = [v, u, UNITS[u]]; said(s); },
    convertToSpecifiedUnits(u) { if (!arguments.length) refuse('this takes a unit'); const s = OWN.SVGLength(this); fixed(s); u = unitAt(u); const v = lengthIn(s), k = unitOf(s, UNITS[u]); if (!k) bad('there is nothing to go by', 'NotSupportedError'); s.v = [v / k, u, UNITS[u]]; said(s); },
  });
  constants(C.SVGLength, 'SVG_LENGTHTYPE_', 'UNKNOWN NUMBER PERCENTAGE EMS EXS PX CM MM IN PT PC');
  kinds.length = { is: x => x instanceof C.SVGLength, make: () => { const s = simple({ v: [0, 1, ''], way: 2 }); made('SVGLength', s); return s; }, zero: () => [0, 1, ''], read: readLength, write: s => word(s.v[0]) + s.v[2], sep: ' ', copy: s => s.v,
    list: raw => { const l = raw.trim(); if (l === '') return []; const o = []; for (const t of l.split(/\s*,\s*|\s+/)) { const v = readLength(t); if (!v) return null; o.push(v); } return o; } };
  const TURNS = ['', '', 'deg', 'rad', 'grad'], DEG = { '': 1, deg: 1, rad: 180 / Math.PI, grad: 0.9, turn: 360 }, most = v => Math.min(Math.max(v, -3.4028234663852886e38), 3.4028234663852886e38);
  const readAngle = t => { const m = new RegExp(`^(${NUM})(deg|rad|grad|turn)?$`, 'i').exec(t.trim()); if (!m) return null; const u = (m[2] ?? '').toLowerCase(); return [+m[1], u === '' ? 1 : Math.max(TURNS.indexOf(u), 0), u]; };
  reads('SVGAngle', { unitType: s => s.v[1], value: s => most(s.v[0] * DEG[s.v[2]]), valueInSpecifiedUnits: s => s.v[0], valueAsString: s => word(s.v[0]) + s.v[2] },
    { value(s, v) { s.v = [most(finite(v) / DEG[s.v[2]]), s.v[1], s.v[2]]; }, valueInSpecifiedUnits(s, v) { s.v = [finite(v), s.v[1], s.v[2]]; }, valueAsString(s, v) { s.v = readAngle(String(v)) ?? bad(`\`${v}\` is no angle`, 'SyntaxError'); } });
  const turnAt = u => { u = (+u || 0) & 0xFFFF; return u > 0 && u < 5 ? u : bad('there is no such unit', 'NotSupportedError'); };
  Object.assign(C.SVGAngle.prototype, {
    newValueSpecifiedUnits(u, v) { if (arguments.length < 2) refuse('this takes a unit and a number'); const s = OWN.SVGAngle(this); fixed(s); v = finite(v); u = turnAt(u); s.v = [v, u, TURNS[u]]; said(s); },
    convertToSpecifiedUnits(u) { if (!arguments.length) refuse('this takes a unit'); const s = OWN.SVGAngle(this); fixed(s); u = turnAt(u); s.v = [most(most(s.v[0] * DEG[s.v[2]]) / DEG[TURNS[u]]), u, TURNS[u]]; said(s); },
  });
  constants(C.SVGAngle, 'SVG_ANGLETYPE_', 'UNKNOWN UNSPECIFIED DEG RAD GRAD');
  kinds.angle = { make: () => { const s = simple({ v: [0, 1, ''] }); made('SVGAngle', s); return s; }, zero: () => [0, 1, ''], read: readAngle, write: s => word(s.v[0]) + s.v[2] };

  // ── points, boxes and transforms ──
  // Those of the page, told whom to ask and whom to tell.
  const tied = (x, s, kind) => { s.me = x; s.kind = kind; const l = x[OF]; l.look = () => look(s); l.hear = () => said(s); s.put = v => { v.forEach((k, i) => { l[i] = k; }); }; define(l, 'fixed', { get: () => s.ro, configurable: true }); s.l = l; l.s = s; return s; };
  kinds.point = { is: x => x instanceof DOMPoint, make: () => tied(new DOMPoint(), {}, kinds.point), state: x => x[OF].s ?? tied(x, {}, kinds.point), zero: () => [0, 0], write: s => `${word(s.l[0])} ${word(s.l[1])}`, sep: ' ', copy: s => [s.l[0], s.l[1]],
    list: raw => { const l = raw.trim().replace(/\s*,$/, ''); if (l === '') return []; if (!new RegExp(`^${NUM}(${GAP}${NUM})*$`, 'i').test(l)) return null; const k = l.match(new RegExp(NUM, 'gi')).map(Number), o = []; for (let i = 0; i + 1 < k.length; i += 2) o.push([k[i], k[i + 1]]); return o; } };
  kinds.rect = { make: () => tied(new DOMRect(), {}, kinds.rect), zero: () => [0, 0, 0, 0], read: raw => { const l = kinds.number.list(raw); return l?.length === 4 ? l : null; }, write: s => s.l.slice(0, 4).map(word).join(' ') };
  const WAYS = { matrix: 1, translate: 2, scale: 3, rotate: 4, skewX: 5, skewY: 6 }, MANY = { matrix: [6], translate: [1, 2], scale: [1, 2], rotate: [1, 3], skewX: [1], skewY: [1] };
  const rad = v => v * Math.PI / 180, flat = m => [m.a, m.b, m.c, m.d, m.e, m.f];
  const spread = ([k, l]) => { const id = matrixOf([1, 0, 0, 1, 0, 0]); return k === 1 ? l : k === 2 ? [1, 0, 0, 1, l[0], l[1] ?? 0] : k === 3 ? [l[0], 0, 0, l[1] ?? l[0], 0, 0] : k === 4 ? flat(id.translate(l[1] ?? 0, l[2] ?? 0).rotate(l[0]).translate(-(l[1] ?? 0), -(l[2] ?? 0))) : k === 5 ? [1, 0, Math.tan(rad(l[0])), 1, 0, 0] : [1, Math.tan(rad(l[0])), 0, 1, 0, 0]; };
  const readMoves = raw => {
    const o = [], one = new RegExp(`\\s*,?\\s*(matrix|translate|scale|rotate|skewX|skewY)\\s*\\(\\s*(${NUM}(?:${GAP}${NUM})*)\\s*\\)\\s*`, 'y'); let at = 0;
    raw = raw.trim(); while (at < raw.length) { one.lastIndex = at; const m = one.exec(raw); if (!m) return null; const l = m[2].match(new RegExp(NUM, 'gi')).map(Number); if (!MANY[m[1]].includes(l.length)) return null; o.push([WAYS[m[1]], l]); at = one.lastIndex; } return o;
  };
  reads('SVGTransform', { type: s => s.v[0], angle: s => s.v[0] > 3 ? s.v[1][0] : 0, matrix: s => {
    if (!s.m) { s.m = matrixOf(spread(s.v)); const x = s.m[OF]; x.look = () => look(s); define(x, 'fixed', { get: () => s.ro, configurable: true }); x.hear = () => { s.v = [1, flat(s.m)]; said(s); }; } return s.m; } });
  const turns = (k, f) => { C.SVGTransform.prototype[k] = { [k](...l) { if (l.length < f.length) refuse('something is missing here'); const s = OWN.SVGTransform(this); fixed(s); s.put(f(...l.map(k === 'setMatrix' ? x => x : finite))); said(s); } }[k]; };
  turns('setMatrix', m => [1, flat(m === undefined ? matrixOf([1, 0, 0, 1, 0, 0]) : G.DOMMatrix.fromMatrix(named(m)))]); turns('setTranslate', (x, y) => [2, [x, y]]); turns('setScale', (x, y) => [3, [x, y]]); turns('setRotate', (a, x, y) => [4, x || y ? [a, x, y] : [a]]); turns('setSkewX', a => [5, [a]]); turns('setSkewY', a => [6, [a]]);
  constants(C.SVGTransform, 'SVG_TRANSFORM_', 'UNKNOWN MATRIX TRANSLATE SCALE ROTATE SKEWX SKEWY');
  kinds.transform = { is: x => x instanceof C.SVGTransform, zero: () => [1, [1, 0, 0, 1, 0, 0]], write: s => `${Object.keys(WAYS)[s.v[0] - 1]}(${s.v[1].map(word).join(' ')})`, sep: ' ', copy: s => s.v, list: readMoves,
    make: () => { const s = { v: [1, [1, 0, 0, 1, 0, 0]], m: null }; s.put = v => { s.v = v; if (s.m) { const m = spread(v), to = s.m[OF].m; [0, 1, 4, 5, 12, 13].forEach((i, k) => { to[i] = m[k]; }); } }; made('SVGTransform', s); return s; } };
  const ALIGN = 'none xMinYMin xMidYMin xMaxYMin xMinYMid xMidYMid xMaxYMid xMinYMax xMidYMax xMaxYMax'.split(' '), upTo = (v, hi) => { v = +v & 0xFFFF; return v > 0 && v <= hi ? v : refuse('there is no such value'); };
  reads('SVGPreserveAspectRatio', { align: s => s.v[0], meetOrSlice: s => s.v[1] }, { align(s, v) { s.v = [upTo(v, 10), s.v[1]]; }, meetOrSlice(s, v) { s.v = [s.v[0], upTo(v, 2)]; } });
  constants(C.SVGPreserveAspectRatio, 'SVG_PRESERVEASPECTRATIO_', 'UNKNOWN NONE XMINYMIN XMIDYMIN XMAXYMIN XMINYMID XMIDYMID XMAXYMID XMINYMAX XMIDYMAX XMAXYMAX'); constants(C.SVGPreserveAspectRatio, 'SVG_MEETORSLICE_', 'UNKNOWN MEET SLICE');
  kinds.ratio = { make: () => { const s = simple({ v: [6, 1] }); made('SVGPreserveAspectRatio', s); return s; }, zero: () => [6, 1], write: s => ALIGN[s.v[0] - 1] + (s.v[0] > 1 || s.v[1] > 1 ? [' meet', ' slice'][s.v[1] - 1] : ''),
    read: raw => { const m = /^\s*(\w+)(?:\s+(meet|slice))?\s*$/.exec(raw), i = m ? ALIGN.indexOf(m[1]) : -1; return i < 0 ? null : [i + 1, m[2] === 'slice' ? 2 : 1]; } };

  // ── lists ──
  kinds.string = { is: () => true, sep: ' ', write: s => s, list: raw => raw.trim() === '' ? [] : raw.trim().split(/[\s,]+/) };
  const plain = kinds.string;
  class Row {
    constructor(at, name, kind, ro) { this.at = at; this.name = name; this.kind = kind; this.ro = ro; this.items = []; this.raw = null; this.sep = name === 'systemLanguage' ? ', ' : kind.sep; this.way = across(name); }
    sync() {
      const raw = this.at.getAttribute(this.name); if (raw === this.raw) return; this.raw = raw; const l = (raw === null ? [] : this.kind.list(raw)) ?? [];
      if (this.kind === plain) { this.items = l; return; }
      for (const s of this.items.splice(l.length)) s.list = null;
      l.forEach((v, i) => { if (this.items[i]) this.items[i].put(v); else { const s = this.kind.make(); s.put(v); this.items.push(this.tie(s)); } });
    }
    tie(s) { s.list = this; s.ro = this.ro; s.on = this.at; s.way = this.way; s.name = this.name; return s; }
    save() { this.raw = this.items.map(s => this.kind.write(s)).join(this.sep); this.at.setAttribute(this.name, this.raw); }
    // What is put in: itself when it is free, else one like it.
    taken(x) { if (this.kind === plain) return String(x); if (!this.kind.is(x)) refuse('this is of another kind than what is in the list'); let s = this.kind.state ? this.kind.state(x) : x[OF]; if (s.list || s.at) { look(s); const y = this.kind.make(); y.put(this.kind.copy(s)); s = y; } return this.tie(s); }
    shown(s) { return this.kind === plain ? s : s.me; }
    gone(s) { if (this.kind !== plain) s.list = null; return this.shown(s); }
  }
  const at = (l, i) => { i >>>= 0; if (i >= l.items.length) bad('there is no such item', 'IndexSizeError'); return i; }, need = (a, k) => { if (a.length < k) refuse('something is missing here'); };
  const LISTS = {
    clear() { const l = open(this); fixed(l); for (const s of l.items) l.gone(s); l.items = []; l.save(); },
    initialize(x) { const l = open(this); need(arguments, 1); fixed(l); const s = l.taken(x); for (const o of l.items) l.gone(o); l.items = [s]; l.save(); return l.shown(s); },
    getItem(i) { const l = open(this); need(arguments, 1); return l.shown(l.items[at(l, i)]); },
    insertItemBefore(x, i) { const l = open(this); need(arguments, 2); fixed(l); const s = l.taken(x); l.items.splice(Math.min(i >>> 0, l.items.length), 0, s); l.save(); return l.shown(s); },
    replaceItem(x, i) { const l = open(this); need(arguments, 2); fixed(l); if (l.kind !== plain && !l.kind.is(x)) refuse('this is of another kind than what is in the list'); i = at(l, i); const s = l.taken(x); l.gone(l.items[i]); l.items[i] = s; l.save(); return l.shown(s); },
    removeItem(i) { const l = open(this); need(arguments, 1); fixed(l); i = at(l, i); const [s] = l.items.splice(i, 1), x = l.gone(s); l.save(); return x; },
    appendItem(x) { const l = open(this); need(arguments, 1); fixed(l); const s = l.taken(x); l.items.push(s); l.save(); return l.shown(s); },
  };
  const open = x => { const l = x?.[OF]; if (!(l instanceof Row)) refuse('this is no list of a drawing'); l.sync(); return l; };
  for (const k of ['Number', 'Length', 'Point', 'Transform', 'String']) {
    const name = `SVG${k}List`, K = C[name] = { [name]: class { constructor(k) { secret(k); } } }[name]; Object.assign(K.prototype, LISTS); for (const k of ['length', 'numberOfItems']) n.pair(K.prototype, k, function () { return open(this).items.length; });
    define(K.prototype, Symbol.iterator, { value: Array.prototype.values, writable: true, configurable: true });
  }
  Object.assign(C.SVGTransformList.prototype, {
    createSVGTransformFromMatrix(m) { const s = kinds.transform.make(); s.me.setMatrix(m); return s.me; },
    consolidate() { const l = open(this); fixed(l); if (!l.items.length) return null; let m = matrixOf([1, 0, 0, 1, 0, 0]); for (const s of l.items) m = m.multiply(matrixOf(spread(s.v))); const s = kinds.transform.make(); s.put([1, flat(m)]); for (const o of l.items) l.gone(o); l.items = [l.tie(s)]; l.save(); return s.me; },
  });
  const nth = k => typeof k === 'string' && /^(0|[1-9]\d*)$/.test(k) ? +k : -1;
  const TRAPS = {
    get(t, k, r) { const i = nth(k); if (i < 0) return Reflect.get(t, k, r); const l = open(t); return i < l.items.length ? l.shown(l.items[i]) : undefined; },
    set(t, k, v, r) { const i = nth(k); if (i < 0) return Reflect.set(t, k, v, r === t ? t : r); LISTS.replaceItem.call(t, v, i); return true; },
    has(t, k) { const i = nth(k); return i < 0 ? Reflect.has(t, k) : i < open(t).items.length; }, ownKeys: t => [...open(t).items.keys()].map(String).concat(Reflect.ownKeys(t)), deleteProperty: (t, k) => { const i = nth(k); return i < 0 ? Reflect.deleteProperty(t, k) : i >= open(t).items.length; },
    getOwnPropertyDescriptor(t, k) { const i = nth(k); if (i < 0) return Reflect.getOwnPropertyDescriptor(t, k); const l = open(t); return i < l.items.length ? { value: l.shown(l.items[i]), writable: true, enumerable: true, configurable: true } : undefined; },
  };
  const listOn = (el, name, kind, K, ro) => { const x = new C[K](WAIT); x[OF] = new Row(el, name, kinds[kind], ro); return new Proxy(x, TRAPS); };

  // ── what an element gives ──
  const ENUMS = {
    Units: 'userSpaceOnUse objectBoundingBox', spreadMethod: 'pad reflect repeat', lengthAdjust: 'spacing spacingAndGlyphs', method: 'align stretch', spacing: 'auto exact', side: 'left right', mode: 'normal multiply screen darken lighten overlay color-dodge color-burn hard-light soft-light difference exclusion hue saturation color luminosity',
    feColorMatrix: 'matrix saturate hueRotate luminanceToAlpha', feFunc: 'identity table discrete linear gamma', feTurbulence: 'fractalNoise turbulence', feComposite: 'over in out atop xor arithmetic lighter', feMorphology: 'erode dilate', edgeMode: 'duplicate wrap none', Selector: 'R G B A', stitchTiles: 'stitch noStitch', markerUnits: 'userSpaceOnUse strokeWidth',
  };
  for (const k of Object.keys(ENUMS)) ENUMS[k] = ENUMS[k].split(' ');
  const wordsFor = (el, name) => ENUMS[name] ?? (/Units$/.test(name) ? ENUMS.Units : /Selector$/.test(name) ? ENUMS.Selector : ENUMS[el.localName] ?? ENUMS.feFunc);
  // One with a value of its own, in `baseVal`, and the same to read only in `animVal`.
  const twice = (name, make) => { const x = new C[name](WAIT); let a, b; x[OF] = { base: () => a ??= make(false), anim: () => b ??= make(true) }; return x; };
  const once = (name, get, set) => { const x = new C[name](WAIT); x[OF] = { base: get, anim: get, set }; return x; };
  for (const k of 'String Number Integer Boolean Enumeration Length Angle Rect PreserveAspectRatio NumberList LengthList TransformList'.split(' ')) {
    const name = 'SVGAnimated' + k, K = C[name] = { [name]: class { constructor(k) { secret(k); } } }[name], own = x => x?.[OF]?.base ? x[OF] : refuse(`this is no ${name}`);
    n.pair(K.prototype, 'baseVal', function () { return own(this).base(); }, 'String Number Integer Boolean Enumeration'.includes(k) ? function (v) { own(this).set(v); } : undefined); n.pair(K.prototype, 'animVal', function () { return own(this).anim(); });
  }
  const one = (el, name, kind, ro, usual) => { const s = kinds[kind].make(); Object.assign(s, { kind: kinds[kind], at: el, on: el, name, usual, ro, raw: undefined, way: across(name) }); return s.me; };
  const PAIR = /^(kernelUnitLength|baseFrequency|stdDeviation|radius|order)([XY])$/;
  function numberOn(el, name, usual = 0, whole) {
    const m = PAIR.exec(name), i = m?.[2] === 'Y' ? 1 : 0, at = m ? m[1] : name, both = () => { const l = kinds.number.list(el.getAttribute(at) ?? ''); return !l || !l.length || l.length > 2 ? null : l; };
    const get = m ? () => { const l = both(); return l ? l[i] ?? l[0] : usual; } : () => { const s = (el.getAttribute(at) ?? '').trim(), p = /%$/.test(s) && at === 'offset'; return new RegExp(`^${NUM}$`, 'i').test(p ? s.slice(0, -1) : s) && (!whole || /^[+-]?\d+$/.test(s)) ? p ? parseFloat(s) / 100 : +s : usual; };
    return once(whole ? 'SVGAnimatedInteger' : 'SVGAnimatedNumber', get, v => { v = whole ? +v | 0 : finite(v); if (m) { const l = both() ?? [usual, usual], o = [l[0], l[1] ?? l[0]]; o[i] = v; el.setAttribute(at, o.map(word).join(' ')); } else el.setAttribute(at, word(v)); });
  }
  const orient = el => { const s = (el.getAttribute('orient') ?? '').trim(); return s === 'auto' ? 1 : s === 'auto-start-reverse' ? 3 : 2; };
  function of(el, name, kind, usual) {
    switch (kind) {
      case 'L': return twice('SVGAnimatedLength', ro => one(el, name, 'length', ro, usual ?? '0'));
      case 'LL': return twice('SVGAnimatedLengthList', ro => listOn(el, name, 'length', 'SVGLengthList', ro)); case 'NL': return twice('SVGAnimatedNumberList', ro => listOn(el, name, 'number', 'SVGNumberList', ro));
      case 'T': return twice('SVGAnimatedTransformList', ro => listOn(el, name, 'transform', 'SVGTransformList', ro)); case 'PL': return listOn(el, 'points', 'point', 'SVGPointList', name !== 'points'); case 'SL': return listOn(el, name, 'string', 'SVGStringList', false);
      case 'R': return twice('SVGAnimatedRect', ro => one(el, name, 'rect', ro, '0 0 0 0')); case 'P': return twice('SVGAnimatedPreserveAspectRatio', ro => one(el, name, 'ratio', ro)); case 'A': return twice('SVGAnimatedAngle', ro => one(el, 'orient', 'angle', ro, '0'));
      case 'N': return numberOn(el, name, usual, false); case 'I': return numberOn(el, name, usual, true); case 'B': return once('SVGAnimatedBoolean', () => el.getAttribute(name) === 'true', v => el.setAttribute(name, !!v));
      case 'F': return name === 'result' ? of(el, name, 'S') : of(el, name, 'L', name === 'x' || name === 'y' ? '0%' : '100%');
      case 'S': { const at = name === 'in1' ? 'in' : name, key = () => at === 'href' && !el.hasAttribute('href') && el.hasAttribute('xlink:href') ? 'xlink:href' : at; return once('SVGAnimatedString', () => el.getAttribute(key()) ?? '', v => el.setAttribute(key(), String(v))); }
      case 'E': {
        if (name === 'orientType') return once('SVGAnimatedEnumeration', () => orient(el), v => { v = +v & 0xFFFF; if (v < 1 || v > 3) refuse('there is no such value'); el.setAttribute('orient', v === 1 ? 'auto' : v === 3 ? 'auto-start-reverse' : orient(el) === 2 ? el.getAttribute('orient') ?? '0' : '0'); });
        const l = wordsFor(el, name); return once('SVGAnimatedEnumeration', () => (l.indexOf(el.getAttribute(name)) + 1) || l.indexOf(usual) + 1, v => { v = +v & 0xFFFF; if (v < 1 || v > l.length) refuse('there is no such value'); el.setAttribute(name, l[v - 1]); });
      }
    }
  }
  C.SVGUnitTypes = { SVGUnitTypes: class { constructor() { refuse('Illegal constructor'); } } }.SVGUnitTypes; constants(C.SVGUnitTypes, 'SVG_UNIT_TYPE_', 'UNKNOWN USERSPACEONUSE OBJECTBOUNDINGBOX');
  for (const k of Object.keys(C)) tagged(listed(C[k]));
  for (const s of [
    'Gradient SVG_SPREADMETHOD_ UNKNOWN PAD REFLECT REPEAT', 'TextContent LENGTHADJUST_ UNKNOWN SPACING SPACINGANDGLYPHS', 'TextPath TEXTPATH_METHODTYPE_ UNKNOWN ALIGN STRETCH', 'TextPath TEXTPATH_SPACINGTYPE_ UNKNOWN AUTO EXACT', 'TextPath TEXTPATH_SIDETYPE_ UNKNOWN LEFT RIGHT', 'Marker SVG_MARKERUNITS_ UNKNOWN USERSPACEONUSE STROKEWIDTH', 'Marker SVG_MARKER_ORIENT_ UNKNOWN AUTO ANGLE AUTO_START_REVERSE',
    'FEBlend SVG_FEBLEND_MODE_ UNKNOWN NORMAL MULTIPLY SCREEN DARKEN LIGHTEN OVERLAY COLOR_DODGE COLOR_BURN HARD_LIGHT SOFT_LIGHT DIFFERENCE EXCLUSION HUE SATURATION COLOR LUMINOSITY', 'FEColorMatrix SVG_FECOLORMATRIX_TYPE_ UNKNOWN MATRIX SATURATE HUEROTATE LUMINANCETOALPHA', 'ComponentTransferFunction SVG_FECOMPONENTTRANSFER_TYPE_ UNKNOWN IDENTITY TABLE DISCRETE LINEAR GAMMA',
    'FEComposite SVG_FECOMPOSITE_OPERATOR_ UNKNOWN OVER IN OUT ATOP XOR ARITHMETIC LIGHTER', 'FEConvolveMatrix SVG_EDGEMODE_ UNKNOWN DUPLICATE WRAP NONE', 'FEGaussianBlur SVG_EDGEMODE_ UNKNOWN DUPLICATE WRAP NONE', 'FEDisplacementMap SVG_CHANNEL_ UNKNOWN R G B A', 'FEMorphology SVG_MORPHOLOGY_OPERATOR_ UNKNOWN ERODE DILATE', 'FETurbulence SVG_TURBULENCE_TYPE_ UNKNOWN FRACTALNOISE TURBULENCE', 'FETurbulence SVG_STITCHTYPE_ UNKNOWN STITCH NOSTITCH', 'SVG SVG_ZOOMANDPAN_ UNKNOWN DISABLE MAGNIFY', 'View SVG_ZOOMANDPAN_ UNKNOWN DISABLE MAGNIFY',
  ]) { const [k, start, ...l] = s.split(' '); constants(classes[`SVG${k}Element`], start, l.join(' ')); }

  Object.assign(classes.SVGMarkerElement.prototype, { setOrientToAuto() { this.setAttribute('orient', 'auto'); }, setOrientToAngle(a) { this.setAttribute('orient', kinds.angle.write(OWN.SVGAngle(a))); } });

  // Boxes stand for the shapes in them here.
  const seen = (svg, el) => { const b = el.getBBox(), m = svg.getScreenCTM()?.inverse().multiply(el.getScreenCTM()); if (!m) return null; return new G.DOMQuad(...[[b.x, b.y], [b.right, b.y], [b.right, b.bottom], [b.x, b.bottom]].map(([x, y]) => new DOMPoint(x, y).matrixTransform(m))).getBounds(); };
  const meet = (svg, el, r, inside) => { if (!(el instanceof SVGElement)) refuse('this takes an element of a drawing'); const b = svg.contains(el) && !/^(g|svg|defs|use)$/.test(el.localName) && el.getBBox ? seen(svg, el) : null; if (!b) return false; return inside ? b.left >= r.left && b.right <= r.right && b.top >= r.top && b.bottom <= r.bottom : b.left <= r.right && b.right >= r.left && b.top <= r.bottom && b.bottom >= r.top; };
  const meets = (svg, r, at, inside) => { const o = make(NodeList.prototype), l = [...(at ?? svg).querySelectorAll('*')].filter(x => x.namespaceURI === svg.namespaceURI && meet(svg, x, r, inside)); l.forEach((x, i) => { o[i] = x; }); define(o, 'length', { value: l.length }); return o; };
  return { ...C, of, meet, meets, fresh: k => kinds[k].make().me };
}
