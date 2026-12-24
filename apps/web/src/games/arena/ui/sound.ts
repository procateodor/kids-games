import { GameSound } from '../../kit/sound';

/**
 * The Tournament's own blips, on the shared ones (kit/sound.ts): a step on the log, a noodle's soft bop, a whoosh
 * for a miss, a splash, the crowd's little cheer, a breath caught.
 */
export class ArenaSound extends GameSound {
  step() { this.tone(420, 0.05, { type: 'triangle', to: 320, gain: 0.055 }); }
  hop() { this.tone(330, 0.14, { type: 'sine', to: 620, gain: 0.1 }); }
  /** A nudge landing: deeper and longer the bigger it is (1 a tap, 3 a shove). */
  bop(size: number, delay = 0) { this.tone(520 - size * 90, 0.07 + size * 0.03, { type: 'sine', to: 200 - size * 20, gain: 0.12 + size * 0.03, delay }); }
  miss(delay = 0) { this.tone(900, 0.12, { type: 'sine', to: 400, gain: 0.05, delay }); }
  block(delay = 0) { this.tone(240, 0.08, { type: 'square', to: 200, gain: 0.05, delay }); }
  brace() { this.tone(260, 0.1, { type: 'triangle', to: 330, gain: 0.09 }); }
  rest() { this.tone(520, 0.3, { type: 'sine', to: 340, gain: 0.06 }); }
  cheer() { [523, 659, 784].forEach((f, i) => this.tone(f, 0.09, { type: 'triangle', delay: i * 0.06, gain: 0.12 })); }
  shrug() { this.tone(392, 0.16, { type: 'triangle', to: 330, gain: 0.07 }); }
  splash(delay = 0) { this.tone(700, 0.3, { type: 'sine', to: 120, gain: 0.16, delay }); this.tone(1200, 0.18, { type: 'triangle', to: 500, gain: 0.07, delay: delay + 0.05 }); }
  flag(delay = 0) { [440, 392, 349].forEach((f, i) => this.tone(f, 0.14, { type: 'sine', delay: delay + i * 0.12, gain: 0.1 })); }
  sig() { [392, 523, 659, 880].forEach((f, i) => this.tone(f, 0.09, { type: 'square', delay: i * 0.05, gain: 0.06 })); }
  turn() { this.tone(784, 0.05, { type: 'sine', gain: 0.06 }); }
  /** A few turns left: two soft ticks. */
  soon() { [988, 988].forEach((f, i) => this.tone(f, 0.06, { type: 'triangle', delay: i * 0.14, gain: 0.07 })); }
  /** The referee's whistle: a long trill and a short one. */
  whistle() { this.tone(1760, 0.34, { type: 'sine', to: 1820, gain: 0.09 }); this.tone(1760, 0.16, { type: 'sine', to: 1700, gain: 0.09, delay: 0.42 }); }
  levelUp() { [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, 0.12, { type: 'triangle', delay: 0.6 + i * 0.07, gain: 0.14 })); }
  /** Something new for the child (a friend, a piece of gear, a look): a small bright run of bells, once the winning tune has had its say. */
  fresh() { [1047, 1319, 1568, 2093].forEach((f, i) => this.tone(f, 0.2, { type: 'sine', delay: 0.62 + i * 0.09, gain: 0.12 })); }
}
