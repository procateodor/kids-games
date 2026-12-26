import { GameSound } from '../../kit/sound';

/**
 * The Rocket's own blips, on the shared ones (kit/sound.ts: the countdown, the click, win, lose and crash): a firefly
 * (higher with each combo step), a ring, a power-up, the shield, a knock, the landing and the thrusters' low hum.
 */
export class RocketSound extends GameSound {
  firefly(multiplier: number) {
    const base = 620 * Math.pow(1.122, Math.min(8, multiplier - 1) * 2);
    this.tone(base, 0.09, { type: 'sine', to: base * 1.4, gain: 0.18 });
  }
  ring() {
    [784, 1047, 1319].forEach((f, i) => this.tone(f, 0.12, { type: 'triangle', delay: i * 0.05, gain: 0.15 }));
  }
  /** The lantern is lit: a small strike, and a warm chord. */
  lantern() { this.tone(1500, 0.04, { type: 'triangle', to: 900, gain: 0.08 }); [330, 415, 494].forEach((f, i) => this.tone(f, 0.45, { type: 'sine', delay: 0.06 + i * 0.05, gain: 0.07 })); }
  /** A flower opens: two notes, the second above, higher with each combo step. */
  bloom(multiplier: number) { const f = 587 * Math.pow(1.122, Math.min(8, multiplier - 1) * 2); this.tone(f, 0.1, { type: 'triangle', gain: 0.12 }); this.tone(f * 1.5, 0.16, { type: 'sine', delay: 0.07, gain: 0.12 }); }
  /** Stars begin to fall: bells coming down the scale; one is caught. */
  starfall() { [1568, 1319, 1175, 988, 784].forEach((f, i) => this.tone(f, 0.22, { type: 'sine', delay: i * 0.1, gain: 0.08 })); }
  star() { [1047, 1568].forEach((f, i) => this.tone(f, 0.16, { type: 'triangle', delay: i * 0.06, gain: 0.13 })); }
  /** Past a burr by a hair: a small breath let out, falling. */
  near() { this.tone(900, 0.13, { type: 'sine', to: 560, gain: 0.07, delay: 0.03 }); }
  /** A dull knock, louder the harder it was. */
  bump(speed: number) { this.tone(150, 0.12, { type: 'triangle', to: 70, gain: Math.min(0.2, 0.06 + speed * 0.025) }); this.tap(Math.min(0.08, 0.03 + speed * 0.01)); }
  land(soft: boolean) { this.tone(soft ? 330 : 180, 0.16, { type: 'triangle', to: soft ? 440 : 90, gain: 0.14 }); if (!soft) this.tap(0.08); }
  /** One beat of the thrusters' hum (the game repeats it while they fire): lower and fuller with both. */
  thrust(both: boolean) { this.tone(both ? 74 : 92, 0.1, { type: 'triangle', to: both ? 62 : 80, gain: both ? 0.07 : 0.05 }); }
}
