// ── XML ──

const XMLNS = 'http://www.w3.org/2000/xmlns/', XML = 'http://www.w3.org/XML/1998/namespace';
const NAMED_XML = { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" };
// A document from XML, or one that says what is wrong with it, as browsers do.
function readXml(src, type) {
  const doc = Object.setPrototypeOf(n.page(null, false), XMLDocument.prototype);
  doc[IN] = { type };
  let i = 0;
  const wrongAt = why => { const e = new Error(why); e.xml = true; e.line = src.slice(0, i).split('\n').length; throw e; };
  const text = s => s.replace(/&([^;\s]*);?/g, (all, w) => { const c = !all.endsWith(';') ? undefined : /^#x[\da-f]+$/i.test(w) ? String.fromCodePoint(parseInt(w.slice(2), 16)) : /^#\d+$/.test(w) ? String.fromCodePoint(+w.slice(1)) : NAMED_XML[w]; return c ?? wrongAt(`\`${all}\` is not known`); });
  const NAME = /[\p{L}_:][\p{L}\p{N}_:.\u00B7-]*/uy, SPACE = /\s*/y, ATTR = /\s+([\p{L}_:][\p{L}\p{N}_:.\u00B7-]*)\s*=\s*("[^"<]*"|'[^'<]*')/uy;
  const take = r => { r.lastIndex = i; const m = r.exec(src); if (m) i = r.lastIndex; return m; };
  const spaces = [Object.assign(make(null), { xml: XML })], open = [doc];
  const until = (end, from) => { const k = src.indexOf(end, from); if (k < 0) wrongAt(`no \`${end}\``); return k; };
  try {
    if (src[0] === '\uFEFF') i = 1;
    if (/\s/.test(src[i] ?? '') && src.trimStart().startsWith('<?xml')) wrongAt('something stands before `<?xml`');
    src = src.replace(/\r\n?/g, '\n');
    while (i < src.length) {
      const at = open[open.length - 1];
      if (src[i] !== '<') {
        let k = src.indexOf('<', i); if (k < 0) k = src.length;
        const s = src.slice(i, k);
        if (at === doc) { if (s.trim()) wrongAt('text outside the first element'); } else at.appendChild(n.text(text(s)));
        i = k;
      } else if (src.startsWith('<!--', i)) { const k = until('-->', i + 4); at.appendChild(n.comment(src.slice(i + 4, k))); i = k + 3; }
      else if (src.startsWith('<![CDATA[', i)) { if (at === doc) wrongAt('text outside the first element'); const k = until(']]>', i); at.appendChild(n.rawText(src.slice(i + 9, k))); i = k + 3; }
      else if (src.startsWith('<?', i)) { const k = until('?>', i), m = /^<\?([^\s?]+)\s*(.*)$/s.exec(src.slice(i, k)); if (!m) wrongAt('`<?` without a name'); if (m[1].toLowerCase() !== 'xml') at.appendChild(n.told(m[1], m[2])); else if (i > 1) wrongAt('`<?xml` stands in the middle'); i = k + 2; }
      else if (src.startsWith('<!DOCTYPE', i)) { const k = /[[>]/.exec(src.slice(i)); if (!k) wrongAt('the doctype has no end'); const end = k[0] === '[' ? until('>', until(']', i)) : i + k.index, m = /^<!DOCTYPE\s+([^\s>[]+)(?:\s+PUBLIC\s+(["'])(.*?)\2(?:\s+(["'])(.*?)\4)?|\s+SYSTEM\s+(["'])(.*?)\6)?/s.exec(src.slice(i, end)); if (!m) wrongAt('a doctype without a name'); doc.appendChild(n.docType(m[1], m[3] ?? '', m[5] ?? m[7] ?? '')); i = end + 1; }
      else if (src[i + 1] === '/') { i += 2; const m = take(NAME); take(SPACE); if (!m || src[i] !== '>') wrongAt('an end that is not one'); if (at === doc || at.nodeName !== m[0]) wrongAt(`\`</${m[0]}>\` ends nothing here`); i++; open.pop(); spaces.pop(); }
      else {
        i++;
        const m = take(NAME); if (!m) wrongAt('`<` without a name');
        if (at === doc && doc.documentElement) wrongAt('a second element at the top');
        const list = []; let a;
        while ((a = take(ATTR))) { if (list.some(x => x[0] === a[1])) wrongAt(`\`${a[1]}\` is there twice`); list.push([a[1], text(a[2].slice(1, -1)).replace(/[\n\t]/g, ' ')]); }
        take(SPACE);
        const empty = src[i] === '/'; if (empty) i++;
        if (src[i] !== '>') wrongAt(`\`<${m[0]}>\` is not written well`);
        i++;
        const names = make(spaces[spaces.length - 1]);
        for (const [k] of [m, ...list]) if (/^:|:$|:.*:/.test(k) || k === 'xmlns:xmlns') wrongAt(`\`${k}\` is no name`);
        for (const [k, v] of list) if (k === 'xmlns') names[''] = v; else if (k.startsWith('xmlns:')) names[k.slice(6)] = v;
        const cut = m[0].indexOf(':'), before = cut < 0 ? '' : m[0].slice(0, cut);
        if (before && names[before] === undefined) wrongAt(`\`${before}\` stands for nothing`);
        const x = elementIn(names[before] || null, m[0]);
        for (const [k, v] of list) { const c = k.indexOf(':'), p = c < 0 ? '' : k.slice(0, c), s = k === 'xmlns' || p === 'xmlns' ? XMLNS : p ? names[p] ?? wrongAt(`\`${p}\` stands for nothing`) : ''; n.attrSet(x, s, k, v); }
        at.appendChild(x);
        if (!empty) { open.push(x); spaces.push(names); }
      }
      if (open.length > 512) wrongAt('more than 512 elements in each other');
    }
    if (open.length > 1) wrongAt(`\`<${open[open.length - 1].nodeName}>\` has no end`);
    if (!doc.documentElement) wrongAt('there is no element');
    // None of its scripts ever runs, on another page neither.
    for (const x of n.tagged(doc, 'script')) n.setRan(x, true);
  } catch (e) {
    if (!e.xml) throw e;
    n.fill(doc, null);
    const x = elementIn('http://www.mozilla.org/newlayout/xml/parsererror.xml', 'parsererror');
    x.textContent = `line ${e.line}: ${e.message}`;
    doc.appendChild(x);
  }
  return doc;
}
// The namespace of a name, `null` for none, once both are looked at: of an attribute, or else of an element.
function nameIn(space, name, attr) {
  space = space === null || space === undefined || space === '' ? null : String(space);
  const cut = name.indexOf(':'), before = cut < 0 ? null : name.slice(0, cut), local = name.slice(cut + 1);
  // What an element may be called is looked at where it is made, but it comes before what the space says.
  if (!attr && !/^(?:[a-zA-Z][^\0\t\n\f\r />]*|[:_\u0080-\uFFFF][-.:_0-9a-zA-Z\u0080-\uFFFF]*)$/.test(local)) bad(`\`${name}\` cannot be the name of an element`, 'InvalidCharacterError');
  if ((before !== null && (/^$|[\0\t\n\f\r />]/.test(before) || local === '')) || (attr && /^$|[\0\t\n\f\r />=]/.test(local))) bad(`\`${name}\` cannot be the name of an ${attr ? 'attribute' : 'element'}`, 'InvalidCharacterError');
  if ((before !== null && space === null) || (before === 'xml' && space !== XML) || ((name === 'xmlns' || before === 'xmlns') !== (space === XMLNS))) bad(`\`${name}\` does not go with \`${space}\``, 'NamespaceError');
  return space;
}
// One of HTML that was made with a prefix, which is all it takes from that.
function withPrefix(x, prefix) { const name = `${prefix}:${x.localName}`, shown = () => x.ownerDocument.contentType === 'text/html' && !n.spaceOf(x) ? name.toUpperCase() : name; define(x, 'prefix', { value: prefix, configurable: true }); for (const k of ['nodeName', 'tagName']) define(x, k, { get: shown, configurable: true }); return x; }
const elementIn = (space, name) => { const k = SPACES.indexOf(space || null); const x = n.element(name, k < 0 ? 3 : k); if (k < 0) x[SPACED] = space; else if (k > 0 && name.includes(':')) withPrefix(x, name.slice(0, name.indexOf(':'))); return x; };

const escaped = (s, more) => s.replace(more ? /[&<>"\n\t\r]/g : /[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\n': '&#xA;', '\t': '&#x9;', '\r': '&#xD;' })[c]);
const NO_KIDS = /^(area|base|br|col|embed|hr|img|input|link|meta|source|track|wbr)$/;
// `space` is what a name without a prefix belongs to where it is written, `known` what the prefixes stand for.
function writeXml(x, space = null, known = { xml: XML }) {
  switch (x.nodeType) {
    case 3: return escaped(x.data);
    case 4: return `<![CDATA[${x.data}]]>`;
    case 7: return `<?${x.target} ${x.data}?>`;
    case 8: return `<!--${x.data}-->`;
    case 10: return `<!DOCTYPE ${x.name}${x.publicId ? ` PUBLIC "${x.publicId}"` : x.systemId ? ' SYSTEM' : ''}${x.systemId ? ` "${x.systemId}"` : ''}>`;
    case 9: case 11: return n.kids(x).map(k => writeXml(k, space, known)).join('');
    case 1: break;
    default: refuse('that cannot be written as XML');
  }
  const own = x.namespaceURI, name = x.nodeType === 1 && own === SPACES[0] ? x.localName : x.nodeName, cut = name.indexOf(':'), before = cut < 0 ? '' : name.slice(0, cut);
  let out = '<' + name;
  known = { ...known };
  const names = n.attrKeys(x).map(k => [...n.attrParts(x, k), n.attrAt(x, k)]);
  for (const [k, , , v] of names) if (k.startsWith('xmlns:')) known[k.slice(6)] = v;
  if (before) { if (own && known[before] !== own) { out += ` xmlns:${before}="${escaped(own, true)}"`; known[before] = own; } }
  else if (own !== space) { out += ` xmlns="${escaped(own ?? '', true)}"`; space = own; }
  for (const [k, s, local, v] of names) {
    if (k === 'xmlns') continue;
    let p = s ? k.slice(0, -local.length - 1) : '';
    if (s && s !== XMLNS && known[p] !== s) { if (!p || known[p]) { p = Object.keys(known).find(q => q && known[q] === s) ?? ''; for (let i = 1; !p; i++) if (!known['ns' + i]) p = 'ns' + i; } if (known[p] !== s) { known[p] = s; out += ` xmlns:${p}="${escaped(s, true)}"`; } }
    out += ` ${p ? p + ':' + local : k}="${escaped(v, true)}"`;
  }
  const kids = n.kids(x.localName === 'template' && x.content ? x.content : x);
  if (!kids.length) return out + (own !== SPACES[0] ? '/>' : NO_KIDS.test(x.localName) ? ' />' : `></${name}>`);
  return out + '>' + kids.map(k => writeXml(k, space, known)).join('') + `</${name}>`;
}
class XMLSerializer { serializeToString(x) { if (!isNode(x)) refuse('only nodes can be written'); return writeXml(x); } }
class XMLDocument extends Document {}
// The document each parser was made in: what it reads has the address of that one. One for all windows.
S.parsers ??= new WeakMap();
class DOMParser {
  constructor() { S.parsers.set(this, document); }
  parseFromString(s, type) {
    s = String(s); type = String(type);
    strayMade();
    const url = S.parsers.get(this)?.URL;
    if (type === 'text/html') { const d = n.page(s, false, true); d[IN] = { parsed: true, url }; return d; }
    if (!['text/xml', 'application/xml', 'application/xhtml+xml', 'image/svg+xml'].includes(type)) refuse(`\`${type}\` is nothing this reads`);
    const d = readXml(s, type);
    (d[IN] ??= {}).url = url;
    return d;
  }
}
class DOMImplementation {
  constructor(k, d) { if (k !== WAIT) refuse('Illegal constructor'); this[OF] = d; }
  hasFeature() { return true; }
  createHTMLDocument(title) { const d = n.page('<!doctype html>', false); if (title !== undefined) { const t = n.element('title', 0); t.appendChild(n.text(String(title))); d.head.appendChild(t); } d[IN] = { away: true }; strayMade(); return d; }
  createDocument(space, name, type = null) {
    if (arguments.length < 2) refuse('`createDocument` takes a namespace and a name');
    if (type !== null && !(type instanceof DocumentType)) refuse('that is no doctype');
    space = space === null || space === undefined ? null : String(space);
    const d = Object.setPrototypeOf(n.page(null, false), XMLDocument.prototype);
    d[IN] = { away: true, type: space === SPACES[0] ? 'application/xhtml+xml' : space === SPACES[1] ? 'image/svg+xml' : 'application/xml' };
    strayMade();
    if (type) d.appendChild(type);
    if (name !== null && String(name) !== '') d.appendChild(Document.prototype.createElementNS.call(d, space, name));
    return d;
  }
  createDocumentType(name, open, system) { name = String(name); if (/[\t\n\f\r \0>]/.test(name)) bad(`\`${name}\` cannot be the name of a document`, 'InvalidCharacterError'); return ownedBy(this[OF], n.docType(name, String(open), String(system))); }
}
