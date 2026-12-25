import { type Form, type LevelDef, type Text } from './types';

/**
 * The path: 8 units of 8 levels (D-202, D-193). Units 1 to 4 teach, one idea a level, written by hand: tapping to
 * count and choosing the card (to three), the basket (to five), more and fewer and one more or less (to five),
 * the row of numbers and things of several sizes (to seven). Units 5 to 8 bring the box of ten (to ten), two groups together (to ten), a full
 * box and some more (ten to fifteen), and all of it up to twenty, where a sum is written with its signs for the first
 * time. Every level has an idea of its own, which its name and its tip tell: numbers that climb like stairs, a heap, a
 * round dance, one dozen in every shape. The last level of each unit is a
 * small party that mixes what the unit taught: nothing to beat, only more of it. A level says which tasks come and
 * how large the numbers are; which numbers, which things and where they lie come from the seed.
 */
export const UNIT_COUNT = 8;

/** The numbers each unit's cards may show. */
export const RANGES: ReadonlyArray<readonly [number, number]> = [[1, 3], [1, 5], [1, 5], [1, 7], [1, 10], [1, 10], [10, 15], [1, 20]];

/** A level as it is written below: what it leaves out is its unit's range, three cards, and groups in rows. */
type Row = Pick<LevelDef, 'title' | 'forms'> & Partial<Pick<LevelDef, 'tip' | 'lo' | 'hi' | 'cards' | 'spread' | 'fine' | 'intro' | 'lay' | 'things' | 'day' | 'run' | 'chain' | 'from' | 'echo' | 'twin'>>;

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
    return { id: `u${n}-${i + 1}`, unit: n, index: i + 1, ...(boss ? { boss: true } : {}), lo, hi, cards: 3, spread: 0, ...row, ...pars(n, boss) };
  });
}

/* ---------------- the path ---------------- */

const ABOUT: ReadonlyArray<{ title: Text; about: Text }> = [
  { title: { ro: 'Unu, doi, trei', en: 'One, Two, Three' }, about: { ro: 'Atinge și numără. Ultimul număr spune câte sunt.', en: 'Tap and count. The last number says how many.' } },
  { title: { ro: 'Până la cinci', en: 'Up to Five' }, about: { ro: 'Patru și cinci, apoi coșul: pune în el exact câte arată cartonașul.', en: 'Four and five, then the basket: put in exactly as many as the card shows.' } },
  { title: { ro: 'Mai multe, mai puține', en: 'More and Fewer' }, about: { ro: 'Două grupuri de comparat, și ce se întâmplă când vine sau pleacă unul.', en: 'Two groups to compare, and what happens when one comes or goes.' } },
  { title: { ro: 'Șapte buburuze', en: 'Seven Ladybirds' }, about: { ro: 'Numerele până la șapte, puse la rând, împrăștiate, mari și mici.', en: 'The numbers up to seven, in a row, scattered, big and small.' } },
  { title: { ro: 'Cutia de zece', en: 'The Box of Ten' }, about: { ro: 'Zece locuri, două rânduri de câte cinci: numerele până la zece se văd dintr-o privire.', en: 'Ten places, two rows of five: the numbers up to ten at a glance.' } },
  { title: { ro: 'Împreună', en: 'Together' }, about: { ro: 'Două grupuri se adună într-unul singur. Câte sunt cu totul?', en: 'Two groups come together into one. How many in all?' } },
  { title: { ro: 'Peste zece', en: 'Past Ten' }, about: { ro: 'O cutie plină și încă puțin: unsprezece, doisprezece… până la cincisprezece.', en: 'A full box and a little more: eleven, twelve… up to fifteen.' } },
  { title: { ro: 'Până la douăzeci', en: 'All the Way to Twenty' }, about: { ro: 'Două cutii pline fac douăzeci. Tot ce ai învățat, cu numere mari.', en: 'Two full boxes make twenty. Everything you have learned, with big numbers.' } },
];

export const UNITS: ReadonlyArray<{ unit: number; title: Text; about: Text }> =
  ABOUT.map((u, i) => ({ unit: i + 1, ...u }));

export const LEVELS: readonly LevelDef[] = [
  ...unit(1, [
    { title: { ro: 'Atinge și numără', en: 'Tap and Count' }, forms: x(4, 'count'), hi: 2, intro: 'count',
      tip: { ro: 'Atinge fiecare lucru o singură dată. Fiecare primește numărul lui, iar ultimul număr spune câte sunt.', en: 'Tap each thing once. Each gets its number, and the last number says how many there are.' } },
    { title: { ro: 'Scărița numerelor', en: 'The Little Stairs' }, forms: x(4, 'count'), run: true, lay: 'stairs', things: [4, 2],
      tip: { ro: 'Numerele urcă și coboară câte o treaptă: unu, doi, trei și înapoi. Numărați cu voce tare.', en: 'The numbers go up and down one stair at a time: one, two, three and back. Count out loud together.' } },
    { title: { ro: 'Ca pe zar', en: 'Like on a Die' }, forms: x(5, 'count'), spread: 1,
      tip: { ro: 'Aceleași numere, așezate ca punctele de pe un zar.', en: 'The same numbers, laid out like the dots on a die.' } },
    { title: { ro: 'Câte sunt?', en: 'How Many?' }, forms: x(4, 'howmany'), cards: 2, intro: 'howmany',
      tip: { ro: 'Privește grupul și alege cartonașul cu tot atâtea puncte. Cifra și punctele spun același lucru.', en: 'Look at the group and choose the card with as many dots. The digit and the dots say the same thing.' } },
    { title: { ro: 'Pe potecă', en: 'Along the Path' }, forms: x(5, 'howmany'), spread: 1, lay: 'path', things: [4, 2],
      tip: { ro: 'Rățuște și buburuze merg una după alta. Câte trec? Acum sunt trei cartonașe: numără și punctele.', en: 'Ducklings and ladybirds walk one behind another. How many pass by? There are three cards now: count the dots too.' } },
    { title: { ro: 'Numără, apoi alege', en: 'Count, Then Choose' }, forms: x(4, 'countAsk'),
      tip: { ro: 'După ce ai numărat, alege cartonașul: ultimul număr spus este răspunsul.', en: 'When you have counted, choose the card: the last number you said is the answer.' } },
    { title: { ro: 'Alte lucruri, același număr', en: 'Other Things, the Same Number' }, forms: ['howmany', 'count', 'howmany', 'countAsk', 'howmany'], spread: 1, day: 3,
      tip: { ro: 'Azi e ziua lui trei: trei mere, trei rățuște, trei frunze. Lucrurile se schimbă, numărul rămâne același.', en: 'Today is three’s day: three apples, three ducklings, three leaves. The things change, the number stays the same.' } },
    { title: { ro: 'Petrecerea celor trei', en: 'The Party of Three' }, forms: ['count', 'howmany', 'countAsk', 'howmany', 'count', 'howmany'], spread: 1 },
  ]),
  ...unit(2, [
    { title: { ro: 'Două câte două', en: 'Two by Two' }, forms: x(5, 'count'), lo: 3, lay: 'pairs',
      tip: { ro: 'Patru și cinci: lucrurile stau două câte două. Rămâne vreunul fără pereche?', en: 'Four and five: the things stand two by two. Is one left without a partner?' } },
    { title: { ro: 'Grămăjoara', en: 'The Little Heap' }, forms: x(5, 'howmany'), lay: 'heap', things: [0, 1, 6],
      tip: { ro: 'Mere, ghinde și pietricele, clădite unele peste altele. Numără rândul de sus, apoi pe cel de jos.', en: 'Apples, acorns and pebbles, piled on top of each other. Count the top row, then the one below.' } },
    { title: { ro: 'Zarul până la cinci', en: 'The Die up to Five' }, forms: ['howmany', 'countAsk', 'howmany', 'howmany', 'countAsk'], spread: 1,
      tip: { ro: 'Cinci arată ca pe zar: patru colțuri și unul la mijloc.', en: 'Five looks as on a die: four corners and one in the middle.' } },
    { title: { ro: 'Pune în coș', en: 'Into the Basket' }, forms: x(4, 'give'), hi: 3, intro: 'give',
      tip: { ro: 'Cartonașul spune câte. Trage sau atinge lucrurile ca să ajungă în coș, apoi apasă butonul verde. Atinge coșul ca să scoți unul.', en: 'The card says how many. Drag or tap the things into the basket, then press the green key. Tap the basket to take one out.' } },
    { title: { ro: 'Coșul cu trepte', en: 'The Stepping Basket' }, forms: x(5, 'give'), lo: 2, run: true,
      tip: { ro: 'De fiecare dată coșul cere cu unul mai mult sau cu unul mai puțin decât înainte. Oprește-te când ai pus câte arată cartonașul.', en: 'Each time the basket asks for one more or one fewer than before. Stop when you have put in as many as the card shows.' } },
    { title: { ro: 'Împrăștiate', en: 'Scattered' }, forms: ['count', 'howmany', 'count', 'howmany', 'countAsk'], spread: 2,
      tip: { ro: 'Lucrurile nu mai stau la rând. Numără-le pe fiecare o singură dată.', en: 'The things no longer stand in a row. Count each of them once only.' } },
    { title: { ro: 'Tot atâtea', en: 'Just as Many' }, forms: ['howmany', 'give', 'countAsk', 'give', 'howmany', 'give'], spread: 1, echo: true,
      tip: { ro: 'Întâi numeri ce vezi, apoi pui în coș tot atâtea.', en: 'First you count what you see, then you put just as many in the basket.' } },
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
    { title: { ro: 'Rățuștele pe lac', en: 'The Duck Pond' }, forms: ['onemore', 'onemore', 'oneless', 'onemore', 'oneless', 'oneless'], chain: true, things: [4], from: 2,
      tip: { ro: 'Același cârd, de la început până la sfârșit: mai vine o rățușcă, mai pleacă una. Câte sunt acum?', en: 'The same ducklings from start to end: one more comes, one goes. How many are there now?' } },
    { title: { ro: 'Toate la un loc', en: 'All of It Together' }, forms: ['more', 'onemore', 'fewer', 'oneless', 'give', 'howmany'], spread: 2,
      tip: { ro: 'La fiecare pas ți se cere altceva. Privește întâi imaginea.', en: 'Each step asks for something else. Look at the picture first.' } },
    { title: { ro: 'Serbarea din poiană', en: 'The Meadow Fair' }, forms: ['more', 'onemore', 'give', 'fewer', 'oneless', 'countAsk', 'howmany'], spread: 2, fine: true },
  ]),
  ...unit(4, [
    { title: { ro: 'Șase și șapte', en: 'Six and Seven' }, forms: x(5, 'count'), lo: 5,
      tip: { ro: 'Șase și șapte: după cinci începe un rând nou.', en: 'Six and seven: after five a new row begins.' } },
    { title: { ro: 'Caută numărul', en: 'Find the Number' }, forms: x(5, 'find'), lo: 3, spread: 1,
      tip: { ro: 'Cartonașul arată un număr. Atinge grupul care are tot atâtea. Șase arată ca pe zar: trei și cu trei.', en: 'The card shows a number. Tap the group that has as many. Six looks as on a die: three and three.' } },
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
  ...unit(5, [
    { title: { ro: 'Cutia de zece', en: 'The Box of Ten' }, forms: x(5, 'read'), spread: 1, intro: 'frame',
      tip: { ro: 'Cutia are două rânduri de câte cinci. Un rând plin înseamnă cinci: de acolo numeri mai departe.', en: 'The box has two rows of five. A full row is five: count on from there.' } },
    { title: { ro: 'Umple cutia', en: 'Fill the Box' }, forms: x(5, 'fill'), spread: 1,
      tip: { ro: 'Atinge grămada ca să pui câte unul în cutie. Atinge cutia ca să scoți unul. Când sunt câte arată cartonașul, apasă butonul verde.', en: 'Tap the heap to put one in the box. Tap the box to take one out. When there are as many as the card shows, press the green key.' } },
    { title: { ro: 'Până la zece', en: 'Up to Ten' }, forms: x(6, 'count'), lo: 6, spread: 1,
      tip: { ro: 'Opt, nouă, zece: multe lucruri. Atinge-le pe rând, de la stânga la dreapta, ca să nu sari niciunul.', en: 'Eight, nine, ten: a lot of things. Tap them in order, left to right, so none is skipped.' } },
    { title: { ro: 'Cutia se umple', en: 'The Box Fills Up' }, forms: ['read', 'fill', 'read', 'fill', 'read'], run: true, from: 6,
      tip: { ro: 'La fiecare pas, încă unul în cutie: șase, șapte, opt, nouă… până e plină.', en: 'One more in the box at each step: six, seven, eight, nine… until it is full.' } },
    { title: { ro: 'Perechi', en: 'Pairs' }, forms: ['howmany', 'more', 'countAsk', 'howmany', 'fewer', 'howmany'], lo: 3, lay: 'pairs',
      tip: { ro: 'Fiecare stă lângă perechea lui. Numără câte două: două, patru, șase… și vezi dacă rămâne unul singur.', en: 'Each stands by its partner. Count in twos: two, four, six… and see whether one is left alone.' } },
    { title: { ro: 'Buburuzele zboară acasă', en: 'Ladybirds Fly Home' }, forms: x(6, 'oneless'), cards: 4, chain: true, things: [2], from: 10,
      tip: { ro: 'Sunt zece și pleacă una câte una: nouă, opt, șapte… Numărăm înapoi.', en: 'There are ten, and they leave one by one: nine, eight, seven… We count backwards.' } },
    { title: { ro: 'Hora din poiană', en: 'The Round Dance' }, forms: ['howmany', 'more', 'countAsk', 'fewer', 'howmany', 'more', 'howmany'], lo: 4, cards: 4, lay: 'ring', fine: true,
      tip: { ro: 'Stau în cerc, ca la horă. Alege unul de la care pornești și numără până ajungi iar la el.', en: 'They stand in a ring, as in a round dance. Choose one to start from and count until you come back to it.' } },
    { title: { ro: 'Petrecerea celor zece', en: 'The Party of Ten' }, forms: ['between', 'read', 'howmany', 'fill', 'more', 'onemore', 'next', 'countAsk', 'fewer'], cards: 4, spread: 2, fine: true },
  ]),
  ...unit(6, [
    { title: { ro: 'Împreună', en: 'Together' }, forms: x(5, 'join'), hi: 6, spread: 2, intro: 'join',
      tip: { ro: 'Două grupuri mici se apropie. Numără-le pe toate la un loc: câte sunt împreună?', en: 'Two small groups move together. Count them all as one: how many altogether?' } },
    { title: { ro: 'Gemenii', en: 'The Twins' }, forms: x(5, 'join'), lo: 2, spread: 1, twin: true,
      tip: { ro: 'Două grupuri la fel, ca doi gemeni: două și cu două, trei și cu trei… Câte sunt împreună?', en: 'Two groups just the same, like twins: two and two, three and three… How many altogether?' } },
    { title: { ro: 'Numere mari și mici', en: 'Bigger and Smaller Numbers' }, forms: ['moreNum', 'fewerNum', 'moreNum', 'fewerNum', 'moreNum', 'fewerNum'], spread: 2,
      tip: { ro: 'Acum compari două cartonașe. Punctele te ajută: mai multe puncte, număr mai mare.', en: 'Now you compare two cards. The dots help: more dots, a bigger number.' } },
    { title: { ro: 'Prietenii lui zece', en: 'Friends of Ten' }, forms: ['empty', 'join', 'empty', 'join', 'empty', 'join'], spread: 2, day: 10,
      tip: { ro: 'Șapte și trei sunt prieteni: împreună fac zece. Locurile goale din cutie arată câte mai lipsesc.', en: 'Seven and three are friends: together they make ten. The empty places in the box show how many are missing.' } },
    { title: { ro: 'Două grupuri și o cutie', en: 'Two Groups and a Box' }, forms: ['join', 'fill', 'join', 'fill', 'join', 'fill'], spread: 2, echo: true,
      tip: { ro: 'Afli câte sunt împreună, apoi pui tot atâtea în cutie.', en: 'Find out how many there are together, then put just as many in the box.' } },
    { title: { ro: 'Între doi vecini', en: 'Between Two Neighbours' }, forms: ['between', 'oneless', 'next', 'onemore', 'between', 'fewerNum', 'next'], cards: 4, spread: 2, fine: true,
      tip: { ro: 'Fiecare număr stă între doi vecini: unul mai mic și unul mai mare.', en: 'Each number stands between two neighbours: one smaller, one bigger.' } },
    { title: { ro: 'Grămezi mari', en: 'Big Heaps' }, forms: ['howmany', 'more', 'countAsk', 'howmany', 'fewer', 'countAsk', 'howmany'], lo: 4, cards: 4, lay: 'heap', things: [0, 1, 6], fine: true,
      tip: { ro: 'Grămada se lățește în jos: fiecare rând e mai lung decât cel de deasupra. Numără rând cu rând.', en: 'The heap widens downwards: each row is longer than the one above it. Count row by row.' } },
    { title: { ro: 'Toți împreună', en: 'All Together' }, forms: ['howmany', 'give', 'countAsk', 'join', 'read', 'moreNum', 'onemore', 'between', 'fill', 'join'], cards: 4, spread: 3, fine: true },
  ]),
  ...unit(7, [
    { title: { ro: 'Zece și încă puțin', en: 'Ten and a Few More' }, forms: x(5, 'read'),
      tip: { ro: 'O cutie plină înseamnă zece. Nu o mai număra: spune „zece” și mergi mai departe cu a doua cutie.', en: 'A full box is ten. No need to count it again: say “ten” and go on with the second box.' } },
    { title: { ro: 'A doua cutie se umple', en: 'The Second Box Fills Up' }, forms: ['fill', 'read', 'fill', 'read', 'fill'], run: true, from: 11,
      tip: { ro: 'Prima cutie e plină cu zece. În a doua, la fiecare pas, încă unul: unsprezece, doisprezece, treisprezece…', en: 'The first box is full with ten. In the second, one more at each step: eleven, twelve, thirteen…' } },
    { title: { ro: 'Zece și cu…', en: 'Ten and…' }, forms: x(6, 'join'),
      tip: { ro: 'Zece și cu trei fac treisprezece: așa sunt făcute numerele de după zece.', en: 'Ten and three make thirteen: that is how the numbers past ten are made.' } },
    { title: { ro: 'Unde sunt treisprezece?', en: 'Where Are Thirteen?' }, forms: ['find', 'next', 'find', 'read', 'find', 'between'],
      tip: { ro: 'Cartonașul arată un număr: caută grupul care are tot atâtea. Două rânduri pline fac zece.', en: 'The card shows a number: find the group that has as many. Two full rows make ten.' } },
    { title: { ro: 'O duzină', en: 'A Dozen' }, forms: ['read', 'onemore', 'fill', 'howmany', 'oneless', 'read', 'howmany'], day: 12,
      tip: { ro: 'Douăsprezece se mai spune și „o duzină”: o cutie plină și încă două. Azi le găsești în toate felurile.', en: 'Twelve is also called a dozen: a full box and two more. Today you meet it in every shape.' } },
    { title: { ro: 'Veverița strânge ghinde', en: 'The Squirrel’s Acorns' }, forms: [...x(5, 'onemore'), ...x(2, 'oneless')], cards: 4, chain: true, things: [1], from: 10,
      tip: { ro: 'Are zece ghinde și mai aduce câte una: unsprezece, douăsprezece… La sfârșit ronțăie două.', en: 'It has ten acorns and brings one more each time: eleven, twelve… In the end it nibbles two.' } },
    { title: { ro: 'Vecinii lui cincisprezece', en: 'The Neighbours of Fifteen' }, forms: ['between', 'moreNum', 'next', 'more', 'between', 'fewerNum', 'next', 'fewer'], cards: 4, spread: 1, fine: true,
      tip: { ro: 'Pe șirul numerelor, vecinul din stânga e cu unul mai mic, iar cel din dreapta cu unul mai mare.', en: 'In the row of numbers, the neighbour on the left is one smaller, the one on the right one bigger.' } },
    { title: { ro: 'Serbarea de după zece', en: 'The Past-Ten Party' }, forms: ['between', 'moreNum', 'fewerNum', 'read', 'more', 'onemore', 'fill', 'next', 'howmany', 'fewer'], cards: 4, spread: 1, fine: true },
  ]),
  ...unit(8, [
    { title: { ro: 'Scara până la douăzeci', en: 'The Stairs to Twenty' }, forms: x(6, 'read'), lo: 14, run: true, from: 15,
      tip: { ro: 'Câte o treaptă în sus: cincisprezece, șaisprezece… iar la douăzeci sunt două cutii pline.', en: 'One stair up at a time: fifteen, sixteen… and at twenty there are two full boxes.' } },
    { title: { ro: 'Semnele plus și egal', en: 'The Plus and Equals Signs' }, forms: x(6, 'sum'), lo: 2, hi: 10, spread: 1,
      tip: { ro: 'Acum scriem și cu semne: 3 + 4. Lucrurile rămân pe masă, ca să le poți număra.', en: 'Now we write it with signs too: 3 + 4. The things stay on the table, so you can still count them.' } },
    { title: { ro: 'Șirul până la douăzeci', en: 'The Row up to Twenty' }, forms: ['next', 'between', 'next', 'between', 'onemore', 'oneless'], lo: 12, spread: 1,
      tip: { ro: 'După nouăsprezece vine douăzeci. Punctele de pe cartonașe arată cât de mare e fiecare număr.', en: 'After nineteen comes twenty. The dots on the cards show how big each number is.' } },
    { title: { ro: 'Aproape două cutii', en: 'Nearly Two Boxes' }, forms: ['empty', 'sum', 'empty', 'fill', 'empty', 'sum', 'empty'], lo: 8, spread: 1,
      tip: { ro: 'Câte mai încap în a doua cutie? Numără locurile goale.', en: 'How many more fit in the second box? Count the empty places.' } },
    { title: { ro: 'Grămada cea mare', en: 'The Great Heap' }, forms: ['howmany', 'sum', 'countAsk', 'find', 'howmany', 'sum', 'countAsk'], lo: 8, lay: 'heap', things: [0, 1, 6],
      tip: { ro: 'Sunt multe, clădite rând peste rând. Numără-le de sus în jos, fără grabă.', en: 'There are a lot, piled row upon row. Count them from the top down, no hurry.' } },
    { title: { ro: 'Perechi și gemeni', en: 'Pairs and Twins' }, forms: ['howmany', 'sum', 'oneless', 'howmany', 'sum', 'countAsk', 'join', 'howmany'], lo: 8, cards: 4, spread: 1, lay: 'pairs', twin: true,
      tip: { ro: 'Totul vine în doi: lucrurile stau perechi, iar semnul plus leagă numere gemene, ca 4 + 4.', en: 'Everything comes in twos: things stand in pairs, and the plus sign joins twin numbers, like 4 + 4.' } },
    { title: { ro: 'Numărătoarea inversă', en: 'The Countdown' }, forms: ['read', 'oneless', 'howmany', 'read', 'oneless', 'howmany', 'read', 'oneless'], lo: 8, cards: 4, run: true, from: 20,
      tip: { ro: 'Pornim de la douăzeci și coborâm: nouăsprezece, optsprezece… La capăt ne așteaptă petrecerea.', en: 'We start from twenty and go down: nineteen, eighteen… The party is waiting at the end.' } },
    { title: { ro: 'Marea numărătoare', en: 'The Great Count' }, forms: ['fewerNum', 'oneless', 'next', 'more', 'fewer', 'read', 'sum', 'moreNum', 'fill', 'onemore', 'between'], lo: 8, cards: 4, spread: 2, fine: true },
  ]),
];

export const levelById = (id: string): LevelDef | undefined => LEVELS.find((l) => l.id === id);
