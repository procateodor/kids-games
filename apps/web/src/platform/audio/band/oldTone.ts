import type { PlayOptions } from '../player';
import type { SoundName } from './sounds';

export interface OldNote { hz: number; dur: number; type: OscillatorType; to?: number; gain: number; delay: number }

/** A bare wave dies away from its first moment, and is heard as a third of its height. */
const LEVEL = 0.28;

/**
 * The games' notes from before the band: a bare wave of `hz` for `dur` seconds, sliding `to` another pitch. Until such a
 * game says what happens by name (`play`), each note is given to what in the band is nearest to what it was meant to be.
 */
export function oldTone({ hz, dur, type, to = hz, gain, delay }: OldNote): { name: SoundName; hz: number; level: number; o: PlayOptions } {
  const slide = to / hz, far = Math.abs(Math.log2(slide)) > 0.36;
  const as = (name: SoundName, o: PlayOptions = {}, at = hz, level = gain) => ({ name, hz: at, level: level * LEVEL, o: { delay, strong: Math.min(0.8, 0.25 + gain * 2.2), ...o } });
  // the harsh waves were turned down for being harsh; an instrument of the same loudness is not
  if (type === 'sawtooth') return hz < 160 ? as('putt', {}, Math.max(200, hz * 2.4), gain * 1.6) : as('creak', { to: slide, long: dur }, Math.min(1400, hz * 2), gain * 1.4);
  if (type === 'square' && dur <= 0.08) return as('block', {}, Math.min(1300, Math.max(420, hz)), gain * 1.6);
  if (far) {
    if (hz < 280 && to < hz) return as(hz < 180 ? 'thud' : 'knock', {}, hz < 180 ? 230 : 460);
    if (dur <= 0.055) return slide > 1 ? as('pop') : as(hz > 1000 ? 'clack' : 'knock', {}, Math.min(1500, Math.max(400, hz)));
    if (dur <= 0.13) return slide > 1 ? as(hz > 650 ? 'drop' : 'pop') : hz < 650 ? as('knock', {}, Math.max(400, hz)) : as('whoosh', { to: slide, long: dur * 1.6 }, hz * 0.8, gain * 0.9);
    if (gain <= 0.08) return as('whoosh', { to: slide, long: Math.max(0.16, dur) }, hz, gain);
    return hz < 260 ? as('bounce', {}, 300) : as('pipe', { to: slide, long: Math.max(0.12, dur) }, Math.max(330, hz), gain * 0.7);
  }
  if (hz < 320 && dur <= 0.13) return as('knock', {}, Math.max(380, hz * 1.5));
  if (hz >= 1100) return as('bell', { long: Math.max(0.16, dur * 1.5) }, Math.max(1047, hz), gain * 0.8);
  // a small slide was a lilt in the voice of a note: the bar has its own
  return as(type === 'sine' ? 'kalimba' : 'marimba', { long: Math.max(0.12, dur * 1.8) }, hz * Math.sqrt(slide));
}
