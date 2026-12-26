import { SHELL_STRINGS, enCount, roCount, type ShellStrings } from '../kit/strings';
import type { CrashCause, Difficulty, Goal, Locale, PowerKind } from './engine/types';

/**
 * The Highway's own words, Romanian first, English second, on top of the words every game shares (kit/strings.ts,
 * D-143): `STRINGS[locale]` holds both. Plain data and small functions. A cell of road is called a metre.
 */
export interface HighwayStrings extends ShellStrings {
  game: string;
  difficulty: Record<Difficulty, { name: string; about: string }>;
  goal: (g: Goal) => string;
  goalShort: (g: Goal) => string;
  starCarrots: (n: number) => string;
  starTime: (seconds: number) => string;
  starScore: (score: number) => string;
  controlsKeys: string;
  controlsTouch: string;
  hud: ShellStrings['hud'] & { carrots: string; powers: string };
  lost: Record<CrashCause, { title: string; hint: string }>;
  stats: ShellStrings['stats'] & { carrots: string };
  power: Record<PowerKind, { name: string; about: string }>;
  shieldBroke: string;
  /** Past where the last endless run ended. */
  further: string;
  /** The carrot truck has come by. */
  visit: string;
  combo: (m: number) => string;
  lanes: { label: string; left: string; right: string };
  boardLabel: (p: { lane: number; lanes: number; score: number; goal: string | null; paused: boolean }) => string;
  announce: ShellStrings['announce'] & { power: (name: string) => string };
}

const shell = SHELL_STRINGS;

export const STRINGS: Record<Locale, HighwayStrings> = {
  ro: {
    ...shell.ro,
    game: 'Autostrada',
    difficulty: {
      calm: { name: 'Liniștit', about: 'Trei benzi, mașini rare și viteză mică.' },
      classic: { name: 'Clasic', about: 'Patru benzi, camioane și viteză tot mai mare.' },
      turbo: { name: 'Turbo', about: 'Cinci benzi, foarte repede, cu mașini care schimbă banda.' },
    },
    goal: (g) => {
      switch (g.kind) {
        case 'distance': return `Condu ${roCount(g.cells, 'metru', 'metri')}, până la linia de sosire.`;
        case 'carrots': return `Adună ${roCount(g.count, 'morcov', 'morcovi')}.`;
        case 'pass': return `Depășește ${roCount(g.count, 'mașină', 'mașini')}.`;
        case 'score': return `Fă ${roCount(g.score, 'punct', 'puncte')}.`;
      }
    },
    goalShort: (g) => ({ distance: 'Drum', carrots: 'Morcovi', pass: 'Depășiri', score: 'Puncte' })[g.kind],
    starCarrots: (n) => `Adună ${roCount(n, 'morcov', 'morcovi')}`,
    starTime: (seconds) => `Termină în cel mult ${roCount(seconds, 'secundă', 'secunde')}`,
    starScore: (score) => `${roCount(score, 'punct', 'puncte')} fără nicio lovitură`,
    controlsKeys: 'Săgeți stânga și dreapta (sau A și D) ca să schimbi banda, Spațiu pentru pauză.',
    controlsTouch: 'Atinge la stânga sau la dreapta mașinii, glisează ori folosește butoanele.',
    hud: { ...shell.ro.hud, carrots: 'Morcovi', powers: 'Puteri active' },
    lost: {
      traffic: { title: 'Bum! O mașină.', hint: 'Uită-te mai departe pe drum și schimbă banda din timp. Morcovii arată banda liberă.' },
      time: { title: 'A expirat timpul!', hint: 'Urmează șirul de morcovi: unul după altul aduc mai multe puncte.' },
    },
    stats: { ...shell.ro.stats, carrots: 'Morcovi' },
    power: {
      shield: { name: 'Scut', about: 'Te apără de o lovitură.' },
      magnet: { name: 'Magnet', about: 'Morcovii vin spre tine.' },
      slow: { name: 'Încetinire', about: 'Totul merge mai încet.' },
      double: { name: 'Puncte duble', about: 'Fiecare morcov valorează dublu.' },
      siren: { name: 'Girofar', about: 'Mașinile din față îți fac loc.' },
    },
    shieldBroke: 'Scutul te-a salvat!',
    further: 'Mai departe ca data trecută!',
    visit: 'Camionul cu morcovi!',
    combo: (m) => `Combo x${m}`,
    lanes: { label: 'Schimbă banda', left: 'O bandă la stânga', right: 'O bandă la dreapta' },
    boardLabel: ({ lane, lanes, score, goal, paused }) =>
      `Drumul${paused ? ', în pauză' : ''}. Mașina este pe banda ${lane} din ${lanes}. Scor ${score}.${goal ? ` ${goal}` : ''}`,
    announce: { ...shell.ro.announce, power: (name) => `Putere: ${name}.` },
  },
  en: {
    ...shell.en,
    game: 'Highway',
    difficulty: {
      calm: { name: 'Calm', about: 'Three lanes, few cars and a gentle speed.' },
      classic: { name: 'Classic', about: 'Four lanes, trucks and ever-rising speed.' },
      turbo: { name: 'Turbo', about: 'Five lanes, very fast, with cars that change lane.' },
    },
    goal: (g) => {
      switch (g.kind) {
        case 'distance': return `Drive ${enCount(g.cells, 'metre', 'metres')}, to the finish line.`;
        case 'carrots': return `Gather ${enCount(g.count, 'carrot', 'carrots')}.`;
        case 'pass': return `Overtake ${enCount(g.count, 'car', 'cars')}.`;
        case 'score': return `Score ${enCount(g.score, 'point', 'points')}.`;
      }
    },
    goalShort: (g) => ({ distance: 'Road', carrots: 'Carrots', pass: 'Overtakes', score: 'Points' })[g.kind],
    starCarrots: (n) => `Gather ${enCount(n, 'carrot', 'carrots')}`,
    starTime: (seconds) => `Finish within ${enCount(seconds, 'second', 'seconds')}`,
    starScore: (score) => `${enCount(score, 'point', 'points')} without a bump`,
    controlsKeys: 'Left and right arrows (or A and D) to change lane, Space to pause.',
    controlsTouch: 'Tap left or right of the car, swipe, or use the buttons.',
    hud: { ...shell.en.hud, carrots: 'Carrots', powers: 'Active power-ups' },
    lost: {
      traffic: { title: 'Bonk! A car.', hint: 'Look further down the road and change lane early. The carrots show the clear lane.' },
      time: { title: 'Time’s up!', hint: 'Follow the line of carrots: one after another they bring more points.' },
    },
    stats: { ...shell.en.stats, carrots: 'Carrots' },
    power: {
      shield: { name: 'Shield', about: 'Saves you from one bump.' },
      magnet: { name: 'Magnet', about: 'Carrots come to you.' },
      slow: { name: 'Slow-mo', about: 'Everything moves slower.' },
      double: { name: 'Double points', about: 'Every carrot is worth twice as much.' },
      siren: { name: 'Siren', about: 'The cars ahead make way for you.' },
    },
    shieldBroke: 'The shield saved you!',
    further: 'Further than last time!',
    visit: 'The carrot truck!',
    combo: (m) => `Combo x${m}`,
    lanes: { label: 'Change lane', left: 'One lane left', right: 'One lane right' },
    boardLabel: ({ lane, lanes, score, goal, paused }) =>
      `The road${paused ? ', paused' : ''}. The car is in lane ${lane} of ${lanes}. Score ${score}.${goal ? ` ${goal}` : ''}`,
    announce: { ...shell.en.announce, power: (name) => `Power-up: ${name}.` },
  },
};
