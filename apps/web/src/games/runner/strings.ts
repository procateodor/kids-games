import { SHELL_STRINGS, enCount, roCount, type ShellStrings } from '../kit/strings';
import type { CrashCause, Difficulty, Fruit, Goal, Locale, ObstacleKind, PowerKind } from './engine/types';
import type { RunnerId } from './who';

/**
 * The Dash's own words, Romanian first, English second, on top of the words every game shares (kit/strings.ts,
 * D-143): `STRINGS[locale]` holds both. Plain data and small functions.
 */
export interface RunnerStrings extends ShellStrings {
  game: string;
  difficulty: Record<Difficulty, { name: string; about: string }>;
  goal: (g: Goal, fruit: Fruit) => string;
  goalShort: (g: Goal, fruit: Fruit) => string;
  /** What is gathered, as a heading. */
  fruit: Record<Fruit, string>;
  starItems: (n: number, fruit: Fruit) => string;
  starScore: (score: number) => string;
  controlsKeys: string;
  controlsTouch: string;
  hud: ShellStrings['hud'] & { powers: string; chances: (n: number) => string };
  lost: Record<CrashCause, { title: string; hint: string }>;
  power: Record<PowerKind, { name: string; about: string }>;
  shieldBroke: string;
  /** A feast on the path. */
  feast: string;
  /** After a stumble: how many more the run forgives. */
  stumbled: (left: number) => string;
  combo: (m: number) => string;
  /** The on-screen keys. */
  pad: { label: string; up: string; down: string; left: string; right: string };
  /** The choice of who runs. */
  who: { title: string; names: Record<RunnerId, string> };
  /**
   * The board in words: who runs and in which lane (0 left, 1 middle, 2 right), and the next row: how far it is and
   * what lies in it, each thing with its lane (-1 = across the whole path).
   */
  boardLabel: (p: { who: RunnerId; lane: number; next: { metres: number; things: Array<{ kind: ObstacleKind; lane: number }> } | null; score: number; goal: string | null; paused: boolean }) => string;
  announce: ShellStrings['announce'] & { power: (name: string) => string };
}

const shell = SHELL_STRINGS;

const NAMES: Record<RunnerId, string> = { tup: 'Țup', martinel: 'Martinel', oac: 'Oac', ilinca: 'Ilinca', nori: 'Nori' };

const RO_FRUIT: Record<Fruit, [one: string, many: string]> = { carrot: ['morcov', 'morcovi'], berry: ['fruct de pădure', 'fructe de pădure'], acorn: ['ghindă', 'ghinde'] };
const EN_FRUIT: Record<Fruit, [one: string, many: string]> = { carrot: ['carrot', 'carrots'], berry: ['berry', 'berries'], acorn: ['acorn', 'acorns'] };

const RO_THING: Record<ObstacleKind, string> = { log: 'un buștean', bough: 'o creangă joasă', bush: 'un tufiș', rock: 'o piatră', puddle: 'o baltă', roller: 'un buștean care se rostogolește', hog: 'un arici care traversează' };
const EN_THING: Record<ObstacleKind, string> = { log: 'a log', bough: 'a low bough', bush: 'a bush', rock: 'a rock', puddle: 'a puddle', roller: 'a rolling log', hog: 'a hedgehog crossing' };
const RO_LANE = ['pe stânga', 'pe mijloc', 'pe dreapta'];
const EN_LANE = ['on the left', 'in the middle', 'on the right'];

export const STRINGS: Record<Locale, RunnerStrings> = {
  ro: {
    ...shell.ro,
    // the boosts' words (D-174): the kit's, but for what one more chance means here
    boost: { ...shell.ro.boost, chance: { name: 'Încă o șansă', about: 'Pornești cu o viață în plus.' } },
    game: 'Goana',
    difficulty: {
      calm: { name: 'Liniștit', about: 'O potecă domoală: tufișuri, pietre și bușteni, cu timp de gândit între ele.' },
      classic: { name: 'Clasic', about: 'Crengi joase, bălți și o goană tot mai iute.' },
      turbo: { name: 'Turbo', about: 'Goană iute, cu bușteni care se rostogolesc și arici pe potecă.' },
    },
    goal: (g, fruit) => {
      switch (g.kind) {
        case 'distance': return `Aleargă ${roCount(g.metres, 'metru', 'metri')}, până la linia de sosire.`;
        case 'items': return `Adună ${roCount(g.count, ...RO_FRUIT[fruit])}.`;
        case 'clean': return `Aleargă ${roCount(g.metres, 'metru', 'metri')} fără să te împiedici nici măcar o dată.`;
      }
    },
    goalShort: (g, fruit) => (g.kind === 'items' ? ({ carrot: 'Morcovi', berry: 'Fructe', acorn: 'Ghinde' })[fruit] : 'Drum'),
    fruit: { carrot: 'Morcovi', berry: 'Fructe', acorn: 'Ghinde' },
    starItems: (n, fruit) => `Adună ${roCount(n, ...RO_FRUIT[fruit])}`,
    starScore: (score) => `${roCount(score, 'punct', 'puncte')} fără să te împiedici`,
    controlsKeys: 'Săgețile stânga și dreapta schimbă banda, săgeata sus (sau Spațiu) sare, săgeata jos alunecă. Escape pentru pauză.',
    controlsTouch: 'Trage cu degetul la stânga sau la dreapta ca să schimbi banda, în sus ca să sari, în jos ca să aluneci. Sau atinge banda pe care vrei să mergi, ori folosește săgețile de pe ecran.',
    hud: { ...shell.ro.hud, powers: 'Puteri active', chances: (n) => `Șanse rămase: ${n}` },
    lost: {
      obstacle: { title: 'Buf! Te-ai împiedicat.', hint: 'Tufișurile și pietrele se ocolesc: schimbă banda din timp. Peste bușteni sari, iar pe sub crengi aluneci.' },
      time: { title: 'A expirat timpul!', hint: 'Urmează șirul de ghinde, din bandă în bandă. Bălțile te încetinesc, iar când te împiedici pierzi timp.' },
    },
    power: {
      shield: { name: 'Scut', about: 'Te apără de o lovitură.' },
      magnet: { name: 'Magnet', about: 'Tot ce e de adunat vine spre tine.' },
      slow: { name: 'Încetinire', about: 'Totul merge mai încet.' },
      double: { name: 'Puncte duble', about: 'Tot ce aduni valorează dublu.' },
      kite: { name: 'Zmeu', about: 'Zbori peste toate.' },
    },
    shieldBroke: 'Scutul te-a salvat!',
    feast: 'E sărbătoare!',
    stumbled: (left) => (left === 1 ? 'Au! Mai ai o șansă' : `Au! Mai ai ${left} șanse`),
    combo: (m) => `Combo x${m}`,
    pad: { label: 'Comenzi', up: 'Sari', down: 'Alunecă', left: 'Banda din stânga', right: 'Banda din dreapta' },
    who: { title: 'Cine aleargă?', names: NAMES },
    boardLabel: ({ who, lane, next, score, goal, paused }) => {
      const ahead = next
        ? `Urmează, la ${roCount(next.metres, 'metru', 'metri')}: ${next.things.map((th) => `${RO_THING[th.kind]} ${th.lane < 0 ? 'de-a latul potecii' : RO_LANE[th.lane]}`).join(', ')}.`
        : 'Drum liber.';
      return `Poteca${paused ? ', în pauză' : ''}. ${NAMES[who]} aleargă ${RO_LANE[lane]}. ${ahead} Scor ${score}.${goal ? ` ${goal}` : ''}`;
    },
    announce: { ...shell.ro.announce, power: (name) => `Putere: ${name}.` },
  },
  en: {
    ...shell.en,
    // the boosts' words (D-174): the kit's, but for what one more chance means here
    boost: { ...shell.en.boost, chance: { name: 'One more chance', about: 'Start with one more life.' } },
    game: 'The Dash',
    difficulty: {
      calm: { name: 'Calm', about: 'A gentle path: bushes, rocks and logs, with time to think between them.' },
      classic: { name: 'Classic', about: 'Low boughs, puddles and an ever faster dash.' },
      turbo: { name: 'Turbo', about: 'A fast dash, with rolling logs and hedgehogs on the path.' },
    },
    goal: (g, fruit) => {
      switch (g.kind) {
        case 'distance': return `Run ${enCount(g.metres, 'metre', 'metres')}, to the finish line.`;
        case 'items': return `Gather ${enCount(g.count, ...EN_FRUIT[fruit])}.`;
        case 'clean': return `Run ${enCount(g.metres, 'metre', 'metres')} without stumbling even once.`;
      }
    },
    goalShort: (g, fruit) => (g.kind === 'items' ? ({ carrot: 'Carrots', berry: 'Berries', acorn: 'Acorns' })[fruit] : 'Path'),
    fruit: { carrot: 'Carrots', berry: 'Berries', acorn: 'Acorns' },
    starItems: (n, fruit) => `Gather ${enCount(n, ...EN_FRUIT[fruit])}`,
    starScore: (score) => `${enCount(score, 'point', 'points')} without a stumble`,
    controlsKeys: 'The left and right arrows change lane, the up arrow (or Space) jumps, the down arrow slides. Escape to pause.',
    controlsTouch: 'Swipe left or right to change lane, up to jump, down to slide. Or tap the lane you want, or use the arrows on the screen.',
    hud: { ...shell.en.hud, powers: 'Active power-ups', chances: (n) => `Chances left: ${n}` },
    lost: {
      obstacle: { title: 'Bonk! You stumbled.', hint: 'Bushes and rocks you go round: change lane early. Logs you jump over, and boughs you slide under.' },
      time: { title: 'Time’s up!', hint: 'Follow the line of acorns, from lane to lane. Puddles and stumbles slow you down.' },
    },
    power: {
      shield: { name: 'Shield', about: 'Saves you from one knock.' },
      magnet: { name: 'Magnet', about: 'Everything to gather comes to you.' },
      slow: { name: 'Slow-mo', about: 'Everything moves slower.' },
      double: { name: 'Double points', about: 'Everything you gather is worth twice as much.' },
      kite: { name: 'Kite', about: 'You fly over everything.' },
    },
    shieldBroke: 'The shield saved you!',
    feast: 'It’s a party!',
    stumbled: (left) => (left === 1 ? 'Ouch! One chance left' : `Ouch! ${left} chances left`),
    combo: (m) => `Combo x${m}`,
    pad: { label: 'Controls', up: 'Jump', down: 'Slide', left: 'Lane to the left', right: 'Lane to the right' },
    who: { title: 'Who runs?', names: NAMES },
    boardLabel: ({ who, lane, next, score, goal, paused }) => {
      const ahead = next
        ? `Next, in ${enCount(next.metres, 'metre', 'metres')}: ${next.things.map((th) => `${EN_THING[th.kind]} ${th.lane < 0 ? 'across the path' : EN_LANE[th.lane]}`).join(', ')}.`
        : 'The way is clear.';
      return `The path${paused ? ', paused' : ''}. ${NAMES[who]} is running ${EN_LANE[lane]}. ${ahead} Score ${score}.${goal ? ` ${goal}` : ''}`;
    },
    announce: { ...shell.en.announce, power: (name) => `Power-up: ${name}.` },
  },
};
