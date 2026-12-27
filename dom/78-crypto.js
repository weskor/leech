// `crypto`: chance, and `crypto.subtle`. The numbers are worked out in Blood (`live_crypto.blood`); here are keys, the forms
// they come in, padding and errors. A secret half stays in `k[KEY]`, which no script of the page can name.
// Taken before a script of the page can put others in their place, as secret bytes go through them.
const Bytes = Uint8Array, { parse: readJson } = JSON, { fromCharCode } = String;
let hush = null;
const inSecret = () => hush ??= makeSubtle();
class Crypto {
  constructor(k) { if (k !== WAIT) refuse('Illegal constructor'); }
  getRandomValues(a) {
    if (!ArrayBuffer.isView(a)) refuse('`getRandomValues` takes a typed array');
    if (a instanceof DataView || /^Float/.test(a[Symbol.toStringTag])) bad('this takes whole numbers only', 'TypeMismatchError');
    if (a.byteLength > 65536) throw new QuotaExceededError('that is too much at once');
    const b = bytesOf(a), from = new Bytes(n.chance(b.length));
    for (let i = 0; i < b.length; i++) b[i] = from[i];
    return a;
  }
  randomUUID() {
    const b = new Bytes(n.chance(16));
    let s = '';
    for (let i = 0; i < 16; i++) s += (i === 4 || i === 6 || i === 8 || i === 10 ? '-' : '') + ((i === 6 ? b[i] & 15 | 64 : i === 8 ? b[i] & 63 | 128 : b[i]) | 256).toString(16).slice(1);
    return s;
  }
  get subtle() { return inSecret()[0]; }
}
tagged(Crypto);
const crypto = new Crypto(WAIT);
// later: n refuse bad bytesOf crypto G OF S Bytes readJson fromCharCode
function makeSubtle() {
  const none = new ArrayBuffer(0), KEY = S.keyMark ??= Symbol();
  const only = v => { if (n.kindOf(v) !== 'ArrayBuffer' && !ArrayBuffer.isView(v)) refuse('this takes an ArrayBuffer or a view of one'); return (v.buffer ?? v).detached ? none : bytesOf(v).slice().buffer; };
  const lacks = what => { n.missing(`${what} in \`crypto.subtle\``); bad(`${what} is not here`, 'NotSupportedError'); };
  const data = () => bad('this is no such key', 'DataError'), wrong = () => bad('this cannot be read with that key', 'OperationError');

  // ── bytes ──
  const cut = (b, from, to) => { const out = new Bytes(to - from); for (let i = from; i < to; i++) out[i - from] = b[i]; return out; };
  const join = list => { let many = 0; for (let i = 0; i < list.length; i++) many += list[i].length; const out = new Bytes(many); let at = 0; for (let i = 0; i < list.length; i++) for (let j = 0, x = list[i]; j < x.length; j++) out[at++] = x[j]; return out; };
  const of = b => new Bytes(b);
  const same = (a, b) => { let odd = a.length ^ b.length; for (let i = 0; i < a.length; i++) odd |= a[i] ^ b[i]; return odd === 0; };
  const trim = b => { let at = 0; while (at < b.length - 1 && !b[at]) at++; return cut(b, at, b.length); };
  const hex = b => { let s = ''; for (let i = 0; i < b.length; i++) s += (b[i] | 256).toString(16).slice(1); return s; };
  const unhex = s => { const out = new Bytes(s.length / 2); for (let i = 0; i < out.length; i++) out[i] = parseInt(s[2 * i] + s[2 * i + 1], 16); return out; };
  // Not by `getRandomValues`, which a page can put its own in the place of.
  const chance = (len, key) => new Bytes(n.chance(len, !!key));
  const plain = b => n.toBase64(b).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const unplain = s => { if (typeof s !== 'string') data(); let t = ''; for (let i = 0; i < s.length; i++) t += s[i] === '-' ? '+' : s[i] === '_' ? '/' : s[i]; return n.fromBase64(t) ?? data(); };

  // ── DER ──
  const tlv = (tag, ...parts) => { const b = join(parts), l = b.length; return join([l < 128 ? [tag, l] : l < 256 ? [tag, 129, l] : [tag, 130, l >> 8, l & 255], b]); };
  const whole = b => { b = trim(of(b)); return tlv(2, b[0] & 128 ? [0] : [], b); };
  const der = b => {
    let at = 0;
    const take = tag => {
      if (b[at] !== tag) data();
      let l = b[at + 1], i = at + 2;
      if (l & 128) { let c = l & 127; if (!c || c > 3) data(); for (l = 0; c; c--) l = l * 256 + b[i++]; }
      if (!(i + l <= b.length)) data();
      at = i + l;
      return cut(b, i, at);
    };
    return { take, has: tag => b[at] === tag, end: () => { if (at !== b.length) data(); } };
  };
  const seq = b => { const r = der(b), x = r.take(48); r.end(); return der(x); };
  const number = r => { const x = r.take(2); if (!x.length || x[0] & 128) data(); return trim(x); };
  const bits = r => { const x = r.take(3); if (x[0]) data(); return cut(x, 1, x.length); };

  // ── algorithms ──
  const SHA = ['SHA-1', 'SHA-256', 'SHA-384', 'SHA-512'], RSA = ['RSASSA-PKCS1-v1_5', 'RSA-PSS', 'RSA-OAEP'], AES = ['AES-CBC', 'AES-CTR', 'AES-GCM', 'AES-KW'];
  const DERIVES = ['ECDH', 'X25519', 'HKDF', 'PBKDF2'], SIGNS = ['HMAC', 'RSASSA-PKCS1-v1_5', 'RSA-PSS', 'ECDSA', 'Ed25519'], HIDES = ['RSA-OAEP', 'AES-CBC', 'AES-CTR', 'AES-GCM'];
  const KEYED = ['HMAC', ...AES, 'HKDF', 'PBKDF2', 'ECDSA', 'ECDH', 'Ed25519', 'X25519', ...RSA], EVERY = [...SHA, ...KEYED];
  const FOR = { digest: SHA, sign: SIGNS, verify: SIGNS, encrypt: HIDES, decrypt: HIDES, derive: DERIVES, wrapKey: ['AES-KW', ...HIDES], unwrapKey: ['AES-KW', ...HIDES], importKey: KEYED, generateKey: KEYED.filter(x => x !== 'HKDF' && x !== 'PBKDF2'), length: ['HMAC', ...AES, 'HKDF', 'PBKDF2'] };
  const SIZES = { 'SHA-1': 20, 'SHA-256': 32, 'SHA-384': 48, 'SHA-512': 64 }, KIND = { 'SHA-1': 1, 'SHA-256': 256, 'SHA-384': 384, 'SHA-512': 512 };
  const sha = (hash, b) => of(n.digest(KIND[hash], join([b]).buffer));
  const CURVES = { 'P-256': [1, 32, '2a8648ce3d030107'], 'P-384': [2, 48, '2b81040022'], 'P-521': [3, 66, '2b81040023'], Ed25519: [4, 32, '2b6570'], X25519: [5, 32, '2b656e'] };
  const RSA_OID = '2a864886f70d010101', EC_OID = '2a8648ce3d0201';
  const whole32 = (v, most, what) => { if (v === undefined) refuse(`\`${what}\` is missing`); v = Number(v); if (!Number.isFinite(v)) refuse(`\`${what}\` is no number`); v = Math.trunc(v); if (v < 0 || v > most) refuse(`\`${what}\` is out of range`); return v; };
  const source = (v, what) => v === undefined ? refuse(`\`${what}\` is missing`) : only(v);
  // The algorithm as it was asked for, with all that goes with it read and copied now.
  const normal = (a, op) => {
    const bare = typeof a === 'string';
    let name = bare ? a : a === null || typeof a !== 'object' && typeof a !== 'function' ? refuse('that is no algorithm') : a.name;
    if (name === undefined) refuse('an algorithm needs a name');
    name = String(name);
    const up = name.toUpperCase(), found = FOR[op].find(x => x.toUpperCase() === up);
    if (!found) { if (!EVERY.some(x => x.toUpperCase() === up)) lacks(`\`${name}\``); bad(`\`${name}\` cannot do that`, 'NotSupportedError'); }
    const x = { name: found }, o = bare ? {} : a;
    const hash = () => { const h = o.hash; x.hash = h === undefined ? refuse('`hash` is missing') : normal(h, 'digest').name; };
    const num = (k, most, must) => { const v = o[k]; if (v !== undefined || must) x[k] = whole32(v, most, k); };
    const bytes = (k, must) => { const v = o[k]; if (v !== undefined || must) x[k] = source(v, k); };
    const curve = () => { const c = o.namedCurve; x.namedCurve = c === undefined ? refuse('`namedCurve` is missing') : String(c); };
    const rsa = RSA.includes(found), ec = found === 'ECDSA' || found === 'ECDH';
    if (op === 'importKey' || op === 'generateKey' || op === 'length') {
      if (found === 'HMAC') { hash(); num('length', 4294967295); }
      else if (rsa) { if (op === 'generateKey') { num('modulusLength', 4294967295, true); const e = o.publicExponent; if (n.kindOf(e) !== 'View') refuse('`publicExponent` is a `Uint8Array`'); x.publicExponent = of(only(e)); } hash(); }
      else if (ec) curve();
      else if (op !== 'importKey' && AES.includes(found)) num('length', 65535, true);
    } else if (op === 'derive') {
      if (found === 'ECDH' || found === 'X25519') { x.public = o.public; if (!(x.public instanceof CryptoKey)) refuse('`public` is a CryptoKey'); }
      else { hash(); if (found === 'HKDF') { bytes('info', true); bytes('salt', true); } else { num('iterations', 4294967295, true); bytes('salt', true); } }
    } else if (found === 'RSA-PSS') num('saltLength', 4294967295, true);
    else if (found === 'ECDSA') hash();
    else if (found === 'RSA-OAEP') bytes('label');
    else if (found === 'AES-CBC') bytes('iv', true);
    else if (found === 'AES-CTR') { bytes('counter', true); num('length', 255, true); }
    else if (found === 'AES-GCM') { bytes('additionalData'); bytes('iv', true); num('tagLength', 255); }
    return x;
  };

  // ── keys ──
  class CryptoKey { constructor(k) { if (k !== KEY) refuse('Illegal constructor'); } }
  n.slots(CryptoKey.prototype, 'type extractable algorithm usages');
  const key = (raw, algorithm, extractable, uses, type = 'secret') => { const k = new CryptoKey(KEY); Object.defineProperty(k, KEY, { value: raw }); k[OF] = { type, extractable, algorithm, usages: uses }; return k; };
  const copyKey = k => { const { type, extractable, algorithm: a, usages } = k[OF]; return key(k[KEY], { ...a, ...(a.hash ? { hash: { ...a.hash } } : {}), ...(a.publicExponent ? { publicExponent: a.publicExponent.slice() } : {}) }, extractable, [...usages], type); };
  const isKey = k => { if (!(k instanceof CryptoKey)) refuse('this takes a CryptoKey'); return k; };
  const may = (k, name, use) => { if (isKey(k).algorithm.name !== name) bad('the key is for something else', 'InvalidAccessError'); if (!k.usages.includes(use)) bad(`the key may not \`${use}\``, 'InvalidAccessError'); return k[KEY]; };
  const ALL = ['encrypt', 'decrypt', 'sign', 'verify', 'deriveKey', 'deriveBits', 'wrapKey', 'unwrapKey'];
  const listed = uses => { if (uses === null || typeof uses !== 'object') refuse('usages come as a list'); const l = []; for (const u of uses) { const x = String(u); if (!ALL.includes(x) && !/^(en|de)capsulate(Key|Bits)$/.test(x)) refuse(`\`${x}\` is no use of a key`); if (!l.includes(x)) l.push(x); } return l; };
  // What a secret key may do, or the public and the secret half of a pair.
  const pair = name => name === 'ECDH' || name === 'X25519' ? [[], ['deriveKey', 'deriveBits']] : name === 'RSA-OAEP' ? [['encrypt', 'wrapKey'], ['decrypt', 'unwrapKey']] : SIGNS.includes(name) && name !== 'HMAC' ? [['verify'], ['sign']] : null;
  const one = name => name === 'HMAC' ? ['sign', 'verify'] : name === 'AES-KW' ? ['wrapKey', 'unwrapKey'] : AES.includes(name) ? ['encrypt', 'decrypt', 'wrapKey', 'unwrapKey'] : ['deriveKey', 'deriveBits'];
  const within = (l, allowed) => { for (const x of l) if (!allowed.includes(x)) bad(`\`${x}\` is no use for this key`, 'SyntaxError'); };
  const some = l => { if (!l.length) bad('the key is for nothing', 'SyntaxError'); };
  const bitsOf = b => { b = trim(b); return b.length * 8 - (Math.clz32(b[0]) - 24); };
  const packed = list => { const all = []; for (let i = 0; i < list.length; i++) { const x = trim(of(list[i])); all.push([x.length >> 8, x.length & 255], x); } return join(all).buffer; };
  const unpacked = b => { b = of(b); const out = []; for (let i = 0; i + 2 <= b.length;) { const l = b[i] << 8 | b[i + 1]; out.push(cut(b, i + 2, i + 2 + l)); i += 2 + l; } return out; };
  const curve = (op, c, a, b = none, sig = none) => n.curve(op, c, a, b, sig);

  // The key of a pair from its numbers. `pub` and `priv` are what Blood takes.
  const rsaKey = (a, hash, pub, priv, ext, uses) => {
    const [m, e] = unpacked(pub);
    return key({ pub, priv }, { name: a, modulusLength: bitsOf(m), publicExponent: e, hash: { name: hash } }, ext, uses, priv ? 'private' : 'public');
  };
  const curveKey = (a, named, pub, priv, ext, uses) => key({ pub, priv }, a === 'ECDH' || a === 'ECDSA' ? { name: a, namedCurve: named } : { name: a }, ext, uses, priv ? 'private' : 'public');
  const secretKey = (raw, a, ext, uses) => {
    const name = a.name, size = raw.byteLength * 8;
    if (name === 'HMAC') { if (!size || a.length !== undefined && (a.length > size || a.length <= size - 8)) data(); return key(raw, { name, hash: { name: a.hash }, length: a.length ?? size }, !!ext, uses); }
    if (size !== 128 && size !== 192 && size !== 256) data();
    return key(raw, { name, length: size }, !!ext, uses);
  };

  const JWK_ALG = (name, hash, curveName, size) => name === 'HMAC' ? 'HS' + KIND[hash] : AES.includes(name) ? `A${size}${name.slice(4)}` : name === 'RSA-OAEP' ? (hash === 'SHA-1' ? 'RSA-OAEP' : 'RSA-OAEP-' + KIND[hash]) : name === 'RSA-PSS' ? 'PS' + KIND[hash] : name === 'RSASSA-PKCS1-v1_5' ? 'RS' + KIND[hash] : null;
  // What every JWK is held to, after its `kty`.
  const jwkFits = (j, ext, uses, sig) => {
    if (uses.length && j.use !== undefined && j.use !== (sig ? 'sig' : 'enc')) data();
    const ops = j.key_ops;
    if (ops !== undefined) { if (!Array.isArray(ops) || new Set(ops).size !== ops.length || !uses.every(x => ops.includes(x))) data(); }
    if (ext && j.ext === false) data();
  };

  const importing = (form, given, a, ext, uses) => {
    const name = a.name, both = pair(name);
    if (!both) {
      if (name === 'HKDF' || name === 'PBKDF2') {
        if (form !== 'raw') lacks(`a ${name} key as \`${form}\``);
        within(uses, one(name));
        if (ext) bad('such a key cannot be handed out', 'SyntaxError');
        some(uses);
        return key(given, { name }, false, uses);
      }
      if (form !== 'raw' && form !== 'jwk') bad(`a ${name} key does not come as \`${form}\``, 'NotSupportedError');
      within(uses, one(name));
      let raw = given;
      if (form === 'jwk') {
        const j = given;
        if (j.kty !== 'oct' || j.k === undefined) data();
        raw = unplain(j.k).slice().buffer;
        if (j.alg !== undefined && j.alg !== JWK_ALG(name, a.hash, null, raw.byteLength * 8)) data();
        jwkFits(j, ext, uses, name === 'HMAC');
      }
      const k = secretKey(raw, a, ext, uses);
      some(uses);
      return k;
    }
    const rsa = RSA.includes(name), ec = name === 'ECDH' || name === 'ECDSA';
    const hidden = form === 'pkcs8' || form === 'jwk' && given.d !== undefined;
    if (form !== 'spki' && form !== 'pkcs8' && form !== 'jwk' && (form !== 'raw' || rsa)) bad(`a ${name} key does not come as \`${form}\``, 'NotSupportedError');
    within(uses, both[hidden ? 1 : 0]);
    const named = ec ? a.namedCurve : name;
    const [c, size, oid] = rsa ? [] : CURVES[named] ?? bad('no such curve is here', 'NotSupportedError');
    const point = b => curve(1, c, b) ?? data();
    const secretHalf = (d, q) => { const got = curve(0, c, d) ?? data(); if (q !== undefined && !same(of(point(q.buffer)), of(got))) data(); return got; };
    const rsaMade = (nums, secret) => {
      const all = packed(nums);
      if (!n.rsa(2, all, none)) data();
      return rsaKey(name, a.hash, secret ? packed([nums[0], nums[1]]) : all, secret ? all : undefined, !!ext, uses);
    };
    let k;
    if (form === 'raw') k = curveKey(name, named, ec ? point(given) : curve(1, c, given) ?? data(), undefined, !!ext, uses);
    else if (form === 'jwk') {
      const j = given;
      if (j.kty !== (rsa ? 'RSA' : ec ? 'EC' : 'OKP')) data();
      if (rsa) { if (j.alg !== undefined && j.alg !== JWK_ALG(name, a.hash)) data(); }
      else {
        if (j.crv !== named) data();
        if (name === 'ECDSA' && j.alg !== undefined && j.alg !== { 'P-256': 'ES256', 'P-384': 'ES384', 'P-521': 'ES512' }[named]) data();
        if (name === 'Ed25519' && j.alg !== undefined && j.alg !== 'Ed25519' && j.alg !== 'EdDSA') data();
      }
      jwkFits(j, ext, uses, both[1][0] === 'sign');
      const sized = v => { const b = unplain(v); if (b.length !== size) data(); return b; };
      if (rsa) {
        if (hidden && j.p === undefined && j.q === undefined && j.oth === undefined) n.missing('an RSA key with `d` and without its primes in `crypto.subtle`');
        if (j.oth !== undefined) lacks('an RSA key of more than two primes');
        const nums = (hidden ? ['n', 'e', 'd', 'p', 'q', 'dp', 'dq', 'qi'] : ['n', 'e']).map(x => unplain(j[x]));
        k = rsaMade(nums, hidden);
      } else {
        const x = sized(j.x), q = ec ? join([[4], x, sized(j.y)]) : x;
        if (hidden) { const d = sized(j.d).slice().buffer; k = curveKey(name, named, secretHalf(d, q), d, !!ext, uses); }
        else k = curveKey(name, named, point(q.buffer), undefined, !!ext, uses);
      }
    } else {
      const top = seq(of(given));
      if (form === 'pkcs8') { const v = number(top); if (v.length !== 1 || v[0] > 1) data(); }
      const id = der(top.take(48));
      if (hex(id.take(6)) !== (rsa ? RSA_OID : ec ? EC_OID : oid)) data();
      if (rsa) { if (id.has(5)) id.take(5); } else if (ec && hex(id.take(6)) !== oid) data();
      id.end();
      if (form === 'spki') {
        const q = bits(top);
        top.end();
        if (rsa) { const r = seq(q), m = number(r), e = number(r); r.end(); k = rsaMade([m, e], false); }
        else { if (!ec && q.length !== size) data(); k = curveKey(name, named, point(q.buffer), undefined, !!ext, uses); }
      } else {
        const inner = top.take(4);
        while (top.has(160) || top.has(129) || top.has(161)) top.take(top.has(160) ? 160 : top.has(129) ? 129 : 161);
        top.end();
        if (rsa) {
          const r = seq(inner);
          if (number(r)[0]) data();
          const nums = []; for (let i = 0; i < 8; i++) nums.push(number(r));
          r.end();
          k = rsaMade(nums, true);
        } else {
          let d, q;
          if (ec) {
            const r = seq(inner), v = number(r);
            if (v.length !== 1 || v[0] !== 1) data();
            d = r.take(4);
            if (r.has(160)) { const p = der(r.take(160)); if (hex(p.take(6)) !== oid) data(); p.end(); }
            if (r.has(161)) { const p = der(r.take(161)); q = bits(p); p.end(); }
            r.end();
          } else { const r = der(inner); d = r.take(4); r.end(); }
          if (d.length !== size) data();
          d = d.buffer;
          k = curveKey(name, named, secretHalf(d, q), d, !!ext, uses);
        }
      }
    }
    if (hidden) some(uses);
    return k;
  };

  const exporting = (form, k) => {
    const { name, hash, namedCurve, length } = k.algorithm, raw = k[KEY];
    if (name === 'HKDF' || name === 'PBKDF2') bad(`a ${name} key cannot be handed out`, 'NotSupportedError');
    if (!k.extractable) bad('this key is not to be handed out', 'InvalidAccessError');
    const ops = () => [...k.usages], both = pair(name), rsa = RSA.includes(name), ec = !!namedCurve;
    if (!both) {
      if (form === 'raw') return raw.slice();
      if (form !== 'jwk') bad(`a ${name} key does not go as \`${form}\``, 'NotSupportedError');
      return { alg: JWK_ALG(name, hash?.name, null, length), ext: true, k: plain(raw), key_ops: ops(), kty: 'oct' };
    }
    if (form !== 'spki' && form !== 'pkcs8' && form !== 'jwk' && (form !== 'raw' || rsa)) bad(`a ${name} key does not go as \`${form}\``, 'NotSupportedError');
    if (form === 'pkcs8' && k.type !== 'private' || (form === 'spki' || form === 'raw') && k.type !== 'public') bad('the key has no such form', 'InvalidAccessError');
    const [c, size, oid] = rsa ? [] : CURVES[namedCurve ?? name];
    const { pub, priv } = raw;
    if (form === 'raw') return pub.slice();
    if (form === 'jwk') {
      if (rsa) {
        const nums = unpacked(priv ?? pub), j = { kty: 'RSA', alg: JWK_ALG(name, hash.name), ext: true, key_ops: ops() };
        ['n', 'e', 'd', 'p', 'q', 'dp', 'dq', 'qi'].slice(0, nums.length).forEach((x, i) => { j[x] = plain(nums[i]); });
        return j;
      }
      const q = of(pub), j = { kty: ec ? 'EC' : 'OKP', crv: namedCurve ?? name, x: plain(ec ? cut(q, 1, 1 + size) : q), ext: true, key_ops: ops() };
      if (ec) j.y = plain(cut(q, 1 + size, q.length));
      if (name === 'Ed25519') j.alg = name;
      if (priv) j.d = plain(of(priv));
      return j;
    }
    const id = rsa ? tlv(48, tlv(6, unhex(RSA_OID)), [5, 0]) : ec ? tlv(48, tlv(6, unhex(EC_OID)), tlv(6, unhex(oid))) : tlv(48, tlv(6, unhex(oid)));
    const whole_rsa = list => tlv(48, ...list.map(whole));
    if (form === 'spki') { let q = of(pub); if (rsa) q = whole_rsa(unpacked(pub)); return tlv(48, id, tlv(3, [0], q)).buffer; }
    const inner = rsa ? whole_rsa([[0], ...unpacked(priv)]) : ec ? tlv(48, [2, 1, 1], tlv(4, of(priv)), tlv(161, tlv(3, [0], of(pub)))) : tlv(4, of(priv));
    return tlv(48, [2, 1, 0], id, tlv(4, inner)).buffer;
  };

  const making = (a, ext, uses) => {
    const name = a.name, both = pair(name);
    within(uses, both ? [...both[0], ...both[1]] : one(name));
    if (!both) {
      let len = a.length;
      if (name === 'HMAC') { len ??= a.hash === 'SHA-384' || a.hash === 'SHA-512' ? 1024 : 512; if (!len || len > 524288) bad('no such key can be made', 'OperationError'); }
      else if (len !== 128 && len !== 192 && len !== 256) bad('the key has a wrong length', 'OperationError');
      some(uses);
      return secretKey(chance(Math.ceil(len / 8), true).buffer, a, ext, uses);
    }
    const mine = uses.filter(x => both[1].includes(x)), theirs = uses.filter(x => both[0].includes(x));
    if (RSA.includes(name)) {
      const e = trim(a.publicExponent);
      let v = 0; for (let i = 0; i < e.length; i++) v = v * 256 + e[i];
      if (e.length > 4 || v < 3 || !(v % 2)) bad('that is no public exponent', 'OperationError');
      some(mine);
      const nums = unpacked(n.rsa(3, a.modulusLength, v) ?? bad('a modulus of that length cannot be made', 'OperationError'));
      const pub = packed([nums[0], nums[1]]);
      return { publicKey: rsaKey(name, a.hash, pub, undefined, true, theirs), privateKey: rsaKey(name, a.hash, pub, packed(nums), !!ext, mine) };
    }
    const ec = name === 'ECDH' || name === 'ECDSA', named = ec ? a.namedCurve : name;
    const [c] = CURVES[named] && (ec === named.startsWith('P-')) ? CURVES[named] : bad('no such curve is here', 'NotSupportedError');
    some(mine);
    const priv = curve(5, c, none), pub = curve(0, c, priv);
    return { publicKey: curveKey(name, named, pub, undefined, true, theirs), privateKey: curveKey(name, named, pub, priv, !!ext, mine) };
  };

  // ── padding of RSA (RFC 8017) ──
  const mask = (hash, seed, to) => {
    const out = [];
    for (let i = 0, have = 0; have < to.length; i++) { const d = sha(hash, join([seed, [i >>> 24, i >> 16 & 255, i >> 8 & 255, i & 255]])); for (let j = 0; j < d.length && have < to.length; j++) to[have++] ^= d[j]; }
    return to;
  };
  const DIGEST_INFO = { 'SHA-1': '3021300906052b0e03021a05000414', 'SHA-256': '3031300d060960864801650304020105000420', 'SHA-384': '3041300d060960864801650304020205000430', 'SHA-512': '3051300d060960864801650304020305000440' };
  const v15 = (hash, msg, size) => {
    const t = join([unhex(DIGEST_INFO[hash]), sha(hash, msg)]);
    if (size < t.length + 11) bad('the key is too short for that', 'OperationError');
    const out = new Bytes(size).fill(255);
    out[0] = 0; out[1] = 1; out[size - t.length - 1] = 0; out.set(t, size - t.length);
    return out;
  };
  const pss = (hash, msg, salt, emBits) => {
    const h = sha(hash, join([new Bytes(8), sha(hash, msg), salt])), len = Math.ceil(emBits / 8), db = new Bytes(len - h.length - 1);
    db[db.length - salt.length - 1] = 1; db.set(salt, db.length - salt.length);
    mask(hash, h, db)[0] &= 255 >> (8 * len - emBits);
    return join([db, h, [188]]);
  };
  const pssRight = (hash, msg, saltLength, em, emBits) => {
    const hl = SIZES[hash], len = Math.ceil(emBits / 8), spare = 8 * len - emBits;
    if (em.length > len) { if (em[0]) return false; em = cut(em, 1, em.length); }
    if (len < hl + saltLength + 2 || em[len - 1] !== 188 || em[0] >> (8 - spare)) return false;
    const h = cut(em, len - hl - 1, len - 1), db = mask(hash, h, cut(em, 0, len - hl - 1));
    db[0] &= 255 >> spare;
    const at = db.length - saltLength - 1;
    for (let i = 0; i < at; i++) if (db[i]) return false;
    return db[at] === 1 && same(sha(hash, join([new Bytes(8), sha(hash, msg), cut(db, at + 1, db.length)])), h);
  };
  const oaep = (open, k, label, msg) => {
    const hash = k.algorithm.hash.name, hl = SIZES[hash], size = Math.ceil(k.algorithm.modulusLength / 8), lh = sha(hash, label ? of(label) : new Bytes(0));
    if (!open) {
      if (msg.length > size - 2 * hl - 2) bad('that is too long for this key', 'OperationError');
      const db = new Bytes(size - hl - 1), seed = chance(hl);
      db.set(lh); db[db.length - msg.length - 1] = 1; db.set(msg, db.length - msg.length);
      mask(hash, seed, db); mask(hash, db, seed);
      return n.rsa(0, k[KEY].pub, join([[0], seed, db]).buffer) ?? wrong();
    }
    if (msg.length !== size || size < 2 * hl + 2) wrong();
    const em = of(n.rsa(1, k[KEY].priv, msg.buffer) ?? wrong()), seed = cut(em, 1, 1 + hl), db = cut(em, 1 + hl, size);
    mask(hash, db, seed); mask(hash, seed, db);
    // Where it went wrong is not to be told by the time it took.
    let odd = em[0], at = 0, looking = 1;
    for (let i = 0; i < hl; i++) odd |= db[i] ^ lh[i];
    for (let i = hl; i < db.length; i++) { const one = (db[i] === 1) | 0, nil = (db[i] === 0) | 0; at |= i * (looking & one); odd |= looking & (1 - one) & (1 - nil); looking &= 1 - one; }
    if (odd | looking) wrong();
    return cut(db, at + 1, db.length).buffer;
  };

  const gcm = (open, a, raw, text) => {
    const tag = a.tagLength ?? 128;
    if (![32, 64, 96, 104, 112, 120, 128].includes(tag) || !a.iv.byteLength) bad('a tag or an `iv` of a length that cannot be', 'OperationError');
    return n.sealed(open, raw, a.iv, a.additionalData ?? none, text, tag / 8) ?? wrong();
  };
  const hide = (open, a, k, text) => {
    const raw = k[KEY];
    if (a.name === 'RSA-OAEP') { if (k.type !== (open ? 'private' : 'public')) bad('this half cannot do that', 'InvalidAccessError'); return oaep(open, k, a.label, of(text)); }
    if (a.name === 'AES-GCM') return gcm(open, a, raw, text);
    if (a.name === 'AES-KW') { if (!open && (text.byteLength % 8 || text.byteLength < 16)) bad('a key is wrapped in blocks of 8 bytes, two or more', 'OperationError'); return n.aes(3, open, raw, none, text, 0) ?? wrong(); }
    if (a.name === 'AES-CBC') { if (a.iv.byteLength !== 16) bad('an `iv` has 16 bytes', 'OperationError'); return n.aes(1, open, raw, a.iv, text, 0) ?? wrong(); }
    if (a.counter.byteLength !== 16 || !a.length || a.length > 128) bad('a counter has 16 bytes, of which 1 to 128 bits count', 'OperationError');
    return n.aes(2, open, raw, a.counter, text, a.length) ?? bad('the counter would come round', 'OperationError');
  };
  const signing = (a, k, msg, tag) => {
    const verify = tag !== undefined, raw = may(k, a.name, verify ? 'verify' : 'sign'), b = of(msg);
    if (a.name === 'HMAC') { const mac = n.mac(KIND[k.algorithm.hash.name], raw, msg); return verify ? same(of(tag), of(mac)) : mac; }
    if (RSA.includes(a.name)) {
      const hash = k.algorithm.hash.name, size = Math.ceil(k.algorithm.modulusLength / 8), emBits = k.algorithm.modulusLength - 1;
      if (a.name === 'RSA-PSS' && !verify && a.saltLength > Math.ceil(emBits / 8) - SIZES[hash] - 2) bad('the salt is too long for this key', 'OperationError');
      if (!verify) return n.rsa(1, raw.priv, (a.name === 'RSA-PSS' ? pss(hash, b, chance(a.saltLength), emBits) : v15(hash, b, size)).buffer) ?? wrong();
      const em = tag.byteLength === size ? n.rsa(0, raw.pub, tag) : null;
      return em !== null && (a.name === 'RSA-PSS' ? pssRight(hash, b, a.saltLength, of(em), emBits) : same(of(em), v15(hash, b, size)));
    }
    const ec = a.name === 'ECDSA', [c] = CURVES[ec ? k.algorithm.namedCurve : a.name], m = ec ? n.digest(KIND[a.hash], msg) : msg;
    return verify ? curve(3, c, raw.pub, m, tag) : curve(2, c, raw.priv, m) ?? wrong();
  };

  // ── derived bits ──
  const lengthOf = a => a.name === 'HMAC' ? a.length === 0 ? refuse('a key of no length') : a.length ?? (a.hash === 'SHA-384' || a.hash === 'SHA-512' ? 1024 : 512) : AES.includes(a.name) ? [128, 192, 256].includes(a.length) ? a.length : bad('the key has a wrong length', 'OperationError') : null;
  const deriving = (a, k, len, use) => {
    const raw = may(k, a.name, use);
    if (a.name === 'ECDH' || a.name === 'X25519') {
      const other = a.public;
      if (other.type !== 'public' || other.algorithm.name !== a.name || other.algorithm.namedCurve !== k.algorithm.namedCurve) bad('that is no public key to go with this one', 'InvalidAccessError');
      if (k.type !== 'private') bad('this takes a private key', 'InvalidAccessError');
      const got = of(curve(4, CURVES[k.algorithm.namedCurve ?? a.name][0], raw.priv, other[KEY].pub) ?? wrong());
      if (len === null) return got.buffer;
      if (len > got.length * 8) bad('that is more than there is', 'OperationError');
      const out = cut(got, 0, Math.ceil(len / 8));
      if (len % 8) out[out.length - 1] &= 255 << (8 - len % 8);
      return out.buffer;
    }
    if (len === null || len % 8) bad('the length is not in whole bytes', 'OperationError');
    const h = KIND[a.hash], size = len / 8;
    if (a.name === 'PBKDF2') { if (!a.iterations) bad('there have to be rounds', 'OperationError'); return n.stretched(h, raw, a.salt, a.iterations, size); }
    if (size > 255 * SIZES[a.hash]) bad('that is too long', 'OperationError');
    const prk = n.mac(h, a.salt, raw), out = []; let last = new Bytes(0), have = 0;
    for (let i = 1; have < size; i++) { last = of(n.mac(h, prk, join([last, of(a.info), [i]]).buffer)); out.push(last); have += last.length; }
    return cut(join(out), 0, size).buffer;
  };

  const format = f => { f = String(f); return ['raw', 'pkcs8', 'spki', 'jwk'].includes(f) ? f : refuse(`\`${f}\` is no form of a key`); };
  const given = (f, v) => {
    if (f !== 'jwk') return only(v);
    if (v === null || typeof v !== 'object' || ArrayBuffer.isView(v) || n.kindOf(v) === 'ArrayBuffer') refuse('a JWK is an object');
    return v;
  };

  class SubtleCrypto {
    constructor(k) { if (k !== KEY) refuse('Illegal constructor'); }
    async digest(a, data) { const x = normal(a, 'digest'); return n.digest(KIND[x.name], only(data)); }
    async sign(a, k, data) { isKey(k); const x = normal(a, 'sign'); return signing(x, k, only(data)); }
    async verify(a, k, tag, data) { isKey(k); const x = normal(a, 'verify'), t = only(tag); return signing(x, k, only(data), t); }
    async encrypt(a, k, data) { isKey(k); const x = normal(a, 'encrypt'), text = only(data); may(k, x.name, 'encrypt'); return hide(false, x, k, text); }
    async decrypt(a, k, data) { isKey(k); const x = normal(a, 'decrypt'), text = only(data); may(k, x.name, 'decrypt'); return hide(true, x, k, text); }
    async generateKey(a, ext, uses) { const x = normal(a, 'generateKey'); return making(x, !!ext, listed(uses)); }
    async importKey(form, v, a, ext, uses) { const f = format(form), x = normal(a, 'importKey'), l = listed(uses); return importing(f, given(f, v), x, !!ext, l); }
    async exportKey(form, k) { const f = format(form); return exporting(f, isKey(k)); }
    async deriveBits(a, k, len = null) { isKey(k); const x = normal(a, 'derive'); return deriving(x, k, len === null ? null : whole32(len, 4294967295, 'length'), 'deriveBits'); }
    async deriveKey(a, k, to, ext, uses) {
      isKey(k);
      const x = normal(a, 'derive'), into = normal(to, 'importKey'), how = normal(to, 'length'), l = listed(uses);
      may(k, x.name, 'deriveKey');
      return importing('raw', deriving(x, k, lengthOf(how), 'deriveKey'), into, !!ext, l);
    }
    async wrapKey(form, k, by, a) {
      const f = format(form); isKey(k); isKey(by);
      const x = normal(a, 'wrapKey');
      may(by, x.name, 'wrapKey');
      const out = exporting(f, k), text = f === 'jwk' ? n.encode(JSON.stringify(out)).slice().buffer : out;
      return hide(false, x, by, text);
    }
    async unwrapKey(form, v, by, a, to, ext, uses) {
      const f = format(form); isKey(by);
      const x = normal(a, 'unwrapKey'), into = normal(to, 'importKey'), l = listed(uses), text = only(v);
      may(by, x.name, 'unwrapKey');
      let got = hide(true, x, by, text);
      if (f === 'jwk') {
        const b = of(got); let s = '';
        for (let i = 0; i < b.length; i++) s += fromCharCode(b[i]);
        try { got = readJson(s); } catch { data(); }
        if (got === null || typeof got !== 'object') data();
      }
      return importing(f, got, into, !!ext, l);
    }
  }
  for (const c of [CryptoKey, SubtleCrypto]) Object.defineProperty(c.prototype, Symbol.toStringTag, { value: c.name, configurable: true });
  return [new SubtleCrypto(KEY), SubtleCrypto, CryptoKey, copyKey];
}
