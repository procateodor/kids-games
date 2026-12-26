import { GameSound } from '../../kit/sound';

/**
 * Bright Sparks' own sounds, on the band every game shares (kit/sound.ts): a lamp, a table, cards and a page. All of them
 * are soft, for children think here. A right answer climbs a step with the row of right answers, so a round without a
 * slip is a small tune; „almost” is two plucked notes that fall a little, never a buzzer.
 */
export class QuizSound extends GameSound {
  /** A right answer: its note, and the one two steps over it. */
  right(streak: number) { this.cue('gain', (b) => { b.play('step', { pitch: 1.2, strong: 0.6, gain: 6 }); b.play('kalimba', { combo: streak, delay: 0.014, strong: 0.55, long: 0.2 }); b.play('kalimba', { combo: streak + 2, delay: 0.095, strong: 0.5, gain: 0.8, long: 0.2 }); }, { strong: Math.min(1, 0.7 + 0.05 * streak) }); }
  /** Almost: „mm-hm”, kind. */
  almost() { this.cue('soft', (b) => { b.play('pof', { pitch: 0.9, strong: 0.2, gain: 0.7 }); b.tune('harp', [-1, -2], { every: 0.1, strong: 0.15, long: 0.08 }); }, { strong: 0.4 }); }
  /** The row of right answers lifts the multiplier: two small bells, after its note. */
  streak() { this.cue('event', (b) => { b.play('shaker', { pitch: 0.7, strong: 0.3, gain: 0.7 }); b.tune('bell', [7, 8], { delay: 0.014, every: 0.09, strong: 0.25 }); }, { strong: 0.2, delay: 0.24 }); }
  /** A help is taken: two cards slid over the table. */
  lifeline() { this.cue('touch', (b) => { for (const delay of [0, 0.065]) { b.play('clack', { delay, pitch: delay ? 0.62 : 0.5, strong: 0.2, gain: 0.7, long: 0.03 }); b.play('pof', { delay: delay + 0.01, pitch: delay ? 1.45 : 1.15, strong: 0.2, long: 0.04 }); } }, { strong: 0.7 }); }
  /** The friend points. */
  hint() { this.play('hint', { as: 'soft', strong: 0.6 }); }
  /** On to the next question: a page is turned. */
  turn() { this.cue('touch', (b) => { b.play('whoosh', { hz: 380, to: 1.6, long: 0.13 }); b.play('rustle', { hz: 500, delay: 0.05, long: 0.11, gain: 1.2 }); }, { strong: 0.3 }); }
  /** A row of right answers has given a spark: a match is struck, and it glows; used, it is blown up into the air. */
  spark() { this.cue('event', (b) => { b.play('rustle', { hz: 1000, long: 0.12, strong: 0.9, gain: 1.2 }); b.play('bell', { step: 7, delay: 0.13, strong: 0.35 }); }, { strong: 0.2, delay: 0.42 }); }
  sparkUsed() { this.cue('event', (b) => { b.play('whoosh', { hz: 600, to: 1.7, long: 0.22, gain: 1.6 }); b.tune('kalimba', [3, 5], { delay: 0.16, every: 0.1, strong: 0.5 }); }, { strong: 0.3 }); }
  /** The golden question comes: two bells, slowly; known: up the tines, and bells on top. */
  golden() { this.cue('event', (b) => { b.play('shaker', { pitch: 0.7, strong: 0.3, gain: 0.8 }); b.tune('bell', [7, 8], { delay: 0.014, every: 0.17, strong: 0.35 }); }, { strong: 0.4 }); }
  known() { this.cue('event', (b) => { b.play('shaker', { pitch: 0.7, strong: 0.4, gain: 0.9 }); b.tune('kalimba', [0, 2, 3], { delay: 0.014, every: 0.08, strong: 0.5 }); b.tune('bell', [5, 7], { delay: 0.25, every: 0.09, strong: 0.35 }); }, { strong: 0.7 }); }
  /** A round won; a perfect one with one bell more, on the last note. */
  won(perfect: boolean) { this.win(); if (perfect) this.play('bell', { as: 'big', step: 8, delay: 0.94, strong: 0.35, gain: 0.5 }); }
  /** A round not won: home again. */
  again() { this.lose(); }
}
