// What a browser gives a script, as far as it can be written in JavaScript itself. All files in here are one function, in the
// order of their names; `n` has what is written in Blood (`live_tree.blood`, `live_page.blood`). `bench/dom.pl` packs them.
(function (n) {
'use strict';
const G = globalThis;
const hidden = n.hidden;
// What belongs to an object and nobody gets to see.
const HEARS = hidden('hears'), LISTS = hidden('lists'), STOP = hidden('stop'), NOW = hidden('now'), QUIET = hidden('quiet'), PATH = hidden('path'), OF = hidden('of'), IN = hidden('in'), WAIT = hidden('wait'), MAKES = hidden('makes');
const make = Object.create, define = Object.defineProperty;

// ── calling scripts ──

// How many scripts are at work around this one. After the last the promises get their turn.
let busy = 0;
function checkpoint() { if (busy === 0) { busy = 1; try { do { n.jobs(); } while (settleObservers()); } finally { busy = 0; } } }

// Calls something of the page. What goes wrong in it is said, and does not stop what comes after.
function out(f, self, ...args) {
  busy++;
  try { return f.apply(self, args); } catch (e) { complain(e); } finally { busy--; checkpoint(); }
}

let complaining = false;
function complain(e) {
  let quiet = false;
  if (!complaining) {
    complaining = true;
    try {
      const said = e !== null && typeof e === 'object' && 'message' in e ? String(e.message) : String(e);
      const ev = new ErrorEvent('error', { message: 'Uncaught ' + (e && e.name ? e.name + ': ' : '') + said, error: e, cancelable: true });
      if (G[HEARS]) { G.dispatchEvent(ev); quiet = ev.defaultPrevented; }
    } catch (_) {} finally { complaining = false; }
  }
  if (!quiet) n.report(e);
}

function refuse(text) { throw new TypeError(text); }
const bad = (text, name) => { throw new DOMException(text, name); };
const tagged = (C, name) => { define(C.prototype, Symbol.toStringTag, { value: name || C.name, configurable: true }); return C; };
// Getters and methods the way browsers have them: they can be listed.
function listed(C) { for (const k of Object.getOwnPropertyNames(C.prototype)) if (k !== 'constructor') { const d = Object.getOwnPropertyDescriptor(C.prototype, k); d.enumerable = true; define(C.prototype, k, d); } return C; }

class DOMException extends Error {
  constructor(message = '', name = 'Error') { super(message); define(this, 'name', { value: String(name), configurable: true }); }
  get code() { return { IndexSizeError: 1, HierarchyRequestError: 3, WrongDocumentError: 4, InvalidCharacterError: 5, NotFoundError: 8, NotSupportedError: 9, InUseAttributeError: 10, InvalidStateError: 11, SyntaxError: 12, NamespaceError: 14, SecurityError: 18, NetworkError: 19, AbortError: 20, QuotaExceededError: 22, TimeoutError: 23, DataCloneError: 25 }[this.name] || 0; }
}
