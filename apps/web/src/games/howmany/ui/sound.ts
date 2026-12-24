import { GameSound } from '../../kit/sound';

/** A five-note scale over two octaves, climbing with the count; past ten the same climb comes again a fifth higher. */
const SCALE = [262, 294, 330, 392, 440, 523, 587, 659, 784, 880];
const note = (n: number): number => SCALE[(n - 1) % SCALE.length]! * (n > SCALE.length ? 1.5 : 1);

/** How Many?'s own blips (D-202), on top of the ones every game has: soft and round, nothing that scolds. */
export class HowManySound extends GameSound {
  /** A thing is counted: one soft note, a step higher with every number. */
  counted(n: number) { this.tone(note(n), 0.16, { type: 'sine', gain: 0.16 }); }
  /** The last number: its note, and the same one again, warmer („that is how many”). */
  total(n: number) { this.tone(note(n), 0.12, { type: 'sine', gain: 0.16 }); this.tone(note(n), 0.1, { type: 'triangle', delay: 0.12, gain: 0.12 }); }
  /** A new task comes. */
  turn() { this.tone(392, 0.08, { type: 'sine', gain: 0.07 }); }
  /** Into the basket, and back out of it. */
  put() { this.tone(330, 0.06, { type: 'sine', gain: 0.11 }); this.tone(494, 0.08, { type: 'sine', delay: 0.06, gain: 0.11 }); }
  back() { this.tone(494, 0.06, { type: 'sine', gain: 0.09 }); this.tone(330, 0.08, { type: 'sine', delay: 0.06, gain: 0.09 }); }
  /** Right: two warm notes; a third when it was right at the first try. */
  right(first: boolean) {
    this.tone(523, 0.14, { type: 'triangle', gain: 0.15 });
    this.tone(659, 0.18, { type: 'triangle', delay: 0.1, gain: 0.15 });
    if (first) this.tone(784, 0.24, { type: 'triangle', delay: 0.2, gain: 0.14 });
  }
  /** Not this one: a low, round „hm”, never a buzzer. */
  almost() { this.tone(349, 0.11, { type: 'sine', gain: 0.1 }); this.tone(277, 0.14, { type: 'sine', delay: 0.12, gain: 0.1 }); }
  /** A touch that asks for nothing (a thing counted already). */
  nope() { this.tone(262, 0.07, { type: 'sine', gain: 0.07 }); }
}
