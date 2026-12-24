import { GameSound } from '../../kit/sound';

/**
 * The Wall's own blips, on the shared ones (kit/sound.ts): a block (a note higher with each one broken in a row, up
 * a pentatonic scale, so a long combo is a little tune), a knock on a tough block or a stone, the paddle, the field's
 * side, a coin, a gift, the net, a ball lost and a wall down.
 */
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];

export class BricksSound extends GameSound {
  brick(combo: number) {
    const f = 392 * Math.pow(2, SCALE[Math.min(SCALE.length - 1, Math.max(0, combo - 1))]! / 12);
    this.tone(f, 0.09, { type: 'triangle', to: f * 1.25, gain: 0.2 });
  }
  knock() { this.tone(240, 0.06, { type: 'square', to: 180, gain: 0.07 }); }
  stone() { this.tone(150, 0.07, { type: 'square', to: 110, gain: 0.08 }); }
  paddle() { this.tone(300, 0.07, { type: 'sine', to: 420, gain: 0.16 }); }
  side() { this.tone(520, 0.04, { type: 'sine', gain: 0.05 }); }
  serve() { this.tone(360, 0.1, { type: 'sine', to: 620, gain: 0.12 }); }
  coin() { [988, 1319].forEach((f, i) => this.tone(f, 0.1, { type: 'triangle', delay: i * 0.07, gain: 0.16 })); }
  gift() { [440, 660, 990].forEach((f, i) => this.tone(f, 0.11, { type: 'square', delay: i * 0.05, gain: 0.07 })); }
  net() { this.tone(700, 0.2, { type: 'triangle', to: 1100, gain: 0.14 }); }
  /** Balloons take the wall back up. */
  lift() { [330, 440, 587, 784].forEach((f, i) => this.tone(f, 0.18, { type: 'sine', to: f * 1.18, delay: i * 0.1, gain: 0.13 })); }
  drop() { this.tone(330, 0.3, { type: 'sine', to: 120, gain: 0.18 }); }
  wave() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.14, { type: 'triangle', delay: i * 0.08, gain: 0.16 })); }
  sink() { this.tone(140, 0.12, { type: 'sine', to: 100, gain: 0.12 }); this.tap(0.07); }
  /** The record falls in the middle of a run: three short notes and a long high one, as a trumpet would. */
  record() { [784, 784, 784].forEach((f, i) => this.tone(f, 0.08, { type: 'triangle', delay: 0.06 + i * 0.11, gain: 0.14 })); this.tone(1175, 0.4, { type: 'triangle', delay: 0.42, gain: 0.16 }); }
}
