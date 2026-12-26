import { GameSound } from '../../kit/sound';
import type { Score } from '@/platform/audio/band/cues';

/** Things that come down in a wicker basket one after another, as they are drawn; the fuller the basket, the shorter the fall and the higher the sound. */
const into = (b: Score, things: number, depth: number, every: number, strong: number) => {
  for (let i = 0; i < things; i++) {
    const pitch = 0.95 + 0.1 * Math.max(1, depth - things + 1 + i);
    b.play('pof', { delay: i * every, pitch, strong, long: 0.07 });
    b.play('knock', { delay: i * every, pitch: pitch * 0.95, strong: strong * 0.7, gain: 0.4, long: 0.05 });
    b.play('rustle', { delay: i * every + 0.006, hz: 1500, long: 0.04, gain: 0.7 });
  }
};

/**
 * The Baskets' own sounds, on the band every game shares (kit/sound.ts): willow that creaks, fruit that comes down in it.
 * What lands is heard WHEN it lands (`after`, seconds), and what follows from it a moment later.
 */
export class SortSound extends GameSound {
  /** The top things taken in hand: a creak of willow, and up. */
  lift() { this.cue('touch', (b) => { b.play('creak', { hz: 880, to: 1.25, long: 0.08 }); b.play('whoosh', { hz: 620, to: 1.5, long: 0.08, gain: 0.5 }); }, { strong: 0.5 }); }
  /** `depth` is how many things the basket holds after it, `things` how many came. */
  drop(depth: number, things = 1, after = 0, every = 0.045) { this.cue('touch', (b) => into(b, things, depth, every, 0.5), { strong: 0.6, delay: after }); }
  /** Put back where they were. */
  back() { this.cue('soft', (b) => { b.play('creak', { hz: 700, to: 0.8, long: 0.06, gain: 0.7 }); b.play('pof', { delay: 0.1, pitch: 0.85, strong: 0.3 }); }, { strong: 0.3 }); }
  /** A basket full of one kind: its wicker lid, and done. */
  done(after = 0) { this.cue('event', (b) => { b.play('knock', { pitch: 1.35, strong: 0.35, gain: 0.7, long: 0.06 }); b.play('rustle', { hz: 1500, long: 0.06, gain: 0.8 }); b.play('cleared', { delay: 0.1 }); }, { strong: 0.4, delay: after }); }
  /** Endless: a whole board is sorted. Done twice over, with two hands for it. */
  sorted(after = 0) { this.cue('event', (b) => { b.play('knock', { pitch: 1.35, strong: 0.35, gain: 0.7, long: 0.06 }); b.play('cleared', { delay: 0.1 }); for (const delay of [0.42, 0.56]) b.play('clap', { delay, strong: 0.6 }); b.play('golden', { delay: 0.42, gain: 0.6 }); }, { strong: 0.8, delay: after }); }
  /** A press that cannot be: one block, stopped at once. */
  wrong() { this.knock(); }
  /** The board cannot be won from here, and the way back has just lit up: a question, not a mistake. */
  stuck(after = 0) { this.play('hint', { as: 'soft', strong: 0.8, delay: after }); }
  /** Moves taken back: the things come down where they were, duller. */
  undo(things = 1, after = 0, every = 0.045) { this.cue('soft', (b) => into(b, Math.min(things, 6), 1, every, 0.2), { strong: 0.4, delay: after }); }
  hint() { this.play('hint', { as: 'soft', strong: 0.8 }); }
  /** A thing comes out from under the cloth. */
  reveal() { this.cue('touch', (b) => { b.play('whoosh', { hz: 380, to: 1.7, long: 0.08 }); b.play('pof', { pitch: 1.3, delay: 0.02, strong: 0.1, gain: 0.6, long: 0.05 }); b.play('pipe', { step: 2, delay: 0.06, long: 0.05, strong: 0.3, gain: 0.4 }); }, { strong: 0.6 }); }
  /** The next board's baskets are set on the table. */
  next() { this.cue('soft', (b) => [0, 0.11].forEach((delay, i) => { b.play('rustle', { hz: 1400, delay, long: 0.07 }); b.play('knock', { delay, pitch: 0.85 + 0.15 * i, strong: 0.3, gain: 0.8, long: 0.08 }); }), { strong: 0.5 }); }
}
