import { GameSound } from '../../kit/sound';

/** Soft garden soil, clay pots, a feather (D-265), and creatures that giggle like small clay birds; the rest is the kit's. */
export class MolesSound extends GameSound {
  private giggles = 0;
  /** A feather, and the giggle it gets: two or three puffs, a step up for each one more in a row. */
  tickle(combo: number, gold = false) {
    const more = this.giggles++ % 3 === 2;
    this.cue(gold ? 'event' : 'gain', (b) => {
      b.play('cloth', { hz: 1700, long: 0.05, gain: 1.3 });
      b.play('pipe', { combo, delay: 0.02, long: 0.06, strong: 0.6 });
      b.play('pipe', { combo: combo + 1, delay: 0.09, long: 0.06, strong: 0.6 });
      if (more) b.play('pipe', { combo, delay: 0.155, long: 0.05, strong: 0.5, gain: 0.8 });
      if (gold) b.play('golden', { delay: 0.17 });
    });
  }
  /** The soil stirs, and says where to look. */
  stir() { this.play('gravel', { pitch: 0.8, long: 0.1, as: 'hum', strong: 1 }); }
  /** One comes out: soil parted by something round. */
  pop() { this.cue('touch', (b) => { b.play('pop', { pitch: 0.95, strong: 0.3, long: 0.06 }); b.play('gravel', { pitch: 0.9, long: 0.05, gain: 0.8 }); }, { strong: 0.3 }); }
  /** A friend comes out and says hello, not me: two strings, for the clay pipe is only ever a mole. */
  wave() { this.tune('harp', [2, 3], { every: 0.08, long: 0.08, strong: 0.15, as: 'touch' }); }
  /** A pot knocked off: hollow, and it rolls on the soil. */
  pot() { this.cue('gain', (b) => { b.play('pot', { pitch: 1.2, strong: 0.8 }); b.play('pot', { pitch: 1.4, delay: 0.09, strong: 0.4, gain: 0.6 }); b.play('gravel', { delay: 0.05, long: 0.08, gain: 0.8 }); }, { strong: 0.5 }); }
  /** A sleepy one goes back: a long breath. */
  yawn() { this.cue('soft', (b) => { b.play('whoosh', { hz: 760, to: 0.65, long: 0.26, gain: 1.4 }); b.play('pipe', { step: -1, to: 0.84, delay: 0.02, long: 0.2, strong: 0.2, gain: 0.5 }); }, { strong: 0.7 }); }
  /** A friend was tapped: „oh!”, and a hand on the drum. */
  oops() { this.cue('bump', (b) => { b.play('drum', { pitch: 1.2, strong: 0.4, gain: 0.5, long: 0.06 }); b.play('pof', { pitch: 1.2, strong: 0.6 }); b.play('pipe', { step: -1, long: 0.1, strong: 0.4 }); b.play('pipe', { step: -2, delay: 0.13, long: 0.12, strong: 0.3, gain: 0.85 }); }, { strong: 0.2 }); }
  /** A pat on bare soil. */
  miss() { this.cue('soft', (b) => { b.play('thud', { pitch: 1.4, strong: 0.3, long: 0.06, gain: 0.8 }); b.play('pof', { pitch: 1.1, strong: 0.4, long: 0.06, gain: 1.4 }); b.play('gravel', { pitch: 0.8, long: 0.04, gain: 0.5 }); }, { strong: 0.2 }); }
  /** A carrot is pulled down: „pluck!”, and crumbs after it. */
  stolen() { this.cue('bump', (b) => { b.play('pop', { pitch: 0.85, strong: 0.8 }); b.play('squeak', { hz: 520, to: 1.3, long: 0.06, strong: 0.3, gain: 0.5 }); b.play('gravel', { pitch: 0.8, delay: 0.05, long: 0.16, gain: 1.4 }); }, { strong: 0.4 }); }
  /** It is kept: back it goes, and two bars. */
  saved() { this.cue('gain', (b) => { b.play('pop', { pitch: 1.25, strong: 0.6 }); b.play('gravel', { pitch: 0.9, long: 0.06, gain: 1.4 }); b.tune('marimba', [0, 3], { delay: 0.03, every: 0.08, strong: 0.5, long: 0.1 }); }, { strong: 1 }); }
  /** The big feather, one wide stroke. */
  brush() { this.cue('event', (b) => { b.play('cloth', { hz: 850, to: 2, long: 0.36 }); b.play('whoosh', { hz: 520, to: 1.8, long: 0.36, gain: 0.8 }); }, { strong: 0 }); }
  /** The laugh catches: the one tickled before laughs along, a step higher for each. */
  caught(n: number) { this.cue('soft', (b) => { b.play('pipe', { combo: n + 1, delay: 0.17, long: 0.05, strong: 0.4, gain: 0.7 }); b.play('pipe', { combo: n + 2, delay: 0.24, long: 0.05, strong: 0.35, gain: 0.6 }); }, { strong: 0.3 }); }
  /** The laughs have rolled into a ball: three small ones run up, and it plumps into the hay. */
  ball(n: number) { this.cue('event', (b) => { b.tune('pipe', [2, 3, 5], { delay: 0.2, every: 0.06, long: 0.05, strong: 0.5 }); b.play('pof', { delay: 0.43, pitch: 1.15, strong: 0.5 }); b.play('rustle', { delay: 0.43, long: 0.14, gain: 1.2 }); b.tune('marimba', n > 1 ? [3, 5, 7] : [3, 5], { delay: 0.47, every: 0.08, strong: 0.45 }); }, { strong: 0.3 }); }
  /** The ball rolls through and the garden laughs with it: ho-ho, ha-ha, hi-hi, one after another up the scale, never more than two at a time. */
  roll(big: boolean) {
    this.big();
    this.cue('event', (b) => {
      b.play('whoosh', { hz: 480, to: 1.5, long: 0.24, strong: 0.5 });
      b.play('gravel', { hz: big ? 420 : 560, delay: 0.1, long: big ? 0.7 : 0.45, strong: 0.5, gain: 1.4 });
      const laughs = big ? [0, 2, 4, 3, 5, 2] : [0, 2, 4];
      laughs.forEach((step, i) => { for (let h = 0; h < 3; h++) b.play('pipe', { step: step + (h === 2 ? -1 : 0), delay: 0.14 + i * 0.21 + h * 0.07, long: 0.05, strong: 0.55 - 0.08 * h, gain: 0.9 }); });
      if (big) b.tune('marimba', [0, 2, 4, 5], { delay: 0.12, every: 0.14, strong: 0.4, gain: 0.6 });
    }, { strong: big ? 0.6 : 0.4 });
  }
  /** The parade: a few steps of a little march. */
  parade() { this.cue('event', (b) => { b.tune('harp', [0, 0, 2, 0, 3], { every: 0.14, strong: 0.55 }); for (let i = 0; i < 5; i++) { b.play('block', { hz: i % 2 ? 784 : 880, delay: i * 0.14, strong: 0.4, gain: 0.6 }); if (!(i % 2)) b.play('drum', { delay: i * 0.14, strong: 0.6, gain: 0.6 }); } }, { strong: 0.5 }); }
  /** A carrot has grown back: its leaves, and three bars up. */
  grown() { this.cue('event', (b) => { b.play('rustle', { long: 0.2, strong: 0.4, gain: 1.4 }); b.tune('marimba', [2, 3, 5], { delay: 0.06, every: 0.1, strong: 0.5 }); }, { strong: 0.4 }); }
}
