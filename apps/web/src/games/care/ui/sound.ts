import { GameSound } from '../../kit/sound';
import type { Food, Tool, Who } from '../engine/types';

/** Where each friend's clay pipe lies on the band's five notes: the bear's low, the mouse's high. */
const VOICE: Record<Who, number> = { martinel: -2, oac: -1, tup: 0, ilinca: 2, mimi: 3 };
const voiceOf = (who: Who) => VOICE[who] ?? VOICE.tup;

/**
 * Bath Time's own sounds, on the band every game shares (kit/sound.ts): warm water, foam, a brush, towels, and a small
 * thumbed instrument that climbs with the row. Every one is soft: the game is a three-year-old's, and it is about its four
 * tools, so each of them is heard as what it is while it works.
 */
export class CareSound extends GameSound {
  /** One stroke there, one back. */
  private back = false;
  /** When this rub began, and its last stroke, in ms. */
  private rubbed = -1e9;
  private stroke = -1e9;

  /** A tool taken from the tray: a wet sponge, the shower's tin rose, a towel, a wooden brush. */
  pick(tool: Tool = 'sponge') {
    this.cue('touch', (b) => {
      if (tool === 'sponge') { b.play('gravel', { hz: 800, long: 0.05, gain: 3 }); b.play('pop', { pitch: 0.8, delay: 0.014, strong: 0.1, gain: 0.8, long: 0.05 }); b.play('drop', { pitch: 0.75, delay: 0.045, strong: 0.2, gain: 0.8, long: 0.06 }); }
      else if (tool === 'shower') { b.play('step', { pitch: 1.1, strong: 0.4 }); b.play('pot', { pitch: 1.6, delay: 0.012, strong: 0.3, long: 0.07 }); }
      else if (tool === 'towel') { b.play('cloth', { hz: 1000, to: 1.6, long: 0.12 }); b.play('pof', { pitch: 1.5, delay: 0.07, strong: 0.1, gain: 0.3, long: 0.04 }); }
      else b.play('knock', { pitch: 1.5, strong: 0.35, long: 0.06 });
    });
  }
  /** The tool at work, a stroke for every seventh of a second: foam squeezed, water with a drop in it, thick cloth, bristles.
   *  A long rub steps back after a second and a half, so the ear rests; after a pause it is new again. */
  work(tool: Tool) {
    this.back = !this.back;
    const now = performance.now();
    if (now - this.stroke > 400) this.rubbed = now;
    this.stroke = now;
    const far = Math.min(1, Math.max(0, (now - this.rubbed - 1500) / 500));
    const to = this.back ? 1.3 : 0.77;
    this.cue('hum', (b) => {
      if (tool === 'sponge') { b.play('pof', { pitch: this.back ? 1.35 : 1.15, strong: 0, long: 0.065 }); b.play('pop', { pitch: this.back ? 1.25 : 1.05, delay: 0.035, strong: 0, gain: 0.4, long: 0.04 }); }
      else if (tool === 'shower') { b.play('spray', { hz: 1150, long: 0.06 }); b.play('drop', { pitch: this.back ? 1.5 : 1.2, delay: 0.025, strong: 0.2, gain: 0.5, long: 0.03 }); }
      else if (tool === 'towel') { b.play('whoosh', { hz: this.back ? 480 : 640, to, long: 0.085 }); b.play('cloth', { hz: 700, to, long: 0.075, gain: 0.25 }); }
      else b.play('gravel', { hz: this.back ? 950 : 800, long: 0.09, strong: 0.7 });
    }, { strong: 0.8 - 1.1 * far });
  }
  /** A spot a stage further: it foams, or the water has it; and a note up with the row. */
  stage(combo: number, wet = false) {
    this.cue('gain', (b) => {
      b.play('step', { pitch: 1.3, strong: 0.5, gain: 4 });
      if (wet) b.play('drop', { delay: 0.014, strong: 0.4, gain: 0.8, long: 0.09 }); else b.play('pop', { pitch: 0.95, delay: 0.014, strong: 0.2, gain: 0.7, long: 0.05 });
      b.play('kalimba', { combo, delay: 0.025, strong: 0.35, gain: 0.8, long: 0.16 });
    }, { strong: 0.3 });
  }
  /** A spot all clean: a finger on a clean plate, and the row's note with a light over it. */
  clean(combo: number) {
    this.cue('gain', (b) => {
      b.play('step', { pitch: 1.3, strong: 0.6, gain: 5 });
      b.play('squeak', { hz: 980, to: 1.25, long: 0.04, gain: 0.45 });
      b.play('kalimba', { combo, delay: 0.045, strong: 0.5, long: 0.18 });
      b.play('bell', { combo, delay: 0.1, strong: 0.2, gain: 0.35, long: 0.12 });
    }, { strong: 0.7 });
  }
  /** The wrong tool or the wrong treat: the friend's own „mm-mm”, soft. */
  nope(who: Who = 'tup') { const step = Math.max(-1, Math.min(0, voiceOf(who))), slow = who === 'martinel' ? 1.12 : 1; this.cue('soft', (b) => { b.play('pof', { pitch: 1.2, strong: 0.2, gain: 0.6, long: 0.05 }); b.tune('pipe', [step, step - 1], { delay: 0.014, every: 0.13 * slow, strong: 0.3, long: 0.08 * slow }); }); }
  /** The tool landed on a spot that is not its own: a small „over here”. */
  here() { this.play('hint', { as: 'soft', strong: 0.5 }); }
  /** Hidden spots show: the foam slides away, and one bubble. */
  reveal() { this.cue('soft', (b) => { b.play('whoosh', { hz: 700, to: 0.6, long: 0.16 }); b.play('cloth', { hz: 600, to: 0.6, long: 0.14, gain: 0.3 }); b.play('pop', { pitch: 1.2, delay: 0.13, strong: 0.3, gain: 0.5 }); }, { strong: 0.7 }); }
  /** The friend asks for a treat: „hm-hm?” */
  ask(who: Who = 'tup') { this.cue('event', (b) => { b.play('whoosh', { hz: 700, to: 1.3, long: 0.08, gain: 0.8 }); b.tune('pipe', [voiceOf(who), voiceOf(who) + 2], { delay: 0.014, strong: 0.2, every: 0.17, long: 0.14 }); }, { strong: 0.2 }); }
  /** A treat eaten, once it has reached the mouth: three bites, juicy for a berry, hard for an acorn. */
  munch(food: Food = 'carrot', delay = 0) {
    const pitch = { carrot: 0.92, apple: 0.8, berry: 0.6, acorn: 0.9 }[food] ?? 1;
    this.cue('gain', (b) => [0, 0.09, 0.17].forEach((at, i) => {
      b.play('crunch', { pitch: pitch * (1 - i * 0.05), delay: at, strong: 0.3 - i * 0.1, gain: 1 - i * 0.25, long: 0.05 });
      if (food === 'acorn') b.play('knock', { pitch: 1.5 - i * 0.1, delay: at, strong: 0.4, gain: 0.8, long: 0.04 });
      if (food === 'berry') b.play('drop', { pitch: 0.8 + i * 0.1, delay: at + 0.01, strong: 0.2, gain: 0.6, long: 0.05 });
    }), { strong: 0.4, delay });
  }
  /** A friend clean and fed: done; and glad of it, it shakes itself dry, with drops flying off its fur. If another
   *  waits, it is over the rim again `out` seconds later: a small splash. */
  friend(who: Who = 'tup', out = 0) {
    this.cue('event', (b) => {
      b.play('cleared');
      b.play('flutter', { hz: 1000, long: 0.45, delay: 0.02, gain: 1.4 });
      b.play('rain', { long: 0.4, delay: 0.06, strong: 0.6, gain: 0.7 });
      [0, 1, 0].forEach((up, i) => b.play('pipe', { step: voiceOf(who) + up, delay: 0.42 + i * 0.075, long: 0.06, strong: 0.35, gain: 0.55 }));
      if (out) b.play('splash', { delay: out, pitch: 1.2, strong: 0.2, gain: 0.35 });
    }, { strong: 0.5 });
  }
  /** A friend runs in, hops over the rim and lands in the tub `after` seconds later: a real splash, and the drops after it. */
  arrive(after: number) {
    this.cue('event', (b) => {
      for (const at of [0.06, 0.28, 0.5]) b.play('step', { delay: after * at, strong: 0.3, gain: 0.8 });
      b.play('whoosh', { hz: 500, to: 1.5, delay: after * 0.55, long: 0.2, gain: 0.25 });
      b.play('splash', { delay: after, strong: 0.8, pitch: 0.8, gain: 1.3 });
      b.play('pof', { delay: after, pitch: 0.9, strong: 0.5, gain: 0.7 });
      b.play('rain', { delay: after + 0.16, long: 0.4, gain: 0.5 });
    }, { strong: 0.8 });
  }
  /** The tub's toy, squeezed: in, and out again. */
  squeak() { this.cue('touch', (b) => { b.play('squeak', { hz: 820, to: 1.45, long: 0.08 }); b.play('squeak', { hz: 1150, to: 0.72, delay: 0.1, long: 0.1, gain: 0.7 }); }, { strong: 0.8 }); }
  /** A soap bubble popped; a golden one rings. */
  pop(gem: boolean) {
    if (gem) this.cue('event', (b) => { b.play('pop', { pitch: 1.5, strong: 0.5 }); b.play('golden', { delay: 0.03 }); }, { strong: 0.3 });
    else this.play('pop', { as: 'touch', pitch: 1.35 + 0.3 * Math.random(), strong: 0.6 });
  }
  /** The sun has set: a breath of the evening, and three strings, wide apart and unhurried. */
  sunset() { this.cue('event', (b) => { b.play('whoosh', { hz: 420, to: 1.2, long: 0.45, gain: 0.25 }); b.play('step', { strong: 0.2, gain: 0.8 }); b.tune('harp', [0, -2, -5], { delay: 0.014, every: 0.2, strong: 0.25 }); }, { strong: 0.1 }); }
  /** A bath is won: the shared tune, softer than anywhere else. */
  override win() { this.play('win', { gain: 0.65 }); }
}
