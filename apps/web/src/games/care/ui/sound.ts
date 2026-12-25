import { GameSound } from '../../kit/sound';
import type { Tool } from '../engine/types';

/**
 * Bath Time's own blips, on the shared ones (kit/sound.ts). Every one is soft: the game is a three-year-old's. A
 * stage done is a note that climbs a pentatonic scale with the combo, so a bath without a wrong pick is a small tune;
 * each tool has its own quiet voice while it works; a wrong pick is two low, round notes, never a buzzer.
 */
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];

export class CareSound extends GameSound {
  /** A tool taken from the tray. */
  pick() { this.tone(520, 0.06, { type: 'sine', to: 700, gain: 0.1 }); }
  /** The tool at work: the sponge squeaks, the water patters, the towel and the brush whisper. */
  work(tool: Tool) {
    if (tool === 'sponge') this.tone(340, 0.07, { type: 'sine', to: 420, gain: 0.05 });
    else if (tool === 'shower') this.tone(1250, 0.05, { type: 'sine', to: 820, gain: 0.035 });
    else if (tool === 'towel') this.tone(260, 0.08, { type: 'triangle', to: 230, gain: 0.04 });
    else this.tone(620, 0.05, { type: 'triangle', to: 500, gain: 0.04 });
  }
  /** A spot a stage further: a note up the scale with the combo. */
  stage(combo: number) {
    const f = 440 * Math.pow(2, SCALE[Math.min(SCALE.length - 1, Math.max(0, combo - 1))]! / 12);
    this.tone(f, 0.1, { type: 'triangle', to: f * 1.2, gain: 0.14 });
  }
  /** A spot all clean. */
  clean(combo: number) {
    const f = 440 * Math.pow(2, SCALE[Math.min(SCALE.length - 1, Math.max(0, combo - 1))]! / 12);
    this.tone(f, 0.1, { type: 'triangle', gain: 0.14 });
    this.tone(f * 1.5, 0.16, { type: 'sine', delay: 0.07, gain: 0.12 });
  }
  /** A wrong tool or a wrong treat: „mm-mm”, soft. */
  nope() { [300, 250].forEach((f, i) => this.tone(f, 0.11, { type: 'sine', delay: i * 0.13, gain: 0.1 })); }
  /** The tool landed on a spot that is not its own: a small „over here”. */
  here() { this.tone(620, 0.08, { type: 'sine', to: 740, gain: 0.07 }); }
  /** Hidden spots show. */
  reveal() { this.tone(500, 0.16, { type: 'sine', to: 360, gain: 0.1 }); }
  /** The friend asks for a treat. */
  ask() { [660, 880].forEach((f, i) => this.tone(f, 0.12, { type: 'sine', delay: i * 0.1, gain: 0.1 })); }
  /** A treat eaten. */
  munch() { [280, 330, 280].forEach((f, i) => this.tone(f, 0.06, { type: 'triangle', delay: i * 0.09, gain: 0.12 })); }
  /** A friend clean and fed. */
  friend() { [523, 659, 784].forEach((f, i) => this.tone(f, 0.15, { type: 'triangle', delay: i * 0.09, gain: 0.15 })); }
  /** A friend comes in, and lands in the tub `after` seconds later. */
  arrive(after: number) { this.tone(330, 0.14, { type: 'sine', to: 495, gain: 0.09 }); this.splash(after); }
  private splash(delay: number) { [560, 760, 480, 900, 640].forEach((f, i) => this.tone(f, 0.07, { type: 'sine', to: f * 0.55, delay: delay + i * 0.03, gain: 0.05 })); }
  /** Washed, it shakes itself dry. */
  shake() { for (let i = 0; i < 6; i++) this.tone(i % 2 ? 620 : 470, 0.04, { type: 'triangle', to: 380, delay: i * 0.07, gain: 0.035 }); }
  /** The tub's toy, squeezed. */
  squeak() { this.tone(880, 0.07, { type: 'sine', to: 1400, gain: 0.09 }); this.tone(1400, 0.1, { type: 'sine', to: 980, delay: 0.09, gain: 0.07 }); }
  /** A soap bubble popped; a golden one rings. */
  pop(gem: boolean) {
    this.tone(900, 0.05, { type: 'sine', to: 1500, gain: 0.1 });
    if (gem) [1175, 1568].forEach((f, i) => this.tone(f, 0.12, { type: 'triangle', delay: 0.05 + i * 0.07, gain: 0.12 }));
  }
  /** The sun has set: a low, kind note. */
  sunset() { this.tone(392, 0.3, { type: 'sine', to: 294, gain: 0.09 }); }
}
