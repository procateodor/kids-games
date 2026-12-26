import type { Score } from '@/platform/audio/band/cues';
import { GameSound } from '../../kit/sound';
import type { Alive } from '../engine/types';

/** What a finished picture sounds like as it moves in its own way; `up` lifts it a little with every touch. */
const OWN: Record<Alive, (b: Score, at: number, up: number) => void> = {
  bob: (b, delay, up) => { b.play('drop', { delay, pitch: 0.8 * up, strong: 0.5 }); b.play('drop', { delay: delay + 0.1, pitch: 1.05 * up, strong: 0.3, gain: 0.6 }); },
  swim: (b, delay, up) => { b.play('pop', { delay, pitch: 1.1 * up, strong: 0.4 }); b.play('drop', { delay: delay + 0.09, pitch: 1.2 * up, strong: 0.4, gain: 0.8 }); },
  flap: (b, delay, up) => b.play('flutter', { delay, hz: 1000 * up, long: 0.24, gain: 1.6 }),
  hop: (b, delay, up) => { for (const at of [0, 0.13]) { b.play('pof', { delay: delay + at, pitch: 1.4 * up, strong: 0.3, gain: 0.5, long: 0.05 }); b.play('pipe', { delay: delay + at, step: 4, pitch: up, long: 0.07, strong: 0.4 }); } },
  sway: (b, delay, up) => b.play('rustle', { delay, hz: 1500 * up, long: 0.24, strong: 0.7, gain: 2 }),
  roll: (b, delay, up) => { b.play('gravel', { delay, hz: 1300 * up, long: 0.24, gain: 1.6 }); b.play('creak', { delay, hz: 640 * up, to: 1.1, long: 0.2, gain: 0.5 }); },
  spin: (b, delay, up) => b.play('whoosh', { delay, hz: 620 * up, to: 1.5, long: 0.24, gain: 1.4 }),
  grow: (b, delay, up) => { b.play('creak', { delay, hz: 620 * up, to: 1.6, long: 0.14 }); b.play('pop', { delay: delay + 0.13, pitch: 1.1 * up, strong: 0.4, gain: 0.8 }); },
  wiggle: (b, delay, up) => { for (const [i, at] of [0, 0.075, 0.15].entries()) b.play('pop', { delay: delay + at, pitch: (1 + 0.14 * (i % 2)) * up, strong: 0.35, gain: 1 - 0.2 * i }); },
};

/**
 * Bits and Pieces' own sounds (D-203), on the band every game shares (kit/sound.ts): a wooden jigsaw. A piece is heard as it
 * sinks into its place, not as it is let go (`after`, seconds), and a note a step higher goes with it.
 */
export class PiecesSound extends GameSound {
  /** A piece is taken: wood off wood. */
  take() { this.cue('touch', (b) => { b.play('knock', { pitch: 1.5, strong: 0.15, long: 0.04 }); b.play('whoosh', { hz: 700, to: 1.4, long: 0.07, gain: 0.35 }); }, { strong: 0.5 }); }
  /** A quarter turn: it rubs round on the table, and clicks. */
  turned() { this.cue('touch', (b) => { b.play('cloth', { hz: 1000, to: 1.3, long: 0.07 }); b.play('clack', { delay: 0.065, pitch: 0.75, strong: 0.3 }); }, { strong: 0.5 }); }
  /** A piece snaps in: „clack”, and its note. */
  snap(n: number, after = 0) {
    this.cue('gain', (b) => {
      b.play('step', { pitch: 1.1, strong: 0.6, gain: 4 });
      b.play('knock', { pitch: 1.1, strong: 0.7, gain: 1.2, long: 0.09 });
      b.play('clack', { delay: 0.004, pitch: 0.7, strong: 0.6 });
      b.play('kalimba', { combo: n, delay: 0.022, strong: 0.45, gain: 0.8, long: 0.18 });
    }, { strong: 0.6, delay: after });
  }
  /** Back to the tray: it lands there. */
  back(after = 0) { this.cue('soft', (b) => { b.play('pof', { pitch: 1.1, strong: 0.3, long: 0.08 }); b.play('knock', { pitch: 0.8, strong: 0.2, gain: 0.8, long: 0.07 }); }, { strong: 0.4, delay: after }); }
  /** A touch that asks for nothing. */
  nope() { this.play('clack', { as: 'soft', pitch: 0.75, strong: 0.2 }); }
  /** The picture is whole, and moves in its own way: done, and its own sound. (The level is won only later, and that is the win.) */
  alive(how: Alive = 'grow', after = 0) { this.cue('event', (b) => { b.play('cleared'); (OWN[how] ?? OWN.grow)(b, 0.34, 1); }, { strong: 1.3, delay: after }); }
  /** The finished picture is touched and jumps: a spring, and its own sound, another each time. */
  poke(n: number, how: Alive = 'grow') { const up = [1, 1.12, 1.26, 1.06, 1.19][(n - 1) % 5]!; this.cue('touch', (b) => { b.play('step', { strong: 0.5, gain: 3 }); b.play('bounce', { pitch: 1.35 * up, strong: 0.4, long: 0.09 }); (OWN[how] ?? OWN.grow)(b, 0.04, up); }, { strong: 0.9 }); }
  /** A new picture arrives: its pieces are poured out of a cloth bag. */
  dealt() { this.cue('touch', (b) => { b.play('cloth', { hz: 900, long: 0.16, gain: 1.2 }); [0.03, 0.08, 0.14, 0.18, 0.25, 0.32].forEach((delay, i) => b.play(i % 2 ? 'clack' : 'knock', { delay, pitch: i % 2 ? 0.75 + 0.05 * i : 1.2 + 0.08 * i, strong: 0.3, gain: 0.9 - 0.1 * i, long: 0.05 })); }, { strong: 0.6 }); }
}
