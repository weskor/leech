// ── forms ──

const FAULTS = 'valueMissing typeMismatch patternMismatch tooLong tooShort rangeUnderflow rangeOverflow stepMismatch badInput customError'.split(' ');
// What is wrong with a field, asked anew each time.
class ValidityState { constructor(key, f) { if (key !== WAIT) refuse('Illegal constructor'); this[OF] = f; } get valid() { const o = this[OF](); return !FAULTS.some(k => o[k]); } }
for (const k of FAULTS) define(ValidityState.prototype, k, { get() { return !!this[OF]()[k]; }, configurable: true });
listed(ValidityState);
const SKIPS = { hidden: 1, reset: 1, button: 1, image: 1 };
function willCheck(at) {
  const tag = at.localName, type = tag === 'input' ? n.type(at) : tag;
  if (tag === 'output' || tag === 'fieldset' || tag === 'object' || (tag === 'button' && at.type !== 'submit') || (tag === 'input' && SKIPS[type]) || n.off(at)) return false;
  if (tag !== 'select' && tag !== 'button' && at.hasAttribute('readonly')) return false;
  return !at.closest('datalist');
}

const idIn = (r, id) => r.getElementById ? r.getElementById(id) : n.find(r, '[id]').find(x => x.id === id) ?? null;
// The words of an option: not those of a script or of what hangs in a picture.
const shownText = at => { let s = ''; for (const x of at.childNodes) if (x.nodeType === 3 || x.nodeType === 4) s += x.data; else if (x.nodeType === 1 && !(x.localName === 'script' && (x.namespaceURI === SPACES[0] || x.namespaceURI === SPACES[1])) && !(x.localName === 'img' && x.namespaceURI === SPACES[0])) s += shownText(x); return s; };

// Days, times and numbers as fields write them. `scale` is how long one step is, `usual` the step without `step`, and `zero` where steps start.
const DAY = 86400000, STEPS = { number: [1, 1, 0], range: [1, 1, 0], date: [DAY, 1, 0], month: [1, 1, 0], week: [7 * DAY, 1, -3 * DAY], time: [1000, 60, 0], 'datetime-local': [1000, 60, 0] };
const NUMBER = /^-?(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][-+]?\d+)?$/, two = x => String(x).padStart(2, '0');
const readNumber = s => s !== null && s !== undefined && NUMBER.test(s) && Number.isFinite(+s) ? +s : NaN;
const dayOf = (y, m, d) => { const t = new Date(0); t.setUTCFullYear(y, m - 1, d); return y > 0 && m > 0 && m < 13 && d > 0 && t.getUTCMonth() === m - 1 && t.getUTCDate() === d ? +t : NaN; };
const clockOf = s => { const m = /^(\d\d):(\d\d)(?::(\d\d)(?:\.(\d{1,3}))?)?$/.exec(s); return m && m[1] < 24 && m[2] < 60 && (m[3] ?? 0) < 60 ? ((+m[1] * 60 + +m[2]) * 60 + +(m[3] ?? 0)) * 1000 + +(m[4] ?? '').padEnd(3, '0') : NaN; };
const firstWeek = y => { const t = dayOf(y, 1, 4); return t - ((new Date(t).getUTCDay() + 6) % 7) * DAY; };
function toNumber(type, s) {
  let m;
  if (s === null || s === undefined) return NaN;
  if (type === 'number' || type === 'range') return readNumber(s);
  if (type === 'time') return clockOf(s);
  if (type === 'date') return (m = /^(\d{4,})-(\d\d)-(\d\d)$/.exec(s)) ? dayOf(+m[1], +m[2], +m[3]) : NaN;
  if (type === 'month') return (m = /^(\d{4,})-(\d\d)$/.exec(s)) && +m[1] > 0 && m[2] > 0 && m[2] < 13 ? (m[1] - 1970) * 12 + (m[2] - 1) : NaN;
  if (type === 'week') return (m = /^(\d{4,})-W(\d\d)$/.exec(s)) && +m[1] > 0 && m[2] > 0 && firstWeek(+m[1]) + (m[2] - 1) * 7 * DAY < firstWeek(+m[1] + 1) ? firstWeek(+m[1]) + (m[2] - 1) * 7 * DAY : NaN;
  if (type === 'datetime-local') return (m = /^(\d{4,})-(\d\d)-(\d\d)[T ](.*)$/.exec(s)) ? dayOf(+m[1], +m[2], +m[3]) + clockOf(m[4]) : NaN;
  return NaN;
}
function fromNumber(type, x) {
  if (type === 'number' || type === 'range') return String(x);
  if (type === 'month') { const y = 1970 + Math.floor(x / 12); return `${String(y).padStart(4, '0')}-${two(((x % 12) + 12) % 12 + 1)}`; }
  const t = new Date(x), y = t.getUTCFullYear(), day = `${String(y).padStart(4, '0')}-${two(t.getUTCMonth() + 1)}-${two(t.getUTCDate())}`;
  const s = t.getUTCSeconds(), ms = t.getUTCMilliseconds(), clock = `${two(t.getUTCHours())}:${two(t.getUTCMinutes())}` + (s || ms ? ':' + two(s) + (ms ? '.' + String(ms).padStart(3, '0').replace(/0+$/, '') : '') : '');
  if (type === 'date') return day;
  if (type === 'time') return clock;
  if (type === 'datetime-local') return day + 'T' + clock;
  let k = y + 1; while (firstWeek(k) > x) k--;
  return `${String(k).padStart(4, '0')}-W${two(Math.floor((x - firstWeek(k)) / (7 * DAY)) + 1)}`;
}
function stepsOf(at, type) {
  const [scale, usual, zero] = STEPS[type], by = at.getAttribute('step'), v = readNumber(by);
  const lo = toNumber(type, at.getAttribute('min')), hi = toNumber(type, at.getAttribute('max')), own = toNumber(type, at.getAttribute('value'));
  return { step: by !== null && by.toLowerCase() === 'any' ? 0 : (v > 0 ? v : usual) * scale, base: !Number.isNaN(lo) ? lo : !Number.isNaN(own) ? own : zero, lo: type === 'range' && Number.isNaN(lo) ? 0 : lo, hi: type === 'range' && Number.isNaN(hi) ? 100 : hi };
}
// Sums of tenths come out a hair off, so what is as good as a whole step is one.
const offStep = (x, o) => { if (!o.step) return 0; const k = (x - o.base) / o.step, r = Math.round(k); return Math.abs(k - r) < 1e-7 * Math.max(1, Math.abs(r) * 1e-6) ? 0 : k - Math.floor(k); };

const EMAIL = /^[\w.!#$%&'*+/=?^`{|}~-]+@[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?(?:\.[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?)*$/i;
const patterns = new Map();
const patternOf = p => { let r = patterns.get(p); if (r === undefined) { r = null; try { new RegExp(p, 'v'); r = new RegExp(`^(?:${p})$`, 'v'); } catch (_) {} patterns.set(p, r); } return r; };
function faultsOf(at) {
  const own = at[FACE];
  if (own) return own[PATH];
  const o = { customError: !!at[WAIT] }, tag = at.localName;
  if (tag === 'button' || tag === 'output' || tag === 'fieldset' || tag === 'object') return o;
  const type = tag === 'input' ? n.type(at) : tag, asks = at.hasAttribute('required');
  if (type === 'select') { if (asks) { const all = n.options(at), on = at.multiple ? all.filter(x => n.ticked(x)) : [n.chosen(at)].filter(Boolean), first = all[0]; o.valueMissing = !on.length || (!at.multiple && (+at.getAttribute('size') || 1) === 1 && on[0] === first && first.value === '' && !first.closest('optgroup, select')?.matches('optgroup')); } return o; }
  if (type === 'checkbox') { o.valueMissing = asks && !at.checked; return o; }
  if (type === 'radio') { const g = n.group(at); o.valueMissing = !!at.getAttribute('name') && (asks || g.some(x => x.hasAttribute('required'))) && !at.checked && !g.some(x => x.checked); return o; }
  if (type === 'file') { o.valueMissing = asks && !at.files.length; return o; }
  if (type === 'hidden' || type === 'submit' || type === 'image' || type === 'reset' || type === 'button') return o;
  const v = at.value;
  if (type !== 'range' && type !== 'color') o.valueMissing = asks && v === '' && !n.off(at) && !at.hasAttribute('readonly');
  if (v === '') { if (dater && isDated(at)) o.badInput = dater.partly(at); else if (type === 'number') o.badInput = typedText(at) !== ''; return o; }
  if (type === 'email') o.typeMismatch = !(at.hasAttribute('multiple') ? v.split(',') : [v]).every(x => EMAIL.test(x));
  if (type === 'url') o.typeMismatch = !URL.canParse(v);
  if (type === 'textarea' || TEXTS[type]) {
    const p = type === 'textarea' ? null : at.getAttribute('pattern'), r = p === null ? null : patternOf(p);
    if (r) o.patternMismatch = !(type === 'email' && at.hasAttribute('multiple') ? v.split(',') : [v]).every(x => r.test(x));
    if (at[IN] === true) { const most = parseInt(at.getAttribute('maxlength'), 10), least = parseInt(at.getAttribute('minlength'), 10); if (most >= 0) o.tooLong = v.length > most; if (least >= 0) o.tooShort = v.length < least; }
  }
  if (STEPS[type]) {
    const x = toNumber(type, v), q = stepsOf(at, type), around = type === 'time' && q.hi < q.lo;
    o.rangeUnderflow = around ? x < q.lo && x > q.hi : x < q.lo; o.rangeOverflow = around ? x < q.lo && x > q.hi : x > q.hi;
    o.stepMismatch = offStep(x, q) !== 0;
  }
  return o;
}
const SAYS = { customError: '', valueMissing: 'Please fill out this field.', typeMismatch: 'Please enter a value of the right kind.', patternMismatch: 'Please match the requested format.', tooLong: 'Please shorten this text.', tooShort: 'Please lengthen this text.', rangeUnderflow: 'The value is too low.', rangeOverflow: 'The value is too high.', stepMismatch: 'Please enter a valid value.', badInput: 'Please enter a value.' };
class Checked {
  get validity() { return this[VALID] ??= new ValidityState(WAIT, () => faultsOf(this)); }
  get willValidate() { return willCheck(this); }
  get validationMessage() { if (!willCheck(this)) return ''; if (this[WAIT]) return this[WAIT]; const o = faultsOf(this); if (o.badInput && this.localName === 'input' && n.type(this) === 'number') return 'Please enter a number.'; for (const k in o) if (o[k]) return SAYS[k]; return ''; }
  setCustomValidity(s) { if (!arguments.length) refuse('`setCustomValidity` takes a text'); this[WAIT] = String(s).replace(/\r\n?/g, '\n'); n.owe(); }
  checkValidity() { return !willCheck(this) || this.validity.valid || (fire(this, 'invalid', { cancelable: true }), false); }
  reportValidity() { const ok = this.checkValidity(); if (!ok) focusOn(this, true); return ok; }
  get form() { return n.form(this); }
  get labels() { return this.localName === 'input' && n.type(this) === 'hidden' ? null : labelList(this); }
}
const labelList = at => { const all = at[LISTS] || (at[LISTS] = make(null)); return all.labels ??= n.list(() => labelsOf(at), NodeList.prototype); };
const labelsOf = at => { const r = n.root(at, false); return n.tagged(r, 'label').filter(l => l.control === at); };
const controlled = bare(Checked);

// Where someone types, in fields with text.
class Typed {
  get selectionStart() { return canPick(this) ? caretOf(this)[0] : null; }
  set selectionStart(v) { mustPick(this); v >>>= 0; this.setSelectionRange(v, Math.max(v, this.selectionEnd), this.selectionDirection); }
  get selectionEnd() { return canPick(this) ? caretOf(this)[1] : null; }
  set selectionEnd(v) { mustPick(this); this.setSelectionRange(this.selectionStart, v, this.selectionDirection); }
  // Where there is no way, browsers outside the Mac say that it is forward.
  get selectionDirection() { return canPick(this) ? this[QUIET] === 'backward' ? 'backward' : 'forward' : null; }
  set selectionDirection(v) { mustPick(this); this.setSelectionRange(this.selectionStart, this.selectionEnd, v); }
  setSelectionRange(a, b, way) { if (arguments.length < 2) refuse('`setSelectionRange` takes a start and an end'); mustPick(this); picked(this, a >>> 0, b >>> 0, way); }
  setRangeText(s, a, b, how = 'preserve') {
    if (!arguments.length) refuse('`setRangeText` takes a text');
    if (arguments.length === 2) refuse('`setRangeText` takes a start and an end');
    mustPick(this);
    if (!['select', 'start', 'end', 'preserve'].includes(how = String(how))) refuse(`no way \`${how}\` to go on`);
    s = String(s);
    const v = this.value;
    let from = this.selectionStart, to = this.selectionEnd;
    if (a === undefined) { a = from; b = to; } else { a >>>= 0; b >>>= 0; if (a > b) bad('the end stands before the start', 'IndexSizeError'); }
    a = Math.min(a, v.length); b = Math.min(b, v.length);
    n.setValue(this, v.slice(0, a) + s + v.slice(b));
    const end = a + s.length, by = s.length - (b - a);
    if (how === 'select') { from = a; to = end; } else if (how === 'start') from = to = a; else if (how === 'end') from = to = end; else { from = from > b ? from + by : from > a ? a : from; to = to > b ? to + by : to > a ? end : to; }
    picked(this, from, to);
  }
  // A number and an address keep what is picked to themselves, but `select()` picks in them too.
  select() { if (focused !== this) focusOn(this, false); if (isField(this)) { picked(this, 0, typedText(this).length); showCaret(this, typedText(this).length); } }
}
define(Typed.prototype, 'textLength', { get() { return this.value.length; }, configurable: true, enumerable: true });
const PICKS = new Set(['text', 'search', 'url', 'tel', 'password']);
const canPick = at => at.localName === 'textarea' || PICKS.has(n.type(at)), mustPick = at => { if (!canPick(at)) bad('nothing can be picked in this kind of field', 'InvalidStateError'); };
const aimless = at => { if (at[QUIET] !== undefined) at[QUIET] = 'none'; };
// The text may have become shorter since.
// What stands in a field: a number or address that is not finished yet stays as typed, whatever `value` says of it.
const typedText = at => (at.localName === 'input' && (n.type(at) === 'number' || n.type(at) === 'email') && n.hasValue(at) ? n.value(at) : at.value);
const caretOf = at => { const [a, b] = n.caret(at) ?? [0, 0], len = b ? typedText(at).length : 0; return [Math.min(a, len), Math.min(b, len)]; };
// What is picked in a field from here on; it says so when that is something else than before.
function picked(at, a, b, way, hand) {
  const len = typedText(at).length, was = caretOf(at), how = at[QUIET] || 'none';
  b = Math.min(b, len); a = Math.min(a, b);
  way = way === 'forward' || way === 'backward' ? way : 'none';
  if (way === 'none') aimless(at); else at[QUIET] = way;
  n.setCaret(at, a, b); n.redraw(); line.upper = false;
  if (at === focused && selection[BESIDE] !== at) selection[STOOD](at);
  if (was[0] === a && was[1] === b && how === way) return;
  // Which way a caret looks is not told of.
  if (was[0] !== a || was[1] !== b || a !== b) pickedSoon(at);
  if (!hand) later(() => fire(at, 'select', { bubbles: true })); else if (a !== b && !pressed) fire(at, 'select', { bubbles: true });
}
// The same by hand: only what has letters in it is told, for the pointer not before it is up.
const pickBy = (at, a, b, way) => picked(at, a, b, way, true);
// A field with a caret, also one that cannot be changed.
const isField = x => !!x && (x.localName === 'textarea' || (x.localName === 'input' && (!!TEXTS[n.type(x)] || n.type(x) === 'number')));
const pickedIn = new Set();
function pickedSoon(at) { if (pickedIn.has(at)) return; pickedIn.add(at); later(() => { pickedIn.delete(at); fire(at, 'selectionchange', { bubbles: true }); }); }
const typedIn = bare(Typed);
const TEXTS = { text: 1, search: 1, tel: 1, url: 1, email: 1, password: 1 };

// What a value of a field becomes, as `number` only takes numbers.
const strip = v => v.replace(/^[ \t\n\f\r]+|[ \t\n\f\r]+$/g, '');
function clean(at, type, v) {
  if (type === 'number') return Number.isNaN(readNumber(v)) ? '' : v;
  if (type === 'color') return colourValue(at, v);
  if (type === 'range') return ranged(at, v);
  if (type === 'email' && at.hasAttribute('multiple')) return v.split(',').map(strip).join(',');
  if (type === 'email' || type === 'url') return strip(v.replace(/[\r\n]/g, ''));
  if (TEXTS[type]) return v.replace(/[\r\n]/g, '');
  if (STEPS[type]) { const x = toNumber(type, v); return Number.isNaN(x) ? '' : type === 'datetime-local' ? fromNumber(type, x) : v; }
  return v;
}
function colourValue(at, v) {
  const wide = at.colorSpace === 'display-p3', clear = at.hasAttribute('alpha');
  if (!wide && !clear && /^#[\da-f]{6}$/i.test(v)) return v.toLowerCase();
  const got = n.colour(v), c = got ? got.split(' ').map(Number) : [0, 0, 0, 1, 0, 0, 0], within = c.slice(0, 3).map(x => Math.min(1, Math.max(0, x)));
  if (!wide && !clear) return '#' + within.map(x => Math.round(x * 255).toString(16).padStart(2, '0')).join('');
  const short = x => String(+x.toFixed(6) + 0);
  return `color(${wide ? 'display-p3' : 'srgb'} ${(wide ? c.slice(4) : within).map(short).join(' ')}${clear && c[3] !== 1 ? ' / ' + short(c[3]) : ''})`;
}
function ranged(at, v) {
  const o = stepsOf(at, 'range'), hi = Math.max(o.lo, o.hi);
  let x = readNumber(v);
  if (Number.isNaN(x)) x = o.lo + (hi - o.lo) / 2;
  x = Math.min(hi, Math.max(o.lo, x));
  if (offStep(x, o)) { x = o.base + Math.round((x - o.base) / o.step) * o.step; if (x > hi) x -= o.step; if (x < o.lo) x += o.step; x = +x.toFixed(10); }
  else if (NUMBER.test(v) && +v === x) return v;
  return String(x);
}
const modeOf = t => t === 'hidden' || t === 'submit' || t === 'image' || t === 'reset' || t === 'button' ? 0 : t === 'checkbox' || t === 'radio' ? 1 : t === 'file' ? 2 : 3;
element('Input', 'input', 'accept alt alpha? webkitdirectory? incremental? colorSpace=limited-srgb,display-p3 defaultValue defaultChecked? dirName disabled? formEnctype formMethod formNoValidate? formTarget max maxLength#! min minLength#! multiple? name pattern placeholder readOnly? required? size#>20 src@ step popoverTargetAction align useMap', class extends HTMLElement {
  get type() { return n.type(this); }
  set type(v) { const kind = n.type(this), picks = canPick(this), was = modeOf(kind), old = was === 3 ? this.value : ''; this.setAttribute('type', v); const now = modeOf(n.type(this)); if (was === 3 && now < 2 && old !== '') this.setAttribute('value', old); if (was !== 3 && now === 3) n.setValue(this, null);
    if (n.type(this) === kind) return;
    if (now === 3 && n.hasValue(this)) n.setValue(this, this.value);
    if (!picks && canPick(this)) { n.setCaret(this, 0, 0); aimless(this); }
    if (focused === this && n.canType(this)) lit(this, true, true);
  }
  get value() {
    const t = n.type(this);
    if (t === 'hidden' || t === 'submit' || t === 'button' || t === 'reset' || t === 'image') return this.getAttribute('value') ?? '';
    if (t === 'checkbox' || t === 'radio') return this.getAttribute('value') ?? 'on';
    if (t === 'file') { const f = this[OF]?.[0]; return f ? 'C:\\fakepath\\' + f.name : ''; }
    return clean(this, t, n.value(this));
  }
  set value(v) {
    v = v === null ? '' : String(v);
    const t = n.type(this);
    if (t === 'file') { if (v !== '') bad('a file is chosen by the user', 'InvalidStateError'); this[OF] = undefined; return; }
    if (t === 'hidden' || t === 'submit' || t === 'button' || t === 'reset' || t === 'image' || t === 'checkbox' || t === 'radio') { this.setAttribute('value', v); return; }
    v = clean(this, t, v);
    const old = this.value;
    n.setValue(this, v);
    if (dater && isDated(this)) dater.forget(this);
    if (old !== v) { const [a, b] = caretOf(this); n.setCaret(this, v.length, v.length); aimless(this); if (n.here(this) && (a !== v.length || b !== v.length)) pickedSoon(this); }
  }
  get checked() { return n.ticked(this); }
  set checked(v) { tick(this, !!v); }
  get indeterminate() { return n.bit(this, 8192); }
  set indeterminate(v) { n.setBit(this, 8192, !!v); }
  get files() { return n.type(this) === 'file' ? this[OF] || (this[OF] = fixed([], FileList)) : null; }
  get webkitEntries() { return []; }
  set files(v) { if (v === null || v === undefined) return; if (!(v instanceof FileList)) refuse('`files` takes a `FileList`'); if (n.type(this) === 'file') this[OF] = v; }
  get list() { const id = this.getAttribute('list'); const l = id ? idIn(n.root(this, false), id) : null; return l && l.localName === 'datalist' ? l : null; }
  get valueAsNumber() { const t = n.type(this); return STEPS[t] ? toNumber(t, this.value) : NaN; }
  set valueAsNumber(x) { const t = n.type(this); x = +x; if (Math.abs(x) === Infinity) refuse('that is no number a field can have'); if (!STEPS[t]) bad('this field holds no number', 'InvalidStateError'); this.value = Number.isNaN(x) ? '' : fromNumber(t, x); }
  get valueAsDate() { const t = n.type(this); if (!['date', 'month', 'week', 'time'].includes(t)) return null; const x = toNumber(t, this.value); return Number.isNaN(x) ? null : new Date(t === 'month' ? Date.UTC(1970, x) : x); }
  set valueAsDate(d) { if (d !== null && d !== undefined && typeof d !== 'object') refuse('`valueAsDate` takes a `Date`'); const t = n.type(this); if (!['date', 'month', 'week', 'time'].includes(t)) bad('this field holds no day', 'InvalidStateError'); if (d !== null && !(d instanceof Date)) refuse('`valueAsDate` takes a `Date`'); this.value = d === null || Number.isNaN(+d) ? '' : t === 'month' ? fromNumber(t, (d.getUTCFullYear() - 1970) * 12 + d.getUTCMonth()) : t === 'time' ? fromNumber(t, ((+d % DAY) + DAY) % DAY) : fromNumber(t, +d); }
  get width() { return sideOf(this, 'width'); } set width(v) { sizeSet(this, 'width', v); } get height() { return sideOf(this, 'height'); } set height(v) { sizeSet(this, 'height', v); }
  stepUp(k = 1) { stepBy(this, k); } stepDown(k = 1) { stepBy(this, -k); }
  showPicker() {
    const t = n.type(this);
    if (n.off(this) || (this.readOnly && (TEXTS[t] || t === 'number' || isDated(this)))) bad('this field cannot be used', 'InvalidStateError');
    spendAct();
    if (picksFrom(this)) dates().open(this); else if (t === 'file') this.click(); else if (this.list) n.missing('the list of a `<datalist>`');
  }
  get popoverTargetElement() { return byRef(this, 'popovertarget'); } set popoverTargetElement(x) { setRef(this, 'popovertarget', x); }
});
const sideOf = (at, k) => n.type(at) !== 'image' ? 0 : n.measure(at, 6) ? n.measure(at, k === 'width' ? 2 : 3) : Math.max(0, wholeIn(at.getAttribute(k)) || 0);
// What is in a list by the number, on the list itself: `fill` puts in what is there now.
class DataTransferItem {
  constructor(key, kind, type, what) { if (key !== WAIT) refuse('Illegal constructor'); this[OF] = { kind, type, what }; }
  get kind() { return this[OF].kind; } get type() { return this[OF].type; }
  getAsFile() { return this[OF].kind === 'file' && !this[OF].shut ? this[OF].what : null; }
  getAsString(f) { if (this[OF].kind === 'string' && f) later(() => f(this[OF].what)); }
  webkitGetAsEntry() { return null; }
}
class DataTransferItemList {
  constructor(key, all) { if (key !== WAIT) refuse('Illegal constructor'); this[OF] = all; }
  get length() { return this[OF].list.length; }
  add(x, type) {
    const all = this[OF];
    if (all.shut) return null;
    if (x instanceof File) { const i = new DataTransferItem(WAIT, 'file', x.type, x); all.list.push(i); restocked(all); return i; }
    if (arguments.length < 2) refuse('`add` takes a file, or a text and its type');
    type = lowered(String(type));
    if (all.list.some(i => i.kind === 'string' && i.type === type)) bad('there is text of that type already', 'NotSupportedError');
    const i = new DataTransferItem(WAIT, 'string', type, String(x)); all.list.push(i); restocked(all); return i;
  }
  remove(k) { if (this[OF].shut) bad('this data cannot be changed', 'InvalidStateError'); if ((k >>>= 0) >= this.length) return; this[OF].list.splice(k, 1); restocked(this[OF]); }
  clear() { if (this[OF].shut || !this.length) return; this[OF].list.length = 0; restocked(this[OF]); }
}
define(DataTransferItemList.prototype, Symbol.iterator, { value: AP[Symbol.iterator], writable: true, configurable: true });
function restocked(all) { const { items, list } = all; for (const k of Object.keys(items)) { if (!list.includes(items[k])) items[k][OF] = { kind: '', type: '', what: null }; delete items[k]; } list.forEach((x, k) => define(items, k, { value: x, enumerable: true, configurable: true })); all.files = null; all.types = null; }
const MIME = s => { s = lowered(strip(String(s))); return s === 'text' ? 'text/plain' : s === 'url' ? 'text/uri-list' : s.replace(/^(text\/(?:plain|uri-list));.*/s, '$1'); };
class DataTransfer {
  constructor() { const all = { list: [], files: null, types: null, drop: 'none', may: 'none' }; all.items = new DataTransferItemList(WAIT, all); this[OF] = all; }
  get items() { return this[OF].items; }
  get dropEffect() { return this[OF].drop; } set dropEffect(v) { if (['none', 'copy', 'link', 'move'].includes(v = String(v))) this[OF].drop = v; }
  get effectAllowed() { return this[OF].may; } set effectAllowed(v) { if (!this[OF].shut && ['none', 'copy', 'copyLink', 'copyMove', 'link', 'linkMove', 'move', 'all', 'uninitialized'].includes(v = String(v))) this[OF].may = v; }
  get files() { return this[OF].files ??= fixed(this[OF].shut === 'hidden' ? [] : this[OF].list.filter(x => x.kind === 'file').map(x => x[OF].what), FileList); }
  get types() { const l = this[OF].list; return this[OF].types ??= Object.freeze([...l.filter(x => x.kind === 'string').map(x => x.type), ...(l.some(x => x.kind === 'file') ? ['Files'] : [])]); }
  getData(type) { if (!arguments.length) refuse('`getData` takes a type'); if (this[OF].shut === 'hidden') return ''; const to = MIME(type), x = this[OF].list.find(i => i.kind === 'string' && i.type === to), s = x ? x[OF].what : ''; return lowered(strip(String(type))) === 'url' ? s.split(/\r?\n/).find(l => l && l[0] !== '#') ?? '' : s; }
  setData(type, s) { if (arguments.length < 2) refuse('`setData` takes a type and a text'); if (this[OF].shut) return; type = MIME(type); const l = this[OF].list, k = l.findIndex(i => i.kind === 'string' && i.type === type); if (k >= 0) l.splice(k, 1); l.push(new DataTransferItem(WAIT, 'string', type, String(s))); restocked(this[OF]); }
  clearData(type) { const all = this[OF]; if (all.shut) return; if (type !== undefined) type = MIME(type); all.list = all.list.filter(i => i.kind !== 'string' || (type !== undefined && i.type !== type)); restocked(all); }
  setDragImage(x, dx, dy) { if (!(x instanceof Element)) refuse('`setDragImage` takes an element'); if (!this[OF].shut) this[OF].shown = [x, wholeIn(dx) || 0, wholeIn(dy) || 0]; }
}
const FileList = long(class FileList { item(k) { return this[k >>> 0] ?? null; } });
define(FileList.prototype, Symbol.iterator, { value: AP[Symbol.iterator], writable: true, configurable: true });
function stepBy(at, k) {
  const t = n.type(at);
  if (!STEPS[t]) bad('this field has no steps', 'InvalidStateError');
  const o = stepsOf(at, t), { step, base, lo, hi } = o;
  k = toInt(k, 32);
  if (!step) bad('this field has no steps', 'InvalidStateError');
  const least = Number.isNaN(lo) ? -Infinity : lo, most = Number.isNaN(hi) ? Infinity : hi, up = x => base + Math.ceil((x - base) / step - 1e-9) * step, down = x => base + Math.floor((x - base) / step + 1e-9) * step;
  if (least > most || (least !== -Infinity && most !== Infinity && up(least) > most)) return;
  const was = toNumber(t, at.value) || 0;
  let x = was;
  const asked = k;
  // One between two steps goes to the next one first, and from there on the rest of the way.
  if (k !== 0 && offStep(x, o)) { x = k > 0 ? up(x) : down(x); k -= Math.sign(k); }
  x += k * step;
  if (x < least) x = up(least);
  if (x > most) x = down(most);
  if (asked > 0 && at.value !== '' && x < was) return;
  at.value = fromNumber(t, +x.toFixed(10));
}
// Ticks a box; of radio buttons that go together only one is, which Blood sees to.
const tick = (at, yes) => n.setTicked(at, yes);
// Elements that a script pointed at stand here, as the attribute is empty then. One is only told where it is in a tree around `at`.
const pointedAt = new WeakMap();
const setRef = (at, name, x) => {
  if (x === null || x === undefined) { at.removeAttribute(name); return; }
  if (!(x instanceof Element)) refuse('this takes an element');
  at.setAttribute(name, '');
  if (!pointedAt.has(at)) pointedAt.set(at, {});
  pointedAt.get(at)[name] = x;
};
const byRef = (at, name) => {
  const id = at.getAttribute(name);
  if (id === null) return null;
  const x = id === '' ? pointedAt.get(at)?.[name] : null;
  return x ? within(at, n.root(x, false)) ? x : null : n.root(at, false).getElementById?.(id) ?? null;
};

element('TextArea', 'textarea', 'cols#~20 dirName disabled? maxLength#! minLength#! name placeholder readOnly? required? rows#~2 wrap', class extends HTMLElement {
  get type() { return 'textarea'; }
  get value() { return n.value(this).replace(/\r\n?/g, '\n'); }
  set value(v) { v = v === null ? '' : String(v).replace(/\r\n?/g, '\n'); const old = this.value; n.setValue(this, v); if (old !== v) { const [a, b] = caretOf(this); n.setCaret(this, v.length, v.length); aimless(this); if (n.here(this) && (a !== v.length || b !== v.length)) pickedSoon(this); } }
  get defaultValue() { return ownText(this); }
  set defaultValue(v) { this.textContent = String(v); }
});
element('Button', 'button', 'disabled? formEnctype formMethod formNoValidate? formTarget name value popoverTargetAction', class extends HTMLElement { get type() { const t = lowered(this.getAttribute('type') ?? ''); return t === 'submit' || t === 'reset' || t === 'button' ? t : this.hasAttribute('command') || this.hasAttribute('commandfor') ? 'button' : 'submit'; } set type(v) { this.setAttribute('type', v); } get command() { const v = this.getAttribute('command') ?? '', w = lowered(v); return v.startsWith('--') ? v : ['toggle-popover', 'show-popover', 'hide-popover', 'close', 'request-close', 'show-modal'].includes(w) ? w : ''; } set command(v) { this.setAttribute('command', v); } get popoverTargetElement() { return byRef(this, 'popovertarget'); } set popoverTargetElement(x) { setRef(this, 'popovertarget', x); } get commandForElement() { return byRef(this, 'commandfor'); } set commandForElement(x) { setRef(this, 'commandfor', x); } });
element('Output', 'output', 'name', class extends HTMLElement { get type() { return 'output'; } get value() { return this.textContent; } set value(v) { if (this[OF] === undefined) this[OF] = this.textContent; this.textContent = String(v); } get defaultValue() { return this[OF] ?? this.textContent; } set defaultValue(v) { if (this[OF] === undefined) this.textContent = String(v); else this[OF] = String(v); } get htmlFor() { return wordsOf(this, 'for'); } set htmlFor(v) { wordsOf(this, 'for').value = v; } });
element('FieldSet', 'fieldset', 'disabled? name', class extends HTMLElement { get type() { return 'fieldset'; } get elements() { const all = this[LISTS] || (this[LISTS] = make(null)); return all.elements ??= n.list(() => n.find(this, '*').filter(x => n.canForm(x) && !(x.localName === 'input' && n.type(x) === 'image')), HTMLCollection.prototype, true); } });
element('Legend', 'legend', 'align', class extends HTMLElement { get form() { const f = this.parentNode; return f && f.localName === 'fieldset' ? n.form(f) : null; } });
element('DataList', 'datalist', '', class extends HTMLElement { get options() { return asKept(this, 'options', () => n.tagged(this, 'option')); } });
element('OptGroup', 'optgroup', 'disabled? label');
element('Label', 'label', 'htmlFor', class extends HTMLElement {
  get control() { const id = this.getAttribute('for'); const ok = x => x && (/^(button|input|meter|output|progress|select|textarea)$/.test(x.localName) || x[MAKES]?.own) && !(x.localName === 'input' && n.type(x) === 'hidden') ? x : null; return id !== null ? ok(n.root(this, false).getElementById?.(id)) : n.find(this, '*').find(ok) ?? null; }
  get form() { return this.control ? n.form(this.control) : null; }
});
element('Option', 'option', 'disabled? defaultSelected?', class extends HTMLElement {
  get label() { return this.getAttributeNS(null, 'label') ?? this.text; } set label(v) { this.setAttribute('label', v); }
  get value() { return this.getAttributeNS(null, 'value') ?? this.text; } set value(v) { this.setAttribute('value', v); }
  get text() { return strip(shownText(this)).replace(/[\t\n\f\r ]+/g, ' '); } set text(v) { this.textContent = String(v); }
  get selected() { return n.ticked(this); }
  set selected(v) { n.setTicked(this, !!v); }
  get index() { const s = this.closest('select'); return s ? n.options(s).indexOf(this) : 0; }
  get form() { const s = n.listOf(this); return s ? n.form(s) : null; }
});
let resetByPress = false;
element('Select', 'select', 'disabled? multiple? name required? size#+0', class extends HTMLElement {
  get type() { return this.multiple ? 'select-multiple' : 'select-one'; }
  get options() { const all = this[LISTS] || (this[LISTS] = make(null)); if (!all.options) { all.options = n.list(() => n.options(this), HTMLOptionsCollection.prototype, 2); all.options[OF] = this; } return all.options; }
  get selectedOptions() { return asKept(this, 'chosen', () => this.multiple ? n.options(this).filter(x => n.ticked(x)) : [n.chosen(this)].filter(Boolean)); }
  get selectedIndex() { if (this.multiple) return n.options(this).findIndex(x => n.ticked(x)); const x = n.chosen(this); return x ? n.options(this).indexOf(x) : -1; }
  set selectedIndex(k) { n.choose(this, n.options(this)[toInt(k, 32)]); }
  get value() { const x = this.multiple ? n.options(this).find(x => n.ticked(x)) : n.chosen(this); return x ? x.value : ''; }
  set value(v) { v = String(v); n.choose(this, n.options(this).find(x => x.value === v)); }
  get length() { return n.options(this).length; }
  set length(k) { const l = n.options(this); k = toInt(k, 32) >>> 0; if (k > 100000 && k > l.length) return; for (let i = l.length; i > k; i--) l[i - 1].remove(); for (let i = l.length; i < k; i++) this.appendChild(n.element('option', 0)); }
  item(k) { return n.options(this)[k] ?? null; }
  namedItem(s) { s = String(s); return (s && n.options(this).find(x => x.id === s || x.getAttribute('name') === s)) || null; }
  add(x, before = null) { const at = typeof before === 'number' ? n.options(this)[before] ?? null : before; (at ? at.parentNode : this).insertBefore(x, at); }
  remove(k) { if (arguments.length === 0) { this.parentNode?.removeChild(this); return; } n.options(this)[k]?.remove(); }
  showPicker() { if (n.off(this)) bad('this list cannot be used', 'InvalidStateError'); spendAct(); if (!this.multiple && !(this.size > 1)) n.openMenu(this); }
  [Symbol.iterator]() { return n.options(this).values(); }
});
// `options[k] = x`, `options.length = k` and `select[k] = x`; Blood sends them here, with -1 for the length.
function setOption(to, k, x) {
  const s = to[OF] ?? to, l = n.options(s);
  if (k < 0) { s.length = x; return; }
  if (x === null || x === undefined) { l[k]?.remove(); return; }
  if (!(x instanceof classes.HTMLOptionElement)) refuse('only an option can be put in there');
  if (k < l.length) { l[k].parentNode.replaceChild(x, l[k]); return; }
  if (k > 100000) return;
  s.length = k; s.appendChild(x);
}
Object.defineProperties(HTMLOptionsCollection.prototype, Object.getOwnPropertyDescriptors({ get selectedIndex() { return this[OF].selectedIndex; }, set selectedIndex(v) { this[OF].selectedIndex = v; }, add(x, b) { this[OF].add(x, b); }, remove(k) { this[OF].remove(k); } }));
for (const k of ['Input', 'TextArea', 'Button', 'Output', 'FieldSet', 'Select', 'Object']) n.lend(controlled, classes[`HTML${k}Element`].prototype, true);
for (const k of ['FieldSet', 'Object']) delete classes[`HTML${k}Element`].prototype.labels;
also([classes.HTMLInputElement, classes.HTMLTextAreaElement], typedIn);
for (const k of ['Progress', 'Meter']) define(classes[`HTML${k}Element`].prototype, 'labels', { get() { return labelList(this); }, enumerable: true, configurable: true });

for (const k of ['Input', 'Button']) define(classes[`HTML${k}Element`].prototype, 'formAction', { get() { return this.getAttribute('formaction') ? address(this.getAttribute('formaction')) ?? this.getAttribute('formaction') : n.address(); }, set(v) { this.setAttribute('formaction', v); }, enumerable: true, configurable: true });
const fieldList = f => { const all = f[LISTS] || (f[LISTS] = make(null)); return all.elements ??= n.list(() => n.controls(f).filter(x => !(x.localName === 'input' && n.type(x) === 'image')), HTMLFormControlsCollection.prototype, 3); };
// A field may have any name, that of a method too, so nothing here asks a form by a name.
const fieldsCalled = (f, name) => (f instanceof HTMLFormControlsCollection ? f : fieldList(f)).namedItem(name), resetForm = f => { resetByPress = true; try { HTMLFormElement.prototype.reset.call(f); } finally { resetByPress = false; } };
// What `autocomplete` says once it is read: nothing when a word in it is wrong or does not go with the others.
const FILLS = new Set('name honorific-prefix given-name additional-name family-name honorific-suffix nickname username new-password current-password one-time-code organization-title organization street-address address-line1 address-line2 address-line3 address-level4 address-level3 address-level2 address-level1 country country-name postal-code cc-name cc-given-name cc-additional-name cc-family-name cc-number cc-exp cc-exp-month cc-exp-year cc-csc cc-type transaction-currency transaction-amount language bday bday-day bday-month bday-year sex url photo'.split(' '));
const REACHES = new Set('tel tel-country-code tel-national tel-area-code tel-local tel-local-prefix tel-local-suffix tel-extension email impp'.split(' ')), PLACES = ['home', 'work', 'mobile', 'fax', 'pager'];
function fillWords(at) {
  const l = lowered(at.getAttribute('autocomplete') ?? '').split(/[ \t\n\f\r]+/).filter(Boolean), all = l.join(' ');
  if (l.length === 1 && (l[0] === 'on' || l[0] === 'off')) return at.localName === 'input' && n.type(at) === 'hidden' ? '' : l[0];
  if (l.at(-1) === 'webauthn') { l.pop(); if (!l.length) return all; }
  const last = l.pop();
  if (REACHES.has(last)) { if (PLACES.includes(l.at(-1))) l.pop(); } else if (!FILLS.has(last)) return '';
  if (l.at(-1) === 'shipping' || l.at(-1) === 'billing') l.pop();
  if (l.length && l.at(-1).startsWith('section-')) l.pop();
  return l.length ? '' : all;
}
for (const k of ['Input', 'TextArea', 'Select']) define(classes[`HTML${k}Element`].prototype, 'autocomplete', { get() { return fillWords(this); }, set(v) { this.setAttribute('autocomplete', v); }, enumerable: true, configurable: true });
const HTMLFormElement = element('Form', 'form', 'acceptCharset rel action@ autocomplete=on,off encoding enctype method=get,post,dialog name noValidate? target rel', class extends HTMLElement {
  get elements() { return fieldList(this); }
  get relList() { return wordsOf(this, 'rel'); } set relList(v) { this.relList.value = v; }
  get length() { return fieldList(this).length; }
  submit() { sendForm(this, null); }
  requestSubmit(by) { if (by !== undefined && by !== null) mustSend(by, this); submitForm(this, by ?? null); }
  reset() {
    if (this[QUIET]) return;
    this[QUIET] = true;
    try {
      if (!fire(this, 'reset', { bubbles: true, cancelable: true })) return;
      const faces = [];
      for (const x of n.controls(this)) {
        n.setBit(x, 2048, false);
        if (x[FACE] !== undefined || x[MAKES]) { faces.push(x); continue; }
        if (x.localName === 'select') { n.setTicked(x, undefined); for (const o of n.options(x)) n.setTicked(o, undefined); } else if (x.localName === 'output') { if (x[OF] !== undefined) { x.textContent = x[OF]; x[OF] = undefined; } } else { n.setValue(x, null); if (dater && isDated(x)) dater.forget(x); n.setTicked(x, undefined); if (x.localName === 'input' && n.type(x) === 'file') x[OF] = undefined; }
        x[IN] = undefined;
      }
      for (const x of faces) react(x, 'formResetCallback');
      // A press on a button is told once the script that made it is done.
      if (resetByPress) queueMicrotask(tellOwn); else tellOwn();
    } finally { this[QUIET] = false; }
  }
  checkValidity() { let ok = true; for (const x of n.controls(this)) if (checks(x) && !(x[FACE] ?? x).checkValidity()) ok = false; return ok; }
  reportValidity() { const wrong = n.controls(this).filter(x => checks(x) && FAULTS.some(k => faultsOf(x)[k])), unheard = wrong.filter(x => fire(x, 'invalid', { cancelable: true })); n.owe(); if (unheard.length) focusOn(unheard[0], true); return !wrong.length; }
  [Symbol.iterator]() { return fieldList(this)[Symbol.iterator](); }
});
define(HTMLFormElement.prototype, 'action', { get() { return this.getAttribute('action') ? address(this.getAttribute('action')) ?? this.getAttribute('action') : n.address(); }, set(v) { this.setAttribute('action', v); }, enumerable: true, configurable: true });

const checks = x => x[FACE] ? x[FACE].willValidate : !x[MAKES] && willCheck(x);
function mustSend(by, form) { const t = by instanceof HTMLElement ? by.localName === 'button' ? by.type : by.localName === 'input' ? n.type(by) : '' : ''; if (t !== 'submit' && t !== 'image') refuse('that is no button that sends a form'); if (n.form(by) !== form) bad('the button is not of this form', 'NotFoundError'); }
// `user` is true when a press or a key of someone sends it.
function submitForm(form, by, user) {
  if (!n.here(form) || form[STOP]) return;
  // From a try to send on, every field says whether it is right (`:user-valid`).
  for (const x of n.controls(form)) n.setBit(x, 2048, true);
  if (!form.noValidate && !(by && by.formNoValidate)) { form[STOP] = true; try { if (!form.reportValidity()) return; } finally { form[STOP] = false; } }
  if (send(form, trust(new kinds.SubmitEvent('submit', { bubbles: true, cancelable: true, composed: !!user, submitter: by })))) sendForm(form, by, user);
}
const PLAN = Symbol();
// Forms that are about to go: a link that is followed goes after them, and so instead of them.
let plans = [];
function sendPlans() { while (plans.length) plans.shift()(); }
function sendForm(form, by, user) {
  if (!n.here(form)) return;
  if (n.isBarred('allow-forms')) { n.say('error', 'a form in a `sandbox` without `allow-forms` is not sent'); return; }
  const own = (k, usual) => (by && by.hasAttribute('form' + k) ? by.getAttribute('form' + k) : form.getAttribute(k)) ?? usual;
  const method = own('method', 'get').toLowerCase();
  if (method === 'dialog') { const d = form.closest('dialog'); if (d) d.close(by && by.localName !== 'form' ? by.getAttribute('value') ?? undefined : undefined); return; }
  if (form[LISTS]?.busy) return;
  const data = new FormData(form, by && by.nodeType ? by : null, FORM_SENDS), to = URL.parse(address(own('action', '') || n.address()));
  if (!to) return;
  const rel = (form.getAttribute('rel') ?? '').toLowerCase().split(/\s+/), name = own('target', undefined), w = aimAt(name), ref = rel.includes('noreferrer') ? ['', 'no-referrer'] : undefined, alone = rel.includes('noopener') || !!ref || (/^_blank$/i.test(name ?? document.querySelector('base[target]')?.getAttribute('target') ?? '') && !rel.includes('opener'));
  const send = (at, how, body, kind) => { const o = { post: how === 'post', by: from, user, ref, data: how === 'post' ? data : undefined }; if (w === n.thisFrame()) travel(at, how, body, kind, { ...o, instead: plan.instead }); else if (w >= 0) sendWindow(w, at, false, how, body, kind ?? null, o); else openAt(at, name ?? '', { alone, user, ref, how, body, kind }); };
  // It is sent as the page is written, unless the form says otherwise.
  const set = formCharset(form), written = list => set === '' ? new URLSearchParams(list).toString() : list.map(l => l.map(v => n.formIn(v, set)).join('=')).join('&');
  const line = s => s.replace(/\r\n?|\n/g, '\r\n'), pairs = [...data].map(([k, v]) => [line(k), typeof v === 'string' ? line(v) : v.name]), kind = own('enctype', '').toLowerCase();
  const from = by && by.nodeType ? by : form, o = { by: from, user, how: to.href === n.address() || (!isWhole() && !isActing()) ? 'replace' : 'push' };
  // Sent twice before the page hears of it, it goes once; a script may send it to several frames. What a button does comes in the place of all of that.
  // Who goes elsewhere after that goes there.
  const went = S.went?.[w];
  const plan = o => { const all = form[PLAN] ??= new Map(); if (from !== form) all.clear(); all.set(w, o); plans.push(() => { if (all.get(w) === o) { all.delete(w); if (S.went?.[w] !== went) return; plan.instead = o.how === 'replace'; if (w === n.thisFrame()) { if (!isGone()) setOut(o); } else o.go(); } }); later(sendPlans); };
  if (method !== 'post') { const h = to.hash, at = to.href.replace(/[?#].*$/s, '') + '?' + written(pairs) + h; plan({ ...o, url: at, go: () => send(at, 'get', '') }); return; }
  const [body, type] = kind === 'multipart/form-data' ? bodyOf(data) : kind === 'text/plain' ? [pairs.map(([k, v]) => `${k}=${v}\r\n`).join(''), kind] : [written(pairs), 'application/x-www-form-urlencoded'];
  plan({ ...o, url: to.href, data, go: () => send(to.href, 'post', body, type) });
}
const formCharset = form => { for (const w of (form.getAttribute('accept-charset') ?? '').split(/[\s,]+/)) { const k = w && n.charsetOf(w); if (k) return k === 'utf-8' || k.startsWith('utf-16') ? '' : k; } return writtenIn.startsWith('utf-16') ? '' : writtenIn; };
const FORM_SENDS = Symbol();
class FormData {
  constructor(form, by) {
    // One that goes to the server says in what letters it is written.
    const sends = arguments[2] === FORM_SENDS;
    this[OF] = [];
    if (form === undefined) return;
    // It may be one of another window.
    if (!isNode(form) || form.localName !== 'form') refuse('`FormData` takes a form');
    if (by !== undefined && by !== null) mustSend(by, form);
    const kept = form[LISTS] || (form[LISTS] = make(null));
    if (kept.busy) bad('the form is being read already', 'InvalidStateError');
    kept.busy = true;
    try {
      const put = (k, v) => this[OF].push([sound(k), typeof v === 'string' ? sound(v) : v]);
      for (const x of n.controls(form)) {
        if (n.off(x) || x.closest('datalist')) continue;
        const tag = x.localName, name = x.getAttribute('name') ?? '', type = tag === 'input' ? n.type(x) : tag, button = tag === 'button' || type === 'submit' || type === 'image' || type === 'reset' || type === 'button';
        if (button && x !== by) continue;
        if (type === 'image') { const [a, b] = x[NOW] ?? [0, 0], p = name ? name + '.' : ''; put(p + 'x', String(a)); put(p + 'y', String(b)); continue; }
        if (x[MAKES]) { const v = x[FACE]?.[NOW]; if (v instanceof FormData) for (const [k, y] of v[OF]) put(k, y); else if (v !== null && v !== undefined && name) put(name, v); continue; }
        if (!name || tag === 'fieldset' || tag === 'object' || tag === 'output') continue;
        if ((type === 'checkbox' || type === 'radio') && !x.checked) continue;
        if (tag === 'select') { for (const o of n.options(x)) if ((x.multiple ? n.ticked(o) : o === n.chosen(x)) && !n.off(o)) put(name, o.value); continue; }
        if (type === 'file') { const l = [...x.files]; if (!l.length) put(name, new File([], '', { type: 'application/octet-stream' })); for (const f of l) put(name, f); continue; }
        put(name, type === 'hidden' && name.toLowerCase() === '_charset_' ? n.charsetShown(sends ? formCharset(form) : 'utf-8') : tag === 'button' ? x.getAttribute('value') ?? '' : x.value);
        const way = x.getAttribute('dirname');
        if (way && (tag === 'textarea' || TEXTS[type] || type === 'hidden')) put(way, x.matches(':dir(rtl)') ? 'rtl' : 'ltr');
      }
      fire(form, 'formdata', { bubbles: true, formData: this }, kinds.FormDataEvent);
    } finally { kept.busy = false; }
  }
  append(k, v, as) { if (arguments.length < 2) refuse('`append` takes a name and a value'); this[OF].push(entryOf(k, v, as, arguments.length > 2)); }
  set(k, v, as) { if (arguments.length < 2) refuse('`set` takes a name and a value'); const x = entryOf(k, v, as, arguments.length > 2), i = this[OF].findIndex(y => y[0] === x[0]); if (i < 0) this[OF].push(x); else { this[OF] = this[OF].filter((y, j) => j <= i || y[0] !== x[0]); this[OF][i] = x; } }
  delete(k) { if (!arguments.length) refuse(FEW); this[OF] = this[OF].filter(x => x[0] !== String(k)); }
  get(k) { if (!arguments.length) refuse(FEW); const x = this[OF].find(x => x[0] === String(k)); return x ? x[1] : null; }
  getAll(k) { if (!arguments.length) refuse(FEW); return this[OF].filter(x => x[0] === String(k)).map(x => x[1]); }
  has(k) { if (!arguments.length) refuse(FEW); return this[OF].some(x => x[0] === String(k)); }
  forEach(f, self) { for (const [k, v] of this) f.call(self, v, k, this); }
  entries() { return walkOf(this, x => [x[0], x[1]]); }
  keys() { return walkOf(this, x => x[0]); }
  values() { return walkOf(this, x => x[1]); }
}
define(FormData.prototype, Symbol.iterator, { value: FormData.prototype.entries, writable: true, configurable: true });
function* walkOf(at, f) { for (let i = 0; i < at[OF].length; i++) yield f(at[OF][i]); }
const sound = s => String(s).toWellFormed();
function entryOf(k, v, as, named) { if (v instanceof Blob) return [sound(k), v instanceof File && !named ? v : new File([v], named ? sound(as) : 'blob', { type: v.type, lastModified: v.lastModified })]; if (named) refuse('a text has no file name'); return [sound(k), sound(v)]; }

// ── what an element of the page's own has to itself ──

class CustomStateSet {
  constructor(key, at) { if (key !== WAIT) refuse('Illegal constructor'); this[OF] = new Set(); this[IN] = at; }
  add(k) { this[OF].add(String(k)); n.setMarks(this[IN], [...this[OF]]); return this; }
  delete(k) { const had = this[OF].delete(String(k)); if (had) n.setMarks(this[IN], [...this[OF]]); return had; }
  clear() { this[OF].clear(); n.setMarks(this[IN], []); }
  has(k) { return this[OF].has(String(k)); }
  get size() { return this[OF].size; }
  forEach(f, self) { this[OF].forEach(k => f.call(self, k, k, this)); }
  entries() { return this[OF].entries(); } keys() { return this[OF].keys(); } values() { return this[OF].values(); }
  [Symbol.iterator]() { return this[OF].values(); }
}
listed(CustomStateSet); tagged(CustomStateSet);
class ElementInternals {
  constructor(key, at) { if (key !== WAIT) refuse('Illegal constructor'); this[OF] = at; at[FACE] = this; this[IN] = new CustomStateSet(WAIT, at); this[NOW] = null; this[PATH] = {}; this[STOP] = ''; this[LISTS] = make(null); }
  get shadowRoot() { const s = n.shadowOf(this[OF]); return s && n.shade(s, 16) ? s : null; }
  get states() { return this[IN]; }
  get form() { return (inForms(this), 1) && n.form(this[OF]); }
  get labels() { return (inForms(this), 1) && labelList(this[OF]); }
  setFormValue(v) { if (!arguments.length) refuse('`setFormValue` takes a value'); inForms(this); if (v instanceof FormData) { this[NOW] = new FormData(); this[NOW][OF] = v[OF].map(x => [...x]); } else this[NOW] = v === null || v === undefined ? null : v instanceof Blob ? v : String(v); }
  setValidity(o = {}, text, anchor) {
    inForms(this);
    const now = {}; for (const k of FAULTS) if (o?.[k]) now[k] = true;
    const some = Object.keys(now).length > 0;
    if (some && (text === undefined || String(text) === '')) refuse('something wrong has to be said in words');
    if (anchor !== undefined && !(anchor instanceof HTMLElement)) refuse('what a message points at is an element');
    if (anchor && !(anchor !== this[OF] && within(anchor, n.shadowOf(this[OF]) ?? 0)) && !this[OF].contains(anchor)) bad('what a message points at has to be inside the element', 'NotFoundError');
    this[PATH] = now; this[STOP] = some ? String(text).replace(/\r\n?/g, '\n') : ''; n.owe();
  }
  get validity() { return (inForms(this), 1) && (this[VALID] ??= new ValidityState(WAIT, () => this[PATH])); }
  get validationMessage() { return (inForms(this), 1) && this[STOP]; }
  get willValidate() { inForms(this); const at = this[OF]; return !n.off(at) && !at.hasAttribute('readonly') && !at.closest('datalist'); }
  checkValidity() { return !this.willValidate || !Object.keys(this[PATH]).length || (fire(this[OF], 'invalid', { cancelable: true }), false); }
  reportValidity() { const ok = this.checkValidity(); if (!ok) focusOn(this[OF], true); return ok; }
}
listed(ElementInternals);
for (const k of Object.getOwnPropertyNames(Element.prototype)) if (k === 'role' || /^aria[A-Z]/.test(k)) n.pair(ElementInternals.prototype, k, function () { return this[LISTS][k] ?? null; }, function (v) { this[LISTS][k] = v === null || v === undefined ? null : /Elements$/.test(k) ? Object.freeze([...v]) : /Element$/.test(k) ? v : String(v); });
const inForms = x => x[OF][MAKES]?.own ? true : bad('this element takes no part in forms', 'NotSupportedError');
