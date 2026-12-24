import { GameSound } from '../../kit/sound';

/**
 * The Jet Car's own blips, on the shared ones (kit/sound.ts: the countdown, the click, win, lose and crash): a strawberry
 * (higher with each combo step), a golden one, a power-up, the shield, a thruster lighting, a gate and a kerb.
 */
export class JetSound extends GameSound {
  berry(multiplier: number) {
    const base = 520 * Math.pow(1.122, Math.min(8, multiplier - 1) * 2);
    this.tone(base, 0.07, { type: 'triangle', to: base * 1.26, gain: 0.18 });
    // a second, softer note close behind: a berry's pop
    this.tone(base * 1.5, 0.08, { type: 'sine', delay: 0.045, gain: 0.09 });
  }
  golden() {
    [660, 880, 1320].forEach((f, i) => this.tone(f, 0.12, { type: 'triangle', delay: i * 0.06, gain: 0.16 }));
  }
  power() {
    [440, 660, 990].forEach((f, i) => this.tone(f, 0.11, { type: 'square', delay: i * 0.05, gain: 0.07 }));
  }
  shield() { this.tone(900, 0.25, { type: 'triangle', to: 300, gain: 0.18 }); this.tone(1400, 0.15, { type: 'sine', to: 600, gain: 0.08 }); }
  /** A thruster lighting: a short rising puff, lower for the left one. */
  thrust(side: 'left' | 'right' | 'both') { const f = side === 'left' ? 300 : side === 'right' ? 380 : 340; this.tone(f, 0.08, { type: 'sawtooth', to: f * 1.5, gain: 0.035 }); }
  /** Through a gate. */
  gate() { this.tone(980, 0.05, { type: 'sine', gain: 0.045 }); }
  /** Against a kerb. */
  kerb() { this.tone(180, 0.09, { type: 'triangle', to: 110, gain: 0.12 }); }
}
