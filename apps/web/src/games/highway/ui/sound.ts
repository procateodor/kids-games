import type { Score } from '@/platform/audio/band/cues';
import { GameSound } from '../../kit/sound';
import type { PowerKind } from '../engine/types';
import { HORN } from '../render/shunt';

/** Toy cars on a country road (D-265): a carrot snapped, wooden wheels, straw, and horns that are rubber bulbs; the rest is the kit's. */
export class HighwaySound extends GameSound {
  private row = 0;
  private hoots = 0;
  /** A carrot: a hard, fresh snap in two, and a bar for the how-manyth in a row (the multiplier stops at five, the row goes on). */
  carrot(multiplier: number) {
    this.row = multiplier > 4 ? Math.max(4, this.row) + 1 : multiplier;
    this.cue('gain', (b) => { snap(b); b.play('marimba', { combo: this.row, delay: 0.012, strong: 0.4, gain: 0.4, long: 0.05 }); }, { strong: 0.2 });
  }
  golden() { this.cue('event', (b) => { snap(b); b.play('golden', { delay: 0.07 }); }); }
  /** Air and wheels, a shade darker to one side: never as if one side were the better one. */
  lane(dir: -1 | 1) { this.cue('touch', (b) => { b.play('whoosh', { hz: dir < 0 ? 520 : 600, to: 1.2, long: 0.08 }); for (const i of [0, 1, 2]) b.play('knock', { pitch: 1.2 + i * 0.05, delay: 0.02 + i * 0.024, strong: 0.2, gain: 0.35 - i * 0.07, long: 0.02 }); }, { strong: 0.4 }); }
  /** Over a chalk daisy at the start: a puff of chalk, and four tines, one up from the other. */
  daisy(i: number) { this.cue('gain', (b) => { b.play('cloth', { long: 0.08, gain: 0.8 }); b.play('kalimba', { step: [0, 2, 3, 5][i & 3], delay: 0.015, strong: 0.5, long: 0.2 }); }, { strong: 0.7 }); }
  /** Into a bale of straw; then the other driver's horn, surprised, as his picture sounds it. */
  override crash() {
    this.big();
    this.cue('bump', (b) => { b.play('crash'); b.play('rustle', { pitch: 0.8, long: 0.24, strong: 1, gain: 1.6 }); }, { strong: 0.8 });
    this.cue('soft', (b) => HORN.forEach((at, i) => { b.play('horn', { step: -3, delay: at - HORN[0], gain: i ? 0.6 : 0.8, long: 0.09 }); b.play('horn', { step: -2, delay: at - HORN[0], gain: i ? 0.5 : 0.7, long: 0.09 }); }), { strong: 1, delay: HORN[0] });
  }
  /** The car's own little horn, when it is tapped: two hoots, now this way, now that. */
  honk() { const [one, two] = [[0, 0], [0, 2], [2, 0], [0, 3], [1, 1]][this.hoots++ % 5]!; this.cue('touch', (b) => { b.play('horn', { step: one, long: 0.08, strong: 0.6 }); b.play('horn', { step: two, delay: 0.12, long: 0.09, strong: 0.7 }); }, { strong: 1 }); }
  override power(kind?: PowerKind) { if (kind === 'siren') this.siren(); else super.power(kind); }
  /** The cars will make way: no siren, a tricycle's bell, ding-ding and ding-ding. */
  siren() {
    this.big();
    this.cue('event', (b) => { b.play('power'); [0.2, 0.29, 0.47, 0.56].forEach((delay, i) => b.play('bell', { step: i % 2 ? 2 : 3, delay, strong: 0.6, gain: 1.2 })); b.play('shaker', { delay: 0.47, strong: 0.5 }); }, { strong: 0.5 });
  }
  /** A car makes way: one small hoot, from far off. */
  way() { this.cue('soft', (b) => { b.play('horn', { step: -2, long: 0.09, strong: 0.2 }); b.play('whoosh', { hz: 640, to: 0.8, long: 0.12, gain: 0.3 }); }); }
  /** The carrot truck: its little tune on the horn, wheels under it. */
  visit() { this.cue('event', (b) => { b.tune('horn', [0, 2, 0, 3], { every: 0.15, long: 0.11, strong: 0.6 }); b.play('gravel', { long: 0.6, gain: 1.2 }); }, { strong: 0.5 }); }
  /** A car is left behind, fifty times a minute: a little gravel, and no more. */
  pass() { this.play('gravel', { pitch: 0.7, long: 0.06, as: 'hum', strong: 0.4 }); }
}
function snap(b: Score) { b.play('crack', { pitch: 0.95, strong: 0.6 }); b.play('crack', { pitch: 1.2, delay: 0.045, strong: 0.3, gain: 0.7, long: 0.03 }); }
