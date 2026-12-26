import { GameSound } from '../../kit/sound';
import { FLY_MS, NEXT_MS, WAIT_MS } from '../render/row';
import type { LookId } from '../looks';

/** What a thing falls into: one of the looks' containers, or the wicker basket for what is „not ours”. */
export type Into = LookId | 'basket';

/**
 * The Pantry's own sounds, on the band every game shares (kit/sound.ts): wood, glass, wicker, paper labels. Every one is
 * soft: the game is a three-year-old's. What is heard first is a thing landing in what it lands in, WHEN it lands; the
 * note over it climbs with the row, so a round without a slip is a small tune.
 */
export class TidySound extends GameSound {
  /** Taken from the table: a wooden toy, or a fruit. */
  lift(food = false) {
    this.cue('touch', (b) => { if (food) b.play('pof', { pitch: 1.35, strong: 0.2, long: 0.05 }); else b.play('knock', { pitch: 1.55, strong: 0.2, long: 0.04 }); b.play('whoosh', { hz: 700, to: 1.4, long: 0.08, gain: 0.35 }); }, { strong: 0.4 });
  }
  /** Set down on the wood again, `after` seconds later. */
  down(after = 0, food = false) { this.cue('touch', (b) => { b.play('step', { pitch: 1.2, strong: 0.4, gain: 1.6 }); b.play('knock', { pitch: food ? 0.95 : 1.2, strong: 0.25, long: 0.07 }); if (food) b.play('pof', { pitch: 1.2, gain: 0.7 }); }, { strong: 0.4, delay: after }); }
  /** A thing in its container `after` seconds later, when it is seen to land; a golden one rings; the last that goes in is followed by the lid. */
  right(streak: number, golden: boolean, into: Into = 'jars', after = 0, full = false) {
    this.cue(golden ? 'event' : 'gain', (b) => {
      if (into === 'jars') { b.play('step', { pitch: 1.3, strong: 0.5, gain: 2 }); b.play('clink', { hz: 1480, strong: 0.2, gain: 0.5, long: 0.08 }); b.play('pot', { pitch: 1.35, strong: 0.4, long: 0.09 }); }
      else if (into === 'crates') { b.play('step', { pitch: 0.9, strong: 0.5, gain: 2 }); b.play('knock', { pitch: 0.95, strong: 0.45, long: 0.1 }); }
      else if (into === 'pots') b.play('pot', { pitch: 0.85, strong: 0.5, long: 0.12 });
      else { b.play('rustle', { hz: 1500, long: 0.08, gain: 1.6 }); b.play('pof', { pitch: 1.15, strong: 0.5 }); }
      if (golden) b.play('golden', { delay: 0.04 }); else b.play('kalimba', { combo: streak, delay: 0.02, strong: 0.4, gain: 0.75, long: 0.18 });
      if (full) b.play('knock', { pitch: 1.4, delay: 0.17, strong: 0.2, gain: 0.45, long: 0.05 });
    }, { strong: golden ? 0.3 : 0.5, delay: after });
  }
  /** Not there: the lid shuts under it, and „mm-mm”. */
  wrong(after = 0) { this.cue('soft', (b) => { b.play('knock', { pitch: 1.4, strong: 0.2, gain: 0.35, long: 0.05 }); b.play('nope', { delay: 0.01 }); }, { delay: after }); }
  /** A thing left to go round the shelf: a little wooden wheel, turning once. */
  lap() { this.cue('hum', (b) => { b.play('creak', { hz: 620, to: 1.15, long: 0.16 }); b.play('clack', { pitch: 0.7, delay: 0.16, strong: 0.2, gain: 0.4 }); }, { strong: 0.7 }); }
  /** A round done, once its last thing has landed; without a slip two hands clap for it. */
  round(clean: boolean, after = 0) {
    this.cue('event', (b) => { b.play('cleared'); if (clean) for (const delay of [0.32, 0.46]) b.play('clap', { delay, strong: 0.5, gain: 0.8 }); }, { strong: clean ? 0.6 : 0.35, delay: after });
  }
  /** `n` full containers put away on the wall's shelf: each knocks on the wood as it comes to stand there. */
  shelve(n: number, into: Into = 'jars') {
    this.cue('touch', (b) => {
      for (let i = 0; i < n; i++) { const delay = (i * NEXT_MS) / 1000; b.play('knock', { delay, pitch: 1.1 + 0.12 * i, strong: 0.3, long: 0.05 }); if (into === 'jars') b.play('clink', { delay, hz: 1250 + 130 * i, strong: 0.1, gain: 0.3, long: 0.05 }); else if (into === 'pots') b.play('pot', { delay, gain: 0.5, long: 0.06 }); }
    }, { strong: 0.6, delay: (WAIT_MS + FLY_MS) / 1000 });
  }
  /** The labels turn over, paper after paper: look! */
  flip() {
    this.cue('event', (b) => { for (let i = 0; i < 4; i++) { b.play('rustle', { hz: 900 + 70 * i, delay: i * 0.055, long: 0.06, gain: 1 }); b.play('pof', { delay: i * 0.055 + 0.03, pitch: 1.5 + 0.1 * i, strong: 0.3, gain: 0.8, long: 0.05 }); } b.tune('kalimba', [1, 3], { delay: 0.26, every: 0.13, strong: 0.35 }); }, { strong: 0.2 });
  }
  /** New things poured out on the table, or the shelf that starts to turn. */
  deal(shelf = false) {
    if (shelf) this.cue('soft', (b) => { b.play('creak', { hz: 560, to: 1.2, long: 0.2 }); b.play('knock', { delay: 0.18, strong: 0.2, gain: 0.5 }); }, { strong: 0.3 });
    else this.cue('soft', (b) => [0, 0.09, 0.16].forEach((delay, i) => b.play('knock', { delay, pitch: [1.1, 1.45, 1.25][i], strong: 0.3, gain: [1, 0.7, 0.85][i], long: 0.06 })), { strong: 0.6, delay: 0.21 });
  }
  /** A level is won: the shared tune, once the last thing has landed; no louder than a small child's game should be. */
  override win(after = 0) { this.big(); this.play('win', { gain: 0.7, delay: after }); }
}
