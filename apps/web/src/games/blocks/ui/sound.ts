import { GameSound } from '../../kit/sound';

/**
 * Patches' own blips, on the shared ones (kit/sound.ts: the countdown, the click, win and lose): a patch taken in
 * hand, planted, put back or refused, a pick (higher with every bed and every step of the chain) and a new deal.
 */
export class BlocksSound extends GameSound {
  take() { this.tone(520, 0.05, { type: 'sine', to: 700, gain: 0.07 }); }
  plant() { this.tone(210, 0.09, { type: 'triangle', to: 150, gain: 0.16 }); this.tap(0.07); }
  back() { this.tone(420, 0.07, { type: 'sine', to: 300, gain: 0.06 }); }
  nope() { this.tone(170, 0.11, { type: 'square', to: 130, gain: 0.05 }); }
  deal() { this.tone(760, 0.05, { type: 'sine', gain: 0.04 }); }
  /** A pick: one note a bed, the whole of it a step higher for every step of the chain. */
  pick(beds: number, chain: number) {
    const base = 523 * Math.pow(1.122, Math.min(6, chain - 1));
    [1, 1.26, 1.5, 2].slice(0, Math.min(4, beds + 1)).forEach((k, i) => this.tone(base * k, 0.16, { type: 'triangle', delay: i * 0.07, gain: 0.15 }));
  }
  /** A boost comes to help: something sprouts, and a small bell. */
  rescue() { this.tone(330, 0.22, { type: 'sine', to: 740, gain: 0.12 }); [988, 1319].forEach((f, i) => this.tone(f, 0.16, { type: 'triangle', delay: 0.2 + i * 0.09, gain: 0.12 })); }
  sweep() { [784, 988, 1175, 1568].forEach((f, i) => this.tone(f, 0.14, { type: 'triangle', delay: 0.2 + i * 0.06, gain: 0.14 })); }
  /** The record falls in the middle of a run: three short notes and a long high one, as a trumpet would. */
  record() { [784, 784, 784].forEach((f, i) => this.tone(f, 0.08, { type: 'triangle', delay: 0.06 + i * 0.11, gain: 0.14 })); this.tone(1175, 0.4, { type: 'triangle', delay: 0.42, gain: 0.16 }); }
}
