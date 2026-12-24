import { GameSound } from '../../kit/sound';

/**
 * Bubbles' own blips, on the shared ones (kit/sound.ts): a bubble blown, a tap on the wall, a bubble that sticks, a
 * pop (a note higher with each popping shot in a row, up a pentatonic scale), bubbles falling into the water, a
 * firefly set free, the two bubbles changing places, the ceiling's warning and its coming down, a pond cleared.
 */
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];

export class BubblesSound extends GameSound {
  blow() { this.tone(300, 0.12, { type: 'sine', to: 640, gain: 0.12 }); }
  wall() { this.tone(520, 0.04, { type: 'sine', gain: 0.05 }); }
  stick() { this.tone(360, 0.06, { type: 'sine', to: 250, gain: 0.1 }); }
  pop(combo: number, count: number) {
    const f = 440 * Math.pow(2, SCALE[Math.min(SCALE.length - 1, Math.max(0, combo - 1))]! / 12);
    for (let i = 0; i < Math.min(4, count); i++) this.tone(f * (1 + i * 0.12), 0.07, { type: 'triangle', to: f * 1.5, gain: 0.16, delay: i * 0.035 });
  }
  fall(count: number) { for (let i = 0; i < Math.min(3, count); i++) this.tone(380 - i * 60, 0.16, { type: 'sine', to: 150, gain: 0.12, delay: 0.12 + i * 0.07 }); }
  firefly() { [988, 1319, 1568].forEach((f, i) => this.tone(f, 0.1, { type: 'triangle', delay: i * 0.06, gain: 0.14 })); }
  swap() { [440, 660].forEach((f, i) => this.tone(f, 0.05, { type: 'sine', delay: i * 0.06, gain: 0.06 })); }
  warn() { [330, 330].forEach((f, i) => this.tone(f, 0.08, { type: 'square', delay: i * 0.14, gain: 0.05 })); }
  sink() { this.tone(140, 0.14, { type: 'sine', to: 100, gain: 0.12 }); this.tap(0.07); }
  /** More bubbles: one after another they rise to the frog, each a note higher, with a ring at the end. */
  more() { for (let i = 0; i < 8; i++) this.tone(262 * Math.pow(2, SCALE[i]! / 12), 0.09, { type: 'sine', to: 300 * Math.pow(2, SCALE[i]! / 12), delay: 0.3 + i * 0.075, gain: 0.12 }); this.tone(1047, 0.3, { type: 'triangle', delay: 0.95, gain: 0.12 }); }
  clear() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.14, { type: 'triangle', delay: i * 0.08, gain: 0.16 })); }
  /** The record falls in the middle of a run: three short notes and a long high one, as a trumpet would. */
  record() { [784, 784, 784].forEach((f, i) => this.tone(f, 0.08, { type: 'triangle', delay: 0.06 + i * 0.11, gain: 0.14 })); this.tone(1175, 0.4, { type: 'triangle', delay: 0.42, gain: 0.16 }); }
}
