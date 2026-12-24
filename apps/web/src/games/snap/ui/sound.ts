import { GameSound } from '../../kit/sound';
import type { ThingKind } from '../engine/types';

type Voice = 'bread' | 'chocolate' | 'ice' | 'wood';
const VOICE: Record<ThingKind, Voice> = { grisina: 'bread', ciocolata: 'chocolate', turture: 'ice', creanga: 'wood', verde: 'wood', nuia: 'wood' };
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16];

/**
 * Snap!'s sounds on the shared ones (kit/sound.ts). A break is a few very short notes that fall through a wide range at
 * once, none in tune with another, over a small thud: that is what a crack is made of. Each material has its own.
 */
export class SnapSound extends GameSound {
  /** The creak, a grain for each step of the bend, higher the nearer it is to giving. */
  creak(kind: ThingKind, k: number) {
    const v = VOICE[kind];
    if (v === 'bread') { this.tone(1150 + k * 1050, 0.022, { type: 'square', to: 700 + k * 500, gain: 0.022 + k * 0.022 }); if (k > 0.6) this.tone(2350 + k * 500, 0.018, { type: 'square', to: 1500, gain: 0.02, delay: 0.022 }); }
    else if (v === 'chocolate') this.tone(230 + k * 190, 0.06, { type: 'triangle', to: 180 + k * 140, gain: 0.07 + k * 0.05 });
    else if (v === 'ice') { this.tone(1650 + k * 1150, 0.07, { type: 'sine', to: 1800 + k * 1350, gain: 0.035 + k * 0.03 }); if (k > 0.5) this.tone(3100, 0.03, { type: 'sine', to: 2500, gain: 0.02, delay: 0.03 }); }
    else { this.tone(150 + k * 210, 0.075, { type: 'sawtooth', to: 118 + k * 170, gain: 0.03 + k * 0.03 }); this.tone(620 + k * 420, 0.025, { type: 'square', to: 420, gain: 0.018 + k * 0.012, delay: 0.02 }); }
  }
  /** The break, and the bright note after a clean one, a step higher with each in a row. */
  snap(kind: ThingKind, clean: boolean, streak: number) {
    const v = VOICE[kind];
    if (v === 'bread') {
      this.tone(2700, 0.03, { type: 'square', to: 600, gain: 0.09 }); this.tone(1750, 0.045, { type: 'square', to: 380, gain: 0.08, delay: 0.006 });
      this.tone(330, 0.09, { type: 'triangle', to: 130, gain: 0.24 });
      [0.045, 0.075, 0.115, 0.15].forEach((delay, i) => this.tone(2300 - i * 260, 0.018, { type: 'square', to: 1100, gain: 0.034 - i * 0.006, delay }));
    } else if (v === 'chocolate') {
      this.tone(520, 0.08, { type: 'triangle', to: 120, gain: 0.32 }); this.tone(1400, 0.026, { type: 'square', to: 300, gain: 0.07 }); this.tone(880, 0.035, { type: 'triangle', to: 300, gain: 0.1, delay: 0.012 });
    } else if (v === 'ice') {
      this.tone(3600, 0.02, { type: 'square', to: 1400, gain: 0.05 }); this.tone(520, 0.05, { type: 'triangle', to: 220, gain: 0.14 });
      [[2093, 0.34, 0.13, 0], [2794, 0.28, 0.08, 0.012], [3322, 0.2, 0.05, 0.05], [2489, 0.2, 0.045, 0.11], [3136, 0.16, 0.035, 0.17]].forEach(([f, d, gain, delay]) => this.tone(f!, d!, { type: 'sine', gain, delay }));
    } else {
      this.tone(1500, 0.04, { type: 'square', to: 210, gain: 0.1 }); this.tone(760, 0.075, { type: 'sawtooth', to: 110, gain: 0.09 }); this.tone(230, 0.12, { type: 'triangle', to: 80, gain: 0.28 });
      this.tone(1950, 0.024, { type: 'square', to: 500, gain: 0.06, delay: 0.05 }); this.tone(980, 0.03, { type: 'square', to: 300, gain: 0.04, delay: 0.09 });
    }
    if (clean) {
      const f = 587 * 2 ** (SCALE[Math.min(SCALE.length - 1, Math.max(0, streak - 1))]! / 12);
      this.tone(f, 0.2, { type: 'triangle', gain: 0.11, delay: 0.13 }); this.tone(f * 1.5, 0.26, { type: 'sine', gain: 0.07, delay: 0.2 });
    }
  }
  /** What follows it, in the picture's own time: a piece comes to rest, a friend takes three bites. */
  after(kind: ThingKind, eaten: boolean, stored: boolean) {
    const v = VOICE[kind];
    if (stored) { if (v === 'ice') this.tone(700, 0.12, { type: 'sine', to: 1250, gain: 0.08, delay: 0.735 }); else this.tone(v === 'wood' ? 300 : 420, 0.06, { type: 'triangle', to: 190, gain: 0.1, delay: 0.735 }); }
    if (eaten) [0.895, 1.205, 1.515].forEach((delay, i) => { this.tone(520 - i * 40, 0.05, { type: 'triangle', to: 240, gain: 0.07, delay }); this.tone(1500, 0.016, { type: 'square', to: 800, gain: 0.018, delay: delay + 0.02 }); });
  }
  come() { this.tone(330, 0.09, { type: 'sine', to: 520, gain: 0.06 }); }
  wear(n: number, kind: ThingKind) { this.creak(kind, 0.7); this.tone(280 + n * 45, 0.07, { type: 'triangle', to: 170 + n * 30, gain: 0.13 }); }
  warn(kind: ThingKind) { this.creak(kind, 0.4); this.tone(360, 0.09, { type: 'sine', to: 300, gain: 0.08 }); this.tone(360, 0.09, { type: 'sine', to: 300, gain: 0.08, delay: 0.13 }); }
  light() { this.tone(1319, 0.14, { type: 'sine', gain: 0.07 }); this.tone(1760, 0.16, { type: 'sine', gain: 0.05, delay: 0.05 }); }
  mark() { this.tone(784, 0.12, { type: 'sine', gain: 0.09 }); }
  notyet() { this.tone(300, 0.08, { type: 'triangle', to: 250, gain: 0.1 }); this.tone(300, 0.08, { type: 'triangle', to: 250, gain: 0.1, delay: 0.11 }); }
  slip(kind: ThingKind, swing: boolean) {
    if (swing) { this.tone(180, 0.34, { type: 'triangle', to: 460, gain: 0.14 }); this.tone(460, 0.22, { type: 'sine', to: 240, gain: 0.08, delay: 0.2 }); return; }
    this.creak(kind, 0.3); [0.03, 0.07, 0.12].forEach((delay, i) => this.tone(900 - i * 180, 0.03, { type: 'square', to: 420, gain: 0.03, delay }));
    this.tone(330, 0.2, { type: 'sine', to: 220, gain: 0.1, delay: 0.05 });
  }
}
