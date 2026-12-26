import { SHELL_STRINGS, enCount, roCount, type ShellStrings } from '../kit/strings';
import type { CrashCause, Difficulty, Goal, Locale, PowerKind } from './engine/types';

/**
 * The Jet Car's own words, Romanian first, English second, on top of the words every game shares (kit/strings.ts,
 * D-143): `STRINGS[locale]` holds both. Plain data and small functions. A cell of road is called a metre.
 */
export interface JetStrings extends ShellStrings {
  game: string;
  difficulty: Record<Difficulty, { name: string; about: string }>;
  goal: (g: Goal) => string;
  goalShort: (g: Goal) => string;
  starBerries: (n: number) => string;
  starTime: (seconds: number) => string;
  starScore: (score: number) => string;
  controlsKeys: string;
  controlsTouch: string;
  hud: ShellStrings['hud'] & { berries: string; powers: string };
  lost: Record<CrashCause, { title: string; hint: string }>;
  stats: ShellStrings['stats'] & { berries: string };
  power: Record<PowerKind, { name: string; about: string }>;
  shieldBroke: string;
  /** After a bump on a level lost before (`ease` in engine/game.ts). */
  calmer: string;
  /** The star road begins. */
  starRoad: string;
  /** Past where the last endless run ended. */
  further: string;
  /** Endless at the classic and turbo pace: the first bump, when it comes in the first seconds. */
  firstFree: string;
  combo: (m: number) => string;
  thrusters: { label: string; left: string; right: string };
  /** `side` is where the car is across the road: 'left', 'middle' or 'right'. */
  boardLabel: (p: { side: 'left' | 'middle' | 'right'; score: number; goal: string | null; paused: boolean }) => string;
  announce: ShellStrings['announce'] & { power: (name: string) => string };
}

const shell = SHELL_STRINGS;

export const STRINGS: Record<Locale, JetStrings> = {
  ro: {
    ...shell.ro,
    game: 'Bolidul',
    difficulty: {
      calm: { name: 'Liniștit', about: 'Porți largi, drum fără pietre și viteză mică.' },
      classic: { name: 'Clasic', about: 'Pietre pe drum, porți mai strâmte și viteză tot mai mare.' },
      turbo: { name: 'Turbo', about: 'Foarte repede, cu porți strâmte care se mișcă.' },
    },
    goal: (g) => {
      switch (g.kind) {
        case 'distance': return `Condu ${roCount(g.cells, 'metru', 'metri')}, până la linia de sosire.`;
        case 'berries': return `Adună ${roCount(g.count, 'căpșună', 'căpșuni')}.`;
        case 'gates': return `Treci prin ${roCount(g.count, 'poartă', 'porți')}.`;
        case 'score': return `Fă ${roCount(g.score, 'punct', 'puncte')}.`;
      }
    },
    goalShort: (g) => ({ distance: 'Drum', berries: 'Căpșuni', gates: 'Porți', score: 'Puncte' })[g.kind],
    starBerries: (n) => `Adună ${roCount(n, 'căpșună', 'căpșuni')}`,
    starTime: (seconds) => `Termină în cel mult ${roCount(seconds, 'secundă', 'secunde')}`,
    starScore: (score) => `${roCount(score, 'punct', 'puncte')} fără nicio lovitură`,
    controlsKeys: 'Săgeata stânga (sau A) pornește motorul din stânga, care întoarce mașina spre dreapta; săgeata dreapta (sau D) pe cel din dreapta. Un motor ținut apăsat o tot întoarce: îndreapt-o cu celălalt. Săgeata sus (sau W): amândouă. Spațiu: pauză.',
    controlsTouch: 'Ține apăsat în stânga pentru motorul din stânga, care întoarce mașina spre dreapta, și în dreapta pentru celălalt. Un motor ținut apăsat o tot întoarce: îndreapt-o cu celălalt. Amândouă: drept înainte, mai repede.',
    hud: { ...shell.ro.hud, berries: 'Căpșuni', powers: 'Puteri active' },
    lost: {
      obstacle: { title: 'Bum! Un obstacol.', hint: 'Motorul din stânga întoarce mașina spre dreapta. Apasă-l scurt, apoi îndreapt-o cu celălalt: un motor ținut apăsat o duce în barieră.' },
      time: { title: 'A expirat timpul!', hint: 'Pe drum drept ține amândouă motoarele pornite: mașina merge mai repede.' },
    },
    stats: { ...shell.ro.stats, berries: 'Căpșuni' },
    power: {
      shield: { name: 'Scut', about: 'Te apără de o lovitură.' },
      magnet: { name: 'Magnet', about: 'Căpșunile vin spre tine.' },
      slow: { name: 'Încetinire', about: 'Totul merge mai încet.' },
      double: { name: 'Puncte duble', about: 'Fiecare căpșună valorează dublu.' },
      jelly: { name: 'Jeleu', about: 'Treci prin porți și prin pietre.' },
    },
    shieldBroke: 'Scutul te-a salvat!',
    calmer: 'Drumul se liniștește!',
    starRoad: 'Drumul de stele!',
    further: 'Mai departe ca data trecută!',
    firstFree: 'Prima nu se pune!',
    combo: (m) => `Combo x${m}`,
    thrusters: { label: 'Motoare', left: 'Motorul din stânga (întoarce spre dreapta)', right: 'Motorul din dreapta (întoarce spre stânga)' },
    boardLabel: ({ side, score, goal, paused }) =>
      `Drumul${paused ? ', în pauză' : ''}. Mașina este ${{ left: 'în stânga drumului', middle: 'la mijlocul drumului', right: 'în dreapta drumului' }[side]}. Scor ${score}.${goal ? ` ${goal}` : ''}`,
    announce: { ...shell.ro.announce, power: (name) => `Putere: ${name}.` },
  },
  en: {
    ...shell.en,
    game: 'Jet Car',
    difficulty: {
      calm: { name: 'Calm', about: 'Wide gates, no rocks and a gentle speed.' },
      classic: { name: 'Classic', about: 'Rocks on the road, narrower gates and ever-rising speed.' },
      turbo: { name: 'Turbo', about: 'Very fast, with narrow gates that move.' },
    },
    goal: (g) => {
      switch (g.kind) {
        case 'distance': return `Drive ${enCount(g.cells, 'metre', 'metres')}, to the finish line.`;
        case 'berries': return `Gather ${enCount(g.count, 'strawberry', 'strawberries')}.`;
        case 'gates': return `Go through ${enCount(g.count, 'gate', 'gates')}.`;
        case 'score': return `Score ${enCount(g.score, 'point', 'points')}.`;
      }
    },
    goalShort: (g) => ({ distance: 'Road', berries: 'Strawberries', gates: 'Gates', score: 'Points' })[g.kind],
    starBerries: (n) => `Gather ${enCount(n, 'strawberry', 'strawberries')}`,
    starTime: (seconds) => `Finish within ${enCount(seconds, 'second', 'seconds')}`,
    starScore: (score) => `${enCount(score, 'point', 'points')} without a bump`,
    controlsKeys: 'The left arrow (or A) fires the left thruster, which turns the car to the right; the right arrow (or D) fires the right one. A thruster held keeps turning it: straighten it with the other. The up arrow (or W): both. Space: pause.',
    controlsTouch: 'Hold the left side for the left thruster, which turns the car to the right, and the right side for the other. A thruster held keeps turning it: straighten it with the other. Both: straight on, faster.',
    hud: { ...shell.en.hud, berries: 'Strawberries', powers: 'Active power-ups' },
    lost: {
      obstacle: { title: 'Bonk! An obstacle.', hint: 'The left thruster turns the car to the right. Tap it, then straighten with the other: a thruster held takes the car into the barrier.' },
      time: { title: 'Time’s up!', hint: 'On a straight stretch keep both thrusters on: the car goes faster.' },
    },
    stats: { ...shell.en.stats, berries: 'Berries' },
    power: {
      shield: { name: 'Shield', about: 'Saves you from one bump.' },
      magnet: { name: 'Magnet', about: 'Strawberries come to you.' },
      slow: { name: 'Slow-mo', about: 'Everything moves slower.' },
      double: { name: 'Double points', about: 'Every strawberry is worth twice as much.' },
      jelly: { name: 'Jelly', about: 'You go through gates and rocks.' },
    },
    shieldBroke: 'The shield saved you!',
    calmer: 'The road is calming down!',
    starRoad: 'The star road!',
    further: 'Further than last time!',
    firstFree: 'The first one doesn’t count!',
    combo: (m) => `Combo x${m}`,
    thrusters: { label: 'Thrusters', left: 'Left thruster (turns to the right)', right: 'Right thruster (turns to the left)' },
    boardLabel: ({ side, score, goal, paused }) =>
      `The road${paused ? ', paused' : ''}. The car is ${{ left: 'on the left of the road', middle: 'in the middle of the road', right: 'on the right of the road' }[side]}. Score ${score}.${goal ? ` ${goal}` : ''}`,
    announce: { ...shell.en.announce, power: (name) => `Power-up: ${name}.` },
  },
};
