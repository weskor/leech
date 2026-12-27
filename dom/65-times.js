// ── what took how long ──

// When something of the page itself happened: of the names of `performance.timing` those that are not at the start.
const stamps = make(null);
class Performance extends EventTarget {
  constructor() { refuse('Illegal constructor'); }
  get timeOrigin() { return n.born(); }
  get timing() { return inTimes().timing; }
  get navigation() { return inTimes().navigation; }
  toJSON() { return { timeOrigin: this.timeOrigin, timing: this.timing.toJSON(), navigation: this.navigation.toJSON() }; }
}
// Some libraries ask this thousands of times a frame, so nothing stands in between.
define(Performance.prototype, 'now', { value: n.now, writable: true, configurable: true, enumerable: true });
for (const k of ['mark', 'measure', 'clearMarks', 'clearMeasures', 'clearResourceTimings', 'setResourceTimingBufferSize', 'getEntries', 'getEntriesByType', 'getEntriesByName']) Performance.prototype[k] = { [k](...l) { return inTimes()[k](...l); } }[k];
listed(Performance); handlers(Performance.prototype, 'resourcetimingbufferfull');
const performance = make(Performance.prototype);
let times = null;
const inTimes = () => times ??= makeTimes();
lazily(inTimes, 'PerformanceEntry PerformanceMark PerformanceMeasure PerformanceResourceTiming PerformanceNavigationTiming PerformancePaintTiming PerformanceObserver PerformanceObserverEntryList PerformanceTiming PerformanceNavigation');
// later: n G refuse bad define listed tagged row rows named copied performance document stamps later fire out steady hired OF IN cameBy bornAt
function makeTimes() {
  const TIMES = 'initiatorType deliveryType nextHopProtocol workerStart redirectStart redirectEnd fetchStart domainLookupStart domainLookupEnd connectStart secureConnectionStart connectEnd requestStart responseStart responseEnd transferSize encodedBodySize decodedBodySize responseStatus contentType renderBlockingStatus serverTiming', LOADS = 'unloadEventStart unloadEventEnd domInteractive domContentLoadedEventStart domContentLoadedEventEnd domComplete loadEventStart loadEventEnd type redirectCount activationStart';
  const OLD = 'navigationStart unloadEventStart unloadEventEnd redirectStart redirectEnd fetchStart domainLookupStart domainLookupEnd connectStart connectEnd secureConnectionStart requestStart responseStart responseEnd domLoading domInteractive domContentLoadedEventStart domContentLoadedEventEnd domComplete loadEventStart loadEventEnd';
  // Those that say 0 until it happened.
  const LATE = /^(unload|redirect|secure|dom(Int|Con|Com)|load)/;
  const own = (C, base, list) => { rows(C, list); define(C.prototype, 'toJSON', { value: function toJSON() { const o = {}; for (const k of `${base} ${list}`.split(' ')) if (k) o[k] = this[k]; return o; }, writable: true, enumerable: true, configurable: true }); tagged(listed(C)); };
  const E = 'name entryType startTime duration', no = () => refuse('Illegal constructor');
  class PerformanceEntry { constructor() { no(); } }
  class PerformanceMark extends PerformanceEntry {
    constructor(name, o) {
      if (!arguments.length) refuse('a mark needs a name');
      const x = Reflect.construct(Object, [], new.target);
      name = String(name); o = named(o);
      if (!hired && OLD.split(' ').includes(name)) bad(`\`${name}\` is a time of the page itself`, 'SyntaxError');
      let at = o.startTime; if (at === undefined) at = performance.now(); else { at = num(at); if (at < 0) refuse('a mark cannot stand before the start'); }
      x[OF] = { name, entryType: 'mark', startTime: at, duration: 0, detail: kept(o.detail) };
      return x;
    }
  }
  const num = v => { v = +v; if (!Number.isFinite(v)) refuse('that is no time'); return v; }, kept = v => v === undefined || v === null ? null : copied(v)[0];
  class PerformanceMeasure extends PerformanceEntry {}
  class PerformanceResourceTiming extends PerformanceEntry {}
  class PerformanceNavigationTiming extends PerformanceResourceTiming {}
  class PerformancePaintTiming extends PerformanceEntry {}
  own(PerformanceEntry, '', E); own(PerformanceMark, E, 'detail'); own(PerformanceMeasure, E, 'detail'); own(PerformanceResourceTiming, E, TIMES); own(PerformanceNavigationTiming, `${E} ${TIMES}`, LOADS); tagged(PerformancePaintTiming);
  class PerformanceTiming { constructor() { no(); } }
  for (const k of OLD.split(' ')) n.pair(PerformanceTiming.prototype, k, function () { const t = this[OF][k]; return t === undefined ? (LATE.test(k) ? 0 : n.born()) : Math.ceil(n.born() + t); });
  define(PerformanceTiming.prototype, 'toJSON', { value: function toJSON() { const o = {}; for (const k of OLD.split(' ')) o[k] = this[k]; return o; }, writable: true, enumerable: true, configurable: true });
  class PerformanceNavigation { constructor() { no(); } }
  rows(PerformanceNavigation, 'type redirectCount'); steady(PerformanceNavigation, 'TYPE_NAVIGATE TYPE_RELOAD TYPE_BACK_FORWARD'); define(PerformanceNavigation, 'TYPE_RESERVED', { value: 255, enumerable: true }); define(PerformanceNavigation.prototype, 'TYPE_RESERVED', { value: 255, enumerable: true });
  for (const C of [PerformanceTiming, PerformanceNavigation]) tagged(listed(C));
  const timing = row(PerformanceTiming, stamps), navigation = row(PerformanceNavigation, { type: 0, redirectCount: 0 });

  // How the page came. The host knows how long that took and does not say, so all of it was there at once.
  const zeros = list => Object.fromEntries(list.split(' ').map(k => [k, 0])), plain = { deliveryType: '', nextHopProtocol: '', contentType: '', renderBlockingStatus: 'non-blocking', serverTiming: Object.freeze([]) };
  let arrival = null, marks = [], files = [], paints = [], most = 250, full = false;
  function arrived() {
    if (hired) return [];
    arrival ??= row(PerformanceNavigationTiming, { ...zeros(`${TIMES} ${LOADS}`), ...plain, name: bornAt(), entryType: 'navigation', startTime: 0, duration: 0, initiatorType: 'navigation', type: cameBy(), responseStatus: 200, contentType: document.contentType });
    Object.assign(arrival[OF], stamps); arrival[OF].duration = arrival[OF].loadEventEnd;
    return [arrival];
  }
  // What came since the last time: Blood notes it for every window. What another site did not allow to be seen is 0.
  function look() {
    for (const [name, initiatorType, start, end, size, status, contentType, open] of n.fetched()) {
      const at = open ? start : 0, x = row(PerformanceResourceTiming, { ...zeros(TIMES), ...plain, name, entryType: 'resource', startTime: start, duration: end - start, initiatorType, fetchStart: start, domainLookupStart: at, domainLookupEnd: at, connectStart: at, connectEnd: at, requestStart: at, responseStart: open ? end : 0, responseEnd: end, transferSize: open && size ? size + 300 : 0, encodedBodySize: open ? size : 0, decodedBodySize: open ? size : 0, responseStatus: open ? status : 0, contentType: open ? contentType : '' });
      if (files.length < most) files.push(x); else if (!full) { full = true; later(() => { full = false; fire(performance, 'resourcetimingbufferfull'); }); }
      told(x);
    }
    const [first, filled] = n.painted();
    for (const [name, t] of [['first-paint', first], ['first-contentful-paint', filled]]) if (t >= 0 && !paints.some(x => x.name === name)) { const x = row(PerformancePaintTiming, { name, entryType: 'paint', startTime: t, duration: 0 }); paints.push(x); told(x); }
  }
  const inOrder = l => l.map((x, i) => [x, i]).sort((a, b) => a[0].startTime - b[0].startTime || a[1] - b[1]).map(x => x[0]);
  const all = () => { look(); return inOrder([...arrived(), ...files, ...marks, ...paints]); };
  const byType = (l, k) => l.filter(x => x.entryType === k), byName = (l, name, k) => l.filter(x => x.name === name && (k === undefined || x.entryType === k));

  function timeOf(x) {
    if (typeof x !== 'string') { x = num(x); if (x < 0) refuse('a time is not below 0'); return x; }
    if (!hired && x === 'navigationStart') return 0;
    if (!hired && OLD.split(' ').includes(x)) { const t = timing[x]; if (t === 0) bad(`\`${x}\` did not happen yet`, 'InvalidAccessError'); return stamps[x] ?? 0; }
    return marks.findLast(m => m.entryType === 'mark' && m.name === x)?.startTime ?? bad(`there is no mark \`${x}\``, 'SyntaxError');
  }
  const timeIn = x => timeOf(typeof x === 'number' ? x : String(x));
  function mark(name, o) { if (!arguments.length) refuse('`mark` takes a name'); if (o !== undefined && o !== null && typeof o !== 'object') refuse('`mark` takes an object'); const m = new PerformanceMark(name, o); marks.push(m); told(m); return m; }
  function measure(name, a, b) {
    if (!arguments.length) refuse('`measure` takes a name');
    const some = typeof a === 'object' && a !== null, o = some ? a : { start: a }, { start, duration, end, detail } = o;
    if (some && [start, duration, end, detail].some(v => v !== undefined)) {
      if (b !== undefined) refuse('`measure` takes an object or two marks');
      if (start === undefined && end === undefined) refuse('`measure` needs a start or an end');
      if (start !== undefined && duration !== undefined && end !== undefined) refuse('`measure` takes two of a start, an end and how long it was');
    }
    const long = duration === undefined ? 0 : timeOf(num(duration));
    const to = b !== undefined ? timeIn(b) : end !== undefined ? timeIn(end) : start !== undefined && duration !== undefined ? timeIn(start) + long : performance.now();
    const from = start !== undefined && start !== null ? timeIn(start) : duration !== undefined && end !== undefined ? to - long : 0;
    const m = row(PerformanceMeasure, { name: String(name), entryType: 'measure', startTime: from, duration: to - from, detail: some ? kept(detail) : null });
    marks.push(m); told(m); return m;
  }
  const clear = kind => name => { marks = marks.filter(m => m.entryType !== kind || (name !== undefined && m.name !== String(name))); };

  // ── who waits for them ──
  const KINDS = Object.freeze(hired ? ['mark', 'measure', 'resource'] : ['mark', 'measure', 'navigation', 'paint', 'resource']), waiting = new Set();
  let soon = false, dropped = 0;
  const told = x => { for (const w of waiting) if (w[OF].kinds.has(x.entryType)) { w[IN].push(x); tell(); } };
  function tell() { if (!soon) { soon = true; later(() => { soon = false; for (const w of [...waiting]) { const l = w[IN].splice(0); if (!l.length) continue; const o = w[OF].fresh ? { droppedEntriesCount: dropped } : {}; w[OF].fresh = false; out(w[OF].f, w, listOf(l), w, o); } }); } }
  class PerformanceObserverEntryList {
    constructor() { no(); }
    getEntries() { return [...this[OF]]; }
    getEntriesByType(k) { return byType(this[OF], String(k)); }
    getEntriesByName(name, k) { return byName(this[OF], String(name), k); }
  }
  const listOf = l => { const x = Object.create(PerformanceObserverEntryList.prototype); x[OF] = inOrder(l); return x; };
  class PerformanceObserver {
    constructor(f) { if (typeof f !== 'function') refuse('a `PerformanceObserver` takes a function'); this[OF] = { f, kinds: new Set(), how: null, fresh: true }; this[IN] = []; }
    observe(o) {
      o = named(o); const { entryTypes, type, buffered } = o, me = this[OF];
      if (entryTypes === undefined && type === undefined) refuse('`observe` has to be told what for');
      if (entryTypes !== undefined && type !== undefined) refuse('`observe` takes `type` or `entryTypes`');
      if (entryTypes !== undefined && (entryTypes === null || typeof entryTypes !== 'object')) refuse('`entryTypes` has to be a list');
      const how = type === undefined ? 'many' : 'one';
      if (me.how && me.how !== how) bad('this one was told the other way what to look for', 'InvalidModificationError');
      me.how = how;
      const list = (type === undefined ? Array.from(entryTypes, String) : [String(type)]).filter(k => { const known = KINDS.includes(k); if (!known) n.missing(`entries of the type \`${k}\` for a \`PerformanceObserver\``); return known; });
      if (!list.length) return;
      look();
      if (how === 'many') me.kinds = new Set(list); else me.kinds.add(list[0]);
      waiting.add(this);
      if (type !== undefined && buffered) { const l = byType(all(), list[0]).filter(x => x.entryType !== 'navigation' || stamps.loadEventEnd); this[IN].push(...l); if (l.length) tell(); }
    }
    disconnect() { waiting.delete(this); this[OF].kinds.clear(); this[OF].how = null; this[IN] = []; }
    takeRecords() { return this[IN].splice(0); }
    static get supportedEntryTypes() { return KINDS; }
  }
  for (const C of [PerformanceObserver, PerformanceObserverEntryList]) tagged(listed(C));
  let ended = !!stamps.loadEventEnd;
  // Called at every turn while somebody waits.
  function turned() { look(); if (!ended && stamps.loadEventEnd) { ended = true; for (const x of arrived()) told(x); } }
  return {
    PerformanceEntry, PerformanceMark, PerformanceMeasure, PerformanceResourceTiming, PerformanceNavigationTiming, PerformancePaintTiming, PerformanceObserver, PerformanceObserverEntryList, PerformanceTiming, PerformanceNavigation,
    timing, navigation, mark, measure, clearMarks: clear('mark'), clearMeasures: clear('measure'), turned, waits: () => waiting.size > 0,
    clearResourceTimings() { look(); files = []; }, setResourceTimingBufferSize(k) { if (!arguments.length) refuse('this takes a number'); look(); most = k >>> 0; },
    getEntries: all, getEntriesByType(k) { if (!arguments.length) refuse('`getEntriesByType` takes a type'); return byType(all(), String(k)); }, getEntriesByName(name, k) { if (!arguments.length) refuse('`getEntriesByName` takes a name'); return byName(all(), String(name), k); },
  };
}
