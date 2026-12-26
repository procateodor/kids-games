import { GameSound } from '../../kit/sound';
import type { PowerKind } from '../engine/types';

/** A garden bed in the sun (D-265): apples bitten, a hedge, a hollow log, a small box of tines; the rest is the kit's. */
export class SnakeSound extends GameSound {
  /** An apple bitten: the crunch first, then a tine, a step up for each one more in a row. */
  eat(n: number) { this.cue('gain', (b) => { b.play('crunch', { strong: 0.6 }); b.play('kalimba', { combo: n, delay: 0.035, gain: 0.5, long: 0.12 }); }, { strong: 0.3 }); }
  /** A golden one: a bigger bite, and two bells. */
  golden() { this.cue('event', (b) => { b.play('crunch', { pitch: 0.8, strong: 1 }); b.play('golden', { delay: 0.07 }); }); }
  /** A small stone set down, and it shines. */
  gem() { this.cue('gain', (b) => { b.play('clack', { pitch: 1.1, strong: 0.9, gain: 2.6 }); b.play('bell', { step: 5, delay: 0.03, strong: 0.5, gain: 0.8, long: 0.3 }); }, { strong: 0.8 }); }
  /** A bad mushroom: a rubbery „blup” among the leaves, and mm-mm. */
  poison() { this.cue('soft', (b) => { b.play('pop', { pitch: 0.8, strong: 0.6 }); b.play('rustle', { long: 0.08, strong: 0.8, gain: 2.4 }); b.play('nope', { delay: 0.03 }); }, { strong: 0.9 }); }
  /** A ring closed: a swish all the way round, tines on the way, seeds as it closes. */
  ring() { this.cue('event', (b) => { b.play('whoosh', { hz: 600, to: 2.6, long: 0.36, gain: 1.3 }); b.tune('kalimba', [0, 1, 2, 3], { every: 0.085, strong: 0.5 }); b.play('shaker', { delay: 0.34, strong: 0.7 }); }, { strong: 0.6 }); }
  /** The apples' dance: one bar of a round on the strings, the hand drum under it, apples knocking between. */
  dance() {
    this.cue('event', (b) => {
      b.tune('harp', [0, -2, 2, -2, 0, 2, 3], { every: 0.125, strong: 0.55, long: 0.2 });
      for (const i of [0, 2, 4, 6]) b.play('drum', { delay: i * 0.125, strong: i % 4 ? 0.4 : 0.6, gain: 0.6 });
      for (const i of [1, 3, 5]) b.play('knock', { delay: i * 0.125, pitch: 1.3, strong: 0.3, gain: 0.4 });
    }, { strong: 0.6 });
  }
  override power(kind?: PowerKind) {
    if (kind !== 'shrink') { super.power(kind); return; }
    // a rubber band let go, softly
    this.big();
    this.cue('event', (b) => { b.play('power'); b.play('squeak', { hz: 620, to: 0.67, long: 0.12, delay: 0.24, strong: 0.3 }); });
  }
  /** The nose in the hedge, and let off this once. */
  bump() { this.cue('bump', (b) => { b.play('rustle', { pitch: 0.85, long: 0.12, strong: 0.5 }); b.play('pof', { pitch: 1.1, strong: 0.9, gain: 1.6 }); }, { strong: 0.2 }); }
  /** Into a hollow log, and out at its other end: a drop, and the same a fifth higher. */
  portal() { this.cue('event', (b) => { for (const [delay, up] of [[0, 1], [0.13, 1.5]] as const) { b.play('pop', { hz: 392 * up, delay, strong: 0.6 }); b.play('knock', { hz: 392 * up, delay: delay + 0.004, strong: 0.4, gain: 0.8 }); b.play('gravel', { delay, long: 0.04, gain: 0.8 }); } }, { strong: 0.1 }); }
  /** Head first into the hedge: leaves and twigs, and it sits down. */
  override crash() { this.big(); this.cue('bump', (b) => { b.play('crash'); b.play('rustle', { long: 0.24, strong: 1, gain: 1.6 }); b.play('crack', { delay: 0.03, pitch: 0.8, strong: 0.4, gain: 0.5 }); }, { strong: 0.8 }); }
}
