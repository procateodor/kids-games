import { GameSound } from '../../kit/sound';

/**
 * Pairs' own blips, on the shared ones (kit/sound.ts: the countdown, the click, win and lose): a card turned up, cards
 * turned back, a pair (higher the longer the row of pairs), two that differ, the trade of places and a finished board.
 */
export class PairsSound extends GameSound {
  flip() { this.tone(540, 0.05, { type: 'triangle', to: 760, gain: 0.08 }); }
  back() { this.tone(430, 0.06, { type: 'triangle', to: 300, gain: 0.05 }); }
  pair(streak: number) {
    const base = 587 * Math.pow(1.122, Math.min(5, Math.max(1, streak)) - 1);
    this.tone(base, 0.1, { type: 'triangle', delay: 0.1, gain: 0.18 });
    this.tone(base * 1.5, 0.18, { type: 'triangle', delay: 0.19, gain: 0.18 });
  }
  /** Two that differ: a soft low note, and a lower one after it when it was a mistake. */
  miss(mistake: boolean) {
    this.tone(250, 0.12, { type: 'sine', to: 215, delay: 0.14, gain: 0.12 });
    if (mistake) this.tone(196, 0.16, { type: 'sine', to: 165, delay: 0.27, gain: 0.12 });
  }
  /** Two cards are marked to trade places; then they go. */
  warn() { [740, 740].forEach((f, i) => this.tone(f, 0.07, { type: 'square', delay: i * 0.14, gain: 0.05 })); }
  trade() { this.tone(380, 0.5, { type: 'sine', to: 720, gain: 0.06 }); this.tone(720, 0.5, { type: 'sine', to: 380, gain: 0.05 }); }
  /** The lantern is lit: a warm chord that opens slowly. */
  light() { [392, 494, 587, 784].forEach((f, i) => this.tone(f, 0.5, { type: 'sine', delay: 0.32 + i * 0.09, gain: 0.09 })); }
  /** The party table is laid. */
  party() { [587, 740, 880, 740, 1175].forEach((f, i) => this.tone(f, 0.12, { type: 'triangle', delay: i * 0.09, gain: 0.13 })); }
  boardDone() { [523, 659, 784].forEach((f, i) => this.tone(f, 0.16, { type: 'triangle', delay: 0.3 + i * 0.09, gain: 0.16 })); }
}
