import { GameSound } from '../../kit/sound';
import type { PowerKind } from '../engine/types';

/** High over the trees (D-265): drops, leaves, swallows, and a small cloud's breath; nothing hard, nothing low. The rest is the kit's. */
export class CloudSound extends GameSound {
  private row = 0;
  /** A drop: „plic”, on the note of the how-manyth in a row (the multiplier stops at five, the row goes on). */
  drop(multiplier: number) {
    this.row = multiplier > 4 ? Math.max(4, this.row) + 1 : multiplier;
    this.cue('gain', (b) => { b.play('splash', { pitch: 1.3, strong: 0, long: 0.03, gain: 0.8 }); b.play('drop', { combo: this.row, delay: 0.006, strong: 0.5 }); });
  }
  golden() { this.cue('event', (b) => { b.play('splash', { pitch: 1.1, strong: 0.3, long: 0.05, gain: 0.9 }); b.play('drop', { pitch: 0.8, strong: 0.8, gain: 1.2 }); b.play('golden', { delay: 0.06 }); }); }
  override power(kind?: PowerKind) { if (kind === 'rain') this.rain(); else super.power(kind); }
  /** It begins to rain: drops on leaves, and they thin out. */
  rain() { this.big(); this.cue('event', (b) => { b.play('power'); b.play('rain', { pitch: 0.75, delay: 0.16, long: 0.36, strong: 1, gain: 1.8 }); b.play('rain', { pitch: 0.85, delay: 0.44, long: 0.28, strong: 0, gain: 1.1 }); }); }
  /** A flower comes up under it: a leaf unfolds, and a tine, higher for a bigger one. */
  flower(size: number) { this.cue('gain', (b) => { b.play('rustle', { long: 0.07, strong: 0.2 }); b.play('kalimba', { step: [0, 2, 3][size] ?? 3, delay: 0.02, strong: 0.35, gain: 0.8, long: 0.14 }); }, { strong: 0 }); }
  /** The swallows: wings, and two of them say something. */
  swallows() { this.cue('event', (b) => { b.play('flutter', { long: 0.32, gain: 2 }); b.play('chirp', { pitch: 0.72, delay: 0.16, strong: 0.5 }); b.play('chirp', { pitch: 0.8, delay: 0.4, strong: 0.4, gain: 0.8 }); }, { strong: 0.1 }); }
  /** The child's tap, eighty times a minute: a small breath up. */
  puff() { this.play('whoosh', { hz: 540, to: 1.5, long: 0.08, as: 'touch', strong: 0 }); }
  /** Past a tree: its leaves. */
  gate() { this.play('rustle', { pitch: 0.62, long: 0.08, as: 'hum', strong: 0.7 }); }
  /** Down on the grass after a knock: a big ball of wool, and his beanie after it. */
  sit() { this.cue('bump', (b) => { b.play('pof', { pitch: 0.9, strong: 0.6 }); b.play('thud', { strong: 0.3, gain: 0.5 }); b.play('rustle', { long: 0.14, gain: 0.9 }); b.play('pof', { pitch: 1.6, delay: 0.17, strong: 0.3, gain: 0.5 }); }, { strong: 0.4 }); }
  /** Along the grass. */
  grass() { this.cue('bump', (b) => { b.play('rustle', { pitch: 0.8, long: 0.09, strong: 0.5 }); b.play('pof', { pitch: 1.1, strong: 0.6, gain: 1.3 }); }, { strong: 0 }); }
  /** Wool into leaves. */
  override crash() { this.big(); this.cue('bump', (b) => { b.play('crash'); b.play('rustle', { long: 0.24, strong: 0.6, gain: 1.6 }); }, { strong: 0.2 }); }
}
