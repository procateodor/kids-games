import type { Score } from '@/platform/audio/band/cues';
import type { Kind } from '@/platform/audio/band/kinds';
import type { SoundName } from '@/platform/audio/band/sounds';
import type { CueOptions, PlayOptions } from '@/platform/audio/player';
import { GameSound } from '../../kit/sound';
import type { ThingKind } from '../engine/types';
import type * as Rare from './rare';

/** Some of the band's things, struck together or one after another. */
type Bits = readonly (readonly [SoundName, PlayOptions])[];
/** A material: its creak at rest and how much higher it is just before it gives, then its break. */
export interface Voice { creak: Bits; rise: number; snap: Bits }
/** Every material's voice comes with its art (render/goods); until then it is a plain crack. */
export const VOICES: Partial<Record<ThingKind, Voice>> = {};
const PLAIN: Voice = { rise: 0.6, creak: [['crack', { strong: 0.1, long: 0.02 }]], snap: [['crack', { strong: 0.8 }]] };
/** A material's own things, struck: as it bends, or as it breaks. */
export const strike = (b: Score, kind: ThingKind, part: 'creak' | 'snap', pitch: number, gain = 1, delay = 0) => {
  for (const [name, o] of (VOICES[kind] ?? PLAIN)[part]) b.play(name, { ...o, pitch: (o.pitch ?? 1) * pitch, gain: (o.gain ?? 1) * gain, delay: (o.delay ?? 0) + delay });
};
export type Cue = (as: Kind, write: (b: Score) => void, o?: CueOptions) => void;
/** What happens round the bending and the breaking is a file of its own, on its way as soon as the game is; a knock on the wood stands in for it until then. */
let rare: Partial<typeof Rare> = {};
void import('./rare').then((m) => { rare = m; }, () => {});

/**
 * Snap!'s sounds, on the band every game shares (kit/sound.ts): the game is what its things sound like. Each material
 * bends and breaks in its own way; wood is what they lie on, and tines say what went well.
 */
export class SnapSound extends GameSound {
  private say(name: keyof typeof Rare, ...a: unknown[]) {
    const cue: Cue = (as, write, o) => this.cue(as, write, o), f = rare[name] as ((cue: Cue, ...a: unknown[]) => void) | undefined;
    if (f) f(cue, ...a); else this.play('knock', { as: 'touch' });
  }
  /** The creak, a grain for each step of the bend, higher and louder the nearer it is to giving. */
  creak(kind: ThingKind, k: number) { this.cue('hum', (b) => strike(b, kind, 'creak', 1 + k * (VOICES[kind] ?? PLAIN).rise), { strong: 0.1 + 0.9 * k }); }
  /** The break (a giant's is deeper, and gives twice; a crooked one crumbles after), and the note after a clean one, a step higher with each in a row. */
  snap(kind: ThingKind, clean: boolean, streak: number, big = false) {
    this.cue('event', (b) => {
      strike(b, kind, 'snap', big ? 0.72 : 1);
      if (big) b.play('thud', { pitch: 1.4 });
      if (big || !clean) strike(b, kind, 'snap', big ? 0.85 : 1.25, 0.4, 0.13);
      if (clean) b.play('kalimba', { combo: streak, delay: 0.07, strong: 0.5, gain: 0.55 });
    }, { strong: big ? 0.05 : -0.05 });
  }
  /** One stick more of a bundle: its break, small, higher with each. */
  stick(n: number, kind: ThingKind) { this.cue('gain', (b) => strike(b, kind, 'snap', 1.1 + n * 0.06), { strong: 0.2 }); }
  rest(kind: ThingKind) { this.say('rest', kind); }
  bite(n: number) { this.say('bite', n); }
  come() { this.say('come'); }
  heave() { this.say('heave'); }
  wear(n: number, kind: ThingKind) { this.say('wear', n, kind); }
  warn(kind: ThingKind) { this.say('warn', kind); }
  light() { this.say('light'); }
  eye() { this.say('eye'); }
  picked(wished: boolean) { this.say('picked', wished); }
  table() { this.say('table'); }
  notyet() { this.say('notyet'); }
  slip(kind: ThingKind, swing: boolean) { this.say('slip', kind, swing); }
}
