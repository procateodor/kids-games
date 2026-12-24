import { GameSound } from '../../kit/sound';
import { FOOD, type ThingKind } from '../engine/types';

/** A note: from, to, how long, its shape (q square, t triangle, w saw, s sine), how loud, how late. */
type Note = readonly [from: number, to: number, long: number, shape: 'q' | 't' | 'w' | 's', gain: number, late?: number];
const SHAPE = { q: 'square', t: 'triangle', w: 'sawtooth', s: 'sine' } as const;
/** A material: its creak at rest and how much higher it is just before it gives, then its break. */
export interface Voice { creak: readonly Note[]; rise: number; snap: readonly Note[] }
/** Every material's voice comes with its art (render/goods); until then it is a plain crack. */
export const VOICES: Partial<Record<ThingKind, Voice>> = {};
const PLAIN: Voice = { rise: 0.9, creak: [[1150, 700, 0.022, 'q', 0.03]], snap: [[2300, 420, 0.035, 'q', 0.09], [360, 120, 0.1, 't', 0.27], [1700, 800, 0.02, 'q', 0.03, 0.05]] };
const voiceOf = (kind: ThingKind): Voice => VOICES[kind] ?? PLAIN;
/** What it lands with: a note on wood, or a ring for the ice. */
const ICY: ReadonlySet<ThingKind> = new Set(['turture', 'gheata', 'baston', 'lumina']);
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16];

/**
 * Snap!'s sounds on the shared ones (kit/sound.ts). A break is a few very short notes that fall through a wide range at
 * once, none in tune with another, over a small thud: that is what a crack is made of. Each material has its own.
 */
export class SnapSound extends GameSound {
  private play(notes: readonly Note[], pitch: number, gain: number) {
    for (const [from, to, long, shape, g, delay] of notes) this.tone(from * pitch, long, { type: SHAPE[shape], to: to * pitch, gain: g * gain, delay });
  }
  /** The creak, a grain for each step of the bend, higher the nearer it is to giving. */
  creak(kind: ThingKind, k: number) { const v = voiceOf(kind); this.play(v.creak, 1 + k * v.rise, 0.7 + k * 0.8); }
  /** The break (a giant's is deeper), and the bright note after a clean one, a step higher with each in a row. */
  snap(kind: ThingKind, clean: boolean, streak: number, big = false) {
    this.play(voiceOf(kind).snap, big ? 0.72 : 1, 1);
    if (clean) {
      const f = 587 * 2 ** (SCALE[Math.min(SCALE.length - 1, Math.max(0, streak - 1))]! / 12);
      this.tone(f, 0.2, { type: 'triangle', gain: 0.11, delay: 0.13 }); this.tone(f * 1.5, 0.26, { type: 'sine', gain: 0.07, delay: 0.2 });
    }
  }
  /** What follows it, in the picture's own time: a piece comes to rest, a friend takes three bites. */
  after(kind: ThingKind, eaten: boolean, stored: boolean) {
    if (stored) { if (ICY.has(kind)) this.tone(700, 0.12, { type: 'sine', to: 1250, gain: 0.08, delay: 0.735 }); else this.tone(FOOD.has(kind) ? 420 : 300, 0.06, { type: 'triangle', to: 190, gain: 0.1, delay: 0.735 }); }
    if (eaten) [0.895, 1.205, 1.515].forEach((delay, i) => { this.tone(520 - i * 40, 0.05, { type: 'triangle', to: 240, gain: 0.07, delay }); this.tone(1500, 0.016, { type: 'square', to: 800, gain: 0.018, delay: delay + 0.02 }); });
  }
  come() { this.tone(330, 0.09, { type: 'sine', to: 520, gain: 0.06 }); }
  /** One stick more of a bundle: its break, small, higher with each. */
  stick(n: number, kind: ThingKind) { this.play(voiceOf(kind).snap, 1.15 + n * 0.07, 0.62); }
  /** A friend sets to and pulls: hei-rup! */
  heave() { this.tone(196, 0.13, { type: 'triangle', to: 233, gain: 0.12 }); this.tone(262, 0.24, { type: 'triangle', to: 349, gain: 0.12, delay: 0.15 }); }
  wear(n: number, kind: ThingKind) { this.creak(kind, 0.7); this.tone(280 + n * 45, 0.07, { type: 'triangle', to: 170 + n * 30, gain: 0.13 }); }
  warn(kind: ThingKind) { this.creak(kind, 0.4); this.tone(360, 0.09, { type: 'sine', to: 300, gain: 0.08 }); this.tone(360, 0.09, { type: 'sine', to: 300, gain: 0.08, delay: 0.13 }); }
  light() { this.tone(1319, 0.14, { type: 'sine', gain: 0.07 }); this.tone(1760, 0.16, { type: 'sine', gain: 0.05, delay: 0.05 }); }
  /** The next of several is marked; one is taken, the wished one with a small joy. */
  eye() { this.tone(640, 0.05, { type: 'triangle', gain: 0.08 }); }
  picked(wished: boolean) { this.tone(520, 0.07, { type: 'triangle', to: 780, gain: 0.1 }); if (wished) { this.tone(1047, 0.12, { type: 'sine', gain: 0.09, delay: 0.08 }); this.tone(1319, 0.18, { type: 'sine', gain: 0.08, delay: 0.16 }); } }
  /** Endless: a table is laid. */
  table() { [523, 659, 784].forEach((f, i) => this.tone(f, 0.13, { type: 'triangle', gain: 0.1, delay: i * 0.09 })); }
  mark() { this.tone(784, 0.12, { type: 'sine', gain: 0.09 }); }
  notyet() { this.tone(300, 0.08, { type: 'triangle', to: 250, gain: 0.1 }); this.tone(300, 0.08, { type: 'triangle', to: 250, gain: 0.1, delay: 0.11 }); }
  slip(kind: ThingKind, swing: boolean) {
    if (swing) { this.tone(180, 0.34, { type: 'triangle', to: 460, gain: 0.14 }); this.tone(460, 0.22, { type: 'sine', to: 240, gain: 0.08, delay: 0.2 }); return; }
    this.creak(kind, 0.3); [0.03, 0.07, 0.12].forEach((delay, i) => this.tone(900 - i * 180, 0.03, { type: 'square', to: 420, gain: 0.03, delay }));
    this.tone(330, 0.2, { type: 'sine', to: 220, gain: 0.1, delay: 0.05 });
  }
}
