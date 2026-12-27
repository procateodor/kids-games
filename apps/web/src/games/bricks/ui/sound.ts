import { GameSound } from '../../kit/sound';
import type { PowerKind } from '../engine/types';

/** A rubber ball in the open air, clay and wood (D-265), a magpie, a kite; the rest is the kit's. */
export class BricksSound extends GameSound {
  /** A block broken: a flowerpot tapped apart, two crumbs, and a bar, a step up for each one more in a row. */
  brick(combo: number) { this.cue('gain', (b) => { b.play('pot', { pitch: 1.2, strong: 0.7, long: 0.04 }); b.play('gravel', { delay: 0.03, long: 0.06, gain: 1.1 }); b.play('marimba', { combo, delay: 0.015, strong: 0.5, gain: 0.5, long: 0.12 }); }, { strong: 0.6 }); }
  /** A dandelion closes on the paddle: a soft pop, and two notes up. */
  bloom(n = 1) { this.big(); this.cue('event', (b) => { b.play('pop', { pitch: 1.3, strong: 0.3, long: 0.05 }); b.play('kalimba', { step: 2, delay: 0.05, strong: 0.45, long: 0.2 }); b.play('kalimba', { step: n > 1 ? 7 : 5, delay: 0.15, strong: 0.45, long: 0.26 }); }, { strong: 0.3 }); }
  /** Told to go while the ball is far: its stem is drawn back, a soft pluck; or let back again. */
  lean(on = true) { this.cue('touch', (b) => { b.play('pop', { pitch: on ? 1.15 : 0.9, strong: 0.25, long: 0.04 }); b.play('kalimba', { step: on ? 4 : 1, delay: 0.03, strong: 0.25, long: 0.12, gain: 0.7 }); }, { strong: 0.5 }); }
  /** It is let go: a breath, deeper for two, and the seeds' wings. */
  blow(big = false) { this.landed = 0; this.big(); this.cue('event', (b) => { b.play('whoosh', { hz: big ? 420 : 560, to: 1.9, long: big ? 0.34 : 0.24, gain: 1.8 }); b.play('flutter', { pitch: 0.8, delay: 0.12, long: big ? 0.26 : 0.18, gain: 0.7 }); if (big) b.play('harp', { step: 4, delay: 0.14, strong: 0.3, gain: 0.6 }); }, { strong: 0.3 }); }
  /** Its seeds land, each a small dry tick and a note higher; those that land together are one. */
  private landed = 0;
  private landAt = 0;
  land(now: number) { if (now - this.landAt < 55) return; this.landAt = now; const step = this.landed++; this.cue('gain', (b) => { b.play('pot', { pitch: 1.5, strong: 0.4, long: 0.03 }); b.play('kalimba', { step: 2 + Math.min(7, step), delay: 0.01, strong: 0.35, gain: 0.6, long: 0.12 }); }, { strong: 0.3 }); }
  /** A tough one, not yet: the same clay, dull and closed. */
  tough() { this.cue('touch', (b) => { b.play('pot', { pitch: 0.85, strong: 0.2, long: 0.02 }); b.play('pof', { pitch: 1.1, strong: 0.4, gain: 0.8 }); }, { strong: 0.6 }); }
  /** A stone, never: two pebbles, high and hard. */
  stone() { this.cue('touch', (b) => { b.play('clack', { pitch: 1.35, strong: 0.8 }); b.play('clack', { pitch: 1.6, delay: 0.022, strong: 0.5, gain: 0.7 }); }, { strong: 0.6 }); }
  /** Rubber on a wooden bat, firmer towards its edge (0 the middle, 1 the edge). */
  paddle(edge = 0) { this.cue('touch', (b) => { b.play('knock', { pitch: 1.1 + 0.15 * edge, strong: 0.3 + 0.4 * edge, long: 0.06 }); b.play('pop', { pitch: 0.95, strong: 0.3, gain: 0.5, long: 0.06 }); }, { strong: 0.6 + 0.4 * edge }); }
  /** Against the turf at the side or the top: as good as nothing. */
  side() { this.play('pof', { pitch: 1.4, strong: 0.2, long: 0.03, as: 'hum' }); }
  /** Up it goes: the bat, and a breath. */
  serve() { this.cue('touch', (b) => { b.play('knock', { pitch: 1.2, strong: 0.4, long: 0.04 }); b.play('whoosh', { hz: 560, to: 1.7, long: 0.1, delay: 0.01, gain: 1.3 }); }, { strong: 0.6 }); }
  /** A gem: a small stone set down, and it shines. */
  coin() { this.cue('gain', (b) => { b.play('clack', { pitch: 1.1, strong: 0.9, gain: 2.6 }); b.play('bell', { step: 5, delay: 0.03, strong: 0.35, long: 0.3 }); }, { strong: 0.8 }); }
  override power(kind?: PowerKind) { if (kind === 'comet') this.comet(); else if (kind === 'kite') this.kite(); else super.power(kind); }
  /** The comet: a soft rush upwards, and one bell at its end. */
  comet() { this.big(); this.cue('event', (b) => { b.play('power'); b.play('whoosh', { hz: 480, to: 2.4, delay: 0.18, long: 0.36, strong: 0.8, gain: 1.9 }); b.play('bell', { step: 7, delay: 0.5, strong: 0.5 }); }, { strong: 0.6 }); }
  /** The kite: its cloth opens, and the wind has it. */
  kite() { this.big(); this.cue('event', (b) => { b.play('power'); b.play('cloth', { hz: 800, delay: 0.16, long: 0.1, gain: 1.2 }); b.play('flutter', { pitch: 0.75, delay: 0.26, long: 0.16 }); b.play('whoosh', { hz: 340, to: 2, delay: 0.24, long: 0.4, gain: 1.6 }); }, { strong: 0.6 }); }
  /** What floats in the air, met by the ball, softer than any block: a soap bubble bursts, a seed whirls away, a firefly sings the note that is its own. */
  bubble(i: number) { this.cue('soft', (b) => { b.play('pop', { pitch: 1.9 + (i % 5) * 0.15, strong: 0.3, long: 0.04 }); b.play('rustle', { long: 0.04, gain: 0.4 }); }, { strong: 0.2 }); }
  seed() { this.cue('hum', (b) => { b.play('flutter', { pitch: 0.8, long: 0.07 }); b.play('whoosh', { hz: 720, to: 0.6, long: 0.08, gain: 0.5 }); }, { strong: 0.4 }); }
  firefly(i: number) { this.cue('soft', (b) => { b.play('flutter', { long: 0.08, gain: 0.8 }); b.play('kalimba', { step: i % 6, delay: 0.01, strong: 0.35, long: 0.14 }); }, { strong: 0.7 }); }
  /** The magpie: wings, and a dry chatter. */
  magpie() { this.cue('event', (b) => { b.play('flutter', { long: 0.24, gain: 1.6 }); [0.14, 0.2, 0.27, 0.36, 0.42].forEach((delay, i) => { b.play('clack', { pitch: [1, 1.15, 0.95, 1.2, 1.05][i], delay, strong: 0.6 }); b.play('creak', { hz: 1100, delay, long: 0.04, strong: 0.8, gain: 0.7 }); }); }, { strong: 0.1 }); }
  /** Her basket is touched: wicker, and a gift. */
  basket() { this.big(); this.cue('event', (b) => { b.play('pof', { pitch: 1.2, strong: 0.7 }); b.play('creak', { hz: 560, delay: 0.01, long: 0.08, gain: 0.8 }); b.play('drum', { pitch: 1.4, strong: 0.4, gain: 0.6 }); b.play('power', { delay: 0.1 }); }, { strong: 0.6 }); }
  /** The whole wall is a feast: strings and a hand drum. */
  feast() { this.cue('event', (b) => { b.tune('harp', [3, 2, 3, 5, null, 3, 5], { every: 0.105, strong: 0.55 }); for (const i of [0, 2, 3, 5, 6]) b.play('drum', { delay: i * 0.105, strong: i % 3 ? 0.4 : 0.6, gain: 0.6 }); }, { strong: 0.6 }); }
  /** The net: the ropes give, and give back; all is well. */
  net() { this.cue('event', (b) => { b.play('creak', { hz: 480, to: 1.35, long: 0.12, gain: 1.2 }); b.play('bounce', { pitch: 1.1, delay: 0.05, strong: 0.4, long: 0.12, gain: 0.7 }); b.play('kalimba', { step: 3, delay: 0.16, strong: 0.45 }); b.play('kalimba', { step: 2, delay: 0.26, strong: 0.4 }); }, { strong: 0.3 }); }
  /** Balloons take the wall back up: rubber, each higher, and air. */
  lift() { this.cue('event', (b) => { [0, 2, 3].forEach((step, i) => b.play('squeak', { step, to: 1.2, delay: i * 0.11, long: 0.09, strong: 0.4 })); b.play('whoosh', { hz: 480, to: 1.8, delay: 0.2, long: 0.4, gain: 1.6 }); }, { strong: 0.4 }); }
  /** The ball is lost in the grass below, and hops twice more. */
  drop() { this.cue('bump', (b) => { [0, 0.15, 0.25].forEach((delay, i) => { b.play('pof', { pitch: 1 + i * 0.12, delay, strong: 0.7 - i * 0.25, gain: 1 - i * 0.3 }); b.play('thud', { pitch: 1.3 + i * 0.15, delay, strong: 0.6 - i * 0.2, gain: 0.8 - i * 0.3, long: 0.08 }); }); b.play('rustle', { long: 0.12 }); }, { strong: 0.6 }); }
  /** The wall comes a row down: a shelf set down on wood; when it is near, look out. */
  sink(danger = false) { this.cue('call', (b) => { b.play('knock', { strong: 0.8, gain: 1.3 }); b.play('pot', { pitch: 0.8, delay: 0.008, strong: 0.5, gain: 0.7, long: 0.04 }); b.play('drum', { strong: 0.6, gain: 0.5, long: 0.12 }); b.play('gravel', { delay: 0.03, long: 0.08, gain: 0.8 }); if (danger) b.play('warn', { delay: 0.18 }); }, { strong: danger ? 0.6 : 0.2 }); }
}
