import { GameSound } from '../../kit/sound';

/**
 * The Orchard's own sounds, on the band every game shares (kit/sound.ts): stalks that snap, fruit that rolls and comes down
 * in a crate, leaves and wooden slats; and over them bars that climb with every step of a chain, so a long one is a little tune.
 */
export class MatchSound extends GameSound {
  /** A fruit taken: its stalk. */
  take() { this.cue('touch', (b) => { b.play('crack', { pitch: 1.35, strong: 0.2, long: 0.03 }); b.play('rustle', { hz: 1000, delay: 0.01, long: 0.05, gain: 0.6 }); }, { strong: 0.4 }); }
  /** Two change places: they rub past each other. */
  swap() { this.cue('touch', (b) => { b.play('whoosh', { hz: 520, to: 1.4, long: 0.09 }); b.play('knock', { delay: 0.07, pitch: 1.25, strong: 0.15, gain: 0.7, long: 0.04 }); }, { strong: 0.4 }); }
  /** A swap that is no move: there, and back again; a block. */
  nope() { this.cue('soft', (b) => { b.play('whoosh', { hz: 640, to: 1.3, long: 0.08, gain: 0.7 }); b.play('whoosh', { hz: 800, to: 0.75, delay: 0.12, long: 0.08, gain: 0.7 }); b.play('nudge', { delay: 0.2 }); }, { strong: 0.3 }); }
  /** Three or more are picked: a stalk snaps for each (four are enough), and two bars, higher with every step of the chain; from the third a bell goes with them. */
  pick(cascade: number, count = 3) {
    const n = cascade > 7 ? 6 + (cascade % 2) : Math.max(1, cascade);
    this.cue('gain', (b) => {
      for (let i = 0; i < Math.min(4, count); i++) b.play('crack', { delay: i * 0.028, pitch: 0.95 + 0.14 * ((i * 2) % 3), strong: 0.35, gain: 0.7, long: 0.04 });
      b.play('marimba', { combo: n, delay: 0.03, strong: 0.45, gain: 0.8, long: 0.14 });
      b.play('marimba', { combo: n + 1, delay: 0.1, strong: 0.5, gain: 0.8, long: 0.1 });
      if (cascade > 2) b.play('bell', { step: 5, delay: 0.1, strong: 0.15, gain: 0.35, long: 0.12 });
    }, { strong: Math.min(0.7, 0.13 + 0.07 * cascade) });
  }
  /** The fruit comes to rest in the crate: one dull roll for all of it. */
  land() { this.cue('hum', (b) => [0, 0.035, 0.06].forEach((delay, i) => b.play('pof', { delay, pitch: [1, 1.3, 1.15][i], strong: 0.3, gain: [1, 0.6, 0.45][i], long: 0.04 })), { strong: 0.9 }); }
  /** A helper comes: leaves part, three bars up, and it lands on its feet. */
  made() { this.cue('event', (b) => { b.play('rustle', { hz: 1900, long: 0.24, gain: 1.4 }); b.tune('marimba', [2, 3, 5], { every: 0.085, strong: 0.45 }); b.play('pof', { delay: 0.3, pitch: 1.1, strong: 0.4, gain: 0.8 }); }, { strong: 0.1 }); }
  /** The hedgehog rolls along its row (or the squirrel runs up its column: lighter, on claws), and a note higher for each fruit it passes. `after`: seconds until it goes. */
  line(after = 0, up = false, giant = false) {
    this.cue('event', (b) => {
      if (up) for (let i = 0; i < 6; i++) b.play('step', { delay: i * 0.034, pitch: 1.1 + i * 0.09, strong: 0.6, gain: 4 });
      else b.play('gravel', { hz: giant ? 480 : 760, long: 0.26, strong: 0.7, gain: 2 });
      b.play('whoosh', { hz: up ? 620 : 420, to: up ? 2 : 1.6, long: 0.24, strong: 0.6 });
      b.tune('marimba', up ? [1, 2, 3, 4, 5] : [0, 1, 2, 3, 4], { delay: 0.03, every: 0.036, strong: 0.45, gain: 0.8, long: 0.12 });
      if (giant) b.play('thud', { strong: 0.6 });
    }, { strong: giant ? 0.5 : 0.2, delay: after });
  }
  /** A jar of jam: its lid pops, the jam goes out with a splash, and notes with it. The larger, the lower and the longer. */
  burst(after = 0, size = 1) {
    this.cue('event', (b) => {
      b.play('pop', { pitch: 1.2 - 0.12 * size, strong: 0.8, gain: 1.2 });
      b.play('clink', { delay: 0.02, strong: 0.4, gain: 0.6 });
      b.play('splash', { delay: 0.05, pitch: 1.15 - 0.12 * size, strong: 0.5 + 0.08 * size });
      b.tune('marimba', [0, 2, 4, 5, 6, 7].slice(0, 2 + size), { delay: 0.07, every: 0.055, strong: 0.5, gain: 0.8, long: 0.14 });
      if (size > 2) b.play('thud', { delay: 0.05, strong: 0.7 });
    }, { strong: Math.min(0.8, 0.25 + 0.12 * size), delay: after });
  }
  /** A bee, or a few: wings, and a tine as each of them lands. */
  bees(after = 0, n = 1) {
    this.cue('event', (b) => {
      b.play('flutter', { hz: 900, long: 0.36, strong: 0.6, gain: 1.6 });
      b.tune('kalimba', [2, 3, 5].concat(n > 1 ? [6, 7] : []), { delay: 0.12, every: 0.117, strong: 0.5, long: 0.16 });
    }, { strong: Math.min(0.6, 0.12 + 0.06 * n), delay: after });
  }
  /** The hive opens: the whole of it hums, and up all the tines. */
  hive(after = 0, all = false) {
    this.cue('event', (b) => {
      b.play('flutter', { hz: 620, long: 0.6, strong: 0.9, gain: 2 });
      b.tune('kalimba', [0, 1, 2, 3, 4, 5, 6, 7].slice(0, all ? 8 : 6), { delay: 0.1, every: 0.07, strong: 0.55 });
      if (all) b.tune('marimba', [0, 2, 4, 5], { delay: 0.38, every: 0.11, strong: 0.6 });
    }, { strong: all ? 0.85 : 0.6, delay: after });
  }
  /** Two helpers meet: they knock together, and a string says what is coming. */
  pair() { this.cue('event', (b) => { b.play('knock', { pitch: 1.1, strong: 0.5 }); b.tune('harp', [0, 2, 4], { delay: 0.03, every: 0.05, strong: 0.5 }); }, { strong: 0.35 }); }
  /** Leaves lifted from a fruit, a moment after the pick that freed it. */
  leaf() { this.cue('touch', (b) => { b.play('rustle', { hz: 550, long: 0.09 }); b.play('pof', { pitch: 1.4, delay: 0.03, strong: 0.1, gain: 0.6, long: 0.05 }); }, { strong: 0.7, delay: 0.09 }); }
  /** A slat pulled off a crate. */
  crate() { this.cue('gain', (b) => { b.play('creak', { hz: 620, to: 1.5, long: 0.09 }); b.play('knock', { delay: 0.08, pitch: 0.9, strong: 0.5, gain: 1.2 }); }, { strong: 0.4, delay: 0.05 }); }
  /** The chance's moves: five picked up one after another, then all there. */
  more() { this.cue('event', (b) => { for (let i = 0; i < 5; i++) { b.play('crack', { delay: i * 0.1, pitch: 1.1, strong: 0.2, gain: 0.35, long: 0.03 }); b.play('harp', { step: i - 2, delay: i * 0.1, strong: 0.45 }); } b.play('marimba', { step: 3, delay: 0.55, strong: 0.6 }); }, { strong: 0.5 }); }
  /** The ladder: wood on wood up its rungs, and a bar at the top; climbed, three quick steps. */
  ladder() { this.cue('event', (b) => { [523, 659, 587, 784, 880].forEach((hz, i) => b.play('block', { hz, delay: i * 0.07, strong: 0.5 })); b.play('marimba', { step: 5, delay: 0.37, strong: 0.6, gain: 1.2 }); }, { strong: 0.4 }); }
  climb() { this.cue('gain', (b) => [784, 880, 1047].forEach((hz, i) => b.play('block', { hz, delay: i * 0.055, strong: 0.35 })), { strong: 0.4 }); }
  /** A golden fruit. */
  gold() { this.cue('event', (b) => { b.play('pof', { pitch: 1.5, strong: 0.3, gain: 0.7 }); b.play('golden', { delay: 0.03 }); }, { strong: 0.3 }); }
  /** Harvest day: a little dance in three. */
  feast() { this.cue('event', (b) => { [0, 2, 2, 1, 3, 3, 2, 3, 5].forEach((step, i) => { b.play('harp', { step, delay: i * 0.12, strong: i % 3 ? 0.35 : 0.6, gain: i % 3 ? 0.8 : 1.1 }); if (i % 3 === 0) b.play('drum', { delay: i * 0.12, strong: 0.5, gain: 0.7 }); else b.play('shaker', { delay: i * 0.12, strong: 0.3, gain: 0.6 }); }); }, { strong: 0.5 }); }
  /** A move is given back: light, for it comes often and most of the time beside something bigger. */
  moveBack() { this.cue('gain', (b) => { b.play('step', { pitch: 1.2, strong: 0.5, gain: 4 }); b.tune('kalimba', [3, 5], { delay: 0.014, every: 0.08, strong: 0.5, long: 0.1 }); }, { strong: 0.2, delay: 0.2 }); }
  /** Each move left turns into points, higher and higher to the last. */
  bonus(left: number) { this.cue('gain', (b) => { b.play('step', { pitch: 1.2, strong: 0.5, gain: 4 }); b.play('kalimba', { combo: left > 9 ? 1 + (left % 3) : 10 - Math.max(1, left), delay: 0.014, strong: 0.45, long: 0.09 }); }, { strong: 0.4 }); }
  /** All are shuffled: fruit rolled about in a crate. */
  shuffle() { this.cue('event', (b) => { b.play('gravel', { hz: 700, long: 0.44, gain: 1.6 }); [0, 0.08, 0.15, 0.23, 0.3, 0.39, 0.46].forEach((delay, i) => b.play(i % 2 ? 'knock' : 'pof', { delay, pitch: [0.9, 0.85, 1.2, 1.05, 1, 0.8, 0.95][i], strong: 0.45, gain: 0.9, long: 0.08 })); }, { strong: 0.2 }); }
  hint() { this.play('hint', { as: 'soft', strong: 0.6 }); }
  /** The orchard gives more kinds, or more leaves: they rustle, and a string says look. */
  stage() { this.cue('event', (b) => { b.play('rustle', { hz: 1700, long: 0.3, strong: 0.8, gain: 1.8 }); b.tune('harp', [0, 3], { delay: 0.12, every: 0.13, strong: 0.5 }); }, { strong: 0.2 }); }
  /** Few moves are left: at three it is said, at the last one only a tap. */
  low(left = 3) { if (left > 1) this.play('warn', { strong: 0.2 }); else this.play('block', { as: 'call', hz: 1047, strong: 0.1, long: 0.08 }); }
}
