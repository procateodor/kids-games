import { SHELL_STRINGS, enCount, roCount, type ShellStrings } from '../kit/strings';
import type { Locale, Task } from './engine/types';

/**
 * How Many?'s own words, Romanian first, English second, on top of the words every game shares (kit/strings.ts,
 * D-143): `STRINGS[locale]` holds both. The child cannot read: every task is asked by its picture, and these are the
 * host's short lines for a grown-up to read aloud, the panels' words, and what a screen reader is told. A callout
 * beside the bar is a word or two (`short`); whole sentences go to the host's line and to the screen reader.
 */
export interface HowManyStrings extends ShellStrings {
  game: string;
  goal: (tasks: number, lo: number, hi: number) => string;
  goalShort: string;
  noClock: string;
  starMisses: (n: number) => string;
  starFirst: (n: number, of: number) => string;
  controlsKeys: string;
  controlsTouch: string;
  /** „3 mere”, „1 măr”, „20 de mere”; one of them by its bare name („măr”). */
  things: (what: number, n: number) => string;
  thing: (what: number) => string;
  /** The host's line for a task: what is asked, what is said once it is done, and how the game helps after a wrong try. */
  ask: (t: Task, counted: boolean) => string;
  yes: (t: Task) => string;
  help: (t: Task, over: number) => string;
  /** What is shouted beside the bar: a word or two. */
  short: { right: string; made: string; again: string };
  /** The names a screen reader gives the things on the table. */
  label: {
    card: (n: number) => string;
    counted: (thing: string, mark: number) => string;
    toBasket: (thing: string) => string;
    basket: (inside: string) => string;
    box: (inside: string) => string;
    heap: (what: number) => string;
    done: string;
    side: (i: number, what: string) => string;
    table: (things: string) => string;
    row: string;
    hole: string;
    asked: (n: number) => string;
    step: (n: number, of: number) => string;
  };
  /** The result's words for a lost level, which this game never shows: no level of it can be lost. */
  never: { title: string; hint: string };
  looks: { title: string; locked: (stars: number) => string };
  stats: ShellStrings['stats'] & { first: string };
  boardLabel: (p: { step: number; steps: number; line: string; score: number; paused: boolean }) => string;
}

const shell = SHELL_STRINGS;

/** The things by name: one with its article, the bare name, the plural. */
const RO: ReadonlyArray<readonly [a: string, one: string, many: string]> = [
  ['un măr', 'măr', 'mere'], ['o ghindă', 'ghindă', 'ghinde'], ['o buburuză', 'buburuză', 'buburuze'], ['o ciupercă', 'ciupercă', 'ciuperci'],
  ['o rățușcă', 'rățușcă', 'rățuște'], ['o frunză', 'frunză', 'frunze'], ['o pietricică', 'pietricică', 'pietricele'], ['o floare', 'floare', 'flori'],
];
const EN: ReadonlyArray<readonly [one: string, many: string]> = [
  ['apple', 'apples'], ['acorn', 'acorns'], ['ladybird', 'ladybirds'], ['mushroom', 'mushrooms'],
  ['duckling', 'ducklings'], ['leaf', 'leaves'], ['pebble', 'pebbles'], ['flower', 'flowers'],
];
const ro = (what: number) => RO[what % RO.length]!;
const en = (what: number) => EN[what % EN.length]!;
const roThings = (what: number, n: number): string => roCount(n, ro(what)[1], ro(what)[2]);
const enThings = (what: number, n: number): string => enCount(n, en(what)[0], en(what)[1]);
/**
 * The number in a sentence about things is a word: a grown-up or a voice reads the line to a child who is learning
 * just that, and „2 mere” or „12 flori” said as „doi”, „doisprezece” is wrong („două mere”, „douăsprezece flori”; the
 * eight things are all feminine or neuter, so their plural takes the feminine number). The digit is on the cards.
 */
const RO_NUM = ['', '', 'două', 'trei', 'patru', 'cinci', 'șase', 'șapte', 'opt', 'nouă', 'zece', 'unsprezece', 'douăsprezece', 'treisprezece', 'paisprezece', 'cincisprezece', 'șaisprezece', 'șaptesprezece', 'optsprezece', 'nouăsprezece', 'douăzeci de'];
const EN_NUM = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
const roSaid = (t: Task): string => (t.n === 1 ? ro(t.what)[0] : RO_NUM[t.n] ? `${RO_NUM[t.n]} ${ro(t.what)[2]}` : roThings(t.what, t.n));
const enSaid = (t: Task): string => (EN_NUM[t.n] ? `${EN_NUM[t.n]} ${en(t.what)[t.n === 1 ? 0 : 1]}` : enThings(t.what, t.n));
/** A number asked for by itself: „două” for the things, „douăzeci” without its „de”. */
const roNum = (t: Task): string => (t.n === 1 ? ro(t.what)[0] : (RO_NUM[t.n] ?? String(t.n)).replace(/ de$/, ''));
const cap = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);
/** The two numbers a task compares: the right one, then the other. */
const pair = (t: Task): [number, number] => {
  const both = t.groups.length ? t.groups.map((g) => g.n) : t.cards;
  return [both[t.answer]!, both[1 - t.answer]!];
};

function roAsk(t: Task, counted: boolean): string {
  switch (t.form) {
    case 'count': return `Atinge fiecare ${ro(t.what)[1]} și numără.`;
    case 'countAsk': return counted ? `Câte ${ro(t.what)[2]} sunt?` : `Atinge fiecare ${ro(t.what)[1]} și numără.`;
    case 'howmany': return `Câte ${ro(t.what)[2]} sunt?`;
    case 'give': return t.echo ? `Acum pune tot atâtea ${ro(t.what)[2]} în coș.` : `Pune ${roSaid(t)} în coș.`;
    case 'more': return 'Unde sunt mai multe?';
    case 'fewer': return 'Unde sunt mai puține?';
    case 'moreNum': return 'Care număr e mai mare?';
    case 'fewerNum': return 'Care număr e mai mic?';
    case 'find': return `Unde ${t.n === 1 ? 'este' : 'sunt'} ${roNum(t)}?`;
    case 'onemore': return `Mai vine ${ro(t.what)[0]}. Câte sunt acum?`;
    case 'oneless': return `Pleacă ${ro(t.what)[0]}. Câte rămân?`;
    case 'next': return 'Ce număr urmează?';
    case 'between': return 'Ce număr lipsește?';
    case 'read': return `Câte ${ro(t.what)[2]} sunt în cutie?`;
    case 'fill': return t.echo ? `Acum pune tot atâtea ${ro(t.what)[2]} în cutie.` : `Pune ${roSaid(t)} în cutie.`;
    case 'empty': return 'Câte locuri goale sunt?';
    case 'join': case 'sum': return 'Câte sunt împreună?';
  }
}
function enAsk(t: Task, counted: boolean): string {
  switch (t.form) {
    case 'count': return `Tap each ${en(t.what)[0]} and count.`;
    case 'countAsk': return counted ? `How many ${en(t.what)[1]}?` : `Tap each ${en(t.what)[0]} and count.`;
    case 'howmany': return `How many ${en(t.what)[1]}?`;
    case 'give': return t.echo ? `Now put just as many ${en(t.what)[1]} in the basket.` : `Put ${enSaid(t)} in the basket.`;
    case 'more': return 'Which has more?';
    case 'fewer': return 'Which has fewer?';
    case 'moreNum': return 'Which number is bigger?';
    case 'fewerNum': return 'Which number is smaller?';
    case 'find': return `Where ${t.n === 1 ? 'is' : 'are'} ${t.n === 1 ? enSaid(t) : EN_NUM[t.n] ?? t.n}?`;
    case 'onemore': return `One more ${en(t.what)[0]} comes. How many now?`;
    case 'oneless': return `One ${en(t.what)[0]} goes away. How many are left?`;
    case 'next': return 'Which number comes next?';
    case 'between': return 'Which number is missing?';
    case 'read': return `How many ${en(t.what)[1]} in the box?`;
    case 'fill': return t.echo ? `Now put just as many ${en(t.what)[1]} in the box.` : `Put ${enSaid(t)} in the box.`;
    case 'empty': return 'How many empty places are there?';
    case 'join': case 'sum': return 'How many altogether?';
  }
}

function roYes(t: Task): string {
  const n = t.n;
  switch (t.form) {
    case 'count': return n === 1 ? `Este ${roSaid(t)}.` : `Sunt ${roSaid(t)}.`;
    case 'countAsk': case 'howmany': return `Da! ${cap(roSaid(t))}.`;
    case 'give': return `Da! ${cap(roSaid(t))} în coș.`;
    case 'read': case 'fill': return `Da! ${cap(roSaid(t))} în cutie.`;
    case 'more': return `Da! ${pair(t)[0]} e mai mult decât ${pair(t)[1]}.`;
    case 'fewer': return `Da! ${pair(t)[0]} e mai puțin decât ${pair(t)[1]}.`;
    case 'moreNum': return `Da! ${pair(t)[0]} e mai mare decât ${pair(t)[1]}.`;
    case 'fewerNum': return `Da! ${pair(t)[0]} e mai mic decât ${pair(t)[1]}.`;
    case 'find': return `Da! Aici ${n === 1 ? 'este' : 'sunt'} ${roSaid(t)}.`;
    case 'empty': return n === 1 ? 'Da! Un loc gol.' : `Da! ${cap(RO_NUM[n]!)} locuri goale.`;
    case 'onemore': return `Da! ${n - 1} și cu 1 fac ${n}.`;
    case 'oneless': return `Da! ${n + 1} fără 1 fac ${n}.`;
    case 'next': return `Da! După ${n - 1} vine ${n}.`;
    case 'between': return t.hole === 0 ? `Da! Înainte de ${n + 1} vine ${n}.` : `Da! Între ${n - 1} și ${n + 1} este ${n}.`;
    case 'join': case 'sum': return `Da! ${t.groups[0]!.n} și cu ${t.groups[1]!.n} fac ${n}.`;
  }
}
function enYes(t: Task): string {
  const n = t.n;
  switch (t.form) {
    case 'count': return n === 1 ? `There is ${enSaid(t)}.` : `There are ${enSaid(t)}.`;
    case 'countAsk': case 'howmany': return `Yes! ${cap(enSaid(t))}.`;
    case 'give': return `Yes! ${cap(enSaid(t))} in the basket.`;
    case 'read': case 'fill': return `Yes! ${cap(enSaid(t))} in the box.`;
    case 'more': return `Yes! ${pair(t)[0]} is more than ${pair(t)[1]}.`;
    case 'fewer': return `Yes! ${pair(t)[0]} is fewer than ${pair(t)[1]}.`;
    case 'moreNum': return `Yes! ${pair(t)[0]} is bigger than ${pair(t)[1]}.`;
    case 'fewerNum': return `Yes! ${pair(t)[0]} is smaller than ${pair(t)[1]}.`;
    case 'find': return `Yes! Here ${n === 1 ? 'is' : 'are'} ${enSaid(t)}.`;
    case 'empty': return n === 1 ? 'Yes! One empty place.' : `Yes! ${cap(EN_NUM[n]!)} empty places.`;
    case 'onemore': return `Yes! ${n - 1} and one more make ${n}.`;
    case 'oneless': return `Yes! ${n + 1} take away one leaves ${n}.`;
    case 'next': return `Yes! After ${n - 1} comes ${n}.`;
    case 'between': return t.hole === 0 ? `Yes! ${n} comes before ${n + 1}.` : `Yes! ${n} is between ${n - 1} and ${n + 1}.`;
    case 'join': case 'sum': return `Yes! ${t.groups[0]!.n} and ${t.groups[1]!.n} make ${n}.`;
  }
}

function roHelp(t: Task, over: number): string {
  if (t.form === 'give' || t.form === 'fill') return over > 0 ? 'Sunt prea multe. Mai scoate.' : 'Încă nu sunt destule. Mai pune.';
  if (t.form === 'countAsk') return 'Uită-te la ultimul număr.';
  if (t.kind === 'compare') return t.groups.length ? 'Hai să le numărăm pe amândouă.' : 'Uită-te la puncte.';
  if (t.form === 'empty') return 'Hai să numărăm locurile goale.';
  if (t.kind === 'next') return 'Uită-te la puncte: cresc cu câte unul.';
  return 'Hai să numărăm împreună.';
}
function enHelp(t: Task, over: number): string {
  if (t.form === 'give' || t.form === 'fill') return over > 0 ? 'Too many. Take some out.' : 'Not enough yet. Put some more in.';
  if (t.form === 'countAsk') return 'Look at the last number.';
  if (t.kind === 'compare') return t.groups.length ? 'Let’s count them both.' : 'Look at the dots.';
  if (t.form === 'empty') return 'Let’s count the empty places.';
  if (t.kind === 'next') return 'Look at the dots: one more each time.';
  return 'Let’s count together.';
}

export const STRINGS: Record<Locale, HowManyStrings> = {
  ro: {
    ...shell.ro,
    game: 'Câte sunt?',
    goal: (tasks, lo, hi) => `${roCount(tasks, 'pas', 'pași')} cu numere de la ${lo} la ${hi}.`,
    goalShort: 'Pași',
    noClock: 'Nu e niciun ceas și nimic nu se pierde: numără în voie.',
    starMisses: (n) => (n === 1 ? 'Cel mult o încercare greșită' : `Cel mult ${n} încercări greșite`),
    starFirst: (n, of) => `${n} din ${of} pași, din prima încercare`,
    controlsKeys: 'Săgețile sau Tab mută cercul, Enter sau Spațiu alege. Cifrele aleg cartonașul cu acel număr. P pune pauză.',
    controlsTouch: 'Atinge lucrurile și cartonașele. La coș poți și să tragi lucrurile cu degetul.',
    things: roThings,
    thing: (what) => ro(what)[1],
    ask: roAsk,
    yes: roYes,
    help: roHelp,
    short: { right: 'Bravo!', made: 'Ai reușit!', again: 'Mai încearcă' },
    label: {
      card: (n) => `Cartonașul ${n}`,
      counted: (thing, mark) => (mark ? `${thing}, numărul ${mark}` : thing),
      toBasket: (thing) => `${thing}: pune în coș`,
      basket: (inside) => `Coșul: ${inside}. Apasă ca să scoți unul.`,
      box: (inside) => `Cutia: ${inside}. Apasă ca să scoți unul.`,
      heap: (what) => `Grămada: mai pune ${ro(what)[0]} în cutie`,
      done: 'Gata',
      side: (i, what) => `Grupul ${i + 1}: ${what}`,
      table: (things) => `Pe masă: ${things}`,
      row: 'Șirul numerelor',
      hole: 'loc gol',
      asked: (n) => `Cartonașul cere ${n}`,
      step: (n, of) => `Pasul ${n} din ${of}`,
    },
    never: { title: 'Mai încearcă', hint: 'Numără încă o dată, fără grabă.' },
    looks: { title: 'Unde numărăm?', locked: (stars) => `Se deschide la ${roCount(stars, 'stea', 'stele')} câștigate în joc.` },
    stats: { ...shell.ro.stats, first: 'Din prima' },
    boardLabel: ({ step, steps, line, score, paused }) => `Câte sunt?${paused ? ' În pauză.' : ''} Pasul ${step} din ${steps}. ${line} Scor ${score}.`,
  },
  en: {
    ...shell.en,
    game: 'How Many?',
    goal: (tasks, lo, hi) => `${enCount(tasks, 'step', 'steps')} with numbers from ${lo} to ${hi}.`,
    goalShort: 'Steps',
    noClock: 'There is no clock and nothing can be lost: take your time.',
    starMisses: (n) => (n === 1 ? 'One wrong try at most' : `${n} wrong tries at most`),
    starFirst: (n, of) => `${n} of ${of} steps at the first try`,
    controlsKeys: 'The arrows or Tab move the ring, Enter or Space chooses. The digits choose the card with that number. P pauses.',
    controlsTouch: 'Tap the things and the cards. At the basket you can also drag the things with a finger.',
    things: enThings,
    thing: (what) => en(what)[0],
    ask: enAsk,
    yes: enYes,
    help: enHelp,
    short: { right: 'Well done!', made: 'You did it!', again: 'Try again' },
    label: {
      card: (n) => `Card ${n}`,
      counted: (thing, mark) => (mark ? `${thing}, number ${mark}` : thing),
      toBasket: (thing) => `${thing}: put in the basket`,
      basket: (inside) => `The basket: ${inside}. Press to take one out.`,
      box: (inside) => `The box: ${inside}. Press to take one out.`,
      heap: (what) => `The heap: put one more ${en(what)[0]} in the box`,
      done: 'Done',
      side: (i, what) => `Group ${i + 1}: ${what}`,
      table: (things) => `On the table: ${things}`,
      row: 'The row of numbers',
      hole: 'an empty place',
      asked: (n) => `The card asks for ${n}`,
      step: (n, of) => `Step ${n} of ${of}`,
    },
    never: { title: 'Try again', hint: 'Count once more, no hurry.' },
    looks: { title: 'Where shall we count?', locked: (stars) => `Opens at ${enCount(stars, 'star', 'stars')} won in this game.` },
    stats: { ...shell.en.stats, first: 'First try' },
    boardLabel: ({ step, steps, line, score, paused }) => `How many?${paused ? ' Paused.' : ''} Step ${step} of ${steps}. ${line} Score ${score}.`,
  },
};
