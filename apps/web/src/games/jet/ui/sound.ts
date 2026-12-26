import type { Score } from '@/platform/audio/band/cues';
import { GameSound } from '../../kit/sound';
import type { PowerKind } from '../engine/types';
import { CONE_DOWN } from '../render/spin';

/** The stars of a road, one bell after the other: up, and round again. */
const STARS = [5, 6, 7, 8, 7, 6];

/** A light car on two puffs of air (D-265): strawberries, cloth flags, jelly, a road of stars; the rest is the kit's. */
export class JetSound extends GameSound {
  private row = 0;
  private stars = 0;
  private puffs = 0;
  private puffed = 0;
  /** A strawberry: small, soft and wet, and a string for the how-manyth in a row (the multiplier stops at five, the row goes on). */
  berry(multiplier: number) {
    this.row = multiplier > 4 ? Math.max(4, this.row) + 1 : multiplier;
    this.cue('gain', (b) => { squish(b); b.play('harp', { combo: this.row, delay: 0.02, strong: 0.45, gain: 0.5, long: 0.09 }); }, { strong: 0.3 });
  }
  golden() { this.cue('event', (b) => { squish(b); b.play('golden', { delay: 0.05 }); }); }
  /** A thruster lights: a puff of air through a tube, the left one a little darker. It is heard two hundred times a minute: pressed fast, it grows softer. */
  thrust(side: 'left' | 'right' | 'both') {
    const now = performance.now();
    this.puffs = Math.max(0, this.puffs - (now - this.puffed) / 400) + 1;
    this.puffed = now;
    this.play('whoosh', { hz: { left: 480, both: 510, right: 545 }[side], to: 1.25, long: 0.08, as: 'hum', strong: this.puffs > 4 ? 0.3 : 0.8 });
  }
  override power(kind?: PowerKind) { if (kind === 'jelly') this.jelly(); else super.power(kind); }
  /** All of it turns to jelly: a wobble that settles. */
  jelly() { this.big(); this.cue('event', (b) => { b.play('power'); [-3, -2, -3, -2].forEach((step, i) => b.play('bounce', { step, delay: 0.2 + i * 0.09, strong: 0.7 - i * 0.18, gain: 1 - i * 0.18, long: 0.09 })); }); }
  /** Through the jelly: a round, wet „blob”, higher for each one more. */
  splash(multiplier: number) { const step = Math.min(5, multiplier); this.cue('gain', (b) => { b.play('splash', { pitch: 0.8, strong: 0.1, long: 0.06 }); b.play('bounce', { step: step - 4, strong: 0.5, long: 0.14, gain: 0.8 }); b.play('drop', { step: step - 1, delay: 0.05, strong: 0.7, gain: 0.8 }); }, { strong: 0.7 }); }
  /** The star road: seeds that swell, and light all along it. */
  starRoad() { this.stars = 0; this.cue('event', (b) => { [0, 0.09, 0.18].forEach((delay, i) => b.play('shaker', { delay, strong: 0.2 + i * 0.25 })); b.play('sparkle', { delay: 0.06, strong: 0.8 }); b.tune('bell', [5, 7, 8], { delay: 0.16, every: 0.09, strong: 0.4 }); }); }
  /** One star of it, up to three a second: a tick of a small bell. All of them together are the tune. */
  star(multiplier: number) { if (multiplier < 2) this.stars = 0; const step = STARS[this.stars++ % STARS.length]; this.cue('gain', (b) => { b.play('clack', { pitch: 1.2, strong: 0.4, gain: 1.1 }); b.play('bell', { step, strong: 0.3, long: 0.08 }); }, { strong: 0.2 }); }
  /** Through a gate: its two flags. */
  gate() { this.cue('soft', (b) => { b.play('flutter', { pitch: 0.7, long: 0.06 }); b.play('cloth', { long: 0.04, hz: 700, delay: 0.045, gain: 0.8 }); }, { strong: 0.1 }); }
  /** Against a kerb: rubber over its ribs. */
  kerb() { this.cue('bump', (b) => { for (let i = 0; i < 4; i++) b.play('knock', { hz: 480 + i * 20, delay: i * 0.024, strong: 0.5 - i * 0.1, gain: 0.7, long: 0.02 }); b.play('pof', { pitch: 1.1, strong: 0.7 }); }, { strong: 0.4 }); }
  /** Into a stack of tyres; and the cone that flew comes down on the road and hops once more (render/spin.ts). */
  override crash() {
    this.big();
    this.cue('bump', (b) => { b.play('crash'); b.play('bounce', { pitch: 0.95, strong: 0.2, gain: 0.35, long: 0.1 }); }, { strong: 0.8 });
    this.cue('soft', (b) => CONE_DOWN.forEach((at, i) => b.play('knock', { pitch: 1.35 - i * 0.2, delay: at - CONE_DOWN[0], strong: 0.5 - i * 0.3 })), { strong: 0.8, delay: CONE_DOWN[0] });
  }
}
function squish(b: Score) { b.play('splash', { pitch: 0.9, strong: 0.3, long: 0.04 }); b.play('pop', { pitch: 1.35, delay: 0.012, strong: 0.4, long: 0.03 }); }
