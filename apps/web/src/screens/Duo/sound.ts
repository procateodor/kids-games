import { GameSound } from '@/games/kit/sound';
import type { Side } from './match';

/** Each player's own voice and two notes, always the same, so a child knows the call without looking: a clay pipe, low, on the left; tines, high, on the right. */
const VOICE = { left: { name: 'pipe', call: [-2, 0], lily: 0 }, right: { name: 'kalimba', call: [3, 5], lily: 5 } } as const satisfies Record<Side, object>;

/** The pond's sounds, beside the ones every game has: whose turn it is, a lily that opens, a hop, a clap. */
export class DuoSound extends GameSound {
  call(side: Side) {
    const { name, call } = VOICE[side];
    this.cue('event', (b) => { b.play('step', { pitch: 1.2, strong: 0.6, gain: 4 }); b.play('whoosh', { hz: 700, to: 1.3, long: 0.08, gain: 1.6 }); b.tune(name, call, { delay: 0.014, every: 0.17, strong: 0.5 }); }, { strong: 0.5 });
  }

  /** The `n`th lily of the turn (from 1) opens, one step up each: a wet leaf that unfolds, and the player's own note. A good turn plays the small tune to its end. */
  bloom(n: number, side: Side) {
    const { name, lily } = VOICE[side];
    this.cue('gain', (b) => { b.play('pof', { pitch: 1.4, strong: 0.2, gain: 0.7, long: 0.05 }); b.play('drop', { pitch: 0.9 + 0.05 * n, strong: 0.2, gain: 0.5, long: 0.06 }); b.play(name, { step: lily + Math.max(0, Math.min(5, n) - 1), delay: 0.04, strong: 0.45, long: 0.14 }); }, { strong: 0.4 });
  }

  /** From one lily to the next: a frog on a wet leaf, and the water under it. */
  hop(n: number) { this.cue('touch', (b) => { b.play('pof', { pitch: 1.4 + 0.05 * (n % 5), strong: 0.3, long: 0.04 }); b.play('drop', { delay: 0.02, pitch: 1 + 0.06 * (n % 5), strong: 0.3, long: 0.07 }); }, { strong: 0.5 }); }

  /** Two hand claps, no louder than the game under them. */
  clap() { this.cue('event', (b) => { b.play('clap', { pitch: 0.72, strong: 0.4 }); b.play('clap', { delay: 0.17, pitch: 0.77, strong: 0.35, gain: 0.85 }); }, { strong: 0.1 }); }

  /** A pebble set down. */
  chosen() { this.cue('touch', (b) => { b.play('step', { pitch: 1.1, strong: 0.4, gain: 1.4 }); b.play('clack', { pitch: 0.62, strong: 0.35, long: 0.05 }); }, { strong: 0.5 }); }

  /** A breath of wind over the water, up and down again, twice. */
  wind() { this.cue('event', (b) => { b.play('whoosh', { hz: 420, to: 1.35, long: 0.55 }); b.play('whoosh', { hz: 560, to: 0.65, delay: 0.5, long: 0.65, gain: 0.9 }); }, { strong: 0.1 }); }

  /** Everyone at the picnic: the win of every game. */
  feast() { this.win(); }
}
