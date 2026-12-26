import { GameSound } from '../../kit/sound';

/**
 * The Dash's own blips, on the shared ones (kit/sound.ts: the countdown, the click, win, lose and crash): a thing
 * gathered (higher with each step of the combo), a golden one, a power-up, the shield, a jump, a landing, a slide, a
 * change of lane, a puddle and a stumble.
 */
export class RunnerSound extends GameSound {
  item(multiplier: number) {
    const base = 520 * Math.pow(1.122, Math.min(8, multiplier - 1) * 2);
    // two quick steps up
    this.tone(base, 0.05, { type: 'triangle', gain: 0.12 });
    this.tone(base * 1.335, 0.08, { type: 'triangle', delay: 0.045, gain: 0.13 });
  }
  golden() {
    [660, 880, 1320].forEach((f, i) => this.tone(f, 0.12, { type: 'triangle', delay: i * 0.06, gain: 0.16 }));
  }
  /** Up, with a little spring. */
  jump() { this.tone(300, 0.12, { type: 'sine', to: 620, gain: 0.08 }); }
  land() { this.tone(150, 0.06, { type: 'triangle', to: 100, gain: 0.065 }); this.tap(0.025); }
  /** A short brush along the ground. */
  slide() { this.tone(240, 0.16, { type: 'sawtooth', to: 140, gain: 0.03 }); }
  lane() { this.tone(520, 0.04, { type: 'sine', gain: 0.05 }); }
  splash() { this.tone(420, 0.16, { type: 'sine', to: 160, gain: 0.1 }); this.tone(900, 0.08, { type: 'triangle', to: 500, gain: 0.04, delay: 0.03 }); }
  /** Past something by a hair: a small breath let out, falling. */
  near() { this.tone(900, 0.13, { type: 'sine', to: 560, gain: 0.07, delay: 0.03 }); }
  /** Through a dandelion at the start: a puff, a step up from the last. */
  clock(i: number) { this.tone([523, 587, 659, 784, 880, 1047][i % 6]!, 0.14, { type: 'sine', gain: 0.075 }); }
  /** Up under the kite: a breath of wind that climbs, and lets go. */
  kite() { this.tone(330, 0.5, { type: 'sine', to: 990, gain: 0.1 }); [659, 784, 988].forEach((f, i) => this.tone(f, 0.16, { type: 'triangle', delay: 0.22 + i * 0.09, gain: 0.08 })); }
  /** A feast begins: a small dance tune. */
  feast() { [523, 659, 784, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.12, { type: 'triangle', delay: i * 0.11, gain: 0.11 })); }
  /** A bump that is not the end. */
  stumble() { this.tone(260, 0.2, { type: 'triangle', to: 120, gain: 0.095 }); this.tap(0.05); }
}
