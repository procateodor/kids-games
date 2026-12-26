import { GameSound } from '../../kit/sound';

/**
 * The Moles' own blips, on the shared ones (kit/sound.ts): a giggle for a tickled mole (two quick notes, a step higher
 * with each one tickled in a row, up a pentatonic scale, so a long combo is a little tune), the soil stirring, a pop as
 * something comes out, the pot knocked off, a soft "oops" for a friend, a carrot gone, a gift, a carrot grown back.
 */
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];

export class MolesSound extends GameSound {
  tickle(combo: number, gold = false) {
    const f = 440 * Math.pow(2, SCALE[Math.min(SCALE.length - 1, Math.max(0, combo - 1))]! / 12);
    this.tone(f, 0.07, { type: 'triangle', to: f * 1.2, gain: 0.2 });
    this.tone(f * 1.5, 0.08, { type: 'triangle', to: f * 1.34, delay: 0.07, gain: 0.16 });
    if (gold) this.tone(Math.min(2349, f * 2), 0.16, { type: 'sine', delay: 0.14, gain: 0.14 });
  }
  stir() { this.tone(360, 0.08, { type: 'triangle', to: 470, gain: 0.045 }); }
  pop() { this.tone(300, 0.07, { type: 'sine', to: 520, gain: 0.1 }); }
  wave() { this.tone(520, 0.1, { type: 'sine', to: 700, gain: 0.08 }); this.tone(700, 0.1, { type: 'sine', to: 520, delay: 0.11, gain: 0.08 }); }
  pot() { this.tone(900, 0.06, { type: 'square', to: 600, gain: 0.07 }); this.tone(1400, 0.12, { type: 'triangle', delay: 0.04, gain: 0.08 }); }
  yawn() { this.tone(500, 0.22, { type: 'sine', to: 300, gain: 0.14 }); }
  oops() { this.tone(360, 0.14, { type: 'sine', to: 300, gain: 0.16 }); this.tone(280, 0.2, { type: 'sine', to: 230, delay: 0.14, gain: 0.14 }); }
  miss() { this.tone(170, 0.06, { type: 'triangle', to: 130, gain: 0.075 }); this.tap(0.035); }
  stolen() { this.tone(420, 0.3, { type: 'sine', to: 150, gain: 0.17 }); }
  saved() { this.tone(600, 0.16, { type: 'triangle', to: 900, gain: 0.14 }); }
  gift() { [440, 660, 990].forEach((f, i) => this.tone(f, 0.11, { type: 'square', delay: i * 0.05, gain: 0.07 })); }
  /** The big feather's swish. */
  brush() { this.tone(700, 0.16, { type: 'sine', to: 1250, gain: 0.05 }); this.tone(1250, 0.2, { type: 'sine', to: 620, delay: 0.14, gain: 0.045 }); }
  /** The parade: a few steps of a little march. */
  parade() { [523, 523, 659, 523, 784].forEach((f, i) => this.tone(f, i === 4 ? 0.26 : 0.09, { type: 'triangle', delay: [0, 0.14, 0.28, 0.42, 0.56][i]!, gain: 0.13 })); }
  grown() { [659, 880].forEach((f, i) => this.tone(f, 0.12, { type: 'triangle', delay: i * 0.08, gain: 0.15 })); }
  next() { [523, 659, 784].forEach((f, i) => this.tone(f, 0.12, { type: 'triangle', delay: i * 0.07, gain: 0.13 })); }
  /** More time: a clock wound back, tick by tick, and its bell. */
  more() { [392, 440, 494, 587].forEach((f, i) => this.tone(f, 0.05, { type: 'triangle', delay: i * 0.09, gain: 0.12 })); this.tone(1175, 0.35, { type: 'sine', delay: 0.4, gain: 0.14 }); }
  goal() { [784, 1047].forEach((f, i) => this.tone(f, 0.16, { type: 'triangle', delay: i * 0.09, gain: 0.16 })); }
}
