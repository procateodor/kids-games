import { GameSound } from '../../kit/sound';

/**
 * Pairs' own sounds, on the band every game shares (kit/sound.ts): thick cards on a table, and a small thumbed instrument
 * for a pair. The calmest table there is: what is only looked at makes no more than a card's sound, and a card turned up is
 * heard as its face comes round; what follows from it comes `TURN_S` later, once the card lies there.
 */
const TURN_S = 0.17;

export class PairsSound extends GameSound {
  private lies = TURN_S;
  /** With motion off a card is up at once, and so is what follows from it. */
  setStill(still: boolean) { this.lies = still ? 0 : TURN_S; }
  /** A card turned up: a thumb's flick, and it lies on the table. */
  flip() { this.cue('touch', (b) => { b.play('rustle', { hz: 600, long: 0.05, strong: 0.7 }); b.play('pof', { delay: 0.058, pitch: 1.9, strong: 0.5, long: 0.04 }); b.play('clack', { delay: 0.06, pitch: 0.62, strong: 0.2, gain: 0.35 }); }, { strong: 0.5 }); }
  /** Cards laid back down: softly, one just after the other. */
  back() { this.cue('soft', (b) => [0, 0.08].forEach((delay, i) => { b.play('gravel', { hz: 800, delay, long: 0.04, gain: 0.5 }); b.play('pof', { delay: delay + 0.03, pitch: 1.35 - 0.12 * i, strong: 0.2, gain: 0.8, long: 0.04 }); }), { strong: 0.15 }); }
  /** A pair: the two cards tapped together, and two notes, one over the other; a row of pairs lifts them. */
  pair(streak: number) {
    // (they climb seven steps and then go to and fro on top, never up to where it is thin)
    const n = streak > 7 ? 6 + (streak % 2) : Math.max(1, streak);
    this.cue('gain', (b) => {
      for (const delay of [0, 0.03]) b.play('clack', { delay, pitch: 0.6 + delay * 3, strong: 0.4, gain: 0.8 });
      b.play('step', { pitch: 1.1, strong: 0.5, gain: 4 });
      b.play('kalimba', { combo: n, delay: 0.035, strong: 0.5, long: 0.16 });
      b.play('kalimba', { combo: n + 2, delay: 0.11, strong: 0.5, long: 0.16 });
    }, { strong: 0.9, delay: this.lies });
  }
  /** Two that differ: nothing, looking is how the table is learnt; „mm-mm” only where they had been seen. */
  miss(mistake: boolean) { if (mistake) this.play('nope', { strong: 0.5, delay: this.lies + 0.08 }); }
  /** Two cards are marked to trade places: two fingers tap the table. */
  warn() { this.cue('call', (b) => { for (const delay of [0, 0.14]) { b.play('knock', { delay, pitch: 1.05, strong: 0.5 }); b.play('block', { delay, hz: 780, strong: 0.3, gain: 0.5 }); } }, { strong: 0.3 }); }
  /** Then they go, one past the other: two long strokes on the wood. */
  trade() { this.cue('touch', (b) => { b.play('whoosh', { hz: 480, to: 1.5, delay: 0.08, long: 0.42 }); b.play('cloth', { hz: 700, to: 1.3, delay: 0.08, long: 0.42, gain: 0.4 }); b.play('whoosh', { hz: 700, to: 0.7, delay: 0.32, long: 0.42, gain: 0.8 }); b.play('pof', { delay: 0.8, pitch: 1.5, strong: 0.3, gain: 0.7 }); }, { strong: 0.6 }); }
  /** The lantern is lit, once its pair is found: a match, and a chord that opens. */
  light() { this.cue('event', (b) => { b.play('spray', { hz: 1300, long: 0.12, gain: 0.8 }); [-5, -2, 2].forEach((step, i) => b.play('harp', { step, delay: 0.1 + i * 0.13, strong: 0.45, gain: 1 })); }, { strong: 0.4, delay: this.lies + 0.25 }); }
  /** The party table is laid: a skipping line, and two hands. */
  party() { this.cue('event', (b) => { b.play('shaker', { pitch: 0.7, strong: 0.5 }); ([[0, 0.014], [2, 0.16], [3, 0.24], [2, 0.4], [5, 0.48]] as const).forEach(([step, delay], i) => b.play('kalimba', { step, delay, strong: i % 2 ? 0.4 : 0.6 })); for (const delay of [0.16, 0.4]) b.play('clap', { delay, strong: 0.5, gain: 0.7 }); }, { strong: 0.6 }); }
  /** Endless: the table is cleared, a moment after its last pair. */
  boardDone() { this.play('cleared', { delay: this.lies + 0.28 }); }
  /** Cards dealt, one after another. */
  deal(n: number) { this.cue('soft', (b) => { for (let i = 0; i < Math.min(8, n / 2); i++) b.play('rustle', { hz: 1700 + 90 * i, delay: i * 0.036, long: 0.04, strong: 0.5, gain: 1 - i * 0.07 }); b.play('pof', { delay: 0.3, pitch: 1.5, strong: 0.2, gain: 0.5 }); }, { strong: 0.4 }); }
  /** A level won, once the last card has turned. */
  override win() { super.win(this.lies + 0.1); }
}
