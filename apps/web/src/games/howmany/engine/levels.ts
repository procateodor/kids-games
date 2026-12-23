import { type Form, type Kind, type LevelDef, type Spread, type Text } from './types';

/**
 * The path: 8 units of 8 levels (D-202, D-193). Units 1 to 4 teach, one idea a level, written by hand: tapping to
 * count and choosing the card (to three), the basket (to five), more and fewer and one more or less (to five),
 * the row of numbers and things of several sizes (to seven). Units 5 to 8 are built by `built()` from a few numbers
 * each: the box of ten (to ten), two groups together (to ten), a full box and some more (ten to fifteen), and all
 * of it up to twenty, where a sum is written with its signs for the first time. The last level of each unit is a
 * small party that mixes what the unit taught: nothing to beat, only more of it. A level says which tasks come and
 * how large the numbers are; which numbers, which things and where they lie come from the seed.
 */
export const UNIT_COUNT = 8;

/** The numbers each unit's cards may show. */
export const RANGES: ReadonlyArray<readonly [number, number]> = [[1, 3], [1, 5], [1, 5], [1, 7], [1, 10], [1, 10], [10, 15], [1, 20]];

interface Row {
  title: Text;
  tip?: Text;
  forms: Form[];
  lo?: number;
  hi?: number;
  cards?: number;
  spread?: Spread;
  fine?: boolean;
  intro?: Kind;
}

/** A form several times over. */
const x = (n: number, form: Form): Form[] => Array.from({ length: n }, () => form);

/**
 * What the stars ask: the second, few wrong tries in the whole level (a slip or two is a child's right; guessing
 * through the cards is not care); the third, nearly every task at the first try.
 */
const pars = (unit: number, boss: boolean): { misses: number; slips: number } => ({ misses: unit <= 2 || boss ? 3 : 2, slips: boss ? 2 : 1 });

function unit(n: number, rows: Row[]): LevelDef[] {
  const [lo, hi] = RANGES[n - 1]!;
  return rows.map((row, i): LevelDef => {
    const boss = i === rows.length - 1;
    return {
      id: `u${n}-${i + 1}`, unit: n, index: i + 1, ...(boss ? { boss: true } : {}),
      title: row.title,
      ...(row.tip ? { tip: row.tip } : {}),
      forms: row.forms,
      lo: row.lo ?? lo,
      hi: row.hi ?? hi,
      cards: row.cards ?? 3,
      spread: row.spread ?? 0,
      ...(row.fine ? { fine: true } : {}),
      ...(row.intro ? { intro: row.intro } : {}),
      ...pars(n, boss),
    };
  });
}

/* ---------------- units 5 to 8: built from a few numbers ---------------- */

export interface UnitPlan {
  title: Text;
  about: Text;
  /** The numbers the unit's tasks work with (inside its range). */
  lo: number;
  hi: number;
  /** The unit's first levels teach what is new, one form (or a pair) a level, each with its name and its tip. */
  news: ReadonlyArray<{ forms: readonly Form[]; title: Text; tip: Text; intro?: Kind; lo?: number; hi?: number }>;
  /** The names and the tips of the four after those (D-204: they were made of the tasks they hold, and too long to read). */
  then: ReadonlyArray<{ title: Text; tip: Text }>;
  /** After the lessons: the forms in the mix; a level's tasks take them in turn, each level starting one further on. */
  mix: readonly Form[];
  /** Tasks, number cards and how the groups lie: in the unit's first level and in its seventh (the party has two tasks more). */
  tasks: readonly [number, number];
  cards: readonly [number, number];
  spread: readonly [Spread, Spread];
  /** The party's name. */
  party: Text;
}

export const PLANS: readonly UnitPlan[] = [
  { title: { ro: 'Cutia de zece', en: 'The Box of Ten' },
    about: { ro: 'Zece locuri, două rânduri de câte cinci: numerele până la zece se văd dintr-o privire.', en: 'Ten places, two rows of five: the numbers up to ten at a glance.' },
    lo: 1, hi: 10,
    news: [
      { forms: x(5, 'read'), intro: 'frame', title: { ro: 'Cutia de zece', en: 'The Box of Ten' },
        tip: { ro: 'Cutia are două rânduri de câte cinci. Un rând plin înseamnă cinci: de acolo numeri mai departe.', en: 'The box has two rows of five. A full row is five: count on from there.' } },
      { forms: x(5, 'fill'), title: { ro: 'Umple cutia', en: 'Fill the Box' },
        tip: { ro: 'Atinge grămada ca să pui câte unul în cutie. Atinge cutia ca să scoți unul. Când sunt câte arată cartonașul, apasă butonul verde.', en: 'Tap the heap to put one in the box. Tap the box to take one out. When there are as many as the card shows, press the green key.' } },
      { forms: x(6, 'count'), lo: 6, title: { ro: 'Până la zece', en: 'Up to Ten' },
        tip: { ro: 'Opt, nouă, zece: multe lucruri. Atinge-le pe rând, de la stânga la dreapta, ca să nu sari niciunul.', en: 'Eight, nine, ten: a lot of things. Tap them in order, left to right, so none is skipped.' } },
    ],
    mix: ['read', 'howmany', 'fill', 'more', 'onemore', 'next', 'countAsk', 'fewer', 'oneless', 'give', 'between'],
    then: [
      { title: { ro: 'Cutia plină', en: 'The Full Box' },
        tip: { ro: 'Cutia plină înseamnă zece. Ce lipsește din ea se vede dintr-o privire.', en: 'A full box is ten. What is missing from it shows at a glance.' } },
      { title: { ro: 'Dintr-o privire', en: 'At a Glance' },
        tip: { ro: 'Caută întâi rândul plin de cinci, apoi numără ce a rămas.', en: 'Look for the full row of five first, then count what is left.' } },
      { title: { ro: 'Vine unul, pleacă unul', en: 'One Comes, One Goes' },
        tip: { ro: 'Când vine unul, spune numărul următor. Când pleacă unul, spune-l pe cel dinainte.', en: 'When one comes, say the next number. When one goes, say the one before.' } },
      { title: { ro: 'Cine are mai puține?', en: 'Who Has Fewer?' },
        tip: { ro: 'Grupurile sunt apropiate: numără-le pe amândouă înainte să alegi.', en: 'The groups are close: count both before you choose.' } },
    ],
    tasks: [5, 7], cards: [3, 4], spread: [1, 2],
    party: { ro: 'Petrecerea celor zece', en: 'The Party of Ten' } },
  { title: { ro: 'Împreună', en: 'Together' },
    about: { ro: 'Două grupuri se adună într-unul singur. Câte sunt cu totul?', en: 'Two groups come together into one. How many in all?' },
    lo: 1, hi: 10,
    news: [
      { forms: x(5, 'join'), intro: 'join', hi: 6, title: { ro: 'Împreună', en: 'Together' },
        tip: { ro: 'Două grupuri mici se apropie. Numără-le pe toate la un loc: câte sunt împreună?', en: 'Two small groups move together. Count them all as one: how many altogether?' } },
      { forms: x(6, 'join'), title: { ro: 'Împreună, până la zece', en: 'Together, up to Ten' },
        tip: { ro: 'Pornește de la grupul mai mare și numără mai departe.', en: 'Start from the bigger group and count on.' } },
      { forms: ['moreNum', 'fewerNum', 'moreNum', 'fewerNum', 'moreNum', 'fewerNum'], title: { ro: 'Numere mari și mici', en: 'Bigger and Smaller Numbers' },
        tip: { ro: 'Acum compari două cartonașe. Punctele te ajută: mai multe puncte, număr mai mare.', en: 'Now you compare two cards. The dots help: more dots, a bigger number.' } },
    ],
    mix: ['join', 'read', 'moreNum', 'onemore', 'between', 'fill', 'join', 'fewerNum', 'oneless', 'howmany', 'give', 'countAsk'],
    then: [
      { title: { ro: 'Tot până la zece', en: 'Still Up to Ten' },
        tip: { ro: 'Ia-le în ordine, ca să nu numeri unul de două ori.', en: 'Go in order, so none is counted twice.' } },
      { title: { ro: 'Două grupuri și o cutie', en: 'Two Groups and a Box' },
        tip: { ro: 'Începe cu grupul mai mare și numără mai departe.', en: 'Start with the bigger group and count on.' } },
      { title: { ro: 'Între doi vecini', en: 'Between Two Neighbours' },
        tip: { ro: 'Fiecare număr stă între doi vecini: unul mai mic și unul mai mare.', en: 'Each number stands between two neighbours: one smaller, one bigger.' } },
      { title: { ro: 'Aproape de zece', en: 'Close to Ten' },
        tip: { ro: 'Numerele sunt aproape unul de altul. Punctele de pe cartonașe te ajută.', en: 'The numbers are close to each other. The dots on the cards help.' } },
    ],
    tasks: [6, 8], cards: [3, 4], spread: [2, 3],
    party: { ro: 'Toți împreună', en: 'All Together' } },
  { title: { ro: 'Peste zece', en: 'Past Ten' },
    about: { ro: 'O cutie plină și încă puțin: unsprezece, doisprezece… până la cincisprezece.', en: 'A full box and a little more: eleven, twelve… up to fifteen.' },
    lo: 10, hi: 15,
    news: [
      { forms: x(5, 'read'), title: { ro: 'Zece și încă puțin', en: 'Ten and a Few More' },
        tip: { ro: 'O cutie plină înseamnă zece. Nu o mai număra: spune „zece” și mergi mai departe cu a doua cutie.', en: 'A full box is ten. No need to count it again: say “ten” and go on with the second box.' } },
      { forms: x(5, 'fill'), title: { ro: 'Umple două cutii', en: 'Fill Two Boxes' },
        tip: { ro: 'Întâi se umple prima cutie, apoi începe a doua. Uită-te la punctele de pe cartonaș.', en: 'The first box fills up first, then the second begins. Look at the dots on the card.' } },
      { forms: x(6, 'join'), title: { ro: 'Zece și cu…', en: 'Ten and…' },
        tip: { ro: 'Zece și cu trei fac treisprezece: așa sunt făcute numerele de după zece.', en: 'Ten and three make thirteen: that is how the numbers past ten are made.' } },
    ],
    mix: ['read', 'more', 'onemore', 'fill', 'next', 'howmany', 'fewer', 'oneless', 'join', 'between', 'moreNum', 'fewerNum'],
    then: [
      { title: { ro: 'Zece și ceva', en: 'Ten and a Bit' },
        tip: { ro: 'Zece sunt deja în cutia plină. Numără doar ce e în plus.', en: 'Ten are already in the full box. Count only the rest.' } },
      { title: { ro: 'O cutie și jumătate', en: 'A Box and a Half' },
        tip: { ro: 'Zece și cinci fac cincisprezece: o cutie plină și încă un rând.', en: 'Ten and five make fifteen: a full box and one more row.' } },
      { title: { ro: 'Cu unul mai departe', en: 'One Step Further' },
        tip: { ro: 'După doisprezece vine treisprezece. Un pas înainte e unul în plus.', en: 'After twelve comes thirteen. One step on is one more.' } },
      { title: { ro: 'Vecinii lui cincisprezece', en: 'The Neighbours of Fifteen' },
        tip: { ro: 'Uită-te la a doua cutie: acolo se vede care număr e mai mare.', en: 'Look at the second box: it shows which number is bigger.' } },
    ],
    tasks: [6, 8], cards: [3, 4], spread: [0, 1],
    party: { ro: 'Serbarea de după zece', en: 'The Past-Ten Party' } },
  { title: { ro: 'Până la douăzeci', en: 'All the Way to Twenty' },
    about: { ro: 'Două cutii pline fac douăzeci. Tot ce ai învățat, cu numere mari.', en: 'Two full boxes make twenty. Everything you have learned, with big numbers.' },
    lo: 8, hi: 20,
    news: [
      { forms: x(6, 'read'), lo: 14, title: { ro: 'Până la douăzeci', en: 'Up to Twenty' },
        tip: { ro: 'Șaisprezece, șaptesprezece… douăzeci: două cutii pline. Numără de la zece mai departe.', en: 'Sixteen, seventeen… twenty: two full boxes. Count on from ten.' } },
      { forms: x(6, 'sum'), hi: 10, lo: 2, title: { ro: 'Semnele plus și egal', en: 'The Plus and Equals Signs' },
        tip: { ro: 'Acum scriem și cu semne: 3 + 4. Lucrurile rămân pe masă, ca să le poți număra.', en: 'Now we write it with signs too: 3 + 4. The things stay on the table, so you can still count them.' } },
      { forms: ['next', 'between', 'next', 'between', 'onemore', 'oneless'], lo: 12, title: { ro: 'Șirul până la douăzeci', en: 'The Row up to Twenty' },
        tip: { ro: 'După nouăsprezece vine douăzeci. Punctele de pe cartonașe arată cât de mare e fiecare număr.', en: 'After nineteen comes twenty. The dots on the cards show how big each number is.' } },
    ],
    mix: ['read', 'sum', 'moreNum', 'fill', 'onemore', 'between', 'howmany', 'join', 'fewerNum', 'oneless', 'next', 'more', 'fewer'],
    then: [
      { title: { ro: 'Aproape două cutii', en: 'Nearly Two Boxes' },
        tip: { ro: 'Când a doua cutie e aproape plină, numără locurile goale.', en: 'When the second box is nearly full, count the empty places.' } },
      { title: { ro: 'Mulțime mare', en: 'A Big Crowd' },
        tip: { ro: 'Sunt multe: numără-le în ordine, rând cu rând.', en: 'There are a lot: count them in order, row by row.' } },
      { title: { ro: 'Rând pe rând', en: 'Row by Row' },
        tip: { ro: 'Un rând plin e cinci, două sunt zece, trei sunt cincisprezece.', en: 'A full row is five, two are ten, three are fifteen.' } },
      { title: { ro: 'Spre douăzeci', en: 'On to Twenty' },
        tip: { ro: 'Ultimul pas înainte de petrecere. Fără grabă: numără cât ai nevoie.', en: 'The last step before the party. No rush: count as long as you need.' } },
    ],
    tasks: [7, 9], cards: [3, 4], spread: [1, 2],
    party: { ro: 'Marea numărătoare', en: 'The Great Count' } },
];

const lerp = (ends: readonly [number, number], f: number): number => ends[0] + (ends[1] - ends[0]) * f;
/** A unit built from its plan: after its lessons every level is a little longer or a little finer than the one before; the party is the longest. */
function built(n: number, p: UnitPlan): LevelDef[] {
  return Array.from({ length: 8 }, (_, i): LevelDef => {
    const boss = i === 7;
    const base = { id: `u${n}-${i + 1}`, unit: n, index: i + 1, ...(boss ? { boss: true } : {}), ...pars(n, boss) };
    const lesson = p.news[i];
    if (lesson) {
      return {
        ...base, title: lesson.title, tip: lesson.tip, forms: lesson.forms,
        lo: lesson.lo ?? p.lo, hi: lesson.hi ?? p.hi, cards: p.cards[0], spread: p.spread[0],
        ...(lesson.intro ? { intro: lesson.intro } : {}),
      };
    }
    // the levels of the mix, from the first after the lessons (f = 0) to the seventh (f = 1)
    const span = 6 - p.news.length;
    const f = span > 0 ? Math.min(1, (i - p.news.length) / span) : 1;
    const want = Math.round(lerp(p.tasks, f)) + (boss ? 2 : 0);
    const forms: Form[] = [];
    for (let j = 0; forms.length < want; j++) {
      forms.push(p.mix[(i * 3 + j) % p.mix.length]!);
    }
    return {
      ...base,
      ...(boss ? { title: p.party } : p.then[i - p.news.length]!),
      forms,
      lo: p.lo, hi: p.hi,
      cards: Math.round(lerp(p.cards, f)),
      spread: Math.round(lerp(p.spread, f)) as Spread,
      // the two to compare come closer as the unit goes on
      ...(f >= 0.5 ? { fine: true } : {}),
    };
  });
}

/* ---------------- the path ---------------- */

const TAUGHT: ReadonlyArray<{ title: Text; about: Text }> = [
  { title: { ro: 'Unu, doi, trei', en: 'One, Two, Three' }, about: { ro: 'Atinge și numără. Ultimul număr spune câte sunt.', en: 'Tap and count. The last number says how many.' } },
  { title: { ro: 'Până la cinci', en: 'Up to Five' }, about: { ro: 'Patru și cinci, apoi coșul: pune în el exact câte arată cartonașul.', en: 'Four and five, then the basket: put in exactly as many as the card shows.' } },
  { title: { ro: 'Mai multe, mai puține', en: 'More and Fewer' }, about: { ro: 'Două grupuri de comparat, și ce se întâmplă când vine sau pleacă unul.', en: 'Two groups to compare, and what happens when one comes or goes.' } },
  { title: { ro: 'Șapte buburuze', en: 'Seven Ladybirds' }, about: { ro: 'Numerele până la șapte, puse la rând, împrăștiate, mari și mici.', en: 'The numbers up to seven, in a row, scattered, big and small.' } },
];

export const UNITS: ReadonlyArray<{ unit: number; title: Text; about: Text }> =
  [...TAUGHT, ...PLANS].map((u, i) => ({ unit: i + 1, title: u.title, about: u.about }));

export const LEVELS: readonly LevelDef[] = [
  ...unit(1, [
    { title: { ro: 'Atinge și numără', en: 'Tap and Count' }, forms: x(4, 'count'), hi: 2, intro: 'count',
      tip: { ro: 'Atinge fiecare lucru o singură dată. Fiecare primește numărul lui, iar ultimul număr spune câte sunt.', en: 'Tap each thing once. Each gets its number, and the last number says how many there are.' } },
    { title: { ro: 'Până la trei', en: 'Up to Three' }, forms: x(4, 'count'),
      tip: { ro: 'Numărați împreună, cu voce tare: unu, doi, trei.', en: 'Count out loud together: one, two, three.' } },
    { title: { ro: 'Ca pe zar', en: 'Like on a Die' }, forms: x(5, 'count'), spread: 1,
      tip: { ro: 'Aceleași numere, așezate ca punctele de pe un zar.', en: 'The same numbers, laid out like the dots on a die.' } },
    { title: { ro: 'Câte sunt?', en: 'How Many?' }, forms: x(4, 'howmany'), cards: 2, intro: 'howmany',
      tip: { ro: 'Privește grupul și alege cartonașul cu tot atâtea puncte. Cifra și punctele spun același lucru.', en: 'Look at the group and choose the card with as many dots. The digit and the dots say the same thing.' } },
    { title: { ro: 'Trei cartonașe', en: 'Three Cards' }, forms: x(5, 'howmany'), spread: 1,
      tip: { ro: 'Acum sunt trei cartonașe. Dacă nu ești sigur, numără punctele.', en: 'Now there are three cards. If you are not sure, count the dots.' } },
    { title: { ro: 'Numără, apoi alege', en: 'Count, Then Choose' }, forms: x(4, 'countAsk'),
      tip: { ro: 'După ce ai numărat, alege cartonașul: ultimul număr spus este răspunsul.', en: 'When you have counted, choose the card: the last number you said is the answer.' } },
    { title: { ro: 'Alte lucruri, același număr', en: 'Other Things, the Same Number' }, forms: ['howmany', 'count', 'howmany', 'countAsk', 'howmany'], spread: 1,
      tip: { ro: 'Trei mere, trei rățuște, trei frunze: numărul rămâne același.', en: 'Three apples, three ducklings, three leaves: the number stays the same.' } },
    { title: { ro: 'Petrecerea celor trei', en: 'The Party of Three' }, forms: ['count', 'howmany', 'countAsk', 'howmany', 'count', 'howmany'], spread: 1 },
  ]),
  ...unit(2, [
    { title: { ro: 'Patru și cinci', en: 'Four and Five' }, forms: x(5, 'count'), lo: 3,
      tip: { ro: 'Numerele cresc: patru și cinci. Atinge lucrurile pe rând, fără grabă.', en: 'The numbers grow: four and five. Tap the things one by one, no hurry.' } },
    { title: { ro: 'Câte sunt, până la cinci', en: 'How Many, up to Five' }, forms: x(5, 'howmany'),
      tip: { ro: 'Trei cartonașe, numere până la cinci. Numără întâi, alege apoi.', en: 'Three cards, numbers up to five. Count first, then choose.' } },
    { title: { ro: 'Zarul până la cinci', en: 'The Die up to Five' }, forms: ['howmany', 'countAsk', 'howmany', 'howmany', 'countAsk'], spread: 1,
      tip: { ro: 'Cinci arată ca pe zar: patru colțuri și unul la mijloc.', en: 'Five looks as on a die: four corners and one in the middle.' } },
    { title: { ro: 'Pune în coș', en: 'Into the Basket' }, forms: x(4, 'give'), hi: 3, intro: 'give',
      tip: { ro: 'Cartonașul spune câte. Trage sau atinge lucrurile ca să ajungă în coș, apoi apasă butonul verde. Atinge coșul ca să scoți unul.', en: 'The card says how many. Drag or tap the things into the basket, then press the green key. Tap the basket to take one out.' } },
    { title: { ro: 'Coșul până la cinci', en: 'The Basket up to Five' }, forms: x(5, 'give'), lo: 2,
      tip: { ro: 'Pe masă sunt mai multe decât trebuie. Oprește-te când ai pus câte arată cartonașul.', en: 'There are more on the table than you need. Stop when you have put in as many as the card shows.' } },
    { title: { ro: 'Împrăștiate', en: 'Scattered' }, forms: ['count', 'howmany', 'count', 'howmany', 'countAsk'], spread: 2,
      tip: { ro: 'Lucrurile nu mai stau la rând. Numără-le pe fiecare o singură dată.', en: 'The things no longer stand in a row. Count each of them once only.' } },
    { title: { ro: 'Numără și pune', en: 'Count and Give' }, forms: ['howmany', 'give', 'countAsk', 'give', 'howmany', 'give'], spread: 1,
      tip: { ro: 'Uneori numeri ce vezi, alteori pui tu câte ți se cere.', en: 'Sometimes you count what you see, sometimes you put out as many as you are asked for.' } },
    { title: { ro: 'Picnicul celor cinci', en: 'The Picnic of Five' }, forms: ['count', 'howmany', 'give', 'countAsk', 'howmany', 'give', 'howmany'], spread: 2 },
  ]),
  ...unit(3, [
    { title: { ro: 'Unde sunt mai multe?', en: 'Which Has More?' }, forms: x(5, 'more'), intro: 'compare',
      tip: { ro: 'Două grupuri: atinge-l pe cel cu mai multe lucruri. Dacă nu ești sigur, le numărăm împreună.', en: 'Two groups: tap the one with more things. If you are not sure, we count them together.' } },
    { title: { ro: 'Unde sunt mai puține?', en: 'Which Has Fewer?' }, forms: x(5, 'fewer'),
      tip: { ro: 'Acum invers: atinge grupul cu mai puține lucruri.', en: 'Now the other way round: tap the group with fewer things.' } },
    { title: { ro: 'Aproape la fel', en: 'Nearly the Same' }, forms: ['more', 'fewer', 'more', 'fewer', 'more'], fine: true,
      tip: { ro: 'Grupurile diferă doar cu unul. Potrivește-le în minte, unul câte unul.', en: 'The groups differ by just one. Match them up in your head, one by one.' } },
    { title: { ro: 'Mai vine unul', en: 'One More Comes' }, forms: x(5, 'onemore'), intro: 'onemore',
      tip: { ro: 'Un lucru vine lângă celelalte. Cu unul mai mult înseamnă numărul următor.', en: 'One thing comes to join the others. One more means the next number.' } },
    { title: { ro: 'Unul pleacă', en: 'One Goes Away' }, forms: x(5, 'oneless'),
      tip: { ro: 'Un lucru pleacă. Cu unul mai puțin înseamnă numărul dinainte.', en: 'One thing goes away. One fewer means the number before.' } },
    { title: { ro: 'Vine sau pleacă?', en: 'Coming or Going?' }, forms: ['onemore', 'oneless', 'onemore', 'oneless', 'onemore', 'oneless'],
      tip: { ro: 'Uită-te întâi ce se întâmplă: vine unul sau pleacă unul?', en: 'First look at what happens: does one come or does one go?' } },
    { title: { ro: 'Toate la un loc', en: 'All of It Together' }, forms: ['more', 'onemore', 'fewer', 'oneless', 'give', 'howmany'], spread: 2,
      tip: { ro: 'La fiecare pas ți se cere altceva. Privește întâi imaginea.', en: 'Each step asks for something else. Look at the picture first.' } },
    { title: { ro: 'Serbarea din poiană', en: 'The Meadow Fair' }, forms: ['more', 'onemore', 'give', 'fewer', 'oneless', 'countAsk', 'howmany'], spread: 2, fine: true },
  ]),
  ...unit(4, [
    { title: { ro: 'Șase și șapte', en: 'Six and Seven' }, forms: x(5, 'count'), lo: 5,
      tip: { ro: 'Șase și șapte: după cinci începe un rând nou.', en: 'Six and seven: after five a new row begins.' } },
    { title: { ro: 'Câte sunt, până la șapte', en: 'How Many, up to Seven' }, forms: x(5, 'howmany'), lo: 3, spread: 1,
      tip: { ro: 'Șase arată ca pe zar: trei și cu trei. La șapte, un rând plin înseamnă cinci, și încă doi.', en: 'Six looks as on a die: three and three. For seven, a full row is five, and two more.' } },
    { title: { ro: 'Ce număr urmează?', en: 'What Comes Next?' }, forms: x(5, 'next'), intro: 'next',
      tip: { ro: 'Numerele stau la rând, ca mărgelele pe ață. Care vine după?', en: 'The numbers stand in a row, like beads on a string. Which one comes after?' } },
    { title: { ro: 'Numărul care lipsește', en: 'The Missing Number' }, forms: x(5, 'between'),
      tip: { ro: 'Acum lipsește un număr de la început sau din mijloc.', en: 'Now a number is missing from the start or from the middle.' } },
    { title: { ro: 'Mari și mici', en: 'Big and Small' }, forms: ['count', 'howmany', 'countAsk', 'howmany', 'more', 'fewer'], spread: 3,
      tip: { ro: 'Unele sunt mari, altele mici, de culori diferite. Numărăm lucrurile, oricum ar arăta.', en: 'Some are big, some small, in different colours. We count the things, whatever they look like.' } },
    { title: { ro: 'Coșul până la șapte', en: 'The Basket up to Seven' }, forms: x(5, 'give'), lo: 3,
      tip: { ro: 'Punctele de pe cartonaș te ajută: câte un lucru pentru fiecare punct.', en: 'The dots on the card help: one thing for each dot.' } },
    { title: { ro: 'Șapte, în toate felurile', en: 'Seven, Every Way' }, forms: ['more', 'onemore', 'next', 'fewer', 'oneless', 'between'], spread: 2, fine: true,
      tip: { ro: 'Tot ce știi, cu numere până la șapte.', en: 'Everything you know, with numbers up to seven.' } },
    { title: { ro: 'Petrecerea buburuzelor', en: 'The Ladybirds’ Party' }, forms: ['countAsk', 'give', 'more', 'onemore', 'next', 'howmany', 'oneless', 'between'], spread: 3, fine: true },
  ]),
  ...PLANS.flatMap((p, i) => built(TAUGHT.length + i + 1, p)),
];

export const levelById = (id: string): LevelDef | undefined => LEVELS.find((l) => l.id === id);
