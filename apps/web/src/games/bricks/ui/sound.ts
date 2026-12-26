import { GameSound } from '../../kit/sound';

/**
 * The Wall's own blips, on the shared ones (kit/sound.ts): a block (a note higher with each one broken in a row, up
 * a pentatonic scale, so a long combo is a little tune), a knock on a tough block or a stone, the paddle, the field's
 * side, a coin, a gift, the comet, the kite, the magpie, what floats in the air, the net, a ball lost and a wall down.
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
  /** The comet: a rush upwards with a bell at its end. */
  comet() { this.tone(220, 0.34, { type: 'sine', to: 1320, gain: 0.14 }); this.tone(330, 0.34, { type: 'triangle', to: 1980, delay: 0.05, gain: 0.05 }); this.tone(1568, 0.3, { type: 'sine', delay: 0.34, gain: 0.1 }); }
  /** What floats in the air, met by the ball, softer than any block: a soap bubble bursts, a seed whirls away, a firefly sings the note that is its own. */
  bubble(i: number) { this.tone(720 + i * 70, 0.05, { type: 'sine', to: 1500 + i * 120, gain: 0.07 }); }
  seed() { this.tone(980, 0.16, { type: 'sine', to: 620, gain: 0.025 }); }
  firefly(i: number) { const f = 784 * Math.pow(2, SCALE[i % 6]! / 12); this.tone(f, 0.34, { type: 'sine', gain: 0.07 }); this.tone(f * 2, 0.2, { type: 'sine', delay: 0.02, gain: 0.025 }); }
  /** The kite: the wind takes it up in two breaths, with a small flutter at the top. */
  kite() { this.tone(392, 0.3, { type: 'sine', to: 784, gain: 0.13 }); this.tone(523, 0.32, { type: 'triangle', to: 1047, delay: 0.16, gain: 0.08 }); [1319, 1175, 1319].forEach((f, i) => this.tone(f, 0.06, { type: 'sine', delay: 0.44 + i * 0.07, gain: 0.07 })); }
  /** The magpie calls as she comes, and laughs when her basket is touched. */
  magpie() { [1240, 1240, 1500].forEach((f, i) => this.tone(f, 0.07, { type: 'triangle', to: f * 0.82, delay: i * 0.1, gain: 0.07 })); }
  basket() { [880, 1109, 1319, 1760].forEach((f, i) => this.tone(f, 0.1, { type: 'triangle', delay: i * 0.05, gain: 0.13 })); }
  feast() { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => this.tone(f, 0.16, { type: 'triangle', delay: i * 0.09, gain: 0.15 })); }
  net() { this.tone(700, 0.2, { type: 'triangle', to: 1100, gain: 0.14 }); }
  /** Balloons take the wall back up. */
  lift() { [330, 440, 587, 784].forEach((f, i) => this.tone(f, 0.18, { type: 'sine', to: f * 1.18, delay: i * 0.1, gain: 0.13 })); }
  drop() { this.tone(330, 0.3, { type: 'sine', to: 120, gain: 0.18 }); }
  wave() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.14, { type: 'triangle', delay: i * 0.08, gain: 0.16 })); }
  sink() { this.tone(140, 0.12, { type: 'sine', to: 100, gain: 0.12 }); this.tap(0.07); }
}
