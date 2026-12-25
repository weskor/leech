// `crypto`: chance, digests, HMAC, AES-GCM, HKDF and PBKDF2. Keys with two halves are not there.
const { random, floor } = Math;
let hush = null;
const inSecret = () => hush ??= makeSubtle();
class Crypto {
  constructor(k) { if (k !== WAIT) refuse('Illegal constructor'); }
  getRandomValues(a) {
    if (!ArrayBuffer.isView(a)) refuse('`getRandomValues` takes a typed array');
    if (a instanceof DataView || /^Float/.test(a[Symbol.toStringTag])) bad('this takes whole numbers only', 'TypeMismatchError');
    if (a.byteLength > 65536) throw new QuotaExceededError('that is too much at once');
    const b = bytesOf(a);
    for (let i = 0; i < b.length; i++) b[i] = floor(random() * 256);
    return a;
  }
  randomUUID() { return '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c => (c ^ floor(random() * 16) >> c / 4).toString(16)); }
  get subtle() { return inSecret()[0]; }
}
tagged(Crypto);
const crypto = new Crypto(WAIT);
// later: n refuse bad bytesOf crypto G
function makeSubtle() {
  const none = new ArrayBuffer(0), KEY = Symbol(), only = v => { if (n.kindOf(v) !== 'ArrayBuffer' && !ArrayBuffer.isView(v)) refuse('this takes an ArrayBuffer or a view of one'); return (v.buffer ?? v).detached ? none : bytesOf(v).slice().buffer; };
  const SIZES = { 1: 160, 256: 256, 384: 384, 512: 512 }, BLOCK = { 1: 512, 256: 512, 384: 1024, 512: 1024 };
  const lacks = what => { n.missing(`${what} in \`crypto.subtle\``); bad(`${what} is not here`, 'NotSupportedError'); };
  const nameOf = a => String(typeof a === 'string' ? a : a?.name ?? refuse('an algorithm needs a name')).toUpperCase();
  const hashOf = a => { const s = nameOf(a), m = /^SHA-(1|256|384|512)$/.exec(s); return m ? +m[1] : lacks(`the digest \`${s}\``); };
  class CryptoKey { constructor(k) { if (k !== KEY) refuse('Illegal constructor'); } }
  const key = (raw, algorithm, extractable, uses, type = 'secret') => { const k = new CryptoKey(KEY); Object.defineProperty(k, KEY, { value: raw }); for (const [p, value] of Object.entries({ type, extractable, algorithm, usages: uses })) Object.defineProperty(k, p, { value, enumerable: true }); return k; };
  const may = (k, a, use) => { if (!(k instanceof CryptoKey)) refuse('this takes a CryptoKey'); if (k.algorithm.name !== nameOf(a)) bad('the key is for something else', 'InvalidAccessError'); if (!k.usages.includes(use)) bad(`the key may not \`${use}\``, 'InvalidAccessError'); return k[KEY]; };
  const USES = { HMAC: ['sign', 'verify'], 'AES-GCM': ['encrypt', 'decrypt', 'wrapKey', 'unwrapKey'], HKDF: ['deriveKey', 'deriveBits'], PBKDF2: ['deriveKey', 'deriveBits'] };
  const usesOf = (name, list) => { const l = [...new Set([...list].map(String))]; for (const x of l) if (!USES[name].includes(x)) bad(`\`${x}\` is no use for ${name}`, 'SyntaxError'); if (!l.length) bad('the key is for nothing', 'SyntaxError'); return l; };
  const known = a => { const s = nameOf(a); return USES[s] ? s : lacks(`\`${s}\``); };
  const put = (raw, a, ext, uses) => {
    const name = known(a), l = usesOf(name, uses), bits = raw.byteLength * 8;
    if (name === 'HMAC') { const h = hashOf(a.hash); if (!bits || (a.length !== undefined && (a.length > bits || a.length <= bits - 8))) bad('the key has a wrong length', 'DataError'); return key(raw, { name, hash: { name: 'SHA-' + h }, length: a.length ?? bits }, !!ext, l); }
    if (name === 'AES-GCM') { if (bits !== 128 && bits !== 256) { if (bits === 192) lacks('AES with 192 bits'); bad('the key has a wrong length', 'DataError'); } return key(raw, { name, length: bits }, !!ext, l); }
    if (ext) bad('such a key cannot be handed out', 'SyntaxError');
    return key(raw, { name }, false, l);
  };
  const long = (a, name) => name === 'HMAC' ? a.length ?? BLOCK[hashOf(a.hash)] : name === 'AES-GCM' ? [128, 192, 256].includes(a.length) ? a.length : bad('the key has a wrong length', 'OperationError') : null;
  const gcm = (open, a, raw, data) => {
    const tag = a.tagLength ?? 128, iv = only(a.iv);
    if (![32, 64, 96, 104, 112, 120, 128].includes(tag) || !iv.byteLength) bad('a tag or an `iv` of a length that cannot be', 'OperationError');
    return n.sealed(open, raw, iv, a.additionalData === undefined ? none : only(a.additionalData), data, tag / 8) ?? bad('this cannot be read with that key', 'OperationError');
  };
  const joined = l => { const out = new Uint8Array(l.reduce((s, x) => s + x.byteLength, 0)); let at = 0; for (const x of l) { out.set(new Uint8Array(x), at); at += x.byteLength; } return out.buffer; };
  const bits = (a, raw, len) => {
    if (len !== null && len !== undefined) { len = Math.trunc(len); if (!(len >= 0 && len < 4294967296)) refuse('that is no length'); }
    if (len === null || len === undefined || len % 8) bad('the length is not in whole bytes', 'OperationError');
    const h = hashOf(a.hash), salt = only(a.salt), size = len / 8;
    if (nameOf(a) === 'PBKDF2') { if (!(a.iterations >= 1)) bad('there have to be rounds', 'OperationError'); return n.stretched(h, raw, salt, Math.floor(a.iterations), size); }
    if (size > 255 * SIZES[h] / 8) bad('that is too long', 'OperationError');
    const prk = n.mac(h, salt, raw), info = only(a.info), out = []; let last = none, have = 0;
    for (let i = 1; have < size; i++) { last = n.mac(h, prk, joined([last, info, new Uint8Array([i])])); out.push(last); have += last.byteLength; }
    return joined(out).slice(0, size);
  };
  const plain = s => G.btoa(String.fromCharCode(...new Uint8Array(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const same = (a, b) => { const x = new Uint8Array(a), y = new Uint8Array(b); let odd = x.length ^ y.length; for (let i = 0; i < x.length; i++) odd |= x[i] ^ y[i]; return odd === 0; };
  const chance = len => { const a = new Uint8Array(len); crypto.getRandomValues(a); return a.buffer; };
  class SubtleCrypto {
    constructor(k) { if (k !== KEY) refuse('Illegal constructor'); }
    async digest(a, data) { return n.digest(hashOf(a), only(data)); }
    async sign(a, k, data) { if (nameOf(a) !== 'HMAC') lacks(`signing with \`${nameOf(a)}\``); return n.mac(hashOf(k.algorithm.hash), may(k, a, 'sign'), only(data)); }
    async verify(a, k, tag, data) { if (nameOf(a) !== 'HMAC') lacks(`signing with \`${nameOf(a)}\``); return same(only(tag), n.mac(hashOf(k.algorithm.hash), may(k, a, 'verify'), only(data))); }
    async encrypt(a, k, data) { if (nameOf(a) !== 'AES-GCM') lacks(`\`${nameOf(a)}\``); return gcm(false, a, may(k, a, 'encrypt'), only(data)); }
    async decrypt(a, k, data) { if (nameOf(a) !== 'AES-GCM') lacks(`\`${nameOf(a)}\``); return gcm(true, a, may(k, a, 'decrypt'), only(data)); }
    async generateKey(a, ext, uses) { const name = known(a), len = long(a, name); if (len === null) bad('no such key can be made', 'NotSupportedError'); return put(chance(Math.ceil(len / 8)), a, ext, uses); }
    async importKey(form, data, a, ext, uses) {
      known(a);
      if (form === 'raw') return put(only(data), a, ext, uses);
      if (form !== 'jwk') lacks(`a key as \`${form}\``);
      if (data?.kty !== 'oct' || typeof data.k !== 'string') bad('this is no such key', 'DataError');
      if (ext && data.ext === false) bad('this key is not to be handed out', 'DataError');
      const ops = data.key_ops, l = [...uses];
      if (ops !== undefined && (new Set(ops).size !== ops.length || !l.every(x => ops.includes(x)))) bad('the key is not for that', 'DataError');
      if (l.length && data.use !== undefined && data.use !== (known(a) === 'HMAC' ? 'sig' : 'enc')) bad('the key is not for that', 'DataError');
      let s; try { s = G.atob(data.k.replace(/-/g, '+').replace(/_/g, '/')); } catch { bad('this is no such key', 'DataError'); }
      if (data.alg !== undefined && data.alg !== (known(a) === 'HMAC' ? 'HS' + hashOf(a.hash) : `A${s.length * 8}GCM`)) bad('the key is for something else', 'DataError');
      return put(Uint8Array.from(s, c => c.charCodeAt(0)).buffer, a, ext, uses);
    }
    async exportKey(form, k) {
      if (!(k instanceof CryptoKey)) refuse('this takes a CryptoKey');
      if (!k.extractable) bad('this key is not to be handed out', 'InvalidAccessError');
      if (form === 'raw') return k[KEY].slice();
      if (form !== 'jwk') lacks(`a key as \`${form}\``);
      const { name, hash, length } = k.algorithm;
      return { alg: name === 'HMAC' ? 'HS' + hash.name.slice(4) : `A${length}GCM`, ext: true, k: plain(k[KEY]), key_ops: [...k.usages], kty: 'oct' };
    }
    async deriveBits(a, k, len) { known(a); return bits(a, may(k, a, 'deriveBits'), len); }
    async deriveKey(a, k, to, ext, uses) { known(a); const raw = may(k, a, 'deriveKey'), len = long(to, known(to)); return put(bits(a, raw, len ?? 256), to, ext, uses); }
    async wrapKey(form, k, by, a) { const x = await this.exportKey(form, k); return gcm(false, a, may(by, a, 'wrapKey'), form === 'jwk' ? bytesOf(JSON.stringify(x)).slice().buffer : x); }
    async unwrapKey(form, data, by, a, to, ext, uses) { const x = gcm(true, a, may(by, a, 'unwrapKey'), only(data)); return this.importKey(form, form === 'jwk' ? JSON.parse(new G.TextDecoder().decode(x)) : x, to, ext, uses); }
  }
  for (const c of [CryptoKey, SubtleCrypto]) Object.defineProperty(c.prototype, Symbol.toStringTag, { value: c.name, configurable: true });
  return [new SubtleCrypto(KEY), SubtleCrypto, CryptoKey];
}
