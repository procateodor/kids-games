import { GameSound } from '../../kit/sound';

/** How small each bubble of a burst is: no two alike, as in a real one. */
const SIZES = [1.6, 2.3, 1.9, 2.7, 2.1, 2.9];

/** A pond at evening (D-265): a frog with a reed, bubbles and water, wings; the rest is the kit's. */
export class BubblesSound extends GameSound {
  /** Breath through a reed, and a round „bup” as it lets go. */
  blow() { this.cue('touch', (b) => { b.play('whoosh', { hz: 520, to: 1.25, long: 0.08 }); b.play('pop', { delay: 0.045, strong: 0.3, gain: 0.7, long: 0.06 }); }, { strong: 0.3 }); }
  /** Off the bank: a wet pat, seventy times a minute. */
  wall() { this.play('pop', { pitch: 1.5, strong: 0.4, long: 0.03, as: 'hum' }); }
  /** Two bubbles touch. */
  stick() { this.cue('touch', (b) => { b.play('pop', { pitch: 1.3, strong: 0.2, long: 0.03 }); b.play('cloth', { hz: 1500, long: 0.04, gain: 0.4 }); }, { strong: 0 }); }
  /** A group pops: a small wet pop for each (six at most), as the picture has them, and one tine, a step up for each shot more in a row. */
  pop(combo: number, count: number, delay = 0) { this.cue('gain', (b) => { for (let i = 0; i < Math.min(6, count); i++) b.play('pop', { pitch: SIZES[(i + combo) % 6], delay: i * 0.03, strong: 0.45 - i * 0.03, gain: 0.9 - i * 0.08 }); b.play('kalimba', { combo, delay: 0.02, strong: 0.45, gain: 0.55, long: 0.18 }); }, { strong: 0.6, delay }); }
  /** What hung on them falls into the water: a plop for each (five at most), from when the first gets there (`after`, in seconds). */
  fall(count: number, after = 0) { this.cue('gain', (b) => { b.play('splash', { pitch: 0.9, strong: 0.2, long: 0.06, gain: 0.8 }); for (let i = 0; i < Math.min(5, count); i++) b.play('drop', { pitch: [0.72, 0.6, 0.82, 0.66, 0.9][i], delay: [0, 0.05, 0.13, 0.18, 0.27][i], strong: 0.6 - i * 0.08, gain: 1 - i * 0.12, long: 0.1 }); }, { strong: 0.3, delay: after }); }
  /** A firefly set free: wings, and two bells. */
  firefly() { this.cue('event', (b) => { b.play('flutter', { long: 0.24, gain: 1.6 }); b.play('golden', { delay: 0.08 }); }); }
  /** The paint: a wet brush, one stroke, and two tines. */
  paint() { this.cue('event', (b) => { b.play('cloth', { hz: 900, to: 1.6, long: 0.26, gain: 2 }); b.play('drop', { delay: 0.22, strong: 0.4, gain: 0.7 }); b.tune('kalimba', [0, 3], { delay: 0.26, every: 0.1, strong: 0.5 }); }, { strong: 0.2 }); }
  /** The fireflies come back: tines that wander up, wings under them. */
  thanks() { this.cue('event', (b) => { b.play('flutter', { long: 0.6, gain: 1.4 }); b.tune('kalimba', [0, 1, 2, 3, 4, 5, 6, 7, 8], { delay: 0.06, every: 0.068, strong: 0.4 }); }, { strong: 0.5 }); }
  /** The two bubbles change places. */
  swap() { this.cue('touch', (b) => { b.play('pop', { pitch: 1.1, strong: 0.2, long: 0.05 }); b.play('pop', { pitch: 1.45, delay: 0.055, strong: 0.2, long: 0.05 }); }, { strong: 0.4 }); }
  /** The frog says it: look out, it will come down. */
  warn() { this.cue('call', (b) => { for (const delay of [0, 0.15]) { b.play('block', { hz: 880, delay, strong: 0.5, gain: 0.7 }); b.play('pipe', { step: -1, delay, long: 0.1, strong: 0.5 }); } }, { strong: 0.4 }); }
  /** A raft of leaves let down on the water. */
  sink() { this.cue('bump', (b) => { b.play('creak', { hz: 560, to: 0.8, long: 0.14 }); b.play('splash', { pitch: 0.75, delay: 0.08, strong: 0.2, long: 0.14 }); }, { strong: 0.2 }); }
  /** More bubbles: one after another they rise to the frog, each a little smaller, and a tine (as the picture has them, renderer's MORE). */
  override more() { this.cue('event', (b) => { for (let i = 0; i < 8; i++) b.play('pop', { pitch: 1 + i * 0.16, delay: i * 0.075, strong: 0.45, gain: 1 - i * 0.05 }); b.play('kalimba', { step: 5, delay: 0.66, strong: 0.55 }); }, { strong: 0.2 }); }
  /** The pond is clear: done, and the water settles. */
  clear() { this.cue('event', (b) => { b.play('cleared'); b.play('drop', { pitch: 0.75, delay: 0.32, strong: 0.5, gain: 0.7 }); b.play('drop', { pitch: 0.95, delay: 0.47, strong: 0.3, gain: 0.45 }); }, { strong: 0.6 }); }
}
