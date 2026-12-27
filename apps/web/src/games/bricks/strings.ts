import { SHELL_STRINGS, enCount, roCount, type ShellStrings } from '../kit/strings';
import type { Difficulty, Locale, LostCause, PowerKind } from './engine/types';

/**
 * The Wall's own words, Romanian first, English second, on top of the words every game shares (kit/strings.ts, D-143):
 * `STRINGS[locale]` holds both. Plain data and small functions.
 */
export interface BricksStrings extends ShellStrings {
  game: string;
  difficulty: Record<Difficulty, { name: string; about: string }>;
  goal: (blocks: number) => string;
  goalShort: string;
  sinks: (sec: number) => string;
  starScore: (score: number) => string;
  starDrops: (n: number) => string;
  controlsKeys: string;
  controlsTouch: string;
  balls: string;
  wave: (n: number) => string;
  waveDone: (n: number) => string;
  feast: string;
  guest: string;
  extraBall: string;
  ballsLeft: (n: number) => string;
  netSaved: string;
  wallNear: string;
  lost: Record<LostCause, { title: string; hint: string }>;
  power: Record<PowerKind | 'double', { name: string }>;
  combo: (m: number) => string;
  looks: { title: string; locked: (stars: number) => string };
  stats: ShellStrings['stats'] & { combo: string };
  /** (`balls` below 0: there is no end to them) */
  boardLabel: (p: { left: number; balls: number; score: number; paused: boolean }) => string;
}

const shell = SHELL_STRINGS;

export const STRINGS: Record<Locale, BricksStrings> = {
  ro: {
    ...shell.ro,
    game: 'Zidul',
    difficulty: {
      calm: { name: 'Liniștit', about: 'Minge domoală, paletă lată și cinci mingi. Zid după zid, cât poți de departe.' },
      classic: { name: 'Clasic', about: 'Trei mingi și ziduri tot mai grele, cu mingea tot mai iute.' },
      turbo: { name: 'Turbo', about: 'Minge iute, paletă mică și ziduri care coboară spre tine.' },
    },
    goal: (n) => `Dărâmă tot zidul: ${roCount(n, 'cub', 'cuburi')}.`,
    goalShort: 'Cuburi',
    sinks: (sec) => `Zidul coboară un rând la fiecare ${roCount(sec, 'secundă', 'secunde')}.`,
    starScore: (score) => `Fă ${roCount(score, 'punct', 'puncte')}`,
    starDrops: (n) => (n === 0 ? 'Nu scăpa nicio minge' : n === 1 ? 'Scapă cel mult o minge' : `Scapă cel mult ${n} mingi`),
    controlsKeys: 'Săgeți stânga și dreapta (sau A și D) ori mouse-ul mișcă paleta. Spațiu lansează mingea, P pune pauză.',
    controlsTouch: 'Ține degetul pe ecran și plimbă-l: paleta îl urmează. Atinge ca să lansezi mingea.',
    balls: 'mingi',
    wave: (n) => `Zidul ${n}`,
    waveDone: (n) => `Zidul ${n}!`,
    feast: 'Sărbătoare de aur!',
    guest: 'Coțofana aduce un cadou!',
    extraBall: 'O minge în plus!',
    ballsLeft: (n) => (n === 1 ? 'Ultima minge!' : `Mai ai ${n} mingi`),
    netSaved: 'Plasa a prins mingea!',
    wallNear: 'Zidul e aproape!',
    lost: {
      balls: { title: 'Ai rămas fără mingi', hint: 'Privește mingea, nu paleta, și du paleta din timp sub ea. Cadourile te ajută: prinde-le!' },
      wall: { title: 'Zidul a ajuns jos', hint: 'Sparge mai întâi rândurile de jos și trimite mingea în spatele zidului.' },
    },
    power: {
      wide: { name: 'Paletă lată' },
      multi: { name: 'Trei mingi' },
      slow: { name: 'Minge domoală' },
      net: { name: 'Plasă' },
      comet: { name: 'Minge cometă' },
      kite: { name: 'Zmeul' },
      double: { name: 'Puncte duble' },
    },
    boost: {
      ...shell.ro.boost,
      shield: { name: 'Plasă', about: 'Pornești cu plasa întinsă: prinde o minge scăpată.' },
      chance: { name: 'Încă o șansă', about: 'Prima minge scăpată nu se pune.' },
    },
    combo: (m) => `Combo ×${m}`,
    looks: { title: 'Paleta ta', locked: (stars) => `Se deschide la ${roCount(stars, 'stea', 'stele')} câștigate în joc.` },
    stats: { ...shell.ro.stats, combo: 'Combo' },
    boardLabel: ({ left, balls, score, paused }) =>
      `Zidul${paused ? ', în pauză' : ''}. Au rămas ${roCount(left, 'cub', 'cuburi')}. ${balls < 0 ? '' : `${roCount(balls, 'minge', 'mingi')}. `}Scor ${score}.`,
  },
  en: {
    ...shell.en,
    game: 'The Wall',
    difficulty: {
      calm: { name: 'Calm', about: 'A gentle ball, a wide paddle and five balls. Wall after wall, as far as you can.' },
      classic: { name: 'Classic', about: 'Three balls and ever harder walls, with an ever faster ball.' },
      turbo: { name: 'Turbo', about: 'A fast ball, a small paddle and walls that come down at you.' },
    },
    goal: (n) => `Bring the whole wall down: ${enCount(n, 'block', 'blocks')}.`,
    goalShort: 'Blocks',
    sinks: (sec) => `The wall comes down a row every ${enCount(sec, 'second', 'seconds')}.`,
    starScore: (score) => `Score ${enCount(score, 'point', 'points')}`,
    starDrops: (n) => (n === 0 ? 'Do not miss a single ball' : n === 1 ? 'Miss one ball at most' : `Miss ${n} balls at most`),
    controlsKeys: 'Left and right arrows (or A and D) or the mouse move the paddle. Space serves the ball, P pauses.',
    controlsTouch: 'Keep a finger on the screen and slide it: the paddle follows. Tap to serve the ball.',
    balls: 'balls',
    wave: (n) => `Wall ${n}`,
    waveDone: (n) => `Wall ${n}!`,
    feast: 'A golden feast!',
    guest: 'The magpie brings a gift!',
    extraBall: 'One more ball!',
    ballsLeft: (n) => (n === 1 ? 'Last ball!' : `${n} balls left`),
    netSaved: 'The net saved the ball!',
    wallNear: 'The wall is close!',
    lost: {
      balls: { title: 'No balls left', hint: 'Watch the ball, not the paddle, and get under it early. The gifts help: catch them!' },
      wall: { title: 'The wall reached the bottom', hint: 'Break the lowest rows first, and send the ball behind the wall.' },
    },
    power: {
      wide: { name: 'Wide paddle' },
      multi: { name: 'Three balls' },
      slow: { name: 'Gentle ball' },
      net: { name: 'Net' },
      comet: { name: 'Comet ball' },
      kite: { name: 'Kite' },
      double: { name: 'Double points' },
    },
    boost: {
      ...shell.en.boost,
      shield: { name: 'Net', about: 'Start with the net up: it saves one ball you miss.' },
      chance: { name: 'One more chance', about: 'The first ball you miss does not count.' },
    },
    combo: (m) => `Combo ×${m}`,
    looks: { title: 'Your paddle', locked: (stars) => `Opens at ${enCount(stars, 'star', 'stars')} won in this game.` },
    stats: { ...shell.en.stats, combo: 'Combo' },
    boardLabel: ({ left, balls, score, paused }) =>
      `The wall${paused ? ', paused' : ''}. ${enCount(left, 'block', 'blocks')} left. ${balls < 0 ? '' : `${enCount(balls, 'ball', 'balls')}. `}Score ${score}.`,
  },
};
