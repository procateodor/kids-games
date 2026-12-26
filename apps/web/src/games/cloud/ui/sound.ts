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
  /** It begins to rain: a patter, and a soft low note under it. */
  rain() { [1100, 820, 980, 740, 900].forEach((f, i) => this.tone(f, 0.05, { type: 'sine', to: f * 0.7, delay: i * 0.07, gain: 0.07 })); this.tone(262, 0.5, { type: 'sine', to: 330, gain: 0.07 }); }
  /** A flower comes up: a small note, higher for a bigger one. */
  flower(size: number) { const f = [587, 784, 988][size]!; this.tone(f, 0.11, { type: 'sine', to: f * 1.06, gain: 0.04 + size * 0.02 }); }
  /** Swallows: a chatter of quick high chirps. */
  swallows() { [2100, 2500, 2250, 2700, 2400].forEach((f, i) => this.tone(f, 0.05, { type: 'sine', to: f * 1.2, delay: i * 0.09 + (i > 2 ? 0.08 : 0), gain: 0.045 })); }
  /** A puff: a soft breath, upwards. */
  puff() { this.tone(360, 0.07, { type: 'sine', to: 560, gain: 0.06 }); }
  /** Past a tree. */
  gate() { this.tone(980, 0.05, { type: 'sine', gain: 0.045 }); }
  /** Past something by a hair: a small breath let out, falling. */
  near() { this.tone(900, 0.13, { type: 'sine', to: 560, gain: 0.07, delay: 0.03 }); }
  /** Down on the grass after a knock: a soft, round thump, and his beanie after it. */
  sit() { this.tone(190, 0.16, { type: 'sine', to: 82, gain: 0.2 }); this.tap(0.07); this.tone(620, 0.07, { type: 'sine', to: 760, gain: 0.06, delay: 0.16 }); }
  /** On the grass. */
  grass() { this.tone(170, 0.08, { type: 'triangle', to: 120, gain: 0.1 }); this.tap(0.05); }
}
