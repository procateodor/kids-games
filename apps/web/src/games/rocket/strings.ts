import { SHELL_STRINGS, enCount, roCount, type ShellStrings } from '../kit/strings';
import { START_X } from './engine/game';
import type { CrashCause, Difficulty, Goal, Locale, PowerKind } from './engine/types';

/**
 * The Rocket's own words, Romanian first, English second, on top of the words every game shares (kit/strings.ts,
 * D-143): `STRINGS[locale]` holds both. Plain data and small functions. A cell of sky is called a metre.
 */
export interface RocketStrings extends ShellStrings {
  game: string;
  difficulty: Record<Difficulty, { name: string; about: string }>;
  goal: (g: Goal) => string;
  goalShort: (g: Goal) => string;
  starFireflies: (n: number) => string;
  starTime: (seconds: number) => string;
  starClean: string;
  controlsKeys: string;
  controlsTouch: string;
  hud: ShellStrings['hud'] & { fireflies: string; powers: string };
  lost: Record<CrashCause, { title: string; hint: string }>;
  stats: ShellStrings['stats'] & { fireflies: string };
  power: Record<PowerKind, { name: string; about: string }>;
  shieldBroke: string;
  /** Stars begin to fall in a long flight. */
  starfall: string;
  softLanding: string;
  /** A flight against the clock that begins with help has more time (beside the chances, which the bar shows). */
  moreTime: string;
  combo: (m: number) => string;
  thrusters: { label: string; left: string; right: string };
  boardLabel: (p: { metres: number; score: number; goal: string | null; paused: boolean }) => string;
  announce: ShellStrings['announce'] & { power: (name: string) => string };
}

const shell = SHELL_STRINGS;

export const STRINGS: Record<Locale, RocketStrings> = {
  ro: {
    ...shell.ro,
    game: 'Racheta',
    difficulty: {
      calm: { name: 'Liniștit', about: 'Treceri largi și puțini scaieți.' },
      classic: { name: 'Clasic', about: 'Stânci de sus și de jos, scaieți și vânt.' },
      turbo: { name: 'Turbo', about: 'Treceri înguste, mulți scaieți care se mișcă.' },
    },
    goal: (g) => {
      switch (g.kind) {
        case 'pad': return `Zboară ${roCount(g.cells - START_X, 'metru', 'metri')} și aterizează pe platformă.`;
        case 'fireflies': return `Prinde ${roCount(g.count, 'licurici', 'licurici')}.`;
        case 'rings': return `Zboară prin ${roCount(g.count, 'cerc', 'cercuri')}.`;
        case 'score': return `Fă ${roCount(g.score, 'punct', 'puncte')}.`;
      }
    },
    goalShort: (g) => ({ pad: 'Drum', fireflies: 'Licurici', rings: 'Cercuri', score: 'Puncte' })[g.kind],
    starFireflies: (n) => `Prinde ${roCount(n, 'licurici', 'licurici')}`,
    starTime: (seconds) => `Termină în cel mult ${roCount(seconds, 'secundă', 'secunde')}`,
    starClean: 'Nu te lovi tare de nimic',
    controlsKeys: 'Săgeata stânga și săgeata dreapta (sau A și D) pornesc câte un motor: unul singur întoarce racheta. Ține-le pe amândouă ca să urci. Spațiu pentru pauză.',
    controlsTouch: 'Ține apăsat în stânga sau în dreapta pentru câte un motor (unul singur întoarce racheta), și în mijloc pentru amândouă.',
    hud: { ...shell.ro.hud, fireflies: 'Licurici', powers: 'Puteri active' },
    lost: {
      burr: { title: 'Au! Un scaiete.', hint: 'Rămâi pe linia licuricilor: ea ocolește scaieții. Dă drumul motoarelor ca să cobori.' },
      time: { title: 'A expirat timpul!', hint: 'Ca să mergi înainte, apleacă puțin racheta cu motorul din stânga, apoi ține-le pe amândouă. Prinde licuricii unul după altul.' },
    },
    stats: { ...shell.ro.stats, fireflies: 'Licurici' },
    power: {
      shield: { name: 'Scut', about: 'Te apără de un scaiete.' },
      magnet: { name: 'Magnet', about: 'Licuricii vin spre tine.' },
      double: { name: 'Puncte duble', about: 'Fiecare licurici valorează dublu.' },
      lantern: { name: 'Felinar', about: 'Scaieții se deschid în flori.' },
    },
    shieldBroke: 'Scutul te-a salvat!',
    starfall: 'Cad stele!',
    softLanding: 'Aterizare lină!',
    moreTime: 'Ai mai mult timp!',
    combo: (m) => `Combo x${m}`,
    thrusters: { label: 'Motoarele rachetei', left: 'Motorul stâng', right: 'Motorul drept' },
    boardLabel: ({ metres, score, goal, paused }) =>
      `Cerul${paused ? ', în pauză' : ''}. Racheta a zburat ${roCount(metres, 'metru', 'metri')}. Scor ${score}.${goal ? ` ${goal}` : ''}`,
    announce: { ...shell.ro.announce, power: (name) => `Putere: ${name}.` },
  },
  en: {
    ...shell.en,
    game: 'Rocket',
    difficulty: {
      calm: { name: 'Calm', about: 'Wide openings and few burrs.' },
      classic: { name: 'Classic', about: 'Rocks from above and below, burrs and wind.' },
      turbo: { name: 'Turbo', about: 'Narrow openings, and many burrs that move.' },
    },
    goal: (g) => {
      switch (g.kind) {
        case 'pad': return `Fly ${enCount(g.cells - START_X, 'metre', 'metres')} and land on the pad.`;
        case 'fireflies': return `Catch ${enCount(g.count, 'firefly', 'fireflies')}.`;
        case 'rings': return `Fly through ${enCount(g.count, 'ring', 'rings')}.`;
        case 'score': return `Score ${enCount(g.score, 'point', 'points')}.`;
      }
    },
    goalShort: (g) => ({ pad: 'Way', fireflies: 'Fireflies', rings: 'Rings', score: 'Points' })[g.kind],
    starFireflies: (n) => `Catch ${enCount(n, 'firefly', 'fireflies')}`,
    starTime: (seconds) => `Finish within ${enCount(seconds, 'second', 'seconds')}`,
    starClean: 'No hard knock against anything',
    controlsKeys: 'The left and right arrows (or A and D) each fire one thruster: one alone turns the rocket. Hold both to climb. Space to pause.',
    controlsTouch: 'Hold the left or the right side for one thruster (one alone turns the rocket), and the middle for both.',
    hud: { ...shell.en.hud, fireflies: 'Fireflies', powers: 'Active power-ups' },
    lost: {
      burr: { title: 'Ouch! A burr.', hint: 'Stay on the line of fireflies: it goes round the burrs. Let go of the thrusters to come down.' },
      time: { title: 'Time’s up!', hint: 'To fly on, lean the rocket a little with the left thruster, then hold both. Catch the fireflies one after another.' },
    },
    stats: { ...shell.en.stats, fireflies: 'Fireflies' },
    power: {
      shield: { name: 'Shield', about: 'Saves you from one burr.' },
      magnet: { name: 'Magnet', about: 'Fireflies come to you.' },
      double: { name: 'Double points', about: 'Every firefly is worth twice as much.' },
      lantern: { name: 'Lantern', about: 'Burrs open into flowers.' },
    },
    shieldBroke: 'The shield saved you!',
    starfall: 'Falling stars!',
    softLanding: 'Gentle landing!',
    moreTime: 'You have more time!',
    combo: (m) => `Combo x${m}`,
    thrusters: { label: 'The rocket’s thrusters', left: 'Left thruster', right: 'Right thruster' },
    boardLabel: ({ metres, score, goal, paused }) =>
      `The sky${paused ? ', paused' : ''}. The rocket has flown ${enCount(metres, 'metre', 'metres')}. Score ${score}.${goal ? ` ${goal}` : ''}`,
    announce: { ...shell.en.announce, power: (name) => `Power-up: ${name}.` },
  },
};
