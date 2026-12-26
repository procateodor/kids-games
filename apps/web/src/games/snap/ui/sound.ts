import type { Score } from '@/platform/audio/band/cues';
import type { SoundName } from '@/platform/audio/band/sounds';
import type { PlayOptions } from '@/platform/audio/player';
import { GameSound } from '../../kit/sound';
import { FOOD, type ThingKind } from '../engine/types';

/** Some of the band's things, struck together or one after another. */
type Bits = readonly (readonly [SoundName, PlayOptions])[];
/** A material: its creak at rest and how much higher it is just before it gives, then its break. */
export interface Voice { creak: Bits; rise: number; snap: Bits }
/** Every material's voice comes with its art (render/goods); until then it is a plain crack. */
export const VOICES: Partial<Record<ThingKind, Voice>> = {};
const PLAIN: Voice = { rise: 0.6, creak: [['crack', { strong: 0.1, long: 0.02 }]], snap: [['crack', { strong: 0.8 }], ['knock', { strong: 0.5 }]] };
/** What rings as it is laid down. */
const ICY: ReadonlySet<ThingKind> = new Set(['turture', 'gheata', 'baston', 'lumina']);

/**
 * Snap!'s sounds, on the band every game shares (kit/sound.ts): the game is what its things sound like. Each material
 * bends and breaks in its own way; wood is what they lie on, and tines say what went well.
 */
export class SnapSound extends GameSound {
  private strike(b: Score, kind: ThingKind, part: 'creak' | 'snap', pitch: number, gain = 1, delay = 0) {
    for (const [name, o] of (VOICES[kind] ?? PLAIN)[part]) b.play(name, { ...o, pitch: (o.pitch ?? 1) * pitch, gain: (o.gain ?? 1) * gain, delay: (o.delay ?? 0) + delay });
  }
  /** The creak, a grain for each step of the bend, higher and louder the nearer it is to giving. */
  creak(kind: ThingKind, k: number) { this.cue('hum', (b) => this.strike(b, kind, 'creak', 1 + k * (VOICES[kind] ?? PLAIN).rise), { strong: 0.1 + 0.9 * k }); }
  /** The break (a giant's is deeper, and gives twice; a crooked one crumbles after), and the note after a clean one, a step higher with each in a row. */
  snap(kind: ThingKind, clean: boolean, streak: number, big = false) {
    this.cue('event', (b) => {
      this.strike(b, kind, 'snap', big ? 0.72 : 1);
      if (big) b.play('thud', { pitch: 1.4, strong: 0.7, delay: 0.01 });
      if (big || !clean) this.strike(b, kind, 'snap', big ? 0.85 : 1.25, 0.4, 0.13);
      if (clean) b.play('kalimba', { combo: streak, delay: 0.07, strong: 0.5, gain: 0.55 });
    }, { strong: big ? 0.1 : -0.05 });
  }
  /** What follows it, when the picture shows it (so a pause stops it too): a piece comes to rest, a friend takes a bite. */
  rest(kind: ThingKind) { this.cue('touch', (b) => { b.play('knock', { pitch: FOOD.has(kind) ? 1.5 : 1.1, strong: 0.25, long: 0.07 }); if (ICY.has(kind)) b.play('clink', { pitch: 0.8, strong: 0.2, long: 0.08 }); else b.play(FOOD.has(kind) ? 'knock' : 'clack', { delay: 0.06, pitch: FOOD.has(kind) ? 1.75 : 1.2, strong: 0.2, gain: 0.5, long: 0.04 }); }, { strong: 0.4 }); }
  bite(n: number) { this.cue('gain', (b) => { b.play('crunch', { pitch: 0.6 + 0.07 * n, strong: 0.7 - 0.15 * n, long: 0.16 }); b.play('pof', { pitch: 1.1, delay: 0.05, strong: 0.2, gain: 0.7, long: 0.07 }); }, { strong: 0.6 - 0.15 * n }); }
  come() { this.cue('touch', (b) => { b.play('knock', { pitch: 0.95, strong: 0.3, long: 0.08 }); b.play('cloth', { hz: 900, long: 0.07, gain: 0.8 }); }, { strong: 0.5 }); }
  /** One stick more of a bundle: its break, small, higher with each. */
  stick(n: number, kind: ThingKind) { this.cue('gain', (b) => this.strike(b, kind, 'snap', 1.1 + n * 0.06), { strong: 0.2 }); }
  /** A friend sets to and pulls: hei-rup! */
  heave() { this.cue('event', (b) => { b.play('creak', { hz: 460, to: 1.4, long: 0.32, strong: 0.7, gain: 1.4 }); b.play('pipe', { step: 0, to: 1.02, long: 0.1, strong: 0.8 }); b.play('pipe', { step: 2, to: 1.02, delay: 0.16, long: 0.17, strong: 0.9 }); }, { strong: 0.3 }); }
  /** A hard one weakens. */
  wear(n: number, kind: ThingKind) { this.cue('touch', (b) => { b.play('crack', { pitch: 0.5 + 0.05 * n, strong: 0.6, long: 0.09 }); b.play('knock', { pitch: 0.7, strong: 0.3, gain: 0.7, long: 0.06 }); this.strike(b, kind, 'creak', 0.85, 0.5, 0.06); }, { strong: 1 }); }
  warn(kind: ThingKind) { this.cue('call', (b) => { this.strike(b, kind, 'creak', 1.2); for (const delay of [0, 0.15]) b.play('knock', { delay, pitch: 0.95, strong: 0.4 }); }, { strong: 0.2 }); }
  light() { this.cue('event', (b) => { b.play('shaker', { pitch: 0.7, strong: 0.3, gain: 0.8 }); b.play('bell', { step: 7, delay: 0.014, strong: 0.35 }); }, { strong: 0.1 }); }
  /** The next of several is marked; one is taken, the wished one with a small joy. */
  eye() { this.cue('hum', (b) => { b.play('step', { pitch: 1.3, strong: 0.4, gain: 1.5 }); b.play('knock', { pitch: 1.6, strong: 0.2, long: 0.03 }); }, { strong: 0.4 }); }
  picked(wished: boolean) { this.cue('touch', (b) => { b.play('step', { pitch: 1.1, strong: 0.5, gain: 2 }); b.play('knock', { pitch: 1.27, strong: 0.2, long: 0.06 }); }); if (wished) this.cue('event', (b) => { b.play('step', { strong: 0.6, gain: 5 }); b.play('shaker', { pitch: 0.7, strong: 0.3, gain: 0.8 }); b.tune('kalimba', [0, 2, 3], { delay: 0.014, every: 0.09, strong: 0.5 }); }, { delay: 0.09 }); }
  /** Endless: a table is laid: the cloth, and what is set on it. */
  table() { this.cue('event', (b) => { b.play('cloth', { hz: 900, to: 1.4, long: 0.2, gain: 2 }); b.play('knock', { delay: 0.18, pitch: 0.9, strong: 0.5 }); b.play('knock', { delay: 0.28, pitch: 1.15, strong: 0.4 }); b.tune('kalimba', [0, 3], { delay: 0.36, every: 0.11, strong: 0.5 }); }, { strong: 0.3 }); }
  notyet() { this.cue('soft', (b) => { for (const delay of [0, 0.11]) b.play('knock', { delay, pitch: 0.8, strong: 0.2, long: 0.07 }); }, { strong: 0.4 }); }
  /** It slips: it skids on the wood and falls over; or swings back. */
  slip(kind: ThingKind, swing: boolean) {
    this.cue('bump', (b) => {
      if (swing) { b.play('whoosh', { hz: 480, to: 1.5, long: 0.24 }); b.play('knock', { delay: 0.23, pitch: 0.8, strong: 0.4, gain: 0.8 }); return; }
      b.play('cloth', { hz: 1000, to: 0.7, long: 0.12, gain: 1.4 }); this.strike(b, kind, 'creak', 0.9, 0.8, 0.04);
      [0.1, 0.17, 0.22].forEach((delay, i) => b.play('knock', { delay, pitch: 0.9 + 0.12 * i, strong: 0.5 - 0.13 * i, gain: 1 - 0.25 * i, long: 0.09 }));
    }, { strong: 0.3 });
  }
}
