import type { Score } from '@/platform/audio/band/cues';
import { foot, voices } from '../ui/sound';

/** What an animal's own move sounds like (D-285), with the instruments of the log: from the start of it to the moment it lands, at 0.76 s. */
function ownVoice(b: Score, animal: number): void {
  b.play('cloth', { hz: 1100, long: 0.08, gain: 0.8 });
  const run = (n: number, from: number, every: number, up: number) => { for (let i = 0; i < n; i++) foot(b, 0.85 + (i % 2) * 0.12 + i * up, from + i * every); };
  switch (animal) {
    case 0: foot(b, 1, 0.15); foot(b, 0.75, 0.38); b.play('whoosh', { hz: 420, to: 1.9, delay: 0.42, long: 0.22 }); b.play('thud', { pitch: 0.95, delay: 0.72, strong: 0.8 }); b.play('creak', { hz: 380, to: 1.5, delay: 0.76, long: 0.2 }); break;
    case 1: b.play('whoosh', { hz: 340, to: 1.3, delay: 0.05, long: 0.34 }); b.play('drum', { delay: 0.7, strong: 0.8 }); b.play('pof', { pitch: 0.7, delay: 0.74, strong: 1, long: 0.2 }); break;
    case 2: b.play('creak', { hz: 420, to: 0.8, delay: 0.05, long: 0.14 }); b.play('pipe', { step: -2, delay: 0.24, long: 0.09, strong: 0.5 }); b.play('pipe', { step: 1, delay: 0.32, long: 0.14, strong: 0.5 }); b.play('whoosh', { hz: 500, to: 1.5, delay: 0.27, long: 0.4 }); foot(b, 0.7, 0.75); break;
    case 3: b.play('whoosh', { hz: 500, to: 1.8, delay: 0.05, long: 0.18 }); b.tune('pipe', [2, 4], { delay: 0.2, every: 0.13, strong: 0.35 }); b.play('whoosh', { hz: 700, to: 0.6, delay: 0.6, long: 0.18 }); break;
    case 4: for (let i = 0; i < 7; i++) b.play('knock', { pitch: 0.7 + i * 0.05, delay: 0.2 + 0.52 * (1 - (1 - i / 7) ** 1.6), strong: 0.25 + i * 0.05, long: 0.05 }); b.play('pof', { pitch: 1, delay: 0.76, strong: 0.8 }); break;
    case 5: b.play('drop', { pitch: 0.8, delay: 0.24, strong: 0.6 }); b.play('whoosh', { hz: 560, to: 1.3, delay: 0.5, long: 0.2 }); b.play('splash', { pitch: 1.2, delay: 0.72, strong: 0.7, gain: 1.1 }); b.play('rain', { delay: 0.95, long: 0.3, strong: 0.5 }); break;
    case 6: run(9, 0.1, 0.075, 0.05); b.tune('marimba', [0, 1, 2, 3, 4], { delay: 0.3, every: 0.09, strong: 0.3 }); b.play('block', { hz: 780, delay: 0.76, strong: 0.5 }); break;
    case 7: b.play('pipe', { step: -3, delay: 0.2, long: 0.16, strong: 0.45 }); b.play('pipe', { step: -4, delay: 0.42, long: 0.34, strong: 0.5 }); for (let i = 0; i < 4; i++) b.play('step', { delay: 0.86 + i * 0.13, gain: 1 }); break;
    case 8: b.play('whoosh', { hz: 380, to: 1.4, delay: 0.16, long: 0.3 }); b.play('thud', { pitch: 0.85, delay: 0.75, strong: 1 }); b.play('clack', { pitch: 0.7, delay: 0.755, strong: 0.7 }); b.play('creak', { hz: 420, to: 1.3, delay: 0.8, long: 0.18 }); break;
    case 9: for (let i = 0; i < 7; i++) b.play('cloth', { hz: 760 + (i % 2) * 160, delay: 0.08 + i * 0.1, long: 0.08, gain: 1.4 }); b.play('whoosh', { hz: 460, to: 1.5, delay: 0.5, long: 0.36 }); break;
    case 10: run(10, 0.05, 0.07, 0.03); b.tune('kalimba', [4, 5, 4, 5, 6, 5], { delay: 0.5, every: 0.1, strong: 0.3 }); break;
    default: run(8, 0.08, 0.08, 0); b.play('whoosh', { hz: 420, to: 1.7, delay: 0.3, long: 0.42 }); b.play('pof', { pitch: 1.05, delay: 0.76, strong: 0.8 }); b.play('pof', { pitch: 0.85, delay: 1.0, strong: 1 });
  }
}
voices.own = ownVoice;
