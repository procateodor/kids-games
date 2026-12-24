import { GameSound } from '../../kit/sound';

/**
 * The Baskets' own blips, on the shared ones (kit/sound.ts: the countdown, the click, win and lose): a thing lifted, a
 * thing set down (lower the deeper it lands), a basket done, a press refused, a move taken back, a hint, and a thing
 * coming out from under the cloth.
 */
export class SortSound extends GameSound {
  lift() { this.tone(520, 0.07, { type: 'sine', to: 760, gain: 0.1 }); }
  /** `depth` is how many things the basket holds after it: a fuller basket sounds higher. */
  drop(depth: number) {
    const base = 300 + depth * 55;
    this.tone(base, 0.09, { type: 'triangle', to: base * 0.72, gain: 0.16 });
  }
  back() { this.tone(420, 0.07, { type: 'sine', to: 300, gain: 0.08 }); }
  done() { [660, 880, 1175].forEach((f, i) => this.tone(f, 0.13, { type: 'triangle', delay: i * 0.07, gain: 0.16 })); }
  /** A press refused, or a board gone wrong: two low, round notes, never a buzzer. */
  wrong() { [262, 220].forEach((f, i) => this.tone(f, 0.12, { type: 'sine', delay: i * 0.1, gain: 0.1 })); }
  undo() { [494, 370].forEach((f, i) => this.tone(f, 0.06 + i * 0.02, { type: 'triangle', delay: i * 0.06, gain: 0.08 })); }
  hint() { [880, 1320].forEach((f, i) => this.tone(f, 0.12, { type: 'sine', delay: i * 0.09, gain: 0.1 })); }
  reveal() { this.tone(700, 0.08, { type: 'sine', to: 1050, gain: 0.07 }); }
}
