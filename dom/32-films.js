// ── films, which are played when they are in H.264, and sound, which is not even loaded ──

// Pages choose a file, hear how large and how long the film is and that it could be played, and read the lines under it: that part is as in browsers.
// One that is not muted begins only after someone did something on the page, as in browsers; its sound is not heard. Others than H.264 are refused. Read when a page first has a film.
let films = null;
const inFilms = () => films ??= makeFilms();
lazily(inFilms, 'VideoPlaybackQuality TimeRanges MediaError TextTrackCue VTTCue TextTrackCueList TextTrack TextTrackList');
kind('TrackEvent', 'Event', { track: null });
// The page hears `load` only once its films know what they can play.
function holdLoad(by) { holds += by; if (holds === 0) later(atEnd); }
// later: unasked n out requestAnimationFrame refuse bad later fire define listed tagged handlers make kinds document address askFile lowered finite documentOf holdLoad matchMedia hidden OF WAIT EventTarget DOMException HTMLElement HTMLMediaElement TextDecoder URL queueMicrotask setTimeout hasActed IntersectionObserver
function makeFilms() {
  const usual = { subtitles: 1, captions: 1, descriptions: 1, chapters: 1, metadata: 1 }, isFilm = x => x instanceof HTMLMediaElement, of = x => x[OF] ??= {}, isSource = x => x.localName === 'source' && x instanceof HTMLElement;
  class TimeRanges {
    constructor(k, to) { if (k !== WAIT) refuse('Illegal constructor'); this[OF] = to; }
    get length() { return this[OF] > 0 ? 1 : 0; }
    start(i) { if (!arguments.length) refuse('`start` takes a number'); if (i >>> 0 >= this.length) bad('there is no such stretch', 'IndexSizeError'); return 0; }
    end(i) { if (!arguments.length) refuse('`end` takes a number'); if (i >>> 0 >= this.length) bad('there is no such stretch', 'IndexSizeError'); return this[OF]; }
  }
  class MediaError { constructor(k) { if (k !== WAIT) refuse('Illegal constructor'); } get code() { return 4; } get message() { return 'nothing is played here'; } }
  'MEDIA_ERR_ABORTED MEDIA_ERR_NETWORK MEDIA_ERR_DECODE MEDIA_ERR_SRC_NOT_SUPPORTED'.split(' ').forEach((k, i) => { for (const o of [MediaError, MediaError.prototype]) define(o, k, { value: i + 1, enumerable: true }); });

  // ── which file ──

  // What was still to be said of a file is forgotten once another one is looked for.
  const task = (x, f) => { const t = of(x).turn; later(() => { if (of(x).turn === t) f(); }); };
  const refused = (x, why = 'NotSupportedError') => { const f = of(x), l = f.plays ?? []; f.plays = []; for (const p of l) p.no(new DOMException('nothing is played here', why)); };
  const loud = x => !x.muted && x.volume > 0 && !hasActed();
  // ── playing ──

  // What the engine shows goes by the same clock (`live_film.blood`): both are told where it starts, when and how fast.
  const timeOf = x => { const f = of(x); return f.on ? Math.min(f.lasts, f.start + Math.max(n.clock() - f.since, 0) / 1000 * (f.rate ?? 1)) : f.start ?? 0; };
  const halt = x => { const f = of(x); f.start = timeOf(x); f.most = Math.max(f.most ?? 0, f.start); f.on = false; f.beat = (f.beat ?? 0) + 1; n.filmRun(x, f.name, f.start, 0); };
  // Goes on as soon as the bytes are there. `said` is what the page hears then.
  function run(x, ...said) {
    const f = of(x), beat = f.beat = (f.beat ?? 0) + 1;
    const begin = () => {
      if (f.beat !== beat || f.paused) return;
      const got = n.filmRun(x, f.name, f.start, 0);
      if (got === false) { setTimeout(begin, 20); return; }
      f.seeks = false;
      for (const type of said) task(x, () => { if (type === 'playing') { if (f.beat !== beat) return; fire(x, type); const l = f.plays ?? []; f.plays = []; for (const p of l) p.ok(); } else fire(x, type); });
      f.on = true; f.since = n.clock(); n.filmRun(x, f.name, f.start, f.rate ?? 1); f.told = f.since;
      pulse(x, beat); watch(x);
    };
    begin();
  }
  // `timeupdate` four times a second, and the end.
  function pulse(x, beat) {
    const f = of(x), rate = f.rate ?? 1, left = rate > 0 ? (f.lasts - timeOf(x)) / rate * 1000 : Infinity;
    setTimeout(() => {
      if (f.beat !== beat || !f.on) return;
      if (timeOf(x) < f.lasts - 1e-6) { fire(x, 'timeupdate'); if (f.beat === beat) pulse(x, beat); return; }
      halt(x); f.start = f.lasts;
      if (x.loop) { f.start = 0; f.seeks = true; for (const type of ['seeking', 'waiting', 'timeupdate', 'seeked']) task(x, () => fire(x, type)); return run(x, 'canplay', 'playing', 'canplaythrough'); }
      fire(x, 'timeupdate'); f.paused = true;
      task(x, () => fire(x, 'pause')); task(x, () => fire(x, 'ended'));
    }, Math.max(Math.min(250, left), 1));
  }
  // One without sound that begins by itself does so once some of it is seen, stops when none is and goes on after that, until a script has it play or stop.
  let sights = null;
  const begin = x => { const f = of(x); if (f.still) { n.filmRun(x, f.name, 0, 1); own(x); return; } f.paused = false; fire(x, 'play'); run(x, 'playing'); };
  const own = x => { const f = of(x); if (!f.ruled) { f.ruled = true; sights?.unobserve(x); } };
  function onSight(x) {
    sights ??= new IntersectionObserver(l => {
      for (const e of l) {
        const x = e.target, f = of(x);
        if (f.ruled || !f.ready || !x.autoplay) continue;
        if (e.intersectionRatio > 0) { if ((f.paused ?? true) && !loud(x) && !(f.start >= f.lasts)) begin(x); }
        else if (!(f.paused ?? true)) { f.paused = true; if (f.on) halt(x); else f.beat = (f.beat ?? 0) + 1; task(x, () => fire(x, 'timeupdate')); task(x, () => fire(x, 'pause')); }
      }
    }, { threshold: 1e-6 });
    sights.unobserve(x); sights.observe(x);
  }
  const settled = x => { const f = of(x); if (f.holds) { f.holds = false; holdLoad(-1); } };
  function choose(x) {
    const f = of(x);
    f.turn = (f.turn ?? 0) + 1; f.net = 3; f.last = null; f.idle = false; if (f.ready) { f.ready = 0; f.size = null; f.lasts = NaN; f.start = 0; f.on = false; f.beat = (f.beat ?? 0) + 1; f.most = 0; f.seeks = false; }
    if (!f.holds && n.here(x) && document.readyState !== 'complete') { f.holds = true; holdLoad(1); }
    const t = f.turn;
    queueMicrotask(() => {
      if (f.turn !== t) return;
      const src = x.getAttribute('src'), first = src === null ? [...x.children].find(isSource) : null;
      if (src === null && !first) { f.net = 0; settled(x); return; }
      f.net = 2; task(x, () => fire(x, 'loadstart'));
      if (src === null) return tryNext(x, first);
      const url = src === '' ? null : address(src);
      if (url) f.src = url;
      if (!url) return fail(x, url);
      wanted(x, () => open(x, src, url, () => fail(x, url)));
    });
  }
  // With `preload=none` a film waits until somebody wants to see it, or calls `load()`.
  const wanted = (x, go) => { const f = of(x); if (x.preload !== 'none' || x.autoplay || f.plays?.length || f.asked) return go(); f.idle = true; n.film(x, ''); f.go = go; task(x, () => { f.net = 1; fire(x, 'suspend'); settled(x); }); };
  // ── what its file says ──

  // Those that wait for a file.
  const waiting = new Set();
  // What the sources can be by their type: the files whose header is read (`film.blood`), with what browsers play in them.
  const KNOWN = /^(?:video\/(?:mp4|x-m4v|webm|x-matroska)|application\/(?:vnd\.apple\.mpegurl|x-mpegurl))$/, CODECS = /^(?:avc[13]\.|mp4a\.|av01\.|vp0?[89](?:\.|$)|opus$|vorbis$|flac$)/;
  function can(type) {
    const [kind, ...more] = lowered(type).split(';'), codecs = more.map(s => s.trim()).find(s => s.startsWith('codecs='));
    if (!KNOWN.test(kind.trim())) return '';
    if (!codecs) return 'maybe';
    return codecs.slice(7).replace(/"/g, '').split(',').every(s => CODECS.test(s.trim())) ? 'probably' : '';
  }
  function open(x, src, url, lost) {
    const f = of(x), t = f.turn;
    f.name = src;
    if (x.localName !== 'video') return lost();
    if (x.loading === 'lazy') settled(x);
    const look = () => {
      if (f.turn !== t) { waiting.delete(look); return; }
      const s = n.film(x, src);
      if (s === null) return;
      waiting.delete(look);
      if (!s) lost(); else if (s[2] < 0) lengthOf(url, v => { if (f.turn === t) there(x, s, v); }); else there(x, s, s[2] || Infinity);
    };
    waiting.add(look); look();
  }
  // How long a film in streams is stands with the parts of one of them; without an end it goes on.
  function lengthOf(url, then, deep = 0) {
    askFile('fetch', url, (status, _, body) => {
      const s = status === 0 || status >= 400 ? '' : typeof body === 'string' ? body : new TextDecoder().decode(body), l = s.split(/\r?\n/), k = l.findIndex(y => y.startsWith('#EXT-X-STREAM-INF:')), part = k < 0 ? '' : l.slice(k + 1).find(y => y && y[0] !== '#');
      if (part && !deep) { const next = URL.parse(part, url); return next ? lengthOf(next.href, then, 1) : then(Infinity); }
      let all = 0;
      for (const y of l) if (y.startsWith('#EXTINF:')) all += parseFloat(y.slice(8)) || 0;
      then(all > 0 && s.includes('#EXT-X-ENDLIST') ? all : Infinity);
    });
  }
  // The events of a film that came, in the order of Chromium.
  function there(x, [w, h], lasts) {
    const f = of(x), say = (...l) => { for (const type of l) task(x, () => fire(x, type)); };
    task(x, () => { f.size = [w, h]; f.lasts = lasts; f.ready = 1; f.start ??= 0; f.lost = null; fire(x, 'durationchange'); });
    say('resize', 'loadedmetadata');
    task(x, () => { f.ready = 4; f.net = 1; fire(x, 'progress'); });
    say('suspend', 'loadeddata');
    task(x, () => settled(x));
    say('canplay');
    task(x, () => {
      const asked = (f.plays?.length ?? 0) > 0;
      if (!asked && !(x.autoplay && !f.ruled && (f.paused ?? true) && !loud(x))) { fire(x, 'canplaythrough'); watch(x); return; }
      const can = n.filmRun(x, f.name, f.start ?? 0, 0) !== null;
      // One that is not played here still takes the size of its film then.
      if (!can) n.missing('films other than H.264 in MP4');
      f.still = !can;
      if (asked) { if (can) { run(x, 'playing', 'canplaythrough'); return; } fire(x, 'canplaythrough'); f.paused = true; fire(x, 'pause'); refused(x, 'NotAllowedError'); return; }
      fire(x, 'canplaythrough'); watch(x);
      if (x.muted || !(x.volume > 0)) onSight(x); else begin(x);
    });
  }
  function seek(x, to) {
    const f = of(x), on = f.on;
    if (on) halt(x);
    f.start = Math.min(Math.max(to, 0), f.lasts);
    for (const type of on ? ['seeking', 'waiting', 'timeupdate', 'seeked'] : ['seeking', 'timeupdate', 'seeked']) task(x, () => fire(x, type));
    if (on) { f.seeks = true; run(x, 'canplay', 'playing', 'canplaythrough'); } else n.filmRun(x, f.name, f.start, 0);
    watch(x);
  }
  // Those that ask to hear of the next picture. A film that stands still shows no new one, so after a few frames nothing is waited for.
  let shotId = 0;
  function watch(x) {
    const f = of(x);
    if (f.watching || !f.shots?.size || !f.ready) return;
    f.watching = true;
    let idle = 0;
    const look = now => {
      if (!f.shots.size) { f.watching = false; return; }
      let s = n.filmShot(x), there = true;
      // One that stands still has no player yet, and its bytes may be on the way.
      if (s === null && !f.on) { there = n.filmRun(x, f.name, f.start ?? 0, 0) === true; s = n.filmShot(x); }
      if (s === null || s[0] === f.presented) { if (f.on || ++idle < (there && s !== null ? 4 : 120)) requestAnimationFrame(look); else f.watching = false; return; }
      f.presented = s[0];
      const due = [...f.shots.values()], data = { presentationTime: now, expectedDisplayTime: now, width: x.videoWidth, height: x.videoHeight, mediaTime: s[1], presentedFrames: s[0], processingDuration: 0 };
      f.shots.clear(); f.watching = false;
      for (const g of due) out(g, undefined, now, { ...data });
    };
    requestAnimationFrame(look);
  }
  function onShot(x, g) { const f = of(x); (f.shots ??= new Map()).set(++shotId, g); watch(x); return shotId; }
  class VideoPlaybackQuality {
    constructor(k, frames) { if (k !== WAIT) refuse('Illegal constructor'); this[OF] = [frames, n.clock()]; }
    get totalVideoFrames() { return this[OF][0]; }
    get droppedVideoFrames() { return 0; }
    get corruptedVideoFrames() { return 0; }
    get creationTime() { return this[OF][1]; }
  }
  const quality = x => new VideoPlaybackQuality(WAIT, n.filmShot(x)?.[0] ?? 0);
  // A page that tries the same file again at every `error` would go on for ever.
  function fail(x, url) {
    const f = of(x), end = () => { f.error = new MediaError(WAIT); f.net = 3; refused(x); fire(x, 'error'); settled(x); };
    f.idle = false; f.tries = url && url === f.lost ? (f.tries ?? 0) + 1 : 0; f.lost = url;
    if (url && x.localName !== 'video') n.missing('sound');
    if (f.tries > 2) { const t = f.turn; settled(x); setTimeout(() => { if (f.turn === t) end(); }, 100); } else task(x, end);
  }
  function tryNext(x, s) {
    const f = of(x);
    f.net = 2;
    while (s && !isSource(s)) s = s.nextElementSibling;
    if (!s) { f.net = 3; refused(x); settled(x); return; }
    f.last = s;
    const src = s.getAttribute('src'), url = src ? address(src) : null, media = s.getAttribute('media');
    const lost = () => task(x, () => { fire(s, 'error'); queueMicrotask(() => { if (f.last === s) tryNext(x, s.nextElementSibling); }); });
    if (!url || (s.getAttribute('type') && !can(s.getAttribute('type'))) || (media && !matchMedia(media).matches)) return lost();
    f.src = url;
    wanted(x, () => open(x, src, url, lost));
  }
  function load(x, asked = false) {
    const f = of(x), l = f.plays ?? [], was = f.net ?? 0;
    f.asked = asked; f.ruled = false;
    f.turn = (f.turn ?? 0) + 1; f.plays = [];
    for (const p of l) p.no(new DOMException('another file was asked for', 'AbortError'));
    if (was !== 0) { task(x, () => fire(x, 'emptied')); f.net = 0; const t = f.turn; f.paused = true; f.error = null; f.rate = f.usualRate; choose(x); if (f.turn !== t) later(() => fire(x, 'emptied')); return; }
    f.error = null; f.rate = f.usualRate;
    choose(x);
  }
  function play(x) {
    const f = of(x);
    if (f.error) return Promise.reject(new DOMException('nothing is played here', 'NotSupportedError'));
    own(x);
    if (loud(x)) return Promise.reject(new DOMException('with its sound a film begins only after someone did something here', 'NotAllowedError'));
    if (f.ready) {
      if (n.filmRun(x, f.name, timeOf(x), f.on ? f.rate ?? 1 : 0) === null) { n.missing('films other than H.264 in MP4'); return Promise.reject(new DOMException('this film is not played here', 'NotAllowedError')); }
      if (!x.muted) n.missing('the sound of films');
      if (!(f.paused ?? true)) return f.on ? Promise.resolve() : new Promise((ok, no) => { (f.plays ??= []).push({ ok, no }); });
      const p = new Promise((ok, no) => { (f.plays ??= []).push({ ok, no }); }), again = f.start >= f.lasts;
      f.paused = false;
      if (again) { f.start = 0; f.seeks = true; task(x, () => fire(x, 'seeking')); }
      task(x, () => fire(x, 'play'));
      if (again) for (const type of ['waiting', 'timeupdate', 'seeked']) task(x, () => fire(x, type));
      if (again) run(x, 'canplay', 'playing', 'canplaythrough'); else run(x, 'playing');
      return p;
    }
    const p = new Promise((ok, no) => { (f.plays ??= []).push({ ok, no }); });
    const idle = f.net && f.idle;
    if (!f.net) choose(x); else if (idle) { f.idle = false; f.net = 2; }
    if (f.paused ?? true) { f.paused = false; later(() => fire(x, 'play')); later(() => fire(x, 'waiting')); }
    else if (f.net === 3 && f.last !== null && !f.last?.nextElementSibling) later(() => refused(x));
    if (idle) f.go();
    return p;
  }
  function pause(x) {
    const f = of(x);
    if (!f.net) choose(x);
    own(x);
    if (f.paused ?? true) return;
    f.paused = true;
    if (f.on) halt(x); else f.beat = (f.beat ?? 0) + 1;
    const l = f.plays ?? []; f.plays = [];
    later(() => { fire(x, 'timeupdate'); fire(x, 'pause'); for (const p of l) p.no(new DOMException('it was stopped before it began', 'AbortError')); });
  }
  // What came on the page, or in a film that is not on it.
  function came(x) {
    if (isFilm(x)) { if (!of(x).net && (x.hasAttribute('src') || [...x.children].some(isSource))) choose(x); for (const y of x.children) if (y.localName === 'track') came(y); return; }
    const up = x.parentNode;
    if (!isFilm(up)) return;
    if (x.localName === 'source') {
      if (!isSource(x)) return;
      const f = of(up);
      if (up.hasAttribute('src')) return;
      if (!f.net) choose(up); else if (f.net === 3 && f.last && f.last.nextElementSibling === x) { f.net = 2; tryNext(up, x); }
      return;
    }
    if (!known.has(x)) { known.set(x, up); tell(up, 'addtrack', x.track); }
    pickLater(up);
    read(x);
  }
  function went(x) {
    if (isFilm(x)) { queueMicrotask(() => { if (!n.here(x)) pause(x); }); return; }
    const up = known.get(x);
    if (up && x.parentNode !== up) { known.delete(x); tell(up, 'removetrack', x.track); }
  }

  // ── the lines ──

  const known = new WeakMap(), LINES = Symbol(), CUE = Symbol();
  const tell = (film, type, track) => { const l = film.textTracks; later(() => fire(l, type, { track }, kinds.TrackEvent)); };
  // Which of them show without anyone asking: those with `default`.
  function pickLater(film) {
    const f = of(film);
    if (f.picking) return;
    f.picking = true;
    later(() => {
      f.picking = false;
      const all = [...film.children].filter(y => y.localName === 'track' && !y[OF]?.[LINES].seen), some = [...film.textTracks];
      for (const y of all) y.track[LINES].seen = true;
      for (const group of [['subtitles', 'captions'], ['descriptions']]) {
        if (some.some(t => group.includes(t.kind) && t.mode === 'showing')) continue;
        const y = all.find(z => z.default && group.includes(z.track.kind) && z.track.mode === 'disabled');
        if (y) y.track.mode = 'showing';
      }
      for (const y of all) if (y.default && (y.track.kind === 'metadata' || y.track.kind === 'chapters') && y.track.mode === 'disabled') y.track.mode = 'hidden';
    });
  }
  // Has the file of a `<track>` read, once anybody wants its lines.
  function read(x, again) {
    const t = x.track[LINES], src = x.getAttribute('src');
    if (again) { t.state = 0; t.asked = false; t.cues.length = 0; counted(t); t.turn = (t.turn ?? 0) + 1; }
    if (t.asked || t.mode === 'disabled' || !isFilm(x.parentNode)) return;
    t.asked = true;
    const turn = t.turn, end = l => { if (t.turn !== turn) return; if (l) for (const c of l) put(x.track, c); t.state = l ? 2 : 3; fire(x, l ? 'load' : 'error'); };
    queueMicrotask(() => {
      if (t.turn !== turn) return;
      t.state = 1;
      const url = src ? address(src) : null;
      if (!url) return later(() => end(null));
      askFile('fetch', url, (status, _, body) => later(() => end(status === 0 || status >= 400 ? null : linesOf(typeof body === 'string' ? body : new TextDecoder().decode(body)))));
    });
  }
  const before = (a, b) => a.start !== b.start ? a.start - b.start : a.end === b.end ? 0 : b.end - a.end;
  function put(track, cue) {
    const l = track[LINES].cues, c = cue[CUE];
    let k = l.length;
    while (k > 0 && before(c, l[k - 1][CUE]) < 0) k--;
    l.splice(k, 0, cue); c.track = track; counted(track[LINES]);
  }
  // Both lists have their numbers as properties of their own, that say what stands there now.
  function numbered(l, all) { const have = l[CUE] ?? 0, count = all().length; for (let k = have; k < count; k++) define(l, k, { get: () => all()[k], enumerable: true, configurable: true }); for (let k = count; k < have; k++) delete l[k]; l[CUE] = count; return l; }
  const counted = t => { if (t.list) numbered(t.list, () => t.cues); };
  class TextTrackCueList { constructor(k, all) { if (k !== WAIT) refuse('Illegal constructor'); this[LINES] = all; this[CUE] = 0; } get length() { return this[LINES].length; } [Symbol.iterator]() { return this[LINES][Symbol.iterator](); } getCueById(id) { id = String(id); return id === '' ? null : this[LINES].find(c => c.id === id) ?? null; } }
  const listOf = all => numbered(new TextTrackCueList(WAIT, all), () => all);
  class TextTrack extends EventTarget {
    constructor(k, of, kind, label, language) { if (k !== WAIT) refuse('Illegal constructor'); super(); this[LINES] = { of, kind, label, language, mode: 'disabled', cues: [], state: 0 }; }
    get kind() { const { of, kind } = this[LINES]; if (!of) return kind; const v = of.getAttribute('kind'); return v === null ? 'subtitles' : Object.hasOwn(usual, lowered(v)) ? lowered(v) : 'metadata'; }
    get label() { const { of, label } = this[LINES]; return of ? of.getAttribute('label') ?? '' : label; }
    get language() { const { of, language } = this[LINES]; return of ? of.getAttribute('srclang') ?? '' : language; }
    get id() { return this[LINES].of?.id ?? ''; }
    get inBandMetadataTrackDispatchType() { return ''; }
    get mode() { return this[LINES].mode; }
    set mode(v) {
      const t = this[LINES]; v = String(v);
      if (v === t.mode || (v !== 'disabled' && v !== 'hidden' && v !== 'showing')) return;
      t.mode = v;
      const film = t.film ?? t.of?.parentNode;
      if (isFilm(film)) { const f = of(film); if (!f.changing) { f.changing = true; later(() => { f.changing = false; fire(film.textTracks, 'change'); }); } }
      if (t.of) read(t.of);
    }
    get cues() { const t = this[LINES]; return t.mode === 'disabled' ? null : t.list ??= listOf(t.cues); }
    get activeCues() { const t = this[LINES]; return t.mode === 'disabled' ? null : t.now ??= listOf([]); }
    addCue(c) { if (!(c instanceof TextTrackCue)) refuse('`addCue` takes a cue'); c[CUE].track?.removeCue(c); put(this, c); }
    removeCue(c) { if (!(c instanceof TextTrackCue)) refuse('`removeCue` takes a cue'); if (c[CUE].track !== this) bad('that cue is not in this track', 'NotFoundError'); const l = this[LINES].cues; l.splice(l.indexOf(c), 1); c[CUE].track = null; counted(this[LINES]); }
  }
  handlers(TextTrack.prototype, 'cuechange');
  const tracksOf = l => [...l[LINES].children].filter(x => x.localName === 'track').map(x => x.track).concat(l[LINES][OF].added ?? []);
  class TextTrackList extends EventTarget {
    constructor(k, film) { if (k !== WAIT) refuse('Illegal constructor'); super(); this[LINES] = film; this[CUE] = 0; }
    get length() { return tracksOf(this).length; }
    getTrackById(id) { return tracksOf(this).find(t => t.id === String(id)) ?? null; }
    [Symbol.iterator]() { return tracksOf(this)[Symbol.iterator](); }
  }
  handlers(TextTrackList.prototype, 'change addtrack removetrack');
  for (let k = 0; k < 16; k++) define(TextTrackList.prototype, k, { get() { return tracksOf(this)[k]; }, configurable: true });
  const time = (v, open) => { v = +v; if (Number.isNaN(v) || (!open && !Number.isFinite(v))) refuse('that is no time'); return v; };
  const part = v => { v = finite(v); if (v < 0 || v > 100) bad('that is no percentage', 'IndexSizeError'); return v; };
  class TextTrackCue extends EventTarget {
    constructor(k, start, end) { if (k !== WAIT) refuse('Illegal constructor'); super(); this[CUE] = { id: '', start, end, pause: false, track: null, vertical: '', snap: true, line: 'auto', lineAlign: 'start', position: 'auto', positionAlign: 'auto', size: 100, align: 'center', text: '' }; }
    get track() { return this[CUE].track; }
    get id() { return this[CUE].id; } set id(v) { this[CUE].id = String(v); }
    get startTime() { return this[CUE].start; } set startTime(v) { this[CUE].start = time(v); again(this); }
    get endTime() { return this[CUE].end; } set endTime(v) { this[CUE].end = time(v, true); again(this); }
    get pauseOnExit() { return this[CUE].pause; } set pauseOnExit(v) { this[CUE].pause = !!v; }
  }
  const again = c => { const t = c[CUE].track; if (t) { const l = t[LINES].cues; l.splice(l.indexOf(c), 1); put(t, c); } };
  handlers(TextTrackCue.prototype, 'enter exit');
  class VTTCue extends TextTrackCue {
    constructor(start, end, text) { if (arguments.length < 3) refuse('a cue takes two times and a text'); super(WAIT, time(start), time(end, true)); this[CUE].text = String(text); }
    get line() { return this[CUE].line; } set line(v) { this[CUE].line = v === 'auto' ? v : finite(v); }
    get position() { return this[CUE].position; } set position(v) { this[CUE].position = v === 'auto' ? v : part(v); }
    get size() { return this[CUE].size; } set size(v) { this[CUE].size = part(v); }
    get snapToLines() { return this[CUE].snap; } set snapToLines(v) { this[CUE].snap = !!v; }
    get text() { return this[CUE].text; } set text(v) { this[CUE].text = String(v); }
    getCueAsHTML() { return htmlOf(this[CUE].text); }
  }
  for (const [k, words] of [['vertical', ['', 'rl', 'lr']], ['lineAlign', ['start', 'center', 'end']], ['positionAlign', ['line-left', 'center', 'line-right', 'auto']], ['align', ['start', 'center', 'end', 'left', 'right']]])
    define(VTTCue.prototype, k, { get() { return this[CUE][k]; }, set(v) { v = String(v); if (words.includes(v)) this[CUE][k] = v; }, enumerable: true, configurable: true });

  // ── WebVTT ──

  // `null` when it is no such file.
  function linesOf(s) {
    const l = s.replace(/^\uFEFF/, '').replace(/\0/g, '\uFFFD').split(/\r\n|\n|\r/), out = [];
    if (!/^WEBVTT(?:[ \t]|$)/.test(l[0])) return null;
    let at = 1, head = l[1] !== undefined && l[1] !== '';
    if (!head) at++;
    while (at < l.length) {
      if (!head && l[at] === '') { at++; continue; }
      let text = '', cue = null, timed = false, k = 0;
      for (; at < l.length; at++) {
        const line = l[at]; k++;
        if (line.includes('-->')) {
          if (head || timed || k > 2) break;
          timed = true; cue = timesOf(line);
          if (cue) { cue.id = text; text = ''; }
        } else if (line === '') break; else text += (text && '\n') + line;
      }
      if (cue) { cue.text = text; out.push(cue); }
      head = false;
    }
    return out;
  }
  const secondsOf = (h, m, s, f) => +(h ?? 0) * 3600 + +m * 60 + +s + +f / 1000;
  function timesOf(line) {
    const m = /^[ \t\f]*(?:(\d+):)?(\d\d):(\d\d)\.(\d{3})[ \t\f]*-->[ \t\f]*(?:(\d+):)?(\d\d):(\d\d)\.(\d{3})(?!\d)(.*)$/.exec(line);
    if (!m || +m[2] > 59 || +m[3] > 59 || +m[6] > 59 || +m[7] > 59) return null;
    const cue = new VTTCue(secondsOf(m[1], m[2], m[3], m[4]), secondsOf(m[5], m[6], m[7], m[8]), ''), c = cue[CUE], share = s => /^\d+(?:\.\d+)?%$/.test(s) && parseFloat(s) <= 100 ? parseFloat(s) : null;
    for (const word of m[9].split(/[ \t\f]+/)) {
      const cut = word.indexOf(':'), name = word.slice(0, cut), v = word.slice(cut + 1);
      if (cut < 1 || v === '') continue;
      if (name === 'vertical') { if (v === 'rl' || v === 'lr') c.vertical = v; }
      else if (name === 'align') { if (['start', 'center', 'end', 'left', 'right'].includes(v)) c.align = v; }
      else if (name === 'size') c.size = share(v) ?? c.size;
      else if (name === 'position') {
        const [a, b] = v.split(','), p = share(a);
        if (p === null || (b !== undefined && !['line-left', 'center', 'line-right'].includes(b))) continue;
        c.position = p; if (b) c.positionAlign = b;
      } else if (name === 'line') {
        const [a, b] = v.split(','), p = a.endsWith('%') ? share(a) : /^-?\d+(?:\.\d+)?$/.test(a) ? +a : null;
        if (p === null || (b !== undefined && !['start', 'center', 'end'].includes(b))) continue;
        c.line = p; c.snap = !a.endsWith('%'); if (b) c.lineAlign = b;
      }
    }
    return cue;
  }
  const TAGS = { c: 'span', v: 'span', lang: 'span', i: 'i', b: 'b', u: 'u', ruby: 'ruby', rt: 'rt' };
  function htmlOf(s) {
    if (s === '') { const p = document.createDocumentFragment(); p.append(document.createTextNode('')); return p; }
    const top = document.createDocumentFragment(), open = [], tongues = [], reader = document.createElement('textarea');
    const plain = t => { if (!t.includes('&')) return t; unasked(() => { reader.innerHTML = t.replace(/</g, '&lt;'); }); return reader.value; }, say = t => { if (t) (open.at(-1)?.[1] ?? top).append(document.createTextNode(plain(t))); };
    for (const m of s.matchAll(/<([^>]*)(?:>|$)|[^<]+/g)) {
      if (m[1] === undefined) { say(m[0]); continue; }
      const w = m[1];
      if (/^\d/.test(w)) { if (/^(?:\d{2,}:)?[0-5]\d:[0-5]\d\.\d{3}$/.test(w)) (open.at(-1)?.[1] ?? top).append(document.createProcessingInstruction('timestamp', w)); continue; }
      if (w[0] === '/') {
        const name = w.slice(1), last = open.at(-1)?.[0];
        if (last === name || (name === 'ruby' && last === 'rt')) { open.pop(); if (last === 'rt' && name === 'ruby') open.pop(); if (name === 'lang') tongues.pop(); }
        continue;
      }
      const [, name, styles, rest] = /^([^.\s]*)((?:\.[^.\s]*)*)\s*([^]*)$/.exec(w) ?? [, '', '', ''];
      if (!Object.hasOwn(TAGS, name) || (name === 'rt' && open.at(-1)?.[0] !== 'ruby')) continue;
      const x = document.createElement(TAGS[name]), kinds = styles.split('.').filter(y => y !== ''), words = plain(rest.replace(/\s+/g, ' ').trim());
      if (kinds.length) x.className = kinds.join(' ');
      if (name === 'v') x.title = words;
      if (name === 'lang') { tongues.push(words); x.lang = words; } else if (tongues.length && tongues.at(-1)) x.lang = tongues.at(-1);
      (open.at(-1)?.[1] ?? top).append(x); open.push([name, x]);
    }
    return top;
  }

  for (const C of [VideoPlaybackQuality, TimeRanges, MediaError, TextTrackCue, VTTCue, TextTrackCueList, TextTrack, TextTrackList]) { listed(C); tagged(C); }
  return {
    VideoPlaybackQuality, onShot, quality, TimeRanges, MediaError, TextTrackCue, VTTCue, TextTrackCueList, TextTrack, TextTrackList, play, pause, load, came, went, read, can, seek, timeOf, paced: (x, v) => { const f = of(x); halt(x); f.rate = v; f.on = true; f.since = n.clock(); n.filmRun(x, f.name, f.start, v); pulse(x, f.beat); },
    look: () => { for (const f of [...waiting]) f(); },
    stretches: (x, played) => new TimeRanges(WAIT, played ? Math.max(of(x).most ?? 0, of(x).on ? timeOf(x) : 0) : of(x).lasts), trackOf: x => x[OF] ??= new TextTrack(WAIT, x), stateOf: x => x.track[LINES].state,
    tracksIn: film => { const l = of(film).tracks ??= new TextTrackList(WAIT, film); return numbered(l, () => tracksOf(l)); },
    add(film, kind, label, language) {
      kind = String(kind); if (!Object.hasOwn(usual, kind)) refuse(`\`${kind}\` is no kind of lines`);
      const t = new TextTrack(WAIT, null, kind, String(label), String(language)); t[LINES].mode = 'hidden'; t[LINES].film = film; t[LINES].state = 2;
      (of(film).added ??= []).push(t); tell(film, 'addtrack', t); return t;
    },
  };
}
