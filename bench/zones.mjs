// Writes js/zone_data.blood: the time zones of the tz database (tzdata of this machine) from 1970 on, and what ICU (that of Node) calls them in English.
//   node bench/zones.mjs > js/zone_data.blood
// What stands where is told at the tables it writes; js/zone.blood reads them.
import fs from 'node:fs';
const DIR = '/usr/share/zoneinfo/', DAY = 86400, B64 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_';
const zi = fs.readFileSync(DIR + 'tzdata.zi', 'utf8').split('\n'), version = zi[0].split(' ').at(-1);
const own = zi.filter(l => l.startsWith('Z ')).map(l => l.split(' ')[1]), links = zi.filter(l => l.startsWith('L ')).map(l => l.split(' ')[2]);
// Names of three letters that are in no tz database, which ICU and so every browser knows.
const OLD = 'ACT AET AGT ART AST BET BST CAT CNT CST CTT EAT ECT IET IST JST MIT NET NST PLT PNT PRT PST SST VST'.split(' ');

// ── when the clocks change ──

function read(name) {
  const b = fs.readFileSync(DIR + name), counts = o => [20, 24, 28, 32, 36, 40].map(k => b.readUInt32BE(o + k));
  let [ig, is, leap, n, kinds, chars] = counts(0), o = 44 + n * 5 + kinds * 6 + chars + leap * 8 + is + ig;
  [ig, is, leap, n, kinds, chars] = counts(o); o += 44;
  const at = Array.from({ length: n }, (_, i) => Number(b.readBigInt64BE(o + i * 8))); o += n * 8;
  const which = [...b.subarray(o, o + n)]; o += n;
  const types = Array.from({ length: kinds }, (_, i) => [b.readInt32BE(o + i * 6), b[o + i * 6 + 4]]);
  o += kinds * 6 + chars + leap * 12 + is + ig;
  return { at, which, types, rule: b.subarray(o).toString('latin1').trim() };
}
function ruleOf(text) {
  const m = /^(?:<[^>]+>|[A-Za-z]+)([-+\d:]+)(?:(?:<[^>]+>|[A-Za-z]+)([-+\d:]+)?,M([^,]+),M([^,]+))?$/.exec(text);
  if (!m) throw new Error(`a rule that is not known: ${text}`);
  const secs = s => { const p = s.replace(/^[-+]/, '').split(':').map(Number); return (s[0] === '-' ? -1 : 1) * (p[0] * 3600 + (p[1] ?? 0) * 60 + (p[2] ?? 0)); };
  const std = -secs(m[1]), day = s => { const [a, t] = s.split('/'); return [...a.split('.').map(Number), t ? secs(t) : 7200]; };
  return m[3] ? { std, dst: m[2] ? -secs(m[2]) : std + 3600, on: day(m[3]), off: day(m[4]) } : { std };
}
function dayOf(y, [m, w, d, t]) {
  const first = Date.UTC(y, m - 1, 1) / 1000, long = new Date(Date.UTC(y, m, 0)).getUTCDate();
  let day = (d - new Date(first * 1000).getUTCDay() + 7) % 7 + (w - 1) * 7;
  while (day >= long) day -= 7;
  return first + day * DAY + t;
}
// Where the law has winter as the time that is set back, ICU, and so this, has summer as the one that is set ahead: `[zone, from, until]`.
const TURNED = [['Europe/Dublin', '1971-10-31T02:00Z'], ['Africa/Casablanca', '2018-10-28T02:00Z', '2026-09-20T02:00Z'], ['Africa/El_Aaiun', '2018-10-28T02:00Z', '2026-09-20T02:00Z'], ['Africa/Windhoek', '1994-03-20T22:00Z', '2017-10-23T22:00Z'],
  // To ICU these stay in summer time for good.
  ['America/Vancouver', '2026-11-01T09:00Z'], ['America/Edmonton', '2026-11-01T08:00Z'], ['America/Inuvik', '2026-11-01T08:00Z'], ['America/Winnipeg', '2026-11-01T07:00Z']];
// The last change up to second `t` that a rule makes, as `[second, offset, summer]`.
function ruled(r, t) {
  r.all ??= Array.from({ length: 135 }, (_, i) => 1968 + i).flatMap(y => [[dayOf(y, r.on) - r.std, r.dst, 1], [dayOf(y, r.off) - r.dst, r.std, 0]]).sort((a, b) => a[0] - b[0]);
  let k = Math.max(0, 2 * Math.floor(t / 31557600));
  while (r.all[k + 1][0] <= t) k++;
  return r.all[k];
}
const shiftAt = ({ first, rows, r }, t) => {
  const last = rows.findLast(x => x[0] <= t) ?? [0, ...first];
  if (r.on && last === (rows.at(-1) ?? last)) { const x = ruled(r, t); if (x[0] > last[0]) return x.slice(1); }
  return last.slice(1);
};
// Changes since 1970 as `[second, offset, summer]`, without those the rule at the end says already.
function changes(name) {
  const { at, which, types, rule } = read(name), r = ruleOf(rule);
  let first = types[0], rows = [];
  at.forEach((t, i) => { const k = types[which[i]]; if (t <= 0) first = k; else rows.push([t, ...k]); });
  for (const [zone, from, until] of TURNED) if (own.includes(zone) && fs.readFileSync(DIR + zone).equals(fs.readFileSync(DIR + name))) {
    const a = Date.parse(from) / 1000, b = until ? Date.parse(until) / 1000 : Infinity, end = rows.findLast(x => x[0] <= b);
    if (until && !rows.some(x => x[0] === b)) rows.splice(rows.indexOf(end) + 1, 0, [b, end[1], end[2]]);
    for (const x of rows) if (x[0] >= a && x[0] < b) x[2] ^= 1;
    if (!until && r.on) [r.std, r.dst, r.on, r.off] = [r.dst, r.std, r.off, r.on];
  }
  rows = rows.filter((x, i) => { const y = rows[i - 1] ?? [0, ...first]; return x[1] !== y[1] || x[2] !== y[2]; });
  const whole = { first, rows, r: { std: 0 } }, short = { first, rows: [...rows], r };
  if (r.on) {
    // The rule only starts where it says the same as the table from there on.
    let good = Date.UTC(2099, 0) / 1000;
    const agrees = t => `${shiftAt(short, t)}` === `${shiftAt(whole, t)}`, last = rows.at(-1)?.[0] ?? 0;
    if (last < Date.UTC(2036, 0) / 1000) good = last;
    while (rows.length && short.rows.length) {
      const [had] = short.rows.splice(-1), from = short.rows.at(-1)?.[0] ?? 0;
      let same = true;
      for (let t = from; same && t < good; t += 9 * DAY) same = agrees(t);
      for (const x of rows) if (same && x[0] >= from && x[0] <= good) same = agrees(x[0]) && agrees(Math.max(0, x[0] - 1));
      if (!same) { short.rows.push(had); break; }
      good = had[0];
    }
  }
  return short;
}

// ── names ──

const asks = (zone, how, l = 'en-US') => new Intl.DateTimeFormat(l, { timeZone: zone, timeZoneName: how }), told = (f, t) => f.formatToParts(t).at(-1).value;
const settled = z => { try { return new Intl.DateTimeFormat('en', { timeZone: z }).resolvedOptions().timeZone; } catch { return undefined; } };
const zones = new Map(), lost = [];
for (const z of [...own, ...links, ...OLD]) { const c = settled(z); if (!c) lost.push(z); else if (c !== 'UTC') (zones.has(c) || zones.set(c, []), z !== c && zones.get(c).push(z)); }
console.error(`tzdata ${version}, ICU ${process.versions.icu} with ${process.versions.tz}: ${zones.size} zones; unknown to ICU: ${lost}`);

// What two names of one zone have in common, for which `Central Standard Time` and `Central Daylight Time` go together and `Eastern Daylight Time` does not.
const stem = s => s === 'Irish Standard Time' || s === 'British Summer Time' ? 'Greenwich Mean Time' : s.replace(/ (Standard|Summer|Daylight) Time$/, '');
const places = new Map(), part = /^(.+) \((.+)\)$/;
const all = [];
let off = 0;
for (const [zone, aliases] of [...zones].sort((a, b) => a[0] < b[0] ? -1 : 1)) {
  const c = changes(zone), long = asks(zone, 'long'), offset = asks(zone, 'longOffset');
  // What it is called from when on: `[from, standard, summer]`, as far as was seen.
  const stretches = []; let differs = 0;
  const look = t => { const name = told(long, t * 1000), gmt = /^GMT([+-](\d\d):(\d\d)(?::(\d\d))?)?$/.exec(told(offset, t * 1000)), n = gmt[1] ? (gmt[1][0] === '-' ? -1 : 1) * (gmt[2] * 3600 + gmt[3] * 60 + +(gmt[4] ?? 0)) : 0; return [/^GMT[+-]/.test(name) ? '' : name, shiftAt(c, t), n]; };
  const fits = (s, [name, [, summer]]) => s[1 + summer] !== undefined ? s[1 + summer] === name : !name || !s[2 - summer] || stem(name) === stem(s[2 - summer]);
  let last = 0;
  for (let t = 0; t < Date.UTC(2040, 0) / 1000; t += 5 * DAY) {
    const x = look(t);
    if (x[1][0] !== x[2]) { differs++; continue; }
    let s = stretches.at(-1);
    if (!s || !fits(s, x)) {
      let [a, b] = [last, t];
      if (s) { while (b - a > 60) { const m = Math.round((a + b) / 120) * 60; if (m === a || m === b) break; fits(s, look(m)) ? a = m : b = m; } }
      stretches.push(s = [s ? b : 0]);
    }
    s[1 + x[1][1]] ??= x[0]; last = t;
  }
  if (differs) { off++; console.error(`${zone}: another offset than ICU at ${differs} of 5,114 times`); }
  // Where it is: `Netherlands`, and what stands behind the name of a larger zone when that is another place: `Central European Time (Algiers)`.
  let where = '', inner = '';
  for (const [i, f] of [asks(zone, 'shortGeneric'), asks(zone, 'shortGeneric', 'en-GB'), asks(zone, 'longGeneric')].entries()) for (let t = 0; t < Date.UTC(2040, 0) / 1000; t += 25 * DAY) {
    const name = told(f, t * 1000), p = / Time \((.+)\)$|^[A-Z]+ \((.+)\)$/.exec(name);
    if (p) inner ||= p[1] ?? p[2]; else if (i < 2 && / Time$/.test(name)) where ||= name.slice(0, -5);
  }
  const plain = zone.split('/').at(-1).replaceAll('_', ' ');
  all.push({ zone, aliases, c, stretches, where: (where === plain ? '' : where) + (inner && inner !== (where || plain) ? '|' + inner : '') });
}
if (process.argv[2] === 'look') for (const x of all) console.error(x.zone, x.where, JSON.stringify(x.stretches.map(([t, ...n]) => [new Date(t * 1000).toISOString().slice(0, 16), ...n])));

// ── what is written ──

const num = (n, width) => { let s = ''; for (let k = 0; k < width; k++) { s = B64[n % 64] + s; n = Math.floor(n / 64); } if (n) throw new Error('a number that is too large'); return s; };
const listed = () => { const m = new Map(), of = k => { if (!m.has(k)) m.set(k, m.size); return m.get(k); }; of.all = m; return of; };
const ruleAt = listed(), shiftsAt = listed(), stepAt = listed(), metaAt = listed(), stream = [];
// A row of changes: what was there before as `(` with the place of its first change and how many, a new one as a letter for the step with the half hours since the last, or with the seconds when those are no half hours or very many.
const row = [], known = new Map();
function squeezed({ first, rows }) {
  let out = '', last = 0, prior = first[0];
  const steps = rows.map(([t, o, s]) => { const k = `${t - last} ${o - prior} ${s}`; last = t; prior = o; return k; });
  for (let i = 0; i < steps.length;) {
    let most = 0, from = 0;
    for (const p of known.get(steps[i]) ?? []) { let n = 0; while (n < 64 && i + n < steps.length && row[p + n] === steps[i + n]) n++; if (n > most) { most = n; from = p; } }
    if (most) out += '(' + num(from, 3) + num(most - 1, 1);
    else { const [d, ...step] = steps[i].split(' '), k = stepAt(step.join(' ')), plain = d % 1800 === 0 && d < 1800 * 64 ** 3; out += String.fromCharCode((plain ? 97 : 65) + k) + (plain ? num(d / 1800, 3) : d + ';'); }
    for (let j = 0; j < (most || 1); j++) { const x = steps[i + j]; known.has(x) || known.set(x, []); known.get(x).push(row.length); row.push(x); }
    i += most || 1;
  }
  return out;
}
// The other half of a pair of names, where some zone has both.
const halves = new Map(); for (const x of all) for (const [, a, b] of x.stretches) if (a && b) halves.set(a, halves.has(a) && halves.get(a) !== b ? '?' : b);
function metaOf(a, b) {
  if (a === undefined) a = [...halves].find(x => x[1] === b)?.[0] ?? '';
  b ??= halves.has(a) && halves.get(a) !== '?' ? halves.get(a) : '';
  const s = / Standard Time$/.test(a) ? a.slice(0, -14) : undefined;
  return s && b === s + ' Summer Time' ? 'S' + s : s && b === s + ' Daylight Time' ? 'D' + s : s && !b ? 'A' + s : a && !b ? 'T' + a.replace(/ Time$/, '') : `=${a}|${b}`;
}
const at = new Map([['UTC', 0]]), rows = [{ zone: 'UTC', aliases: [...new Set([...own, ...links, ...OLD])].filter(z => z !== 'UTC' && settled(z) === 'UTC'), c: { first: [0, 0], rows: [], r: { std: 0 } }, stretches: [[0, 'Coordinated Universal Time']], where: '' }, ...all];
rows.forEach((x, i) => at.set(x.zone, i));
let folder = '';
const inside = z => { const k = z.lastIndexOf('/') + 1, f = z.slice(0, k); const out = f === folder ? [] : [f || '/']; folder = f; return [out, z.slice(k)]; };
const zoneWords = rows.flatMap(x => {
  const { first, rows: r, r: rule } = x.c, key = JSON.stringify([first, r, rule.on ? [rule.std, rule.dst, rule.on, rule.off] : 0]);
  if (!shiftsAt.all.has(key)) { shiftsAt(key); stream.push(`${first[0]}${first[1] ? '*' : ''},${rule.on ? ruleAt([rule.std, rule.dst, ...[rule.on, rule.off].map(d => d.join('.'))].join()) : ''},${squeezed(x.c)}`); }
  const [out, name] = inside(x.zone);
  return [...out, `${name}:${num(shiftsAt(key), 2)}${x.stretches.map(([t, a, b], i) => (i ? num(Math.floor(t / 60), 5) : '') + num(metaAt(metaOf(a, b)), 2)).join('')}${x.where ? ':' + x.where.replaceAll(' ', '_') : ''}`];
});
folder = '';
const otherWords = rows.flatMap((x, i) => x.aliases.map(z => [z, i])).sort((a, b) => a[0] < b[0] ? -1 : 1).flatMap(([z, i]) => { const [out, name] = inside(z); return [...out, name + ':' + num(i, 2)]; });
function table(name, about, words, cut = ' ') {
  const out = []; let line = '';
  for (const w of words) { if (/["\\$]/.test(w) || w.includes(cut)) throw new Error(w); if (line && line.length + w.length > 180) { out.push(line); line = ''; } line += (line && cut) + w; }
  out.push(line);
  console.log(`\n/// ${about}\nconst ${name}: [str; ${out.length}] = [\n${out.map(l => `    "${l}",`).join('\n')}\n]`);
}
console.log(`/// Time zones from 1970 on, written by bench/zones.mjs from tzdata ${version} and the English names of ICU ${process.versions.icu}; do not edit. Numbers are in base 64 where nothing else is said.
namespace leech.js`);
table('ZONES', 'Every zone: a word that ends in `/` is what stands before the names after it. Behind the colon its row of `ZONE_SHIFTS` (2), then its name of `ZONE_CALLED` (2), and for every other name later on the minute from which it holds (5) and the name (2). Behind a second colon where it is, when that is not its name, and what stands behind the name of a larger zone, when that is another place.', zoneWords);
table('ZONE_OTHERS', 'Other names for them, with the number of the zone (2).', otherWords);
table('ZONE_SHIFTS', 'Seconds ahead of Greenwich in 1970, `*` when that was summer time; the rule for the years to come; and the changes before it. `(`: changes that stood before, from which on (3) and how many more than one (1). A letter: a step of `ZONE_STEPS`, small with half hours since the last change (3), large with seconds and a `;`.', stream);
table('ZONE_STEPS', 'How far the clocks are moved, and whether it is summer after that.', [...stepAt.all.keys()].map(k => k.replace(' ', ',')));
table('ZONE_RULES', 'Seconds ahead in winter and in summer, and when summer begins and ends: month, week (5 is the last), day of the week and second of the day.', ruleAt.all.keys());
table('ZONE_CALLED', '`S`: `.. Standard Time` and `.. Summer Time`. `D`: with `Daylight Time`. `A`: `Standard Time` only. `T`: `.. Time` only. `=`: both as they are.', metaAt.all.keys(), ';');
