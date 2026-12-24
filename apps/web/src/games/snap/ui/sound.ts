import { GameSound } from '../../kit/sound';
import { FOOD, type ThingKind } from '../engine/types';

/** A note: from, to, how long, its shape (q square, t triangle, w saw, s sine), how loud, how late. */
type Note = readonly [from: number, to: number, long: number, shape: 'q' | 't' | 'w' | 's', gain: number, late?: number];
const SHAPE = { q: 'square', t: 'triangle', w: 'sawtooth', s: 'sine' } as const;
/** A material: its creak at rest and how much higher it is just before it gives, then its break. */
interface Voice { creak: readonly Note[]; rise: number; snap: readonly Note[] }
const VOICES = {
  bread: { rise: 0.9, creak: [[1150, 700, 0.022, 'q', 0.03]], snap: [[2700, 600, 0.03, 'q', 0.09], [1750, 380, 0.045, 'q', 0.08, 0.006], [330, 130, 0.09, 't', 0.24], [2300, 1100, 0.018, 'q', 0.034, 0.045], [2040, 1100, 0.018, 'q', 0.028, 0.075], [1780, 1000, 0.018, 'q', 0.022, 0.115], [1520, 900, 0.018, 'q', 0.016, 0.15]] },
  salt: { rise: 1, creak: [[1700, 1100, 0.016, 'q', 0.03], [900, 700, 0.02, 't', 0.05, 0.01]], snap: [[3100, 900, 0.022, 'q', 0.08], [1300, 300, 0.05, 'q', 0.08], [410, 160, 0.08, 't', 0.24], [2700, 1300, 0.014, 'q', 0.045, 0.035], [1900, 800, 0.02, 'q', 0.045, 0.06], [2900, 1700, 0.012, 'q', 0.024, 0.1], [2500, 1500, 0.012, 'q', 0.018, 0.14]] },
  biscuit: { rise: 0.6, creak: [[820, 560, 0.026, 'q', 0.026], [420, 330, 0.03, 't', 0.05]], snap: [[1900, 420, 0.03, 'q', 0.075], [620, 150, 0.075, 't', 0.27], [1250, 500, 0.022, 'q', 0.045, 0.03], [990, 420, 0.024, 'q', 0.034, 0.07], [760, 340, 0.03, 'q', 0.02, 0.12]] },
  chocolate: { rise: 0.85, creak: [[230, 180, 0.06, 't', 0.09]], snap: [[520, 120, 0.08, 't', 0.32], [1400, 300, 0.026, 'q', 0.07], [880, 300, 0.035, 't', 0.1, 0.012]] },
  wood: { rise: 1.4, creak: [[150, 118, 0.075, 'w', 0.045], [620, 420, 0.025, 'q', 0.022, 0.02]], snap: [[1500, 210, 0.04, 'q', 0.1], [760, 110, 0.075, 'w', 0.09], [230, 80, 0.12, 't', 0.28], [1950, 500, 0.024, 'q', 0.06, 0.05], [980, 300, 0.03, 'q', 0.04, 0.09]] },
  bark: { rise: 0.8, creak: [[240, 190, 0.05, 'w', 0.035], [310, 240, 0.05, 'w', 0.028, 0.04]], snap: [[420, 190, 0.05, 'w', 0.09], [560, 230, 0.05, 'w', 0.085, 0.035], [740, 260, 0.05, 'w', 0.075, 0.07], [980, 300, 0.05, 'w', 0.06, 0.105], [300, 110, 0.12, 't', 0.24, 0.03]] },
  pod: { rise: 0.8, creak: [[330, 460, 0.045, 's', 0.07]], snap: [[260, 880, 0.07, 's', 0.26], [1500, 700, 0.02, 'q', 0.045], [620, 1250, 0.045, 's', 0.13, 0.08], [700, 1420, 0.045, 's', 0.11, 0.15], [780, 1600, 0.045, 's', 0.09, 0.22]] },
  carrot: { rise: 0.7, creak: [[380, 280, 0.04, 't', 0.08], [900, 640, 0.016, 'q', 0.02]], snap: [[1150, 180, 0.04, 'q', 0.1], [470, 95, 0.11, 't', 0.32], [820, 260, 0.03, 'q', 0.055, 0.04], [640, 220, 0.03, 'q', 0.035, 0.08]] },
  celery: { rise: 0.7, creak: [[700, 520, 0.025, 'q', 0.022], [760, 540, 0.025, 'q', 0.02, 0.035]], snap: [[1600, 360, 0.03, 'q', 0.08], [380, 120, 0.09, 't', 0.25], [1350, 420, 0.024, 'q', 0.06, 0.04], [1150, 380, 0.024, 'q', 0.05, 0.075], [950, 340, 0.024, 'q', 0.04, 0.11], [800, 300, 0.024, 'q', 0.03, 0.15]] },
  ice: { rise: 0.7, creak: [[1650, 1800, 0.07, 's', 0.05]], snap: [[3600, 1400, 0.02, 'q', 0.05], [520, 220, 0.05, 't', 0.14], [2093, 2093, 0.34, 's', 0.13], [2794, 2794, 0.28, 's', 0.08, 0.012], [3322, 3322, 0.2, 's', 0.05, 0.05], [2489, 2489, 0.2, 's', 0.045, 0.11], [3136, 3136, 0.16, 's', 0.035, 0.17]] },
  pane: { rise: 0.6, creak: [[2300, 2600, 0.05, 's', 0.035], [2900, 2500, 0.03, 's', 0.025, 0.03]], snap: [[4200, 1900, 0.018, 'q', 0.045], [700, 300, 0.05, 't', 0.13], [2637, 2637, 0.24, 's', 0.11], [3520, 3520, 0.18, 's', 0.07, 0.03], [3951, 3951, 0.16, 's', 0.05, 0.08], [3136, 3136, 0.16, 's', 0.05, 0.13], [4186, 4186, 0.12, 's', 0.03, 0.19]] },
  cane: { rise: 0.5, creak: [[1250, 1180, 0.03, 't', 0.05]], snap: [[2400, 700, 0.022, 'q', 0.08], [900, 260, 0.05, 't', 0.24], [1568, 1568, 0.16, 's', 0.09, 0.01], [2349, 2349, 0.12, 's', 0.05, 0.03]] },
  cake: { rise: 0.6, creak: [[260, 210, 0.05, 't', 0.08]], snap: [[360, 110, 0.12, 't', 0.32], [900, 280, 0.03, 'q', 0.04], [620, 250, 0.035, 'q', 0.03, 0.04], [480, 200, 0.05, 't', 0.08, 0.07]] },
  light: { rise: 0.6, creak: [[900, 1150, 0.05, 's', 0.05]], snap: [[2200, 700, 0.02, 'q', 0.05], [480, 200, 0.06, 't', 0.2], [1047, 1047, 0.3, 's', 0.1, 0.02], [1568, 1568, 0.3, 's', 0.08, 0.07], [2093, 2093, 0.34, 's', 0.06, 0.13], [2637, 2637, 0.3, 's', 0.035, 0.2]] },
  chalk: { rise: 0.6, creak: [[1500, 1650, 0.028, 't', 0.045], [600, 480, 0.02, 't', 0.05]], snap: [[2100, 520, 0.022, 'q', 0.075], [980, 260, 0.05, 't', 0.27], [1500, 800, 0.016, 'q', 0.028, 0.05], [1300, 700, 0.016, 'q', 0.018, 0.09]] },
  clay: { rise: 0.7, creak: [[340, 270, 0.045, 't', 0.08], [700, 520, 0.018, 'q', 0.016]], snap: [[1250, 240, 0.035, 'q', 0.09], [540, 170, 0.1, 't', 0.3], [310, 120, 0.12, 't', 0.18, 0.01], [900, 420, 0.03, 't', 0.08, 0.06], [760, 380, 0.03, 't', 0.06, 0.11]] },
  strands: { rise: 1.2, creak: [[980, 860, 0.018, 'q', 0.022], [1220, 1040, 0.018, 'q', 0.018, 0.03]], snap: [[2300, 900, 0.018, 'q', 0.07], [380, 160, 0.07, 't', 0.2], [2000, 800, 0.016, 'q', 0.055, 0.022], [2500, 1000, 0.016, 'q', 0.05, 0.04], [1800, 740, 0.016, 'q', 0.045, 0.062], [2200, 900, 0.016, 'q', 0.035, 0.088], [1600, 700, 0.016, 'q', 0.025, 0.12]] },
  shell: { rise: 0.8, creak: [[520, 400, 0.03, 't', 0.08], [1300, 900, 0.014, 'q', 0.022, 0.012]], snap: [[2400, 420, 0.026, 'q', 0.1], [700, 170, 0.07, 't', 0.32], [1700, 600, 0.02, 'q', 0.05, 0.05], [420, 200, 0.06, 't', 0.12, 0.09]] },
} satisfies Record<string, Voice>;
const VOICE: Record<ThingKind, keyof typeof VOICES> = {
  grisina: 'bread', covrig: 'salt', biscuit: 'biscuit', ciocolata: 'chocolate', creanga: 'wood', scoarta: 'bark', pastaie: 'pod', morcov: 'carrot', telina: 'celery',
  turture: 'ice', gheata: 'pane', baston: 'cane', turta: 'cake', verde: 'celery', nuia: 'wood', lumina: 'light', creta: 'chalk', lut: 'clay', paste: 'strands', aluna: 'shell',
};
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
  creak(kind: ThingKind, k: number) { const v = VOICES[VOICE[kind]]; this.play(v.creak, 1 + k * v.rise, 0.7 + k * 0.8); }
  /** The break (a giant's is deeper), and the bright note after a clean one, a step higher with each in a row. */
  snap(kind: ThingKind, clean: boolean, streak: number, big = false) {
    this.play(VOICES[VOICE[kind]].snap, big ? 0.72 : 1, 1);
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
