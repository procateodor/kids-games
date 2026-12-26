import { GameSound } from '../../kit/sound';

/**
 * Bright Sparks' own blips, on the shared ones (kit/sound.ts). All of them are soft. A right answer is a note that
 * climbs a pentatonic scale with the row of right answers, so a round without a slip is a small tune; „almost” is two
 * round, low notes that fall a little, never a buzzer.
 */
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];

export class QuizSound extends GameSound {
  /** A right answer: a note up the scale with the row it stands in, and its fifth. */
  right(streak: number) {
    const f = 494 * Math.pow(2, SCALE[Math.min(SCALE.length - 1, Math.max(0, streak - 1))]! / 12);
    this.tone(f, 0.11, { type: 'triangle', gain: 0.14 });
    this.tone(f * 1.5, 0.16, { type: 'sine', delay: 0.08, gain: 0.11 });
  }
  /** Almost: „mm-hm”, kind. */
  almost() { [392, 330].forEach((f, i) => this.tone(f, 0.14, { type: 'sine', delay: i * 0.14, gain: 0.09 })); }
  /** The row of right answers lifts the multiplier: a small sparkle. */
  streak() { [1175, 1568, 2093].forEach((f, i) => this.tone(f, 0.08, { type: 'sine', delay: 0.16 + i * 0.06, gain: 0.07 })); }
  /** A help is taken. */
  lifeline() { this.tone(520, 0.12, { type: 'sine', to: 780, gain: 0.09 }); }
  /** The friend points. */
  hint() { [660, 880].forEach((f, i) => this.tone(f, 0.1, { type: 'sine', delay: i * 0.1, gain: 0.09 })); }
  /** On to the next question. */
  turn() { this.tone(440, 0.05, { type: 'sine', to: 560, gain: 0.06 }); }
  /** A row of right answers has given a spark: it is struck, and glows; used, it hisses softly upwards. */
  spark() { [1319, 1760].forEach((f, i) => this.tone(f, 0.22, { type: 'triangle', delay: 0.4 + i * 0.1, gain: 0.1 })); }
  sparkUsed() { this.tone(660, 0.24, { type: 'triangle', to: 1320, gain: 0.1 }); this.tone(1760, 0.14, { type: 'sine', delay: 0.18, gain: 0.07 }); }
  /** The golden question comes: two bells; known: they ring all the way up. */
  golden() { [880, 1319].forEach((f, i) => this.tone(f, 0.34, { type: 'sine', delay: i * 0.16, gain: 0.12 })); }
  known() { [880, 1109, 1319, 1760, 2217].forEach((f, i) => this.tone(f, 0.2, { type: 'triangle', delay: i * 0.08, gain: 0.11 })); }
  /** A round won: the shared fanfare; a perfect one adds a high sparkle. */
  won(perfect: boolean) {
    this.win();
    if (perfect) [1568, 2093, 2637].forEach((f, i) => this.tone(f, 0.12, { type: 'sine', delay: 0.45 + i * 0.08, gain: 0.08 }));
  }
  /** A round not won: three calm notes, the last one rising: „once more?”. */
  again() { [392, 349, 440].forEach((f, i) => this.tone(f, 0.18, { type: 'sine', delay: i * 0.15, gain: 0.09 })); }
  /** Something new for the child (a friend, a piece of gear, a look): a small bright run of bells, once the winning tune has had its say. */
  fresh() { [1047, 1319, 1568, 2093].forEach((f, i) => this.tone(f, 0.2, { type: 'sine', delay: 0.62 + i * 0.09, gain: 0.12 })); }
}
