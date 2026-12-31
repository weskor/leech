// `Intl`, small: English in full; of Dutch, German, French, Spanish, Italian and Portuguese the numbers, money, dates, lists and plurals, and the commonest names of time zones, and of 17 more
// (`77-tongues.js`) the same but for the names of zones. Whatever else is asked for is said, and comes out as in English. Right is what ICU makes of it. All but the first lines is read when a page first asks for it (`later`), so it costs other pages nothing.

function Later(names, text) { return madeFrom(names, text); }
let speech;
const inWords = () => speech ??= makeSpeech();
define(G, 'Intl', { get() { return G.Intl = inWords().Intl; }, set(value) { setOn(this, 'Intl', value, false); }, configurable: true });
{
  const same = String.prototype.localeCompare, num = Number.prototype.valueOf, big = BigInt.prototype.valueOf, time = Date.prototype.getTime;
  const list = { toLocaleString(l, o) { let s = ''; for (let i = 0; i < this.length; i++) s += (i ? ',' : '') + (this[i] ?? '').toLocaleString(l, o); return s; } };
  const put = (C, had) => { for (const k of Object.keys(had)) { define(had[k], 'length', { value: k === 'localeCompare' ? 1 : 0, configurable: true }); define(C.prototype, k, { value: had[k], writable: true, configurable: true }); } };
  put(Number, { toLocaleString(l, o) { return inWords().number(num.call(this), l, o); } }); put(BigInt, { toLocaleString(l, o) { return inWords().number(big.call(this), l, o); } });
  put(Array, list); const View = Object.getPrototypeOf(Int8Array), howLong = Object.getOwnPropertyDescriptor(View.prototype, 'length').get;
  put(View, { toLocaleString(l, o) { howLong.call(this); return list.toLocaleString.call(this, l, o); } });
  put(Date, { toLocaleString(l, o) { return inWords().date(time.call(this), l, o, 3); }, toLocaleDateString(l, o) { return inWords().date(time.call(this), l, o, 1); }, toLocaleTimeString(l, o) { return inWords().date(time.call(this), l, o, 2); } });
  put(String, { localeCompare(that, l, o) { return l === undefined && o === undefined ? same.call(this, that) : inWords().compare(String(this), String(that), l, o); } });
}

// later: n define make refuse hidden tagged namesInEnglish namesElsewhere timesElsewhere tongueSigns tongueSv tongueDa tongueNb tongueFi tonguePl tongueCs tongueSk tongueHu tongueRo tongueTr tongueUk tongueRu tongueEl tongueJa tongueZh tongueTw tongueKo
function makeSpeech() {
  const wrong = text => { throw new RangeError(text); }, words = s => s.split(' '), DASH = '\u2009–\u2009';
  // In the tables `~` stands for a space where no line ends and `^` for a narrow one.
  const spaced = s => s.replace(/~/g, '\u00a0').replace(/\^/g, '\u202f');

  // `point`: before the fraction and between thousands. `money`: where sign, currency and number go, `book` the same for bookkeepers below nothing. `big`: from how many digits on a number is cut to which
  // power of ten, and the word for it. `join`: between day, month and year in words, `brief` when the month is short. `day`: how long a short weekday is. `tiny`: the shortest date has two digits of the year.
  const US = { point: '.,', money: '-c#', book: '(c#)', signs: 'USD$ EUR€ GBP£ JPY¥ CNYCN¥ INR₹ KRW₩ BRLR$ CADCA$ AUDA$ NZDNZ$ MXNMX$ HKDHK$ TWDNT$ ILS₪ VND₫ PHP₱ XAFFCFA XOFF^CFA XPFCFPF XCDEC$', big: '4:3:K 7:6:M 10:9:B 13:12:T', about: '~', dash: '–',
    months: 'January February March April May June July August September October November December', days: 'Sunday Monday Tuesday Wednesday Thursday Friday Saturday', day: 3, sep: '/', after: ', ', at: ' at ', halves: 'AM PM', half: true, tiny: true, and: 'and or' };
  const GB = { ...US, signs: 'USDUS$ JPYJP¥', big: '4:3:k 7:6:m 10:9:bn 13:12:tn', sept: 'Sept', join: [' ', ' '], pad: true, halves: 'am pm', half: false, tiny: false };
  const far = { point: ',.', money: '-#~c', signs: 'USD$ EUR€ GBP£', join: [' ', ' '], day: 3, sep: '/', after: ' ', halves: 'AM PM', about: '~', dash: '-' };
  const LANGS = {
    en: US,
    nl: { ...far, money: 'c~-#', book: '(c~#)', signs: 'USDUS$ EUR€ GBP£ CADC$ AUDAU$', big: '4:3:K 7:6:~mln. 10:9:~mld. 13:12:~bln.', months: 'januari februari maart april mei juni juli augustus september oktober november december', short: 'jan feb mrt apr mei jun jul aug sep okt nov dec',
      days: 'zondag maandag dinsdag woensdag donderdag vrijdag zaterdag', day: 2, sep: '-', at: ' om ', halves: 'a.m. p.m.', and: 'en of' },
    de: { ...far, signs: 'USD$ EUR€ GBP£ AUDAU$', big: '7:6:~Mio. 10:9:~Mrd. 13:12:~Bio.', about: '≈', dash: '–', months: 'Januar Februar März April Mai Juni Juli August September Oktober November Dezember', short: 'Jan. Feb. März Apr. Mai Juni Juli Aug. Sept. Okt. Nov. Dez.',
      days: 'Sonntag Montag Dienstag Mittwoch Donnerstag Freitag Samstag', day: 2, sep: '.', join: ['. ', ' '], after: ', ', at: ' um ', tiny: true, hour: ' Uhr', and: 'und oder' },
    fr: { ...far, point: ',^', book: '(#~c)', signs: 'USD$US EUR€ GBP£GB CAD$CA AUD$AU NZD$NZ MXN$MX SGD$SG HKD$HK', big: '4:3:~k 7:6:~M 10:9:~Md 13:12:~Bn', about: '≃', dash: '–', months: 'janvier février mars avril mai juin juillet août septembre octobre novembre décembre',
      short: 'janv. févr. mars avr. mai juin juil. août sept. oct. nov. déc.', days: 'dimanche lundi mardi mercredi jeudi vendredi samedi', dot: '.', pad: true, at: ' à ', hour: ' h', and: 'et ou' },
    es: { ...far, two: true, signs: 'USDUS$ EUR€ GBP CAD AUD NZD INR MXN', big: '4:3:~mil 7:6:~M 11:9:~mil~M 13:12:~B', months: 'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre', sept: 'sept',
      days: 'domingo lunes martes miércoles jueves viernes sábado', join: [' de ', ' de '], brief: [' ', ' '], after: ', ', at: ' a las ', halves: 'a.~m. p.~m.', tiny: true, and: 'y o' },
    it: { ...far, two: true, signs: 'USD EUR€ GBP£ INR MXN', big: '4:3:K 7:6:~Mln 10:9:~Mld 13:12:~Bln', months: 'gennaio febbraio marzo aprile maggio giugno luglio agosto settembre ottobre novembre dicembre', days: 'domenica lunedì martedì mercoledì giovedì venerdì sabato', pad: true, at: ' alle ore ', tiny: true, and: 'e o' },
    pt: { ...far, money: '-c~#', signs: 'USDUS$ EUR€ GBP£ BRLR$ AUDAU$', big: '4:3:~mil 7:6:~mi 10:9:~bi 13:12:~tri', dash: '–', months: 'janeiro fevereiro março abril maio junho julho agosto setembro outubro novembro dezembro', days: 'domingo segunda-feira terça-feira quarta-feira quinta-feira sexta-feira sábado',
      dot: '.', dots: '.', pad: true, join: [' de ', ' de '], after: ', ', at: ' às ', and: 'e ou' },
  };
  const { de, fr, es, it, pt } = LANGS, english = L => L.of === US || L.of === GB, HOME = words('en-US en-GB nl-NL de-DE fr-FR es-ES it-IT pt-BR sv-SE da-DK fi-FI pl-PL cs-CZ sk-SK hu-HU ro-RO tr-TR uk-UA ru-RU el-GR ja-JP zh-CN zh-TW ko-KR');
  // The others have their tables in `77-tongues.js`, and each is read when it is first asked for.
  const TONGUES = { sv: tongueSv, da: tongueDa, nb: tongueNb, no: tongueNb, fi: tongueFi, pl: tonguePl, cs: tongueCs, sk: tongueSk, hu: tongueHu, ro: tongueRo, tr: tongueTr, uk: tongueUk, ru: tongueRu, el: tongueEl, ja: tongueJa, zh: tongueZh, tw: tongueTw, ko: tongueKo }, heard = {};
  // Chinese goes by the script it is written in more than by the country; Hong Kong has its own, which is not here.
  const hantOf = t => /^zh-(Hant(-TW)?|TW)$/.test(t), spoken = s => Object.hasOwn(LANGS, s) || Object.hasOwn(TONGUES, s);
  for (const L of [GB, ...Object.values(LANGS)]) L.of = L;
  // What a region does otherwise than its language, and only that. `coin`: `point` for money. `euro`: the euro goes as in Ireland. `below`: `money` below nothing. `dates`, in digits: by default, with two digits
  // each, without the year, as `dateStyle: 'short'` and as `'medium'`. `apart`: what stands behind a long name of a day, `short` one likewise. `said`: `join` for short months, `dayed` with a day of the week. `clock`: what stands behind hours, minutes and seconds.
  const K = '4:3:K 7:6:M 10:9:B 13:12:T', am = { half: true, big: K, near: ', ' }, swiss = { point: ".'", percent: '-#%', money: 'c~#', below: 'c-#' }, ES = { point: '.,', two: false, percent: '-#%', money: '-c~#', big: '4:3:~K 7:6:~M 11:9:~mil~M 13:12:~B', half: true, halves: 'a.m. p.m.', signs: 'EUR USD GBP CAD AUD NZD INR MXN' };
  const REGIONS = {
    'de-LU': {}, 'de-BE': {}, 'de-CH': { ...swiss, signs: 'USD$ EUR GBP£ AUDAU$' }, 'de-LI': { ...swiss, below: '-c~#', signs: 'USD$ EUR GBP£ AUDAU$' },
    'de-AT': { point: ',~', coin: ',.', money: '-c~#', months: de.months.replace('Januar', 'Jänner'), short: 'Jän. Feb. März Apr. Mai Juni Juli Aug. Sep. Okt. Nov. Dez.' },
    'fr-CH': { point: ',^', coin: '.^', percent: '-#%', dates: 'dd.MM.y|dd.MM.y|dd.MM.|dd.MM.yy', apart: ', ' }, 'fr-BE': { dates: 'dd/MM/y|dd/MM/y|dd/MM|d/MM/yy' }, 'fr-LU': { point: ',.' },
    'fr-CA': { point: ',~', signs: 'USD$~US EUR€ GBP£ CAD$ AUD$~AU NZD$~NZ SGD$~SG INR MXN', big: '4:3:~k 7:6:~M 10:9:~G 13:12:~T', dates: 'y-MM-dd|y-MM-dd|MM-dd|y-MM-dd', short: fr.short.replace('juil.', 'juill.'), clock: [' h ', ' min ', ' s'] },
    'it-CH': { ...swiss, two: true, signs: 'USD EUR€ GBP£ INR MXN AUDA$', big: '4:3:K 7:6:~Mln 10:9:~Mld 13:12:~Bln', dates: 'dd/MM/y|dd.MM.y|dd/MM|dd.MM.yy', apart: ', ' },
    'en-CH': { ...swiss, euro: true, big: K, near: ', ', dates: 'dd.MM.y|dd.MM.y|dd.MM|dd.MM.y' }, 'en-IE': { big: K, near: ', ', apart: ' ', dates: 'd/M/y|dd/MM/y|d/M|dd/MM/y' },
    'en-CA': { signs: 'USDUS$ CAD$ AUDA$', dates: 'y-MM-dd|y-MM-dd|MM-dd|y-MM-dd', halves: 'a.m. p.m.', plain: true },
    'en-AU': { ...am, signs: 'AUD$ EUR USD GBP CAD NZD INR MXN', short: 'Jan Feb Mar Apr May June July Aug Sept Oct Nov Dec', apart: ' ', dates: 'dd/MM/y|dd/MM/y|d/M|d/M/yy' }, 'en-NZ': { ...am, signs: 'USDUS$ NZD$ AUDA$', dates: 'd/MM/y|dd/MM/y|d/M|dd/MM/y' },
    'en-SG': { ...am, signs: 'USDUS$ SGD$ AUDA$', dates: 'dd/MM/y|dd/MM/y|dd/MM|d/M/yy' }, 'en-IN': { ...am, signs: 'AUDA$', lakh: true, big: '4:3:K 6:5:L 8:7:Cr 13:12:LCr', dates: 'd/M/y|dd/MM/y|dd/MM|dd/MM/yy' },
    'en-001': am, 'en-DE': { point: ',.', coin: '.,', percent: '-#~%', big: K, near: ', ' }, 'en-NL': { point: ',.', coin: '.,', big: K, near: ', ' }, 'en-AT': { point: ',.', percent: '-#~%', money: '-c~#', big: K, near: ', ' },
    'es-419': ES, 'es-MX': { ...ES, signs: ES.signs + '$', money: '-c#', big: '4:3:~k 7:6:~M 11:9:~mil~M 13:12:~B', sept: undefined, dayed: es.join, near: ' ', dates: 'd/M/y|dd/MM/y|d/M|dd/MM/yy' }, 'es-US': { ...ES, signs: ES.signs.replace('USD', 'USD$'), dayed: es.join, money: '-c#', dates: 'd/M/y|dd/MM/y|d/M|d/M/y' },
    'es-AR': { ...ES, point: ',.', signs: ES.signs.replace('USD', 'USDUS$') + ' ARS$', halves: es.halves, said: es.join }, 'es-CO': { ...ES, point: ',.', signs: ES.signs.replace('USD', 'USDUS$') + ' COP$', halves: es.halves, said: es.join, dates: 'd/M/y|dd/MM/y|d/M|d/MM/yy|d/MM/y' },
    'es-CL': { ...ES, point: ',.', money: '-c#', below: 'c-#', signs: ES.signs.replace('USD', 'USDUS$') + ' CLP$', halves: es.halves, dates: 'dd-MM-y|dd-MM-y|dd-MM|dd-MM-yy|dd-MM-y' }, 'es-PE': { ...ES, signs: ES.signs + ' PENS/', short: 'ene. feb. mar. abr. may. jun. jul. ago. set. oct. nov. dic.', halves: es.halves, dates: 'd/M/y|dd/MM/y|d/M|d/MM/yy' },
    'pt-PT': { digits: true, point: ',~', two: true, money: '-#~c', big: '4:3:~mil 7:6:~M 10:9:~mM 13:12:~Bi', dates: 'dd/MM/y|dd/MM/y|dd/MM|dd/MM/yy|dd/MM/y' }, 'nl-BE': { dates: 'd/M/y|dd/MM/y|d/M|d/MM/y' },
  };
  const regionOf = tag => Object.hasOwn(REGIONS, tag) ? heard[tag] ??= { ...(tag.startsWith('en') && tag !== 'en-CA' ? GB : LANGS[tag.slice(0, 2)]), ...REGIONS[tag] } : undefined;
  const tongueOf = tag => tag === 'en-GB' ? GB : regionOf(tag) ?? LANGS[tag.slice(0, 2)] ?? (k => heard[k] ??= TONGUES[k]())(hantOf(tag) ? 'tw' : tag.slice(0, 2));
  const NARROW = 'PLNzł RUB₽ TRY₺ UAH₴ SEKkr NOKkr DKKkr ISKkr CZKKč HUFFt THB฿ SGD$ ARS$ CLP$ COP$ ZARR IDRRp MYRRM NGN₦ KZT₸ GEL₾';
  const CENTS = 'BHD3 JOD3 KWD3 LYD3 OMR3 TND3 AFN ALL BIF CLP COP DJF GNF HUF IDR IQD IRR ISK JPY KMF KPW KRW LAK LBP MGA MMK PKR PYG RWF SLL SOS SYP UGX VND VUV XAF XOF XPF YER';
  // How a unit is written when short, narrow and long, as far as that does not follow. `!`: without a space.
  const MEASURES = new Map(words('gigabyte:GB gram:g kilobyte:kB kilogram:kg kilometer:km megabyte:MB meter:m centimeter:cm millimeter:mm microsecond:μs millisecond:ms ounce:oz terabyte:TB yard:yd mile:mi percent:!%:%:percent/percent acre:ac bit:bit byte:byte:B celsius:!°C::degree_Celsius/degrees_Celsius day:day/days:d degree:deg:° fahrenheit:!°F:°:degree_Fahrenheit/degrees_Fahrenheit fluid-ounce:fl_oz::fluid_ounce/fluid_ounces gigabit:Gb hectare:ha kilobit:kb megabit:Mb nanosecond:ns petabyte:PB terabit:Tb stone:st mile-scandinavian:smi::mile-scandinavian/miles-scandinavian foot:ft:′:foot/feet gallon:gal hour:hr:h inch:in:″:inch/inches liter:L milliliter:mL minute:min:m month:mth/mths:m pound:lb:# second:sec:s week:wk/wks:w year:yr/yrs:y')
    .map(w => { const [k, a, b, c] = w.replace(/_/g, ' ').split(':'); return [k, { short: a, narrow: '!' + (b || a.replace('!', '')), long: c ?? `${k}/${k}s` }]; }));

  // ── languages and options ──

  function tidy(t) {
    if (!/^([a-z]{2,3}|[a-z]{5,8})(-[a-z]{4})?(-([a-z]{2}|\d{3}))?(-([a-z\d]{5,8}|\d[a-z\d]{3}))*(-[a-wyz\d](-[a-z\d]{2,8})+)*(-x(-[a-z\d]{1,8})+)?$/i.test(t) || /^[^-]+(-[^-]{2,})*?-([^-]{5,8})(-[^-]{2,})*-\2(-|$)/i.test(t)) wrong(`\`${t}\` is no language`);
    let inside = false;
    return t.toLowerCase().split('-').map((s, k) => { inside ||= s.length === 1; return !k || inside ? s : s.length === 2 ? s.toUpperCase() : /^[a-z]{4}$/.test(s) ? s[0].toUpperCase() + s.slice(1) : s; }).join('-');
  }
  function listOf(l) {
    if (l === undefined) return [];
    if (l === null) refuse('`null` is no list of languages');
    // What has no such place in it is passed over, as in a function that somebody gives.
    const all = typeof l === 'string' ? [l] : Object(l), many = l instanceof Array || typeof l === 'string' ? all.length : Math.min(Math.max(Math.trunc(all.length) || 0, 0), 1e6), given = [];
    for (let k = 0; k < many; k++) if (k in all) given.push(all[k]);
    return [...new Set(given.map(x => typeof x === 'string' || typeof x === 'object' && x ? tidy(String(x)) : refuse('a language is a text')))];
  }
  const pick = (o, k, list, fall) => { let v = o[k]; return v === undefined ? fall : (v = `${v}`, !list || words(list).includes(v)) ? v : wrong(`\`${v}\` is no value of \`${k}\``); };
  const count = (v, low, high, fall) => v === undefined ? fall : (v = Number(v)) >= low && v <= high ? Math.floor(v) : wrong(`this has to be from ${low} to ${high}`);
  const asked = o => o === undefined ? make(null) : o === null ? refuse('options are an object') : Object(o);
  const matcher = o => { const v = o.localeMatcher; if (v !== undefined && !/^(lookup|best fit)$/.test(v)) wrong('no such `localeMatcher`'); };
  const bare = t => t.replace(/-[a-z\d]-.*/, '');
  const nearest = t => { t = bare(t); if (t === 'nb-NO') return 'nb'; const s = t.split('-')[0]; return HOME.includes(t) || Object.hasOwn(REGIONS, t) || /^zh-(Hans(-CN)?|Hant(-TW)?)$/.test(t) ? t : s !== 'tw' && spoken(s) ? s : undefined; };
  // Settles on a language: `tag` is its name, `L` what is known of it, `ext` answers with a wish behind `-u-`.
  function settle(l, o, only) {
    const all = listOf(l); matcher(o);
    for (const t of all) {
      const tag = nearest(t), L = tag && tongueOf(tag), there = tag && !(only && !english(L));
      // Norwegian as written in Norway is just Norwegian here, as in Chromium.
      if (tag !== bare(t) && !(tag === 'nb' && bare(t) === 'nb-NO') || !there) n.missing(`\`Intl${only ?? ''}\` in \`${bare(t)}\`${there ? `, other than in \`${tag}\`,` : ''}`);
      if (there) return { tag, L, ext: k => { const m = new RegExp(`-u-(?:.*-)?${k}(?:-([a-z\\d]{3,8}))?(?=-|$)`).exec(t); return m ? m[1] ?? 'true' : undefined; } };
    }
    return { tag: 'en-US', L: US, ext: () => {} };
  }
  // A calendar or a way to write digits: only the usual one is there.
  function usualOnly(v, usual, what) { if (v !== undefined && !/^[a-z\d]{3,8}(-[a-z\d]{3,8})*$/i.test(v)) wrong(`\`${v}\` is no name for ${what}`); if (v && v.toLowerCase() !== usual) n.missing(`${what} \`${v}\``); }
  // `[type, value]`s as scripts get them, without empty ones, and as one text.
  const partsOf = (list, more) => { const out = []; for (const [type, value] of list) { const last = out.at(-1); if (value !== '') if (type === 'literal' && last?.type === type) last.value += value; else out.push({ type, value, ...more }); } return out; };
  const textOf = list => { let s = ''; for (const p of list) s += p[1] ?? p.value; return s; };
  const SHARED = { source: 'shared' }, START = { source: 'startRange' }, END = { source: 'endRange' };

  // ── languages that came later ──

  // All a language has to say is in its table, which `bench/tongues.mjs` writes. A pattern is a text with `{code}` where a part goes; what is read here the maker holds against ICU.
  const CODED = { y: ['year', 'numeric'], yy: ['year', '2-digit'], M: ['month', 'numeric'], MM: ['month', '2-digit'], N: ['month', 'long'], L: ['month', 'long'], n: ['month', 'short'], l: ['month', 'short'], O: ['month', 'narrow'], o: ['month', 'narrow'], Q: ['month', 'long'], q: ['month', 'short'], d: ['day', 'numeric'], dd: ['day', '2-digit'],
    E: ['weekday', 'long'], f: ['fractionalSecond', undefined], C: ['weekday', 'long'], e: ['weekday', 'short'], c: ['weekday', 'short'], F: ['weekday', 'narrow'], G: ['weekday', 'narrow'], H: ['hour', 'numeric'], HH: ['hour', '2-digit'], m: ['minute', 'numeric'], mm: ['minute', '2-digit'], s: ['second', 'numeric'], ss: ['second', '2-digit'], a: ['dayPeriod', undefined], b: ['dayPeriod', undefined], t: ['timeZoneName', undefined] };
  const coded = p => p.split(/[{}]/).map((x, i) => i % 2 ? [...CODED[x], x] : x).filter(x => x !== '');
  function tongueDay(L, { weekday: w, year: y, month: m, day: d }) {
    if (!w && !y && !m && !d) return '';
    const sm = m ? { numeric: 1, '2-digit': 2, short: 3, long: 4, narrow: 5 }[m] : '', own = L.dp[(!w ? '' : w === 'long' ? 'E' : w === 'short' ? 'e' : 'F') + (!y ? '' : y === 'numeric' ? 'y' : 'Y') + sm + (!d ? '' : d === 'numeric' ? 'd' : 'D')];
    if (own !== undefined) return own;
    let p = L.dp[(w ? 'E' : '') + (y ? 'y' : '') + (sm === 2 ? 1 : sm) + (d ? 'd' : '')] ?? '';
    if (y === '2-digit') p = p.replace('{y}', '{yy}');
    if (d === '2-digit') p = p.replace('{d}', '{dd}');
    if (m === '2-digit') p = p.replace('{M}', '{MM}');
    if (w === 'short') p = p.replace('{E}', '{e}').replace('{C}', '{c}');
    return w === 'narrow' ? p.replace('{E}', '{G}').replace('{C}', '{F}') : p;
  }
  function tongueClock(L, cycle, { hour: h, minute: m, second: s }) {
    if (!h && !m && !s) return '';
    const c = !h ? '' : cycle < 'h2' ? 'h' : 'H', own = L.tp[c + (!h ? '' : h === 'numeric' ? 'j' : 'J') + (!m ? '' : m === 'numeric' ? 'n' : 'm') + (!s ? '' : s === 'numeric' ? 'x' : 's')];
    if (own !== undefined) return own;
    let p = L.tp[c + (h ? 'j' : '') + (m ? 'm' : '') + (s ? 's' : '')] ?? '';
    if (h === '2-digit') p = p.replace('{H}', '{HH}');
    return p;
  }
  // The whole of a date and time as one pattern. `style` is where the two styles are in their list, or -1.
  function tonguePattern(L, cycle, f, dateStyle, timeStyle) {
    const at = x => ['full', 'long', 'medium', 'short'].indexOf(x), usual = cycle === undefined || (cycle < 'h2') === (L.h < 'h2');
    const day = dateStyle ? L.ds[at(dateStyle)] : tongueDay(L, f);
    let time = timeStyle ? (usual ? L.ts : L.tx)[at(timeStyle)] : tongueClock(L, cycle, f);
    if (time && f.fractionalSecondDigits) time = time.replace(/\{ss?\}/, `$&${L.point[0]}{f}`);
    if (f.timeZoneName && !timeStyle) time = time ? L.zg.replace('{T}', L.zpad ? time.replace('{H}', '{HH}') : time) : '{t}';
    if (!day || !time) return day || time;
    const m = f.month, w = f.weekday ? 'E' : '', k = m === 'long' || m === 'narrow' ? 4 : m === 'short' ? 3 : m || f.day || f.year ? 1 : 0;
    const glue = dateStyle ? L.sg[at(dateStyle)] : (!f.minute && L.dt[k + w + 'h']) || (L.dt[k + w] ?? L.dt[k] ?? L.dt[1]);
    return glue.replace('{E}', f.weekday === 'long' ? '{E}' : '{e}').replace('{D}', day).replace('{T}', time);
  }
  const tongueName = (L, code, t) => code === 'a' || code === 'b' ? (code === 'a' ? L.ap : L.bp).split('|').findLast(x => +x.split(':')[0] <= t.hour).split(':')[1] : L[code].split('|')[/[EeCcFG]/.test(code) ? t.weekday : t.month];
  function tonguePlural(L, i, f, ordinal) {
    const k = +i, d = k % 10, h = k % 100, v = f.length;
    if (ordinal) return L.p === 'sv' && (d === 1 || d === 2) && h !== 11 && h !== 12 || L.p === 'hu' && (+`${i}.${f || 0}` === 1 || +`${i}.${f || 0}` === 5) || L.p === 'ro' && +`${i}.${f || 0}` === 1 ? 'one' : L.p === 'uk' && d === 3 && h !== 13 ? 'few' : 'other';
    const n = +`${i}.${f || 0}`, few = d > 1 && d < 5 && (h < 12 || h > 14);
    switch (L.p) {
      case 'ja': return 'other';
      case 'sv': return k === 1 && !v ? 'one' : 'other';
      case 'da': return n === 1 || n !== k && k < 2 ? 'one' : 'other';
      case 'pl': return v ? 'other' : k === 1 ? 'one' : few ? 'few' : 'many';
      case 'cs': return v ? 'many' : k === 1 ? 'one' : k > 1 && k < 5 ? 'few' : 'other';
      case 'ro': return k === 1 && !v ? 'one' : v || !n || n !== 1 && h > 0 && h < 20 ? 'few' : 'other';
      case 'ru': case 'uk': return v ? 'other' : d === 1 && h !== 11 ? 'one' : few ? 'few' : 'many';
      default: return n === 1 ? 'one' : 'other';
    }
  }
  // ── as far as the maker reads ──

  // ── numbers ──

  // A number is a whole one, written in `s`, times ten to the power `e`; `odd` is what has no digits.
  const plain = (minus, a, b, e) => ({ minus, s: (a + b).replace(/^0+(?=.)/, ''), e: e - b.length });
  function digitsOf(v) {
    if (Object(v) === v) { const f = v[Symbol.toPrimitive]; v = f != null ? f.call(v, 'number') : typeof v.valueOf?.() !== 'object' ? v.valueOf() : `${v}`; }
    if (typeof v === 'object' && v) { const w = v.valueOf(); v = typeof w === 'object' ? String(v) : w; }
    const m = typeof v === 'string' && /^\s*([+-]?)(?=\.?\d)(\d*)\.?(\d*)(?:e([+-]?\d{1,4}))?\s*$/i.exec(v);
    if (m) return plain(m[1] === '-', m[2], m[3], +(m[4] ?? 0));
    if (typeof v === 'bigint') return plain(v < 0n, String(v).replace('-', ''), '', 0);
    v = +v;
    if (!Number.isFinite(v)) return { minus: v < 0, odd: v === v ? '∞' : 'NaN' };
    const [, a, b = '', e = 0] = /^-?(\d+)(?:\.(\d+))?(?:e(.+))?$/.exec(String(v));
    return plain(v < 0 || Object.is(v, -0), a, b, +e);
  }
  const size = x => x.s === '0' ? 1 : x.s.length + x.e;
  // To the nearest ten to the power `p`.
  function cut(x, p, how, by) {
    const k = p - x.e;
    if (by > 1) {
      // To the nearest so many of them.
      const all = BigInt(x.s) * 10n ** BigInt(Math.max(0, -k)), one = BigInt(by) * 10n ** BigInt(Math.max(0, k)), q = all / one, twice = all % one * 2n, away = x.minus ? 'loor' : 'eil';
      const up = !twice ? false : how[0] !== 'h' ? how === 'expand' || how.slice(1) === away : twice === one ? how === 'halfExpand' || how.endsWith(away) || how === 'halfEven' && q % 2n === 1n : twice > one;
      return { minus: x.minus, s: String((up ? q + 1n : q) * BigInt(by)), e: p };
    }
    if (x.s === '0' || k <= 0) return x;
    const s = x.s.padStart(k + 1, '0'), q = s.slice(0, -k), rest = s.slice(-k), away = x.minus ? 'loor' : 'eil';
    const half = rest[0] === '5' && !/[1-9]/.test(rest.slice(1)), up = !/[1-9]/.test(rest) ? false : how[0] !== 'h' ? how === 'expand' || how.slice(1) === away : half ? how === 'halfExpand' || how.endsWith(away) || how === 'halfEven' && q.at(-1) % 2 : rest[0] >= '5';
    return { minus: x.minus, s: (up ? String(BigInt(q) + 1n) : q).replace(/^0+(?=.)/, ''), e: p };
  }
  const DIGITS = words('minimumFractionDigits maximumFractionDigits minimumSignificantDigits maximumSignificantDigits');
  const STEPS = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 2500, 5000];
  function setDigits(s, o, low, high) {
    s.minimumIntegerDigits = count(o.minimumIntegerDigits, 1, 21, 1);
    let [a, b, c, d] = DIGITS.map(k => o[k]);
    const by = s.roundingIncrement = count(o.roundingIncrement, 1, 5000, 1);
    if (!STEPS.includes(by)) wrong(`\`${by}\` is no \`roundingIncrement\``);
    s.roundingMode = pick(o, 'roundingMode', 'ceil floor expand trunc halfCeil halfFloor halfExpand halfTrunc halfEven', 'halfExpand');
    const by2 = s.roundingPriority = pick(o, 'roundingPriority', 'auto morePrecision lessPrecision', 'auto'), told = c !== undefined || d !== undefined, both = by2 !== 'auto';
    s.trailingZeroDisplay = pick(o, 'trailingZeroDisplay', 'auto stripIfInteger', 'auto');
    if (by !== 1) high = low;
    const [e, f] = [a, b]; a = b = undefined;
    if (told || both) { c = count(c, 1, 21, 1); d = count(d, c, 21, 21); }
    if (both || !told && (e !== undefined || f !== undefined || s.notation !== 'compact')) { a = count(e, 0, 100); b = count(f, 0, 100); a ??= Math.min(low, b ?? low); b ??= Math.max(high, a); if (a > b) wrong('fewer digits at most than at least'); }
    else if (!told) { a = b = 0; c = 1; d = 2; s.roundingPriority = 'morePrecision'; }
    if (by !== 1) { if (told || both || s.roundingPriority !== 'auto') refuse('a `roundingIncrement` goes with digits behind the point only'); if (a !== b) wrong('a `roundingIncrement` needs as many digits at least as at most'); }
    [a, b, c, d].forEach((v, k) => { if (v !== undefined) s[DIGITS[k]] = v; });
  }
  // Rounded as `s` asks: the digits before and after the point, and how many there are before it.
  function rounded(s, x) {
    const [a, b, c, d] = DIGITS.map(k => s[k]), top = size(x), sig = d !== undefined && (b === undefined || top - d <= -b === (s.roundingPriority !== 'lessPrecision')), y = cut(x, sig ? top - d : -b, s.roundingMode, s.roundingIncrement), least = sig ? Math.max(0, c - size(y)) : a;
    const all = (y.e > 0 && y.s !== '0' ? y.s + '0'.repeat(y.e) : y.s).padStart(1 - y.e, '0'), at = all.length + Math.min(y.e, 0);
    const f = all.slice(at).replace(/0+$/, '');
    return { i: all.slice(0, at).padStart(s.minimumIntegerDigits, '0'), f: f || s.trailingZeroDisplay !== 'stripIfInteger' ? f.padEnd(least, '0') : '', size: y.s === '0' ? 0 : size(y) };
  }
  function plural(L, { i, f }, ordinal, e = 0) {
    // With a power of ten it goes by the number itself: "1E4 bits".
    if (e > 0) { f = f.padEnd(e, '0'); i += f.slice(0, e); f = f.slice(e); }
    if (L.p) return tonguePlural(L, i, f, ordinal);
    const k = +i;
    if (ordinal) return f ? 'other' : english(L) ? (k % 100 > 10 && k % 100 < 14 ? '' : ['', 'one', 'two', 'few'][k % 10]) || 'other' : L.of === fr && k === 1 ? 'one' : L.of === it && [8, 11, 80, 800].includes(k) ? 'many' : 'other';
    return (L.of === fr || L.of === pt ? k < 2 : k === 1 && (L.of === es ? !+f : !f)) ? 'one' : [fr, es, it, pt].includes(L.of) && !f && k && /0{6}$/.test(i) ? 'many' : 'other';
  }
  const signIn = (list, code) => { const s = words(list).find(w => w.startsWith(code)); return s && spaced(s.slice(3) || code); };
  function newNumbers(l, o) {
    o = asked(o);
    const { tag, L, ext } = settle(l, o); usualOnly(pick(o, 'numberingSystem') ?? ext('nu'), 'latn', 'digits of');
    const style = pick(o, 'style', 'decimal percent currency unit', 'decimal'), s = { L, locale: tag, numberingSystem: 'latn', style, plus: '-#', less: '-#' };
    let code = pick(o, 'currency'); const show = pick(o, 'currencyDisplay', 'code symbol narrowSymbol name', 'symbol'), book = pick(o, 'currencySign', 'standard accounting', 'standard'), unit = pick(o, 'unit'), wide = pick(o, 'unitDisplay', 'short narrow long', 'short');
    if (code !== undefined && !/^[a-z]{3}$/i.test(code)) wrong(`\`${code}\` is no currency`);
    if (unit !== undefined && !unit.split('-per-').every((u, k) => k < 2 && MEASURES.has(u))) wrong(`\`${unit}\` is no unit`);
    s.notation = pick(o, 'notation', 'standard scientific engineering compact', 'standard');
    const compact = s.notation === 'compact';
    let low = 0, high = style === 'percent' ? 0 : 3;
    if (style === 'currency') {
      if (!code) refuse('which currency?');
      code = code.toUpperCase(); Object.assign(s, { currency: code, currencyDisplay: show, currencySign: book, plus: book === 'accounting' && L.ahead || L.money, less: book === 'accounting' && L.book || L.money });
      if (s.notation === 'standard') { const c = signIn(CENTS, code); low = high = c ? +c || 0 : 2; }
      s.point = L.coin; if (code === 'EUR' && L.euro) { s.point = '.,'; s.plus = s.less = '-c#'; } else if (L.below && s.less === L.money) s.less = L.below;
      s.mark = signIn(L.signs, code);
      if (!s.mark && show !== 'code') { s.mark = signIn(US.signs, code); if (s.mark && !english(L) && !L.dp) n.missing(`the sign of \`${code}\` in \`${tag}\``); }
      if (show === 'narrowSymbol') s.mark = L.dp && (signIn(L.narrow ?? '', code) ?? signIn(tongueSigns(), code)) || (signIn(NARROW, code) ?? s.mark?.replace(/^(?!R)[A-Z]+(?=[$¥])|(?<=[$£])[A-Z]+$/, ''));
      if (show === 'code' || !s.mark) s.mark = code;
      if (show === 'name') { n.missing(`the name of \`${code}\``); s.plus = s.less = '-#u'; s.names = [' ' + code, ' ' + code]; }
      else if (/c#/.test(L.money) && /[^\p{S}]$/u.test(s.mark)) { s.plus = s.plus.replace('c', 'c~'); if (!L.below) s.less = s.less.replace('c', 'c~'); }
    }
    if (style === 'unit') { if (!unit) refuse('which unit?'); s.unit = unit; s.unitDisplay = wide; s.plus = s.less = '-#u'; s.names = measured(L, unit, wide, tag); }
    if (style === 'percent' || unit === 'percent' && wide !== 'long' && style === 'unit') s.plus = s.less = L.percent ?? (L.of === de || L.of === fr || L.of === es ? '-#~%' : '-#%');
    setDigits(s, o, low, high);
    const c = pick(o, 'compactDisplay', 'short long', 'short');
    if (compact) {
      s.compactDisplay = c;
      const long = c === 'long' && style !== 'currency';
      if (long && !english(L)) n.missing(`\`compactDisplay: 'long'\` in \`${tag}\``);
      s.steps = words(long && english(L) ? '4:3:~thousand 7:6:~million 10:9:~billion 13:12:~trillion' : L.big).map(w => { const [from, p, name] = w.split(':'); return [+from, +p, long ? name.replace('~', ' ') : spaced(name)]; });
    }
    const g = o.useGrouping;
    s.useGrouping = g === undefined || g === 'true' || g === 'false' ? compact ? 'min2' : 'auto' : g === true ? 'always' : g ? pick(o, 'useGrouping', 'min2 auto always') : false;
    s.signDisplay = pick(o, 'signDisplay', 'auto never always exceptZero negative', 'auto');
    return s;
  }
  // The names a unit has in Britain where those are others.
  const BRITISH = new Map(words('kilometer:km centimeter:cm millimeter:mm meter:m liter:l milliliter:ml hour:hr/hrs:h minute:min/mins:m second:sec/secs:s fahrenheit:!°F:°F:degree_Fahrenheit/degrees_Fahrenheit gallon:US_gal:USgal:US_gallon/US_gallons fluid-ounce:US_fl_oz:US_fl_oz:US_fluid_ounce/US_fluid_ounces percent:!%:%:per_cent/per_cent pound:lb:lb stone:st:st:stone/stone mile-scandinavian:smi:smi:Scandinavian_mile/Scandinavian_miles')
    .map(w => { const [k, a, b, c] = w.replace(/_/g, ' ').split(':'), long = k.replace(/er$/, x => /(met|lit)er$/.test(k) ? 're' : x); return [k, { short: a, narrow: '!' + (b ?? a), long: c ?? `${long}/${long}s` }]; }));
  // What comes after a number for one and for more of a unit.
  function measured(L, unit, wide, tag) {
    const [one, per] = unit.split('-per-'), named = (u, w) => (L.of === GB && BRITISH.get(u) || MEASURES.get(u))[w].split('/'), long = wide === 'long';
    // Other letters than ours have other short names; a percentage has its sign alone.
    if (L.dp ? unit !== 'percent' || wide === 'long' : !english(L) && !(wide === 'short' && /^((kilo|centi|milli)?(gram|meter)|(kilo|mega|giga)byte|percent)$/.test(unit))) n.missing(`the unit \`${unit}\` (${wide}) in \`${tag}\``);
    const tail = !per ? '' : long ? ` per ${named(per, wide)[0]}` : '/' + (per === 'minute' ? 'min' : /^(second|hour|day|week|month|year)$/.test(per) ? per[0] : named(per, 'short')[0]);
    const whole = long ? undefined : { 'mile-per-hour': 'mph', 'mile-per-gallon': L.of !== GB ? 'mpg' : wide === 'narrow' ? 'mpgUS' : 'mpg US' }[unit], [a, b = a] = whole ? [(wide === 'narrow' ? '!' : '') + whole] : named(one, wide);
    if (L.of === fr && !long && /byte$/.test(one)) return measured({ ...L, of: undefined }, unit, wide, tag).map(t => t.replace(/^ /, L.point[1] === '~' ? '\u00a0' : '\u202f').replace(/B|byte/, 'o'));
    return [a, b].map(t => (t[0] === '!' ? t.slice(1) : (L.of === fr && L.point[1] !== '~' ? '\u202f' : L.point[1] === '~' && L.of === fr ? '\u00a0' : ' ') + t) + (whole ? '' : tail));
  }
  // The number itself as `[type, value]`s, and what the text around it depends on.
  function laidOut(s, x) {
    if (x.odd) return { minus: x.minus, one: 1, core: [[x.odd === 'NaN' ? 'nan' : 'infinity', x.odd === 'NaN' && s.L.nan || x.odd]], nan: x.odd === 'NaN', odd: true, tail: '' };
    if (s.style === 'percent') x = { ...x, e: x.e + 2 };
    const { L, notation } = s, usual = notation === 'standard', power = notation[0] === 's' && !usual || notation[0] === 'e', short = p => rounded(s, { ...x, e: x.e - p });
    const find = k => power ? [k, notation[0] === 'e' ? Math.floor((k - 1) / 3) * 3 : k - 1, ''] : s.steps.findLast(w => k >= w[0]) ?? [0, 0, ''];
    let to = usual || x.s === '0' ? [0, 0, ''] : find(size(x)), r = short(to[1]);
    // 999,999 becomes a thousand thousands, which is a million.
    if (!usual && r.size + to[1] > size(x)) { to = find(r.size + to[1]); r = short(to[1]); }
    const { i, f } = r, point = s.point ?? L.point, g = s.useGrouping, two = L.lakh ? 2 : 3, first = g && i.length >= (g === 'min2' || g === 'auto' && L.two ? 5 : 4) ? (i.length - 3) % two || two : i.length, core = [['integer', i.slice(0, first)]];
    for (let k = first, to; k < i.length; k = to) { to = i.length - k > 3 ? k + two : i.length; core.push(['group', spaced(point[1])], ['integer', i.slice(k, to)]); }
    if (f) core.push(['decimal', point[0]], ['fraction', f]);
    if (power) core.push(['exponentSeparator', L.exp ?? 'E'], ['exponentMinusSign', to[1] < 0 ? L.minus ?? '-' : ''], ['exponentInteger', String(Math.abs(to[1]))]);
    if (to[2]) core.push(['literal', /^\s?/.exec(to[2])[0]], ['compact', to[2].trimStart()]);
    return { minus: x.minus, zero: !+(i + f), one: plural(L, r, false, to[1]) === 'one' ? 0 : 1, core, tail: to[2] };
  }
  // The text around a number: what comes before it and what comes after.
  function around(s, x, about = '') {
    const d = s.signDisplay, sign = d === 'never' || x.zero && (d === 'exceptZero' || d === 'negative') ? '' : x.minus ? '-' : d === 'always' || d === 'exceptZero' && !x.nan ? '+' : '', out = [[], []];
    let to = out[0];
    for (const c of x.tail && s.currency ? s.plus.replace('c~-', '-c~') : sign === '-' ? s.less : s.plus) {
      if (c === '#') to = out[1];
      else if (c === '-') to.push(['approximatelySign', about], sign === '-' ? ['minusSign', s.L.minus ?? sign] : ['plusSign', sign]);
      else if (c === 'c') to.push(['currency', s.mark]);
      else if (c === 'u') { const w = s.names[x.one], gap = /^\s?/.exec(w)[0]; to.push(['literal', gap], [s.unit ? 'unit' : 'currency', w.slice(gap.length)]); }
      // Letters keep away from digits only.
      else if (c !== '~' || !x.odd || s.L.point !== '.,') to.push([c === '%' ? s.unit ? 'unit' : 'percentSign' : 'literal', spaced(c)]);
    }
    return out;
  }
  const numberParts = (s, v, about) => { const x = laidOut(s, digitsOf(v)), [a, b] = around(s, x, about); return [...a, ...x.core, ...b]; };
  function numberRange(s, a, b) {
    if (a === undefined || b === undefined) refuse('from where to where?');
    const x = laidOut(s, digitsOf(a)), y = laidOut(s, digitsOf(b)), { dash, about } = s.L;
    if (x.nan || y.nan) wrong('no range goes to `NaN`');
    if (textOf(numberParts(s, a)) === textOf(numberParts(s, b))) return partsOf(numberParts(s, a, about), SHARED);
    if (english(s.L) || s.L.of === es) y.one = 1;
    const [p, q] = around(s, x), [r, t] = around(s, y), names = s.names ? [q, t].map(w => w.splice(0))[1] : [], A = textOf(p) + textOf(q) + x.tail;
    // What stands around both is written once when it is more than one character.
    const once = A.length > 1 && s.unit !== 'percent' && A === textOf(r) + textOf(t) + y.tail, line = partsOf([['literal', !once && A || /^[se][cn]/.test(s.notation) ? ` ${dash.trim()} ` : dash]], SHARED);
    if (once && x.tail) x.core.splice(-2);
    return once ? [...partsOf(p, SHARED), ...partsOf(x.core, START), ...line, ...partsOf(y.core, END), ...partsOf([...t, ...names], SHARED)] : [...partsOf([...p, ...x.core, ...q], START), ...line, ...partsOf([...r, ...y.core, ...t], END), ...partsOf(names, SHARED)];
  }

  // ── dates ──

  const N = 'numeric', TWO = '2-digit', BOTH = TWO + ' ' + N, TEXT = 'narrow short long', STYLES = 'full long medium short';
  const FIELDS = { weekday: TEXT, era: TEXT, year: BOTH, month: BOTH + ' ' + TEXT, day: BOTH, dayPeriod: TEXT, hour: BOTH, minute: BOTH, second: BOTH, fractionalSecondDigits: '', timeZoneName: 'short long shortOffset longOffset shortGeneric longGeneric' };
  // `need`: 1 for dates, 2 for times, 3 for both.
  function newDates(l, o, need) {
    o = asked(o);
    const { tag, L, ext } = settle(l, o), f = make(null), usual = need ?? 1; need ??= 3;
    usualOnly(pick(o, 'calendar') ?? ext('ca'), 'gregory', 'the calendar'); usualOnly(pick(o, 'numberingSystem') ?? ext('nu'), 'latn', 'digits of');
    const h12 = o.hour12, hc = pick(o, 'hourCycle', 'h11 h12 h23 h24', /^h(1[12]|2[34])$/.exec(ext('hc'))?.[0]), [timeZone, shift] = zoneOf(o.timeZone);
    for (const k in FIELDS) { let v = o[k]; if (v !== undefined) f[k] = k[0] === 'f' ? count(v, 1, 3) : pick({ [k]: v }, k, FIELDS[k]); }
    if (!/^(basic|best fit)$/.test(o.formatMatcher ?? 'basic')) wrong('no such `formatMatcher`');
    const dateStyle = pick(o, 'dateStyle', STYLES), timeStyle = pick(o, 'timeStyle', STYLES), s = { L, locale: tag, calendar: 'gregory', numberingSystem: 'latn', timeZone, shift, f, dateStyle, timeStyle };
    if (dateStyle || timeStyle) {
      if (Object.keys(f).length || dateStyle && need === 2 || timeStyle && need === 1) refuse('this style does not go here');
      if (dateStyle) {
        const brief = dateStyle === 'short';
        Object.assign(f, { year: N, month: dateStyle === 'medium' ? 'short' : 'long', day: N });
        if (dateStyle === 'full') f.weekday = 'long';
        if (brief || dateStyle === 'medium' && (L.of === de || L.dates?.split('|')[4])) { f.month = N; if (L.of === de || L.of === LANGS.nl) f.month = f.day = TWO; if (brief && L.tiny) f.year = TWO; }
      }
      if (timeStyle) { f.hour = f.minute = N; if (timeStyle !== 'short') { f.second = N; if (timeStyle !== 'medium') f.timeZoneName = timeStyle === 'full' ? 'long' : 'short'; } }
    } else if (!(need & 1 && (f.weekday || f.year || f.month || f.day)) && !(need & 2 && (f.dayPeriod || f.hour || f.minute || f.second || f.fractionalSecondDigits))) { if (usual & 1) f.year = f.month = f.day = N; if (usual & 2) f.hour = f.minute = f.second = N; }
    for (const k of ['era', 'dayPeriod']) if (f[k] && !english(L)) n.missing(`\`${k}\` (${f[k]}) in \`${tag}\``);
    if (!L.dp && (f.day && f.year && !f.month || f.hour && f.second && !f.minute || f.month && f.weekday && !f.day)) n.missing(`a date with only \`${Object.keys(f).join('`, `')}\``);
    if (f.hour) s.hourCycle = h12 === undefined ? hc ?? L.h ?? (L.half ? 'h12' : 'h23') : h12 ? tag === 'ja' ? 'h12' : L.h12 ?? 'h12' : 'h23';
    // What ICU makes of the date then is another pattern.
    if (dateStyle && timeStyle && /^(ja|zh)/.test(tag) && (s.hourCycle < 'h2') !== (L.h < 'h2')) n.missing(`\`dateStyle\` with the other hours in \`${tag}\``);
    s.pattern = patternOf(s, f);
    return s;
  }
  // The name of a zone, and how many minutes it is ahead when that is always the same.
  function zoneOf(z) {
    if (z === undefined) z = n.zone();
    z = String(z);
    const m = /^([+-])([01]\d|2[0-3]):?([0-5]\d)?$/.exec(z), t = m && +m[2] * 60 + +(m[3] ?? 0);
    if (m) return [`${t ? m[1] : '+'}${m[2]}:${m[3] ?? '00'}`, m[1] === '-' ? -t : t];
    const name = n.zoneNamed(z) ?? wrong(`\`${z}\` is no time zone`);
    return [name, name === 'UTC' ? 0 : undefined];
  }
  // Short names for winter, for summer and for both, in the languages that have them.
  const EUROPE = 'Central_European:CET:CEST:CET Eastern_European:EET:EEST:EET Western_European:WET:WEST:WET', MEAN = ' Greenwich_Mean:GMT::';
  const STATES = 'Eastern:EST:EDT:ET Central:CST:CDT:CT Mountain:MST:MDT:MT Pacific:PST:PDT:PT Atlantic:AST:ADT:AT Alaska:AKST:AKDT:AKT Hawaii-Aleutian:HAST:HADT:HAT' + MEAN;
  const BRIEF = new Map([[US, STATES], [GB, EUROPE + MEAN + ' Gulf:GST::'], [LANGS.nl, `${EUROPE} ${STATES}`], [de, 'Central_European:MEZ:MESZ:MEZ Eastern_European:OEZ:OESZ:OEZ Western_European:WEZ:WESZ:WEZ'], [es, EUROPE + MEAN], [it, EUROPE], [pt, 'Brasilia:BRT:BRST: Amazon:AMT:AMST: Acre:ACT:ACST:']]);
  // Long ones in other languages than English: how winter, summer and both are said, the zones of Europe and North America, and four by themselves.
  const FAR = new Map([
    [LANGS.nl, 'standaard|zomer|;Midden-Europese ~tijd|Oost-Europese ~tijd|West-Europese ~tijd|Eastern-~tijd|Central-~tijd|Mountain-~tijd|Pacific-~tijd;gecoördineerde wereldtijd|Greenwich Mean Time|Britse zomertijd|Ierse standaardtijd'],
    [de, 'Normalzeit|Sommerzeit|Zeit;Mitteleuropäische ~|Osteuropäische ~|Westeuropäische ~|Nordamerikanische Ostküsten-~|Nordamerikanische Zentral-~|Rocky-Mountains-~|Nordamerikanische Westküsten-~;Koordinierte Weltzeit|Mittlere Greenwich-Zeit|Britische Sommerzeit|Irische Sommerzeit'],
    [fr, 'heure normale|heure d’été|heure;~ d’Europe centrale|~ d’Europe de l’Est|~ d’Europe de l’Ouest|~ de l’Est nord-américain|~ du centre nord-américain|~ des Rocheuses|~ du Pacifique nord-américain;temps universel coordonné|heure moyenne de Greenwich|heure d’été britannique|heure d’été irlandaise'],
    [es, 'hora estándar|hora de verano|hora;~ de Europa central|~ de Europa oriental|~ de Europa occidental|~ oriental|~ central|~ de las Montañas Rocosas|~ del Pacífico;tiempo universal coordinado|hora del meridiano de Greenwich|hora de verano británica|hora de verano de Irlanda'],
    [it, 'Ora standard|Ora legale|Ora;~ dell’Europa centrale|~ dell’Europa orientale|~ dell’Europa occidentale|~ orientale USA|~ centrale USA|~ Montagne Rocciose USA|~ del Pacifico USA;Tempo coordinato universale|Ora del meridiano di Greenwich|Ora legale del Regno Unito|Ora legale dell’Irlanda'],
    [pt, 'Horário Padrão|Horário de Verão|Horário;~ da Europa Central|~ da Europa Oriental|~ da Europa Ocidental|~ do Leste|~ Central|~ das Montanhas|~ do Pacífico;Horário Universal Coordenado|Horário do Meridiano de Greenwich|Horário de Verão Britânico|Horário Padrão Irlandês'],
  ]);
  const LANDS = 'Central European|Eastern European|Western European|Eastern|Central|Mountain|Pacific'.split('|'), ALONE = ['Coordinated Universal Time', 'Greenwich Mean Time', 'British Summer Time', 'Irish Standard Time'];
  // One of the English names as the language has it; `k` is 0 in winter, 1 in summer and 2 for both.
  function zoneSaid(s, name, k) {
    if (!name || english(s.L)) return s.L.of === GB ? name.replace('St. ', 'St ') : name;
    if (s.L.utc) { if (name === ALONE[0]) return s.L.utc; n.missing(`the name of the time zone \`${name}\` in \`${s.locale}\` (it is the English one)`); return name; }
    const [how, lands, alone] = FAR.get(s.L).split(';').map(x => x.split('|')), i = ALONE.indexOf(name), at = LANDS.indexOf(name.replace(/( Standard| Summer| Daylight)? Time$/, ''));
    if (i >= 0) return alone[i];
    if (at >= 0) return lands[at].replace('~', how[k]).replace(/(küsten|Zentral)-Zeit/, '$1zeit');
    n.missing(`the name of the time zone \`${name}\` in \`${s.locale}\` (it is the English one)`);
    return name;
  }
  function zoneText(s, w, t) {
    const { L, timeZone } = s, long = w.startsWith('long'), a = Math.abs(t.ahead) / 6e4, h = Math.floor(a / 60), m = Math.floor(a % 60), sec = Math.round(a * 60 % 60);
    const colon = L.colon ?? ':', offset = `${L.gmt ?? (L.of === fr ? 'UTC' : 'GMT')}${t.ahead < 0 ? L.tzm ?? L.minus ?? (L.of === fr ? '−' : '-') : '+'}${long ? `${two(h)}${colon}${two(m)}` : h + (m || sec ? colon + two(m) : '')}${sec ? colon + two(sec) : ''}`;
    if (w.endsWith('Offset') || /^([+-]|Etc)|\d/.test(timeZone)) return offset;
    if (timeZone === 'UTC') return w === 'short' ? 'UTC' : w === 'long' ? zoneSaid(s, ALONE[0], 0) : offset;
    const [std, summer, both, place, inner, how, now] = n.zoneWords(timeZone, t.at), stem = std.replace(/( Standard)? Time$/, '').replaceAll(' ', '_');
    const row = long ? undefined : L.of === US && timeZone === 'Pacific/Honolulu' ? ['', 'HST', 'HDT', 'HST'] : words(L.zones ?? BRIEF.get(L.of) ?? '').map(x => x.split(':')).find(x => x[0] === stem);
    const name = k => long ? zoneSaid(s, [std, summer, both][k], k) : k === 1 && summer === 'British Summer Time' ? L.of === GB && 'BST' : [std, summer, std][k] && row?.[k + 1];
    if (!w.endsWith('Generic')) return name(now ? 1 : 0) || offset;
    // `Central European Time`; where the clocks are never moved the name for winter; and by the place when there is no such name.
    const winter = (how === '0' || how === '3') && name(0), all = winter || name(2);
    if (all && (how < '2' || all !== name(2))) return all;
    if (!english(L)) n.missing(`the name of the ${all ? `place \`${inner}` : `time zone \`${place} Time`}\` in \`${s.locale}\` (it is the English one)`);
    return all ? `${all} (${inner})` : `${L.of === GB ? place.replace('St. ', 'St ') : place} Time`;
  }
  // The pieces of a date in order: texts, and `[part, width]`s; a third says that it does not stand alone.
  function patternOf(s, f) {
    if (s.L.dp) return coded(tonguePattern(s.L, s.hourCycle, f, s.f === f ? s.dateStyle : undefined, s.f === f ? s.timeStyle : undefined)).map(p => p[0] === 'fractionalSecond' ? [p[0], +f.fractionalSecondDigits] : p[0] === 'timeZoneName' ? [p[0], f.timeZoneName] : p);
    const a = datePattern(s, f), b = timePattern(s, f); return a.length && b.length ? [...a, joint(s.L, f), ...b] : [...a, ...b];
  }
  const joint = (L, { weekday: w, month: m, day, year, hour, minute }) => w && !day && !m && !year ? L.of === US ? ' ' : hour && !minute && L.of !== fr ? ', ' : L.after : m === 'long' ? L.of === es && w ? ', ' : L.at : L.of === fr && (!m || m === N || m === TWO) ? ' ' : ', ';
  function datePattern({ L, dateStyle }, { weekday: w, era, year: y, month: m, day: d, minute }) {
    const D = ['day', d], M = ['month', m, d || y], Y = ['year', y], W = ['weekday', w, d || minute];
    let out = [];
    if (m === 'short' && d && L.digits && !dateStyle) out = y ? [D, '/', ['month', TWO], '/', Y] : [D, '/', ['month', TWO]];
    else if (m && m !== N && m !== TWO) { const [a, b] = m !== 'long' && (!dateStyle && (w && L.dayed || (y || L.dates) && L.said) || L.brief) || L.join || []; out = L.of === US ? [M, ...d ? [' ', D] : [], ...y ? [d ? ', ' : ' ', Y] : []] : [...d ? [D, a] : [], M, ...y ? [b, Y] : []]; }
    else if (m && d && L.dates) { const all = L.dates.split('|'); out = (!y ? all[2] : dateStyle === 'medium' ? all[4] : dateStyle ? all[3] : d === TWO || m === TWO ? all[1] : all[0]).match(/([a-zA-Z])\1*|[^a-zA-Z]+/g).map(p => p[0] === 'y' ? ['year', p[1] || y === TWO && !dateStyle ? TWO : N] : p[0] === 'M' ? ['month', p[1] ? TWO : N] : p[0] === 'd' ? ['day', p[1] ? TWO : N] : p); }
    else if (m) {
      if (L.of === es && !(d && y)) { M[1] = N; D[1] = d && N; }
      if (L.pad && (y && !d || d && (w || d === m))) { M[1] = TWO; D[1] = d && TWO; }
      out = (L.of === US ? [M, D, Y] : [D, M, Y]).filter(p => p[1]).flatMap((p, k) => k ? [L.of === de && !d ? '/' : L.sep, p] : [p]);
      if (L.of === de && d && !y) out.push('.');
    } else out = [...y ? [Y] : [], ...y && d ? [' '] : [], ...d ? [D] : [], ...d && L.of === de && w ? ['.'] : []];
    if (era) out.push(...out.length ? [' '] : [], ['era', era]);
    return !w ? out : !out.length ? [W] : d && (m || L.of !== US) ? [W, (w === 'long' && !(L.half && dateStyle) ? L.apart : undefined) || (!y && L.near) || (L.of === GB && !y || L.of === es && !m ? ' ' : L.after), ...out] : [...out, ' ', W];
  }
  function timePattern({ L, hourCycle, timeStyle }, { hour, minute, second, fractionalSecondDigits: frac, dayPeriod: by, timeZoneName: z, weekday: w, day }) {
    const out = [], half = hour && hourCycle < 'h2', asIs = L.of === es || L.of === it && !minute || (half ? L.half || !timeStyle : !L.half && minute === TWO && (second ? second === TWO : !z) && (!w || day));
    if (hour) out.push(['hour', asIs ? hour : TWO]);
    if (minute) out.push(...hour ? [L.clock?.[0] ?? ':'] : [], ['minute', hour || second ? TWO : N]);
    if (second) out.push(...hour || minute ? [L.clock?.[1] ?? ':'] : [], ['second', minute ? TWO : N], ...frac ? [L.point[0]] : L.clock ? [L.clock[2]] : []);
    if (frac) out.push(['fractionalSecond', +frac]);
    if (half || by && !hour) out.push(...out.length ? [' '] : [], ['dayPeriod', english(L) ? by : undefined]);
    if (hour && !half && !minute && L.hour) out.push(L.hour);
    if (z) out.push(...out.length ? [' '] : [], ['timeZoneName', z]);
    return out;
  }
  function whenOf(s, t) {
    t = t === undefined ? Date.now() : Number(t);
    if (!(Math.abs(t) <= 864e13)) wrong('this is no time');
    const ahead = s.shift === undefined ? n.zoneAhead(s.timeZone, t) : s.shift * 6e4, d = new Date(t + ahead), y = d.getUTCFullYear(), hour = d.getUTCHours();
    return { at: t, ahead, full: y, year: y > 0 ? y : 1 - y, month: d.getUTCMonth(), day: d.getUTCDate(), weekday: d.getUTCDay(), noon: hour < 12, hour, minute: d.getUTCMinutes(), second: d.getUTCSeconds(), fractionalSecond: d.getUTCMilliseconds() };
  }
  const two = k => String(k).padStart(2, '0');
  function fieldText(s, [k, w, amid], t) {
    const { L, hourCycle } = s;
    let v = t[k]; const h = t.hour;
    if (L.dp && (k === 'month' && w !== N && w !== TWO || k === 'weekday' || k === 'dayPeriod')) return tongueName(L, amid ?? (k === 'month' ? 'N' : k === 'weekday' ? 'E' : 'a'), t);
    if (k === 'month') { if (w === N || w === TWO) v++; else { const long = words(L.months)[v]; return w === 'long' ? long : w === 'narrow' ? long[0].toUpperCase() : L.short && (amid || L.of !== de) ? words(L.short)[v] : L.sept && v === 8 ? L.sept : long.slice(0, 3) + (L.dots ?? ''); } }
    if (k === 'weekday') { const long = words(L.days)[v]; return w === 'long' ? long : w === 'narrow' ? L.of === es && v === 3 ? 'X' : long[0].toUpperCase() : long.slice(0, L.day) + (L.of === de && amid ? '.' : L.dot ?? ''); }
    if (k === 'era') return (w === 'long' ? ['Before Christ', 'Anno Domini'] : w === 'short' ? ['BC', 'AD'] : 'BA')[t.full > 0 ? 1 : 0];
    if (k === 'dayPeriod') return !w ? words(L.halves)[h < 12 ? 0 : 1].replace('~', ' ') : h === 12 ? w === 'narrow' ? 'n' : 'noon' : h < 12 ? 'in the morning' : h < 18 ? 'in the afternoon' : h < 21 ? 'in the evening' : 'at night';
    if (k === 'fractionalSecond') return String(v).padStart(3, '0').slice(0, w);
    if (k === 'timeZoneName') return zoneText(s, w, t);
    if (k === 'hour') v = hourCycle === 'h11' ? h % 12 : hourCycle === 'h12' ? h % 12 || 12 : hourCycle === 'h24' ? h || 24 : h;
    return w === TWO ? two(v % (k === 'year' ? 100 : 1e6)) : String(v);
  }
  const dateParts = (s, pattern, t) => pattern.map(p => typeof p === 'string' ? ['literal', p] : [p[0], fieldText(s, p, t)]);
  function dateRange(s, a, b) {
    if (a === undefined || b === undefined) refuse('from when to when?');
    const x = whenOf(s, a), y = whenOf(s, b), { L } = s, f = { ...s.f }, off = k => x[k] !== y[k], en = english(L), far = off('full') ? 3 : off('month') ? 2 : off('day') ? 1 : 0;
    // A day or a time alone does not say how far apart two dates are.
    if (far && (f.hour || f.minute || f.second || f.day)) { if (!f.day && !f.month && !f.year && !f.weekday || far === 3) f.year ??= N; if (f.year && !s.f.year || far > 1) f.month ??= N; f.day ??= N; }
    const once = dateParts(s, patternOf(s, f), x);
    if (textOf(once) === textOf(dateParts(s, patternOf(s, f), y))) return partsOf(L.dp && !far ? dateParts(s, s.pattern, x) : once, SHARED);
    // Within a day the name of the zone is the short one, but for seconds without a date.
    if (!far && (!f.second || f.day || f.month || f.year || f.weekday)) f.timeZoneName &&= f.timeZoneName.replace(/^long(?!O)/, 'short');
    if (!en) n.missing(`\`formatRange\` of dates as short as it can be in \`${s.locale}\``);
    else { if (f.hour) f.hour = L.of === US || s.hourCycle < 'h2' ? N : TWO; else for (const k of L.of === US ? ['day', 'month'] : ['day']) if (f[k] === TWO) f[k] = N; }
    const all = patternOf({ ...s, timeStyle: undefined }, f), at = k => all.findIndex(p => p[0] === k), hour = at('hour');
    if (L.of === GB && f.weekday && f.day && all[1] === L.after && hour < 0) all[1] = ' ';
    let i = 0, j = all.length;
    // Within a day the date is written once, and in English the month and the year are too: `Mar 5 – 8, 2026`.
    if (!far) { i = Math.max(hour, 0); if (hour > 0 && !L.dp && all[i - 1][0] !== 'literal' && L.of !== fr && L.of !== pt) all[i - 1] = ', '; if (en && !f.second && f.hour) j = at(off('noon') && at('dayPeriod') > 0 ? 'dayPeriod' : f.minute ? 'minute' : 'hour') + 1; }
    else if (en && far < 3 && hour < 0 && !f.minute && !f.second && !f.dayPeriod && !f.era && f.day && f.month !== N && f.month !== TWO) { const spots = ['day', ...f.weekday ? ['weekday', 'month'] : far > 1 ? ['month'] : []].map(at).filter(k => k >= 0); i = Math.min(...spots); j = Math.max(...spots) + 1; }
    return [...partsOf(dateParts(s, all.slice(0, i), x), SHARED), ...partsOf(dateParts(s, all.slice(i, j), x), START), { type: 'literal', value: L.of === GB && !far && f.hour && !f.second && s.hourCycle > 'h2' ? '–' : DASH, ...SHARED }, ...partsOf(dateParts(s, all.slice(i, j), y), END), ...partsOf(dateParts(s, all.slice(j), x), SHARED)];
  }

  // ── the classes ──

  const Intl = {}, INSIDE = hidden('intl');
  const show = (s, keys) => { const o = {}; for (const k of words(keys)) if (s[k] !== undefined) o[k] = s[k]; return o; };
  const hang = (on, k, value) => define(on, k, { value, writable: true, configurable: true });
  // Adds a class. Its methods get what `begin` made of the language and the options first; `free` ones go without `new` too.
  function klass(name, free, begin, methods) {
    const C = { [name]: function (l, o) { if (!new.target && !free) refuse(`\`Intl.${name}\` goes with \`new\``); return define(new.target ? this : make(C.prototype), INSIDE, { value: [C, begin(l, o)] }); } }[name];
    const mine = x => x !== null && typeof x === 'object' && x[INSIDE]?.[0] === C ? x[INSIDE][1] : refuse(`this is not an \`Intl.${name}\``);
    define(C, 'length', { value: name === 'DisplayNames' ? 2 : 0 }); define(C, 'prototype', { writable: false });
    for (const [k, f] of Object.entries(methods)) {
      const length = { value: f.length - 1 };
      // `format` and `compare` can be passed on by themselves.
      if (k === 'format' && free || k === 'compare') define(C.prototype, k, { get: define(function () { const s = mine(this); return s.own ??= define(define((...a) => f(s, ...a), 'length', length), 'name', { value: '' }); }, 'name', { value: 'get ' + k }), configurable: true });
      else hang(C.prototype, k, define({ [k](...a) { return f(mine(this), ...a); } }[k], 'length', length));
    }
    hang(C, 'supportedLocalesOf', { supportedLocalesOf(l, o = undefined) { l = listOf(l); matcher(asked(o)); return l.filter(t => nearest(t)); } }.supportedLocalesOf);
    tagged(C, `Intl.${name}`);
    hang(Intl, name, C);
  }
  const ROUND = 'minimumIntegerDigits ' + DIGITS.join(' '), LAST = 'roundingIncrement roundingMode roundingPriority trailingZeroDisplay';
  klass('NumberFormat', true, (l, o) => newNumbers(l, o), {
    format: (s, v) => textOf(numberParts(s, v)), formatToParts: (s, v) => partsOf(numberParts(s, v)), formatRange: (s, a, b) => textOf(numberRange(s, a, b)), formatRangeToParts: numberRange,
    resolvedOptions: s => show(s, `locale numberingSystem style currency currencyDisplay currencySign unit unitDisplay ${ROUND} useGrouping notation compactDisplay signDisplay ${LAST}`),
  });
  klass('DateTimeFormat', true, (l, o) => newDates(l, o), {
    format: (s, t) => textOf(dateParts(s, s.pattern, whenOf(s, t))), formatToParts: (s, t) => partsOf(dateParts(s, s.pattern, whenOf(s, t))), formatRange: (s, a, b) => textOf(dateRange(s, a, b)), formatRangeToParts: dateRange,
    resolvedOptions(s) {
      const o = show(s, 'locale calendar numberingSystem timeZone hourCycle');
      if (s.hourCycle) o.hour12 = s.hourCycle < 'h2';
      if (!s.dateStyle && !s.timeStyle) for (const k in FIELDS) { const p = s.pattern.find(w => w[0] === k.replace('Digits', '')); if (p?.[1]) o[k] = p[1]; }
      return Object.assign(o, show(s, 'dateStyle timeStyle'));
    },
  });
  const kindOf = (s, v) => { const x = digitsOf(v); return x.odd ? 'other' : plural(s.L, rounded(s, x), s.type === 'ordinal'); };
  klass('PluralRules', false, (l, o) => {
    o = asked(o);
    const { L, tag } = settle(l, o), s = { L, locale: tag, type: pick(o, 'type', 'cardinal ordinal', 'cardinal'), notation: pick(o, 'notation', 'standard scientific engineering compact', 'standard') };
    setDigits(s, o, 0, 3);
    return s;
  }, {
    select: kindOf,
    selectRange(s, a, b) { if (a === undefined || b === undefined) refuse('from where to where?'); const [x, y] = [a, b].map(v => { v = Number(v); return v === v ? v : wrong('no range goes to `NaN`'); }); if (s.L.sr !== undefined) { const to = kindOf(s, b), odd = s.L.sr.split(' ').find(w => w.startsWith(`${kindOf(s, a)}-${to}:`)); return odd ? odd.split(':')[1] : to; } return x !== y && [US, GB, es].includes(s.L) ? 'other' : kindOf(s, b); },
    resolvedOptions: s => ({ ...show(s, 'locale type notation ' + ROUND), pluralCategories: s.L.cats ? words(s.type === 'ordinal' ? s.L.ocats : s.L.cats) : words('one two few many other').filter(k => k === 'other' || [1, 2, 3, 8, 1e6].some(i => plural(s.L, { i, f: '' }, s.type === 'ordinal') === k)), ...show(s, LAST) }),
  });
  const UNITS = words('year quarter month week day hour minute second'), SHORT = words('yr. qtr. mo. wk. day hr. min. sec.');
  let spans;
  function relative(s, v, unit) {
    v = Number(v); unit = `${unit}`.replace(/s$/, '');
    const k = UNITS.indexOf(unit), { L, style } = s, minus = v < 0 || Object.is(v, -0), short = k === 1 || L.of === US ? SHORT[k] : SHORT[k]?.replace('.', '');
    if (k < 0 || !Number.isFinite(v)) wrong(`\`${v}\` of \`${unit}\` is no time`);
    if (L.rel) {
      const t = L.rel[style].split('|')[k].split('~'), many = L.cats.split(' '), near = s.numeric === 'auto' && Number.isInteger(v) && v > -3 && v < 3 && t[2 * many.length + v + 2];
      if (near) return [['literal', near]];
      const abs = digitsOf(Math.abs(v)), x = laidOut(s.number, abs), [a, b] = t[(minus ? many.length : 0) + many.indexOf(plural(L, rounded(s.number, abs), false))].split('#');
      return [['literal', a], ...x.core.map(p => [...p, unit]), ['literal', b]];
    }
    if (!english(L)) {
      const t = (spans ??= timesElsewhere())[s.locale.slice(0, 2)], forms = (s.locale === 'pt-PT' ? (t[style] ?? t.short).replace(/(^|~|\|)em /g, '$1dentro de ') : t[style] ?? t.short).split('|')[k].split('~'), near = s.numeric === 'auto' && Number.isInteger(v) && v > -3 && v < 3 && forms[v + 6];
      if (near) return [['literal', near]];
      const x = laidOut(s.number, digitsOf(Math.abs(v))), [a, b] = forms[(minus ? 2 : 0) + x.one].split('#');
      return [['literal', a], ...x.core.map(p => [...p, unit]), ['literal', b]];
    }
    const near = s.numeric === 'auto' && [-1, 0, 1].includes(v) && (k === 4 ? ['yesterday', 'today', 'tomorrow'][v + 1] : k === 7 ? v ? '' : 'now' : !v || k < 4 ? `${['last', 'this', 'next'][v + 1]} ${style === 'long' || k > 4 ? unit : short}` : '');
    if (near) return [['literal', near]];
    const x = laidOut(s.number, digitsOf(Math.abs(v))), few = !x.one;
    const name = style === 'long' ? ` ${unit}${few ? '' : 's'}` : style === 'narrow' && L.of === US ? words('y q mo w d h m s')[k] : ' ' + (k === 4 && !few ? 'days' : k === 1 && L.of === GB ? 'qtr' : k === 1 && !few ? 'qtrs.' : short);
    return [['literal', minus ? '' : 'in '], ...x.core.map(p => [...p, unit]), ['literal', name + (minus ? ' ago' : '')]];
  }
  klass('RelativeTimeFormat', false, (l, o) => {
    o = asked(o);
    const { L, tag, ext } = settle(l, o); usualOnly(pick(o, 'numberingSystem') ?? ext('nu'), 'latn', 'digits of');
    return { L, locale: tag, style: pick(o, 'style', TEXT, 'long'), numeric: pick(o, 'numeric', 'always auto', 'always'), numberingSystem: 'latn', number: newNumbers(tag) };
  }, { format: (s, v, unit) => textOf(relative(s, v, unit)), formatToParts: (s, v, unit) => relative(s, v, unit).filter(p => p[1]).map(([type, value, unit]) => unit ? { type, value, unit } : { type, value }), resolvedOptions: s => show(s, 'locale style numeric numberingSystem') });
  function listed({ L, type, style }, list) {
    const all = []; for (const x of list ?? (list === null ? refuse('`null` is no list') : [])) all.push(typeof x === 'string' ? x : refuse('a list has texts in it'));
    const end = all.length - 1, unit = type === 'unit', or = type === 'disjunction';
    if (L.lists) {
      // What stands between two, between the first of more, and before the last.
      const [mid, last, both] = L.lists.split('|').slice(or ? 3 : 0);
      return all.flatMap((x, k) => [...k ? [['literal', k < end ? mid : end > 1 ? last : both]] : [], ['element', x]]);
    }
    let word = words(L.and)[or ? 1 : 0];
    if (style === 'short' && !or && !unit && L.of === US) word = '&';
    if (L.of === es) word = !or && /^h?i(?![ae])/i.test(all[end]) ? 'e' : or && /^(h?o|8|11(?!\d))/i.test(all[end]) ? 'u' : word;
    const comma = unit && style === 'narrow' ? ' ' : ', ', last = style === 'narrow' && !or || unit && english(L) ? comma : `${L.of === US && !L.plain && end > 1 ? ',' : ''} ${word} `;
    return all.flatMap((x, k) => [...k ? [['literal', k === end ? last : comma]] : [], ['element', x]]);
  }
  klass('ListFormat', false, (l, o) => {
    if (Object(o) !== o && o !== undefined) refuse('options are an object');
    o = asked(o);
    const { L, tag } = settle(l, o), s = { L, locale: tag, type: pick(o, 'type', 'conjunction disjunction unit', 'conjunction'), style: pick(o, 'style', TEXT, 'long') };
    if (!english(L) && (s.type !== 'disjunction' || L.lists) && (s.style !== 'long' || s.type === 'unit')) n.missing(`\`Intl.ListFormat\` (${s.type}, ${s.style}) in \`${tag}\``);
    return s;
  }, { format: (s, list) => textOf(listed(s, list)), formatToParts: (s, list) => partsOf(listed(s, list)), resolvedOptions: s => show(s, 'locale type style') });
  const order = String.prototype.localeCompare;
  function compared(s, a, b) {
    let two = [String(a), String(b)];
    const swap = (from, to) => { two = two.map(t => t.replace(from, to)); };
    if (s.ignorePunctuation) swap(/[\p{P}\s]/gu, '');
    if (s.numeric) { const most = Math.max(...two.flatMap(t => t.match(/\d+/g) ?? '').map(t => t.length)); swap(/\d+/g, m => m.padStart(most, '0')); }
    if (s.sensitivity === 'base' || s.sensitivity === 'case') { two = two.map(t => t.normalize('NFD')); swap(/\p{M}/gu, ''); }
    if (s.sensitivity === 'base' || s.sensitivity === 'accent') two = two.map(t => t.toLowerCase());
    return order.call(...two);
  }
  klass('Collator', true, (l, o) => {
    o = asked(o);
    const usage = pick(o, 'usage', 'sort search', 'sort'), { L, tag, ext } = settle(l, o), co = pick(o, 'collation') ?? ext('co'), caseFirst = pick(o, 'caseFirst', 'upper lower false', ext('kf') ?? 'false'), kn = ext('kn');
    if (co !== undefined && co !== 'default') n.missing(`the order \`${co}\``);
    // Most of the later languages have letters of their own in another place.
    if (L.dp && !/^(ru|el)/.test(tag)) n.missing(`the order of letters in \`${tag}\``);
    if (caseFirst === 'upper') n.missing('`caseFirst: \'upper\'`');
    return { locale: tag, usage, sensitivity: pick(o, 'sensitivity', 'base accent case variant', 'variant'), ignorePunctuation: !!o.ignorePunctuation, collation: 'default', numeric: o.numeric === undefined ? !!kn && kn !== 'false' : !!o.numeric, caseFirst };
  }, { compare: compared, resolvedOptions: s => show(s, 'locale usage sensitivity ignorePunctuation collation numeric caseFirst') });
  hang(Intl, 'getCanonicalLocales', { getCanonicalLocales(l) { return listOf(l); } }.getCanonicalLocales);
  // What a language is written in and where, for the common ones.
  const LIKELY = { en: 'Latn-US', nl: 'Latn-NL', de: 'Latn-DE', fr: 'Latn-FR', es: 'Latn-ES', it: 'Latn-IT', pt: 'Latn-BR', pl: 'Latn-PL', sv: 'Latn-SE', da: 'Latn-DK', nb: 'Latn-NO', no: 'Latn-NO', fi: 'Latn-FI', cs: 'Latn-CZ', sk: 'Latn-SK', hu: 'Latn-HU', ro: 'Latn-RO', tr: 'Latn-TR', id: 'Latn-ID', vi: 'Latn-VN', ca: 'Latn-ES', hr: 'Latn-HR', sl: 'Latn-SI', ru: 'Cyrl-RU', uk: 'Cyrl-UA', bg: 'Cyrl-BG', sr: 'Cyrl-RS', el: 'Grek-GR', he: 'Hebr-IL', ar: 'Arab-EG', fa: 'Arab-IR', ur: 'Arab-PK', hi: 'Deva-IN', bn: 'Beng-BD', th: 'Thai-TH', ja: 'Jpan-JP', ko: 'Kore-KR', zh: 'Hans-CN' };
  const EXTRAS = { calendar: 'ca', collation: 'co', firstDayOfWeek: 'fw', hourCycle: 'hc', caseFirst: 'kf', numeric: 'kn', numberingSystem: 'nu' };
  class Locale {
    constructor(tag, o) {
      if (typeof tag !== 'string' && (typeof tag !== 'object' || !tag)) refuse('a language is a text');
      const t = tag instanceof Locale ? tag.toString() : tidy(String(tag)), m = /^([a-z]{2,8})(?:-([A-Z][a-z]{3}))?(?:-([A-Z]{2}|\d{3}))?((?:-(?:[a-z\d]{5,8}|\d[a-z\d]{3}))*)/.exec(t);
      if (!m) wrong(`\`${tag}\` is no language`);
      const s = { language: m[1], script: m[2], region: m[3], variants: m[4] ?? '', more: {} }, u = /-u((?:-[a-z\d]{2,8})+)/.exec(t);
      if (u) { let k = ''; for (const w of u[1].slice(1).split('-')) if (w.length === 2) { k = w; s.more[k] = ''; } else if (k) s.more[k] += (s.more[k] && '-') + w; }
      if (o !== undefined) for (const k of ['language', 'script', 'region']) if (Object(o)[k] !== undefined) s[k] = tidy(k === 'language' ? String(o[k]) : 'und-' + o[k]).replace(/^und-/, '');
      if (o !== undefined) for (const [k, x] of Object.entries(EXTRAS)) if (o[k] !== undefined) s.more[x] = x === 'kn' ? (o[k] ? '' : 'false') : String(o[k]);
      define(this, INSIDE, { value: [Locale, s] });
    }
    get language() { return this[INSIDE][1].language; } get script() { return this[INSIDE][1].script; } get region() { return this[INSIDE][1].region; }
    get baseName() { const s = this[INSIDE][1]; return [s.language, s.script, s.region].filter(Boolean).join('-') + s.variants; }
    get numeric() { const v = this[INSIDE][1].more.kn; return v !== undefined && v !== 'false'; }
    toString() { const more = Object.entries(this[INSIDE][1].more).sort((a, b) => a[0] < b[0] ? -1 : 1).map(([k, v]) => v ? `${k}-${v}` : k); return this.baseName + (more.length ? '-u-' + more.join('-') : ''); }
    maximize() { const [script, region] = (LIKELY[this.language] ?? '').split('-'); if (!script) n.missing(`where \`${this.language}\` is spoken`); return new Locale(this, script ? { script: this.script ?? (this.language === 'zh' && /^(TW|HK|MO)$/.test(this.region) ? 'Hant' : script), region: this.region ?? (this.script === 'Hant' ? 'TW' : region) } : undefined); }
    minimize() { const full = this.maximize(); for (const t of [this.language, `${this.language}-${full.region}`, `${this.language}-${full.script}`]) if (new Locale(t).maximize().baseName === full.baseName) return new Locale(t); return this; }
    getTextInfo() { return { direction: /^(Arab|Hebr|Thaa|Syrc|Nkoo|Adlm)$/.test(this.maximize().script) ? 'rtl' : 'ltr' }; }
  }
  for (const [k, x] of Object.entries(EXTRAS)) if (k !== 'numeric') define(Locale.prototype, k, { get() { return this[INSIDE][1].more[x]; }, configurable: true });
  tagged(Locale, 'Intl.Locale'); hang(Intl, 'Locale', Locale);
  // Letters with what belongs to them; words are letters and digits in a row. Languages without spaces would need a dictionary.
  const LETTER = '\\r\\n|\\p{RI}\\p{RI}|[^\\r\\n][\\p{M}\\u200c\\p{EMod}]*(?:\\u200d\\p{ExtPict}[\\p{M}\\p{EMod}]*)*|[^]';
  const CUTS = { grapheme: LETTER, word: `[\\p{L}\\p{N}_][\\p{L}\\p{N}\\p{M}_]*(?:['’.:·][\\p{L}\\p{N}][\\p{L}\\p{N}\\p{M}_]*)*|[ ]+|${LETTER}`, sentence: '(?:[^.!?\\n]|\\.(?=[\\s"\'’”)]*[\\p{Ll}\\p{N}])|\\.(?=\\p{L}))*(?:[.!?]+["\'’”)]*[^\\S\\n]*\\n?|\\n|$)' };
  function pieces(s, text) {
    const out = [], word = s.granularity === 'word';
    for (const m of text.matchAll(new RegExp(CUTS[s.granularity], 'gu'))) if (m[0]) { const x = { segment: m[0], index: m.index, input: text }; if (word) x.isWordLike = /^[\p{L}\p{N}]/u.test(m[0]); out.push(x); }
    return out;
  }
  klass('Segmenter', false, (l, o) => {
    o = asked(o); const all = listOf(l), s = { locale: all[0] ?? 'en-US', granularity: pick(o, 'granularity', 'grapheme word sentence', 'grapheme') };
    if (s.granularity !== 'grapheme' && /^(ja|zh|th|lo|km|my)\b/.test(s.locale)) n.missing(`\`Intl.Segmenter\` for words in \`${s.locale}\``);
    return s;
  }, { segment(s, text) { text = String(text); const all = pieces(s, text); return { containing(at = 0) { return all.findLast(x => x.index <= at && at < text.length); }, [Symbol.iterator]: () => all.values() }; }, resolvedOptions: s => show(s, 'locale granularity') });
  // Names in English, read when somebody first asks.
  let known;
  const namesOf = kind => { known ??= namesInEnglish(); const t = known[kind]; if (typeof t !== 'string') return t; const by = kind === 'language' || kind === 'briefLanguage' ? /^([a-z]{2,3})([^]*)$/ : /^(\S+) ([^]*)$/; return known[kind] = new Map(t.split('|').map(x => by.exec(x).slice(1))); };
  const CODES = { language: /^(?:[a-z]{2,3}|[a-z]{5,8})(?:-[a-z]{4})?(?:-(?:[a-z]{2}|\d{3}))?(?:-(?:[a-z\d]{5,8}|\d[a-z\d]{3}))*$/i, region: /^(?:[a-z]{2}|\d{3})$/i, script: /^[a-z]{4}$/i, currency: /^[a-z]{3}$/i, calendar: /^[a-z\d]{3,8}(?:-[a-z\d]{3,8})*$/i };
  function languageName(code, brief, dialect, strict) {
    const [, l, script, region, more] = /^([a-z]+)(?:-([A-Z][a-z]{3}))?(?:-([A-Z]{2}|\d{3})(?=-|$))?(.*)$/.exec(code), plain = k => (brief ? namesOf('briefLanguage').get(k) : undefined) ?? namesOf('language').get(k), placed = k => (brief ? namesOf('briefDialect').get(k) : undefined) ?? namesOf('dialect').get(k);
    let name, rest = [script, region];
    if (dialect && (name = placed([l, script, region].filter(Boolean).join('-')))) rest = [];
    const known = (v, code) => v ?? (strict ? undefined : code);
    name ??= known(plain(l), l);
    if (!name) return;
    const inside = [];
    if (rest[0]) inside.push(known(namesOf('script').get(rest[0]), rest[0]));
    if (rest[1]) inside.push(known(regionName(rest[1], brief), rest[1]));
    for (const v of more.split('-').slice(1)) inside.push(known(namesOf('variant').get(v.toLowerCase()), v.toUpperCase()));
    if (inside.includes(undefined)) return;
    return inside.length ? `${name.replace(/\((.*)\)$/, '[$1]')} (${inside.map(x => x.replace(/\((.*)\)/, '[$1]')).join(', ')})` : name;
  }
  const regionName = (k, brief) => (brief ? namesOf('briefRegion').get(k) : undefined) ?? namesOf('region').get(k);
  // What languages call themselves, as menus to choose one show it.
  const CALLED = 'af:Afrikaans|am:አማርኛ|ar:العربية|az:azərbaycan|be:беларуская|bg:български|bn:বাংলা|bs:bosanski|ca:català|cs:čeština|cy:Cymraeg|da:dansk|de:Deutsch|el:Ελληνικά|es:español|et:eesti|eu:euskara|fa:فارسی|fi:suomi|fil:Filipino|fr:français|ga:Gaeilge|gl:galego|gu:ગુજરાતી|he:עברית|hi:हिन्दी|hr:hrvatski|hu:magyar|hy:հայերեն|id:Indonesia|is:íslenska|it:italiano|ja:日本語|ka:ქართული|kk:қазақ тілі|km:ខ្មែរ|kn:ಕನ್ನಡ|ko:한국어|ky:кыргызча|lo:ລາວ|lt:lietuvių|lv:latviešu|mk:македонски|ml:മലയാളം|mn:монгол|mr:मराठी|ms:Melayu|mt:Malti|my:မြန်မာ|nb:norsk bokmål|ne:नेपाली|nl:Nederlands|nn:norsk nynorsk|no:norsk|pa:ਪੰਜਾਬੀ|pl:polski|ps:پښتو|pt:português|ro:română|ru:русский|si:සිංහල|sk:slovenčina|sl:slovenščina|sq:shqip|sr:српски|sv:svenska|sw:Kiswahili|ta:தமிழ்|te:తెలుగు|th:ไทย|tr:Türkçe|uk:українська|ur:اردو|uz:o‘zbek|vi:Tiếng Việt|zh:中文|zu:isiZulu';
  // And countries in the languages that are spoken there, for the menus to choose one of those.
  const PLACED = 'af:NANamibië,ZASuid-Afrika|am:ETኢትዮጵያ|ar:AEالإمارات العربية المتحدة,BHالبحرين,DJجيبوتي,DZالجزائر,EGمصر,EHالصحراء الغربية,ERإريتريا,ILإسرائيل,IQالعراق,JOالأردن,KMجزر القمر,KWالكويت,LBلبنان,LYليبيا,MAالمغرب,MRموريتانيا,OMعُمان,PSالأراضي الفلسطينية,QAقطر,SAالمملكة العربية السعودية,SDالسودان,SOالصومال,SSجنوب السودان,SYسوريا,TDتشاد,TNتونس,YEاليمن|az:AZAzərbaycan|be:BYБеларусь|bg:BGБългария|bn:BDবাংলাদেশ,INভারত|bs:BABosna i Hercegovina|ca:ADAndorra,ESEspanya,FRFrança,ITItàlia|cs:CZČesko|cy:GBY Deyrnas Unedig|da:DKDanmark,GLGrønland|el:CYΚύπρος,GRΕλλάδα|et:EEEesti|eu:ESEspainia|fa:AFافغانستان,IRایران|fi:FISuomi|fil:PHPilipinas|ga:GBan Ríocht Aontaithe,IEÉire|gl:ESEspaña|gu:INભારત|he:ILישראל|hi:INभारत|hr:BABosna i Hercegovina,HRHrvatska|hu:HUMagyarország|hy:AMՀայաստան|id:IDIndonesia|is:ISÍsland|ja:JP日本|ka:GEსაქართველო|kk:CNقىتاي,KZҚазақстан|km:KHកម្ពុជា|kn:INಭಾರತ|ko:CN중국,KP조선민주주의인민공화국,KR대한민국|ky:KGКыргызстан|lo:LAລາວ|lt:LTLietuva|lv:LVLatvija|mk:MKСеверна Македонија|ml:INഇന്ത്യ|mn:MNМонгол|mr:INभारत|ms:BNBrunei,IDIndonesia,MYMalaysia,SGSingapura|mt:MTMalta|my:MMမြန်မာ|ne:INभारत,NPनेपाल|nn:NONoreg|no:NONorge|pa:INਭਾਰਤ,PKپاکستان|pl:PLPolska|ps:AFافغانستان,PKپاکستان|ro:MDRepublica Moldova,RORomânia|ru:BYБеларусь,KGКиргизия,KZКазахстан,MDМолдова,RUРоссия,UAУкраина|si:LKශ්‍රී ලංකාව|sk:SKSlovensko|sl:SISlovenija|sq:ALShqipëri,MKMaqedonia e Veriut,XKKosovë|sr:BAБосна и Херцеговина,MECrna Gora,RSСрбија,XKКосово|sv:AXÅland,FIFinland,SESverige|sw:CDKongo - Kinshasa,KEKenya,TZTanzania,UGUganda|ta:INஇந்தியா,LKஇலங்கை,MYமலேசியா,SGசிங்கப்பூர்|te:INభారతదేశం|th:THไทย|tr:CYKıbrıs,TRTürkiye|uk:UAУкраїна|ur:INبھارت,PKپاکستان|uz:AFافغانستان,UZOʻzbekiston|vi:VNViệt Nam|zh:CN中国,HK中國香港特別行政區,MO中國澳門特別行政區,MY马来西亚,SG新加坡,TW台灣|zu:ZAiNingizimu Afrika';
  const placedItself = (l, r) => !NAMES_IN.has(l) ? undefined : new RegExp(`(?:^|\\|)${l === 'nb' ? 'no' : l}:(?:[^|]*,)?${r}([^|,]*)`).exec(PLACED)?.[1];
  // Of other languages Chromium has no names, and gives the English ones.
  const NAMES_IN = new Set(words('af ak am ar az bg bn bs ca cs da de el en es et fa fi fil fr gu he hi hr hu id it ja kk kn ko lt lv ml mr ms nb nl no pa pl pt ro ru sd sk sl sr sv sw ta te th tr uk ur uz vi zh'));
  const callsItself = k => !NAMES_IN.has(k) ? undefined : new RegExp(`(?:^|\\|)${k}:([^|]*)`).exec(CALLED)?.[1];
  // Names of places and languages in the other languages that are here; what is the same in English is not in the list.
  const NAMED_ALIKE = /^(?:nl|de|fr|es|it|pt)(?:-(?:nl|be|de|fr|es|it|br))?$/;
  let elsewhere;
  function nameElsewhere(l, type, code) {
    if (!/^(?:nl|de|fr|es|it|pt)$/.test(l) || code.length !== 2) return;
    const all = (elsewhere ??= namesElsewhere())[l][type], key = type === 'region' ? code.toUpperCase() : code.toLowerCase(), at = all.indexOf('|' + key);
    return at < 0 ? namesOf(type).get(key) : all.slice(at + 3, all.indexOf('|', at + 1));
  }
  klass('DisplayNames', false, (l, o) => {
    l = listOf(l);
    if (o === undefined) refuse('`Intl.DisplayNames` has to be told the `type` of names');
    o = asked(o);
    const { L, tag } = settle(l, o), s = { locale: tag, style: pick(o, 'style', 'narrow short long', 'long'), type: pick(o, 'type', 'language region script currency calendar dateTimeField') };
    if (s.type === undefined) refuse('`Intl.DisplayNames` has to be told the `type` of names');
    s.fallback = pick(o, 'fallback', 'code none', 'code');
    const how = pick(o, 'languageDisplay', 'dialect standard', 'dialect');
    if (s.type === 'language') s.languageDisplay = how;
    s.asks = String(l[0] ?? tag).toLowerCase(); s.english = english(L);
    return s;
  }, {
    of(s, code) {
      code = String(code);
      const { type } = s, brief = s.style !== 'long';
      let name;
      if (type === 'dateTimeField') { const t = namesOf(type), at = words(t.keys).indexOf(code); if (at < 0) wrong(`\`${code}\` is no part of a date`); return t[s.style].split('|')[at]; }
      if (!CODES[type].test(code)) wrong(`\`${code}\` is no ${type}`);
      const at = s.asks.split('-')[0], script = /-[a-z]{4}\b/.test(s.asks);
      if (type === 'language' && at !== 'en' && !script && code.toLowerCase() === at && callsItself(at)) return callsItself(at);
      const land = s.asks.split('-')[1];
      if (type === 'region' && !brief && !script && (land === code.toLowerCase() || (at === 'zh' ? !land && code.toUpperCase() === 'CN' : at !== 'en')) && (name = placedItself(at, code.toUpperCase()))) return name;
      if (!brief && !script && (type === 'region' || type === 'language') && (name = nameElsewhere(at, type, code))) {
        if (!NAMED_ALIKE.test(s.asks)) n.missing(`\`Intl.DisplayNames\` in \`${s.asks}\`, other than in \`${at}\`,`);
        return name;
      }
      if (!s.english || at !== 'en') n.missing(`\`Intl.DisplayNames\` in \`${at}\` (the names are the English ones)`);
      if (type === 'language') name = languageName(code = tidy(code), brief, s.languageDisplay === 'dialect', s.fallback === 'none');
      else if (type === 'region') name = regionName(code = code.toUpperCase(), brief);
      else name = namesOf(type).get(code = type === 'script' ? code[0].toUpperCase() + code.slice(1).toLowerCase() : type === 'currency' ? code.toUpperCase() : code.toLowerCase());
      return name ?? (s.fallback === 'code' ? code : undefined);
    },
    resolvedOptions: s => show(s, 'locale style type fallback languageDisplay'),
  });
  // Lengths of time. The parts below a second go with the seconds as a fraction when they have no style of their own.
  const SPANS = words('years months weeks days hours minutes seconds milliseconds microseconds nanoseconds'), CLOCK = x => x === 'numeric' || x === '2-digit';
  klass('DurationFormat', false, (l, o) => {
    l = listOf(l); if (o !== undefined && (o === null || typeof o !== 'object' && typeof o !== 'function')) refuse('options are an object');
    o = asked(o);
    const { tag, ext } = settle(l, o), set = pick(o, 'numberingSystem') ?? ext('nu'); if (set !== undefined && !/^[a-z\d]{3,8}(-[a-z\d]{3,8})*$/i.test(set)) wrong(`\`${set}\` is no way to write numbers`);
    usualOnly(set, 'latn', 'digits of');
    const s = { locale: tag, numberingSystem: 'latn', style: pick(o, 'style', 'long short narrow digital', 'short') }, digital = s.style === 'digital';
    let last = '';
    SPANS.forEach((k, i) => {
      let style = pick(o, k, 'long short narrow' + (i > 3 ? ' numeric' : '') + (i > 3 && i < 7 ? ' 2-digit' : '')), show = 'always';
      if (style === undefined) {
        if (digital) { if (i < 4 || i > 6) show = 'auto'; style = i < 4 ? 'short' : 'numeric'; }
        else if (last === 'fractional' || CLOCK(last)) { if (i !== 5 && i !== 6) show = 'auto'; style = 'numeric'; }
        else { show = 'auto'; style = s.style; }
      }
      if (style === 'numeric' && i > 6) { style = 'fractional'; show = 'auto'; }
      show = pick(o, k + 'Display', 'auto always', show);
      if (show === 'always' && style === 'fractional' || last === 'fractional' && style !== 'fractional' || CLOCK(last) && style !== 'fractional' && !CLOCK(style)) wrong(`\`${k}\` cannot be written like that behind what is before it`);
      if ((i === 5 || i === 6) && CLOCK(last)) style = '2-digit';
      s[k] = style; s[k + 'Display'] = show;
      if (i > 3) last = style;
    });
    const f = count(o.fractionalDigits, 0, 9); if (f !== undefined) s.fractionalDigits = f;
    return s;
  }, {
    format: (s, d) => textOf(durationParts(s, d)),
    formatToParts: (s, d) => durationParts(s, d).map(x => ({ ...x })),
    resolvedOptions: s => { const o = show(s, `locale numberingSystem style ${SPANS.map(k => `${k} ${k}Display`).join(' ')} fractionalDigits`); for (const k of SPANS) if (o[k] === 'fractional') o[k] = 'numeric'; return o; },
  });
  function spansOf(d) {
    const out = {};
    if (typeof d === 'string') {
      const m = /^([+-])?P(?!$)(?:(\d+)Y)?(?:(\d+)M)?(?:(\d+)W)?(?:(\d+)D)?(?:T(?!$)(?:(\d+)(?:[.,](\d{1,9})(?=H$))?H)?(?:(\d+)(?:[.,](\d{1,9})(?=M$))?M)?(?:(\d+)(?:[.,](\d{1,9}))?S)?)?$/i.exec(d);
      if (!m) wrong(`\`${d}\` is no length of time`);
      const by = m[1] === '-' ? -1 : 1, part = (x, size) => Math.round(+('0.' + (x ?? 0)) * size);
      let small = part(m[7], 36e11) + part(m[9], 6e10) + part(m[11], 1e9);
      const [mins, secs] = [Math.floor(small / 6e10), Math.floor(small % 6e10 / 1e9)];
      [m[2], m[3], m[4], m[5], m[6], +(m[8] ?? 0) + mins, +(m[10] ?? 0) + secs, Math.floor(small % 1e9 / 1e6), Math.floor(small % 1e6 / 1e3), small % 1e3].forEach((v, i) => { out[SPANS[i]] = by * +(v ?? 0) + 0; });
    } else {
      if (d === null || typeof d !== 'object' && typeof d !== 'function') refuse('a length of time is an object or a text');
      let some = false;
      for (const k of [...SPANS].sort()) { let v = d[k]; if (v !== undefined) { some = true; v = Number(v); if (!Number.isInteger(v)) wrong(`\`${k}\` has to be a whole number`); } out[k] = (v ?? 0) + 0; }
      if (!some) refuse('a length of time needs at least one part');
    }
    const all = SPANS.map(k => out[k]);
    if (all.some(v => v < 0) && all.some(v => v > 0)) wrong('the parts of a length of time go the same way');
    if (all.slice(0, 3).some(v => Math.abs(v) >= 2 ** 32)) wrong('that is too long');
    const whole = [86400n, 3600n, 60n, 1n].reduce((t, by, i) => t + BigInt(all[3 + i]) * by * 1000000000n, 0n) + BigInt(all[7]) * 1000000n + BigInt(all[8]) * 1000n + BigInt(all[9]);
    if ((whole < 0n ? -whole : whole) >= 2n ** 53n * 1000000000n) wrong('that is too long');
    out.back = all.some(v => v < 0);
    return out;
  }
  // The value of a part with all below it as a fraction, as a text, since a number would round it.
  function withRest(d, i) {
    let v = 0n; for (let k = i; k < 10; k++) v = v * (k > i ? 1000n : 1n) + BigInt(d[SPANS[k]]);
    const long = 3 * (9 - i), t = String(v < 0n ? -v : v).padStart(long + 1, '0');
    return (v < 0n ? '-' : '') + (long ? t.slice(0, -long) + '.' + t.slice(-long) : t);
  }
  function durationParts(s, d) {
    d = spansOf(d);
    const rows = [], fine = { minimumFractionDigits: s.fractionalDigits ?? 0, maximumFractionDigits: s.fractionalDigits ?? 9, roundingMode: 'trunc' };
    let sign = true;
    const none = v => typeof v === 'string' ? !/[1-9]/.test(v) : v === 0;
    const put = (v, o, k) => { if (sign) { sign = false; if (none(v) && d.back) v = typeof v === 'string' ? '-' + v.replace('-', '') : -0; } else o.signDisplay = 'never'; return partsOf(numberParts(newNumbers(s.locale, o), v), { unit: k.slice(0, -1) }); };
    for (let i = 0; i < 10; i++) {
      const k = SPANS[i], style = s[k], own = s[k + 'Display'], loose = i > 5 && i < 9 && s[SPANS[i + 1]] === 'fractional', v = loose ? withRest(d, i) : d[k];
      if (CLOCK(style)) {
        const told = j => { const u = SPANS[j], x = j === 6 && s.milliseconds === 'fractional' ? withRest(d, 6) : d[u]; return [u, x, !none(x) || s[u + 'Display'] !== 'auto']; };
        const h = i === 4 ? told(4) : [, , false], sec = told(6), m = i < 6 ? told(5) : [, , false];
        if (h[2] && sec[2]) m[2] = true;
        const row = [];
        for (const [u, x, shown] of [h, m, sec]) if (shown) { if (row.length) row.push({ type: 'literal', value: ':' }); row.push(...put(x, { useGrouping: false, ...(s[u] === '2-digit' && { minimumIntegerDigits: 2 }), ...(u === 'seconds' && fine) }, u)); }
        if (row.length) rows.push(row);
        break;
      }
      if (own === 'always' || !none(v)) rows.push(put(v, { style: 'unit', unit: k.slice(0, -1), unitDisplay: style, ...(loose && fine) }, k));
      if (loose) break;
    }
    const out = []; let at = 0;
    for (const x of new Intl.ListFormat(s.locale, { type: 'unit', style: s.style === 'digital' ? 'short' : s.style }).formatToParts(rows.map(String))) if (x.type === 'element') out.push(...rows[at++]); else out.push({ type: 'literal', value: x.value });
    return out;
  }
  const VALUES = { calendar: () => ['gregory'], collation: () => [], currency: () => [...namesOf('currency').keys()], numberingSystem: () => ['latn'], timeZone: () => n.zones().filter(z => !/^(UTC$|Etc)|\d/.test(z)), unit: () => [...MEASURES.keys()] };
  hang(Intl, 'supportedValuesOf', { supportedValuesOf(key) { key = String(key); return Object.hasOwn(VALUES, key) ? VALUES[key]().sort() : wrong(`\`${key}\` is nothing to list`); } }.supportedValuesOf);
  define(Intl, Symbol.toStringTag, { value: 'Intl', configurable: true });

  // Numbers and dates without options come by the thousand, so what writes them is kept.
  const kept = new Map();
  function keep(kind, l, o, begin) { if (o !== undefined || l !== undefined && typeof l !== 'string') return begin(l, o, kind); const k = `${kind} ${l}`; let s = kept.get(k); if (!s) kept.set(k, s = begin(l, o, kind)); return s; }
  return {
    Intl, number: (v, l, o) => textOf(numberParts(keep(undefined, l, o, newNumbers), v)), compare: (a, b, l, o) => new Intl.Collator(l, o).compare(a, b),
    date(t, l, o, need) { const s = keep(need, l, o, newDates); return t === t ? textOf(dateParts(s, s.pattern, whenOf(s, t))) : 'Invalid Date'; },
  };
}
