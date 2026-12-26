import type { Score } from '@/platform/audio/band/cues';
import { GameSound } from '../../kit/sound';

/** The step of a number on the Glade's five notes: one is C4, ten is A5, and eleven to twenty go up the same way again. A number and its note are always the same pair. */
const stepOf = (n: number): number => ((Math.max(1, n) - 1) % 10) - 5;

/**
 * How Many?'s own sounds (D-202), on the band every game shares (kit/sound.ts): a wooden counter set down for every thing
 * counted, and a thumbed note a step higher with every number. The numbers are spoken: under a voice the band is softer by itself.
 */
export class HowManySound extends GameSound {
  /** The counter touches the table, and its note; the low ones with their octave, for a small loudspeaker has none of them. */
  private note(b: Score, step: number, long: number) {
    b.play('step', { pitch: 1.2, strong: 0.6, gain: 6.5 }); b.play('clack', { pitch: 0.75, delay: 0.004, strong: 0.35, gain: 0.8 });
    b.play('kalimba', { step, delay: 0.014, strong: 0.55, gain: step < 0 ? 0.45 : 1, long });
    if (step < 0) b.play('kalimba', { step: step + 5, delay: 0.014, strong: 0.45, gain: 0.8, long });
  }
  /** A thing is counted. Past ten a small bell goes with it, so eleven is not one. */
  counted(n: number) {
    this.cue('gain', (b) => {
      this.note(b, stepOf(n), 0.2);
      if (n > 10) b.play('bell', { step: stepOf(n), delay: 0.016, strong: 0.15, gain: 0.4, long: 0.15 });
    }, { strong: 0.4 });
  }
  /** The last number: its note, and the same one again, wide and warm („that is how many”). */
  total(n: number) {
    const step = stepOf(n);
    this.cue('event', (b) => { this.note(b, step, 0.16); b.tune('marimba', [step > 0 ? [step - 5, step] : [step, step + 5]], { delay: 0.17, strong: 0.55 }); if (n > 10) b.play('bell', { step, delay: 0.18, strong: 0.2, gain: 0.5 }); }, { strong: 0.6 });
  }
  /** A new task comes: a page is turned. */
  turn() { this.cue('touch', (b) => { b.play('whoosh', { hz: 400, to: 1.8, long: 0.1 }); b.play('rustle', { hz: 500, delay: 0.02, long: 0.08, gain: 0.7 }); b.play('pof', { delay: 0.085, pitch: 1.5, strong: 0.2, gain: 0.8, long: 0.03 }); }, { strong: 0.5 }); }
  /** Into the basket, and back out of it. */
  put() { this.cue('touch', (b) => { b.play('pof', { pitch: 1.25, strong: 0.6, long: 0.07 }); b.play('knock', { pitch: 1.1, strong: 0.3, gain: 0.5, long: 0.06 }); b.play('rustle', { hz: 1500, delay: 0.008, long: 0.05, gain: 0.9 }); }, { strong: 0.8 }); }
  back() { this.cue('touch', (b) => { b.play('knock', { pitch: 1.6, strong: 0.2, long: 0.04 }); b.play('whoosh', { hz: 620, to: 1.6, delay: 0.015, long: 0.09, gain: 1.2 }); }, { strong: 0.4 }); }
  /** Right: two warm bars; a third when it was right at the first try. */
  right(first: boolean) { this.cue('event', (b) => { b.play('shaker', { pitch: 0.7, strong: 0.4, gain: 0.8 }); b.tune('marimba', first ? [0, 2, 3] : [0, 2], { delay: 0.014, every: 0.12, strong: first ? 0.7 : 0.5 }); }, { strong: first ? 0.7 : 0.35 }); }
  /** Not this one. */
  almost() { this.play('nope', { strong: 0.6 }); }
  /** A thing counted already: its counter wiggles. */
  nope() { this.cue('soft', (b) => { b.play('clack', { pitch: 0.95, strong: 0.2 }); b.play('clack', { pitch: 0.85, delay: 0.05, strong: 0.1, gain: 0.6 }); }, { strong: 0.2 }); }
}
