import { GameSound } from '../../kit/sound';

/**
 * The Tower's own blips, on the shared ones (kit/sound.ts): a plank let go, a plank landing (the saw's short rasp when
 * something was cut), the bell of a perfect drop (a note higher with each one in a row, up a pentatonic scale), a
 * star, a gift opening, a plank that missed, the rope catching one, the tower's top sliding off, a gust, a landing.
 */
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];

export class StackSound extends GameSound {
  let() { this.tone(420, 0.06, { type: 'sine', to: 300, gain: 0.07 }); }
  land(cut: boolean) {
    this.tone(170, 0.09, { type: 'triangle', to: 120, gain: 0.19 });
    this.tap(0.08);
    if (cut) this.tone(900, 0.07, { type: 'sawtooth', to: 500, gain: 0.04, delay: 0.02 });
  }
  perfect(streak: number) {
    const f = 523 * Math.pow(2, SCALE[Math.min(SCALE.length - 1, Math.max(0, streak - 1))]! / 12);
    this.tone(f, 0.22, { type: 'triangle', gain: 0.18 });
    // the ring over it, left out where it would be shrill
    if (f < 1350) this.tone(f * 2, 0.3, { type: 'sine', gain: 0.07, delay: 0.03 });
  }
  grow() { this.tone(392, 0.16, { type: 'sine', to: 784, gain: 0.1, delay: 0.08 }); }
  star() { [988, 1319, 1568].forEach((f, i) => this.tone(f, 0.1, { type: 'triangle', delay: 0.05 + i * 0.07, gain: 0.14 })); }
  /** The horseshoe: a wobbling hum that climbs. */
  magnet() { [330, 392, 494].forEach((f, i) => { this.tone(f, 0.16, { type: 'triangle', to: f * 1.12, delay: 0.05 + i * 0.11, gain: 0.13 }); this.tone(f * 1.5, 0.12, { type: 'sine', to: f * 1.4, delay: 0.1 + i * 0.11, gain: 0.06 }); }); }
  /** The shower of stars: small bells coming down. */
  feast() { [2093, 1760, 1568, 1319, 1175, 1047].forEach((f, i) => this.tone(f, 0.2, { type: 'sine', delay: 0.35 + i * 0.09, gain: 0.08 })); }
  gift() { [440, 554, 659, 880].forEach((f, i) => this.tone(f, 0.12, { type: 'triangle', delay: i * 0.06, gain: 0.13 })); }
  fresh() { [330, 440].forEach((f, i) => this.tone(f, 0.12, { type: 'sine', delay: i * 0.09, gain: 0.12 })); }
  miss() { this.tone(360, 0.34, { type: 'sine', to: 130, gain: 0.16 }); }
  caught() { this.tone(300, 0.2, { type: 'triangle', to: 600, gain: 0.14 }); }
  topple() { [262, 220, 175].forEach((f, i) => this.tone(f, 0.16, { type: 'triangle', to: f * 0.8, delay: 0.3 + i * 0.1, gain: 0.12 })); }
  wobble() { this.tone(200, 0.3, { type: 'sine', to: 240, gain: 0.08 }); }
  gust(blowing: boolean) { this.tone(blowing ? 280 : 500, blowing ? 0.5 : 0.09, { type: 'sine', to: blowing ? 520 : 640, gain: blowing ? 0.06 : 0.07 }); }
  marker() { this.tone(784, 0.1, { type: 'sine', gain: 0.08, delay: 0.1 }); }
  landing() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.14, { type: 'triangle', delay: 0.1 + i * 0.08, gain: 0.15 })); }
}
