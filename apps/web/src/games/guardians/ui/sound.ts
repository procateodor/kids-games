import { GameSound } from '../../kit/sound';

/** Grumpy clouds and what cheers them up (D-265): wool, drops, wind, the sun. The beam itself, four times a second, is silent. The rest is the kit's. */
export class GuardiansSound extends GameSound {
  private giggled = -1e9;
  /** A cloud cheered up: wool, and a chuckle, a step up for each one more in a row. A whole sky cheered up by the sun is one of them: the sun has its own. */
  giggle(combo: number) {
    const now = performance.now();
    if (now - this.giggled < 50) return;
    this.giggled = now;
    this.cue('gain', (b) => { b.play('pof', { pitch: 1.5, strong: 0.4, long: 0.08 }); b.play('pipe', { combo, delay: 0.02, long: 0.055, strong: 0.55 }); b.play('pipe', { combo: combo + 1, delay: 0.085, long: 0.055, strong: 0.55 }); }, { strong: 0.3 });
  }
  /** Nothing doing here: a pillow patted. */
  block() { this.cue('soft', (b) => { b.play('pof', { pitch: 1.35, strong: 0.2, long: 0.04 }); b.play('cloth', { hz: 700, delay: 0.02, long: 0.09, gain: 1.2 }); }); }
  drop() { this.cue('gain', (b) => { b.play('splash', { pitch: 1.3, strong: 0, long: 0.03, gain: 0.8 }); b.play('drop', { pitch: 1.3, delay: 0.006, strong: 0.4 }); }); }
  /** A new beam: the light opens. */
  beam() { this.big(); this.cue('event', (b) => { b.play('power'); b.play('whoosh', { hz: 320, to: 2, delay: 0.16, long: 0.3, gain: 1.2 }); b.play('kalimba', { step: 2, delay: 0.3, strong: 0.5, gain: 1.5 }); b.play('kalimba', { step: 5, delay: 0.38, strong: 0.5, gain: 1.5 }); }, { strong: 0.6 }); }
  /** A big wet cloud in the face: „pfomf”, and three drops. */
  bump() { this.cue('bump', (b) => { b.play('pof', { pitch: 0.95, strong: 1, gain: 1.3 }); b.play('splash', { pitch: 0.9, strong: 0.2, long: 0.08, gain: 0.7 }); [0.14, 0.21, 0.3].forEach((delay, i) => b.play('drop', { pitch: [0.9, 1.15, 1][i], delay, strong: 0.2, gain: 0.5 - i * 0.1, long: 0.06 })); }, { strong: 0.6 }); }
  /** The sun comes out: one slow, warm swell. */
  flash() { this.big(); this.cue('event', (b) => { [-5, -2, 2, 5].forEach((step, i) => b.play('harp', { step, delay: i * 0.075, strong: 0.5 + i * 0.12 })); [0, 0.1, 0.2, 0.3].forEach((delay, i) => b.play('shaker', { delay, strong: 0.2 + i * 0.25 })); b.play('whoosh', { hz: 500, to: 2, long: 0.4, gain: 1.4 }); b.play('sparkle', { delay: 0.26, strong: 0.4 }); }, { strong: 1 }); }
  /** The sun flash is ready. */
  charged() { this.tune('kalimba', [3, 5], { every: 0.1, strong: 0.5, as: 'event' }); }
  /** A cloud is about to rain: a gurgle in it. */
  tell() { this.cue('call', (b) => { b.play('splash', { pitch: 0.65, strong: 0.1, long: 0.12, gain: 0.8 }); b.play('drop', { pitch: 0.65, strong: 0.4, long: 0.08 }); b.play('drop', { pitch: 0.8, delay: 0.09, strong: 0.4, gain: 0.8, long: 0.08 }); }, { strong: 0 }); }
  /** A big cloud comes, or changes its mood. */
  warn() { this.cue('call', (b) => { b.play('warn'); b.play('drum', { strong: 0.4, gain: 0.7 }); b.play('drum', { delay: 0.15, strong: 0.5, gain: 0.7 }); }); }
  /** The wind gets up. */
  wind() { this.cue('call', (b) => { b.play('whoosh', { hz: 520, to: 1.6, long: 0.56 }); b.play('whoosh', { hz: 900, to: 0.7, delay: 0.24, long: 0.36, gain: 0.7 }); }, { strong: 0.4 }); }
  /** The big cloud laughs, low and warm: now! */
  laugh() { this.cue('event', (b) => { b.play('pof', { strong: 0.6 }); [-2, -1, -2, -1].forEach((step, i) => b.play('pipe', { step, delay: 0.02 + i * 0.1, long: 0.075, strong: 0.6 - i * 0.05 })); }, { strong: 0.3 }); }
  /** It is cheered up: the last of its rain, and one wide chord. The win, when it follows, waits for it. */
  bossDown() { this.big(); this.cue('big', (b) => { b.play('rain', { long: 0.45, strong: 1 }); [0, 2, 3, 5, 7].forEach((step, i) => b.play('marimba', { step, delay: 0.3 + i * 0.028, strong: 0.65 })); }, { strong: 0.2 }); }
}
