import { GameSound } from '../../kit/sound';

/**
 * The Harvest's own blips, on the shared ones (kit/sound.ts): a fruit in the basket (a note higher with each one
 * caught in a row, up a pentatonic scale, so a long run is a little tune), a golden one, a gift, a rotten one, the
 * umbrella, a fruit on the grass, a gust, a goal met and a new wave.
 */
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];

export class CatchSound extends GameSound {
  catch(combo: number) {
    const f = 392 * Math.pow(2, SCALE[Math.min(SCALE.length - 1, Math.max(0, combo - 1))]! / 12);
    // the fruit in the wicker, and its note
    this.tone(f * 0.75, 0.04, { type: 'sine', to: f * 0.5, gain: 0.12 });
    this.tone(f * 1.1, 0.11, { type: 'triangle', delay: 0.035, gain: 0.17 });
  }
  other() { this.tone(300, 0.07, { type: 'sine', to: 360, gain: 0.12 }); }
  golden() { [988, 1319, 1568].forEach((f, i) => this.tone(f, 0.11, { type: 'triangle', delay: i * 0.06, gain: 0.16 })); }
  gift() { [440, 660, 990].forEach((f, i) => this.tone(f, 0.11, { type: 'square', delay: i * 0.05, gain: 0.07 })); }
  rotten() { this.tone(370, 0.12, { type: 'triangle', to: 311, gain: 0.08 }); this.tone(277, 0.18, { type: 'triangle', to: 185, delay: 0.1, gain: 0.09 }); }
  shield() { this.tone(700, 0.2, { type: 'triangle', to: 1100, gain: 0.14 }); }
  miss() { this.tone(360, 0.16, { type: 'sine', to: 210, gain: 0.11 }); }
  rustle() { this.tone(1500, 0.03, { type: 'triangle', to: 900, gain: 0.025 }); }
  gust() { this.tone(240, 0.5, { type: 'sine', to: 420, gain: 0.05 }); }
  /** More time: a clock wound back, tick by tick, and its bell. */
  more() { [392, 440, 494, 587].forEach((f, i) => this.tone(f, 0.05, { type: 'triangle', delay: i * 0.09, gain: 0.12 })); this.tone(1175, 0.35, { type: 'sine', delay: 0.4, gain: 0.14 }); }
  goal() { [523, 784, 1047].forEach((f, i) => this.tone(f, 0.13, { type: 'triangle', delay: i * 0.08, gain: 0.15 })); }
  wave() { [523, 659, 784].forEach((f, i) => this.tone(f, 0.12, { type: 'triangle', delay: i * 0.07, gain: 0.14 })); }
  /** The record falls in the middle of a run: three short notes and a long high one, as a trumpet would. */
  record() { [784, 784, 784].forEach((f, i) => this.tone(f, 0.08, { type: 'triangle', delay: 0.06 + i * 0.11, gain: 0.14 })); this.tone(1175, 0.4, { type: 'triangle', delay: 0.42, gain: 0.16 }); }
}
