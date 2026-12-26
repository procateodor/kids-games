import type { PlayOptions } from '../player';
import type { SoundName } from './sounds';

export interface OldNote { type?: OscillatorType; to?: number; gain?: number; delay?: number }

/** A bare wave of height 1, dying away from its first moment, against an ordinary stroke of the band. */
const LEVEL = 4;
/** The nearest of the band's five notes, and none so high that it is shrill. */
const near = (hz: number) => { while (hz > 1800) hz /= 2; const n = (12 * Math.log2(hz / 523.25) % 12 + 12) % 12, to = [0, 2, 4, 7, 9, 12].reduce((a, b) => (Math.abs(b - n) < Math.abs(a - n) ? b : a)); return hz * 2 ** ((to - n) / 12); };

/**
 * The games' notes from before the band: a bare wave of `hz` for `dur` seconds, sliding `to` another pitch. Until such a
 * game says what happens by name (`play`), each note is given to what in the band is nearest to what it was meant to be.
 */
export function oldTone(hz: number, dur: number, { type = 'sine', to = hz, gain = 0.18, delay = 0 }: OldNote = {}): { name: SoundName; hz: number; level: number; o: PlayOptions } {
  const slide = to / hz, far = Math.abs(Math.log2(slide)) > 0.36;
  const as = (name: SoundName, o: PlayOptions = {}, at = hz, level = gain) => ({ name, hz: at, level: level * LEVEL, o: { delay, strong: Math.min(0.8, 0.25 + gain * 2.2), ...o } });
  // the harsh waves were turned down for being harsh; an instrument of the same loudness is not
  if (type === 'sawtooth') return hz < 160 ? as('putt', {}, Math.max(200, hz * 2.4)) : as('creak', { to: slide, long: dur }, Math.min(1400, hz * 2), gain * 1.4);
  if (type === 'square' && dur <= 0.08) return as('block', {}, Math.min(1300, Math.max(420, hz)), gain * 1.6);
  if (far) {
    if (hz < 280 && to < hz) return as(hz < 180 ? 'thud' : 'knock', {}, hz < 180 ? 230 : 460);
    if (dur <= 0.055) return slide > 1 ? as('pop', {}, Math.min(900, Math.max(380, hz))) : as(hz > 1000 ? 'clack' : 'knock', {}, Math.min(1500, Math.max(400, hz)));
    if (dur <= 0.13) return slide > 1 ? as(hz > 650 ? 'drop' : 'pop', {}, Math.min(1200, Math.max(380, hz))) : hz < 650 ? as('knock', {}, Math.max(400, hz)) : as('whoosh', { to: slide, long: dur * 1.6 }, hz * 0.8, gain * 0.9);
    if (gain <= 0.08) return as('whoosh', { to: slide, long: Math.max(0.16, dur) }, hz, gain);
    return hz < 260 ? as('bounce', {}, 300) : as('pipe', { to: slide, long: Math.max(0.12, dur) }, near(Math.max(330, hz)), gain * 0.7);
  }
  if (hz < 320 && dur <= 0.13) return as('knock', {}, Math.max(380, hz * 1.5));
  if (hz >= 1100) return as('bell', { long: Math.max(0.16, dur * 1.5) }, near(Math.max(1040, hz)), gain * 0.8);
  // a small slide was a lilt in the voice of a note: the bar has its own
  return as(type === 'sine' ? 'kalimba' : 'marimba', { long: Math.max(0.12, dur * 1.8) }, near(hz * Math.sqrt(slide)));
}
