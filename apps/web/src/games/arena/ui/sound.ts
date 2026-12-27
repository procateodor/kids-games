import type { Score } from '@/platform/audio/band/cues';
import { GameSound } from '../../kit/sound';

/** A log over a pond, two friends with foam noodles, a small crowd on the grass (D-265); the rest is the kit's. */
export class ArenaSound extends GameSound {
  private feet = 0;
  /** A bare foot on the log, left and right. */
  step() { this.cue('touch', (b) => foot(b, this.feet++ % 2 ? 0.95 : 0.85, 0), { strong: 0.8 }); }
  /** Off with both, a little air, and down again. */
  hop() { this.cue('touch', (b) => { foot(b, 0.95, 0); b.play('whoosh', { hz: 520, to: 1.4, delay: 0.02, long: 0.1 }); foot(b, 0.8, 0.14); }, { strong: 1 }); }
  /** Foam on wool: „pomf”, fuller and longer the bigger it is (1 a tap, 3 a shove). Never a punch. */
  bop(size: number, delay = 0) { this.cue('gain', (b) => { b.play('pof', { pitch: 1.75 - size * 0.2, strong: size / 3, long: 0.04 + size * 0.04 }); b.play('cloth', { hz: 1000 - size * 80, long: 0.05 + size * 0.05, gain: 0.9 }); if (size > 1) b.play('thud', { pitch: 1.5 - size * 0.12, delay: 0.004, strong: size / 3, gain: 0.3 * size, long: 0.05 * size }); }, { strong: [0.4, 0.4, 0.8, 1.2][size], delay }); }
  /** A noodle through the air. */
  miss(delay = 0) { this.play('whoosh', { hz: 600, to: 0.75, long: 0.18, as: 'soft', delay }); }
  /** Foam on foam: it squeaks. */
  block(delay = 0) { this.cue('touch', (b) => { b.play('pof', { pitch: 1.1, strong: 0.7, long: 0.04, gain: 0.5 }); b.play('squeak', { hz: 640, to: 1.35, delay: 0.005, long: 0.09, strong: 0.4, gain: 1.5 }); }, { strong: 1, delay }); }
  /** Two feet set, and the log gives a little. */
  brace() { this.cue('touch', (b) => { foot(b, 0.9, 0); foot(b, 0.8, 0.05); b.play('creak', { hz: 500, to: 0.85, delay: 0.02, long: 0.1 }); }, { strong: 0.7 }); }
  /** A long breath out. */
  rest() { this.play('whoosh', { hz: 720, to: 0.7, long: 0.34, as: 'soft', strong: 0.7 }); }
  /** The crowd likes a trick: a few small hands, no two together, and three bars. */
  cheer() { this.cue('event', (b) => { claps(b); b.tune('marimba', [0, 2, 3], { delay: 0.02, every: 0.09, strong: 0.5 }); }, { strong: 0.3 }); }
  /** The trick did nothing: one small puff. */
  shrug() { this.cue('soft', (b) => { b.play('pipe', { step: -1, long: 0.12, strong: 0.2 }); b.play('whoosh', { hz: 520, to: 0.8, long: 0.12, gain: 1.4 }); }); }
  /** Into the pond! All the water that goes up, and comes down again. */
  splash(delay = 0) { this.cue('event', (b) => { b.play('thud', { strong: 0.6, gain: 0.6 }); b.play('splash', { pitch: 0.8, strong: 1, gain: 1.4 }); b.play('rain', { delay: 0.3, long: 0.4, strong: 0.7 }); b.play('drop', { pitch: 0.7, delay: 0.34, strong: 0.7, gain: 0.8 }); }, { strong: 1, delay }); }
  /** Onto the grass: the flag flaps twice, and two strings down. */
  flag(delay = 0) { this.cue('event', (b) => { b.play('cloth', { hz: 820, long: 0.09, gain: 1.6 }); b.play('cloth', { hz: 980, delay: 0.12, long: 0.09, gain: 1.6 }); b.tune('harp', [2, 0], { delay: 0.1, every: 0.14, strong: 0.5 }); }, { strong: 0.2, delay }); }
  /** The child's turn: one tine. */
  turn() { this.play('kalimba', { step: 3, strong: 0.4, long: 0.16, as: 'soft' }); }
  /** The n-th flower opens on the water: a drop, and a tine higher each time. */
  flower(n: number, delay = 0) { this.cue('gain', (b) => { b.play('drop', { pitch: 0.95 + n * 0.1, strong: 0.4, gain: 0.7 }); b.play('kalimba', { step: n * 2 - 2, delay: 0.04, strong: 0.4, long: 0.3 }); }, { strong: 0.3, delay }); }
  /** Three flowers become one's own move: a roll up the strings as they turn, and a small bell. */
  ready(delay = 0) { this.cue('event', (b) => { b.tune('harp', [0, 2, 3, 5], { every: 0.065, strong: 0.35 }); b.play('bell', { step: 5, delay: 0.3, strong: 0.35, long: 0.4 }); b.play('marimba', { step: 0, delay: 0.3, strong: 0.45, gain: 0.8 }); }, { strong: 0.4, delay }); }
  /** One's own move, by the voice of its animal, up to the moment it lands (at 0.76 s). */
  own(animal: number) { const { own } = voices; if (own) this.cue('event', (b) => own(b, animal), { strong: 0.8 }); }
  /** A few turns left. */
  soon() { this.play('warn'); }
  /** One of them sways: the log says so before he falls. */
  wobbly() { this.cue('call', (b) => { b.play('creak', { hz: 520, to: 1.3, long: 0.14 }); b.play('creak', { hz: 640, to: 0.75, delay: 0.17, long: 0.14, gain: 0.8 }); }, { strong: 0 }); }
  /** The referee's call: a round trill on a clay whistle, and a hand on the drum. */
  whistle() { this.cue('event', (b) => { for (let i = 0; i < 6; i++) b.play('pipe', { step: i % 2 ? 4 : 3, delay: i * 0.055, long: i < 5 ? 0.06 : 0.14, strong: 0.5 }); b.play('drum', { delay: 0.42, strong: 0.6 }); }, { strong: 0.5 }); }
  /** The friend is a level up: all the tines, once the winning tune has had its say. */
  levelUp() { this.tune('kalimba', [1, 2, 3, 4, 5], { every: 0.085, strong: 0.55, as: 'event', delay: 1.6 }); }
}
/** The animals' voices at their own moves: own/voice.ts puts them here as it is fetched. */
export const voices: { own?: (b: Score, animal: number) => void } = {};
export function foot(b: Score, pitch: number, delay: number) { b.play('knock', { pitch, delay, strong: 0.3, long: 0.05 }); b.play('step', { delay, gain: 1.3 }); }
function claps(b: Score) { [0, 0.07, 0.13, 0.21, 0.26, 0.35, 0.42, 0.52].forEach((delay, i) => b.play('clap', { delay, pitch: 0.9 + (i * 3 % 5) * 0.08, strong: 0.5 - i * 0.03, gain: 0.8 - i * 0.05 })); }
