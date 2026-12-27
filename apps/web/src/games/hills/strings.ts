import { SHELL_STRINGS, enCount, roCount, type ShellStrings } from '../kit/strings';
import { START_X } from './engine/game';
import type { CrashCause, Difficulty, Goal, Locale, PowerKind } from './engine/types';

/**
 * The Hills' own words, Romanian first, English second, on top of the words every game shares (kit/strings.ts,
 * D-143): `STRINGS[locale]` holds both. Plain data and small functions. A cell of land is called a metre.
 */
export interface HillsStrings extends ShellStrings {
  game: string;
  difficulty: Record<Difficulty, { name: string; about: string }>;
  goal: (g: Goal) => string;
  goalShort: (g: Goal) => string;
  starUpright: string;
  starScore: (score: number) => string;
  controlsKeys: string;
  controlsTouch: string;
  hud: ShellStrings['hud'] & { acorns: string; powers: string };
  lost: Record<CrashCause, { title: string; hint: string }>;
  stats: ShellStrings['stats'] & { acorns: string };
  power: Record<PowerKind, { name: string; about: string }>;
  shieldBroke: string;
  jump: string;
  /** The springs (D-285): what they are, their key with the turns wound, and that they are ready. */
  spring: { title: string; how: string; key: (n: number) => string; ready: string };
  /** On the top of a range of hills in an endless run. */
  summit: string;
  /** The car comes to a rainbow hill. */
  rainbow: string;
  /** Past where the last endless run ended. */
  further: string;
  /** The car stands on its tail because of the gas, or on its nose because of the brake: which one to let go. */
  letGo: { gas: string; brake: string };
  /** A run that begins with help: the car stands steadier (beside the chances, which the bar shows). */
  steadier: string;
  combo: (m: number) => string;
  pedals: { label: string; gas: string; brake: string };
  boardLabel: (p: { metres: number; score: number; goal: string | null; paused: boolean }) => string;
  announce: ShellStrings['announce'] & { power: (name: string) => string };
}

const shell = SHELL_STRINGS;

export const STRINGS: Record<Locale, HillsStrings> = {
  ro: {
    ...shell.ro,
    // the boosts' words (D-174): the kit's, but for what one more chance means here
    boost: { ...shell.ro.boost, chance: { name: 'Încă o șansă', about: 'Prima răsturnare e iertată.' } },
    game: 'Dealuri',
    difficulty: {
      calm: { name: 'Liniștit', about: 'Dealuri line, fără trambuline.' },
      classic: { name: 'Clasic', about: 'Dealuri, bușteni, trambuline și noroi.' },
      turbo: { name: 'Turbo', about: 'Pante abrupte, sărituri lungi și săgeți de viteză.' },
    },
    goal: (g) => {
      switch (g.kind) {
        case 'flag': return `Condu ${roCount(g.cells - START_X, 'metru', 'metri')} până la sosire.`;
        case 'acorns': return `Adună ${roCount(g.count, 'ghindă', 'ghinde')}.`;
        case 'jumps': return `Fă ${roCount(g.count, 'săritură', 'sărituri')} și aterizează pe roți.`;
        case 'score': return `Fă ${roCount(g.score, 'punct', 'puncte')}.`;
      }
    },
    goalShort: (g) => ({ flag: 'Drum', acorns: 'Ghinde', jumps: 'Sărituri', score: 'Puncte' })[g.kind],
    starUpright: 'Nu te răsturna nicio dată',
    starScore: (score) => `Fă ${roCount(score, 'punct', 'puncte')}`,
    controlsKeys: 'Săgeata dreapta (sau D) este gazul, săgeata stânga (sau A) este frâna. În aer, gazul ridică botul și frâna îl coboară. P pune pauză.',
    controlsTouch: 'Ține apăsat în dreapta pentru gaz și în stânga pentru frână. În aer, gazul ridică botul și frâna îl coboară.',
    hud: { ...shell.ro.hud, acorns: 'Ghinde', powers: 'Puteri active' },
    lost: {
      flip: { title: 'Hopa! Te-ai răsturnat.', hint: 'Gazul ridică botul mașinii. Când e prea sus, ia degetul de pe gaz: mașina cade la loc pe roți. Și în aer ia degetul de pe gaz.' },
      time: { title: 'A expirat timpul!', hint: 'Apasă gazul des, câte puțin, și ia degetul de pe el când se ridică botul. Nu te opri la ghindele care îți scapă.' },
    },
    stats: { ...shell.ro.stats, acorns: 'Ghinde' },
    power: {
      shield: { name: 'Scut', about: 'Te întoarce o dată pe roți.' },
      magnet: { name: 'Magnet', about: 'Ghindele vin spre tine.' },
      double: { name: 'Puncte duble', about: 'Fiecare ghindă valorează dublu.' },
      balloon: { name: 'Baloane', about: 'Plutești peste dealuri.' },
    },
    shieldBroke: 'Scutul te-a pus pe roți!',
    jump: 'Săritură!',
    spring: { title: 'Arcurile', how: 'Aterizează pe amândouă roțile: arcurile se strâng. Apasă tasta lor și mașina țâșnește în sus!', key: (n) => (n > 1 ? 'Sari foarte sus' : 'Sari sus'), ready: 'Arcurile sunt gata!' },
    summit: 'Ai ajuns pe culme!',
    rainbow: 'Curcubeul!',
    further: 'Mai departe ca înainte!',
    letGo: { gas: 'Lasă gazul!', brake: 'Lasă frâna!' },
    steadier: 'Mașina e mai stabilă!',
    combo: (m) => `Combo ×${m}`,
    pedals: { label: 'Pedalele mașinii', gas: 'Gaz', brake: 'Frână' },
    boardLabel: ({ metres, score, goal, paused }) =>
      `Dealurile${paused ? ', în pauză' : ''}. Mașina a mers ${roCount(metres, 'metru', 'metri')}. Scor ${score}.${goal ? ` ${goal}` : ''}`,
    announce: { ...shell.ro.announce, power: (name) => `Putere: ${name}.` },
  },
  en: {
    ...shell.en,
    // the boosts' words (D-174): the kit's, but for what one more chance means here
    boost: { ...shell.en.boost, chance: { name: 'One more chance', about: 'Your first flip is forgiven.' } },
    game: 'Hills',
    difficulty: {
      calm: { name: 'Calm', about: 'Rolling hills, no ramps.' },
      classic: { name: 'Classic', about: 'Hills, logs, ramps and mud.' },
      turbo: { name: 'Turbo', about: 'Steep slopes, long jumps and speed arrows.' },
    },
    goal: (g) => {
      switch (g.kind) {
        case 'flag': return `Drive ${enCount(g.cells - START_X, 'metre', 'metres')} to the finish.`;
        case 'acorns': return `Gather ${enCount(g.count, 'acorn', 'acorns')}.`;
        case 'jumps': return `Make ${enCount(g.count, 'jump', 'jumps')} and land on the wheels.`;
        case 'score': return `Score ${enCount(g.score, 'point', 'points')}.`;
      }
    },
    goalShort: (g) => ({ flag: 'Way', acorns: 'Acorns', jumps: 'Jumps', score: 'Points' })[g.kind],
    starUpright: 'Never turn over',
    starScore: (score) => `Make ${enCount(score, 'point', 'points')}`,
    controlsKeys: 'The right arrow (or D) is the gas, the left arrow (or A) is the brake. In the air the gas lifts the nose and the brake drops it. P pauses.',
    controlsTouch: 'Hold the right side for the gas and the left side for the brake. In the air the gas lifts the nose and the brake drops it.',
    hud: { ...shell.en.hud, acorns: 'Acorns', powers: 'Active power-ups' },
    lost: {
      flip: { title: 'Oops! You turned over.', hint: 'The gas lifts the car’s nose. When it is too high, let go of the gas: the car drops back on its wheels. Let go of it in the air too.' },
      time: { title: 'Time’s up!', hint: 'Press the gas often, a little at a time, and let go when the nose lifts. Do not stop for an acorn you missed.' },
    },
    stats: { ...shell.en.stats, acorns: 'Acorns' },
    power: {
      shield: { name: 'Shield', about: 'Puts you back on your wheels once.' },
      magnet: { name: 'Magnet', about: 'Acorns come to you.' },
      double: { name: 'Double points', about: 'Every acorn is worth twice as much.' },
      balloon: { name: 'Balloons', about: 'You float over the hills.' },
    },
    shieldBroke: 'Back on your wheels!',
    jump: 'Jump!',
    spring: { title: 'The springs', how: 'Land on both wheels: the springs wind up. Press their key and the car shoots up!', key: (n) => (n > 1 ? 'Leap very high' : 'Leap high'), ready: 'The springs are ready!' },
    summit: 'You are at the top!',
    rainbow: 'The rainbow!',
    further: 'Further than last time!',
    letGo: { gas: 'Let go of the gas!', brake: 'Let go of the brake!' },
    steadier: 'A steadier car!',
    combo: (m) => `Combo ×${m}`,
    pedals: { label: 'The car’s pedals', gas: 'Gas', brake: 'Brake' },
    boardLabel: ({ metres, score, goal, paused }) =>
      `The hills${paused ? ', paused' : ''}. The car has gone ${enCount(metres, 'metre', 'metres')}. Score ${score}.${goal ? ` ${goal}` : ''}`,
    announce: { ...shell.en.announce, power: (name) => `Power-up: ${name}.` },
  },
};
