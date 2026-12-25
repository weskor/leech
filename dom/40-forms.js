// ── forms ──

class ValidityState { constructor(o) { Object.assign(this, o); this.valid = !Object.values(o).some(Boolean); } }
const SKIPS = { hidden: 1, reset: 1, button: 1, submit: 1, image: 1 };
const willCheck = at => !(at.localName === 'button' || at.localName === 'output' || at.localName === 'fieldset' || at.localName === 'object') && !n.off(at) && !(at.localName === 'input' && SKIPS[n.type(at)]) && !at.hasAttribute('readonly') && !at.closest('datalist');
function faultsOf(at) {
  const o = { valueMissing: false, typeMismatch: false, patternMismatch: false, tooLong: false, tooShort: false, rangeUnderflow: false, rangeOverflow: false, stepMismatch: false, badInput: false, customError: !!at[WAIT] };
  if (!willCheck(at)) return o;
  const type = at.localName === 'input' ? n.type(at) : at.localName, v = at.value, asks = at.hasAttribute('required');
  if (type === 'checkbox') o.valueMissing = asks && !at.checked;
  else if (type === 'radio') { const g = n.group(at); o.valueMissing = g.some(x => x.hasAttribute('required')) && !g.some(x => x.checked); }
  else if (type !== 'range' && type !== 'color') o.valueMissing = asks && v === '';
  if (v === '' || type === 'select') return o;
  if (type === 'email') o.typeMismatch = !v.split(at.hasAttribute('multiple') ? ',' : '\n').every(x => /^[\w.!#$%&'*+/=?^`{|}~-]+@[a-z\d](?:[a-z\d-]*[a-z\d])?(?:\.[a-z\d](?:[a-z\d-]*[a-z\d])?)*$/i.test(x.trim()));
  if (type === 'url') o.typeMismatch = !URL.canParse(v);
  const p = at.getAttribute('pattern');
  if (p !== null && ['text', 'search', 'tel', 'url', 'email', 'password'].includes(type)) try { o.patternMismatch = !new RegExp(`^(?:${p})$`, 'v').test(v); } catch (_) {}
  if (at[IN]) { const most = parseInt(at.getAttribute('maxlength'), 10), least = parseInt(at.getAttribute('minlength'), 10); if (most >= 0) o.tooLong = v.length > most; if (least >= 0) o.tooShort = v.length < least; }
  if (type === 'number' || type === 'range') {
    const x = +v, lo = parseFloat(at.getAttribute('min')), hi = parseFloat(at.getAttribute('max')), by = at.getAttribute('step'), step = by === 'any' ? 0 : parseFloat(by) > 0 ? parseFloat(by) : 1;
    if (x < lo) o.rangeUnderflow = true; if (x > hi) o.rangeOverflow = true;
    if (step) { const k = (x - (Number.isNaN(lo) ? parseFloat(at.getAttribute('value')) || 0 : lo)) / step; o.stepMismatch = Math.abs(k - Math.round(k)) > 1e-7; }
  } else if (['date', 'month', 'week', 'time', 'datetime-local'].includes(type)) { const lo = at.getAttribute('min'), hi = at.getAttribute('max'); if (lo && v < lo) o.rangeUnderflow = true; if (hi && v > hi) o.rangeOverflow = true; }
  return o;
}
const SAYS = { customError: '', valueMissing: 'Please fill out this field.', typeMismatch: 'Please enter a value of the right kind.', patternMismatch: 'Please match the requested format.', tooLong: 'Please shorten this text.', tooShort: 'Please lengthen this text.', rangeUnderflow: 'The value is too low.', rangeOverflow: 'The value is too high.', stepMismatch: 'Please enter a valid value.', badInput: 'Please enter a value.' };
class Checked {
  get validity() { return new ValidityState(faultsOf(this)); }
  get willValidate() { return willCheck(this); }
  get validationMessage() { if (!willCheck(this)) return ''; if (this[WAIT]) return this[WAIT]; const o = faultsOf(this); for (const k in o) if (o[k]) return SAYS[k]; return ''; }
  setCustomValidity(s) { this[WAIT] = String(s); }
  checkValidity() { return !willCheck(this) || this.validity.valid || (fire(this, 'invalid', { cancelable: true }), false); }
  reportValidity() { const ok = this.checkValidity(); if (!ok) focusOn(this, true); return ok; }
  get form() { return n.form(this); }
  get labels() { return fixed(labelsOf(this)); }
}
const labelsOf = at => { const r = n.root(at, false); return n.tagged(r, 'label').filter(l => l.control === at); };
const controlled = bare(Checked);

// Where someone types, in fields with text.
class Typed {
  get selectionStart() { return n.caret(this)?.[0] ?? null; }
  set selectionStart(v) { this.setSelectionRange(v, Math.max(v, this.selectionEnd)); }
  get selectionEnd() { return n.caret(this)?.[1] ?? null; }
  set selectionEnd(v) { this.setSelectionRange(Math.min(v, this.selectionStart), v); }
  get selectionDirection() { return this[QUIET] || 'none'; }
  set selectionDirection(v) { this[QUIET] = v; }
  setSelectionRange(a, b, way) { const m = this.value.length; b = Math.min(b >>> 0, m); a = Math.min(a >>> 0, b); this[QUIET] = way || 'none'; n.setCaret(this, a, b); if (focused === this) selected(); }
  setRangeText(s, a = this.selectionStart, b = this.selectionEnd, how = 'preserve') { s = String(s); const v = this.value, from = this.selectionStart, to = this.selectionEnd, by = s.length - (b - a); this.value = v.slice(0, a) + s + v.slice(b); if (how === 'select') this.setSelectionRange(a, a + s.length); else if (how === 'start') this.setSelectionRange(a, a); else if (how === 'end') this.setSelectionRange(a + s.length, a + s.length); else this.setSelectionRange(from > b ? from + by : from > a ? a : from, to > b ? to + by : to > a ? a + s.length : to); }
  select() { this.setSelectionRange(0, this.value.length); fire(this, 'select', { bubbles: true }); }
  get textLength() { return this.value.length; }
}
const typedIn = bare(Typed);
const TEXTS = { text: 1, search: 1, tel: 1, url: 1, email: 1, password: 1 };

// What a value of a field becomes, as `number` only takes numbers.
function clean(type, v) {
  if (type === 'number') return v !== '' && Number.isFinite(+v) && v.trim() === v ? v : '';
  if (type === 'color') return /^#[\da-f]{6}$/i.test(v) ? v.toLowerCase() : '#000000';
  if (type === 'email' || type === 'url') return v.replace(/[\r\n]/g, '').trim();
  if (TEXTS[type]) return v.replace(/[\r\n]/g, '');
  if (type === 'date') return /^\d{4,}-\d\d-\d\d$/.test(v) ? v : '';
  if (type === 'time') return /^\d\d:\d\d(:\d\d(\.\d{1,3})?)?$/.test(v) ? v : '';
  if (type === 'month') return /^\d{4,}-\d\d$/.test(v) ? v : '';
  if (type === 'week') return /^\d{4,}-W\d\d$/.test(v) ? v : '';
  return v;
}
function ranged(at, v) {
  const lo = parseFloat(at.getAttribute('min')) || 0, hi0 = parseFloat(at.getAttribute('max')), hi = Math.max(lo, Number.isNaN(hi0) ? 100 : hi0), by = at.getAttribute('step'), step = parseFloat(by) > 0 ? parseFloat(by) : 1;
  let x = v === '' || !Number.isFinite(+v) ? lo + (hi - lo) / 2 : Math.min(hi, Math.max(lo, +v));
  if (by !== 'any') { x = lo + Math.round((x - lo) / step) * step; if (x > hi) x -= step; x = +x.toFixed(10); }
  return String(x);
}
element('Input', 'input', 'accept alt autocomplete defaultValue defaultChecked? dirName disabled? formAction@ formEnctype formMethod formNoValidate? formTarget max maxLength#-1 min minLength#-1 multiple? name pattern placeholder readOnly? required? size#20 src@ step popoverTargetAction', class extends HTMLElement {
  get type() { return n.type(this); }
  set type(v) { this.setAttribute('type', v); }
  get value() {
    const t = n.type(this);
    if (t === 'hidden' || t === 'submit' || t === 'button' || t === 'reset' || t === 'image') return this.getAttribute('value') ?? '';
    if (t === 'checkbox' || t === 'radio') return this.getAttribute('value') ?? 'on';
    if (t === 'file') return '';
    const v = n.value(this);
    return t === 'range' ? ranged(this, v) : clean(t, v);
  }
  set value(v) {
    v = v === null ? '' : String(v);
    const t = n.type(this);
    if (t === 'file') { if (v !== '') bad('a file is chosen by the user', 'InvalidStateError'); return; }
    if (t === 'hidden' || t === 'submit' || t === 'button' || t === 'reset' || t === 'image' || t === 'checkbox' || t === 'radio') { this.setAttribute('value', v); return; }
    v = t === 'range' ? ranged(this, v) : clean(t, v);
    const old = this.value;
    n.setValue(this, v);
    if (old !== v) n.setCaret(this, v.length, v.length);
  }
  get checked() { return n.ticked(this); }
  set checked(v) { tick(this, !!v); }
  get indeterminate() { return !!this[STOP]; }
  set indeterminate(v) { this[STOP] = !!v; }
  get files() { return n.type(this) === 'file' ? this[OF] || (this[OF] = fixed([], FileList)) : null; }
  set files(v) { this[OF] = v; }
  get list() { const id = this.getAttribute('list'); const l = id ? n.root(this, false).getElementById(id) : null; return l && l.localName === 'datalist' ? l : null; }
  get valueAsNumber() { const t = n.type(this), v = this.value; if (t === 'number' || t === 'range') return v === '' ? NaN : +v; if (v === '') return NaN; return t === 'date' ? Date.parse(v) : t === 'datetime-local' ? Date.parse(v + 'Z') : t === 'time' ? Date.parse('1970-01-01T' + v + 'Z') : NaN; }
  set valueAsNumber(x) { const t = n.type(this); this.value = Number.isNaN(x) ? '' : t === 'date' ? new Date(x).toISOString().slice(0, 10) : t === 'time' ? new Date(x).toISOString().slice(11, 16) : String(x); }
  get valueAsDate() { const x = this.valueAsNumber; return Number.isNaN(x) || !['date', 'time'].includes(n.type(this)) ? null : new Date(x); }
  set valueAsDate(d) { this.valueAsNumber = d === null ? NaN : +d; }
  get width() { return n.measure(this, 2); } get height() { return n.measure(this, 3); }
  stepUp(k = 1) { stepBy(this, k); } stepDown(k = 1) { stepBy(this, -k); }
  showPicker() { n.missing('`showPicker`'); }
  get popoverTargetElement() { return byRef(this, 'popovertarget'); } set popoverTargetElement(x) { this[IN] = x; }
});
class FileList { item(k) { return this[k >>> 0] ?? null; } }
define(FileList.prototype, Symbol.iterator, { value: AP[Symbol.iterator], writable: true, configurable: true });
function stepBy(at, k) {
  const t = n.type(at); if (t !== 'number' && t !== 'range') bad('this field has no steps', 'InvalidStateError');
  const lo = parseFloat(at.getAttribute('min')), hi = parseFloat(at.getAttribute('max')), step = parseFloat(at.getAttribute('step')) > 0 ? parseFloat(at.getAttribute('step')) : 1, base = Number.isNaN(lo) ? 0 : lo;
  let x = +at.value || 0; const on = (x - base) / step;
  x = Math.abs(on - Math.round(on)) < 1e-7 ? x + k * step : base + (k > 0 ? Math.ceil(on) : Math.floor(on)) * step;
  if (x < lo) x = lo; if (x > hi) x = hi;
  at.value = String(+x.toFixed(10));
}
// Ticks a box; of radio buttons that go together only one is.
function tick(at, yes) { if (yes && n.type(at) === 'radio') for (const x of n.group(at)) if (x !== at && n.ticked(x)) n.setTicked(x, false); n.setTicked(at, yes); }
const byRef = (at, name) => at[IN] instanceof Element ? at[IN] : at.hasAttribute(name) ? n.root(at, false).getElementById(at.getAttribute(name)) : null;

element('TextArea', 'textarea', 'autocomplete cols#20 dirName disabled? maxLength#-1 minLength#-1 name placeholder readOnly? required? rows#2 wrap', class extends HTMLElement {
  get type() { return 'textarea'; }
  get value() { return n.value(this).replace(/\r\n?/g, '\n'); }
  set value(v) { v = v === null ? '' : String(v).replace(/\r\n?/g, '\n'); const old = this.value; n.setValue(this, v); if (old !== v) n.setCaret(this, v.length, v.length); }
  get defaultValue() { return this.textContent; }
  set defaultValue(v) { this.textContent = v; }
});
element('Button', 'button', 'disabled? formAction@ formEnctype formMethod formNoValidate? formTarget name type=submit,button,reset value popoverTargetAction command', class extends HTMLElement { get popoverTargetElement() { return byRef(this, 'popovertarget'); } set popoverTargetElement(x) { this[IN] = x; } get commandForElement() { return byRef(this, 'commandfor'); } set commandForElement(x) { this[IN] = x; } });
element('Output', 'output', 'name', class extends HTMLElement { get type() { return 'output'; } get value() { return this.textContent; } set value(v) { this.textContent = v; } get defaultValue() { return this.textContent; } get htmlFor() { return wordsOf(this, 'for'); } });
element('FieldSet', 'fieldset', 'disabled? name', class extends HTMLElement { get type() { return 'fieldset'; } get elements() { return n.list(() => n.find(this, 'button, fieldset, input:not([type=image i]), object, output, select, textarea'), HTMLFormControlsCollection.prototype); } });
element('Legend', 'legend', '', class extends HTMLElement { get form() { return this.closest('form'); } });
element('DataList', 'datalist', '', class extends HTMLElement { get options() { return asKept(this, 'options', () => n.tagged(this, 'option')); } });
element('OptGroup', 'optgroup', 'disabled? label');
element('Label', 'label', 'htmlFor', class extends HTMLElement {
  get control() { const id = this.getAttribute('for'); const ok = x => x && /^(button|input|meter|output|progress|select|textarea)$|-/.test(x.localName) && !(x.localName === 'input' && n.type(x) === 'hidden') ? x : null; return id !== null ? ok(n.root(this, false).getElementById?.(id)) : n.find(this, 'button, input, meter, output, progress, select, textarea').find(ok) ?? null; }
  get form() { return this.control ? n.form(this.control) : null; }
});
element('Option', 'option', 'disabled? defaultSelected?', class extends HTMLElement {
  get label() { return this.getAttribute('label') || this.text; } set label(v) { this.setAttribute('label', v); }
  get value() { return this.getAttribute('value') ?? this.text; } set value(v) { this.setAttribute('value', v); }
  get text() { return this.textContent.trim().replace(/[\t\n\f\r ]+/g, ' '); } set text(v) { this.textContent = v; }
  get selected() { return n.ticked(this); }
  set selected(v) { const s = this.closest('select'); if (s && !s.multiple) { if (v) for (const x of n.options(s)) if (x !== this) n.setTicked(x, false); } n.setTicked(this, !!v); }
  get index() { const s = this.closest('select'); return s ? n.options(s).indexOf(this) : 0; }
  get form() { const s = this.closest('select'); return s ? n.form(s) : null; }
});
element('Select', 'select', 'autocomplete disabled? multiple? name required? size#', class extends HTMLElement {
  get type() { return this.multiple ? 'select-multiple' : 'select-one'; }
  get options() { const l = asKept(this, 'options', () => n.options(this)); if (!l[OF]) { l[OF] = this; Object.setPrototypeOf(l, HTMLOptionsCollection.prototype); } return l; }
  get selectedOptions() { return asKept(this, 'chosen', () => this.multiple ? n.options(this).filter(x => n.ticked(x)) : [n.chosen(this)].filter(Boolean)); }
  get selectedIndex() { if (this.multiple) return n.options(this).findIndex(x => n.ticked(x)); const x = n.chosen(this); return x ? n.options(this).indexOf(x) : -1; }
  set selectedIndex(k) { n.options(this).forEach((x, i) => n.setTicked(x, i === k)); if (k < 0) this[STOP] = true; }
  get value() { const x = this.multiple ? n.options(this).find(x => n.ticked(x)) : n.chosen(this); return x ? x.value : ''; }
  set value(v) { v = String(v); let done = false; for (const x of n.options(this)) { const yes = !done && x.value === v; n.setTicked(x, yes); if (yes) done = true; } }
  get length() { return n.options(this).length; }
  set length(k) { const l = n.options(this); for (let i = l.length; i > k; i--) l[i - 1].remove(); for (let i = l.length; i < k; i++) this.appendChild(n.element('option', 0)); }
  item(k) { return n.options(this)[k] ?? null; }
  namedItem(s) { return n.options(this).find(x => x.id === s || x.getAttribute('name') === s) ?? null; }
  add(x, before = null) { const at = typeof before === 'number' ? n.options(this)[before] ?? null : before; (at ? at.parentNode : this).insertBefore(x, at); }
  remove(k) { if (arguments.length === 0) { this.parentNode?.removeChild(this); return; } n.options(this)[k]?.remove(); }
  showPicker() { n.missing('`showPicker`'); }
  [Symbol.iterator]() { return n.options(this).values(); }
});
Object.defineProperties(HTMLOptionsCollection.prototype, Object.getOwnPropertyDescriptors({ get selectedIndex() { return this[OF].selectedIndex; }, set selectedIndex(v) { this[OF].selectedIndex = v; }, add(x, b) { this[OF].add(x, b); }, remove(k) { this[OF].remove(k); } }));
for (const k of ['Input', 'TextArea', 'Button', 'Output', 'FieldSet', 'Select', 'Object']) { const C = classes[`HTML${k}Element`], own = Object.getOwnPropertyNames(C.prototype); for (const [m, d] of Object.entries(Object.getOwnPropertyDescriptors(controlled))) if (!own.includes(m)) define(C.prototype, m, d); }
also([classes.HTMLInputElement, classes.HTMLTextAreaElement], typedIn);
for (const k of ['Progress', 'Meter']) define(classes[`HTML${k}Element`].prototype, 'labels', { get() { return fixed(labelsOf(this)); }, enumerable: true, configurable: true });

const HTMLFormElement = element('Form', 'form', 'acceptCharset action@ autocomplete encoding enctype method=get,post,dialog name noValidate? target rel', class extends HTMLElement {
  get elements() { return n.list(() => n.controls(this).filter(x => !(x.localName === 'input' && n.type(x) === 'image')), HTMLFormControlsCollection.prototype); }
  get length() { return this.elements.length; }
  submit() { sendForm(this, null); }
  requestSubmit(by) { if (by && n.form(by) !== this) bad('the button is not of this form', 'NotFoundError'); submitForm(this, by ?? null); }
  reset() { if (!fire(this, 'reset', { bubbles: true, cancelable: true })) return; for (const x of n.controls(this)) { if (x.localName === 'select') for (const o of n.options(x)) n.setTicked(o, null); else { n.setValue(x, null); n.setTicked(x, null); } x[IN] = undefined; if (x[MAKES]) react(x, 'formResetCallback'); } }
  checkValidity() { let ok = true; for (const x of n.controls(this)) if (x.checkValidity && !x.checkValidity()) ok = false; return ok; }
  reportValidity() { const ok = this.checkValidity(); if (!ok) focusOn(n.controls(this).find(x => willCheck(x) && !x.validity.valid) ?? null, true); return ok; }
  [Symbol.iterator]() { return this.elements[Symbol.iterator](); }
});
define(HTMLFormElement.prototype, 'action', { get() { return address(this.getAttribute('action') || '') ?? ''; }, set(v) { this.setAttribute('action', v); }, enumerable: true, configurable: true });

function submitForm(form, by) {
  if (!form.isConnected || form[STOP]) return;
  if (!form.noValidate && !(by && by.formNoValidate)) { form[STOP] = true; try { if (!form.reportValidity()) return; } finally { form[STOP] = false; } }
  if (send(form, trust(new kinds.SubmitEvent('submit', { bubbles: true, cancelable: true, submitter: by })))) sendForm(form, by);
}
function sendForm(form, by) {
  const own = (k, usual) => (by && by.hasAttribute('form' + k) ? by.getAttribute('form' + k) : form.getAttribute(k)) ?? usual;
  const method = own('method', 'get').toLowerCase(), data = new FormData(form, by);
  if (method === 'dialog') { const d = form.closest('dialog'); if (d) d.close(by ? by.value : undefined); return; }
  const to = URL.parse(own('action', '') || n.address(), document.baseURI);
  if (!to) return;
  const text = new URLSearchParams([...data].map(([k, v]) => [k, typeof v === 'string' ? v : v.name])).toString();
  if (method === 'post') { if (own('enctype', '').toLowerCase() === 'multipart/form-data') n.missing('sending a form in parts: it goes as `application/x-www-form-urlencoded`'); n.go(to.href, 'post', text); }
  else { to.search = text; n.go(to.href, 'get', ''); }
}
class FormData {
  constructor(form, by) {
    this[OF] = [];
    if (form === undefined) return;
    if (!(form instanceof HTMLFormElement)) refuse('`FormData` takes a form');
    for (const x of n.controls(form)) {
      if (n.off(x) || x.closest('datalist')) continue;
      const tag = x.localName, name = x.getAttribute('name') ?? '', type = tag === 'input' ? n.type(x) : tag;
      if (x[MAKES]) { const v = x[IN]?.value; if (v instanceof FormData) this[OF].push(...v[OF]); else if (v != null && name) this[OF].push([name, v]); continue; }
      if (!name || tag === 'fieldset' || tag === 'object' || tag === 'output') continue;
      if ((tag === 'button' || type === 'submit' || type === 'image' || type === 'reset' || type === 'button') && x !== by) continue;
      if ((type === 'checkbox' || type === 'radio') && !x.checked) continue;
      if (tag === 'select') { for (const o of n.options(x)) if ((x.multiple ? n.ticked(o) : o === n.chosen(x)) && !n.off(o)) this[OF].push([name, o.value]); continue; }
      if (type === 'file') { const l = [...x.files]; if (!l.length) this[OF].push([name, new File([], '')]); for (const f of l) this[OF].push([name, f]); continue; }
      this[OF].push([name, x.value]);
    }
    fire(form, 'formdata', { bubbles: true, formData: this }, kinds.FormDataEvent);
  }
  append(k, v, as) { this[OF].push([String(k), v instanceof Blob ? (v instanceof File && as === undefined ? v : new File([v], as ?? 'blob', { type: v.type })) : String(v)]); }
  set(k, v, as) { k = String(k); const i = this[OF].findIndex(x => x[0] === k); this.append(k, v, as); if (i >= 0) { const x = this[OF].pop(); this[OF] = this[OF].filter((y, j) => j <= i || y[0] !== k); this[OF][i] = x; } }
  delete(k) { this[OF] = this[OF].filter(x => x[0] !== String(k)); }
  get(k) { const x = this[OF].find(x => x[0] === String(k)); return x ? x[1] : null; }
  getAll(k) { return this[OF].filter(x => x[0] === String(k)).map(x => x[1]); }
  has(k) { return this[OF].some(x => x[0] === String(k)); }
  forEach(f, self) { for (const [k, v] of this) f.call(self, v, k, this); }
  *entries() { for (const [k, v] of this[OF]) yield [k, v]; }
  *keys() { for (const [k] of this[OF]) yield k; }
  *values() { for (const [, v] of this[OF]) yield v; }
  [Symbol.iterator]() { return this.entries(); }
}
class ElementInternals {
  constructor(key, at) { if (key !== WAIT) refuse('Illegal constructor'); this[OF] = at; at[IN] = this; this.states = new Set(); this.value = null; this[WAIT] = {}; }
  get shadowRoot() { return n.shadowOf(this[OF]); }
  get form() { return n.form(this[OF]) ?? this[OF].closest('form'); }
  get labels() { return fixed(labelsOf(this[OF])); }
  setFormValue(v) { this.value = v; }
  setValidity(o = {}, text = '') { this[WAIT] = o; this[STOP] = text; }
  get validity() { return new ValidityState({ ...this[WAIT] }); }
  get validationMessage() { return this[STOP] || ''; }
  get willValidate() { return true; }
  checkValidity() { return this.validity.valid || (fire(this[OF], 'invalid', { cancelable: true }), false); }
  reportValidity() { return this.checkValidity(); }
}
