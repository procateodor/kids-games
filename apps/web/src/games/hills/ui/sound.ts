import { GameSound } from '../../kit/sound';

/**
 * The Hills' own blips, on the shared ones (kit/sound.ts: the countdown, the click, win, lose and crash): an acorn
 * (higher with each combo step), a power-up, the shield, a knock on the land, a jump that landed, the tail on the road and the engine's hum.
 */
export class HillsSound extends GameSound {
  acorn(multiplier: number) {
    const base = 560 * Math.pow(1.122, Math.min(8, multiplier - 1) * 2);
    // a nut's „tok”, and its ring
    this.tone(base * 1.7, 0.035, { type: 'sine', to: base, gain: 0.12 });
    this.tone(base * 1.2, 0.09, { type: 'triangle', delay: 0.03, gain: 0.145 });
  }
  /** A dull knock, louder the harder it was. */
  thud(speed: number) { this.tone(130, 0.12, { type: 'triangle', to: 60, gain: Math.min(0.2, 0.05 + speed * 0.02) }); this.tap(Math.min(0.09, 0.02 + speed * 0.01)); }
  jump() { [660, 880].forEach((f, i) => this.tone(f, 0.1, { type: 'triangle', delay: i * 0.06, gain: 0.14 })); }
  /** Up on its tail: the scrape of it on the road, rising as a question does. */
  rear() { this.tone(240, 0.26, { type: 'sawtooth', to: 430, gain: 0.045 }); this.tone(620, 0.2, { type: 'sine', to: 880, delay: 0.05, gain: 0.07 }); }
  /** Down on its wheels again: a small breath let out, falling. */
  near() { this.tone(900, 0.13, { type: 'sine', to: 560, gain: 0.07, delay: 0.03 }); }
  /** One beat of the engine's hum (the game repeats it while the gas is held): higher the faster the car goes. */
  engine(speed: number) { const f = 62 + Math.min(9, Math.abs(speed)) * 9; this.tone(f, 0.11, { type: 'sawtooth', to: f * 0.92, gain: 0.03 }); }
}
