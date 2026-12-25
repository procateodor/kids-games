import { GameSound } from '@/games/kit/sound';

/** The sounds of dressing up: small, round and never the same as a game's win, so ten hats in a row stay pleasant. */
export class DressingSound extends GameSound {
  /** A thing put on: a soft cork, then a light note over it. */
  wear() { this.tone(500, 0.08, { type: 'sine', to: 800, gain: 0.14 }); this.tone(1175, 0.1, { type: 'triangle', delay: 0.06, gain: 0.05 }); }
  /** A thing taken off: the cork the other way. */
  off() { this.tone(640, 0.1, { type: 'sine', to: 400, gain: 0.12 }); }
  /** A drop of colour. */
  paint() { this.tone(820, 0.09, { type: 'sine', to: 1320, gain: 0.1 }); }
  /** Back to the look before, or forward again. */
  turn(on: boolean) { this.tone(on ? 520 : 700, 0.12, { type: 'triangle', to: on ? 700 : 520, gain: 0.1 }); }
  /** A drawer, a word of the name. */
  open() { this.tone(660, 0.05, { type: 'sine', gain: 0.08 }); }
  /** „Surprinde-mă”: a quick run up. */
  mix() { [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, 0.1, { type: 'triangle', delay: i * 0.05, gain: 0.09 })); }
  /** The character greets back. */
  hello() { this.tone(784, 0.1, { type: 'sine', gain: 0.12 }); this.tone(1047, 0.16, { type: 'sine', delay: 0.09, gain: 0.12 }); }
}
