import { GameSound } from '../../kit/sound';
import type { PowerKind } from '../engine/types';

/** What the fruit of one streak play, one string after the other: up and down a meadow, round and round. It never stays high. */
const WALK = [0, 1, 2, 3, 4, 3, 5, 4, 3, 2, 3, 4, 5, 6, 5, 4, 3, 2];

/** A meadow path (D-265): feet on earth, berries off their stalks on muted strings, a puddle, a kite; the rest is the kit's. */
export class RunnerSound extends GameSound {
  /** A berry off its stalk, `n`-th of its streak: two or three a second, so it is the lightest gain of all. */
  item(n: number) { this.cue('gain', (b) => { b.play('pop', { strong: 0.2, gain: 0.9, long: 0.025 }); b.play('harp', { step: WALK[(Math.max(1, n) - 1) % WALK.length], delay: 0.006, strong: 0.2, gain: 0.55, long: 0.045 }); }, { strong: 0.1 }); }
  golden() { this.cue('event', (b) => { b.play('pop', { pitch: 1.2, strong: 0.5 }); b.play('golden', { delay: 0.03 }); }); }
  /** Feet push off: grass, and a breath up. No spring in it. */
  jump() { this.cue('touch', (b) => { b.play('thud', { pitch: 1.6, strong: 0.5, long: 0.04, gain: 0.7 }); b.play('step', { pitch: 0.95, strong: 0.7, gain: 1.4 }); b.play('whoosh', { hz: 460, to: 2, long: 0.11, delay: 0.02 }); }); }
  /** Two feet on the earth: „pa-pat”. */
  land() { this.cue('touch', (b) => { b.play('thud', { pitch: 1.5, strong: 0.4, long: 0.05, gain: 0.7 }); b.play('step', { strong: 0.8, gain: 1.6 }); b.play('thud', { pitch: 1.7, delay: 0.032, strong: 0.5, long: 0.05, gain: 0.8 }); }, { strong: 0.6 }); }
  /** Under a bough: cloth along the grass. */
  slide() { this.cue('touch', (b) => { b.play('cloth', { hz: 640, to: 0.8, long: 0.18, gain: 1.6 }); b.play('gravel', { pitch: 0.5, long: 0.16, gain: 1.2 }); }, { strong: 0.4 }); }
  /** One soft step to the side. */
  lane() { this.cue('touch', (b) => { b.play('step', { pitch: 1.15, strong: 0.5, long: 0.05 }); b.play('cloth', { hz: 900, long: 0.04, gain: 0.5 }); }, { strong: 0.4 }); }
  /** A boot in a puddle, and the drops it throws. */
  splash() { this.cue('touch', (b) => { b.play('splash', { pitch: 0.75, strong: 0.5, long: 0.09 }); [0.06, 0.1, 0.15].forEach((delay, i) => b.play('drop', { pitch: [1, 1.3, 1.1][i], delay, strong: 0.3, gain: 0.6 - i * 0.12, long: 0.05 })); }, { strong: 1 }); }
  /** Through a dandelion at the start: a puff of seeds, a step up from the last. */
  clock(i: number) { this.cue('gain', (b) => { b.play('rustle', { long: 0.08, strong: 0.2 }); b.play('kalimba', { step: i % 6, delay: 0.02, strong: 0.4, long: 0.16 }); }); }
  override power(kind?: PowerKind) { if (kind === 'kite') this.kite(); else super.power(kind); }
  /** Up under the kite: the cloth opens in the wind, and a long lift. */
  kite() { this.big(); this.cue('event', (b) => { b.play('power'); b.play('cloth', { delay: 0.16, hz: 900, long: 0.1, strong: 0.5, gain: 0.7 }); b.play('whoosh', { hz: 340, to: 2, delay: 0.2, long: 0.42, gain: 1.6 }); b.play('drum', { pitch: 1.3, delay: 0.17, strong: 0.4, gain: 0.7 }); }, { strong: 0.6 }); }
  /** A feast begins: strings and a hand drum, skipping. */
  feast() { this.cue('event', (b) => { [[0, 0], [2, 0.16], [3, 0.24], [2, 0.4], [3, 0.48], [5, 0.64]].forEach(([step, delay], i) => { b.play('harp', { step, delay, strong: i % 2 ? 0.45 : 0.6 }); if (!(i % 2)) b.play('drum', { delay, strong: 0.5, gain: 0.6 }); }); b.play('drum', { delay: 0.64, strong: 0.7, gain: 0.7 }); }, { strong: 0.6 }); }
  /** Shins on a log, leaves; and on it goes. */
  stumble() { this.cue('bump', (b) => { b.play('knock', { pitch: 0.95, strong: 0.7 }); b.play('knock', { pitch: 0.75, delay: 0.05, strong: 0.4, gain: 0.7 }); b.play('rustle', { delay: 0.03, long: 0.18, gain: 1.4 }); }, { strong: 0.7 }); }
  /** Into the hedge, and it sits down. */
  override crash() { this.big(); this.cue('bump', (b) => { b.play('crash'); b.play('rustle', { long: 0.24, strong: 1, gain: 1.6 }); }, { strong: 0.8 }); }
}
