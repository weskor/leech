// What a browser gives a script, as far as it can be written in JavaScript itself. All files in here are one function, in the
// order of their names; `n` has what is written in Blood (`live_tree.blood`, `live_page.blood`). `bench/dom.sh` packs them.
(function (n) {
'use strict';
const G = globalThis;
const hidden = n.hidden;
// What `dom/64-trust.js` made, once a page asked for any of it. What the engine itself makes of a text is not for the page to allow.
let trusts = null;
const makesCode = Function;
function unasked(f) { const t = trusts; if (t) t.loose = true; try { return f(); } finally { if (t) t.loose = false; } }
function madeFrom(takes, text) { return unasked(() => new makesCode(takes, text)); }
// What belongs to an object and nobody gets to see.
const HEARS = hidden('hears'), LISTS = hidden('lists'), STOP = hidden('stop'), NOW = hidden('now'), QUIET = hidden('quiet'), PATH = hidden('path'), OF = hidden('of'), SPACED = hidden('spaced'), FACE = hidden('face'), VALID = hidden('valid'), OVER = hidden('over'), SLOT = hidden('slot'), IN = hidden('in'), WAIT = hidden('wait'), MAKES = hidden('makes'), SIZED = hidden('sized');
OWN_KEYS;
const make = Object.create, define = Object.defineProperty;
// For what hangs on the window as a getter until somebody asks: writing it makes it a value, and says whether it was the window's own that was
// written. An object made with the window behind it gets one of its own, and the window keeps what it had.
function setOn(at, name, value, enumerable) {
  const own = at === undefined || at === null || Object.prototype.hasOwnProperty.call(at, name);
  define(own ? G : at, name, { value, writable: true, enumerable: enumerable || !own, configurable: true });
  return own;
}

// ── calling scripts ──

// How many scripts are at work around this one. After the last the promises get their turn.
// What the windows of a page share, this among it.
const S = n.shared();
{ let deep = 10; define(Error, 'stackTraceLimit', { get: () => deep, set(v) { deep = v; n.traceDepth(typeof v === 'number' ? v : 0); }, enumerable: true, configurable: true }); }
S.busy ??= 0;
const asJob = queueMicrotask;
// What wants to run when the promises have had their turn.
const tidy = { f: null, after: null };
function checkpoint() { if (S.busy === 0) { S.busy = 1; try { do { if (n.hasJobs()) asJob(afterJobs); n.jobs(); } while (settleObservers()); } finally { S.busy = 0; } if (tidy.f) tidy.f(); if (tidy.after) { const f = tidy.after; tidy.after = null; f(); } } }
// Goes to the back of the line until it is the last one. Then the page hears of the promises that went wrong with nobody there to see it.
function afterJobs() {
  { const l = n.lonely(2); for (let i = 1; i < l.length; i += 3) if (l[i + 1] < 0) complain(l[i]); else n.tellFrame(l[i + 1], 'complain', l[i]); }
  if (!n.hasJobs(true)) {
    const l = n.lonely(), gone = new Set();
    for (let i = 0; i < l.length; i += 3) {
      if (gone.has(l[i])) continue;
      if (l[i + 2] < 0 ? lonely(l[i + 1], l[i]) : n.tellFrame(l[i + 2], 'lonely', l[i + 1], l[i]) !== false) n.sayLonely(l[i + 1]);
      // Whoever hears of one may see to the others as well, and those were never told.
      const seen = n.lonely(1); for (let k = 0; k < seen.length; k += 3) gone.add(seen[k]);
    }
  }
  { const l = n.lonely(1); for (let i = 0; i < l.length; i += 3) if (l[i + 2] < 0) heardLate(l[i + 1], l[i]); else n.tellFrame(l[i + 2], 'heardLate', l[i + 1], l[i]); }
  if (n.hasJobs()) asJob(afterJobs);
}

// Calls something of the page. What goes wrong in it is said, and does not stop what comes after.
function out(f, self, ...args) {
  S.busy++;
  try { return f.apply(self, args); } catch (e) { complainOf(f, e); } finally { S.busy--; checkpoint(); }
}

// Runs something as if no script were at work, so that promises get their turn after every listener.
function freely(f) { const was = S.busy; S.busy = 0; try { f(); checkpoint(); } finally { S.busy = was; } }

// What goes wrong in a function of another window is said there.
function complainOf(f, e) { const w = n.realmOf(f); if (w < 0) complain(e); else n.tellFrame(w, 'complain', e); }
// Nothing is asked of what is thrown and is no `Error`.
const isMistake = e => Error.isError(e) || e instanceof DOMException;
let complaining = false;
const troubles = { n: 0 };
function complain(e) {
  troubles.n++;
  let quiet = false;
  const again = complaining;
  if (!again || hired) {
    complaining = true;
    try {
      const said = e !== null && typeof e === 'object' && isMistake(e) && 'message' in e ? String(e.message) : String(e), at = isMistake(e) && typeof e.stack === 'string' ? /^    at (?:.* \()?(.+?):(\d+)(?::(\d+))?\)?$/m.exec(e.stack) : null;
      const o = { message: 'Uncaught ' + (isMistake(e) && e.name ? e.name + ': ' : '') + said, filename: at ? at[1] : hired ? hired.to : document.URL, lineno: at ? +at[2] : 0, colno: +(at?.[3] ?? 0) };
      if (G[HEARS] && !again) { const ev = trust(new ErrorEvent('error', { ...o, error: e, cancelable: true })); send(G, ev, false); quiet = ev.defaultPrevented; }
      if (!quiet && hired) { hired.failed(o, () => n.report(e)); quiet = true; }
    } catch (_) {} finally { complaining = again; }
  }
  if (!quiet) n.report(e);
}

function refuse(text) { throw new TypeError(text); }
const FEW = 'this takes more arguments';
// What is asked for with names has to be an object, or nothing at all.
function opts(o) { if (o !== undefined && o !== null && typeof o !== 'object' && typeof o !== 'function') refuse('this takes an object with options'); }
const bad = (text, name) => { throw new DOMException(text, name); };
const tagged = (C, name) => { n.tag(C.prototype, name || C.name); return C; };
// Getters and methods the way browsers have them: they can be listed.
// What a browser hands out with a class of its own: `rows(C, 'a b')` gives it properties to read, and `row(C, { a, b })` makes one.
function rows(C, names) { n.slots(C.prototype, names); define(C.prototype, 'toJSON', { value() { return { ...this[OF] }; }, writable: true, configurable: true }); return C; }
function row(C, o) { const x = make(C.prototype); x[OF] = o; return x; }
function listed(C) { n.listed(C.prototype); return C; }
// Numbers with a name, on a class and on what it makes, counted from `first`.
function steady(C, names, first = 0) { names.split(' ').forEach((k, i) => { for (const o of [C, C.prototype]) define(o, k, { value: first + i, enumerable: true }); }); }

const WRONGS = { IndexSizeError: 1, HierarchyRequestError: 3, WrongDocumentError: 4, InvalidCharacterError: 5, NoModificationAllowedError: 7, NotFoundError: 8, NotSupportedError: 9, InUseAttributeError: 10, InvalidStateError: 11, SyntaxError: 12, InvalidModificationError: 13, NamespaceError: 14, InvalidAccessError: 15, TypeMismatchError: 17, SecurityError: 18, NetworkError: 19, AbortError: 20, URLMismatchError: 21, QuotaExceededError: 22, TimeoutError: 23, InvalidNodeTypeError: 24, DataCloneError: 25 };
class DOMException extends Error {
  constructor(message = '', name = 'Error') { super(); this[OF] = [message = String(message), name = String(name)]; const t = this.stack; if (typeof t === 'string') define(this, 'stack', { value: `${name}${message && ': '}${message}${t.slice(t.indexOf('\n'))}`, writable: true, configurable: true }); }
  get name() { return this[OF]?.[1] ?? 'Error'; }
  get message() { return this[OF]?.[0] ?? ''; }
  get code() { return WRONGS[this[OF][1]] || 0; }
}
listed(DOMException);
class QuotaExceededError extends DOMException {
  constructor(message = '', o = {}) {
    super(message, 'QuotaExceededError');
    for (const k of ['quota', 'requested']) { const v = o?.[k]; if (v !== undefined && !Number.isFinite(+v)) refuse(`\`${k}\` is no number`); if (v < 0) throw new RangeError(`\`${k}\` is below zero`); this[OF].push(v === undefined ? null : +v); }
    if (o?.requested < o?.quota) throw new RangeError('less was asked for than there may be');
  }
  get quota() { return this[OF][2]; }
  get requested() { return this[OF][3]; }
}
listed(QuotaExceededError);
steady(DOMException, 'INDEX_SIZE_ERR DOMSTRING_SIZE_ERR HIERARCHY_REQUEST_ERR WRONG_DOCUMENT_ERR INVALID_CHARACTER_ERR NO_DATA_ALLOWED_ERR NO_MODIFICATION_ALLOWED_ERR NOT_FOUND_ERR NOT_SUPPORTED_ERR INUSE_ATTRIBUTE_ERR INVALID_STATE_ERR SYNTAX_ERR INVALID_MODIFICATION_ERR NAMESPACE_ERR INVALID_ACCESS_ERR VALIDATION_ERR TYPE_MISMATCH_ERR SECURITY_ERR NETWORK_ERR ABORT_ERR URL_MISMATCH_ERR QUOTA_EXCEEDED_ERR TIMEOUT_ERR INVALID_NODE_TYPE_ERR DATA_CLONE_ERR', 1);
