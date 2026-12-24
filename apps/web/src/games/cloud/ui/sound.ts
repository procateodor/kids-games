import { GameSound } from '../../kit/sound';

/**
 * The Little Cloud's own blips, on the shared ones (kit/sound.ts: the countdown, the click, win, lose and crash): a raindrop
 * (higher with each combo step), a golden one, a power-up, the shield, a puff, a tree passed and the grass.
 */
export class CloudSound extends GameSound {
  drop(multiplier: number) {
    const base = 520 * Math.pow(1.122, Math.min(8, multiplier - 1) * 2);
    this.tone(base * 1.1, 0.07, { type: 'sine', to: base * 1.9, gain: 0.2 });
    // the ring it leaves in the water
    this.tone(base * 2.2, 0.12, { type: 'sine', to: base * 2, delay: 0.06, gain: 0.05 });
  }
  golden() {
    [660, 880, 1320].forEach((f, i) => this.tone(f, 0.12, { type: 'triangle', delay: i * 0.06, gain: 0.16 }));
  }
  power() {
    [440, 660, 990].forEach((f, i) => this.tone(f, 0.11, { type: 'square', delay: i * 0.05, gain: 0.07 }));
  }
  shield() { this.tone(900, 0.25, { type: 'triangle', to: 300, gain: 0.18 }); this.tone(1400, 0.15, { type: 'sine', to: 600, gain: 0.08 }); }
  /** A puff: a soft breath, upwards. */
  puff() { this.tone(360, 0.07, { type: 'sine', to: 560, gain: 0.06 }); }
  /** Past a tree. */
  gate() { this.tone(980, 0.05, { type: 'sine', gain: 0.045 }); }
  /** On the grass. */
  grass() { this.tone(170, 0.08, { type: 'triangle', to: 120, gain: 0.1 }); }
}
