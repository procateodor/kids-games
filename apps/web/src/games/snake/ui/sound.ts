import { GameSound } from '../../kit/sound';
import type { PowerKind } from '../engine/types';

/**
 * Snake's own blips, on the shared ones (kit/sound.ts, D-143: the countdown, the click, win, lose and crash): a bite,
 * a golden apple, a gem, poison, a power-up, the shield, a bump and a portal.
 */
export class SnakeSound extends GameSound {
  /** A bite: higher with each combo step. */
  eat(multiplier: number) {
    const base = 520 * Math.pow(1.122, Math.min(8, multiplier - 1) * 2);
    this.tone(base, 0.09, { type: 'triangle', to: base * 1.5, gain: 0.18 });
    // the bite's snap, just before it rings
    this.tone(base * 0.5, 0.03, { type: 'square', to: base * 0.3, gain: 0.035 });
  }
  golden() {
    [660, 880, 1320].forEach((f, i) => this.tone(f, 0.12, { type: 'triangle', delay: i * 0.06, gain: 0.16 }));
  }
  gem() {
    [988, 1319].forEach((f, i) => this.tone(f, 0.14, { type: 'sine', delay: i * 0.07, gain: 0.14 }));
  }
  /** Two round notes that sink: „bleah”, never a buzzer. */
  poison() { this.tone(415, 0.15, { type: 'triangle', to: 330, gain: 0.08 }); this.tone(294, 0.2, { type: 'triangle', to: 196, delay: 0.13, gain: 0.09 }); }
  /** A ring closed: a quick run round and up, and the light coming on. */
  ring() { [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, 0.12, { type: 'triangle', delay: i * 0.055, gain: 0.13 })); this.tone(1568, 0.4, { type: 'sine', delay: 0.3, gain: 0.06 }); }
  /** The apples' dance: two bars of a little round. */
  dance() { [392, 494, 587, 494, 392, 494, 587, 784].forEach((f, i) => { this.tone(f, 0.13, { type: 'triangle', delay: i * 0.13, gain: 0.11 }); if (i % 2 === 0) this.tone(196, 0.1, { type: 'sine', delay: i * 0.13, gain: 0.08 }); }); }
  override power(kind?: PowerKind) {
    super.power();
    if (kind === 'shrink') this.tone(700, 0.2, { type: 'sine', to: 350, delay: 0.16, gain: 0.05 });
  }
  bump() { this.tone(160, 0.07, { type: 'sine', to: 110, gain: 0.11 }); this.tap(0.06); }
  portal() { this.tone(300, 0.22, { type: 'sine', to: 1200, gain: 0.12 }); }
}
