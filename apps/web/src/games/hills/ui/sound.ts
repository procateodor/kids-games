import { GameSound } from '../../kit/sound';
import type { PowerKind } from '../engine/types';

const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** A small wooden car on soft hills (D-265): acorns in a bowl, springs, balloons, a motor like a spinning wheel; the rest is the kit's. */
export class HillsSound extends GameSound {
  private row = 0;
  private held = 0;
  private beat = -1e9;
  /** An acorn into a wooden bowl, and a bar for the how-manyth in a row (the multiplier stops at five, the row goes on). */
  acorn(multiplier: number) {
    this.row = multiplier > 4 ? Math.max(4, this.row) + 1 : multiplier;
    this.cue('gain', (b) => { b.play('knock', { hz: 1050, strong: 0.5, long: 0.03 }); b.play('clack', { pitch: 1.15, strong: 0.5, gain: 0.8 }); b.play('marimba', { combo: this.row, delay: 0.015, strong: 0.45, gain: 0.45, long: 0.08 }); }, { strong: 0.2 });
  }
  /** The golden acorn of a cloud. */
  golden() { this.cue('event', (b) => { b.play('golden', { delay: 0.05 }); }); }
  /** The body meets the land, by how fast (it is told from 3.4 up): soil, and the wood over it. */
  thud(speed: number) { const hard = clamp((speed - 3.2) / 4); this.cue('bump', (b) => { b.play('thud', { pitch: 1.35 - 0.35 * hard, strong: 0.3 + 0.3 * hard, long: 0.1, gain: 0.8 }); b.play('knock', { pitch: 0.95 - 0.15 * hard, delay: 0.006, strong: 0.2 + 0.6 * hard, gain: 0.7 + 0.8 * hard, long: 0.05 }); b.play('gravel', { pitch: 0.7, long: 0.06, gain: 0.7 + 0.5 * hard }); }, { strong: 0.1 + 0.4 * hard }); }
  override power(kind?: PowerKind) { if (kind === 'balloon') this.balloons(); else super.power(kind); }
  /** The balloons: three puffs into rubber, each higher, and up it goes. */
  balloons() { this.big(); this.cue('event', (b) => { b.play('power'); [-3, -2, 0].forEach((step, i) => b.play('squeak', { step, to: 1.25, delay: 0.2 + i * 0.1, long: 0.08, strong: 0.4, gain: 0.7 })); b.play('whoosh', { hz: 480, to: 1.8, delay: 0.38, long: 0.36, gain: 1.6 }); }); }
  /** They let go: three corks, going down. */
  pops() { this.cue('event', (b) => [1.35, 1.1, 0.9].forEach((pitch, i) => { b.play('pop', { pitch, delay: i * 0.085, strong: 0.5 }); b.play('cloth', { hz: 1100 * pitch, delay: i * 0.085, long: 0.03, gain: 0.8 }); }), { strong: 0.1 }); }
  /** A rainbow under the wheels: a hand along all the tines. */
  rainbow() { this.cue('event', (b) => { [0, 0.09, 0.17, 0.24, 0.3, 0.355].forEach((delay, step) => b.play('kalimba', { step, delay, strong: step > 4 ? 0.7 : 0.45 })); [0, 0.12, 0.24, 0.355].forEach((delay, i) => b.play('shaker', { delay, strong: 0.2 + i * 0.2, gain: 0.8 })); }, { strong: 0.6 }); }
  /** A jump that came down well: the wheels, the springs, and then two strings (they wait for the knock of the landing). */
  jump() {
    this.cue('touch', (b) => { b.play('thud', { pitch: 1.5, strong: 0.4, long: 0.06 }); b.play('thud', { pitch: 1.6, delay: 0.04, strong: 0.4, long: 0.06 }); }, { strong: 1 });
    this.cue('gain', (b) => { b.play('bounce', { pitch: 1.2, strong: 0.3, gain: 0.4, long: 0.08 }); b.tune('harp', [-2, 0], { every: 0.08, strong: 0.55, long: 0.12 }); }, { strong: 0.8, delay: 0.08 });
  }
  /** The springs wound a turn: a wooden ratchet, three clicks rising, and the coil hums; it waits for the landing's own knock. */
  wind(n: number) { this.cue('gain', (b) => { [0, 1, 2].forEach((i) => b.play('clack', { pitch: 0.95 + n * 0.12 + i * 0.1, delay: i * 0.055, strong: 0.35 + i * 0.08, gain: 0.8 })); b.play('bounce', { pitch: 0.9 + n * 0.15, delay: 0.17, strong: 0.35, gain: 0.5, long: 0.1 }); }, { strong: 0.7, delay: 0.16 }); }
  /** They let go: a low soft boing that rises, and the air. */
  leap(n: number) { this.cue('event', (b) => { b.play('bounce', { pitch: 0.75, to: 1.5 + n * 0.2, strong: 0.55, long: 0.24 }); b.play('thud', { pitch: 1.3, strong: 0.35, long: 0.06 }); b.play('whoosh', { hz: 420, to: 1.9, delay: 0.05, long: 0.24 + n * 0.06, gain: 1.2 }); }, { strong: 0.5 }); }
  /** Up on its tail: the wood bends and asks. */
  rear() { this.play('creak', { hz: 430, to: 1.8, long: 0.22, strong: 0.6, as: 'soft' }); }
  /** Down on its wheels again: well saved. */
  saved() { this.cue('gain', (b) => { b.play('thud', { pitch: 1.5, strong: 0.4, long: 0.06 }); b.tune('harp', [2, 3], { delay: 0.04, every: 0.08, strong: 0.5, long: 0.12 }); }); }
  /** A hilltop of the endless road: done, and on it goes; the wind up there. */
  summit() { this.cue('event', (b) => { b.play('cleared'); b.play('whoosh', { hz: 700, to: 1.4, long: 0.4, gain: 1.2 }); }, { strong: 0.7 }); }
  /**
   * The motor while the gas is held (the game asks again and again): small beats of a wooden wheel, higher the faster it goes. It is
   * there when the foot goes down, and then nearly goes, one beat of its three: the ear rests.
   */
  engine(speed: number) {
    const now = performance.now();
    if (now - this.beat > 400) this.held = now;
    this.beat = now;
    const hz = 460 + Math.min(9, Math.abs(speed)) * 34, gone = clamp((now - this.held - 700) / 500);
    this.cue('hum', (b) => { for (const i of gone < 1 ? [0, 1, 2] : [0]) { b.play('putt', { hz: hz * (i === 1 ? 1.06 : 1), delay: i * 0.04, strong: 0.5, long: 0.03 }); b.play('clack', { pitch: 0.7, delay: i * 0.04, strong: 0.2, gain: 0.3 }); } }, { strong: 0.8 - 1.9 * gone });
  }
  /** On its back in the grass, and one wheel that still ticks to rest. */
  override crash() {
    this.big();
    this.cue('bump', (b) => { b.play('crash'); b.play('knock', { pitch: 0.8, strong: 0.5, gain: 0.5 }); b.play('rustle', { long: 0.2, gain: 1.2 }); }, { strong: 0.8 });
    this.cue('hum', (b) => [0, 0.06, 0.13, 0.22, 0.34, 0.5].forEach((delay, i) => b.play('clack', { pitch: 0.75, delay, strong: 0.5 - i * 0.08 })), { delay: 0.32, strong: 0.9 });
  }
}
