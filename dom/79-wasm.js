// `WebAssembly`: the classes over `live_wasm.blood`. Read when a script first asks for it.
// later: n refuse tagged listed define make inFetch
function makeWasm() {
  const ID = Symbol(), STACK = Symbol(), known = new Map(), KINDS = ['function', 'table', 'memory', 'global', 'tag'], FUNC = 0xC0000070, EXTERN = 0xC000006F;
  const TYPES = { i32: 127, i64: 126, f32: 125, f64: 124, v128: 123, anyfunc: FUNC, funcref: FUNC, externref: EXTERN };
  const wrongs = {};
  for (const name of ['CompileError', 'LinkError', 'RuntimeError']) {
    const C = { [name]: function (message, options) { const e = Reflect.construct(Error, message === undefined ? [] : [message, options], new.target ?? C); return e; } }[name];
    Object.setPrototypeOf(C, Error);
    define(C, 'length', { value: 1, configurable: true });
    define(C, 'prototype', { value: make(Error.prototype, { constructor: { value: C, writable: true, configurable: true }, name: { value: name, writable: true, configurable: true }, message: { value: '', writable: true, configurable: true } }), writable: false });
    wrongs[name] = C;
  }
  const { CompileError, LinkError, RuntimeError } = wrongs;
  const scriptTag = n.wasmHook((what, v) => {
    if (what === 0) return new RuntimeError(v);
    if (what === 2) { const x = make(Exception.prototype); define(x, STACK, { value: undefined }); return x; }
    if (v === null || (typeof v !== 'object' && typeof v !== 'function') || typeof v[Symbol.iterator] !== 'function') refuse('a function that gives more than one value has to give a list');
    return [...v];
  });
  const idOf = (x, C) => x instanceof C && x[ID] !== undefined && known.get(C)?.has(x[ID]) ? x[ID] : refuse(`this is no WebAssembly.${C.name}`);
  // One object for each thing there is.
  const wrap = (C, id) => {
    let m = known.get(C);
    if (!m) known.set(C, m = new Map());
    let x = m.get(id);
    if (!x) { x = make(C.prototype); define(x, ID, { value: id }); m.set(id, x); }
    return x;
  };
  const isOne = (x, C) => x instanceof C && x[ID] !== undefined;
  const born = (C, x, id) => { define(x, ID, { value: id }); if (!known.get(C)) known.set(C, new Map()); known.get(C).set(id, x); return x; };
  // A number of places: a big one where addresses have 64 bits.
  const count = (v, what, far) => {
    if (far) { if (typeof v !== 'bigint' && typeof v !== 'object') { if (typeof v !== 'boolean' && typeof v !== 'string') refuse(`${what} has to be a BigInt`); } const x = BigInt(v); if (x < 0n || x > 0xFFFFFFFFFFFFFFFFn) refuse(`${what} has to be a whole number`); return Number(x); }
    const x = +v; if (!Number.isFinite(x) || Math.trunc(x) < 0 || Math.trunc(x) > 4294967295) refuse(`${what} has to be a whole number`); return Math.trunc(x);
  };
  const back = (x, far) => far ? BigInt(x) : x;
  const sizes = (d, memory) => {
    if (d === null || (typeof d !== 'object' && typeof d !== 'function')) refuse('a description was expected');
    const address = d.address === undefined ? 'i32' : `${d.address}`, far = address === 'i64' || (address !== 'i32' && refuse(`\`${address}\` is no kind of address`));
    let least = d.initial;
    if (least !== undefined) least = count(least, '`initial`', far);
    let top = d.maximum;
    if (top !== undefined) top = count(top, '`maximum`', far);
    const minimum = d.minimum;
    if (minimum !== undefined) { if (least !== undefined) refuse('`initial` and `minimum` cannot both be there'); least = count(minimum, '`minimum`', far); }
    if (least === undefined) refuse('`initial` is missing');
    if (top !== undefined && top < least) throw new RangeError('`maximum` is less than `initial`');
    const most = !memory ? Infinity : far ? 281474976710656 : 65536;
    if (least > most || top > most) throw new RangeError('that is more than there can be');
    return [least, top, far];
  };
  const typeOf = v => { const s = `${v}`; return Object.hasOwn(TYPES, s) ? TYPES[s] : refuse(`\`${s}\` is no type of a value`); };
  // What `options` ask for: functions for texts, and texts by their name as they are taken from this module.
  const asked = o => {
    if (o === undefined || o === null) return [false, null];
    if (typeof o !== 'object' && typeof o !== 'function') refuse('the options have to be an object');
    let list = o.builtins, from = o.importedStringConstants;
    if (list !== undefined) { if (list === null || (typeof list !== 'object' && typeof list !== 'function') || typeof list[Symbol.iterator] !== 'function') refuse('`builtins` has to be a list'); list = [...list].map(x => `${x}`); if (new Set(list).size < list.length) throw new CompileError('`builtins` has something twice'); } else list = [];
    return [list.includes('js-string'), from === undefined || from === null ? null : `${from}`];
  };
  const read = (b, only, o) => { const m = n.wasmRead(b, only, ...asked(o)); if (typeof m === 'string') throw new CompileError(m); return m; };
  class Module {
    constructor(bytes, options) { if (!arguments.length) refuse('a module needs its bytes'); born(Module, this, read(bytes, false, options)); }
    static exports(m) { const l = n.wasmAbout(idOf(m, Module), true), out = []; for (let i = 0; i < l.length; i += 2) out.push({ name: l[i], kind: KINDS[l[i + 1]] }); return out; }
    static imports(m) { const l = n.wasmAbout(idOf(m, Module), false), out = []; for (let i = 0; i < l.length; i += 5) if (l[i + 2] < 5) out.push({ module: l[i], name: l[i + 1], kind: KINDS[l[i + 2]] }); return out; }
    static customSections(m, name) { const id = idOf(m, Module); if (arguments.length < 2 || name === undefined) refuse('which section?'); return n.wasmCustom(id, `${name}`); }
  }
  const taken = (m, imports) => {
    const id = idOf(m, Module), l = n.wasmAbout(id, false), out = [];
    if (imports !== undefined && (imports === null || (typeof imports !== 'object' && typeof imports !== 'function'))) refuse('what a module takes has to be an object');
    if (imports === undefined && l.some((x, i) => i % 5 === 2 && x < 5)) refuse('the module takes something from outside');
    for (let i = 0; i < l.length; i += 5) {
      const [from, name, sort, kind, changes] = l.slice(i, i + 5);
      if (sort > 4) { out.push(sort === 5 ? n.wasmGlobal(kind, false, name) : n.wasmHost(id, i / 5, sort - 100)); continue; }
      const o = imports[from], where = `\`${name}\` of \`${from}\``;
      if (o === null || (typeof o !== 'object' && typeof o !== 'function')) refuse(`\`${from}\` is no object`);
      const v = o[name];
      if (sort === 0) { if (typeof v !== 'function') throw new LinkError(`${where} is no function`); out.push(n.wasmHost(id, i / 5, v)); }
      else if (sort === 1) { if (!isOne(v, Table)) throw new LinkError(`${where} is no table`); out.push(idOf(v, Table)); }
      else if (sort === 2) { if (!isOne(v, Memory)) throw new LinkError(`${where} is no memory`); out.push(idOf(v, Memory)); }
      else if (sort === 4) { if (!isOne(v, Tag)) throw new LinkError(`${where} is no tag`); out.push(idOf(v, Tag)); }
      else if (isOne(v, Global)) out.push(idOf(v, Global));
      else {
        if (changes) throw new LinkError(`${where} has to be a WebAssembly.Global`);
        if (kind === 126 ? typeof v !== 'bigint' : kind >= 124 && kind < 128 ? typeof v !== 'number' : !goes(kind, v)) throw new LinkError(`${where} is of the wrong type`);
        out.push(n.wasmGlobal(kind, false, v));
      }
    }
    return [id, out];
  };
  const goes = (kind, v) => { try { n.wasmGlobal(kind, false, v); return true; } catch { return false; } };
  const begin = (x, m, imports) => {
    const [id, given] = taken(m, imports), i = n.wasmLink(id, given);
    if (typeof i === 'string') throw i.startsWith('link') ? new LinkError(i.slice(5)) : new RuntimeError(i.slice(4));
    const l = n.wasmAbout(id, true), o = make(null);
    for (let k = 0; k < l.length; k += 2) {
      const v = n.wasmOut(i, k / 2), sort = l[k + 1];
      define(o, l[k], { value: sort === 0 ? v : wrap(sort === 1 ? Table : sort === 2 ? Memory : sort === 3 ? Global : Tag, v), enumerable: true });
    }
    define(x, ID, { value: Object.freeze(o) });
    return x;
  };
  class Instance {
    constructor(m, imports) { begin(this, m, imports); }
    get exports() { return this instanceof Instance && this[ID] ? this[ID] : refuse('this is no WebAssembly.Instance'); }
  }
  class Memory {
    constructor(d) { const [least, most, far] = sizes(d, true); if (d.shared) { n.missing('shared memory in WebAssembly'); refuse('shared memory is not here'); } const id = n.wasmMemory(least, most, far); if (id === null) throw new RangeError('there is no room for this memory'); born(Memory, this, id); }
    grow(by) { const id = idOf(this, Memory); if (!arguments.length) refuse('by how much?'); const far = n.wasmFar(id, 1), old = n.wasmGrow(id, count(by, 'the number of pages', far)); if (old === null) throw new RangeError('the memory cannot grow so much'); return back(old, far); }
    get buffer() { return n.wasmBuffer(idOf(this, Memory)); }
  }
  // What a place gets when nothing is said: undefined where anything can be, and null elsewhere.
  const first = (kind, args, at) => args.length > at && args[at] !== undefined ? args[at] : (kind & 0x3FFFFFFF) === 0x6F ? undefined : null;
  class Table {
    constructor(d, v) {
      if (d === null || (typeof d !== 'object' && typeof d !== 'function')) refuse('a description was expected');
      const kind = typeOf(d.element);
      if (kind !== FUNC && kind !== EXTERN) refuse('a table holds references');
      const [least, most, far] = sizes(d, false), id = n.wasmTable(kind, least, most, far, first(kind, arguments, 1));
      if (id === null) throw new RangeError('there is no room for this table');
      born(Table, this, id);
    }
    get length() { const id = idOf(this, Table); return back(n.wasmLong(id), n.wasmFar(id)); }
    grow(by, v) { const id = idOf(this, Table); if (!arguments.length) refuse('by how much?'); const far = n.wasmFar(id), old = n.wasmMore(id, count(by, 'the number', far), first(n.wasmKind(id), arguments, 1)); if (old === null) throw new RangeError('the table cannot grow so much'); return back(old, far); }
    get(k) { const id = idOf(this, Table); if (!arguments.length) refuse('which place?'); k = count(k, 'the place', n.wasmFar(id)); if (k >= n.wasmLong(id)) throw new RangeError('that place is outside the table'); return n.wasmGet(id, k); }
    set(k, v) { const id = idOf(this, Table); if (!arguments.length) refuse('which place?'); k = count(k, 'the place', n.wasmFar(id)); if (k >= n.wasmLong(id)) throw new RangeError('that place is outside the table'); if (!n.wasmPut(id, k, arguments.length > 1 ? v : first(n.wasmKind(id), arguments, 1))) throw new RangeError('that place is outside the table'); }
  }
  class Global {
    constructor(d, v) {
      if (d === null || (typeof d !== 'object' && typeof d !== 'function')) refuse('a description was expected');
      const changes = !!d.mutable, kind = typeOf(d.value);
      born(Global, this, n.wasmGlobal(kind, changes, v === undefined ? kind === 126 ? 0n : kind < 128 ? 0 : first(kind, arguments, 1) : v));
    }
    get value() { return n.wasmValue(idOf(this, Global)); }
    set value(v) { const id = idOf(this, Global); if (n.wasmValue(id, v) === null) refuse('this global does not change'); }
    valueOf() { return n.wasmValue(idOf(this, Global)); }
  }
  class Tag {
    constructor(d) {
      if (d === null || (typeof d !== 'object' && typeof d !== 'function')) refuse('a description was expected');
      const list = d.parameters;
      if (list === null || (typeof list !== 'object' && typeof list !== 'function') || typeof list[Symbol.iterator] !== 'function') refuse('`parameters` has to be a list');
      born(Tag, this, n.wasmTag([...list].map(typeOf)));
    }
  }
  // What it holds stands in the machine, so that modules can catch it; see `faces` in live_wasm.blood.
  class Exception {
    constructor(tag, payload, options) {
      const id = idOf(tag, Tag);
      if (id === scriptTag) refuse('an exception cannot be made with WebAssembly.JSTag');
      if (payload === null || (typeof payload !== 'object' && typeof payload !== 'function') || typeof payload[Symbol.iterator] !== 'function') refuse('the values have to be a list');
      n.wasmThrown(this, id, [...payload]);
      define(this, STACK, { value: options?.traceStack ? new Error().stack : undefined });
    }
    is(tag) { const mine = kindOf(this); return idOf(tag, Tag) === mine; }
    getArg(tag, k) {
      const mine = kindOf(this);
      if (arguments.length < 2) refuse('which value?');
      const id = idOf(tag, Tag);
      k = count(k, 'the number of a value', false);
      if (id !== mine) refuse('the exception has another tag');
      return n.wasmCaught(this, k);
    }
    get stack() { kindOf(this); return this[STACK]; }
  }
  const kindOf = x => n.wasmCaught(x) ?? refuse('this is no WebAssembly.Exception');
  const JSTag = wrap(Tag, scriptTag);
  for (const C of [Module, Instance, Memory, Table, Global, Tag, Exception]) tagged(listed(C) ?? C, `WebAssembly.${C.name}`);
  for (const k of ['exports', 'imports', 'customSections']) define(Module, k, { enumerable: true });
  define(Table.prototype.set, 'length', { value: 1 }); define(Table.prototype.grow, 'length', { value: 1 });
  define(Table, 'length', { value: 1 }); define(Global, 'length', { value: 1 }); define(Instance, 'length', { value: 1 }); define(Exception, 'length', { value: 2 });
  const copied = b => { if (!(b instanceof ArrayBuffer) && !ArrayBuffer.isView(b)) refuse('this takes an ArrayBuffer or a view of one'); return b instanceof ArrayBuffer ? b.slice(0) : new Uint8Array(b.buffer, b.byteOffset, b.byteLength).slice(); };
  const later = async (b, options, then) => { const c = copied(b); await undefined; return then(new Module(c, options)); };
  const flow = async (s, options) => {
    const r = await s;
    if (!(r instanceof inFetch().Response)) refuse('a Response was expected');
    if ((r.headers.get('content-type') ?? '').toLowerCase().trim() !== 'application/wasm') refuse('the file is not of the type `application/wasm`');
    if (!r.ok) refuse(`the file came with status ${r.status}`);
    return new Module(await r.arrayBuffer(), options);
  };
  const fits = o => { if (o !== undefined && (o === null || (typeof o !== 'object' && typeof o !== 'function'))) refuse('what a module takes has to be an object'); };
  const pair = (module, imports) => ({ module, instance: new Instance(module, imports) });
  const W = {
    validate(b, options) { const c = copied(b), a = asked(options); return typeof n.wasmRead(c, true, ...a) !== 'string'; },
    async compile(b, options) { return later(b, options, m => m); },
    async instantiate(b, imports, options) { fits(imports); if (b instanceof Module) return new Instance(b, imports); return later(b, options, m => pair(m, imports)); },
    async compileStreaming(s, options) { return flow(s, options); },
    async instantiateStreaming(s, imports, options) { fits(imports); return pair(await flow(s, options), imports); },
  };
  for (const k of ['validate', 'compile', 'compileStreaming', 'instantiate', 'instantiateStreaming']) define(W[k], 'length', { value: 1 });
  define(Module, 'length', { value: 1 });
  for (const [k, value] of Object.entries({ Module, Instance, Memory, Table, Global, Tag, Exception, CompileError, LinkError, RuntimeError })) define(W, k, { value, writable: true, configurable: true });
  define(W, 'JSTag', { value: JSTag, enumerable: true });
  define(W, Symbol.toStringTag, { value: 'WebAssembly', configurable: true });
  return W;
}
{
  const settle = value => (define(G, 'WebAssembly', { value, writable: true, configurable: true, enumerable: false }), value);
  define(G, 'WebAssembly', { get: () => settle(makeWasm()), set: settle, configurable: true, enumerable: false });
}
