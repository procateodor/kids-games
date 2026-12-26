import type { PlayOptions, TuneOptions } from '../player';
import type { Kind } from './kinds';
import { about, between } from './dsp';
import type { SoundName } from './sounds';

/** What a cue is written with: one sound (or a shared cue, to build on), or a line of notes on one instrument. */
export interface Score {
  play(name: SoundName | CueName, o?: PlayOptions): void;
  tune(name: SoundName, steps: readonly (number | null | readonly number[])[], o?: TuneOptions): void;
}
/** Its kind, where in the kind's loudness it stands (0..1), and what is played; loudness within it is only one note's beside another. */
export type Written = readonly [kind: Kind, strong: number, write: (b: Score) => void];

/** Marimba in octaves: asked for and done. */
const octaves = (b: Score, steps: readonly number[], o: TuneOptions) => b.tune('marimba', steps.map((s) => [s - 5, s]), o);

/**
 * What every game says with the same sounds (kit/sound.ts), and the profile's few. All of it on the Glade's five notes
 * (C D E G A), so two cues that meet are never out of tune. A shape means one thing wherever it is heard, and `win` a level
 * won and nothing else. Steps: −5 C4, −2 G4, 0 C5, 3 G5, 5 C6, 8 G6.
 */
export const CUES = {
  /* ---- the run ---- */

  /** „Here I am”: the sound has just been turned on. A string and a tine. */
  click: ['gain', 0.5, (b) => { b.play('harp', { step: 0, strong: 0.15, long: 0.12 }); b.play('kalimba', { step: 3, delay: 0.012, strong: 0.2, gain: 0.8, long: 0.12 }); }],
  /** Three, two, one: one dry tap on the wooden block. */
  count: ['touch', 0.5, (b) => b.play('block', { hz: 698, strong: 0.45 })],
  /** „Hai!”: the same block an octave up, two bars, a flick of seeds. */
  go: ['gain', 0.8, (b) => { b.play('block', { hz: 1396, strong: 0.6 }); b.play('marimba', { step: 0, strong: 0.6 }); b.play('marimba', { step: 3, delay: 0.011, strong: 0.6 }); b.play('shaker', { delay: 0.012, strong: 0.7 }); }],
  /** A level won: up the bars with a player's lift, a breath, and all of it at once, rolled, a small bell on top. */
  win: ['big', 0.5, (b) => {
    b.tune('marimba', [-2, 0, 2, 3], { every: 0.12, strong: 0.55, gain: 0.85 });
    b.play('drum', { strong: 0.4, gain: 0.4 });
    b.play('shaker', { delay: 0.54, strong: 0.5 });
    [0, 2, 3, 5].forEach((step, i) => { b.play('marimba', { step, delay: 0.66 + i * 0.024, strong: 0.7, gain: 0.8 }); b.play('harp', { step: step - 5, delay: 0.655 + i * 0.024, strong: 0.5, gain: 0.55 }); });
    b.play('drum', { delay: 0.66, strong: 0.6, gain: 0.5 });
    b.play('bell', { step: 5, delay: 0.76, strong: 0.35, gain: 0.7 });
  }],
  /** Not this time, and home again: three tines that step down, each a little later, and land warm on a low string. */
  lose: ['over', 0.4, (b) => { [2, 1, 0].forEach((step, i) => b.play('kalimba', { step, delay: [0, 0.2, 0.43][i], strong: 0.35, gain: [0.9, 0.85, 1][i] })); b.play('harp', { step: -7, delay: 0.42, strong: 0.35, gain: 0.9 }); }],
  /** A bump that ends the run: something soft takes it, a palm on the drum; then a small cork, as who sits down on the grass. A game puts its own matter beside it. */
  crash: ['bump', 0.6, (b) => { b.play('pof', { strong: 0.6 }); b.play('drum', { strong: 0.45, gain: 0.7 }); b.play('rustle', { delay: 0.02, long: 0.2, gain: 0.8 }); b.play('pop', { delay: 0.1, pitch: 0.85, strong: 0.3, gain: 0.55 }); }],
  /** The record falls in the middle of a run: two claps, four bars up, bells on the last. */
  record: ['big', -0.6, (b) => {
    b.play('clap', { strong: 0.6, gain: 1.3 }); b.play('clap', { delay: 0.13, strong: 0.7, gain: 1.4 });
    b.tune('marimba', [2, 3, 4, 5], { delay: 0.25, every: 0.09, strong: 0.6 });
    b.play('bell', { step: 5, delay: 0.525, strong: 0.4, long: 0.4 }); b.play('bell', { step: 8, delay: 0.56, strong: 0.35, gain: 0.7, long: 0.35 });
  }],
  /** A mark goes by in a long run: a bell on a garden gate, far off. */
  mark: ['soft', 0.6, (b) => { b.play('kalimba', { step: 3, strong: 0.35, long: 0.3 }); b.play('bell', { step: 5, delay: 0.03, strong: 0.2, gain: 0.4, long: 0.3 }); }],
  /** A wave, a floor, a summit, a board, a picture: done, and the run goes on. Two in octaves. Never the win. */
  cleared: ['event', 0.7, (b) => { octaves(b, [3], { strong: 0.5, gain: 0.85 }); octaves(b, [5], { delay: 0.15, strong: 0.6 }); b.play('shaker', { delay: 0.075, strong: 0.35 }); }],
  /** The goal is met, and the run goes on: done, and one pair of hands. */
  goal: ['event', 0.7, (b) => { b.play('cleared'); b.play('clap', { delay: 0.15, strong: 0.5 }); }],
  /** More time: a clock wound by hand, and it goes again. */
  more: ['event', 0.3, (b) => { [0, 0.07, 0.135, 0.195, 0.25, 0.3].forEach((delay, i) => b.play('clack', { delay, pitch: 0.8 + i * 0.02, strong: 0.35 + i * 0.05 })); b.play('bell', { step: 5, delay: 0.38, strong: 0.35, gain: 0.8 }); }],
  /** The n-th star sits down in the result card. (As loud as an event, but three may ring one into the next.) */
  star1: ['gain', 1.05, (b) => star(b, 5)],
  star2: ['gain', 1.15, (b) => star(b, 7)],
  star3: ['gain', 1.3, (b) => star(b, 8)],

  /* ---- what is gathered and what is over ---- */

  /** Gold, or anything rare: two bells up, and one more, very soft. A game puts its thing before it. */
  golden: ['event', 0.4, (b) => { b.tune('bell', [7, 8], { every: 0.07, strong: 0.4 }); b.play('bell', { step: 5, pitch: 2, delay: 0.15, strong: 0.2, gain: 0.35 }); }],
  /** A power gathered: a roll of three up the strings over a breath of seeds; then, 150 ms on, the power's own thing. */
  power: ['event', 0.5, (b) => { b.tune('harp', [-2, 0, 3], { every: 0.055, strong: 0.15 }); b.play('shaker', { strong: 0.3, gain: 0.55 }); b.play('shaker', { delay: 0.11, strong: 0.5, gain: 0.7 }); }],
  /** The powers many games have, each with its own thing after the roll (GameSound.power): two bits of iron that click together … */
  'power-magnet': ['event', 0.5, (b) => { b.play('power'); b.play('clack', { delay: 0.17, pitch: 0.95, strong: 0.3, gain: 1.2 }); b.play('clack', { delay: 0.215, pitch: 1.12, strong: 0.3, gain: 1.2 }); }],
  /** … a coat put round the shoulders … */
  'power-shield': ['event', 0.5, (b) => { b.play('power'); b.play('cloth', { delay: 0.16, long: 0.12, gain: 1.8 }); b.play('pof', { delay: 0.21, pitch: 1.3, strong: 0.5, gain: 1.1 }); }],
  /** … a clock that takes its time … */
  'power-slow': ['event', 0.5, (b) => { b.play('power'); b.play('block', { hz: 523, delay: 0.19, strong: 0.35, gain: 0.9 }); b.play('block', { hz: 440, delay: 0.32, strong: 0.3, gain: 0.8 }); }],
  /** … the same note, twice. */
  'power-double': ['event', 0.5, (b) => { b.play('power'); b.play('kalimba', { step: 5, delay: 0.18, strong: 0.45, gain: 0.8, long: 0.2 }); b.play('kalimba', { step: 5, delay: 0.26, strong: 0.55, gain: 0.8 }); }],
  /** A power has run out: two tines down, a thumb left on them. */
  fade: ['soft', 0.5, (b) => { b.play('kalimba', { step: 2, strong: 0.25, long: 0.1 }); b.play('kalimba', { step: 0, delay: between(0.095, 0.13), strong: 0.2, gain: 0.9, long: 0.14 }); }],
  /** A shield takes the bump: a big cushion, and two tines: caught, all is well. */
  shield: ['event', 0.35, (b) => { b.play('pof', { pitch: 0.85, strong: 0.7, gain: 1.3 }); b.play('whoosh', { hz: 480, to: 0.7, long: 0.2, gain: 0.7 }); b.play('kalimba', { step: 3, delay: 0.075, strong: 0.4, gain: 0.8 }); b.play('kalimba', { step: 2, delay: 0.175, strong: 0.35, gain: 0.8 }); }],
  /** Paid: three small stones into a wooden bowl, and a soft bell. */
  paid: ['event', 0.4, (b) => { [0, 0.09, 0.17].forEach((delay, i) => { b.play('clack', { delay, pitch: 0.9 + i * 0.08, strong: 0.5 }); b.play('knock', { delay: delay + 0.003, pitch: 1.15 + i * 0.08, strong: 0.25, gain: 0.45 }); }); b.play('bell', { step: 5, delay: 0.27, strong: 0.3, gain: 0.9 }); }],

  /* ---- what is said to the child ---- */

  /** Look out, something is about to change: two equal knocks, block and string. */
  warn: ['call', 0.5, (b) => { for (const delay of [0, 0.15]) { b.play('block', { hz: 880, delay, strong: 0.55, gain: 0.8 }); b.play('harp', { step: -1, delay, strong: 0.5, long: 0.12 }); } }],
  /** A hint, a question: two tines up. */
  hint: ['gain', 0.3, (b) => b.tune('kalimba', [1, 3], { every: 0.13, strong: 0.35 })],
  /** „Mm-mm”: not this one. Two low bars with a hand on them; no telling-off. */
  nope: ['soft', 0.4, (b) => { b.play('marimba', { step: -1, strong: 0, long: 0.07 }); b.play('marimba', { step: -2, delay: between(0.11, 0.15), strong: 0, long: 0.09, gain: 0.9 }); }],
  /** Cannot be done now: one block, stopped at once. It was heard, and that is as far as it goes. */
  nudge: ['soft', 0.4, (b) => b.play('block', { hz: 698, strong: 0.2, long: 0.05 })],
  /** By a hair: a breath of air, no note. */
  near: ['soft', 0.5, (b) => b.play('whoosh', { hz: about(470, 0.1), to: 1.45, long: between(0.12, 0.16), strong: 0.2 })],
  /** Something touched that has nothing to do just now, and likes it: three quick puffs of a clay bird. */
  chuckle: ['soft', 0.6, (b) => {
    // (tapped again and again, so it never laughs twice the same way)
    const pitch = about(1, 0.03), puffs = [[2, 3], [2, 3, 2], [2, 3, 2], [3, 5, 3], [2, 3, 2, 1]][Math.floor(between(0, 5))]!;
    let delay = 0;
    puffs.forEach((step, i) => { b.play('pipe', { step, pitch, delay, long: between(0.045, 0.065), strong: between(0.25, 0.5), gain: i === 1 ? 1 : between(0.65, 0.9) }); delay += between(0.056, 0.076); });
  }],
  /** „Vrei sunet?” „Da”: the band says good day. */
  welcome: ['event', 0.7, (b) => { b.play('shaker', { strong: 0.5 }); b.tune('harp', [0, 2, 3], { delay: 0.1, every: 0.06, strong: 0.5 }); b.play('shaker', { delay: 0.3, strong: 0.4 }); b.play('bell', { step: 5, delay: 0.32, strong: 0.35, gain: 0.8 }); }],

  /* ---- dressing up (screens/Profile): cloth and corks, never a game's win ---- */
  wear: ['touch', 0.8, (b) => { b.play('cloth', { long: 0.1 }); b.play('pof', { delay: 0.05, pitch: 1.4, strong: 0.35, gain: 0.8 }); b.play('kalimba', { step: 3, delay: 0.08, strong: 0.25, gain: 0.3, long: 0.12 }); }],
  unwear: ['touch', 0.4, (b) => { b.play('cloth', { hz: 1500, to: 0.75, long: 0.15 }); b.play('pop', { delay: 0.05, pitch: 0.9, strong: 0.25, gain: 0.6 }); }],
  paint: ['touch', 0.7, (b) => { b.play('drop', { strong: 0.4, pitch: 1.1 }); b.play('cloth', { delay: 0.012, long: 0.08, gain: 0.9 }); }],
  mix: ['event', 0.3, (b) => { b.play('cloth', { long: 0.14, gain: 1.6 }); b.play('cloth', { delay: 0.13, hz: 1400, long: 0.16, gain: 1.6 }); b.tune('kalimba', [0, 2, 3], { delay: 0.2, every: 0.09, strong: 0.45 }); }],
  undo: ['touch', 0.5, (b) => { b.play('whoosh', { hz: 900, to: 0.7, long: 0.1 }); b.play('clack', { delay: 0.07, pitch: 0.8, strong: 0.3, gain: 0.8 }); }],
  redo: ['touch', 0.5, (b) => { b.play('whoosh', { hz: 700, to: 1.45, long: 0.1 }); b.play('clack', { delay: 0.07, strong: 0.3, gain: 0.8 }); }],
  drawer: ['touch', 0.6, (b) => { b.play('cloth', { hz: 700, long: 0.09 }); b.play('knock', { delay: 0.07, pitch: 1.2, strong: 0.25, gain: 0.7 }); }],
  new: ['event', 0.7, (b) => { octaves(b, [3], { strong: 0.5, gain: 0.85 }); octaves(b, [5], { delay: 0.15, strong: 0.55 }); b.tune('bell', [7, 8], { delay: 0.28, every: 0.08, strong: 0.3, gain: 0.7 }); }],
  hello: ['event', 0.3, (b) => b.tune('pipe', [-2, 0], { every: 0.14, strong: 0.4, long: 0.13 })],

  /* ---- the app round the games (platform/audio/appSound.ts): the same band further off, and only when something is given ---- */
  /** A quest's chest: a latch, a warm lid, and the light that comes out. */
  chest: ['event', 0.2, (b) => {
    b.play('clink', { hz: 1175, strong: 0.2, long: 0.03, gain: 0.35 }); b.play('knock', { delay: 0.004, pitch: 1.3, strong: 0.4, gain: 0.6 });
    b.play('creak', { delay: 0.05, hz: 480, to: 1.35, long: 0.2, strong: 0.3, gain: 0.8 });
    [0, 2, 3, 5].forEach((step, i) => b.play('kalimba', { step, delay: 0.27 + i * 0.033, strong: 0.45, gain: 0.8 }));
  }],
  /** What was in it, one after another. */
  reward: ['gain', 0.4, (b) => b.play('bell', { step: 8, strong: 0.3, long: 0.35 })],
  /** A small stone into a wooden bowl: a gem that lands on the counter. */
  gem: ['gain', 0.3, (b) => { b.play('clack', { strong: 0.4 }); b.play('knock', { delay: 0.003, pitch: 1.25, strong: 0.2, gain: 0.35 }); }],
  gemLast: ['gain', 0.7, (b) => { b.play('clack', { strong: 0.4, gain: 0.8 }); b.play('bell', { step: 5, delay: 0.015, strong: 0.3 }); }],
  /** A golden sticker. */
  stickerGold: ['event', 0.4, (b) => { b.play('sticker'); b.tune('bell', [7, 8], { delay: 0.3, every: 0.07, strong: 0.35, gain: 0.8 }); }],
  /** The next level's sign put in the ground, and lit. */
  sign: ['gain', 0.5, (b) => { b.play('knock', { pitch: 0.85, strong: 0.6 }); b.play('pof', { delay: 0.006, strong: 0.4, gain: 0.5 }); b.tune('marimba', [-2, 0], { delay: 0.12, every: 0.11, strong: 0.45, gain: 0.8 }); }],
  /** The day is done: the win's cousin, slower and warmer, on tines and strings. */
  dayDone: ['big', 0.1, (b) => { b.tune('kalimba', [0, 2, 3], { every: 0.19, strong: 0.45 }); b.play('harp', { step: -5, strong: 0.4, gain: 0.8 }); [-5, 0, 2, 5].forEach((step, i) => b.play('harp', { step, delay: 0.66 + i * 0.04, strong: 0.45, gain: 0.7 })); b.play('kalimba', { step: 5, delay: 0.8, strong: 0.5 }); }],
  /** A step up in the league. The other outcomes are silent, always. */
  league: ['event', 0.5, (b) => { octaves(b, [3], { strong: 0.5, gain: 0.85 }); octaves(b, [5], { delay: 0.15, strong: 0.55 }); for (const delay of [0.33, 0.48, 0.58]) b.play('clap', { delay, strong: 0.45 }); }],
  /* A medal turns into its new material: what it is made of is touched, then one line that goes a note further with each, C G C E G, and rings longer. (Silver and gold ask for more, being thin, and come out between wood and crystal.) */
  'medal-leaf': ['event', -0.1, (b) => { b.play('rustle', { hz: 1700, long: 0.2, strong: 0.6, gain: 1.5 }); b.play('kalimba', { step: 0, delay: 0.11, strong: 0.4, long: 0.4 }); }],
  'medal-wood': ['event', 0.1, (b) => { b.play('knock', { strong: 0.5 }); b.play('pof', { delay: 0.006, pitch: 1.6, strong: 0.5, gain: 0.7 }); b.tune('kalimba', [0, 3], { delay: 0.09, every: 0.12, strong: 0.5, gain: 0.75 }); }],
  'medal-silver': ['event', 0.5, (b) => { b.play('clink', { hz: 1568, strong: 0.25, long: 0.12, gain: 0.8 }); b.tune('kalimba', [0, 3], { delay: 0.08, every: 0.11, strong: 0.4, gain: 0.8 }); b.play('bell', { step: 5, delay: 0.3, strong: 0.4, long: 0.5, gain: 1.1 }); }],
  'medal-gold': ['event', 0.5, (b) => {
    b.play('marimba', { step: 0, strong: 0.45, gain: 0.7 }); b.tune('kalimba', [0, 3], { delay: 0.012, every: 0.1, strong: 0.45, gain: 0.8 });
    b.tune('bell', [5, 7], { delay: 0.21, every: 0.1, strong: 0.55, gain: 0.95 }); b.play('harp', { step: 3, delay: 0.31, strong: 0.35, gain: 0.6 });
  }],
  'medal-crystal': ['event', 0.4, (b) => {
    b.play('clink', { hz: 1568, strong: 0.25, gain: 0.6 }); b.play('harp', { step: -5, strong: 0.45, gain: 0.8 });
    b.tune('kalimba', [0, 3], { delay: 0.05, every: 0.085, strong: 0.45 }); b.tune('bell', [5, 7, 8], { delay: 0.215, every: 0.08, strong: 0.4, gain: 0.85 });
    b.play('harp', { step: 0, delay: 0.38, strong: 0.4, gain: 0.7 }); b.play('clink', { hz: 2093, delay: 0.38, strong: 0.2, gain: 0.5 }); b.play('sparkle', { delay: 0.42, strong: 0.35, gain: 0.8 });
  }],
  /** The others won with it: strings brushed upwards, under its last note. */
  medalMore: ['soft', 0.3, (b) => b.tune('harp', [-2, 0, 2, 3], { every: 0.05, strong: 0.25 })],
  /** It lies down in its place: a small wooden tick. */
  medalLand: ['touch', 0.8, (b) => { b.play('knock', { pitch: 1.3, strong: 0.3 }); b.play('block', { hz: 784, delay: 0.004, strong: 0.25, gain: 0.5 }); }],
  /** Turned by a finger: its edge goes by, and by again. */
  medalSpin: ['touch', 0.4, (b) => b.play('flutter', { hz: 760, long: 0.14, strong: 0.4 })],
  /** Put on: cloth, and the pin that goes through it. */
  medalWear: ['touch', 0.8, (b) => { b.play('cloth', { long: 0.06 }); b.play('clack', { delay: 0.045, pitch: 1.1, strong: 0.25, gain: 0.7 }); b.play('kalimba', { step: 3, delay: 0.05, strong: 0.2, gain: 0.3, long: 0.08 }); }],
  /** A page of the album: thick paper. */
  page: ['touch', 0.5, (b) => { b.play('rustle', { hz: 1150, long: 0.17 }); b.play('cloth', { delay: 0.12, hz: 800, long: 0.08, gain: 0.7 }); }],
  /** The settings' slider let go: a bite of the games as loud as it will be there. */
  sample: ['gain', 0.7, (b) => { b.play('crunch'); b.play('kalimba', { step: 3, delay: 0.03, gain: 0.5 }); }],

  /* ---- the settings' samples (public/audio/sfx/shared, scripts/make-shared-sfx.ts), with hint, cleared and paid ---- */
  tap: ['touch', 0.8, (b) => { b.play('block', { strong: 0.4 }); b.play('kalimba', { step: 3, delay: 0.004, strong: 0.4, gain: 0.6, long: 0.12 }); }],
  pick: ['gain', 0.4, (b) => b.play('pop', { pitch: 1.15, strong: 0.35 })],
  return: ['touch', 0.8, (b) => { b.play('cloth', { long: 0.12 }); b.play('knock', { delay: 0.12, strong: 0.3 }); }],
  open: ['touch', 1, (b) => { b.play('whoosh', { hz: 520, to: 1.6, long: 0.17 }); b.play('kalimba', { step: 3, delay: 0.09, strong: 0.2, gain: 0.4 }); }],
  close: ['touch', 0.8, (b) => { b.play('whoosh', { hz: 830, to: 0.62, long: 0.15 }); b.play('knock', { delay: 0.11, strong: 0.2, gain: 0.5 }); }],
  start: ['event', 0.3, (b) => { b.tune('marimba', [0, 3], { every: 0.15, strong: 0.55 }); b.play('shaker', { delay: 0.075, strong: 0.4 }); }],
  confetti: ['event', 0.6, (b) => { b.play('pop', { strong: 0.8, pitch: 0.85 }); b.play('rustle', { delay: 0.05, long: 0.45, gain: 1.1 }); b.play('sparkle', { delay: 0.08 }); }],
  sticker: ['event', 0.3, (b) => { b.play('rustle', { long: 0.08, gain: 1.4 }); b.play('pof', { delay: 0.07, pitch: 1.5, strong: 0.5 }); b.play('kalimba', { step: 3, delay: 0.14, strong: 0.4 }); }],
} satisfies Record<string, Written>;

function star(b: Score, step: number) { b.play('block', { hz: 880, strong: 0.2, gain: 0.35 }); b.play('bell', { step, delay: 0.012, strong: 0.35 }); }

export type CueName = keyof typeof CUES;
