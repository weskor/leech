// ── work in pieces: `scheduler` ──

let tasks = null;
const inTasks = () => tasks ??= makeTasks();
lazily(inTasks, 'Scheduler TaskController TaskSignal TaskPriorityChangeEvent');
define(G, 'scheduler', { get: () => inTasks().it, set(v) { define(G, 'scheduler', { value: v, writable: true, enumerable: true, configurable: true }); }, enumerable: true, configurable: true });
// What goes first among the tasks that wait is said by how urgent they are; `later` gives each its turn.
// later: refuse bad define tagged handlers make later setTimeout clearTimeout trust Event EventTarget AbortSignal AbortController send abort onAbort joinSignals tidy WAIT OF n
function makeTasks() {
  const URGENT = ['user-blocking', 'user-visible', 'background'], level = p => { p = String(p); return URGENT.includes(p) ? p : refuse(`\`${p}\` is no priority`); }, need = (a, k) => { if (a.length < k) refuse('something is missing here'); };
  const options = o => { if (o !== undefined && o !== null && typeof o !== 'object' && typeof o !== 'function') refuse('this takes an object with options'); return o ?? {}; };
  // How urgent the tasks of a signal are: `level`, or that of the signal it goes along with.
  const P = Symbol(), levelOf = s => s[P].from ? s[P].from[P].level : s[P].level;
  class TaskPriorityChangeEvent extends Event {
    constructor(type, o) { need(arguments, 2); super(type, options(o)); if (o?.previousPriority === undefined) refuse('it takes the priority there was'); this[P] = level(o.previousPriority); }
    get previousPriority() { return this[P]; }
  }
  class TaskSignal extends AbortSignal {
    constructor(key) { super(key); this[P] = { level: 'user-visible', from: null, after: [], busy: false }; }
    static any(signals, o) {
      need(arguments, 1); const s = joinSignals(signals, new TaskSignal(WAIT)); let p = options(o).priority;
      if (p === undefined) p = 'user-visible';
      if (p instanceof TaskSignal) { const from = p[P].from ?? (p[P].still ? null : p); if (from) { s[P].from = from; from[P].after.push(new WeakRef(s)); } else { s[P].level = levelOf(p); s[P].still = true; } } else { s[P].level = level(p); s[P].still = true; }
      return s;
    }
    get priority() { return levelOf(this); }
  }
  handlers(TaskSignal.prototype, ['prioritychange']);
  class TaskController extends AbortController {
    constructor(o) { super(); const p = options(o).priority; const s = this[OF] = new TaskSignal(WAIT); if (p !== undefined) s[P].level = level(p); }
    setPriority(p) {
      need(arguments, 1); p = level(p); const s = this[OF], was = s[P].level;
      if (s[P].busy) bad('the priority is being changed already', 'NotAllowedError'); if (p === was) return;
      s[P].busy = true; s[P].level = p;
      try { for (const x of [s, ...s[P].after.map(r => r.deref())]) if (x) send(x, trust(new TaskPriorityChangeEvent('prioritychange', { previousPriority: was }))); } finally { s[P].busy = false; }
    }
  }
  // What waits, in the order it came; and what the task at work was started with, for `yield`.
  let waits = [], now = null;
  const rank = t => URGENT.indexOf(t.level ?? (t.signal?.[P] ? levelOf(t.signal) : 'user-visible')) * 2 + (t.on ? 0 : 1);
  function next() {
    if (!waits.length) return;
    let best = 0; for (let i = 1; i < waits.length; i++) if (rank(waits[i]) < rank(waits[best])) best = i;
    const [t] = waits.splice(best, 1);
    now = { level: t.level, signal: t.signal }; const mine = now;
    // It counts for the promises that are settled right after it too.
    tidy.after = () => { if (now === mine) now = null; };
    if (t.on) { t.ok(); return; }
    try { t.ok(t.f()); } catch (e) { t.no(e); }
  }
  const put = t => { waits.push(t); later(() => next()); };
  function start(t, delay) {
    return new Promise((ok, no) => {
      t.ok = ok; t.no = no; let timer = 0;
      if (t.signal) { if (t.signal.aborted) { no(t.signal.reason); return; } onAbort(t.signal, () => { clearTimeout(timer); const i = waits.indexOf(t); if (i >= 0) waits.splice(i, 1); no(t.signal.reason); }); }
      if (delay > 0) timer = setTimeout(() => put(t), delay); else put(t);
    });
  }
  class Scheduler {
    constructor(key) { if (key !== WAIT) refuse('Illegal constructor'); }
    // What is wrong with it comes out of the promise, as from everything that gives one.
    async postTask(f, o) {
      if (typeof f !== 'function') refuse('`postTask` takes a function'); o = options(o);
      const { delay = 0, priority, signal } = o, d = +delay; if (!isFinite(d) || Math.trunc(d) < 0 || d > Number.MAX_SAFE_INTEGER) refuse('this is no time to wait'); if (signal !== undefined && !(signal instanceof AbortSignal)) refuse('`signal` has to be a signal');
      return start({ f, level: priority === undefined ? null : level(priority), signal: signal ?? null, on: false }, Math.trunc(d));
    }
    yield() { return start({ on: true, level: now?.level ?? null, signal: now?.signal ?? null }, 0); }
  }
  for (const C of [Scheduler, TaskController, TaskSignal, TaskPriorityChangeEvent]) tagged(C);
  return { it: new Scheduler(WAIT), Scheduler, TaskController, TaskSignal, TaskPriorityChangeEvent };
}
