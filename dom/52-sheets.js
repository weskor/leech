// ── sheets ──

// A rule keeps its text until somebody asks for what is in it, and gives the same text back as long as nobody changed it: hidden in
// it are `[OF]` that text (null once changed), `[MAKES]` what stands before the braces, `[LISTS]` the rules in it, `[IN]` the element
// that carries its declarations, and `[WAIT]` whether it was read.
const spacedOut = s => s.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\s+/g, m => /^\s/.test(m) ? ' ' : m).trim();
// A selector as browsers write it out. `named` says that names without a space of their own have one, so that `*|` tells something.
const PICKERS = new Set(['is', 'not', 'where', 'has', 'host', 'host-context', 'slotted', '-webkit-any', 'current', 'cue']);
const nthText = s => {
  const m = /^\s*([-+]?\d*n(?:\s*[-+]\s*\d+)?|[-+]?\d+|even|odd)(?:\s+of\s+([\s\S]+))?\s*$/i.exec(s);
  if (!m) return null;
  const t = m[1].toLowerCase().replace(/\s+/g, ''), k = t === 'even' ? [2, 0] : t === 'odd' ? [2, 1] : t.includes('n') ? t.split('n').map((x, i) => i ? +x || 0 : x === '' || x === '+' ? 1 : x === '-' ? -1 : +x) : [0, +t];
  return [!k[0] ? String(k[1]) : (k[0] === 1 ? 'n' : k[0] === -1 ? '-n' : k[0] + 'n') + (k[1] > 0 ? '+' + k[1] : k[1] || ''), m[2]];
};
// What is left of what stands in `:is()` and `:where()`: nothing behind a pseudo-element, and nothing of what is not understood.
const pardoned = (x, before) => /::(before|after|first-l\w+|marker|placeholder|backdrop|selection|highlight\([^)]*\)):\w+$/.test(before) ? '' : picksIn(spacedOut(x).replace(/\s*,\s*/g, ', ')).filter(p => p.trim() && (p.includes('&') || n.picks(`:not(${p.replace(/(^|[\s>+~(,])(?:\*|[\w-]+)?\|(?=[\w*])/g, '$1')})`))).join(', ');
// Of names only the letters A to Z have a small one.
const small = k => k.replace(/[A-Z]+/g, x => x.toLowerCase());
// Libraries read the selectors of whole sheets again and again, so what came out is kept.
const tidied = new Map();
function tidyPick(s, named = false) {
  if (named !== false) return tidiedPick(s, named);
  let out = tidied.get(s);
  if (out === undefined) { out = tidiedPick(s, false); if (tidied.size > 9999) tidied.clear(); tidied.set(s, out); }
  return out;
}
function tidiedPick(s, named) {
  const NAME = /(?:[\w-]|[^\x00-\x7f]|\\[\da-f]{1,6}\s?|\\[^\n])+/iy;
  let i = 0, out = '';
  const name = () => { NAME.lastIndex = i; const m = NAME.exec(s); if (!m) return null; i = NAME.lastIndex; return CSS.escape(m[0].replace(/\\(?:([\da-f]{1,6})\s?|(.))/gi, (x, hex, c) => hex ? String.fromCodePoint(parseInt(hex, 16) || 65533) : c)); };
  // Up to the bracket that closes the one before `i`.
  const within = () => { const from = i; for (let depth = 1; i < s.length; i++) { const c = s[i]; if (c === '\\') i++; else if (c === '"' || c === "'") { while (++i < s.length && s[i] !== c) if (s[i] === '\\') i++; } else if (c === '(' || c === '[') depth++; else if ((c === ')' || c === ']') && !--depth) return s.slice(from, i++); } return s.slice(from); };
  s = spacedOut(s);
  while (i < s.length) {
    const c = s[i];
    if (c === ' ') { i++; if (i < s.length && !/[,>+~]/.test(s[i]) && !s.startsWith('||', i) && out && !/[ ]$/.test(out)) { out += ' '; } continue; }
    if (c === ',') { out = out.trimEnd() + ', '; i++; continue; }
    if (c === '>' || c === '+' || c === '~' || (c === '|' && s[i + 1] === '|')) { const l = c === '|' ? 2 : 1; out = out.trimEnd(); out += (out && !/[ ]$/.test(out) ? ' ' : '') + s.slice(i, i + l) + ' '; i += l; continue; }
    if (c === '.') { i++; const k = name(); if (k === null) return s; out += '.' + k; continue; }
    if (c === '#') { i++; const k = name(); if (k === null) return s; out += '#' + k; continue; }
    if (c === '&' || c === '%') { out += c; i++; continue; }
    if (c === '[') {
      i++;
      const m = /^\s*(\*\||(?:[\w-]|[^\x00-\x7f]|\\[\da-f]{1,6}\s?|\\.)*\|(?!=))?((?:[\w-]|[^\x00-\x7f]|\\[\da-f]{1,6}\s?|\\.)+)\s*(?:([~|^$*]?=)\s*("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|(?:\\.|[^\s"'])+)\s*([is])?)?\s*$/is.exec(within());
      if (!m) return s;
      const flat = x => tidyPick(x);
      out += `[${m[1] && m[1] !== '|' ? (m[1] === '*|' ? m[1] : flat(m[1].slice(0, -1)) + '|') : ''}${small(flat(m[2]))}${m[3] ? m[3] + quoted(/^["']/.test(m[4]) ? unquoted(m[4]) : m[4].replace(/\\(.)/g, '$1')) + (m[5] ? ' ' + m[5].toLowerCase() : '') : ''}]`;
      continue;
    }
    if (c === ':') {
      const two = s[i + 1] === ':'; i += two ? 2 : 1;
      const k = name()?.toLowerCase(); if (!k) return s;
      out += (two || /^(before|after|first-line|first-letter)$/.test(k) ? '::' : ':') + k;
      if (s[i] === '(') {
        i++; const x = within().trim(), nth = /^nth-/.test(k) && nthText(x);
        out += `(${nth ? nth[0] + (nth[1] ? ' of ' + tidyPick(nth[1], named) : '') : PICKERS.has(k) ? tidyPick(k === 'is' || k === 'where' ? pardoned(x, out) : x, named) : x.replace(/\s*,\s*/g, ', ')})`;
      }
      continue;
    }
    // A name of an element or `*`, with a space before it or not.
    const one = () => s[i] === '*' ? (i++, '*') : name();
    let space = null, k = s[i] === '|' ? '' : one();
    if (k === null) return s;
    if (s[i] === '|' && s[i + 1] !== '|') { space = k; i++; k = one(); if (k === null) return s; }
    const before = space === null || (space === '*' && !named) || space === named ? '' : space + '|';
    if (k !== '*' || before || i >= s.length || /[\s,>+~|)]/.test(s[i]) || s.startsWith(':host', i)) out += before + small(k);
   
  }
  return out.trim();
}
const quoted = s => '"' + String(s).replace(/["\\]/g, '\\$&') + '"', unquoted = s => /^(["']).*\1$/s.test(s = s.trim()) ? s.slice(1, -1).replace(/\\(.)/g, '$1') : s;
const readRule = r => { if (r[WAIT]) return r; if (r[OF] === undefined) refuse('that is no rule of a sheet'); r[WAIT] = true; const [head, ...items] = n.ruleParts(r[OF]); r[MAKES] = head; r[LISTS] = []; const group = r instanceof CSSGroupingRule, bare = group && takesBare(r); items.forEach((t, k) => { const own = t.slice(1); if (t[0] === 'r') { if (!(bare ? BARRED : /^@(import|namespace|charset)\b/i).test(own)) r[LISTS].push(ruleFrom(own, r[SPACED], r)); } else if (k === 0 && (!group || r instanceof CSSStyleRule || r instanceof CSSPageRule)) r[STOP] = own; else if (bare) r[LISTS].push(bareRule(own, r[SPACED], r)); }); return r; };
// What cannot stand in a rule for elements.
const BARRED = /^@(?!(media|supports|container|layer|scope|starting-style)\b)/i;
// Whether declarations may stand in a rule by themselves.
const takesBare = r => { for (let x = r; x; x = x[QUIET]) if (x instanceof CSSStyleRule || x instanceof CSSScopeRule) return true; return false; };
function bareRule(own, sheet, up) { const d = ruleOf(CSSNestedDeclarations, own, sheet, up); d[WAIT] = true; d[MAKES] = ''; d[LISTS] = []; d[STOP] = own; return d; }
// A block such as `@media` holds declarations only where there is an element they are for.
const isGroup = r => r instanceof CSSGroupingRule && !(r instanceof CSSStyleRule || r instanceof CSSPageRule);
// Rules with a name nobody knows are none, nor are those for a pseudo-element that is not there.
const isKnown = r => r.constructor !== CSSRule ? r.constructor !== CSSStyleRule || r[QUIET] || !r[OF].includes('::') || n.picks(readRule(r)[MAKES].replace(/(^|[\s>+~(,])(?:[\w-]+|\*)?\|(?=[\w*])/g, '$1')) : /^(?:\s|\/\*[\s\S]*?\*\/)*@(view-transition|function|color-profile|navigation|layer|-webkit-[\w-]+|custom-media)\b/i.test(r[OF]);
function ruleOf(C, text, sheet, up) { const r = make(C.prototype); r[OF] = text; r[SPACED] = sheet; r[QUIET] = up; return r; }
// Something in a rule changed: it and all around it are written anew.
function touched(r) { for (let x = r; x; x = x[QUIET]) { readRule(x); x[OF] = null; } if (r[SPACED]) write(r[SPACED]); }
// The element that carries what a rule declares; `n` calls `ruleChanged` when that is written to.
function carrier(r) { if (!r[IN]) { readRule(r); const free = r instanceof CSSFontFaceRule || r instanceof CSSPageRule, at = r[IN] = n.element(free ? 'cssface' : 'cssrule', 0); if (r[STOP]) styleOf(at).cssText = r[STOP]; at[MAKES] = r; } return r[IN]; }
const ruleChanged = at => { if (at[MAKES]) touched(at[MAKES]); };
const inner = r => r[IN] ? n.styleText(styleOf(r[IN])) : r[STOP] ? styleOf(carrier(r)).cssText : '';
// A sheet that was brought in and then changed stands in the page itself from there on, and so do those after it.
const written = r => r instanceof CSSImportRule && r[SPACED]?.[NOW] && r.styleSheet ? broughtIn(r) : r[OF] ?? r.cssText;
function broughtIn(r) {
  const m = r.media.mediaText, l = r.layerName; let s = seenFrom(sourceOf(r[IN]), r[IN][HEARS][1]);
  if (l !== null) s = `@layer ${l} {\n${s}\n}`;
  return m ? `@media ${m} {\n${s}\n}` : s;
}
const inBlock = list => list.map(x => x.cssText).filter(s => s).map(s => '\n  ' + s).join('') + '\n';
const headless = r => readRule(r)[MAKES].replace(/^@[\w-]+\s*/, '');

class CSSRule {
  constructor() { refuse('Illegal constructor'); }
  get type() { return KIND_OF.get(this.constructor) ?? 0; }
  get cssText() { return spacedOut(this[OF]); }
  set cssText(v) {}
  get parentStyleSheet() { return this[SPACED] ?? null; }
  get parentRule() { return this[QUIET] ?? null; }
}
steady(CSSRule, 'STYLE_RULE CHARSET_RULE IMPORT_RULE MEDIA_RULE FONT_FACE_RULE PAGE_RULE KEYFRAMES_RULE KEYFRAME_RULE MARGIN_RULE NAMESPACE_RULE COUNTER_STYLE_RULE SUPPORTS_RULE', 1);
steady(CSSRule, 'FONT_FEATURE_VALUES_RULE', 14);
const CSSRuleList = long(class CSSRuleList { constructor() { refuse('Illegal constructor'); } item(k) { return this[k >>> 0] ?? null; } });
CSSRuleList.prototype[Symbol.iterator] = Array.prototype[Symbol.iterator];
const rulesOf = x => { const all = x[FACE] || (x[FACE] = make(null)); return all.rules ??= n.list(() => x instanceof CSSStyleSheet ? listIn(x) : readRule(x)[LISTS], CSSRuleList.prototype); };
const ORDER = x => x instanceof CSSImportRule ? 1 : x instanceof CSSNamespaceRule ? 2 : x instanceof CSSLayerStatementRule ? 0 : 3;
function putRule(x, list, text, at, sheet, up) {
  text = noNull(text); at = at >>> 0;
  if (at > list.length) bad('there are not that many rules', 'IndexSizeError');
  if (up && takesBare(up)) {
    if (/^\s*@/.test(text) && BARRED.test(text.trim())) bad('that cannot stand in a rule for elements', 'HierarchyRequestError');
    if (!/[{}@]/.test(text)) { const d = bareRule(text, sheet, up); if (d.cssText) { list.splice(at, 0, d); return at; } }
  }
  const found = n.rules(text, !!up);
  if (found.length !== 1 || !/[{;]|^@(import|namespace|layer|charset)/i.test(found[0])) bad(`\`${text}\` is not one rule`, 'SyntaxError');
  const r = ruleFrom(found[0], sheet, up), o = ORDER(r);
  if (r instanceof CSSStyleRule) readRule(r), goodPick(r[MAKES], !!up);
  // A name before a `|` has to be one that the sheet has made known.
  if (r instanceof CSSStyleRule && sheet) for (const m of r[MAKES].replace(/\[[^\]]*\]|"[^"]*"|'[^']*'/g, '').matchAll(/([\w-]+)\|(?!\|)/g)) if (!listIn(sheet).some(z => z instanceof CSSNamespaceRule && z.prefix === m[1])) bad(`nothing in the sheet says what \`${m[1]}|\` is`, 'SyntaxError');
  if (r instanceof CSSPositionTryRule && !/^--(\\.|[^\s,\\])+$/.test(r.name)) bad('`@position-try` needs one name', 'SyntaxError');
  if (up && (o === 1 || o === 2)) bad('that cannot stand in another rule', 'HierarchyRequestError');
  if (!up && o === 1 && isMade(sheet)) bad('a sheet that was made here can have no `@import`', 'SyntaxError');
  // A rule like any other can stand where one stands already, or at the end.
  if (!up && !(o === 3 && (at === list.length || ORDER(list[at]) === 3)) && ((o === 1 || o === 2 || o === 3) && list.slice(at).some(z => ORDER(z) !== 0 && ORDER(z) < o) || (o === 1 || o === 2) && list.slice(0, at).some(z => ORDER(z) > o))) bad('the rule cannot stand here', 'HierarchyRequestError');
  if (o === 2 && list.some(z => ORDER(z) === 3 || ORDER(z) === 0)) bad('`@namespace` has to come before other rules', 'InvalidStateError');
  list.splice(at, 0, r);
  return at;
}
function dropRule(list, at) { at = at >>> 0; if (at >= list.length) bad('there is no such rule', 'IndexSizeError'); const [r] = list.splice(at, 1); loose(r); r[QUIET] = null; return r; }
// Out of its sheet, with all that is in it.
const loose = r => { r[SPACED] = null; for (const x of r[LISTS] ?? []) loose(x); };
const hasSpace = s => { if (s) for (const r of listIn(s)) { const kind = ORDER(r); if (kind === 3) break; if (kind === 2 && !r.prefix) return true; } return false; };
// The prefix that stands for the names without one, if it has one: it goes without saying.
const ownSpace = s => { if (!hasSpace(s)) return false; const l = listIn(s).filter(r => r instanceof CSSNamespaceRule), own = l.findLast(r => !r.prefix); return l.findLast(r => r.prefix && r.namespaceURI === own.namespaceURI)?.prefix ?? true; };
const goodPick = (s, inside) => { s = s.trim().replace(/(^|[\s>+~(,])(?:\*|[\w-]+)?\|(?=[\w*])/g, '$1'); if (!s) bad('a rule needs a selector', 'SyntaxError'); if (inside || s.includes('&')) s = s.split(',').map(x => x.trim().replace(/^[>~+]/, '* $&').replace(/&(?=[a-z])/gi, '').replace(/&/g, ':is(*)')).join(','); n.find(document, s); };

class CSSGroupingRule extends CSSRule {
  get cssRules() { return rulesOf(this); }
  insertRule(text, at = 0) { if (!arguments.length) refuse('`insertRule` takes a rule'); at = putRule(this, readRule(this)[LISTS], text, at, this[SPACED], this); touched(this); return at; }
  deleteRule(at) { if (!arguments.length) refuse('`deleteRule` takes a place'); dropRule(readRule(this)[LISTS], at); touched(this); }
  get cssText() { const l = readRule(this)[LISTS]; return `${spacedOut(this[MAKES])} {${inBlock(l)}}`; }
  set cssText(v) {}
}
// What is no character in a sheet stands there as one that is missing.
const noNull = s => String(s).toWellFormed().replace(/\0/g, '\ufffd');
// The selectors of a tidy list.
const picksIn = s => { const out = []; let from = 0, deep = 0, text = ''; for (let i = 0; i < s.length; i++) { const c = s[i]; if (c === '\\') i++; else if (text) { if (c === text) text = ''; } else if (c === '"') text = c; else if (c === '(' || c === '[') deep++; else if (c === ')' || c === ']') deep--; else if (c === ',' && !deep) { out.push(s.slice(from, i)); from = i + 2; } } return [...out, s.slice(from)]; };
// Whether what a rule stands in first is one for elements, not a scope.
const inStyle = r => { for (let x = r[QUIET]; x; x = x[QUIET]) { if (x instanceof CSSStyleRule) return true; if (x instanceof CSSScopeRule) return false; } return false; };
class CSSStyleRule extends CSSGroupingRule {
  get selectorText() { const s = tidyPick(readRule(this)[MAKES], ownSpace(this[SPACED])); return this[QUIET] && inStyle(this) ? picksIn(s).map(x => /&/.test(x) ? x : '& ' + x).join(', ') : s; }
  set selectorText(v) { v = noNull(v); try { goodPick(v, !!this[QUIET]); } catch (_) { return; } readRule(this)[MAKES] = v; touched(this); }
  get style() { return styleOf(carrier(this)); }
  set style(v) { this.style.cssText = v; }
  get cssText() { const own = inner(readRule(this)), l = this[LISTS]; return l.length ? `${this.selectorText} {${own ? '\n  ' + own : ''}${inBlock(l)}}` : own ? `${this.selectorText} { ${own} }` : `${this.selectorText} { }`; }
  set cssText(v) {}
}
class CSSNestedDeclarations extends CSSRule {
  get style() { return styleOf(carrier(this)); }
  set style(v) { this.style.cssText = v; }
  get cssText() { return inner(readRule(this)); }
  set cssText(v) {}
}
class CSSConditionRule extends CSSGroupingRule { get conditionText() { return spacedOut(headless(this)); } }
class CSSMediaRule extends CSSConditionRule {
  get media() { const all = this[FACE] || (this[FACE] = make(null)); return all.media ??= mediaOf(() => headless(this), v => { this[MAKES] = `@media ${v}`; touched(this); }); }
  set media(v) { this.media.mediaText = v; }
  get matches() { return n.media(this.media.mediaText); }
  get conditionText() { return this.media.mediaText; }
  get cssText() { const l = readRule(this)[LISTS]; return `@media ${this.conditionText} {${inBlock(l)}}`; }
  set cssText(v) {}
}
class CSSSupportsRule extends CSSConditionRule { get matches() { return n.supports(this.conditionText); } }
const parted = s => { const out = ['']; let deep = 0, q = ''; for (const c of s) { if (q) { if (c === q) q = ''; } else if (c === '"' || c === "'") q = c; else if (c === '(') deep++; else if (c === ')') deep--; if (c === ',' && !deep && !q) out.push(''); else out[out.length - 1] += c; } return out.map(x => x.trim()); };
const calledIn = s => /^(?!(?:not|and|or|none)(?![\w-]))((?:--|-?[a-z_\u0080-\uffff])[\w\u0080-\uffff-]*)(?![\w-]|\()/i.exec(s)?.[1] ?? '';
// A condition as browsers say it: names small, one space on either side of a sign and after a colon.
const askedIn = s => s.replace(/"[^"]*"|'[^']*'|(--[\w-]+)|([a-z][\w-]*)(?=\s*\()|\(\s*([a-z-]+)(?=\s*[:<>=)])/gi, (m, own, f, k) => own || /^["']/.test(m) ? m : m.toLowerCase()).replace(/\(\s+/g, '(').replace(/\s+\)/g, ')').replace(/\s*(<=|>=|<|>|=)\s*/g, ' $1 ').replace(/(\(\s*[\w-]+)\s*:\s*/g, '$1: ').replace(/: \)/g, ':)');
class CSSContainerRule extends CSSConditionRule {
  get conditions() { return Object.freeze(parted(spacedOut(headless(this))).map(x => { const name = calledIn(x); return Object.freeze({ name, query: askedIn(x.slice(name.length).trim()) }); })); }
  get conditionText() { return this.conditions.map(x => `${x.name} ${x.query}`.trim()).join(', '); }
  get containerName() { const all = this.conditions; return all.length === 1 ? all[0].name : ''; }
  get containerQuery() { const all = this.conditions; return all.length === 1 ? all[0].query : ''; }
  get cssText() { return `@container ${this.conditionText} {${inBlock(readRule(this)[LISTS])}}`; }
  set cssText(v) {}
}
class CSSLayerBlockRule extends CSSGroupingRule { get name() { return headless(this).trim(); } }
class CSSLayerStatementRule extends CSSRule { get nameList() { return Object.freeze(headless(this).split(',').map(s => s.trim())); } get cssText() { return `@layer ${this.nameList.join(', ')};`; } set cssText(v) {} }
class CSSScopeRule extends CSSGroupingRule {
  get start() { const m = /^\(((?:[^()]|\([^()]*\))*)\)/.exec(headless(this)); return m ? tidyPick(m[1]) : null; }
  get end() { const m = /\bto\s*\(((?:[^()]|\([^()]*\))*)\)\s*$/i.exec(headless(this)); return m ? tidyPick(m[1]) : null; }
  get cssText() { const { start, end } = this; return `@scope${start === null ? '' : ` (${start})`}${end === null ? '' : ` to (${end})`} {${inBlock(readRule(this)[LISTS])}}`; }
  set cssText(v) {}
}
class CSSStartingStyleRule extends CSSGroupingRule {}
// `layer` behind an address, or `layer(a.b)`. With anything else in the brackets it is part of a condition nobody knows.
const SUPPORTED = /^\s*supports\(((?:[^()]|\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\))*)\)/i;
const LAYERED = /^\s*layer(?:\((\s*-?[a-z_\u0080-\uffff][\w\u0080-\uffff-]*(?:\.-?[a-z_\u0080-\uffff][\w\u0080-\uffff-]*)*\s*)\)|(?![\w(-]))/i;
class CSSImportRule extends CSSRule {
  get href() { const m = /^(?:url\(\s*)?(?:"((?:\\.|[^"\\])*)"|'((?:\\.|[^'\\])*)'|([^\s)]*))/i.exec(headless(this)); return m[1] ?? m[2] ?? m[3]; }
  get styleSheet() {
    if (this[IN]) return this[IN];
    if (!this[SPACED]) return null;
    const cond = this.supportsText;
    if (cond !== null && !n.supports(cond)) return null;
    // One that brings in itself is left out there.
    const [from, up] = baseOf(this[SPACED]), got = n.importedText(from, this.href);
    if (!got || up.includes(got[1])) return null;
    const s = sheetWith(null);
    s[HEARS] = [this, /^data:/i.test(got[1]) ? from : got[1]]; s[MAKES] = got[0]; s[FACE].media = this.media;
    return this[IN] = s;
  }
  get layerName() { const m = LAYERED.exec(this[HEARS]()); return m ? (m[1] ?? '').trim() : null; }
  get supportsText() { const m = SUPPORTED.exec(this[HEARS]().replace(LAYERED, '')); return m ? m[1].trim() : null; }
  get media() { const all = this[FACE] || (this[FACE] = make(null)); return all.media ??= mediaOf(() => this[HEARS]().replace(LAYERED, '').replace(SUPPORTED, ''), v => { const l = this.layerName, s = this.supportsText; this[MAKES] = `@import url(${quoted(this.href)})${l === null ? '' : l ? ` layer(${l})` : ' layer'}${s === null ? '' : ` supports(${s})`} ${v}`; touched(this); }); }
  set media(v) { this.media.mediaText = v; }
  // What stands behind the address.
  [HEARS]() { return headless(this).replace(/^(?:url\(\s*(?:"[^"]*"|'[^']*'|[^)]*)\s*\)|"[^"]*"|'[^']*')/i, ''); }
  get cssText() { const l = this.layerName, s = this.supportsText, m = this.media.mediaText; return `@import url(${quoted(this.href)})${l === null ? '' : l ? ` layer(${l})` : ' layer'}${s === null ? '' : ` supports(${s})`}${m ? ' ' + m : ''};`; }
  set cssText(v) {}
}
class CSSNamespaceRule extends CSSRule {
  get prefix() { const m = /^([\w-]+)\s+(?=url\(|["'])/i.exec(headless(this)); return m ? m[1] : ''; }
  get namespaceURI() { return unquoted(headless(this).slice(this.prefix.length).trim().replace(/^url\(\s*|\s*\)$/gi, '')); }
  get cssText() { return `@namespace ${this.prefix ? this.prefix + ' ' : ''}url(${quoted(this.namespaceURI)});`; }
  set cssText(v) {}
}
class CSSFontFaceRule extends CSSRule { get style() { return styleOf(carrier(this)); } get cssText() { const own = inner(readRule(this)); return own ? `@font-face { ${own} }` : '@font-face { }'; } set cssText(v) {} }
class CSSPageRule extends CSSGroupingRule { get style() { return styleOf(carrier(this)); } set style(v) { this.style.cssText = v; } get selectorText() { return headless(this).trim(); } set selectorText(v) { readRule(this)[MAKES] = `@page ${v}`; touched(this); } get cssText() { const own = inner(readRule(this)), s = this.selectorText; return `@page ${s ? s + ' ' : ''}{ ${own ? own + ' ' : ''}}`; } set cssText(v) {} }
const KEPT = hidden('kept');
class CSSPositionTryDescriptors extends CSSStyleDeclaration {}
const TRIED = /^(inset|margin|(min-|max-)?(width|height|inline-size|block-size)|top|right|bottom|left|align-self|justify-self|place-self|position-anchor|position-area)(-|$)/;
class CSSPositionTryRule extends CSSRule {
  get name() { return headless(this).trim(); }
  get style() { if (!this[KEPT]) { const s = this[KEPT] = styleOf(carrier(this)); Object.setPrototypeOf(s, CSSPositionTryDescriptors.prototype); for (const k of [...s]) if (!TRIED.test(k)) s.removeProperty(k); } return this[KEPT]; }
  set style(v) { this.style.cssText = v; }
  get cssText() { readRule(this); const own = this[STOP] || this[IN] ? n.styleText(this.style) : ''; return `@position-try ${this.name} { ${own ? own + ' ' : ''}}`; }
  set cssText(v) {}
}
class CSSKeyframeRule extends CSSRule {
  get keyText() { return keysIn(readRule(this)[MAKES]) ?? this[MAKES].trim(); }
  set keyText(v) { const k = keysIn(String(v)); if (k === null) bad(`\`${v}\` is no place in an animation`, 'SyntaxError'); readRule(this)[MAKES] = k; touched(this); }
  get style() { return styleOf(carrier(this)); }
  set style(v) { this.style.cssText = v; }
  get cssText() { const own = inner(readRule(this)); return `${this.keyText} { ${own ? own + ' ' : ''}}`; }
  set cssText(v) {}
}
const keysIn = s => { const out = s.split(',').map(x => { x = x.trim().toLowerCase(); if (x === 'from') return '0%'; if (x === 'to') return '100%'; const m = /^\+?(\d*\.?\d+(?:e[-+]?\d+)?)%$/.exec(x); return m && +m[1] <= 100 ? +m[1] + '%' : null; }); return out.includes(null) ? null : out.join(', '); };
class CSSKeyframesRule extends CSSRule {
  get name() { return unquoted(headless(this)); }
  set name(v) { readRule(this)[MAKES] = `@keyframes ${/^-?[a-z_][\w-]*$/i.test(v = String(v)) ? v : quoted(v)}`; touched(this); }
  get cssRules() { return rulesOf(this); }
  get length() { return readRule(this)[LISTS].length; }
  [Symbol.iterator]() { return readRule(this)[LISTS][Symbol.iterator](); }
  appendRule(text) { const l = n.rules(String(text), 2); if (l.length !== 1) return; const r = ruleOf(CSSKeyframeRule, l[0], this[SPACED], this); if (keysIn(readRule(r)[MAKES]) === null) return; readRule(this)[LISTS].push(r); touched(this); }
  findRule(key) { key = keysIn(String(key)); return key === null ? null : readRule(this)[LISTS].findLast(r => r.keyText === key) ?? null; }
  deleteRule(key) { const r = this.findRule(key); if (r) { dropRule(this[LISTS], this[LISTS].indexOf(r)); touched(this); } }
  get cssText() { const l = readRule(this)[LISTS]; return `${spacedOut(this[MAKES])} { ${l.map(r => '\n  ' + r.cssText).join('')}\n}`; }
  set cssText(v) {}
}
for (let i = 0; i < 40; i++) define(CSSKeyframesRule.prototype, i, { get() { return readRule(this)[LISTS][i]; }, configurable: true });
const said = (r, k) => { const m = new RegExp(`(?:^|;)\\s*${k}\\s*:([^;]*)`, 'i').exec(readRule(r)[STOP] ?? ''); return m ? m[1].trim() : ''; };
class CSSPropertyRule extends CSSRule { get name() { return headless(this).trim(); } get syntax() { const s = said(this, 'syntax'), t = /^['"]/.test(s) ? unquoted(s) : ''; return n.typed(t, undefined) ? t : '*'; } get inherits() { return said(this, 'inherits') !== 'false'; } get initialValue() { return said(this, 'initial-value') || null; } }
const COUNTED = ['system', 'symbols', 'additive-symbols', 'negative', 'prefix', 'suffix', 'range', 'pad', 'speak-as', 'fallback'];
// What the descriptors of a style for numbers say, those that are valid.
const countedIn = r => { const o = {}; for (const one of n.ruleParts(`x{${readRule(r)[STOP] ?? ''}}`).slice(1).join('').slice(1).split(/;(?=(?:[^'"]|'[^']*'|"[^"]*")*$)/)) { const at = one.indexOf(':'), k = one.slice(0, at).trim().toLowerCase(), v = COUNTED.includes(k) && n.countingSays(k, one.slice(at + 1).trim()); if (v) o[k] = v; } return o; };
class CSSCounterStyleRule extends CSSRule {
  get name() { return namedPlainly(headless(this).trim()); }
  set name(v) { v = String(v); if (!n.countingSays('fallback', v) || /^(decimal|disc|square|circle|disclosure-(open|closed))$/i.test(v)) return; readRule(this)[MAKES] = `@counter-style ${v}`; touched(this); }
  get cssText() { const o = countedIn(this); return `@counter-style ${headless(this).trim()} { ${COUNTED.map(k => o[k] ? `${k}: ${o[k]}; ` : '').join('')}}`; }
  set cssText(v) {}
}
for (const k of COUNTED) define(CSSCounterStyleRule.prototype, k.replace(/-(.)/g, (m, c) => c.toUpperCase()), {
  get() { return countedIn(this)[k] ?? ''; },
  set(v) {
    const o = countedIn(this), kind = s => (s ?? 'symbolic').split(' ')[0], own = kind(o.system); v = n.countingSays(k, String(v));
    if (!v) return;
    // Another way of counting can't be set, and neither can too few symbols, or any for a style that takes over another one.
    if (k === 'system' && kind(v) !== own || k === 'symbols' && (own === 'extends' || /^(alphabetic|numeric)$/.test(own) && !/\S\s+\S/.test(v)) || k === 'additive-symbols' && own === 'extends') return;
    o[k] = v; readRule(this)[STOP] = Object.entries(o).map(([k, v]) => `${k}: ${v}`).join('; '); touched(this);
  }, enumerable: true, configurable: true });
class CSSFontFeatureValuesRule extends CSSRule { get fontFamily() { return headless(this).trim(); } set fontFamily(v) { readRule(this)[MAKES] = `@font-feature-values ${v}`; touched(this); } }
// Nothing in it can be set. Its name is one that the page made up, with escapes only in the text.
const namedPlainly = s => s.replace(/\\(?:([\da-f]{1,6})\s?|(.))/gi, (m, h, c) => c ?? String.fromCodePoint(parseInt(h, 16) || 0xFFFD));
class CSSFontPaletteValuesRule extends CSSRule {
  get name() { return namedPlainly(headless(this).trim()); }
  get cssText() { const l = n.paletteSays(readRule(this)[STOP] ?? ''); return `@font-palette-values ${headless(this).trim()} { ${['font-family', 'base-palette', 'override-colors'].map((k, i) => l[i] && `${k}: ${l[i]}; `).join('')}}`; }
  set cssText(v) {}
}
['fontFamily', 'basePalette', 'overrideColors'].forEach((k, i) => define(CSSFontPaletteValuesRule.prototype, k, { get() { return n.paletteSays(readRule(this)[STOP] ?? '')[i]; }, enumerable: true, configurable: true }));
const KIND_OF = new Map([[CSSStyleRule, 1], [CSSImportRule, 3], [CSSMediaRule, 4], [CSSFontFaceRule, 5], [CSSPageRule, 6], [CSSKeyframesRule, 7], [CSSKeyframeRule, 8], [CSSNamespaceRule, 10], [CSSCounterStyleRule, 11], [CSSSupportsRule, 12], [CSSFontFeatureValuesRule, 14]]);
const RULES = { media: CSSMediaRule, supports: CSSSupportsRule, container: CSSContainerRule, scope: CSSScopeRule, 'starting-style': CSSStartingStyleRule, import: CSSImportRule, namespace: CSSNamespaceRule, 'font-face': CSSFontFaceRule, page: CSSPageRule, keyframes: CSSKeyframesRule, '-webkit-keyframes': CSSKeyframesRule, property: CSSPropertyRule, 'counter-style': CSSCounterStyleRule, 'position-try': CSSPositionTryRule, 'font-feature-values': CSSFontFeatureValuesRule, 'font-palette-values': CSSFontPaletteValuesRule };
function ruleFrom(text, sheet, up) {
  if (up instanceof CSSKeyframesRule) return ruleOf(CSSKeyframeRule, text, sheet, up);
  const m = /^(?:\s|\/\*[\s\S]*?\*\/)*@([\w-]+)/.exec(text), name = m && m[1].toLowerCase();
  return ruleOf(!m ? CSSStyleRule : name === 'layer' ? (text.includes('{') ? CSSLayerBlockRule : CSSLayerStatementRule) : RULES[name] ?? CSSRule, text, sheet, up);
}

// Media conditions one by one. `from` gives the text there is and `to` takes a new one.
const queriesIn = s => n.queries(spacedOut(s));
class MediaList {
  constructor() { refuse('Illegal constructor'); }
  get mediaText() { return queriesIn(this[OF][0]()).join(', '); }
  set mediaText(v) { this[OF][1](queriesIn(v === null ? '' : String(v)).join(', ')); }
  get length() { return queriesIn(this[OF][0]()).length; }
  item(k) { return queriesIn(this[OF][0]())[k >>> 0] ?? null; }
  appendMedium(v) { if (!arguments.length) refuse('`appendMedium` takes a condition'); const l = queriesIn(this[OF][0]()), [one] = queriesIn(String(v)); if (one && !l.includes(one)) this[OF][1]([...l, one].join(', ')); }
  deleteMedium(v) { if (!arguments.length) refuse('`deleteMedium` takes a condition'); const l = queriesIn(this[OF][0]()), [one] = queriesIn(String(v)); if (!l.includes(one)) bad(`there is no \`${v}\``, 'NotFoundError'); this[OF][1](l.filter(x => x !== one).join(', ')); }
  toString() { return this.mediaText; }
  [Symbol.iterator]() { return queriesIn(this[OF][0]()).values(); }
}
for (let i = 0; i < 20; i++) define(MediaList.prototype, i, { get() { return this.item(i) ?? undefined; }, configurable: true });
const mediaOf = (from, to) => { const m = make(MediaList.prototype); m[OF] = [from, to]; return m; };

class StyleSheet {
  constructor() { refuse('Illegal constructor'); }
  get type() { return 'text/css'; }
  get ownerNode() { const at = this[OF]; return at && n.here(at) && sheets.get(at) === this ? at : null; }
  get href() { return this[HEARS] ? address(this[HEARS][1]) ?? this[HEARS][1] : this[OF]?.localName === 'link' ? this[OF].href : null; }
  get title() { return this[OF]?.getAttribute('title') || null; }
  get parentStyleSheet() { return this[HEARS]?.[0][SPACED] ?? null; }
  get media() { return this[FACE].media; }
  set media(v) { this.media.mediaText = v; }
  get disabled() { return this[WAIT]; }
  set disabled(v) { v = !!v; if (v !== this[WAIT]) { this[WAIT] = v; write(this); } }
}
const listIn = s => { if (!s[LISTS]) s[LISTS] = inPlace(n.rules(s[MAKES] ??= n.sheetText(s[OF])), s); return s[LISTS]; };
// Without those that have nothing to say or come too late.
function inPlace(all, s) {
  let late = 0;
  return all.map(t => ruleFrom(t, s, null)).filter(r => {
    const o = ORDER(r);
    if ((o === 1 || o === 2) && (late > o || !(o === 1 ? /^(url\(|["'])/i : /^([\w-]+\s+)?(url\((?:"[^"]*"|'[^']*'|[^)]*)\)|"[^"]*"|'[^']*')\s*$/i).test(headless(r)))) return false;
    late = Math.max(late, o);
    return isKnown(r);
  });
}
// The name of the file a sheet is from, as the page would say it, and those of all that brought it in.
function baseOf(s) { const up = []; for (let x = s; x?.[HEARS]; x = x[HEARS][0][SPACED]) up.push(x[HEARS][1]); return [s[HEARS] ? s[HEARS][1] : s[OF]?.localName === 'link' ? s[OF].getAttribute('href') ?? '' : '', up]; }
const isMade = s => !s[OF] && !s[HEARS];
class CSSStyleSheet extends StyleSheet {
  constructor(o) { opts(o); return sheetWith(null, o); }
  get ownerRule() { const r = this[HEARS]?.[0]; return r && r[SPACED] ? r : null; }
  get cssRules() { return rulesOf(this); }
  get rules() { return this.cssRules; }
  insertRule(text, at = 0) { if (!arguments.length) refuse('`insertRule` takes a rule'); at = putRule(this, listIn(this), text, at, this, null); write(this); return at; }
  deleteRule(at) {
    if (!arguments.length) refuse('`deleteRule` takes a place');
    const l = listIn(this), r = l[at >>> 0];
    if (r instanceof CSSNamespaceRule && l.some(x => ORDER(x) === 3 || ORDER(x) === 0)) bad('other rules go by this one', 'InvalidStateError');
    dropRule(l, at); write(this);
  }
  addRule(sel = 'undefined', body = 'undefined', at) { this.insertRule(`${sel} { ${body} }`, at ?? listIn(this).length); return -1; }
  removeRule(at = 0) { this.deleteRule(at); }
  replaceSync(text) {
    if (!isMade(this)) bad('only sheets made by a script can be replaced', 'NotAllowedError');
    text = String(text);
    for (const r of this[LISTS] ?? []) loose(r);
    this[LISTS] = n.rules(text).filter(t => !/^(\s|\/\*[\s\S]*?\*\/)*@import/i.test(t) && /[{;]/.test(t)).map(t => ruleFrom(t, this, null)).filter(isKnown);
    write(this);
  }
  replace(text) { try { this.replaceSync(text); return Promise.resolve(this); } catch (e) { return Promise.reject(e); } }
}
function sheetWith(node, o) {
  const s = make(CSSStyleSheet.prototype);
  let media = o ? String(o.media instanceof MediaList ? o.media.mediaText : o.media ?? '') : '';
  s[OF] = node; s[MAKES] = node ? null : ''; s[LISTS] = null; s[IN] = []; s[WAIT] = !!o?.disabled; s[FACE] = make(null);
  s[FACE].media = node ? mediaOf(() => node.getAttribute('media') ?? '', v => { if (v !== (node.getAttribute('media') ?? '')) { const kept = s[LISTS]; node.setAttribute('media', v); s[LISTS] = kept; } }) : mediaOf(() => media, v => { media = v; write(s); });
  return s;
}

// What rules were put in goes where the page is styled from, once all are in.
const unwritten = new Set();
function write(sheet) { n.owe(); if (sheet[HEARS]) { const up = sheet[HEARS][0][SPACED]; sheet[NOW] ??= false; if (up) { up[NOW] = true; write(up); } return; } unwritten.add(sheet); }
const sourceOf = s => { const all = s[LISTS] ? s[LISTS].map(written).join('\n') : s[MAKES] ?? '', m = isMade(s) ? s.media.mediaText : ''; return s[WAIT] ? '' : m ? `@media ${m} {\n${all}\n}` : all; };
// `:invalid` goes by a mark, as only scripts can tell for a pattern.
const judge = top => { for (const r of top === document ? [top] : [top, ...n.shadesIn(top)]) for (const x of n.fieldsIn(r)) { const f = !(x.localName === 'button' && !x[WAIT]) && checks(x) && faultsOf(x); n.setBit(x, 1024, f && FAULTS.some(k => f[k])); n.setBit(x, 4096, true); } };
function markFaults() { if (n.wantsFaults()) judge(document); }
// Names of files in a sheet of its own are seen from there, and not from the page.
const seenFrom = (text, base) => text.replace(/url\(\s*(["']?)([^"')]*)\1\s*\)|(@import\s+)(["'])([^"']*)\4/gi, (m, q, a, imp, r, b) => { const at = (a ?? b).trim(); if (!at || at[0] === '#' || /^data:/i.test(at)) return m; const to = n.url(at, base); return to ? `${imp ?? ''}url("${to[8]}")` : m; });
function writeSheets() {
  markFaults();
  for (const s of unwritten) { const at = s[OF]; if (!at) { for (const r of s[IN]) putAdopted(r); continue; } if (sheets.get(at) === s && s[STOP] === keyOf(at)) n.setValue(at, at.localName === 'link' ? seenFrom(sourceOf(s), at.href) : sourceOf(s)); }
  unwritten.clear();
}
const adopted = new WeakMap(), adoptedFor = r => adopted.get(r) || (adopted.set(r, watchedList(r, [])), adopted.get(r));
function mayAdopt(r, s) { if (!(s instanceof CSSStyleSheet)) if (s !== null && typeof s === 'object' && 'replaceSync' in s) bad('a sheet can only be adopted by the page it was made in', 'NotAllowedError'); else refuse('`adoptedStyleSheets` takes sheets'); if (!isMade(s)) bad('only sheets made by a script can be adopted', 'NotAllowedError'); if (!s[IN].includes(r)) s[IN].push(r); return s; }
const watchedList = (r, list) => new Proxy(list, { set(t, k, v) { if (k !== 'length' && /^\d+$/.test(String(k))) mayAdopt(r, v); t[k] = v; putAdopted(r, t); return true; }, deleteProperty(t, k) { delete t[k]; putAdopted(r, t); return true; } });
function adopt(r, list) { list = [...list]; for (const s of list) mayAdopt(r, s); const now = adoptedFor(r); now.length = 0; if (list.length) now.push(...list); else putAdopted(r, list); }
// Properties that scripts gave a type stand as rules behind all sheets, as they go before `@property`.
const ownTyped = new Set(); let ownRules = '';
function registerOwn(o) {
  if (o === null || typeof o !== 'object' || o.name === undefined) refuse('`registerProperty` takes an object with a `name`');
  const name = String(o.name), syntax = o.syntax === undefined ? '*' : String(o.syntax), first = o.initialValue === undefined ? null : String(o.initialValue).replace(/\/\*[^]*?(\*\/|$)/g, ''), down = o.inherits === undefined || !!o.inherits;
  if (!/^--./s.test(name)) bad(`\`${name}\` does not begin with \`--\``, 'SyntaxError');
  if (ownTyped.has(name)) bad(`\`${name}\` has a type already`, 'InvalidModificationError');
  if (!n.typed(syntax, first === null ? undefined : first)) bad(`\`${first}\` and \`${syntax}\` do not go together`, 'SyntaxError');
  ownTyped.add(name);
  ownRules += `\n@property ${CSS.escape(name)}{syntax:"${syntax.replace(/["\\\n]/g, c => '\\' + c.charCodeAt(0).toString(16) + ' ')}";inherits:${down}${first === null ? '' : `;initial-value:${first}`}}`;
  putAdopted(document);
}
function putAdopted(r, list = adoptedFor(r)) { n.adopt(r, ...[...list].filter(Boolean).map(sourceOf), r === document ? madeFaces() + ownRules : ''); }
const sheets = new WeakMap();
// The sheet of a `<style>` or `<link>`: a new one when its text is another.
// Whether something it brings in is still on its way.
// `@import` stands before all other rules, so most sheets need not be taken apart for this.
const LACKS_IMPORT = Symbol();
// Whether the file of something it brings in is lost.
const lacksImport = s => !s[LACKS_IMPORT] && listIn(s).some(r => ORDER(r) === 1 && n.importedText(baseOf(s)[0], r.href) == null);
function waitsIn(s, depth = 0) {
  if (depth > 7) return false;
  if (!s[LISTS]) { if (s[LACKS_IMPORT]) return false; const text = s[MAKES] ?? n.sheetText(s[OF]); if (text && !/@import/i.test(text)) { s[LACKS_IMPORT] = true; return false; } }
  for (const r of listIn(s)) {
    const kind = ORDER(r);
    if (kind === 3) return false;
    if (kind === 1 && (n.waitsFor(baseOf(s)[0], r.href) || (r.styleSheet && waitsIn(r.styleSheet, depth + 1)))) return true;
  }
  return false;
}
const keyOf = at => at.localName === 'style' ? at.textContent : at.getAttribute('href');
// The text is only looked at again when something changed on the page since, as scripts that read all rules ask for a sheet at every one of them.
const checkedAt = new WeakMap();
function sheetOf(at) {
  const now = n.seen(); let s = sheets.get(at);
  if (s && checkedAt.get(at) === now) return s;
  const key = keyOf(at);
  if (!s || s[STOP] !== key) { s = sheetWith(at); s[STOP] = key; if (at.localName === 'style') s[MAKES] = key; sheets.set(at, s); }
  checkedAt.set(at, now); return s;
}
const StyleSheetList = long(class StyleSheetList { constructor() { refuse('Illegal constructor'); } item(k) { return this[k >>> 0] ?? null; } });
StyleSheetList.prototype[Symbol.iterator] = Array.prototype[Symbol.iterator];
const sheetsIn = r => { const all = r[LISTS] || (r[LISTS] = make(null)); return all.sheets ??= n.list(() => n.find(r, 'style, link[rel~=stylesheet i]').map(x => x.sheet).filter(Boolean), StyleSheetList.prototype); };
for (const C of [CSSRule, CSSRuleList, CSSStyleSheet, StyleSheet, StyleSheetList, MediaList, CSSStyleRule, CSSGroupingRule, CSSKeyframeRule, CSSKeyframesRule]) listed(C);
const sheetClasses = { CSSRule, CSSRuleList, CSSGroupingRule, CSSStyleRule, CSSNestedDeclarations, CSSConditionRule, CSSMediaRule, CSSSupportsRule, CSSContainerRule, CSSLayerBlockRule, CSSLayerStatementRule, CSSScopeRule, CSSStartingStyleRule, CSSImportRule, CSSNamespaceRule, CSSFontFaceRule, CSSPageRule, CSSKeyframeRule, CSSKeyframesRule, CSSPropertyRule, CSSCounterStyleRule, CSSPositionTryRule, CSSPositionTryDescriptors, CSSFontFeatureValuesRule, MediaList, StyleSheet, CSSStyleSheet, StyleSheetList, CSSFontPaletteValuesRule };

