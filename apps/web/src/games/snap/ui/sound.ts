import type { Score } from '@/platform/audio/band/cues';
import type { Kind } from '@/platform/audio/band/kinds';
import type { SoundName } from '@/platform/audio/band/sounds';
import type { CueOptions, PlayOptions } from '@/platform/audio/player';
import { GameSound } from '../../kit/sound';
import type { ThingKind } from '../engine/types';
import type * as Cues from './cues';

/** Some of the band's things, struck together or one after another. */
type Bits = readonly (readonly [SoundName, PlayOptions])[];
/** A material: its creak at rest and how much higher it is just before it gives, then its break. */
export interface Voice { creak: Bits; rise: number; snap: Bits }
/** Every material's voice comes with its art (render/goods); until then it is a plain crack. */
export const VOICES: Partial<Record<ThingKind, Voice>> = {};
export type Cue = (as: Kind, write: (b: Score) => void, o?: CueOptions) => void;
/** What each cue is made of is a file of its own (./cues), on its way as soon as the game is, long before the first thing is on the board; a small crack stands in for it until then. */
let cues: Partial<typeof Cues> = {};
void import('./cues').then((m) => { cues = m; }, () => {});

/**
 * Snap!'s sounds, on the band every game shares (kit/sound.ts): the game is what its things sound like. Each material
 * bends and breaks in its own way; wood is what they lie on, and tines say what went well.
 */
export class SnapSound extends GameSound {
  private say(name: keyof typeof Cues, ...a: unknown[]) {
    const cue: Cue = (as, write, o) => this.cue(as, write, o), f = cues[name] as ((cue: Cue, ...a: unknown[]) => void) | undefined;
    if (f) f(cue, ...a); else this.play('crack', { as: 'touch' });
  }
  private creaked = -1e9;
  private rested = -1e9;
  /** Wood creaks when it is near to giving, not all through the bend, and ten times a second at the most. */
  creak(kind: ThingKind, k: number) { const now = performance.now(); if (k < 0.6 || now - this.creaked < 100) return; this.creaked = now; this.say('creak', kind, k); }
  snap(kind: ThingKind, clean: boolean, streak: number, big = false) { this.say('snap', kind, clean, streak, big); }
  stick(n: number, kind: ThingKind) { this.say('stick', n, kind); }
  /** The pieces of one break come to rest together: heard once. */
  rest(kind: ThingKind) { const now = performance.now(); if (now - this.rested < 60) return; this.rested = now; this.say('rest', kind); }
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
