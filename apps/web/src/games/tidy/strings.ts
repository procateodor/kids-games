import { SHELL_STRINGS, enCount, roCount, type ShellStrings } from '../kit/strings';
import type { Locale, Rule, Thing } from './engine/types';

/**
 * The Pantry's own words, Romanian first, English second, on top of the words every game shares (kit/strings.ts,
 * D-143): `STRINGS[locale]` holds both. Plain data and small functions. Nothing is written on the picture, so these
 * are the panels' words and what a screen reader is told: what each label asks for, what is in hand, what is left.
 * A callout beside the bar is cut short on a phone held sideways, so what is shouted there is a word or two
 * (`short`); the whole sentence goes to the screen reader's line.
 */
export interface TidyStrings extends ShellStrings {
  game: string;
  goal: (things: number) => string;
  goalShort: string;
  /** More lines of the goal, where the level has them: several rounds, the moving shelf, golden things. */
  rounds: (n: number) => string;
  onShelf: string;
  hasGold: string;
  starScore: (score: number) => string;
  starMisses: (n: number) => string;
  controlsKeys: string;
  controlsTouch: string;
  /** What a label asks for („cele roșii și mari”, „merele, 3 locuri”), and a thing by name („o minge roșie mică”). */
  sign: (rule: Rule) => string;
  thing: (t: Thing, sized: boolean) => string;
  /** What is shouted beside the bar: a word or two. */
  short: { clean: string; labels: string; full: string; twice: string; look: string; golden: string };
  /** What a screen reader is told, in whole sentences. */
  lifted: (thing: string) => string;
  sorted: (left: number) => string;
  wrong: (thing: string, sign: string, full: boolean, twice?: boolean) => string;
  hinted: (n: number) => string;
  lap: string;
  roundDone: (clean: boolean) => string;
  /** A round's labels, called new only where they are (`fresh`). */
  newLabels: (round: number, signs: readonly string[], shelf: boolean, fresh?: boolean) => string;
  /** The result's words for a lost level, which this game never shows: no level of it can be lost. */
  never: { title: string; hint: string };
  combo: (m: number) => string;
  looks: { title: string; locked: (stars: number) => string };
  stats: ShellStrings['stats'] & { combo: string };
  boardLabel: (p: { round: number; rounds: number; signs: readonly string[]; held: string | null; left: number; shelf: boolean; score: number; paused: boolean }) => string;
}

const shell = SHELL_STRINGS;

/* Romanian: the things a label asks for are named in the plural, with the colour and the size agreeing with them. */
const RO_SHAPES = ['cercurile', 'pătratele', 'triunghiurile', 'stelele', 'inimile'];
const RO_FOODS = ['merele', 'morcovii', 'căpșunile', 'ghindele'];
const RO_HUES = ['roșii', 'albastre', 'galbene', 'verzi'];
const RO_SIZES = ['mici', 'mijlocii', 'mari'];
/** A thing by itself: its article and name, and whether its words are feminine. */
const RO_TOY: ReadonlyArray<readonly [string, boolean]> = [['o minge', true], ['un cub', false], ['un triunghi', false], ['o stea', true], ['o inimă', true]];
const RO_FOOD: ReadonlyArray<readonly [string, boolean]> = [['un măr', false], ['un morcov', false], ['o căpșună', true], ['o ghindă', true]];
const RO_HUE = [['roșu', 'roșie'], ['albastru', 'albastră'], ['galben', 'galbenă'], ['verde', 'verde']] as const;
const RO_SIZE = [['mic', 'mică'], ['mijlociu', 'mijlocie'], ['mare', 'mare']] as const;

const EN_SHAPES = ['circles', 'squares', 'triangles', 'stars', 'hearts'];
const EN_FOODS = ['apples', 'carrots', 'strawberries', 'acorns'];
const EN_HUES = ['red', 'blue', 'yellow', 'green'];
const EN_SIZES = ['small', 'medium', 'large'];
const EN_TOY = ['ball', 'block', 'triangle', 'star', 'heart'];
const EN_FOOD = ['apple', 'carrot', 'strawberry', 'acorn'];

/** „un loc”, „două locuri”, „3 locuri”: a label is read aloud, and a voice says „doi” for a bare 2. */
const roRoom = (n: number): string => (n === 1 ? 'un loc' : n === 2 ? 'două locuri' : roCount(n, 'loc', 'locuri'));

const RO_EACH = { hue: 'câte una din fiecare culoare', shape: 'câte una din fiecare formă', food: 'câte una din fiecare bunătate', size: 'câte una din fiecare mărime' };
const EN_EACH = { hue: 'one of every colour', shape: 'one of every shape', food: 'one of every treat', size: 'one of every size' };

function roSign(r: Rule): string {
  if (r.each) return RO_EACH[r.each.by];
  if (r.other) return 'ce nu se potrivește nicăieri';
  const noun = r.shape >= 0 ? RO_SHAPES[r.shape]! : r.food >= 0 ? RO_FOODS[r.food]! : r.hue >= 0 || r.size >= 0 ? 'cele' : '';
  const words = [r.hue >= 0 ? RO_HUES[r.hue]! : '', r.size >= 0 ? RO_SIZES[r.size]! : ''].filter(Boolean);
  if (!noun) return `orice, ${roRoom(r.count)}`;
  const what = `${noun} ${words.join(noun === 'cele' ? ' și ' : ' ')}`.trim();
  return r.count ? `${what}, ${roRoom(r.count)}` : what;
}
function enSign(r: Rule): string {
  if (r.each) return EN_EACH[r.each.by];
  if (r.other) return 'whatever fits no label';
  const noun = r.shape >= 0 ? EN_SHAPES[r.shape]! : r.food >= 0 ? EN_FOODS[r.food]! : r.hue >= 0 || r.size >= 0 ? 'things' : '';
  if (!noun) return `anything, room for ${r.count}`;
  const what = [r.size >= 0 ? EN_SIZES[r.size]! : '', r.hue >= 0 ? EN_HUES[r.hue]! : '', noun].filter(Boolean).join(' ');
  return r.count ? `${what}, room for ${r.count}` : what;
}
function roThing(t: Thing, sized: boolean): string {
  const [name, fem] = t.food >= 0 ? RO_FOOD[t.food]! : RO_TOY[t.shape]!;
  const g = fem ? 1 : 0;
  return [name, t.hue >= 0 ? RO_HUE[t.hue]![g] : '', sized ? RO_SIZE[t.size]![g] : '', t.golden ? (fem ? 'aurie' : 'auriu') : ''].filter(Boolean).join(' ');
}
function enThing(t: Thing, sized: boolean): string {
  const words = [t.golden ? 'golden' : '', sized ? EN_SIZES[t.size]! : '', t.hue >= 0 ? EN_HUES[t.hue]! : '', t.food >= 0 ? EN_FOOD[t.food]! : EN_TOY[t.shape]!].filter(Boolean);
  return `${/^[aeiou]/.test(words[0]!) ? 'an' : 'a'} ${words.join(' ')}`;
}

export const STRINGS: Record<Locale, TidyStrings> = {
  ro: {
    ...shell.ro,
    game: 'Cămara',
    goal: (n) => `Pune la locul lor ${roCount(n, 'lucru', 'lucruri')}.`,
    goalShort: 'Lucruri',
    rounds: (n) => `${roCount(n, 'rundă', 'runde')}, fiecare cu etichete noi.`,
    onShelf: 'Lucrurile vin pe raft. Ce nu iei mai vine o dată, dar se numără ca greșeală.',
    hasGold: 'Lucrurile aurii: de trei ori mai multe puncte.',
    starScore: (score) => `Fă ${roCount(score, 'punct', 'puncte')}`,
    starMisses: (n) => (n === 0 ? 'Nicio greșeală' : n === 1 ? 'Cel mult o greșeală' : `Cel mult ${n} greșeli`),
    controlsKeys: 'Săgețile mută cercul de la un lucru la altul; Spațiu sau Enter îl ridică. Apoi săgețile aleg borcanul și Spațiu îi dă drumul, sau tastele 1–4 îl pun direct. Backspace îl lasă jos, P pune pauză.',
    controlsTouch: 'Trage fiecare lucru în borcanul cu eticheta potrivită. Sau atinge lucrul, apoi atinge borcanul.',
    sign: roSign,
    thing: roThing,
    short: { clean: 'Rundă curată!', labels: 'Etichete noi!', full: 'E plin!', twice: 'Are deja!', look: 'Uite unde!', golden: 'Auriu!' },
    lifted: (thing) => `În mână: ${thing}.`,
    sorted: (left) => (left === 0 ? 'Bine! Totul e la locul lui.' : left === 1 ? 'Bine! A mai rămas un lucru.' : left === 2 ? 'Bine! Au mai rămas două lucruri.' : `Bine! Au mai rămas ${roCount(left, 'lucru', 'lucruri')}.`),
    wrong: (thing, sign, full, twice) => (twice ? 'Borcanul acesta are deja una la fel. Caută unul care încă nu are.' : full ? 'Borcanul acesta e plin. Numără punctele și caută altul.' : `Nu acolo: eticheta cere ${sign}, iar tu ai ${thing}. Încearcă alt borcan.`),
    hinted: (n) => `Uite unde merge: borcanul ${n} luminează.`,
    lap: 'Un lucru a ajuns la capătul raftului și mai vine o dată.',
    roundDone: (clean) => (clean ? 'Rundă curată, fără nicio greșeală!' : 'Runda e gata.'),
    newLabels: (round, signs, shelf, fresh = true) => `Runda ${round}. Etichete${fresh ? ' noi' : ''}: ${signs.map((s, i) => `${i + 1}: ${s}`).join('; ')}.${shelf ? ' Lucrurile vin pe raft.' : ''}`,
    never: { title: 'Mai încearcă', hint: 'Uită-te la etichetă, apoi la lucru.' },
    combo: (m) => `Combo ×${m}`,
    looks: { title: 'Borcanele tale', locked: (stars) => `Se deschide la ${roCount(stars, 'stea', 'stele')} câștigate în joc.` },
    stats: { ...shell.ro.stats, combo: 'Combo' },
    boardLabel: ({ round, rounds, signs, held, left, shelf, score, paused }) =>
      `Cămara${paused ? ', în pauză' : ''}.${rounds > 1 ? ` Runda ${round} din ${rounds}.` : ''} Etichetele cer: ${signs.map((s, i) => `${i + 1}: ${s}`).join('; ')}.`
      + `${held ? ` În mână: ${held}.` : ''} ${left === 1 ? 'A rămas un lucru' : `Au rămas ${roCount(left, 'lucru', 'lucruri')}`}${shelf ? ' pe raftul care merge' : ' pe masă'}. Scor ${score}.`,
  },
  en: {
    ...shell.en,
    game: 'The Pantry',
    goal: (n) => `Put ${enCount(n, 'thing', 'things')} away where they belong.`,
    goalShort: 'Things',
    rounds: (n) => `${enCount(n, 'round', 'rounds')}, each with new labels.`,
    onShelf: 'Things ride the shelf. What you miss comes round again, but counts as a slip.',
    hasGold: 'Golden things: three times the points.',
    starScore: (score) => `Score ${enCount(score, 'point', 'points')}`,
    starMisses: (n) => (n === 0 ? 'Not a single slip' : n === 1 ? 'One slip at most' : `${n} slips at most`),
    controlsKeys: 'The arrows move the ring from thing to thing; Space or Enter lifts it. Then the arrows choose the jar and Space lets go, or keys 1–4 put it straight in. Backspace puts it down, P pauses.',
    controlsTouch: 'Drag each thing into the jar with the right label. Or tap the thing, then tap the jar.',
    sign: enSign,
    thing: enThing,
    short: { clean: 'Clean round!', labels: 'New labels!', full: 'Full!', twice: 'Has one!', look: 'Look here!', golden: 'Golden!' },
    lifted: (thing) => `In hand: ${thing}.`,
    sorted: (left) => (left === 0 ? 'Good! Everything is in its place.' : `Good! ${enCount(left, 'thing', 'things')} left.`),
    wrong: (thing, sign, full, twice) => (twice ? 'This jar has one like it already. Find one that has none yet.' : full ? 'This jar is full. Count the dots and find another.' : `Not there: the label asks for ${sign}, and you have ${thing}. Try another jar.`),
    hinted: (n) => `Look where it goes: jar ${n} is glowing.`,
    lap: 'A thing reached the end of the shelf and comes round again.',
    roundDone: (clean) => (clean ? 'A clean round, not a single slip!' : 'The round is done.'),
    newLabels: (round, signs, shelf, fresh = true) => `Round ${round}. ${fresh ? 'New labels' : 'Labels'}: ${signs.map((s, i) => `${i + 1}: ${s}`).join('; ')}.${shelf ? ' Things come along the shelf.' : ''}`,
    never: { title: 'Try again', hint: 'Look at the label, then at the thing.' },
    combo: (m) => `Combo ×${m}`,
    looks: { title: 'Your jars', locked: (stars) => `Opens at ${enCount(stars, 'star', 'stars')} won in this game.` },
    stats: { ...shell.en.stats, combo: 'Combo' },
    boardLabel: ({ round, rounds, signs, held, left, shelf, score, paused }) =>
      `The pantry${paused ? ', paused' : ''}.${rounds > 1 ? ` Round ${round} of ${rounds}.` : ''} The labels ask for: ${signs.map((s, i) => `${i + 1}: ${s}`).join('; ')}.`
      + `${held ? ` In hand: ${held}.` : ''} ${enCount(left, 'thing', 'things')} left ${shelf ? 'on the moving shelf' : 'on the table'}. Score ${score}.`,
  },
};
