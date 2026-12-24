import { GameSound } from '../../kit/sound';

/**
 * The Highway's own blips, on the shared ones (kit/sound.ts: the countdown, the click, win, lose and crash): a carrot
 * (higher with each combo step), a golden one, a power-up, the shield, a lane change and an overtake.
 */
export class HighwaySound extends GameSound {
  carrot(multiplier: number) {
    const base = 520 * Math.pow(1.122, Math.min(8, multiplier - 1) * 2);
    this.tone(base, 0.09, { type: 'triangle', to: base * 1.5, gain: 0.18 });
    // the crunch under it
    this.tone(base * 0.42, 0.035, { type: 'sawtooth', to: base * 0.25, gain: 0.05 });
  }
  golden() {
    [660, 880, 1320].forEach((f, i) => this.tone(f, 0.12, { type: 'triangle', delay: i * 0.06, gain: 0.16 }));
  }
  power() {
    [440, 660, 990].forEach((f, i) => this.tone(f, 0.11, { type: 'square', delay: i * 0.05, gain: 0.07 }));
  }
  shield() { this.tone(900, 0.25, { type: 'triangle', to: 300, gain: 0.18 }); this.tone(1400, 0.15, { type: 'sine', to: 600, gain: 0.08 }); }
  /** A soft swish: up for a lane up, down for a lane down. */
  lane(dir: -1 | 1) { this.tone(dir < 0 ? 420 : 520, 0.07, { type: 'sine', to: dir < 0 ? 560 : 400, gain: 0.07 }); }
  pass() { this.tone(980, 0.05, { type: 'sine', gain: 0.045 }); }
}
