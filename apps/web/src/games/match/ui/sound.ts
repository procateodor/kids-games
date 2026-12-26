import { GameSound } from '../../kit/sound';

/**
 * The Orchard's own blips, on the shared ones (kit/sound.ts): a pick (a note higher with every step of a chain, up a
 * pentatonic scale, so a long chain is a little tune), a swap, a swap that is no move, the pieces landing, the three
 * specials going off, a leaf, a little crate, a move back, a spare move turning into points, the shuffle and the hint.
 */
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
const note = (n: number): number => 392 * Math.pow(2, SCALE[Math.min(SCALE.length - 1, Math.max(0, n))]! / 12);

export class MatchSound extends GameSound {
  take() { this.tone(520, 0.05, { type: 'sine', to: 620, gain: 0.07 }); }
  swap() { this.tone(420, 0.07, { type: 'sine', to: 560, gain: 0.1 }); }
  nope() { this.tone(330, 0.09, { type: 'triangle', to: 233, gain: 0.095 }); }
  pick(cascade: number) {
    const f = note(cascade - 1);
    this.tone(f, 0.11, { type: 'triangle', to: f * 1.2, gain: 0.2 });
    this.tone(f * 1.5, 0.09, { type: 'triangle', delay: 0.05, gain: 0.1 });
  }
  land() { this.tone(170, 0.05, { type: 'sine', to: 130, gain: 0.07 }); }
  made() { [660, 880, 1175].forEach((f, i) => this.tone(f, 0.1, { type: 'triangle', delay: i * 0.05, gain: 0.13 })); }
  line() { this.tone(500, 0.2, { type: 'sawtooth', to: 1400, gain: 0.07 }); }
  burst() { this.tone(180, 0.22, { type: 'square', to: 70, gain: 0.09 }); this.tone(700, 0.12, { type: 'triangle', to: 300, gain: 0.1 }); }
  rainbow() { [523, 659, 784, 988, 1175, 1568].forEach((f, i) => this.tone(f, 0.12, { type: 'triangle', delay: i * 0.045, gain: 0.12 })); }
  leaf() { this.tone(900, 0.08, { type: 'sine', to: 1300, gain: 0.08 }); }
  crate() { this.tone(210, 0.1, { type: 'square', to: 120, gain: 0.09 }); }
  goal() { [784, 1047, 1319].forEach((f, i) => this.tone(f, 0.14, { type: 'triangle', delay: i * 0.07, gain: 0.15 })); }
  /** The chance's moves: five of them thrown up one after another, then all there. */
  more() { [523, 587, 659, 784, 880].forEach((f, i) => this.tone(f, 0.08, { type: 'triangle', to: f * 1.3, delay: i * 0.11, gain: 0.12 })); this.tone(1047, 0.3, { type: 'triangle', delay: 0.7, gain: 0.13 }); }
  /** The ladder: up its rungs, wood on wood, and a ring at the top; climbed, the same quickly. */
  ladder() { [0, 1, 2, 3, 4].forEach((k) => this.tone(note(k), 0.07, { type: 'square', to: note(k) * 0.96, delay: k * 0.07, gain: 0.05 })); this.tone(note(7), 0.3, { type: 'sine', delay: 0.38, gain: 0.13 }); }
  climb() { [0, 2, 4, 5].forEach((k) => this.tone(note(k), 0.05, { type: 'square', delay: k * 0.035, gain: 0.05 })); }
  gold() { this.tone(1568, 0.16, { type: 'sine', to: 2093, gain: 0.07 }); this.tone(2349, 0.2, { type: 'sine', delay: 0.1, gain: 0.05 }); }
  /** Harvest day: a little dance in three. */
  feast() { [523, 659, 659, 587, 698, 698, 659, 784, 1047].forEach((f, i) => this.tone(f, i % 3 ? 0.08 : 0.14, { type: 'triangle', delay: i * 0.12, gain: i % 3 ? 0.09 : 0.15 })); }
  moveBack() { [660, 990].forEach((f, i) => this.tone(f, 0.09, { type: 'sine', delay: i * 0.06, gain: 0.12 })); }
  bonus(left: number) { const f = note(10 - Math.min(10, left)); this.tone(f, 0.07, { type: 'triangle', gain: 0.13 }); }
  shuffle() { [440, 392, 494, 440].forEach((f, i) => this.tone(f, 0.09, { type: 'sine', delay: i * 0.08, gain: 0.1 })); }
  hint() { this.tone(880, 0.12, { type: 'sine', to: 1047, gain: 0.06 }); }
  low() { this.tone(330, 0.14, { type: 'sine', to: 294, gain: 0.1 }); }
}
