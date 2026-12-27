import { GameSound } from '../../kit/sound';

/**
 * Word Stones' own sounds, on the band every game shares (kit/sound.ts): painted pebbles by a stream, and a row of short
 * wooden bars. A bar for each letter, a step higher with every one, so a word is a run up the scale; stones that click;
 * and the bars swept by a hand when the word is whole.
 */
export class WordsSound extends GameSound {
  private lastHit = 0;
  /** A letter is taken: its pebble, set on the next bar. */
  letter(n: number) { this.cue('gain', (b) => { b.play('step', { pitch: 1.3, strong: 0.6, gain: 7 }); b.play('clack', { pitch: 0.8, delay: 0.004, strong: 0.3, gain: 0.6 }); b.play('marimba', { combo: n, delay: 0.014, strong: 0.5, long: 0.13 }); }, { strong: 0.05 }); }
  /** One given back: the same bar, with a finger on it. */
  back(n: number) { this.cue('soft', (b) => { b.play('step', { pitch: 1.1, strong: 0.3, gain: 3.5 }); b.play('marimba', { combo: n + 1, delay: 0.014, strong: 0.2, long: 0.035 }); b.play('clack', { delay: 0.06, pitch: 0.65, strong: 0.2, gain: 0.6 }); }, { strong: 0.4 }); }
  /** A letter that cannot be reached, or is not there: one stone, held. */
  far() { this.cue('soft', (b) => { b.play('clack', { pitch: 0.5, strong: 0.2 }); b.play('pof', { pitch: 1.2, strong: 0.2, long: 0.07 }); }, { strong: 0.2 }); }
  /** A word is there: two stones touched together, and a tine. */
  found(n: number) { this.cue('gain', (b) => { b.play('clack', { pitch: 0.9, strong: 0.4 }); b.play('clack', { pitch: 1.05, delay: 0.05, strong: 0.4, gain: 0.8 }); b.play('kalimba', { combo: n + 1, delay: 0.06, strong: 0.45, long: 0.14 }); }, { strong: 0.1 }); }
  /** A stone sits down in its place, stone on wood. */
  land(n: number) { this.cue('touch', (b) => { b.play('step', { pitch: 1.1, strong: 0.4, gain: 1.4 }); b.play('knock', { pitch: 1.15 + 0.05 * (n % 4), strong: 0.35, long: 0.07 }); b.play('clack', { pitch: 0.7 + 0.04 * (n % 3), strong: 0.3, gain: 0.7 }); }, { strong: 0.6 }); }
  /** A word is whole: a hand sweeps over the bars, and a bell. */
  whole(late = 0) { this.cue('event', (b) => { [-5, -2, 0, 2, 3].forEach((step, i) => b.play('marimba', { step, delay: [0, 0.028, 0.054, 0.079, 0.102][i], strong: 0.35 + 0.05 * i, gain: 0.8 })); b.play('bell', { step: 5, delay: 0.16, strong: 0.25, gain: 0.6 }); }, { strong: 0.2, delay: late }); }
  /** Into the jar: thrown, `flies` seconds long, the pebbles tumble in, round the glass; a word that is only listed: on the wood of its tag. */
  jar(letters = 4, flies = 0.5, listed = false) {
    if (flies) this.play('whoosh', { as: 'touch', hz: 560, to: 1.5, long: 0.11 });
    this.cue('event', (b) => {
      for (let i = 0, n = Math.min(5, letters); i < n; i++) b.play(i % 2 && !listed ? 'clink' : 'clack', { delay: i * 0.055, pitch: i % 2 ? 0.63 + 0.06 * i : 0.75 + 0.04 * i, strong: 0.35, gain: 1 - 0.1 * i, long: 0.12 });
      b.play(listed ? 'knock' : 'pot', { delay: Math.min(5, letters) * 0.055 + 0.03, pitch: listed ? 0.9 : 1.2, strong: 0.3, gain: 0.8 });
    }, { strong: 0.3, delay: flies });
  }
  /** What the crate asks for is a step nearer. */
  nearer() { this.cue('soft', (b) => { b.play('step', { pitch: 1.2, strong: 0.4, gain: 3.5 }); b.play('kalimba', { step: 3, delay: 0.014, strong: 0.45, long: 0.2 }); }, { strong: 0.6, delay: 0.3 }); }
  /** The crate's run is over, and it is full of words: done, and its lid. */
  crate() { this.big(); this.cue('event', (b) => { b.play('cleared'); b.play('knock', { delay: 0.42, pitch: 0.7, strong: 0.6 }); b.play('knock', { delay: 0.5, pitch: 0.85, strong: 0.3, gain: 0.6 }); }, { strong: 0.7 }); }
  /** The next board: its stones poured out on wood. */
  round() { this.cue('soft', (b) => [0, 0.045, 0.085, 0.135, 0.19, 0.26, 0.34].forEach((delay, i) => b.play(i % 3 ? 'clack' : 'knock', { delay, pitch: i % 3 ? 0.65 + 0.07 * (i % 4) : 1.2 + 0.08 * i, strong: 0.35, gain: 1 - 0.1 * i, long: 0.05 })), { strong: 0.6 }); }
  /** The feast's picture opens: strings and a hand drum, slow and wide. */
  feast() { this.cue('event', (b) => { [0, 3, 2, 3, 5, 7].forEach((step, i) => b.play('harp', { step, delay: i * 0.115, strong: i % 2 ? 0.4 : 0.6 })); [0, 2, 4].forEach((i) => b.play('drum', { delay: i * 0.115, strong: 0.45, gain: 0.7 })); }, { strong: 0.6 }); }
  /** A ladybird flies in, and sits down on a stone; she becomes a letter: the stone is turned over. */
  joker() { this.cue('event', (b) => { b.play('flutter', { hz: 1100, long: 0.26, gain: 1.8 }); b.play('clack', { delay: 0.3, pitch: 0.9, strong: 0.4 }); b.play('kalimba', { step: 5, delay: 0.31, strong: 0.4, gain: 0.7 }); }, { strong: 0.2 }); }
  became() { this.cue('gain', (b) => { b.play('step', { pitch: 1.1, strong: 0.5, gain: 4 }); b.play('clack', { pitch: 0.6, strong: 0.3, gain: 0.6 }); b.play('clack', { pitch: 0.75, delay: 0.07, strong: 0.4, gain: 0.7 }); b.play('marimba', { step: 5, delay: 0.085, strong: 0.5, long: 0.14 }); }, { strong: 0.3 }); }
  /** A friend holds up a picture: a question; it was found: done, and a chuckle. */
  wish() { this.cue('event', (b) => { b.tune('marimba', [1, 3], { every: 0.16, strong: 0.45 }); b.play('rustle', { hz: 1600, long: 0.08, gain: 0.8 }); }, { strong: 0.3 }); }
  granted() { this.cue('event', (b) => { b.play('cleared'); b.play('chuckle', { delay: 0.36, gain: 0.7 }); }, { strong: 0.6, delay: 0.2 }); }
  /** A word found before: the same bar twice, held. */
  again() { this.cue('soft', (b) => { b.play('step', { pitch: 1.3, strong: 0.5, gain: 7 }); b.tune('marimba', [1, 1], { delay: 0.016, every: 0.12, strong: 0.35, long: 0.08 }); }, { strong: 0.5 }); }
  /** „Mm-mm”: soft and round, never a buzzer. */
  no() { this.cue('soft', (b) => { b.play('pof', { pitch: 0.9, strong: 0.2, gain: 0.7 }); b.tune('harp', [-1, -2], { every: 0.1, strong: 0.15, long: 0.08 }); }, { strong: 0.4 }); }
  /** The letters of a long word run together and are one golden stone: their bars, quicker and quicker, two pebbles, and a small bell. */
  golden(late = 0) { this.cue('event', (b) => { [0, 0.09, 0.16, 0.21, 0.25].forEach((delay, i) => b.play('marimba', { step: i, delay, strong: 0.3 + 0.03 * i, long: 0.07, gain: 0.7 })); b.play('clack', { delay: 0.3, pitch: 1.1, strong: 0.4 }); b.play('bell', { step: 7, delay: 0.32, strong: 0.25, gain: 0.55 }); }, { strong: 0.3, delay: late }); }
  /** A stone comes up through the water. */
  pop(n: number) { this.cue('touch', (b) => { b.play('step', { pitch: 1.3, strong: 0.4, gain: 3 }); b.play('drop', { delay: 0.012, pitch: 0.72 + 0.07 * (n % 7), strong: 0.4, long: 0.1 }); }, { strong: 0.5 }); }
  /** Stones knock as they fall: as loud as they do, no more than twelve a second, and no two alike. */
  hit(force: number, now: number) {
    if (now - this.lastHit < 80) return;
    this.lastHit = now;
    const hard = Math.min(1, Math.max(0, (force - 2.6) / 7));
    this.cue('touch', (b) => { b.play('clack', { pitch: 0.95 - 0.3 * hard + 0.05 * (Math.floor(now / 50) % 3), strong: 0.2 + 0.5 * hard }); if (hard > 0.4) b.play('knock', { pitch: 1.1, strong: 0.2, gain: 0.5, long: 0.05 }); }, { strong: -0.12 + 0.37 * hard });
  }
  /** The stones are shuffled: a cloth bag of them, shaken twice. */
  shuffle() { this.cue('event', (b) => { for (const at of [0, 0.21]) { b.play('gravel', { hz: 1100, delay: at, long: 0.16, strong: 0.9, gain: 4 }); b.play('cloth', { hz: 800, delay: at, long: 0.13, gain: 1.2 }); b.play('clack', { delay: at + 0.09, pitch: 0.7, strong: 0.4 }); b.play('clack', { delay: at + 0.13, pitch: 0.85, strong: 0.3, gain: 0.7 }); } }, { strong: 0.1 }); }
  /** The friend points; the last letters are on their way: the „look out” of every game, soft. */
  point() { this.play('hint', { as: 'soft', strong: 0.6 }); }
  last() { this.play('warn', { strong: 0.2 }); }
}
