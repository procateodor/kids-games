import { GameSound } from '../../kit/sound';

/** Five notes to the octave: whatever letters follow one another, it is a tune. */
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];
const note = (n: number): number => 392 * Math.pow(2, SCALE[Math.min(SCALE.length - 1, Math.max(0, n))]! / 12);

/**
 * The game's own sounds, on the shared ones (kit/sound.ts): a wooden bar struck for each letter, a step higher with
 * every one, so a word is a run up the scale; stones that clack; a warm chord when the word is whole.
 */
export class WordsSound extends GameSound {
  private lastHit = 0;
  /** A bar struck: its note, and the short bright knock of the mallet. */
  private bar(freq: number, gain: number, delay = 0, dur = 0.26) {
    this.tone(freq, dur, { type: 'triangle', gain, delay });
    this.tone(freq * 4, 0.05, { type: 'sine', gain: gain * 0.35, delay });
  }
  private clack(gain: number, delay = 0) { this.tone(250, 0.05, { type: 'triangle', to: 150, gain, delay }); this.tone(1150, 0.025, { type: 'sine', to: 760, gain: gain * 0.5, delay }); }

  letter(n: number) { this.bar(note(n - 1), 0.17); }
  back(n: number) { this.tone(note(n) * 0.75, 0.09, { type: 'sine', gain: 0.1 }); }
  /** A letter that cannot be reached, or is not there. */
  far() { this.tone(210, 0.08, { type: 'sine', to: 180, gain: 0.1 }); }
  found(n: number) { this.tone(note(n), 0.16, { type: 'triangle', to: note(n + 1), gain: 0.12 }); }
  land(n: number) { this.clack(0.16); this.bar(note(n), 0.1, 0.01, 0.2); }
  /** A word is whole: a chord that opens from below. */
  whole(late = 0) {
    [262, 330, 392, 523].forEach((f, i) => this.tone(f, 0.6 - i * 0.05, { type: 'triangle', gain: 0.11, delay: late + i * 0.028 }));
    this.tone(1047, 0.5, { type: 'sine', gain: 0.07, delay: late + 0.12 }); this.tone(1568, 0.4, { type: 'sine', gain: 0.04, delay: late + 0.18 });
  }
  /** Into the jar: a throw, a plop and the ring of the glass. */
  jar() { this.tone(420, 0.16, { type: 'sine', to: 880, gain: 0.12 }); this.clack(0.1, 0.5); [1760, 2217].forEach((f, i) => this.tone(f, 0.3, { type: 'sine', gain: 0.06, delay: 0.52 + i * 0.09 })); [330, 392, 494].forEach((f) => this.tone(f, 0.4, { type: 'triangle', gain: 0.07, delay: 0.54 })); }
  /** What the crate asks for is a step nearer. */
  nearer() { [784, 988].forEach((f, i) => this.tone(f, 0.18, { type: 'triangle', gain: 0.07, delay: 0.3 + i * 0.08 })); }
  /** The next board: a page of stones laid out. */
  round() { [0, 2, 4].forEach((n, i) => { this.clack(0.09, i * 0.07); this.bar(note(n), 0.08, i * 0.07, 0.18); }); }
  /** The feast's picture opens. */
  feast() { [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, 0.5, { type: 'triangle', gain: 0.1, delay: i * 0.1 })); [262, 392].forEach((f) => this.tone(f, 0.9, { type: 'triangle', gain: 0.07 })); }
  /** A ladybird flies in; she becomes a letter. */
  joker() { [880, 1047, 988, 1175].forEach((f, i) => this.tone(f, 0.07, { type: 'sine', to: f * 1.06, gain: 0.09, delay: i * 0.055 })); this.bar(note(7), 0.1, 0.26); }
  became() { this.tone(784, 0.2, { type: 'triangle', to: 1568, gain: 0.09 }); }
  /** A friend holds up a picture; it was found. */
  wish() { [0, 4, 5].forEach((n, i) => this.bar(note(n), 0.11, i * 0.13)); }
  granted() { [0, 2, 4, 5, 7, 9].forEach((n, i) => this.bar(note(n), 0.11, 0.2 + i * 0.07)); }
  again() { [587, 587].forEach((f, i) => this.tone(f, 0.09, { type: 'triangle', gain: 0.1, delay: i * 0.12 })); }
  /** „Mm-mm”: soft and round, never a buzzer. */
  no() { this.tone(247, 0.13, { type: 'sine', to: 233, gain: 0.14 }); this.tone(208, 0.2, { type: 'sine', to: 196, gain: 0.14, delay: 0.15 }); this.tone(494, 0.08, { type: 'sine', to: 440, gain: 0.03 }); }
  pop(n: number) { this.tone(note(n) * 0.75, 0.07, { type: 'sine', to: note(n) * 1.5, gain: 0.13 }); }
  /** A stone hits: as loud as it falls, and never a rattle. */
  hit(force: number, now: number) { if (now - this.lastHit < 45) return; this.lastHit = now; this.clack(Math.min(0.13, 0.018 * force)); }
  shuffle() { [5, 2, 6, 3].forEach((n, i) => this.tone(note(n) * 0.5, 0.07, { type: 'triangle', gain: 0.08, delay: i * 0.055 })); }
  point() { [659, 880].forEach((f, i) => this.tone(f, 0.14, { type: 'sine', gain: 0.08, delay: i * 0.13 })); }
  last() { [523, 440].forEach((f, i) => this.tone(f, 0.22, { type: 'triangle', gain: 0.1, delay: i * 0.18 })); }
}
