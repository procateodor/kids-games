import type { Score } from '@/platform/audio/band/cues';
import { GameSound } from '../../kit/sound';
import type { FruitKind } from '../engine/types';

/** How small a fruit sounds beside an apple. */
const SMALL: Record<FruitKind, number> = { apple: 1, carrot: 1.15, berry: 1.5, acorn: 1.75 };

/** An orchard, and a basket of wicker (D-265): fruit that lands in it or on the grass, the wind, a stork; the rest is the kit's. */
export class CatchSound extends GameSound {
  /** Into the wicker, by its size; what was asked for has its note, a step up for each one more in a row. */
  catch(combo: number, kind: FruitKind = 'apple') { this.cue('gain', (b) => { basket(b, SMALL[kind]); b.play('marimba', { combo, delay: 0.02, strong: 0.5, gain: 0.5, long: 0.16 }); }, { strong: 0.8 }); }
  /** One the goal does not ask for: the same, without a note. */
  other(kind: FruitKind = 'apple') { this.cue('touch', (b) => basket(b, SMALL[kind]), { strong: 0.4 }); }
  golden() { this.cue('event', (b) => { basket(b, 1); b.play('golden', { delay: 0.05 }); }); }
  /** A rotten one: a squelch, and mm-mm. */
  rotten() { this.cue('bump', (b) => { b.play('splash', { pitch: 0.55, strong: 0.2, long: 0.07 }); b.play('pof', { pitch: 1.2, strong: 0.8, gain: 1.2 }); b.play('nope', { delay: 0.13 }); }, { strong: 0.5 }); }
  /** The umbrella takes it: stretched cloth, and all is well. */
  override shield() { this.big(); this.cue('event', (b) => { b.play('drum', { pitch: 1.7, strong: 0.5, long: 0.09 }); b.play('cloth', { long: 0.08, gain: 1.6 }); b.play('kalimba', { step: 3, delay: 0.09, strong: 0.45 }); b.play('kalimba', { step: 2, delay: 0.19, strong: 0.4 }); }, { strong: 0.3 }); }
  /** On the grass, by its size. */
  miss(kind: FruitKind = 'apple') { this.cue('soft', (b) => { b.play('thud', { pitch: 1.25 * Math.sqrt(SMALL[kind]), strong: 0.5, long: 0.09, gain: 1.4 }); b.play('rustle', { pitch: 0.8, delay: 0.015, long: 0.07, gain: 1.2 }); }, { strong: 0.4 }); }
  /** The trampoline throws a fruit up. */
  bounce() { this.cue('touch', (b) => { b.play('bounce', { pitch: 1.15, strong: 0.6, long: 0.12 }); b.play('creak', { hz: 620, to: 1.3, long: 0.06, gain: 0.7 }); b.play('cloth', { hz: 900, long: 0.04, gain: 0.8 }); }, { strong: 1 }); }
  /** The stork claps its beak, faster and faster. */
  stork() { this.cue('event', (b) => { for (let i = 0, delay = 0; i < 9; i++, delay += 0.085 - i * 0.006) { b.play('knock', { hz: 800 + (i % 2) * 70, delay, strong: 0.4 + i * 0.04, long: 0.03 }); b.play('clack', { pitch: 0.8, delay, strong: 0.3, gain: 0.5 }); } }, { strong: 0.1 }); }
  /** The great melon: one big hollow knock, the wicker under it, and one deep chord. */
  melon() { this.cue('event', (b) => { b.play('drum', { pitch: 1.25, strong: 0.6, gain: 0.5 }); b.play('knock', { pitch: 0.95, strong: 0.7, gain: 1.4 }); b.play('creak', { hz: 620, to: 0.8, delay: 0.05, long: 0.16 }); [-5, -2, 0].forEach((step, i) => b.play('marimba', { step, delay: 0.03 + i * 0.012, strong: 0.6, gain: 0.5 + i * 0.35 })); }, { strong: 0.9 }); }
  /** A fruit leaves its bough, fifty times a minute. */
  rustle() { this.play('rustle', { pitch: 0.55, long: 0.06, as: 'hum', strong: 0.2 }); }
  /** Wind through the leaves: it tells where to run. */
  gust() { this.cue('call', (b) => { b.play('whoosh', { hz: 520, to: 1.6, long: 0.56 }); b.play('rustle', { delay: 0.1, long: 0.44, strong: 0.6, gain: 1.3 }); }, { strong: 0.4 }); }
}
function basket(b: Score, small: number) { b.play('pof', { pitch: 1.2 * Math.sqrt(small), strong: 0.6 }); b.play('creak', { hz: 760 * Math.sqrt(small), delay: 0.01, long: 0.05, strong: 0.4, gain: 0.8 }); }
