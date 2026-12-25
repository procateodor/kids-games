import { GameSound } from '@/games/kit/sound';
import type { Side } from './match';

/** The five lilies of a turn, one step up each: a small tune that a good turn plays to its end. */
const STEPS = [523.25, 587.33, 659.25, 783.99, 880];
/** Each player's own two notes and voice: the left one low and round, the right one higher and brighter. */
const CALL: Readonly<Record<Side, { notes: readonly [number, number]; type: OscillatorType; gain: number }>> = {
  left: { notes: [329.63, 493.88], type: 'sine', gain: 0.2 },
  right: { notes: [554.37, 830.61], type: 'triangle', gain: 0.13 },
};

/** The pond's sounds, beside the ones every game has: whose turn it is, a lily that opens, a hop, a clap. */
export class DuoSound extends GameSound {
  call(side: Side) {
    const { notes: [a, b], type, gain } = CALL[side];
    this.tone(a, 0.16, { type, gain });
    this.tone(b, 0.34, { type, gain, delay: 0.14 });
  }

  /** The `n`th lily of the turn (from 1) opens. */
  bloom(n: number, side: Side) {
    const f = STEPS[Math.max(0, Math.min(STEPS.length, n) - 1)]!;
    this.tone(f, 0.18, { type: CALL[side].type, gain: 0.11 });
    this.tone(f * 1.5, 0.22, { type: 'sine', gain: 0.05, delay: 0.06 });
  }

  /** From one lily to the next: a drop falling into water. */
  hop(n: number) { this.tone(300 + n * 26, 0.1, { type: 'sine', to: 170 + n * 15, gain: 0.12 }); }

  /** Two soft claps, no louder than the game under them. */
  clap() { this.tone(1450, 0.03, { type: 'triangle', to: 900, gain: 0.05 }); this.tone(1650, 0.035, { type: 'triangle', to: 950, gain: 0.05, delay: 0.11 }); }

  chosen() { this.tone(620, 0.07, { type: 'sine', to: 780, gain: 0.09 }); }

  /** A breath of wind over the water, up and down again. */
  wind() { [[392, 587, 0], [523, 784, 0.2], [784, 494, 0.45]].forEach(([from, to, delay]) => this.tone(from!, 0.5, { type: 'sine', to: to!, gain: 0.07, delay: delay! })); }

  /** Everyone at the picnic. */
  feast() { [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5].forEach((f, i) => this.tone(f, i === 5 ? 0.5 : 0.18, { type: 'triangle', delay: i * 0.13, gain: 0.15 })); }
}
