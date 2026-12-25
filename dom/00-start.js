// What a browser gives a script, as far as it can be written in JavaScript itself. All files in here are one function, in the
// order of their names; `n` has what is written in Blood (`live_tree.blood`, `live_page.blood`). `bench/dom.pl` packs them.
(function (n) {
'use strict';
const G = globalThis;
const hidden = n.hidden;
// What belongs to an object and nobody gets to see.
const HEARS = hidden('hears'), LISTS = hidden('lists'), STOP = hidden('stop'), NOW = hidden('now'), QUIET = hidden('quiet'), PATH = hidden('path'), OF = hidden('of'), SPACED = hidden('spaced'), FACE = hidden('face'), VALID = hidden('valid'), OVER = hidden('over'), SLOT = hidden('slot'), IN = hidden('in'), WAIT = hidden('wait'), MAKES = hidden('makes');
const make = Object.create, define = Object.defineProperty;

// ── calling scripts ──

// How many scripts are at work around this one. After the last the promises get their turn.
// What the windows of a page share, this among it.
const S = n.shared();
S.busy ??= 0;
const asJob = queueMicrotask;
// What wants to run when the promises have had their turn.
const tidy = { f: null, after: null };
function checkpoint() { if (S.busy === 0) { S.busy = 1; try { do { if (n.hasJobs()) asJob(afterJobs); n.jobs(); } while (settleObservers()); } finally { S.busy = 0; } if (tidy.f) tidy.f(); if (tidy.after) { const f = tidy.after; tidy.after = null; f(); } } }
// Goes to the back of the line until it is the last one. Then the page hears of the promises that went wrong with nobody there to see it.
function afterJobs() {
  if (!n.hasJobs(true)) { const l = n.lonely(); for (let i = 0; i < l.length; i += 2) if (lonely(l[i + 1], l[i])) n.sayLonely(l[i + 1]); }
  if (n.hasJobs()) asJob(afterJobs);
}

// Calls something of the page. What goes wrong in it is said, and does not stop what comes after.
function out(f, self, ...args) {
  S.busy++;
  try { return f.apply(self, args); } catch (e) { complain(e); } finally { S.busy--; checkpoint(); }
}

// Runs something as if no script were at work, so that promises get their turn after every listener.
function freely(f) { const was = S.busy; S.busy = 0; try { f(); checkpoint(); } finally { S.busy = was; } }

let complaining = false;
const troubles = { n: 0 };
function complain(e) {
  troubles.n++;
  let quiet = false;
  const again = complaining;
  if (!again || hired) {
    complaining = true;
    try {
      const said = e !== null && typeof e === 'object' && 'message' in e ? String(e.message) : String(e), at = typeof e?.stack === 'string' ? /^    at (?:.* \()?(.+?):(\d+)(?::(\d+))?\)?$/m.exec(e.stack) : null;
      const o = { message: 'Uncaught ' + (e && e.name ? e.name + ': ' : '') + said, filename: at ? at[1] : hired ? hired.to : document.URL, lineno: at ? +at[2] : 0, colno: +(at?.[3] ?? 0) };
      if (G[HEARS] && !again) { const ev = trust(new ErrorEvent('error', { ...o, error: e, cancelable: true })); send(G, ev, false); quiet = ev.defaultPrevented; }
      if (!quiet && hired) { hired.failed(o, () => n.report(e)); quiet = true; }
    } catch (_) {} finally { complaining = again; }
  }
  if (!quiet) n.report(e);
}

function refuse(text) { throw new TypeError(text); }
const bad = (text, name) => { throw new DOMException(text, name); };
const tagged = (C, name) => { n.tag(C.prototype, name || C.name); return C; };
// Getters and methods the way browsers have them: they can be listed.
// What a browser hands out with a class of its own: `rows(C, 'a b')` gives it properties to read, and `row(C, { a, b })` makes one.
function rows(C, names) { for (const k of names.split(' ')) n.pair(C.prototype, k, function () { return this[OF]?.[k]; }); define(C.prototype, 'toJSON', { value() { return { ...this[OF] }; }, writable: true, configurable: true }); return C; }
function row(C, o) { const x = make(C.prototype); x[OF] = o; return x; }
function listed(C) { n.listed(C.prototype); return C; }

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
'INDEX_SIZE DOMSTRING_SIZE HIERARCHY_REQUEST WRONG_DOCUMENT INVALID_CHARACTER NO_DATA_ALLOWED NO_MODIFICATION_ALLOWED NOT_FOUND NOT_SUPPORTED INUSE_ATTRIBUTE INVALID_STATE SYNTAX INVALID_MODIFICATION NAMESPACE INVALID_ACCESS VALIDATION TYPE_MISMATCH SECURITY NETWORK ABORT URL_MISMATCH QUOTA_EXCEEDED TIMEOUT INVALID_NODE_TYPE DATA_CLONE'.split(' ').forEach((k, i) => { for (const o of [DOMException, DOMException.prototype]) define(o, k + '_ERR', { value: i + 1, enumerable: true }); });
