import { GameSound } from '../../kit/sound';
import { HORN } from '../render/shunt';

/**
 * The Highway's own blips, on the shared ones (kit/sound.ts: the countdown, the click, win, lose and crash): a carrot
 * (higher with each combo step), a golden one, a power-up, the shield, a lane change and an overtake.
 */
export class HighwaySound extends GameSound {
  carrot(multiplier: number) {
    const base = 520 * Math.pow(1.122, Math.min(8, multiplier - 1) * 2);
    // two bites, the second one higher
    this.tone(base * 1.2, 0.05, { type: 'triangle', to: base * 0.8, gain: 0.14 });
    this.tone(base * 1.5, 0.08, { type: 'triangle', to: base * 1.12, delay: 0.06, gain: 0.155 });
  }
  golden() {
    [660, 880, 1320].forEach((f, i) => this.tone(f, 0.12, { type: 'triangle', delay: i * 0.06, gain: 0.16 }));
  }
  /** A soft swish: up for a lane up, down for a lane down. */
  lane(dir: -1 | 1) { this.tone(dir < 0 ? 420 : 520, 0.07, { type: 'sine', to: dir < 0 ? 560 : 400, gain: 0.07 }); }
  /** Past a car by a hair: a small breath let out, falling. */
  near() { this.tone(900, 0.13, { type: 'sine', to: 560, gain: 0.07, delay: 0.03 }); }
  /** Over a chalk daisy at the start: four notes, one up from the other. */
  daisy(i: number) { this.tone([523, 659, 784, 1047][i & 3]!, 0.14, { type: 'sine', gain: 0.09 }); }
  /** The crash, and after it the other driver's horn: two short toots (render/shunt.ts). */
  override crash() { super.crash(); for (const delay of HORN) { this.tone(415, 0.11, { type: 'square', delay, gain: 0.05 }); this.tone(523, 0.11, { type: 'square', delay, gain: 0.035 }); } }
  /** The car's own little horn, when it is tapped. */
  honk() { for (const delay of [0, 0.13]) { this.tone(440, 0.09, { type: 'triangle', delay, gain: 0.08 }); this.tone(554, 0.09, { type: 'triangle', delay, gain: 0.06 }); } }
  /** The siren comes on: two soft notes in turn, three times, nothing shrill. */
  siren() { for (let i = 0; i < 6; i++) this.tone(i % 2 ? 494 : 659, 0.2, { type: 'triangle', delay: 0.1 + i * 0.21, gain: 0.075 }); }
  /** A car makes way: one small friendly toot. */
  way() { this.tone(392, 0.08, { type: 'triangle', gain: 0.055 }); this.tone(494, 0.08, { type: 'triangle', gain: 0.04 }); }
  /** The carrot truck: a little tune on its horn. */
  visit() { [523, 659, 523, 784].forEach((f, i) => this.tone(f, i === 3 ? 0.24 : 0.1, { type: 'triangle', delay: i * 0.14, gain: 0.12 })); }
  pass() { this.tone(980, 0.05, { type: 'sine', gain: 0.045 }); }
}
