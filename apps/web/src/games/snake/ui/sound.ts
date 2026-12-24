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
    [988, 1319].forEach((f, i) => this.tone(f, 0.14, { type: 'sine', delay: i * 0.07, gain: 0.18 }));
  }
  poison() { this.tone(300, 0.3, { type: 'sawtooth', to: 110, gain: 0.1 }); }
  power(kind: PowerKind) {
    const up = kind === 'shrink' ? [700, 500] : [440, 660, 990];
    up.forEach((f, i) => this.tone(f, 0.11, { type: 'square', delay: i * 0.05, gain: 0.07 }));
  }
  shield() { this.tone(900, 0.25, { type: 'triangle', to: 300, gain: 0.18 }); this.tone(1400, 0.15, { type: 'sine', to: 600, gain: 0.08 }); }
  bump() { this.tone(160, 0.07, { type: 'sine', to: 110, gain: 0.12 }); }
  portal() { this.tone(300, 0.22, { type: 'sine', to: 1200, gain: 0.12 }); }
}
