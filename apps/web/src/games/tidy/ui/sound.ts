import { GameSound } from '../../kit/sound';
import { FLY_MS, NEXT_MS, WAIT_MS } from '../render/row';

/**
 * The Pantry's own blips, on the shared ones (kit/sound.ts). Every one is soft: the game is a three-year-old's. A
 * thing put right is a note that climbs a pentatonic scale with the row, so a round without a slip is a small tune;
 * a wrong container is two low, round notes ("not there"), never a buzzer.
 */
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];

export class TidySound extends GameSound {
  lift() { this.tone(520, 0.07, { type: 'sine', to: 720, gain: 0.1 }); }
  down() { this.tone(480, 0.07, { type: 'sine', to: 360, gain: 0.07 }); }
  /** A thing in its container: a note up the scale with the row, the small knock of its landing, and a sparkle over a golden one. */
  right(streak: number, golden: boolean) {
    const f = 392 * Math.pow(2, SCALE[Math.min(SCALE.length - 1, Math.max(0, streak - 1))]! / 12);
    this.tone(f, 0.1, { type: 'triangle', to: f * 1.2, gain: 0.16 });
    this.tone(f * 1.5, 0.14, { type: 'sine', delay: 0.06, gain: 0.1 });
    this.tone(520, 0.04, { type: 'triangle', to: 380, delay: 0.29, gain: 0.07 });
    if (golden) [1319, 1760].forEach((g, i) => this.tone(g, 0.1, { type: 'triangle', delay: 0.12 + i * 0.07, gain: 0.1 }));
  }
  wrong() { [330, 262].forEach((f, i) => this.tone(f, 0.14, { type: 'sine', delay: i * 0.11, gain: 0.12 })); }
  /** A thing left to go round the shelf. */
  lap() { this.tone(300, 0.22, { type: 'sine', to: 200, gain: 0.07 }); }
  round(clean: boolean) { (clean ? [523, 659, 784] : [523, 659]).forEach((f, i) => this.tone(f, 0.13, { type: 'triangle', delay: i * 0.08, gain: 0.14 })); }
  /** `n` full containers put away on the wall's shelf, each with its own clink, higher and higher. */
  shelve(n: number) { for (let i = 0; i < n; i++) this.tone(1047 * Math.pow(2, SCALE[i % SCALE.length]! / 12), 0.07, { type: 'sine', delay: (WAIT_MS + FLY_MS + i * NEXT_MS) / 1000, gain: 0.06 }); }
  /** The labels turn over. */
  flip() { [660, 880].forEach((f, i) => this.tone(f, 0.09, { type: 'sine', delay: i * 0.09, gain: 0.1 })); }
  deal() { [587, 784].forEach((f, i) => this.tone(f, 0.05 + i * 0.01, { type: 'sine', delay: i * 0.06, gain: 0.07 })); }
}
