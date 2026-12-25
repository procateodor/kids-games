import { GameSound } from '../../kit/sound';

/**
 * Splash Trail's own blips, on the shared ones (kit/sound.ts): a soft hiss for the sprayer, a plip for a drop that
 * lands, a giggle for a washed Mudling, a low plop for mud, a rising chime for a skill.
 */
export class SplashSound extends GameSound {
  private lastSpray = -1e9;
  private lastHit = -1e9;
  /** The sprayer: very quiet, and not more than a few times a second, however fast it sprays. */
  spray() {
    const now = performance.now();
    if (now - this.lastSpray < 260) return;
    this.lastSpray = now;
    this.tone(1400, 0.04, { type: 'sine', to: 900, gain: 0.02 });
  }
  hit(blocked: boolean) {
    const now = performance.now();
    if (now - this.lastHit < 90) return;
    this.lastHit = now;
    this.tone(blocked ? 260 : 980, 0.03, { type: blocked ? 'square' : 'sine', to: blocked ? 220 : 1320, gain: blocked ? 0.03 : 0.045 });
  }
  giggle(big: boolean) {
    const f = big ? 523 : 784;
    [0, 4, 7, 12].forEach((n, i) => this.tone(f * Math.pow(2, n / 12), 0.06, { type: 'triangle', delay: i * 0.05, gain: 0.12 }));
  }
  tell() { this.tone(620, 0.09, { type: 'sine', to: 440, gain: 0.07 }); }
  /** (high enough for a phone's loudspeaker, which gives nothing back under about 200 Hz) */
  plop() { this.tone(330, 0.1, { type: 'sine', to: 190, gain: 0.09 }); }
  splat() { this.tone(420, 0.2, { type: 'sine', to: 140, gain: 0.2 }); }
  pop() { this.tone(900, 0.07, { type: 'sine', to: 1500, gain: 0.14 }); }
  drop() { this.tone(1175, 0.05, { type: 'sine', to: 1568, gain: 0.07 }); }
  gift() { [523, 784, 1047].forEach((f, i) => this.tone(f, 0.1, { type: 'triangle', delay: i * 0.05, gain: 0.14 })); }
  gate() { [392, 523, 659].forEach((f, i) => this.tone(f, 0.12, { type: 'triangle', delay: i * 0.07, gain: 0.14 })); }
  offer() { [659, 784].forEach((f, i) => this.tone(f, 0.12, { type: 'sine', delay: i * 0.09, gain: 0.12 })); }
  skill() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.1, { type: 'triangle', delay: i * 0.06, gain: 0.15 })); }
  warn() { this.tone(494, 0.09, { type: 'triangle', gain: 0.1 }); this.tone(494, 0.09, { type: 'triangle', gain: 0.1, delay: 0.16 }); }
  /** Something went by a finger's breadth away: a breath of air. */
  whoosh() { this.tone(620, 0.13, { type: 'sine', to: 1180, gain: 0.06 }); }
  bossGone() { [392, 523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, 0.16, { type: 'triangle', delay: i * 0.09, gain: 0.16 })); }
  /** Something new for the child (a friend, a piece of gear, a look): a small bright run of bells, once the winning tune has had its say. */
  fresh() { [1047, 1319, 1568, 2093].forEach((f, i) => this.tone(f, 0.2, { type: 'sine', delay: 0.62 + i * 0.09, gain: 0.12 })); }
}
