// Writes dom/77-tongues.js: what `dom/76-intl.js` needs of the languages that came after the first seven, as the ICU in Node has them. Patterns are read off what it formats, and the
// functions in `76-intl.js` that put them together are run here: a table gets a row of its own only where they come to something else.
//   node bench/tongues.mjs > dom/77-tongues.js && sh bench/dom.sh
import { readFileSync } from 'node:fs';
const source = readFileSync(new URL('../dom/76-intl.js', import.meta.url), 'utf8');
const cut = source.slice(source.indexOf('// ── languages that came later ──'), source.indexOf('// ── as far as the maker reads ──'));
const { coded, tongueDay, tongueClock, tongueName } = new Function(`${cut}; return { coded, tongueDay, tongueClock, tongueName };`)();
const words = s => s.split(' ');
const US = /const US = \{.*?signs: '([^']*)'/.exec(source)[1], NARROW = /const NARROW = '([^']*)'/.exec(source)[1];
const signIn = (list, code) => { const s = words(list).find(w => w.startsWith(code)); return s && (s.slice(3) || code).replace(/~/g, '\u00a0').replace(/\^/g, '\u202f'); };
const squeezed = t => t.replace(/\u00a0/g, '~').replace(/\u202f/g, '^');

// Where Chromium 159 says something else than the ICU here.
const CHROMIUM = { 'ru-RU': { signs: { UAH: 'грн.' } }, 'uk-UA': { signs: { UAH: 'грн' } }, 'zh-TW': { space: true } };
// ICU here puts a thin space between a short date and a time, Chromium a plain one.
const plainGap = (over, x) => over.space ? x.replace(/\u2009/g, ' ') : x;

const TONGUES = { Sv: ['sv-SE', 'sv'], Da: ['da-DK', 'da'], Nb: ['nb-NO', 'n1'], Fi: ['fi-FI', 'sv'], Pl: ['pl-PL', 'pl'], Cs: ['cs-CZ', 'cs'], Sk: ['sk-SK', 'cs'], Hu: ['hu-HU', 'hu'], Ro: ['ro-RO', 'ro'], Tr: ['tr-TR', 'n1'], Uk: ['uk-UA', 'uk'],
  Ru: ['ru-RU', 'ru'], El: ['el-GR', 'n1'], Ja: ['ja-JP', 'ja'], Zh: ['zh-CN', 'ja'], Tw: ['zh-TW', 'ja'], Ko: ['ko-KR', 'ja'] };

const Z = 'UTC', at = (...a) => Date.UTC(...a);
const parts = (l, o, t) => new Intl.DateTimeFormat(l, { timeZone: Z, ...o }).formatToParts(t);
const text = (l, o, t) => new Intl.DateTimeFormat(l, { timeZone: Z, ...o }).format(t);
const moment = (t, cycle) => { const d = new Date(t), h = d.getUTCHours(); return { at: t, month: d.getUTCMonth(), day: d.getUTCDate(), weekday: d.getUTCDay(), year: d.getUTCFullYear(), hour: cycle === 'h11' ? h % 12 : cycle === 'h12' ? h % 12 || 12 : h, h, minute: d.getUTCMinutes(), second: d.getUTCSeconds() }; };
const DAYS = [...Array.from({ length: 12 }, (_, m) => at(2024, m, 7, 14, 7, 9)), ...Array.from({ length: 7 }, (_, k) => at(2024, 3, 7 + k, 14, 7, 9)), at(2024, 2, 5, 14, 7, 9), at(2023, 10, 23, 9, 45, 30), at(2009, 0, 1, 9, 5, 7)];
const TIMES = [...Array.from({ length: 24 }, (_, h) => at(2024, 2, 5, h, 7, 9)), at(2024, 2, 5, 0, 0, 0), at(2024, 2, 5, 12, 0, 0), at(2024, 2, 5, 9, 45, 30), at(2024, 2, 5, 23, 59, 59)];

// What a part is written as, by its code.
function written(L, code, t) {
  if (/^[NLnlOoQqEeCcFGab]$/.test(code)) return tongueName(L, code, { ...t, hour: t.h });
  const v = { y: t.year, yy: t.year % 100, M: t.month + 1, MM: t.month + 1, d: t.day, dd: t.day, H: t.hour, HH: t.hour, m: t.minute, mm: t.minute, s: t.second, ss: t.second }[code];
  return code.length === 2 ? String(v).padStart(2, '0') : String(v);
}
const render = (L, pattern, t) => coded(pattern).map(p => typeof p === 'string' ? p : p[2] === 't' ? '\0' : written(L, p[2], t)).join('');
// ICU's parts, with the name of the zone left open.
const meant = list => list.map(p => p.type === 'timeZoneName' ? '\0' : p.value).join('');

const KINDS = { month: { numeric: 'M MM', '2-digit': 'MM M', short: 'n l q M N L Q MM', long: 'N L Q M MM n l q', narrow: 'O o M' }, day: { numeric: 'd dd', '2-digit': 'dd d' }, year: { numeric: 'y yy', '2-digit': 'yy y' },
  weekday: { long: 'E C', short: 'e c E C', narrow: 'G F' }, hour: { numeric: 'H HH', '2-digit': 'HH H' }, minute: { numeric: 'm mm', '2-digit': 'mm m' }, second: { numeric: 's ss', '2-digit': 'ss s' } };
// The pattern that writes all of `samples` as ICU does.
function learn(L, l, o, samples, cycle) {
  const all = samples.map(t => parts(l, o, t)), first = all[0];
  if (all.some(x => x.length !== first.length)) throw new Error(`${l} ${JSON.stringify(o)}: parts come and go`);
  return first.map((p, k) => {
    if (p.type === 'literal') { if (all.some(x => x[k].value !== p.value)) throw new Error(`${l} ${JSON.stringify(o)}: a text that changes`); return p.value; }
    if (p.type === 'timeZoneName') return '{t}';
    if (p.type === 'dayPeriod') return o.timeStyle && L.bp ? '{b}' : '{a}';
    const list = words(KINDS[p.type][o[p.type] ?? (p.type === 'minute' || p.type === 'second' ? '2-digit' : p.type === 'month' ? (o.dateStyle === 'full' || o.dateStyle === 'long' ? 'long' : o.dateStyle === 'medium' ? 'short' : 'numeric') : p.type === 'weekday' ? 'long' : 'numeric')]);
    // Digits are a number, whatever width was asked for.
    if (p.type === 'month' && all.every(x => /^\d+$/.test(x[k].value))) list.sort((a, b) => /^M/.test(b) - /^M/.test(a));
    const code = list.find(c => samples.every((t, i) => written(L, c, moment(t, cycle)) === all[i][k].value));
    if (!code) throw new Error(`${l} ${JSON.stringify(o)}: no list has the ${p.type} \`${all.map(x => x[k].value)}\``);
    return `{${code}}`;
  }).join('');
}
const agrees = (L, l, o, pattern, samples, cycle) => samples.every(t => render(L, pattern, moment(t, cycle)) === meant(parts(l, o, t)));

function table(key) {
  const [l, family] = TONGUES[key], L = {}, over = CHROMIUM[l] ?? {};
  // Names.
  const named = (o, type, samples) => samples.map(t => parts(l, o, t).find(p => p.type === type).value).join('|');
  const months = DAYS.slice(0, 12), week = DAYS.slice(12, 19).sort((a, b) => new Date(a).getUTCDay() - new Date(b).getUTCDay()), full = { day: 'numeric', month: 'long', year: 'numeric' };
  L.N = named(full, 'month', months); L.L = named({ month: 'long' }, 'month', months); L.n = named({ ...full, month: 'short' }, 'month', months); L.l = named({ month: 'short' }, 'month', months);
  L.Q = named({ year: 'numeric', month: 'long' }, 'month', months); L.q = named({ year: 'numeric', month: 'short' }, 'month', months);
  L.O = named({ month: 'narrow' }, 'month', months); L.o = named({ ...full, month: 'narrow' }, 'month', months);
  L.E = named({ ...full, weekday: 'long' }, 'weekday', week); L.C = named({ weekday: 'long' }, 'weekday', week); L.e = named({ ...full, weekday: 'short' }, 'weekday', week); L.c = named({ weekday: 'short' }, 'weekday', week);
  L.F = named({ weekday: 'narrow' }, 'weekday', week); L.G = named({ ...full, weekday: 'narrow' }, 'weekday', week);
  // The hours of the day.
  const resolved = o => new Intl.DateTimeFormat(l, { timeZone: Z, ...o }).resolvedOptions();
  L.h = resolved({ hour: 'numeric' }).hourCycle; L.h12 = resolved({ hour: 'numeric', hour12: true }).hourCycle;
  const halves = [];
  for (let h = 0; h < 24; h++) {
    const [a, b] = [0, 30].map(m => parts(l, { hour: 'numeric', minute: '2-digit', hour12: true }, at(2024, 0, 1, h, m)).find(p => p.type === 'dayPeriod').value);
    if (a !== b) throw new Error(`${l}: the day parts by the minute`);
    if (halves.at(-1)?.[1] !== a) halves.push([h, a]);
  }
  L.ap = halves.map(x => x.join(':')).join('|');
  const cycleOf = h12 => h12 ? L.h12 : 'h23';
  // Dates.
  const WIDTHS = { weekday: [['', undefined], ['E', 'long'], ['e', 'short'], ['F', 'narrow']], year: [['', undefined], ['y', 'numeric'], ['Y', '2-digit']], month: [['', undefined], [1, 'numeric'], [2, '2-digit'], [3, 'short'], [4, 'long'], [5, 'narrow']], day: [['', undefined], ['d', 'numeric'], ['D', '2-digit']] };
  const dates = [];
  for (const [a, weekday] of WIDTHS.weekday) for (const [b, year] of WIDTHS.year) for (const [c, month] of WIDTHS.month) for (const [d, day] of WIDTHS.day) if (a + b + c + d !== '') dates.push([a + b + c + d, JSON.parse(JSON.stringify({ weekday, year, month, day }))]);
  const usual = ([k]) => !/[eFY2D]/.test(k);
  L.dp = {};
  for (const [k, o] of dates.filter(usual)) L.dp[k] = learn(L, l, o, DAYS);
  for (const [k, o] of dates) if (!usual([k]) && !agrees(L, l, o, tongueDay(L, o), DAYS)) L.dp[k] = learn(L, l, o, DAYS);
  // Times.
  const clocks = [];
  for (const hour of [undefined, 'numeric', '2-digit']) for (const minute of [undefined, 'numeric', '2-digit']) for (const second of [undefined, 'numeric', '2-digit']) for (const h12 of hour ? [true, false] : [false]) if (hour || minute || second) clocks.push([JSON.parse(JSON.stringify({ hour, minute, second })), h12]);
  L.tp = {};
  const base = ([o]) => o.hour !== '2-digit' && o.minute !== 'numeric' && o.second !== 'numeric';
  for (const [o, h12] of clocks.filter(base)) L.tp[(o.hour ? (h12 ? 'h' : 'H') + 'j' : '') + (o.minute ? 'm' : '') + (o.second ? 's' : '')] = learn(L, l, o.hour ? { ...o, hour12: h12 } : o, TIMES, cycleOf(h12));
  for (const [o, h12] of clocks) {
    const told = o.hour ? { ...o, hour12: h12 } : o;
    if (!agrees(L, l, told, tongueClock(L, o.hour ? cycleOf(h12) : undefined, o), TIMES, cycleOf(h12))) L.tp[(o.hour ? (h12 ? 'h' : 'H') + (o.hour === 'numeric' ? 'j' : 'J') : '') + (o.minute ? (o.minute === 'numeric' ? 'n' : 'm') : '') + (o.second ? (o.second === 'numeric' ? 'x' : 's') : '')] = learn(L, l, told, TIMES, cycleOf(h12));
  }
  // The two styles, and what stands between a date and a time.
  const STYLES = ['full', 'long', 'medium', 'short'], cycle = L.h;
  L.ds = STYLES.map(dateStyle => learn(L, l, { dateStyle }, DAYS));
  // The style for a time may have more parts of a day than morning and afternoon.
  const flexible = [];
  for (let h = 0; h < 24; h++) { const word = parts(l, { timeStyle: 'short' }, at(2024, 0, 1, h, 0)).find(p => p.type === 'dayPeriod')?.value; if (word && flexible.at(-1)?.[1] !== word) flexible.push([h, word]); }
  const styled = flexible.map(x => x.join(':')).join('|');
  if (styled && styled !== L.ap) L.bp = styled;
  L.ts = STYLES.map(timeStyle => learn(L, l, { timeStyle }, TIMES, cycle));
  // And with the other way to count the hours.
  const other = L.h < 'h2';
  L.tx = STYLES.map(timeStyle => learn(L, l, { timeStyle, hour12: !other }, TIMES, cycleOf(!other)));
  const one = at(2024, 2, 5, 14, 7, 9);
  const between = (o, date, time) => {
    const all = text(l, o, one), d = text(l, date, one), t = text(l, time, one), i = all.indexOf(d), j = all.lastIndexOf(t);
    if (i < 0 || j < 0) throw new Error(`${l} ${JSON.stringify(o)}: \`${all}\` is not \`${d}\` and \`${t}\``);
    return i < j ? `${all.slice(0, i)}{D}${all.slice(i + d.length, j)}{T}${all.slice(j + t.length)}` : `${all.slice(0, j)}{T}${all.slice(j + t.length, i)}{D}${all.slice(i + d.length)}`;
  };
  L.sg = STYLES.map(dateStyle => plainGap(over, between({ dateStyle, timeStyle: 'medium' }, { dateStyle }, { timeStyle: 'medium' })));
  const clock = { hour: 'numeric', minute: '2-digit' };
  L.dt = {};
  for (const [k, month] of [[1, 'numeric'], [3, 'short'], [4, 'long']]) for (const [w, weekday] of [['', undefined], ['E', 'long']]) {
    const date = JSON.parse(JSON.stringify({ weekday, day: 'numeric', month }));
    const glue = plainGap(over, between({ ...date, ...clock }, date, clock));
    if (k === 1 && !w || glue !== (L.dt[k] ?? L.dt[1])) L.dt[k + w] = glue;
  }
  // A weekday alone goes before a time in its own way.
  for (const [k, time] of [['0E', clock], ['0Eh', { hour: 'numeric' }]]) {
    const date = { weekday: 'long' };
    // Where the day is said in a form of its own, the time holds it.
    const all = text(l, { ...date, ...time }, one), d = text(l, date, one), t = text(l, time, one);
    // Where the two are not written as they are alone, the whole of it is kept.
    if (!all.includes(t)) { L.dt[k] = learn(L, l, { ...date, ...time }, DAYS, L.h); continue; }
    let glue = all.includes(d) ? between({ ...date, ...time }, date, time) : all.replace(t, '{T}');
    // Or the day has that form in a whole date too.
    if (/\{D\}\p{L}/u.test(glue)) glue = all.replace(t, '{T}').replace(L.E.split('|')[2], '{E}');
    if (glue !== (L.dt['0E'] ?? L.dt[1])) L.dt[k] = glue;
  }
  {
    // With the name of a zone some write two digits for the hour.
    const early = at(2024, 2, 5, 9, 7), hour = o => parts(l, o, early).find(p => p.type === 'hour').value;
    if (hour(clock) !== hour({ ...clock, timeZoneName: 'short' })) L.zpad = true;
    const o = { ...clock, timeZoneName: 'short' }, all = parts(l, o, one), zone = all.find(p => p.type === 'timeZoneName').value;
    L.zg = text(l, o, one).replace(text(l, clock, one), '{T}').replace(zone, '{t}');
    if (!L.zg.includes('{T}') || !L.zg.includes('{t}')) throw new Error(`${l}: zone ${text(l, o, one)}`);
  }
  // Zones.
  const zoneName = (zone, timeZoneName, t, tongue = l) => new Intl.DateTimeFormat(tongue, { timeZone: zone, timeZoneName }).formatToParts(t).find(p => p.type === 'timeZoneName').value;
  const winter = at(2024, 0, 10, 12), summer = at(2024, 6, 10, 12), rows = [], offset = /^(GMT|UTC)([+−-]|$)/;
  for (const zone of words('Europe/London Europe/Lisbon Europe/Paris Europe/Athens America/New_York America/Chicago America/Denver America/Los_Angeles America/Halifax America/Anchorage America/Sao_Paulo Asia/Dubai Asia/Tokyo Asia/Shanghai Asia/Seoul Europe/Moscow Europe/Istanbul Europe/Kyiv')) {
    const stem = zoneName(zone, 'long', winter, 'en-US').replace(/( Standard)? Time$/, '').replaceAll(' ', '_'), row = [zoneName(zone, 'short', winter), zoneName(zone, 'short', summer), zoneName(zone, 'shortGeneric', winter)];
    // A name for the place is no name for the zone.
    const short = row.map(x => offset.test(x) || /[\s(]/.test(x) ? '' : x);
    if (short.some(Boolean) && !rows.some(r => r.startsWith(stem + ':'))) rows.push([stem, ...short].join(':'));
  }
  L.zones = rows.join(' ');
  const west = zoneName('America/New_York', 'shortOffset', winter)[3];
  const paris = zoneName('Europe/Paris', 'longOffset', winter);
  L.gmt = paris.slice(0, 3); L.colon = paris.at(-3);
  L.utc = zoneName('UTC', 'long', winter);
  // Numbers.
  const num = (v, o) => new Intl.NumberFormat(l, o).formatToParts(v), of = (list, type) => list.find(p => p.type === type)?.value;
  const big = num(1234567.5), minus = of(num(-1), 'minusSign');
  L.point = of(big, 'decimal') + squeezed(of(big, 'group'));
  L.two = !of(num(1234), 'group');
  if (minus !== '-') L.minus = minus;
  if (west !== minus) L.tzm = west;
  if (new Intl.NumberFormat(l).format(NaN) !== 'NaN') L.nan = new Intl.NumberFormat(l).format(NaN);
  const exp = of(num(12345, { notation: 'scientific' }), 'exponentSeparator');
  if (exp !== 'E') L.exp = exp;
  const mold = list => list.map(p => p.type === 'minusSign' ? '-' : p.type === 'currency' ? 'c' : p.type === 'percentSign' ? '%' : p.type === 'literal' ? squeezed(p.value) : '#').join('').replace(/#+/g, '#');
  L.percent = mold(num(-5, { style: 'percent' }));
  L.money = mold(num(-5, { style: 'currency', currency: 'EUR' }));
  L.book = mold(num(-5, { style: 'currency', currency: 'EUR', currencySign: 'accounting' }));
  const booked = mold(num(5, { style: 'currency', currency: 'EUR', currencySign: 'accounting' }));
  if (booked !== mold(num(5, { style: 'currency', currency: 'EUR' }))) L.ahead = booked[0] === '-' ? booked : '-' + booked;
  if (L.book === L.money) delete L.book;
  const signs = [], narrow = [];
  for (const code of new Set([...Intl.supportedValuesOf('currency'), ...words(US).map(w => w.slice(0, 3))])) {
    const icu = currencyDisplay => of(num(5, { style: 'currency', currency: code, currencyDisplay }), 'currency');
    const sign = over.signs?.[code] ?? icu('symbol'), small = icu('narrowSymbol');
    if (/[ |]/.test(sign + small)) throw new Error(`${l} ${code} \`${sign}\``);
    if (sign !== (signIn(US, code) ?? code)) signs.push(code + squeezed(sign));
    const here = signIn(NARROW, code) ?? sign.replace(/^(?!R)[A-Z]+(?=[$¥])|(?<=[$£])[A-Z]+$/, '');
    if (small !== here) narrow.push(code + squeezed(small));
  }
  L.signs = signs.join(' '); if (narrow.length) L.narrow = narrow.join(' ');
  const steps = [];
  for (let e = 3; e < 15; e++) {
    const got = [1, 2, 5].map(k => num(k * 10 ** e, { notation: 'compact' })), whole = got[0].filter(p => p.type === 'integer' || p.type === 'group').map(p => p.value).join('');
    const tail = x => { const i = x.findIndex(p => p.type === 'compact'); return i < 0 ? '' : (x[i - 1].type === 'literal' ? squeezed(x[i - 1].value) : '') + squeezed(x[i].value); };
    const word = tail(got[0]);
    if (got.some(x => tail(x) !== word)) throw new Error(`${l}: the word for 1e${e} goes by the number: ${got.map(tail)}`);
    if (word) steps.push(`${e + 1}:${e + 1 - whole.length}:${word}`);
  }
  // Only where the next size is written another way.
  L.big = steps.filter((w, k) => { const [a, p, t] = w.split(':'), before = steps[k - 1]?.split(':'); return !before || p !== before[1] || t !== before[2]; }).join(' ');
  const range = (a, b) => new Intl.NumberFormat(l).formatRange(a, b);
  L.dash = range(3, 5).slice(1, -1); L.about = range(5, 5).slice(0, -1);
  if (range(5, 5) !== L.about + '5') throw new Error(`${l}: about ${range(5, 5)}`);
  // Plurals.
  const rules = new Intl.PluralRules(l), cats = rules.resolvedOptions().pluralCategories;
  L.p = family; L.cats = cats.join(' '); L.ocats = new Intl.PluralRules(l, { type: 'ordinal' }).resolvedOptions().pluralCategories.join(' ');
  const sample = c => [1, 2, 3, 4, 5, 11, 0, 1.5, 0.5, 100, 1e6].find(v => rules.select(v) === c) ?? (() => { throw new Error(`${l}: nothing is ${c}`); })();
  const odd = new Set();
  const some = [0, 1, 2, 3, 4, 5, 6, 10, 11, 12, 14, 19, 20, 21, 22, 25, 31, 100, 101, 102, 111, 0.5, 1.5, 2.5, 1e6];
  for (const a of some) for (const b of some) if (a <= b) { const to = rules.selectRange(a, b); if (to !== rules.select(b)) odd.add(`${rules.select(a)}-${rules.select(b)}:${to}`); }
  if (new Set([...odd].map(x => x.split(':')[0])).size !== odd.size) throw new Error(`${l}: ranges by more than the categories`);
  L.sr = [...odd].join(' ');
  // From now and ago.
  const units = words('year quarter month week day hour minute second');
  const spans = style => {
    const [f, near] = ['always', 'auto'].map(numeric => new Intl.RelativeTimeFormat(l, { style, numeric }));
    return units.map(u => {
      const open = v => f.formatToParts(v, u).map(p => p.type === 'literal' ? p.value : '#').join('').replace(/#+/g, '#'), word = v => { const p = near.formatToParts(v, u); return p.length === 1 ? p[0].value : ''; };
      return [...cats.map(c => open(sample(c))), ...cats.map(c => open(-sample(c))), ...[-2, -1, 0, 1, 2].map(word)].join('~');
    }).join('|');
  };
  L.rel = Object.fromEntries(['long', 'short', 'narrow'].map(style => [style, spans(style)]));
  const listed = type => { const f = new Intl.ListFormat(l, { type }), sep = list => f.formatToParts(list).filter(p => p.type === 'literal').map(p => p.value); const four = sep(['A', 'B', 'C', 'D']); if (four[0] !== four[1]) throw new Error(l); return [four[0], four[2], sep(['A', 'B'])[0]]; };
  L.lists = [...listed('conjunction'), ...listed('disjunction')].join('|');
  return L;
}

// A text as short as it can stand in a script.
const quoted = v => typeof v !== 'string' ? JSON.stringify(v) : /[`\\$]/.test(v) ? JSON.stringify(v) : `\`${v}\``;
const object = o => `{ ${Object.entries(o).map(([k, v]) => `${/^\w+$/.test(k) && !/^\d/.test(k) || /^\d+$/.test(k) ? k : JSON.stringify(k)}: ${Array.isArray(v) ? `[${v.map(quoted).join(', ')}]` : v && typeof v === 'object' ? object(v) : quoted(v)}`).join(', ')} }`;
console.log(`// Made by bench/tongues.mjs from ICU ${process.versions.icu}. Don't edit. The letters in \`dp\`, \`tp\` and in braces are told in \`76-intl.js\`.`);
const tables = Object.keys(TONGUES).map(key => [key, table(key)]);
// The short signs of money are nearly the same everywhere.
const common = words(tables[0][1].narrow ?? '').filter(w => tables.every(([, L]) => words(L.narrow ?? '').includes(w)));
console.log(`// later: n\nfunction tongueSigns() { return \`${common.join(' ')}\`; }`);
for (const [key, L] of tables) {
  L.narrow = words(L.narrow ?? '').filter(w => !common.includes(w)).join(' ');
  if (!L.narrow) delete L.narrow;
  // What is the same as the one before it is said once.
  for (const [a, b] of [['L', 'N'], ['n', 'N'], ['l', 'n'], ['o', 'O'], ['Q', 'L'], ['q', 'l'], ['C', 'E'], ['e', 'E'], ['c', 'e'], ['G', 'F']]) if (L[a] === L[b]) (L.same ??= []).push([a, b]);
  const same = L.same ?? []; delete L.same;
  for (const [a] of same) delete L[a];
  const rel = L.rel; if (rel.narrow === rel.short) delete rel.narrow; if (rel.short === rel.long) delete rel.short;
  console.log(`// later: n\nfunction tongue${key}() {\n  const t = ${object(L)};\n${same.map(([a, b]) => `  t.${a} = t.${b};\n`).join('')}  t.rel.short ??= t.rel.long; t.rel.narrow ??= t.rel.short;\n  return t;\n}`);
}
