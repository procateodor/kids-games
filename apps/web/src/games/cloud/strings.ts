import { SHELL_STRINGS, enCount, roCount, type ShellStrings } from '../kit/strings';
import type { CrashCause, Difficulty, Goal, Locale, PowerKind } from './engine/types';

/**
 * The Little Cloud's own words, Romanian first, English second, on top of the words every game shares (kit/strings.ts,
 * D-143): `STRINGS[locale]` holds both. Plain data and small functions. A cell of sky is called a metre.
 */
export interface CloudStrings extends ShellStrings {
  game: string;
  difficulty: Record<Difficulty, { name: string; about: string }>;
  goal: (g: Goal) => string;
  goalShort: (g: Goal) => string;
  starDrops: (n: number) => string;
  starTime: (seconds: number) => string;
  starScore: (score: number) => string;
  controlsKeys: string;
  controlsTouch: string;
  hud: ShellStrings['hud'] & { drops: string; powers: string };
  lost: Record<CrashCause, { title: string; hint: string }>;
  stats: ShellStrings['stats'] & { drops: string };
  power: Record<PowerKind, { name: string; about: string }>;
  shieldBroke: string;
  /** After a bump on a level lost before (`ease` in engine/game.ts). */
  calmer: string;
  /** The swallows come by. */
  flock: string;
  /** Past where the last endless run ended. */
  further: string;
  /** Endless at the classic and turbo pace: the first bump, when it comes in the first seconds. */
  firstFree: string;
  combo: (m: number) => string;
  /** The on-screen key's name. */
  puff: string;
  /** `height` is where Nori is in the sky: 'high', 'middle' or 'low'. */
  boardLabel: (p: { height: 'high' | 'middle' | 'low'; score: number; goal: string | null; paused: boolean }) => string;
  announce: ShellStrings['announce'] & { power: (name: string) => string };
}

const shell = SHELL_STRINGS;

export const STRINGS: Record<Locale, CloudStrings> = {
  ro: {
    ...shell.ro,
    game: 'Norișor',
    difficulty: {
      calm: { name: 'Liniștit', about: 'Deschideri înalte, cer fără furtună și zbor domol.' },
      classic: { name: 'Clasic', about: 'Nori de furtună, deschideri mai joase și zbor tot mai iute.' },
      turbo: { name: 'Turbo', about: 'Zbor iute, cu copaci care se leagănă.' },
    },
    goal: (g) => {
      switch (g.kind) {
        case 'distance': return `Zboară ${roCount(g.cells, 'metru', 'metri')}, până la linia de sosire.`;
        case 'drops': return `Adună ${roCount(g.count, 'picătură', 'picături')}.`;
        case 'gates': return `Treci printre ${roCount(g.count, 'copac', 'copaci')}.`;
        case 'score': return `Fă ${roCount(g.score, 'punct', 'puncte')}.`;
      }
    },
    goalShort: (g) => ({ distance: 'Zbor', drops: 'Picături', gates: 'Copaci', score: 'Puncte' })[g.kind],
    starDrops: (n) => `Adună ${roCount(n, 'picătură', 'picături')}`,
    starTime: (seconds) => `Termină în cel mult ${roCount(seconds, 'secundă', 'secunde')}`,
    starScore: (score) => `${roCount(score, 'punct', 'puncte')} fără nicio lovitură`,
    controlsKeys: 'Apasă Spațiu (sau săgeata sus, ori clic) și Nori urcă puțin; altfel coboară singur. Escape pentru pauză.',
    controlsTouch: 'Atinge ecranul și Nori urcă puțin; altfel coboară singur.',
    hud: { ...shell.ro.hud, drops: 'Picături', powers: 'Puteri active' },
    lost: {
      obstacle: { title: 'Buf! Un obstacol.', hint: 'Fiecare atingere îl urcă pe Nori cam cât e el de înalt. Atinge rar ca să cobori și des ca să urci, și privește la deschiderea care vine.' },
      time: { title: 'A expirat timpul!', hint: 'Urmează șirul de picături: una după alta aduc mai multe puncte.' },
    },
    stats: { ...shell.ro.stats, drops: 'Picături' },
    power: {
      shield: { name: 'Scut', about: 'Te apără de o lovitură.' },
      magnet: { name: 'Magnet', about: 'Picăturile vin spre tine.' },
      slow: { name: 'Încetinire', about: 'Totul merge mai încet.' },
      double: { name: 'Puncte duble', about: 'Fiecare picătură valorează dublu.' },
      rain: { name: 'Ploaie', about: 'Sub tine cresc flori.' },
    },
    shieldBroke: 'Scutul te-a salvat!',
    calmer: 'Cerul se liniștește!',
    flock: 'Vin rândunelele!',
    further: 'Mai departe ca data trecută!',
    firstFree: 'Prima nu se pune!',
    combo: (m) => `Combo x${m}`,
    puff: 'Urcă',
    boardLabel: ({ height, score, goal, paused }) =>
      `Cerul${paused ? ', în pauză' : ''}. Nori este ${{ high: 'sus', middle: 'la mijlocul cerului', low: 'jos, aproape de iarbă' }[height]}. Scor ${score}.${goal ? ` ${goal}` : ''}`,
    announce: { ...shell.ro.announce, power: (name) => `Putere: ${name}.` },
  },
  en: {
    ...shell.en,
    game: 'Little Cloud',
    difficulty: {
      calm: { name: 'Calm', about: 'Tall openings, no storm and a gentle flight.' },
      classic: { name: 'Classic', about: 'Storm clouds, lower openings and an ever faster flight.' },
      turbo: { name: 'Turbo', about: 'A fast flight, with trees that sway.' },
    },
    goal: (g) => {
      switch (g.kind) {
        case 'distance': return `Fly ${enCount(g.cells, 'metre', 'metres')}, to the finish line.`;
        case 'drops': return `Gather ${enCount(g.count, 'raindrop', 'raindrops')}.`;
        case 'gates': return `Fly past ${enCount(g.count, 'tree', 'trees')}.`;
        case 'score': return `Score ${enCount(g.score, 'point', 'points')}.`;
      }
    },
    goalShort: (g) => ({ distance: 'Flight', drops: 'Raindrops', gates: 'Trees', score: 'Points' })[g.kind],
    starDrops: (n) => `Gather ${enCount(n, 'raindrop', 'raindrops')}`,
    starTime: (seconds) => `Finish within ${enCount(seconds, 'second', 'seconds')}`,
    starScore: (score) => `${enCount(score, 'point', 'points')} without a bump`,
    controlsKeys: 'Press Space (or the up arrow, or click) and Nori climbs a little; otherwise he sinks by himself. Escape to pause.',
    controlsTouch: 'Tap the screen and Nori climbs a little; otherwise he sinks by himself.',
    hud: { ...shell.en.hud, drops: 'Raindrops', powers: 'Active power-ups' },
    lost: {
      obstacle: { title: 'Bonk! An obstacle.', hint: 'Every tap lifts Nori by about his own height. Tap slowly to sink and quickly to climb, and watch the opening that is coming.' },
      time: { title: 'Time’s up!', hint: 'Follow the line of raindrops: one after another they bring more points.' },
    },
    stats: { ...shell.en.stats, drops: 'Drops' },
    power: {
      shield: { name: 'Shield', about: 'Saves you from one bump.' },
      magnet: { name: 'Magnet', about: 'Raindrops come to you.' },
      slow: { name: 'Slow-mo', about: 'Everything moves slower.' },
      double: { name: 'Double points', about: 'Every raindrop is worth twice as much.' },
      rain: { name: 'Rain', about: 'Flowers grow under you.' },
    },
    shieldBroke: 'The shield saved you!',
    calmer: 'The sky is calming down!',
    flock: 'Here come the swallows!',
    further: 'Further than last time!',
    firstFree: 'The first one doesn’t count!',
    combo: (m) => `Combo x${m}`,
    puff: 'Climb',
    boardLabel: ({ height, score, goal, paused }) =>
      `The sky${paused ? ', paused' : ''}. Nori is ${{ high: 'high up', middle: 'in the middle of the sky', low: 'low, near the grass' }[height]}. Score ${score}.${goal ? ` ${goal}` : ''}`,
    announce: { ...shell.en.announce, power: (name) => `Power-up: ${name}.` },
  },
};
