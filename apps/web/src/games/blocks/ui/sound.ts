import { GameSound } from '../../kit/sound';

/**
 * Patches' own sounds, on the band every game shares (kit/sound.ts): a garden. Earth, roots and leaves, small clay pots,
 * water; and bars and tines only for what blooms.
 */
export class BlocksSound extends GameSound {
  /** A patch lifted: roots that let go of the earth. */
  take() { this.cue('touch', (b) => { b.play('crunch', { pitch: 0.55, strong: 0.1, long: 0.06 }); b.play('creak', { hz: 640, to: 1.5, delay: 0.02, long: 0.07, gain: 0.6 }); }, { strong: 0.4 }); }
  /** Set in the bed: the earth patted down, twice; more of it for a larger patch. */
  plant(size = 3) {
    const pitch = 1.75 - 0.07 * Math.min(9, size);
    this.cue('touch', (b) => { b.play('thud', { pitch, strong: 0.45, long: 0.06 }); b.play('step', { pitch: 0.85, strong: 0.5, gain: 1.2 }); b.play('pof', { delay: 0.075, pitch: pitch * 0.75, strong: 0.3, gain: 0.8, long: 0.05 }); }, { strong: Math.min(1, 0.7 + 0.04 * size) });
  }
  /** Back in the tray: leaves, and a clay saucer. */
  back() { this.cue('soft', (b) => { b.play('rustle', { hz: 1500, long: 0.06 }); b.play('pot', { delay: 0.05, pitch: 1.1, strong: 0.2, long: 0.07 }); }, { strong: 0.3 }); }
  /** It does not fit there: one block, and the earth under it. */
  nope() { this.cue('soft', (b) => { b.play('nudge'); b.play('pof', { delay: 0.01, pitch: 0.8, strong: 0.2, gain: 0.5, long: 0.06 }); }, { strong: 0.3 }); }
  /** Three new patches: three little pots set down, as they are drawn. */
  deal(after = 0) { this.cue('soft', (b) => [1.25, 1.05, 1.4].forEach((pitch, i) => b.play('pot', { delay: i * 0.07, pitch, strong: 0.25, gain: 1 - 0.12 * i, long: 0.07 })), { strong: 0.4, delay: after }); }
  /** A pick: the stalks in a quick row, and a bar for every bed and one more; the whole a step higher for every step of the chain, and from the second on a bell over it. */
  pick(beds: number, chain: number) {
    const up = Math.min(3, Math.max(0, chain - 1)), notes = [0, 2, 3, 5].slice(0, Math.min(4, beds + 1));
    this.cue('event', (b) => {
      for (let i = 0, n = Math.min(7, 3 + beds); i < n; i++) b.play('crack', { delay: i * 0.024, pitch: 1.05 + 0.13 * ((i * 3) % 4), strong: 0.3, gain: 0.55, long: 0.03 });
      b.tune('marimba', notes.map((s) => s + up), { delay: 0.06, every: 0.095, strong: 0.55 });
      if (chain > 1) b.play('bell', { step: 5, delay: 0.06 + notes.length * 0.095, strong: 0.25, gain: 0.4 + 0.05 * Math.min(6, chain) });
    }, { strong: Math.min(1, 0.15 + 0.2 * beds + 0.06 * chain), delay: 0.06 });
  }
  /** A sunflower comes up out of the bloom: a stalk that stretches, and its head opens. */
  grow(after = 0) { this.cue('gain', (b) => { b.play('creak', { hz: 460, to: 1.9, long: 0.2, gain: 1.1 }); b.play('rustle', { hz: 1900, delay: 0.12, long: 0.12 }); b.tune('kalimba', [0, 4, 7], { delay: 0.2, every: 0.07, strong: 0.45 }); }, { strong: 0.4, delay: after }); }
  /** `flowers` turns, one after another: the head goes round in its leaves, seeds are spat out and patter down, and a plucked run climbs as they come up; each turn a step higher. */
  sow(flowers: number, first: number, turn: number, every: number) {
    this.cue('event', (b) => {
      for (let k = 0; k < Math.min(4, flowers); k++) {
        const at = first + k * every;
        b.play('rustle', { hz: 1200, delay: at, long: turn * 0.9, gain: 1.6 });
        for (let i = 0; i < 6; i++) b.play('pop', { delay: at + turn - 0.12 + i * 0.044, pitch: 1.3 + 0.12 * ((i * 5) % 4), strong: 0.18, gain: 0.45, long: 0.05 });
        b.tune('harp', [0, 2, 4, 7, 9, 12].map((s) => s + k * 2), { delay: at + turn + 0.06, every: 0.05, strong: 0.4 });
      }
    }, { strong: Math.min(1, 0.4 + 0.15 * flowers) });
  }
  /** A boost comes to help: something sprouts, and opens. */
  rescue() { this.cue('event', (b) => { b.play('creak', { hz: 520, to: 1.8, long: 0.2, gain: 1.2 }); b.play('rustle', { hz: 1700, delay: 0.08, long: 0.16, gain: 1.4 }); b.tune('kalimba', [3, 5], { delay: 0.23, every: 0.1, strong: 0.5 }); }, { strong: 0.4 }); }
  /** The dewdrop: it falls, and is heard on its leaf; picked, it runs into the can; the can is poured, and what stood there opens. */
  dew(after = 0) { this.cue('gain', (b) => { b.play('step', { pitch: 1.4, strong: 0.5, gain: 4 }); b.play('drop', { pitch: 1.05, delay: 0.012, strong: 0.6, long: 0.16 }); b.play('bell', { step: 7, delay: 0.02, strong: 0.15, gain: 0.35, long: 0.14 }); }, { strong: 0.4, delay: after }); }
  can(after = 0.32) { this.cue('event', (b) => { b.play('step', { pitch: 1.2, strong: 0.5, gain: 4 }); b.play('pot', { pitch: 1.3, delay: 0.01, strong: 0.3, gain: 0.8 }); [0.03, 0.13, 0.24].forEach((delay, i) => { b.play('drop', { delay, pitch: 0.62 + 0.13 * i, strong: 0.7 }); b.play('pop', { delay: delay + 0.03, pitch: 0.75 + 0.15 * i, strong: 0.2, gain: 0.5 }); }); }, { strong: 0.2, delay: after }); }
  water() { this.cue('event', (b) => { b.play('spray', { hz: 1700, long: 0.44, gain: 1.2 }); b.play('rain', { long: 0.44, strong: 0.9, gain: 1.6 }); b.tune('kalimba', [3, 5], { delay: 0.42, every: 0.11, strong: 0.5 }); }, { strong: 0.2 }); }
  /** The whole bed is empty: one stroke of a broom, done, and bells. */
  sweep(after = 0) { this.cue('event', (b) => { b.play('rustle', { hz: 1300, long: 0.24, strong: 0.8, gain: 2 }); b.play('cleared', { delay: 0.16 }); b.play('golden', { delay: 0.42, gain: 0.6 }); }, { strong: 0.8, delay: after }); }
}
