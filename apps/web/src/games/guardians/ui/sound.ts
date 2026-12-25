import { GameSound } from '../../kit/sound';

/**
 * Sky Guardians' own blips, on the shared ones (kit/sound.ts): a soft tick for the beam, a giggle that climbs a
 * pentatonic scale with the combo, a raindrop, a gift, a bubble popping, the sun flash, a big cloud's laugh.
 */
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];

export class GuardiansSound extends GameSound {
  private lastFire = -1e9;
  /** The beam: very quiet, and not more than a few times a second, however fast it fires. */
  fire() {
    const now = performance.now();
    if (now - this.lastFire < 240) return;
    this.lastFire = now;
    this.tone(880, 0.03, { type: 'sine', to: 1100, gain: 0.025 });
  }
  giggle(combo: number) {
    const f = 440 * Math.pow(2, SCALE[Math.min(SCALE.length - 1, Math.max(0, combo - 1))]! / 12);
    this.tone(f, 0.07, { type: 'triangle', to: f * 1.2, gain: 0.16 });
    this.tone(f * 1.5, 0.07, { type: 'triangle', to: f * 1.8, gain: 0.12, delay: 0.06 });
  }
  block() { this.tone(300, 0.04, { type: 'square', to: 240, gain: 0.05 }); }
  drop() { this.tone(1175, 0.06, { type: 'sine', to: 1568, gain: 0.1 }); }
  gift() { [523, 784, 1047].forEach((f, i) => this.tone(f, 0.1, { type: 'triangle', delay: i * 0.05, gain: 0.14 })); }
  beam() { [392, 587, 784, 1175].forEach((f, i) => this.tone(f, 0.09, { type: 'square', delay: i * 0.045, gain: 0.07 })); }
  bump() { this.tone(520, 0.16, { type: 'sine', to: 180, gain: 0.18 }); }
  flash() { this.tone(330, 0.4, { type: 'triangle', to: 1320, gain: 0.16 }); }
  charged() { [784, 1175].forEach((f, i) => this.tone(f, 0.12, { type: 'sine', delay: i * 0.09, gain: 0.14 })); }
  tell() { this.tone(660, 0.1, { type: 'sine', to: 440, gain: 0.08 }); }
  warn() { this.tone(494, 0.09, { type: 'triangle', gain: 0.1 }); this.tone(494, 0.09, { type: 'triangle', gain: 0.1, delay: 0.16 }); }
  wave() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.13, { type: 'triangle', delay: i * 0.08, gain: 0.15 })); }
  laugh() { [660, 784, 660, 784].forEach((f, i) => this.tone(f, 0.07, { type: 'triangle', delay: i * 0.08, gain: 0.12 })); }
  /** Something went by a finger's breadth away: a breath of air. */
  whoosh() { this.tone(620, 0.13, { type: 'sine', to: 1180, gain: 0.06 }); }
  bossDown() { [392, 523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, 0.16, { type: 'triangle', delay: i * 0.09, gain: 0.16 })); }
  /** Something new for the child (a friend, a piece of gear, a look): a small bright run of bells, once the winning tune has had its say. */
  fresh() { [1047, 1319, 1568, 2093].forEach((f, i) => this.tone(f, 0.2, { type: 'sine', delay: 0.62 + i * 0.09, gain: 0.12 })); }
}
