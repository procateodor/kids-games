import { GameSound } from '../../kit/sound';

/**
 * The Tower's own sounds, on the band every game shares (kit/sound.ts): a joiner's yard. Planks, rope, a saw and the wind;
 * bars for a plank laid exactly, bells for the stars.
 */
export class StackSound extends GameSound {
  /** A plank let go: the clip opens, next to nothing (sixty a minute, each a tenth of a second before the plank lands, and that is what answers the tap). */
  let() { this.cue('hum', (b) => b.play('clack', { pitch: 0.85, strong: 0.3, long: 0.03 }), { strong: -1 }); }
  /** Plank on plank, a little higher with every floor of ten; `cut`: then one stroke of the saw, and the piece that falls in the grass. */
  land(cut: boolean, floor = 0) {
    this.cue('touch', (b) => {
      const pitch = 0.74 + 0.022 * (floor % 10);
      b.play('step', { pitch: 0.9, strong: 0.6, gain: 1.6 }); b.play('knock', { pitch, strong: 0.7, gain: 1.2, long: 0.09 }); b.play('knock', { pitch: pitch * 1.9, strong: 0.3, gain: 0.45, delay: 0.003, long: 0.05 });
      if (cut) { b.play('gravel', { hz: 1500, delay: 0.05, long: 0.08, strong: 1, gain: 1.5 }); b.play('step', { delay: 0.35, pitch: 0.8, strong: 0.3, gain: 0.6 }); }
    }, { strong: 0.5 });
  }
  /** Exactly on top: the knock, clean, and its bar in octaves, a step higher with each in a row. */
  perfect(streak: number) {
    this.cue('gain', (b) => {
      b.play('step', { pitch: 0.9, strong: 0.7, gain: 6 }); b.play('knock', { pitch: 0.95, strong: 0.7, long: 0.08 });
      b.play('marimba', { combo: streak, delay: 0.014, strong: 0.55, long: 0.09 }); b.play('marimba', { combo: streak, pitch: 0.5, delay: 0.014, strong: 0.35, gain: 0.12, long: 0.09 });
    }, { strong: Math.min(0.65, 0.2 + 0.06 * streak) });
  }
  /** The plank grows back: wood that stretches. */
  grow() { this.cue('event', (b) => { b.play('creak', { hz: 520, to: 1.7, long: 0.22, strong: 0.7 }); b.play('knock', { delay: 0.23, pitch: 1.3, strong: 0.4, gain: 0.8 }); }, { strong: 0.2, delay: 0.14 }); }
  /** A star on the tower. */
  star() { this.cue('gain', (b) => { b.play('shaker', { pitch: 0.7, strong: 0.3, gain: 0.7 }); b.play('bell', { step: 7, delay: 0.014, strong: 0.4, long: 0.12 }); b.play('bell', { step: 8, delay: 0.09, strong: 0.45, long: 0.09 }); }, { strong: 0.4, delay: 0.03 }); }
  /** The shower of stars: small bells coming down, no two showers alike. */
  feast() { this.cue('event', (b) => { b.play('shaker', { pitch: 0.7, strong: 0.4 }); [8, 7, 6, 5, 4].forEach((step, i) => b.play('bell', { step, delay: i * 0.1, strong: 0.35, gain: 1 - 0.08 * i, long: 0.2 })); b.play('sparkle', { delay: 0.05, gain: 0.5 }); }, { strong: 0.3, delay: 0.3 }); }
  /** A gift opens: string, paper, and what was in it. */
  gift() { this.cue('event', (b) => { b.play('crack', { pitch: 1.2, strong: 0.2, gain: 0.5, long: 0.04 }); b.play('rustle', { hz: 550, delay: 0.02, long: 0.14, strong: 0.5, gain: 0.45 }); b.play('power', { delay: 0.16 }); }, { strong: 0.2 }); }
  /** A new, wider plank is laid on the bench. */
  plank() { this.cue('event', (b) => { b.play('knock', { pitch: 0.7, strong: 0.6 }); b.play('knock', { pitch: 0.8, delay: 0.09, strong: 0.4, gain: 0.7 }); b.tune('marimba', [0, 2], { delay: 0.17, every: 0.11, strong: 0.5 }); }, { strong: 0.3 }); }
  /** A plank misses: it brushes the edge, and falls in the grass far below, `falls` seconds later. */
  miss(falls = 0.4) {
    this.cue('bump', (b) => {
      b.play('knock', { pitch: 0.85, strong: 0.35, gain: 0.7 }); b.play('cloth', { hz: 900, to: 0.7, long: 0.12, gain: 1.2 });
      b.play('thud', { delay: falls, pitch: 1.5, strong: 0.7 }); b.play('knock', { delay: falls + 0.004, pitch: 0.62, strong: 0.5 }); b.play('knock', { delay: falls + 0.15, pitch: 0.75, strong: 0.25, gain: 0.5 });
    }, { strong: 0.4 });
  }
  /** The rope catches it: it tightens, and all is well. */
  caught() { this.cue('event', (b) => { b.play('creak', { hz: 560, to: 1.4, long: 0.16, strong: 0.7, gain: 1.2 }); b.play('drum', { delay: 0.15, pitch: 1.5, strong: 0.5 }); b.tune('kalimba', [3, 2], { delay: 0.2, every: 0.13, strong: 0.5 }); }, { strong: 0.3 }); }
  /** The top slides off: it leans, with a slow creak, and `n` planks tumble down in the grass, `falls` seconds after they went. */
  topple(n = 3, falls = 0.3) {
    this.cue('bump', (b) => {
      b.play('creak', { hz: 430, to: 1.25, long: 0.3, strong: 0.3, gain: 1.6 });
      const many = Math.min(5, Math.max(3, n));
      for (let i = 0; i < many; i++) { const delay = 0.36 + falls + i * 0.075 + 0.015 * (i % 2); b.play('knock', { delay, pitch: [0.62, 0.8, 0.7, 0.95, 0.85][i], strong: 0.6 - 0.08 * i, gain: 1 - 0.13 * i }); b.play('thud', { delay, pitch: 1.4 + 0.12 * i, strong: 0.5, gain: 0.8 - 0.13 * i }); }
    }, { strong: 0.6 });
  }
  /** The wind is on its way: one breath; it blows: round a corner, up and down. */
  gust(blowing: boolean) {
    if (!blowing) this.play('whoosh', { as: 'call', hz: 440, to: 1.3, long: 0.26, strong: 0.1 });
    else this.cue('soft', (b) => { b.play('whoosh', { hz: 400, to: 1.6, long: 0.18 }); b.play('whoosh', { hz: 640, to: 0.62, delay: 0.14, long: 0.18, gain: 0.9 }); b.play('rustle', { hz: 900, delay: 0.08, long: 0.15, gain: 0.4 }); }, { strong: 0.1 });
  }
  marker() { this.mark(); }
  /** Ten floors: a landing. */
  landing() { this.cue('event', (b) => { b.play('cleared'); b.play('clap', { delay: 0.3, strong: 0.6, gain: 0.9 }); }, { strong: 0.5, delay: 0.1 }); }
}
