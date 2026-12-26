import { GameSound } from '../../kit/sound';
import { CONE_DOWN } from '../render/spin';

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
  /** A thruster lighting: a short rising puff, lower for the left one. */
  thrust(side: 'left' | 'right' | 'both') { const f = side === 'left' ? 300 : side === 'right' ? 380 : 340; this.tone(f, 0.08, { type: 'sawtooth', to: f * 1.5, gain: 0.035 }); }
  /** All of it turns to jelly: a wobble that settles. */
  jelly() { [330, 392, 349, 415].forEach((f, i) => this.tone(f, 0.12, { type: 'sine', to: f * (i % 2 ? 0.86 : 1.16), delay: i * 0.09, gain: 0.12 })); }
  /** Through the jelly: a round, wet „boing”, higher with each combo step. */
  splash(multiplier: number) { const f = 210 * Math.pow(1.122, Math.min(8, multiplier - 1)); this.tone(f, 0.16, { type: 'sine', to: f * 2.1, gain: 0.2 }); this.tone(f * 3, 0.07, { type: 'triangle', to: f * 2, delay: 0.09, gain: 0.07 }); }
  /** The star road: a glitter up the scale; and each star of it, up a step for as long as none is missed. */
  starRoad() { [784, 988, 1175, 1568].forEach((f, i) => this.tone(f, 0.14, { type: 'sine', delay: i * 0.07, gain: 0.09 })); }
  star(multiplier: number) { const f = 880 * Math.pow(1.122, Math.min(8, multiplier - 1) * 1.5); this.tone(f, 0.08, { type: 'sine', gain: 0.1 }); }
  /** Through a gate. */
  gate() { this.tone(980, 0.05, { type: 'sine', gain: 0.045 }); }
  /** Past something by a hair: a small breath let out, falling. */
  near() { this.tone(900, 0.13, { type: 'sine', to: 560, gain: 0.07, delay: 0.03 }); }
  /** The crash, and after it the cone that flew: it comes down on the road and hops once more (render/spin.ts). */
  override crash() { super.crash(); CONE_DOWN.forEach((delay, i) => this.tone(640 - i * 110, 0.05, { type: 'triangle', to: 430, delay, gain: 0.1 - i * 0.04 })); }
  /** Against a kerb. */
  kerb() { this.tone(180, 0.09, { type: 'triangle', to: 110, gain: 0.12 }); this.tap(0.06); }
}
