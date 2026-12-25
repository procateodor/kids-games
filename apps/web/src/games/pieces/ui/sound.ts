import { GameSound } from '../../kit/sound';

/** A five-note scale: each piece put right sounds a step higher than the one before. */
const SCALE = [330, 392, 440, 523, 587, 659, 784, 880];

/** Bits and Pieces' own blips (D-203), on top of the ones every game has: soft and round, nothing that scolds. */
export class PiecesSound extends GameSound {
  /** A piece is taken. */
  take() { this.tone(494, 0.06, { type: 'sine', gain: 0.08 }); }
  /** A quarter turn: a short rising flick. */
  turned() { this.tone(392, 0.08, { type: 'triangle', to: 523, gain: 0.08 }); }
  /** A piece snaps in: a soft knock and a note, a step higher with every piece. */
  snap(n: number) {
    this.tone(196, 0.07, { type: 'sine', to: 147, gain: 0.14 });
    this.tone(SCALE[(n - 1) % SCALE.length]!, 0.2, { type: 'triangle', delay: 0.03, gain: 0.13 });
  }
  /** Back to the tray: a low, round glide, never a buzzer. */
  back() { this.tone(330, 0.16, { type: 'sine', to: 247, gain: 0.09 }); }
  /** A touch that asks for nothing. */
  nope() { this.tone(262, 0.07, { type: 'sine', gain: 0.07 }); }
  /** The picture is whole and comes alive: four notes up. */
  alive() {
    [523, 659, 784, 1047].forEach((f, i) => this.tone(f, i === 3 ? 0.34 : 0.14, { type: 'triangle', delay: i * 0.11, gain: 0.13 }));
  }
  /** The finished picture is touched and jumps: a round „boing”, higher with every touch. */
  poke(n: number) { const f = SCALE[(n - 1) % SCALE.length]!; this.tone(f, 0.16, { type: 'sine', to: f * 1.5, gain: 0.14 }); }
  /** A new picture arrives. */
  dealt() { this.tone(392, 0.08, { type: 'sine', gain: 0.07 }); }
}
