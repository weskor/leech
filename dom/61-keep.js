// ── what a site keeps from one visit to the next ──

// The host gets it as one text (`App.keep`) and hands it back before the page is loaded (`App.kept`). `S.saved` has what no script has asked for yet, per origin.
let packer = null;
const inPacker = () => packer ??= makePacker(), keepAll = () => inPacker().all();
// Takes one part of it out for good: `local`, `bases` or `caches`.
function savedOf(part) { if (!n.hasKept() && !S.saved) return undefined; S.saved ??= readSaved(); const mine = S.saved.get(n.origin()), v = mine?.[part]; if (mine) delete mine[part]; return v; }
function readSaved() {
  const s = n.kept();
  if (s !== '') try { const o = JSON.parse(s); if (o.fleam === 1) return new Map(Object.entries(o.sites)); throw 0; } catch (_) { n.say('error', 'what the host kept for this site cannot be read'); }
  return new Map();
}
// later: n S bad cloned kindIn readSaved VIEWS Blob File ImageData
function makePacker() {
  // Texts, truths and usual numbers are themselves. Else it is a list: what it is, or the number of a thing, and all things in it.
  function wrap(v) {
    const seen = new Map(), l = [];
    const go = x => {
      if (x === null || typeof x === 'string' || typeof x === 'boolean') return x;
      if (typeof x === 'number') return isFinite(x) && !Object.is(x, -0) ? x : { n: Object.is(x, -0) ? '-0' : String(x) };
      if (x === undefined) return { u: 1 }; if (typeof x === 'bigint') return { b: String(x) };
      if (seen.has(x)) return { r: seen.get(x) };
      const i = l.length; seen.set(x, i); l.push(0); l[i] = thing(x); return { r: i };
    };
    const parts = x => Object.keys(x).map(k => [k, go(x[k])]), bytes = b => b.toBase64();
    const thing = x => {
      if (Array.isArray(x)) return ['A', x.length, parts(x)];
      const k = kindIn(x);
      switch (k) {
        case 'Date': return ['D', go(+x)]; case 'RegExp': return ['R', x.source, x.flags];
        case 'Map': return ['M', [...x].map(e => e.map(go))]; case 'Set': return ['S', [...x].map(go)];
        case 'ArrayBuffer': return ['B', bytes(new Uint8Array(x)), ...(x.resizable ? [x.maxByteLength] : [])]; case 'View': return ['V', x[Symbol.toStringTag] ?? 'DataView', go(x.buffer), x.byteOffset, ...(n.follows(x) ? [] : [x.length ?? x.byteLength])];
        case 'Error': return ['E', x.name, x.message]; case 'Boxed': return ['X', go(x.valueOf())];
        case 'CryptoKey': n.missing('keeping a `CryptoKey` for the next load'); break;
        case 'File': case 'Blob': return ['F', x.type, bytes(bytesIn(x)), ...(k === 'File' ? [x.name, x.lastModified] : [])];
        case 'ImageData': return ['I', go(x.data), x.width, x.height];
      }
      // What has a class of its own says how it is made again.
      const s = x.toJSON && /^DOM/.test(k) ? x.toJSON() : null; return s ? ['G', k, go(s)] : ['O', parts(x)];
    };
    const v0 = go(v); return l.length || (v0 !== null && typeof v0 === 'object') ? [v0, l] : v0;
  }
  function unwrap(w) {
    if (!Array.isArray(w)) return w;
    const [root, l] = w, made = [];
    const go = x => {
      if (x === null || typeof x !== 'object') return x;
      if ('u' in x) return undefined; if ('n' in x) return +x.n; if ('b' in x) return BigInt(x.b);
      const i = x.r; if (i in made) return made[i];
      const t = l[i], keep = y => made[i] = y, fill = (y, e) => { for (const [k, v] of e) Object.defineProperty(y, k, { value: go(v), writable: true, enumerable: true, configurable: true }); return y; };
      switch (t[0]) {
        case 'A': return fill(keep(new Array(t[1])), t[2]); case 'O': return fill(keep({}), t[1]);
        case 'D': return keep(new Date(go(t[1]))); case 'R': return keep(new RegExp(t[1], t[2]));
        case 'M': { const y = keep(new Map()); for (const [k, v] of t[1]) y.set(go(k), go(v)); return y; } case 'S': { const y = keep(new Set()); for (const v of t[1]) y.add(go(v)); return y; }
        case 'B': { const b = Uint8Array.fromBase64(t[1]); if (t.length < 3) return keep(b.buffer); const y = keep(new ArrayBuffer(b.length, { maxByteLength: t[2] })); new Uint8Array(y).set(b); return y; } case 'V': return keep(new (VIEWS[t[1]] ?? DataView)(go(t[2]), t[3], t[4]));
        // An error is copied by its name.
        case 'E': return keep(cloned(Object.assign(new (globalThis[t[1]]?.prototype instanceof Error && t[1] !== 'DOMException' ? globalThis[t[1]] : Error)(t[2])))); case 'X': return keep(Object(go(t[1])));
        case 'F': { const b = [Uint8Array.fromBase64(t[2])]; return keep(t.length > 3 ? new File(b, t[3], { type: t[1], lastModified: t[4] }) : new Blob(b, { type: t[1] })); }
        case 'I': return keep(new ImageData(go(t[1]), t[2], t[3])); case 'G': return keep(globalThis[t[1]][/Matrix/.test(t[1]) ? 'fromMatrix' : /Rect/.test(t[1]) ? 'fromRect' : /Quad/.test(t[1]) ? 'fromQuad' : 'fromPoint'](go(t[2])));
      }
      throw new SyntaxError('what the host kept is not as it was written');
    };
    return go(root);
  }
  const IN = n.hidden('in'), bytesIn = x => x[IN];

  // ── databases ──
  // A transaction at work is taken back for the moment, as nobody knows yet whether it will hold.
  function packBases(site) {
    const open = site.live.filter(t => t.undo.length); for (const t of open.toReversed()) for (const f of t.undo.toReversed()) f(false);
    const rows = r => r.l.flat();
    try {
      return [...site.all.values()].filter(d => d.version).map(d => ({ name: d.name, version: d.version, stores: [...d.stores.values()].map(s => ({ name: s.name, path: s.path, auto: s.auto, gen: s.gen === Infinity ? 0 : s.gen, rows: rows(s.rows).map(e => [wrap(e.k), wrap(e.v)]), ixs: [...s.on].map(x => ({ name: x.name, path: x.path, multi: x.multi, unique: x.unique })) })) }));
    } finally { for (const t of open) for (const f of t.undo) f(true); }
  }
  function all() {
    const sites = {}, of = k => sites[k] ??= {};
    S.saved ??= readSaved();
    for (const [k, o] of S.saved) if (Object.keys(o).length) Object.assign(of(k), o);
    for (const [k, m] of S.local ?? []) if (m.size) of(k).local = [...m];
    for (const [k, site] of S.bases ?? []) { const l = packBases(site); if (l.length) of(k).bases = l; }
    for (const [k, m] of S.caches ?? []) if (m.size) of(k).caches = [...m].map(([name, l]) => [name, l.map(e => wrap(e))]);
    return Object.keys(sites).length ? JSON.stringify({ fleam: 1, sites }) : '';
  }
  return { wrap, unwrap, all };
}
