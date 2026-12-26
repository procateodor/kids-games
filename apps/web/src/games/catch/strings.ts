import { SHELL_STRINGS, enCount, roCount, type ShellStrings } from '../kit/strings';
import type { Difficulty, FruitKind, Goal, Locale, LostCause, PowerKind, Variant } from './engine/types';

/**
 * The Harvest's own words, Romanian first, English second, on top of the words every game shares (kit/strings.ts, D-143):
 * `STRINGS[locale]` holds both. Plain data and small functions.
 */

/** Where something is, seen from the basket (or the basket, seen from the field). */
export type Side = 'left' | 'middle' | 'right';
/** What the board's description is made from. */
export interface BoardNow {
  paused: boolean;
  basket: Side;
  /** The thing that will land next: a fruit of a kind and variant, or a gift; and where it will land, seen from the basket. */
  next: { kind: FruitKind; variant: Variant; gift: boolean; side: Side } | null;
  goal: Goal | null;
  progress: number;
  timeLeft: number | null;
  slipsLeft: number;
  score: number;
}

export interface CatchStrings extends ShellStrings {
  game: string;
  difficulty: Record<Difficulty, { name: string; about: string }>;
  /** A fruit: one, many, and one with its article as it is, golden and rotten. */
  fruit: Record<FruitKind, { one: string; many: string; a: string; golden: string; rotten: string }>;
  gift: string;
  goal: (goal: Goal, clockSec: number) => string;
  goalShort: (goal: Goal) => string;
  slipsRule: (n: number, strict: boolean) => string;
  starScore: (score: number) => string;
  starClean: (n: number, rotten: boolean) => string;
  controlsKeys: string;
  controlsTouch: string;
  slipsLeft: string;
  power: Record<PowerKind, { name: string }>;
  combo: (m: number) => string;
  goldenCaught: string;
  rottenCaught: (left: number) => string;
  missed: (left: number) => string;
  shielded: string;
  /** The stork comes by with its melon; it was caught. */
  stork: string;
  melon: string;
  gust: (dir: number) => string;
  /** The same in a few letters, for the callout beside the bar (the long line is cut on a phone held sideways). */
  gustShort: (dir: number) => string;
  goalMet: string;
  /** The long ones in a few words, for the callout over the board (one line on a phone, which cut them). */
  short: { rotten: (left: number) => string; missed: (left: number) => string; goal: string; stork: string };
  wave: (n: number) => string;
  waveStart: (n: number) => string;
  lost: Record<LostCause, { title: string; hint: string }>;
  looks: { title: string; locked: (stars: number) => string };
  stats: ShellStrings['stats'] & { combo: string };
  boardLabel: (p: BoardNow) => string;
}

const shell = SHELL_STRINGS;

export const STRINGS: Record<Locale, CatchStrings> = {
  ro: {
    ...shell.ro,
    game: 'Culesul',
    difficulty: {
      calm: { name: 'Liniștit', about: 'Fructe domoale, coș lat și cinci greșeli iertate. Culege cât poți de mult.' },
      classic: { name: 'Clasic', about: 'Trei greșeli, și valuri de fructe tot mai dese și mai iuți.' },
      turbo: { name: 'Turbo', about: 'Fructe iuți, coș mic, rafale de vânt și fructe stricate în cale.' },
    },
    fruit: {
      apple: { one: 'măr', many: 'mere', a: 'un măr', golden: 'un măr de aur', rotten: 'un măr stricat' },
      berry: { one: 'căpșună', many: 'căpșuni', a: 'o căpșună', golden: 'o căpșună de aur', rotten: 'o căpșună stricată' },
      carrot: { one: 'morcov', many: 'morcovi', a: 'un morcov', golden: 'un morcov de aur', rotten: 'un morcov stricat' },
      acorn: { one: 'ghindă', many: 'ghinde', a: 'o ghindă', golden: 'o ghindă de aur', rotten: 'o ghindă stricată' },
    },
    gift: 'un cadou',
    goal: (g, clock) => {
      const what = g.type === 'score' ? roCount(g.n, 'punct', 'puncte') : g.type === 'kind' && g.kind ? roCount(g.n, STRINGS.ro.fruit[g.kind].one, STRINGS.ro.fruit[g.kind].many) : roCount(g.n, 'fruct', 'fructe');
      const verb = g.type === 'score' ? 'Fă' : 'Prinde';
      return `${verb} ${clock > 0 ? 'cel puțin ' : ''}${what}${clock > 0 ? ' până se oprește ceasul' : ''}.${g.type === 'kind' ? ' Celelalte fructe nu contează.' : ''}`;
    },
    goalShort: (g) => (g.type === 'score' ? 'Puncte' : g.type === 'kind' && g.kind ? cap(STRINGS.ro.fruit[g.kind].many) : 'Fructe'),
    slipsRule: (n, strict) => (strict
      ? `La ${roCount(n, 'greșeală', 'greșeli')} (un fruct stricat prins sau unul bun scăpat) culesul se oprește.`
      : `La ${roCount(n, 'fruct stricat prins', 'fructe stricate prinse')} culesul se oprește.`),
    starScore: (score) => `Fă ${roCount(score, 'punct', 'puncte')}`,
    starClean: (n, rotten) => (rotten
      ? (n === 0 ? 'Nicio greșeală: niciun fruct scăpat, niciunul stricat prins' : n === 1 ? 'Cel mult o greșeală (un fruct scăpat sau unul stricat prins)' : `Cel mult ${roCount(n, 'greșeală', 'greșeli')} (fructe scăpate sau stricate prinse)`)
      : (n === 0 ? 'Nu scăpa niciun fruct' : n === 1 ? 'Scapă cel mult un fruct' : `Scapă cel mult ${roCount(n, 'fruct', 'fructe')}`)),
    controlsKeys: 'Săgeți stânga și dreapta (sau A și D) ori mouse-ul mișcă coșul. P pune pauză.',
    controlsTouch: 'Ține degetul pe ecran și plimbă-l: coșul îl urmează.',
    slipsLeft: 'greșeli rămase',
    power: {
      wide: { name: 'Coș lat' },
      magnet: { name: 'Magnet' },
      slow: { name: 'Timp încetinit' },
      shield: { name: 'Umbrelă de frunză' },
      bounce: { name: 'Trambulină' },
    },
    combo: (m) => `Combo x${m}`,
    goldenCaught: 'Fruct de aur!',
    rottenCaught: (left) => (left < 0 ? 'Fruct stricat!' : left === 0 ? 'Fruct stricat!' : left === 1 ? 'Fruct stricat! Încă o greșeală și culesul se oprește.' : `Fruct stricat! Mai ai voie ${roCount(left, 'greșeală', 'greșeli')}.`),
    missed: (left) => (left <= 0 ? 'Fruct scăpat!' : left === 1 ? 'Fruct scăpat! Încă o greșeală și culesul se oprește.' : `Fruct scăpat! Mai ai voie ${roCount(left, 'greșeală', 'greșeli')}.`),
    shielded: 'Umbrela te-a apărat!',
    stork: 'Barza aduce un pepene!',
    melon: 'Ce pepene!',
    gust: (dir) => (dir > 0 ? 'Vântul bate spre dreapta' : dir < 0 ? 'Vântul bate spre stânga' : 'Vântul s-a oprit'),
    gustShort: (dir) => (dir > 0 ? 'Vânt →' : dir < 0 ? '← Vânt' : 'Fără vânt'),
    goalMet: 'Țintă atinsă! Culege mai departe.',
    short: {
      rotten: (left) => (left <= 0 ? 'Fruct stricat!' : `Fruct stricat! Mai ai ${left === 1 ? 'una' : left}.`),
      missed: (left) => (left <= 0 ? 'Fruct scăpat!' : `Fruct scăpat! Mai ai ${left === 1 ? 'una' : left}.`),
      goal: 'Țintă atinsă!',
      stork: 'Vine barza!',
    },
    wave: (n) => `Valul ${n}`,
    waveStart: (n) => `Valul ${n}!`,
    lost: {
      slips: { title: 'Prea multe greșeli', hint: 'Privește umbrele de pe iarbă: cele mov sunt ale fructelor stricate. Lasă-le să cadă și stai sub cele bune.' },
      time: { title: 'Ceasul s-a oprit', hint: 'Du coșul din timp sub umbra fructului care urmează, ca să nu scapi niciunul.' },
    },
    boost: {
      ...shell.ro.boost,
      shield: { name: 'Umbrelă de frunză', about: 'Te apără de un fruct stricat.' },
      magnet: { name: 'Magnet', about: 'Trage fructele bune spre coș.' },
      slow: { name: 'Timp încetinit', about: 'Începutul merge mai încet.' },
      chance: { name: 'Încă o șansă', about: 'Prima greșeală e iertată.' },
    },
    looks: { title: 'Coșul tău', locked: (stars) => `Se deschide la ${roCount(stars, 'stea', 'stele')} câștigate în joc.` },
    stats: { ...shell.ro.stats, combo: 'La rând' },
    boardLabel: (p) => {
      const t = STRINGS.ro;
      const where = { left: 'în stânga', middle: 'la mijloc', right: 'în dreapta' }[p.basket];
      const side = p.next ? { left: 'în stânga coșului', middle: 'chiar deasupra coșului', right: 'în dreapta coșului' }[p.next.side] : '';
      const what = p.next ? (p.next.gift ? t.gift : t.fruit[p.next.kind][p.next.variant === 'plain' ? 'a' : p.next.variant]) : '';
      const goal = p.goal ? ` ${p.progress} din ${p.goal.type === 'score' ? roCount(p.goal.n, 'punct', 'puncte') : p.goal.type === 'kind' && p.goal.kind ? roCount(p.goal.n, t.fruit[p.goal.kind].one, t.fruit[p.goal.kind].many) : roCount(p.goal.n, 'fruct', 'fructe')}.` : '';
      return `Culesul${p.paused ? ', în pauză' : ''}. Coșul e ${where}. ${p.next ? `Urmează ${what}, ${side}.` : 'Nu cade nimic acum.'}${goal}${p.timeLeft !== null ? ` Timp rămas: ${roCount(p.timeLeft, 'secundă', 'secunde')}.` : ''}${p.slipsLeft >= 0 ? ` ${roCount(p.slipsLeft, 'greșeală rămasă', 'greșeli rămase')}.` : ''} Scor ${p.score}.`;
    },
  },
  en: {
    ...shell.en,
    game: 'The Harvest',
    difficulty: {
      calm: { name: 'Calm', about: 'Gentle fruit, a wide basket and five mistakes forgiven. Pick as much as you can.' },
      classic: { name: 'Classic', about: 'Three mistakes, and waves of fruit that come ever thicker and faster.' },
      turbo: { name: 'Turbo', about: 'Fast fruit, a small basket, gusts of wind and rotten fruit in your way.' },
    },
    fruit: {
      apple: { one: 'apple', many: 'apples', a: 'an apple', golden: 'a golden apple', rotten: 'a rotten apple' },
      berry: { one: 'strawberry', many: 'strawberries', a: 'a strawberry', golden: 'a golden strawberry', rotten: 'a rotten strawberry' },
      carrot: { one: 'carrot', many: 'carrots', a: 'a carrot', golden: 'a golden carrot', rotten: 'a rotten carrot' },
      acorn: { one: 'acorn', many: 'acorns', a: 'an acorn', golden: 'a golden acorn', rotten: 'a rotten acorn' },
    },
    gift: 'a gift',
    goal: (g, clock) => {
      const what = g.type === 'score' ? enCount(g.n, 'point', 'points') : g.type === 'kind' && g.kind ? enCount(g.n, STRINGS.en.fruit[g.kind].one, STRINGS.en.fruit[g.kind].many) : `${g.n} fruit`;
      const verb = g.type === 'score' ? 'Score' : 'Catch';
      return `${verb} ${clock > 0 ? 'at least ' : ''}${what}${clock > 0 ? ' before the clock stops' : ''}.${g.type === 'kind' ? ' Other fruit does not count.' : ''}`;
    },
    goalShort: (g) => (g.type === 'score' ? 'Points' : g.type === 'kind' && g.kind ? cap(STRINGS.en.fruit[g.kind].many) : 'Fruit'),
    slipsRule: (n, strict) => (strict
      ? `${enCount(n, 'mistake', 'mistakes')} (a rotten fruit caught or a good one missed) end the harvest.`
      : `${n} rotten fruit caught end the harvest.`),
    starScore: (score) => `Score ${enCount(score, 'point', 'points')}`,
    starClean: (n, rotten) => (rotten
      ? (n === 0 ? 'No mistakes: no fruit missed, no rotten fruit caught' : n === 1 ? 'One mistake at most (a fruit missed or a rotten one caught)' : `${n} mistakes at most (fruit missed or rotten fruit caught)`)
      : (n === 0 ? 'Do not miss a single fruit' : n === 1 ? 'Miss one fruit at most' : `Miss ${n} fruit at most`)),
    controlsKeys: 'Left and right arrows (or A and D) or the mouse move the basket. P pauses.',
    controlsTouch: 'Keep a finger on the screen and slide it: the basket follows.',
    slipsLeft: 'mistakes left',
    power: {
      wide: { name: 'Wide basket' },
      magnet: { name: 'Magnet' },
      slow: { name: 'Slow time' },
      shield: { name: 'Leaf umbrella' },
      bounce: { name: 'Trampoline' },
    },
    combo: (m) => `Combo x${m}`,
    goldenCaught: 'Golden fruit!',
    rottenCaught: (left) => (left <= 0 ? 'Rotten fruit!' : left === 1 ? 'Rotten fruit! One more mistake ends the harvest.' : `Rotten fruit! ${left} mistakes left.`),
    missed: (left) => (left <= 0 ? 'Missed one!' : left === 1 ? 'Missed one! One more mistake ends the harvest.' : `Missed one! ${left} mistakes left.`),
    shielded: 'The umbrella saved you!',
    stork: 'The stork brings a melon!',
    melon: 'What a melon!',
    gust: (dir) => (dir > 0 ? 'The wind blows to the right' : dir < 0 ? 'The wind blows to the left' : 'The wind has dropped'),
    gustShort: (dir) => (dir > 0 ? 'Wind →' : dir < 0 ? '← Wind' : 'No wind'),
    goalMet: 'Goal reached! Keep picking.',
    short: {
      rotten: (left) => (left <= 0 ? 'Rotten fruit!' : `Rotten fruit! ${left} left.`),
      missed: (left) => (left <= 0 ? 'Missed one!' : `Missed one! ${left} left.`),
      goal: 'Goal reached!',
      stork: 'The stork!',
    },
    wave: (n) => `Wave ${n}`,
    waveStart: (n) => `Wave ${n}!`,
    lost: {
      slips: { title: 'Too many mistakes', hint: 'Watch the shadows on the grass: the purple ones belong to rotten fruit. Let those fall and stand under the good ones.' },
      time: { title: 'The clock stopped', hint: 'Get the basket early under the shadow of the next fruit, so none gets away.' },
    },
    boost: {
      ...shell.en.boost,
      shield: { name: 'Leaf umbrella', about: 'Keeps one rotten fruit off you.' },
      magnet: { name: 'Magnet', about: 'Draws good fruit to the basket.' },
      slow: { name: 'Slow time', about: 'The start goes slower.' },
      chance: { name: 'One more chance', about: 'Your first mistake is forgiven.' },
    },
    looks: { title: 'Your basket', locked: (stars) => `Opens at ${enCount(stars, 'star', 'stars')} won in this game.` },
    stats: { ...shell.en.stats, combo: 'In a row' },
    boardLabel: (p) => {
      const t = STRINGS.en;
      const where = { left: 'on the left', middle: 'in the middle', right: 'on the right' }[p.basket];
      const side = p.next ? { left: 'to the left of the basket', middle: 'right above the basket', right: 'to the right of the basket' }[p.next.side] : '';
      const what = p.next ? (p.next.gift ? t.gift : t.fruit[p.next.kind][p.next.variant === 'plain' ? 'a' : p.next.variant]) : '';
      const goal = p.goal ? ` ${p.progress} of ${p.goal.type === 'score' ? enCount(p.goal.n, 'point', 'points') : p.goal.type === 'kind' && p.goal.kind ? enCount(p.goal.n, t.fruit[p.goal.kind].one, t.fruit[p.goal.kind].many) : `${p.goal.n} fruit`}.` : '';
      return `The harvest${p.paused ? ', paused' : ''}. The basket is ${where}. ${p.next ? `Next comes ${what}, ${side}.` : 'Nothing is falling now.'}${goal}${p.timeLeft !== null ? ` Time left: ${enCount(p.timeLeft, 'second', 'seconds')}.` : ''}${p.slipsLeft >= 0 ? ` ${enCount(p.slipsLeft, 'mistake', 'mistakes')} left.` : ''} Score ${p.score}.`;
    },
  },
};

function cap(text: string): string { return text.charAt(0).toUpperCase() + text.slice(1); }
