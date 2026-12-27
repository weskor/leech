// Writes dom/77-names.js: the English names of languages, regions, scripts, money and calendars, as the ICU in Node has them, and those of regions and languages
// with two letters in the other languages `dom/76-intl.js` knows.
//   node bench/names.mjs > dom/77-names.js && sh bench/dom.sh
const L = 'abcdefghijklmnopqrstuvwxyz', two = [], three = [];
for (const a of L) for (const b of L) { two.push(a + b); for (const c of L) three.push(a + b + c); }
const names = (type, more) => { const d = new Intl.DisplayNames('en', { type, fallback: 'none', ...more }); return k => { try { return d.of(k); } catch { return undefined; } }; };
const big = x => x.toUpperCase(), digits = Array.from({ length: 1000 }, (_, i) => String(i).padStart(3, '0'));
const scripts = [...big(L)].flatMap(a => three.map(t => a + t));
const found = (of, keys) => keys.map(k => [k, of(k)]).filter(x => x[1]);
const langs = found(names('language'), [...two, ...three]), regions = found(names('region'), [...two.map(big), ...digits]), written = found(names('script'), scripts);
const other = (type, keys, a, b) => { const x = names(type, a), y = names(type, b); return keys.map(k => [k, x(k)]).filter(([k, v]) => v && v !== y(k)); };
// `Flemish` and the like: names of a language with a place or a script.
const places = langs.flatMap(([l]) => [...regions, ...written].map(([r]) => `${l}-${r}`)), standard = { languageDisplay: 'standard' };
const kinds = ('valencia fonipa fonupa fonxsamp fonkirsh fonnapa 1901 1996 1994 1606nict 1694acad 1959acad abl1943 ao1990 aranes arevela arevmda asante auvern baku1926 balanka barla basiceng bauddha biscayan biske bohoric boont bornholm cisaup colb1945 cornu creiss dajnko ekavsk emodeng gascon grclass grital ' +
  'hepburn heploc hognorsk hsistemo ijekavsk itihasa ivanchov jauer jyutping kkcor kociewie kscor laukika lemosin lengadoc lipaw luna1918 metelko monoton ndyuka nedis newfound nicard njiva nulik osojs oxendict pahawh2 pahawh3 pahawh4 pamaka peano petr1708 pinyin polyton posix provenc puter rigik rozaj rumgr ' +
  'scotland scouse simple solba spanglis surmiran sursilv sutsilv tarask uccor ucrcor ulster unifon vaidika valbadia vallader vivaraup wadegile xsistemo').split(' ');
const plain = names('language'), variants = kinds.map(k => [k, /\((.*)\)$/.exec(plain('en-' + k) ?? '')?.[1]]).filter(x => x[1] && x[1].toLowerCase() !== x[0]);
const text = (list, cut) => list.map(([k, v]) => { if (/[|\\`$]/.test(v) || !cut.exec(k + v) || cut.exec(k + v)[1] !== k) throw new Error(`${k} ${v}`); return k + v; }).join('|');
const spaced = list => list.map(([k, v]) => `${k} ${v}`).join('|');
const fields = 'era year quarter month weekOfYear weekday day dayPeriod hour minute second timeZoneName'.split(' ');
const parts = ['long', 'short', 'narrow'].map(style => { const of = names('dateTimeField', { style }); return fields.map(of).join('|'); });
// Those that are the same in English are left out.
const elsewhere = 'nl de fr es it pt'.split(' ').map(l => {
  const other = (type, keys) => { const of = new Intl.DisplayNames(l, { type, fallback: 'none' }), en = names(type); return keys.map(k => [k, of.of(k)]).filter(([k, v]) => v && v !== en(k)).map(([k, v]) => { if (/[|\\`$]/.test(v)) throw new Error(`${k} ${v}`); return k + v; }).join('|'); };
  return `    ${l}: { region: \`|${other('region', regions.map(x => x[0]).filter(k => k.length === 2))}|\`, language: \`|${other('language', langs.map(x => x[0]).filter(k => k.length === 2))}|\` },`;
});
// How long ago or from now, by language and style: a unit after `|`, with the forms for one and for more, ahead and ago, and the words from two before to two after.
const units = 'year quarter month week day hour minute second'.split(' ');
const spans = 'nl de fr es it pt'.split(' ').map(l => {
  const one = style => { const [f, near] = ['always', 'auto'].map(numeric => new Intl.RelativeTimeFormat(l, { style, numeric })); return units.map(u => {
    const open = v => f.formatToParts(v, u).map(p => p.type === 'literal' ? p.value : '#').join(''), word = v => { const p = near.formatToParts(v, u); return p.length === 1 ? p[0].value : ''; };
    return [...[1, 3, -1, -3].map(open), ...[-2, -1, 0, 1, 2].map(word)].join('~');
  }).join('|'); };
  const [long, short, narrow] = ['long', 'short', 'narrow'].map(one);
  if (/[\\`$]/.test(long + short + narrow)) throw new Error(l);
  return `    ${l}: { long: \`${long}\`, short: \`${short}\`${narrow === short ? '' : `, narrow: \`${narrow}\``} },`;
});
console.log(`// Made by bench/names.mjs from what ICU ${process.versions.icu} has in English. Don't edit.
// later: n
function namesInEnglish() {
  return {
    language: \`${text(langs, /^([a-z]{2,3})([^a-z][^]*)$/)}\`,
    briefLanguage: \`${text(other('language', langs.map(x => x[0]), { style: 'short' }, {}), /^([a-z]{2,3})(.*)$/)}\`,
    dialect: \`${spaced(other('language', places, {}, standard))}\`,
    briefDialect: \`${spaced(other('language', places, { style: 'short' }, { style: 'short', ...standard }).filter(([k, v]) => v !== plain(k)))}\`,
    variant: \`${spaced(variants)}\`,
    region: \`${spaced(regions)}\`,
    briefRegion: \`${spaced(other('region', regions.map(x => x[0]), { style: 'short' }, {}))}\`,
    script: \`${spaced(written)}\`,
    currency: \`${spaced(found(names('currency'), three.map(big)))}\`,
    calendar: \`${spaced(found(names('calendar'), [...Intl.supportedValuesOf('calendar'), 'islamicc', 'gregorian', 'ethiopic-amete-alem']))}\`,
    dateTimeField: { keys: '${fields.join(' ')}', long: \`${parts[0]}\`, short: \`${parts[1]}\`, narrow: \`${parts[2]}\` },
  };
}
// later: n
function namesElsewhere() {
  return {
${elsewhere.join('\n')}
  };
}
// later: n
function timesElsewhere() {
  return {
${spans.join('\n')}
  };
}`);
