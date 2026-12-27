import type { Locale } from '@poiana/shared';

/**
 * A line of the screen as it is said (D-260). What is written stays as it is; here signs become words, a Romanian number
 * agrees with what is counted („2 mere” is „două mere”, „21 de pete” „douăzeci și una de pete”), a letter by itself has its
 * name, and what helps only the eye (quotation marks, brackets, a middle dot) goes. Then `phrases` cuts the line where a
 * person telling it to a child would breathe. Fetched with the voice (speaker.ts), so a visit without sound never has it.
 */

/** him: „unu, doi”; her: „una, două”; it: „unu, două” (one of them and many: un măr, două mere). */
type Gender = 'him' | 'her' | 'it';

/** What the lines count, one of it and many of it. A plural not listed is told as masculine (the test keeps the list whole). */
const HERS = `pată pete secundă secunde rundă runde bucățică bucățele stea stele întrebare întrebări greșeală greșeli încercare încercări scăpare scăpări
 frunză frunze pană pene petală petale urmă urme floare flori inimă inimi lună luni casă case cheie chei umbrelă umbrele ghindă ghinde buburuză buburuze
 ciupercă ciuperci rățușcă rățuște pietricică pietricele silabă silabe latură laturi oră ore zi zile tablă table cârtiță cârtițe bulă bule linie linii ligă ligi
 picătură picături pereche perechi putere puteri alegere alegeri bunătate bunătăți dată ori literă litere piatră pietre corecte comandă comenzi masă mese cascadă cascade șansă șanse
 mașină mașini săritură sărituri căpșună căpșuni poartă porți buruiană buruieni nestemată nestemate lădiță lădițe mutare mutări scândură scânduri cameră camere`;
const ITS = `lucru lucruri loc locuri punct puncte răspuns răspunsuri măr mere ou ouă grad grade minut minute gram grame cuvânt cuvinte fruct fructe etaj etaje
 cadou cadouri coș coșuri cub cuburi ghiont ghionturi pătrățel pătrățele colț colțuri borcan borcane balon baloane animal animale nivel niveluri joc jocuri cristal cristale
 cerc cercuri rând rânduri petic petice val valuri suflu ajutor ajutoare`;
const HIS = `morcov morcovi pește pești prieten prieteni pas pași soare sori nor nori an ani metru metri centimetru centimetri kilometru kilometri licurici noroiete noroieți elev elevi copac copaci mofturos mofturoși`;
const listed = (words: string): string[] => words.split(/\s+/);
const GENDER = new Map<string, Gender>([...listed(HERS).map((w) => [w, 'her'] as const), ...listed(ITS).map((w) => [w, 'it'] as const), ...listed(HIS).map((w) => [w, 'him'] as const)]);
export const genderOf = (word: string): Gender | undefined => GENDER.get(word.toLocaleLowerCase('ro'));

const UNITS = ['zero', 'unu', 'doi', 'trei', 'patru', 'cinci', 'șase', 'șapte', 'opt', 'nouă', 'zece', 'unsprezece', 'doisprezece', 'treisprezece', 'paisprezece', 'cincisprezece', 'șaisprezece', 'șaptesprezece', 'optsprezece', 'nouăsprezece'];
const TENS = ['', '', 'douăzeci', 'treizeci', 'patruzeci', 'cincizeci', 'șaizeci', 'șaptezeci', 'optzeci', 'nouăzeci'];
function small(n: number, g: Gender): string {
  if (n === 1 && g === 'her') return 'una';
  if (n === 2 && g !== 'him') return 'două';
  if (n === 12 && g !== 'him') return 'douăsprezece';
  if (n < 20) return UNITS[n]!;
  return TENS[Math.floor(n / 10)]! + (n % 10 ? ` și ${small(n % 10, g)}` : '');
}
/** A whole number in Romanian words, in the gender of what is counted. */
export function roNumber(n: number, g: Gender = 'him'): string {
  if (n >= 1_000_000) return String(n);
  const [thousands, hundreds, rest] = [Math.floor(n / 1000), Math.floor((n % 1000) / 100), n % 100];
  return [
    thousands && (thousands === 1 ? 'o mie' : `${roNumber(thousands, 'her')}${thousands % 100 > 19 || (thousands % 100 === 0) ? ' de' : ''} mii`),
    hundreds && (hundreds === 1 ? 'o sută' : `${small(hundreds, 'her')} sute`),
    (rest || !n) && small(rest, g),
  ].filter(Boolean).join(' ');
}

/** The names of the letters that are not said as they are written (the vowels are their own names). */
const RO_LETTERS: Record<string, string> = {
  B: 'be', C: 'ce', D: 'de', F: 'ef', G: 'ge', H: 'haș', J: 'je', K: 'ca', L: 'le', M: 'em', N: 'en', P: 'pe', Q: 'chiu', R: 'er', S: 'es', Ș: 'șe', T: 'te', Ț: 'țe',
  V: 've', W: 'dublu ve', X: 'ics', Y: 'igrec', Z: 'zet', Â: 'â din a', Î: 'î din i',
};
/** The friends and the places as an English voice comes nearest to them. */
const EN_NAMES: Record<string, string> = { Țup: 'Tsoop', Oac: 'Wahk', Ilinca: 'Ileenka', Poiana: 'Poyana', Brașov: 'Brashov', Iași: 'Yash', Timișoara: 'Timishwara', 'Cluj-Napoca': 'Cloozh Napoca', mămăligă: 'mamaliga', Mămăligă: 'Mamaliga' };

const EMOJI = /\p{Extended_Pictographic}|\p{Emoji_Modifier}|\u200D|\uFE0F|[★☆✓✔→←↑↓•♥]/gu;
/** A place left empty in a sentence: the voice stops there for a moment (`phrases`). */
const GAP = '…';

/** What is written for the eye alone, in both languages. */
const plain = (line: string): string => line
  .replace(/[\u00a0\u202f]/g, ' ').replace(EMOJI, ' ').replace(/[„”“"«»]/g, '').replace(/’/g, "'")
  // (a name with its count, and the count again at once: „Umbrela · 4 bucățele. 4 bucățele de pus la loc.”)
  .replace(/ · (\d+ \p{L}+)\. (?=\1)/u, '. ')
  .replace(/\s*\(([^)]*)\)/g, ', $1,').replace(/\s*[·—]\s*|\s+–\s+/g, ', ')
  .replace(/_{2,}/g, GAP).replace(/\.{3}/g, GAP)
  .replace(/,(\s*[,.!?:;])/g, '$1')
  // („mare ȘI roșu”: a voice may spell capitals)
  .replace(/(?<![\p{L}\d])\p{Lu}{2,}(?!\p{L})/gu, (w) => (w === 'XP' ? w : w.toLocaleLowerCase('ro')));

/** A word cut into its syllables is said in its parts. */
const parted = (line: string, before: RegExp): string => line.replace(before, (_all, lead: string, word: string) => lead + word.replace(/-/g, ', '));

/** An answer that opens its own explanation („7. 6 + 7 = 13.”) or an adviser's letter („e C: Lână”): the words after it say it. */
const LEAD = /^\d+\. (?=\S)/;
const ADVICE = /(crede că e|thinks it is) [A-D]: /;

/** Sentences exact enough for an eye that comes back to them, and too long for an ear: what matters, in one breath. */
const SHORTER: Record<Locale, readonly [RegExp, string][]> = {
  ro: [[/Nu acolo: eticheta cere (.+?)(?:, (?:\d+|un|două) loc(?:uri)?)?, iar tu ai [^.]+\./g, 'Nu acolo: borcanul vrea $1.']],
  en: [[/Not there: the label asks for (.+?)(?:, room for (?:\d+|one|two))?, and you have [^.]+\./g, 'Not there: this jar wants $1.']],
};

/** The points an answer brought stand on the table; said after every one they come between the child and why it is so. */
const POINTS = /(?<=[.!?] )\d+ (?:de )?(?:puncte?|points?)\. (?=\S)/g;

/** A minute and more is told in minutes and halves of one, not „o sută douăzeci de secunde”. */
function minutes(sec: number): { whole: number; half: boolean; about: boolean } | null {
  const halves = Math.round(sec / 30);
  return sec < 60 ? null : { whole: Math.floor(halves / 2), half: halves % 2 === 1, about: sec % 30 !== 0 };
}

function ro(line: string): string {
  const n = (digits: string, g: Gender = 'him') => roNumber(Number(digits.replace(/\./g, '')), g);
  let s = line;
  // the number of the emergencies is told figure by figure, as it is dialled
  if (/urgenț/.test(s)) s = s.replace(/\d{3}/g, (d) => [...d].map((x) => n(x)).join(' '));
  s = parted(s, /(așa: )(\p{L}+(?:-\p{L}+)+)/gu)
    .replace(/apune în (\d+)(?: de)? secunde/, (all, sec: string) => { const m = minutes(Number(sec)); return m ? `apune ${m.about ? 'cam ' : ''}${m.whole === 1 ? 'într-un minut' : `în ${m.whole} minute`}${m.half ? ' și jumătate' : ''}` : all; })
    .replace(/(combo|cascadă) [x×](\d+)/g, '$1 de $2').replace(/până la ×(\d+)/g, 'de până la $1 ori')
    .replace(/(\d+)( de)? XP/g, (_a, d: string, de = '') => `${d}${de} ${d === '1' ? 'punct' : 'puncte'}`)
    .replace(/runda ([1-5])(?!\d)/gi, (all, d: string) => (d === '1' ? `${all[0] === 'R' ? 'P' : 'p'}rima rundă` : `${all[0]}unda ${['a doua', 'a treia', 'a patra', 'a cincea'][Number(d) - 2]!}`)).replace(/(\d+) ?%/g, '$1 la sută')
    .replace(/(\d+) (km|cm|kg|m)(?!\p{L})/gu, (_a, d: string, u: string) => `${d} ${{ km: 'kilometri', cm: 'centimetri', kg: 'kilograme', m: 'metri' }[u]!}`);
  // sums are told with the bare numbers („doi plus doi”)
  s = s.replace(/(este )?(\d+|\?) ([+−×:÷]) (\d+|\?)(?: = (\d+|\?))?/g, (_a, is = '', a: string, op: string, b: string, r?: string) => {
    const at = (x: string) => (x === '?' ? 'cât' : n(x));
    return `${is}${at(a)} ${{ '+': 'plus', '−': 'minus', '×': 'ori', ':': 'împărțit la', '÷': 'împărțit la' }[op]!} ${at(b)}${r ? `${is ? ', adică' : ' fac'} ${at(r)}` : ''}${[a, b, r].includes('?') ? '?' : ''}`;
  });
  // („cu ×2”, „cu +20%”)
  s = s.replace(/(?<![\p{L}\d])×(?=\d)/gu, 'ori ').replace(/(?<![\p{L}\d])\+(?=\d)/gu, 'plus ');
  return s.replace(/ \+ (\d+)/g, (_a, d: string) => ` plus ${n(d)}`)
    // hours are feminine („ora două”, „douăsprezece și jumătate”), and a clock's hand points at a number
    .replace(/(ora |a trecut de )(\d+)/gi, (_a, lead: string, d: string) => lead + (d === '1' ? 'unu' : n(d, 'it')))
    .replace(/(?<!\d)(\d+) și jumătate/g, (_a, d: string) => `${n(d, 'it')} și jumătate`)
    // „din 3 frunze luăm 2”, „12 din 14 întrebări”: both agree with the thing
    .replace(/(\d+)( de)? (\p{L}+) luăm (\d+)/gu, (_a, all: string, de = '', what: string, took: string) => { const g = genderOf(what) ?? 'him'; return `${n(all, g)}${de} ${what} luăm ${took === '1' && g !== 'her' ? 'unul' : n(took, g)}`; })
    .replace(/(\d+) din (\d+)( de)? (\p{L}+)/gu, (_a, a: string, b: string, de = '', what: string) => { const g = genderOf(what) ?? 'him'; return `${a === '1' ? (g === 'her' ? 'una' : 'unul') : n(a, g)} din ${n(b, g)}${de} ${what}`; })
    .replace(/(?<![\d.,])(\d{1,3}(?:\.\d{3})+|\d+)( de)? (\p{L}+)/gu, (_a, d: string, de = '', what: string) => {
      const g = genderOf(what);
      return `${d === '1' && g ? (g === 'her' ? 'o' : 'un') : n(d, g)}${de} ${what}`;
    })
    .replace(/(\d+),(\d+)/g, (_a, a: string, b: string) => `${n(a)} virgulă ${n(b)}`)
    .replace(/(\d+)[–-](\d+)/g, (_a, a: string, b: string) => `de la ${n(a)} la ${n(b)}`)
    .replace(/(\d+) ?\/ ?(\d+)/g, (_a, a: string, b: string) => `${n(a)} din ${n(b)}`)
    .replace(/\d{1,3}(?:\.\d{3})+|\d+/g, (d) => n(d))
    // a letter by itself, never the „s” of „s-a”
    .replace(/(?<![\p{L}\d'-])[BCDFGHJKLMNPQRSȘTȚVWXYZÂÎ](?![\p{L}\d'-])/gu, (c) => RO_LETTERS[c]!);
}

function en(line: string): string {
  let s = line;
  if (/emergenc/i.test(s)) s = s.replace(/\d{3}/g, (d) => [...d].join(' '));
  s = parted(s, /(in beats: |syllable: )(\p{L}+(?:-\p{L}+)+)/gu)
    .replace(/sets in (\d+) seconds/, (all, sec: string) => { const m = minutes(Number(sec)); return m ? `sets in ${m.about ? 'about ' : ''}${m.whole === 1 ? 'one' : m.whole}${m.half ? ' and a half' : ''} minute${m.whole > 1 || m.half ? 's' : ''}` : all; })
    .replace(/[x×](\d+) (combo|cascade)/g, '$2 of $1').replace(/up to ×(\d+)/g, 'up to $1 times')
    .replace(/(\d+) XP/g, (_a, d: string) => `${d} ${d === '1' ? 'point' : 'points'}`)
    .replace(/(\d+) (km|cm|kg|m)(?!\p{L})/gu, (_a, d: string, u: string) => `${d} ${{ km: 'kilometres', cm: 'centimetres', kg: 'kilograms', m: 'metres' }[u]!}`)
    .replace(/( is )?(\d+|\?) ([+−×÷]) (\d+|\?)(?: = (\d+|\?))?/g, (_a, is = '', a: string, op: string, b: string, r?: string) => {
      const at = (x: string) => (x === '?' ? 'what' : x);
      return `${is}${at(a)} ${{ '+': 'plus', '−': 'minus', '×': 'times', '÷': 'divided by' }[op]!} ${at(b)}${r ? `${is ? ', that is' : ' equals'} ${at(r)}` : ''}${[a, b, r].includes('?') ? '?' : ''}`;
    })
    .replace(/ \+ (?=\d)/g, ' plus ').replace(/(?<![\p{L}\d])×(?=\d)/gu, 'times ').replace(/(?<![\p{L}\d])\+(?=\d)/gu, 'plus ').replace(/(\d) ?%/g, '$1 percent').replace(/(\d+)[–-](\d+)/g, '$1 to $2').replace(/(\d+) ?\/ ?(\d+)/g, '$1 of $2');
  for (const [name, said] of Object.entries(EN_NAMES)) s = s.replace(new RegExp(`(?<!\\p{L})${name}(?!\\p{L})`, 'gu'), said);
  return s;
}

/** The line as a voice should say it. */
export function spoken(line: string, locale: Locale): string {
  let s = plain(line).replace(LEAD, '').replace(ADVICE, '$1: ').replace(POINTS, '');
  for (const [long, short] of SHORTER[locale]) s = s.replace(long, short);
  return (locale === 'ro' ? ro(s) : en(s))
    // (what followed a question mark that closed the sum: „…? = 34. A:”)
    .replace(/([!?])\s*[.?]+/g, '$1').replace(/…\s*([.!?])/g, '…').replace(/\s+([,.!?:;])/g, '$1').replace(/\s{2,}/g, ' ').trim();
}

/** A stretch said in one breath, and the silence after it (the device adds a little of its own). */
export interface Phrase { text: string; rest: number }
const LONG = 110;
const SHORT = 46;
const REST = { question: 320, answer: 160, sentence: 200, clause: 110, breath: 260, gap: 520 };

/** Where a sentence too long for one breath is cut: a list at each of its semicolons, else the punctuation, or else the comma, nearest its middle. */
function halves(s: string): string[] {
  if (/;.*;/.test(s)) return s.split(/(?<=;) /);
  if (s.length <= LONG) return [s];
  const cuts = [/[;:] /g, /, /g].map((mark) => [...s.matchAll(mark)].map((m) => m.index + 1).filter((i) => i > 24 && s.length - i > 24)).find((found) => found.length);
  if (!cuts) return [s];
  const at = cuts.reduce((a, b) => (Math.abs(b - s.length / 2) < Math.abs(a - s.length / 2) ? b : a));
  return [...halves(s.slice(0, at)), ...halves(s.slice(at).trim())];
}

/**
 * A spoken line in its breaths: a sentence each, the very short ones („Da!”, „Bravo!”) with the next, a long one in two, and
 * every answer of a question by itself. A question is never joined to what follows it, so that it keeps its tune.
 */
export function phrases(line: string): Phrase[] {
  const out: Phrase[] = [];
  // (three dots before a small letter are a place left empty, or a breath in the middle: they end a stretch too)
  const parts = line.split(/(?<=[.!?…])\s+/).filter((p) => /[\p{L}\d]/u.test(p));
  for (const part of parts) {
    const answer = /^(?:[A-D]|be|ce|de): /.test(part);
    const last = out[out.length - 1];
    const joins = last && !answer && last.rest === REST.sentence && last.text.length + part.length <= SHORT;
    if (joins) { last.text += ` ${part}`; last.rest = restOf(part); continue; }
    const cut = halves(part);
    cut.forEach((text, i) => out.push({ text, rest: i < cut.length - 1 ? REST.clause : answer ? REST.answer : restOf(text) }));
  }
  return out;
}
const restOf = (s: string): number => (s.endsWith('?') ? REST.question : / …$/.test(s) ? REST.gap : s.endsWith(GAP) ? REST.breath : REST.sentence);
