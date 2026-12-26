import { GameSound } from '../../kit/sound';
import type { PowerKind } from '../engine/types';

/** A night over the garden (D-265): fireflies, burrs that open, a clay rocket on two breaths of air; the rest is the kit's. */
export class RocketSound extends GameSound {
  private row = 0;
  /** A firefly: small wings, and a tine for the how-manyth in a row (the multiplier stops at five, the row goes on). */
  firefly(multiplier: number) {
    this.row = multiplier > 4 ? Math.max(4, this.row) + 1 : multiplier;
    this.cue('gain', (b) => { b.play('flutter', { long: 0.12, gain: 1.2 }); b.play('kalimba', { combo: this.row, delay: 0.02, strong: 0.4, gain: 0.8, long: 0.2 }); });
  }
  /** Through a hoop: air, and what was asked for is done. */
  ring() { this.cue('event', (b) => { b.play('whoosh', { hz: 600, to: 1.8, long: 0.2, gain: 1.5 }); b.play('cleared', { delay: 0.06 }); }, { strong: 0.4 }); }
  override power(kind?: PowerKind) { if (kind === 'lantern') this.lantern(); else super.power(kind); }
  /** The lantern is lit: a match, and three strings let ring. */
  lantern() { this.big(); this.cue('event', (b) => { b.play('power'); b.play('rustle', { pitch: 0.8, delay: 0.18, long: 0.12, strong: 0.7, gain: 1.4 }); [-5, -2, 2].forEach((step, i) => b.play('harp', { step, delay: 0.32 + i * 0.03, strong: 0.5 })); }); }
  /** A burr opens into a flower: paper petals, and two tines, higher for each one more. */
  bloom(multiplier: number) { this.cue('gain', (b) => { b.play('rustle', { long: 0.08, strong: 0.3 }); b.play('kalimba', { combo: multiplier, delay: 0.02, strong: 0.4, long: 0.1 }); b.play('kalimba', { combo: multiplier + 2, delay: 0.08, strong: 0.5, long: 0.13 }); }, { strong: 0.8 }); }
  /** Stars begin to fall: bells that come down, each softer, far away. */
  starfall() { this.cue('event', (b) => { b.play('whoosh', { hz: 1100, to: 0.55, long: 0.44 }); [8, 7, 6, 5].forEach((step, i) => b.play('bell', { step, delay: i * 0.1, strong: 0.45 - i * 0.07, gain: 1 - i * 0.12 })); b.play('kalimba', { step: 4, delay: 0.4, strong: 0.3, gain: 0.7 }); }, { strong: 0.3 }); }
  /** One is caught, in cloth. */
  star() { this.cue('gain', (b) => { b.play('cloth', { long: 0.06, gain: 1.4 }); b.play('bell', { step: 7, delay: 0.02, strong: 0.4, long: 0.18 }); }, { strong: 0.8 }); }
  /** Clay on stone, harder the faster it came (1.6 and up), and grit. */
  bump(speed: number) { const hard = Math.min(1, Math.max(0, (speed - 1.6) / 4)); this.cue('bump', (b) => { b.play('pot', { pitch: 1 - 0.15 * hard, strong: 0.3 + 0.7 * hard, long: 0.07 }); b.play('gravel', { long: 0.1, strong: hard, gain: 1.2 }); }, { strong: hard }); }
  /** Down on the pad: in moss, with a long breath out; or hard, on two clay legs and a spring. What comes after it is the win. */
  land(soft: boolean) {
    if (soft) this.cue('event', (b) => { b.play('pof', { pitch: 0.85, strong: 0.6, gain: 1.2 }); b.play('rustle', { pitch: 0.8, long: 0.08, gain: 1.2 }); b.play('whoosh', { hz: 640, to: 0.5, long: 0.2, delay: 0.03 }); b.tune('marimba', [0, 2], { delay: 0.1, every: 0.09, strong: 0.5 }); }, { strong: 0.2 });
    else this.cue('bump', (b) => { b.play('pot', { pitch: 0.95, strong: 0.7, long: 0.05 }); b.play('pot', { pitch: 1.05, delay: 0.045, strong: 0.5, long: 0.05 }); b.play('creak', { hz: 520, to: 0.8, delay: 0.08, long: 0.12, gain: 0.8 }); }, { strong: 0.6 });
  }
  private held = 0;
  private breath = -1e9;
  /**
   * One breath of the engines (the game asks again and again while they are held, each well over the end of the last, so it is
   * one long one): deeper and fuller with both. It is there when the thumb goes down, and then nearly goes: the ear rests.
   */
  thrust(both: boolean) {
    const now = performance.now();
    if (now - this.breath > 300) this.held = now;
    this.breath = now;
    const gone = Math.min(1, Math.max(0, (now - this.held - 700) / 500));
    this.play('whoosh', { hz: both ? 460 : 620, to: 0.97, long: 0.3, as: 'hum', strong: (both ? 0.3 : 0.1) * (1 - gone) - 0.6 * gone });
  }
  /** Down into a heap of leaves. */
  override crash() { this.big(); this.cue('bump', (b) => { b.play('crash'); b.play('rustle', { long: 0.24, strong: 0.8, gain: 1.4 }); b.play('pot', { delay: 0.05, pitch: 1.2, strong: 0.3, gain: 0.5, long: 0.05 }); }, { strong: 0.8 }); }
}
