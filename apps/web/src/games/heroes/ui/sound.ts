import type { Score } from '@/platform/audio/band/cues';
import { GameSound } from '../../kit/sound';
import type { Role } from '../engine/types';

/** What each hero, and a Grump, does as it makes its small move: a thing, never a note but the helper's. */
const MOVE: Record<Role | 'grump', (b: Score) => void> = {
  guard: (b) => { b.play('step', { pitch: 0.9, strong: 0.4, gain: 1.6 }); b.play('knock', { pitch: 1.05, delay: 0.006, strong: 0.2, long: 0.05 }); },
  cheer: (b) => b.play('shaker', { pitch: 0.42, strong: 0.4, long: 0.08 }),
  toss: (b) => { b.play('whoosh', { hz: 640, to: 1.4, long: 0.05 }); b.play('pof', { pitch: 1.7, delay: 0.035, strong: 0.2, long: 0.03 }); },
  help: (b) => { b.play('step', { pitch: 1.2, strong: 0.4, gain: 4 }); b.play('kalimba', { step: 0, delay: 0.012, strong: 0.2, long: 0.045 }); },
  trick: (b) => b.play('clack', { pitch: 0.84, strong: 0.3 }),
  grump: (b) => b.play('pof', { pitch: 0.9, strong: 0.2, long: 0.08 }),
};
/** And as it lets its special go, after the roll: a shield set down, a hop, leaves, a warm chord, a cork. */
const SPECIAL: Record<Role, (b: Score) => void> = {
  guard: (b) => { b.play('drum', { delay: 0.17, strong: 0.6 }); b.play('knock', { delay: 0.18, pitch: 0.7, strong: 0.6 }); },
  cheer: (b) => { b.play('bounce', { delay: 0.17, pitch: 1.2, strong: 0.6 }); b.play('clap', { delay: 0.3, strong: 0.5, gain: 0.8 }); },
  toss: (b) => { b.play('whoosh', { hz: 380, to: 1.6, delay: 0.16, long: 0.2, gain: 1.6 }); b.play('pof', { delay: 0.2, pitch: 1, strong: 0.5 }); b.play('whoosh', { hz: 420, to: 0.7, delay: 0.3, long: 0.16 }); b.play('pof', { delay: 0.4, pitch: 1.2, strong: 0.5 }); },
  help: (b) => b.tune('marimba', [[-2, 2], [0, 3, 5]], { delay: 0.18, every: 0.14, strong: 0.6 }),
  trick: (b) => { b.play('pop', { delay: 0.17, pitch: 0.9, strong: 0.6 }); b.play('knock', { delay: 0.25, pitch: 1.5, strong: 0.4, gain: 0.8 }); },
};

/**
 * Heroes of the Meadow's own sounds, on the band every game shares (kit/sound.ts): a soft thing for each move (four a
 * second at the most, however many heroes are at it), a clay pipe for the Grumps, tines for a spark that is ready.
 */
export class HeroesSound extends GameSound {
  private lastMove = -1e9;
  private lastGiggle = -1e9;
  move(role: Role | 'grump') {
    const now = performance.now();
    if (now - this.lastMove < 250) return;
    this.lastMove = now;
    this.cue('hum', MOVE[role] ?? MOVE.cheer, { strong: 0.5 });
  }
  /** A wooden figure set on the board; taken off it; no room for it, or nothing to ask of it. */
  place() { this.cue('touch', (b) => { b.play('knock', { pitch: 1, strong: 0.45, long: 0.09 }); b.play('clack', { pitch: 0.55, strong: 0.3, gain: 0.5 }); }, { strong: 0.7 }); }
  lift() { this.cue('touch', (b) => { b.play('knock', { pitch: 1.45, strong: 0.3, long: 0.05 }); b.play('creak', { hz: 780, to: 1.3, delay: 0.01, long: 0.05, gain: 0.5 }); }, { strong: 0.3 }); }
  /** Off they go: two on the drum, and up the bars. */
  go() { this.cue('event', (b) => { b.play('shaker', { pitch: 0.7, strong: 0.5 }); b.play('drum', { delay: 0.01, strong: 0.5, gain: 0.7 }); b.play('drum', { delay: 0.09, pitch: 1.2, strong: 0.65, gain: 0.7 }); b.tune('marimba', [0, 2, 3], { delay: 0.18, every: 0.09, strong: 0.6 }); }, { strong: 0.5 }); }
  /** A spark is ready: the child's moment, so it cuts through. */
  ready() { this.cue('event', (b) => { b.play('shaker', { pitch: 0.7, strong: 0.5 }); b.tune('kalimba', [3, 5], { delay: 0.014, every: 0.09, strong: 0.65 }); b.play('shaker', { delay: 0.1, pitch: 0.8, strong: 0.5, gain: 0.8 }); }, { strong: 0.9 }); }
  /** A special: the roll of every power, and what its hero does. */
  special(role: Role = 'cheer') { this.big(); this.cue('event', (b) => { b.play('power'); (SPECIAL[role] ?? SPECIAL.cheer)(b); }, { strong: 0.6 }); }
  /** A heavy special (or a boss) comes down on the turf. */
  land() { this.cue('bump', (b) => { b.play('thud', { pitch: 1.3, strong: 0.7 }); b.play('drum', { strong: 0.5, gain: 0.8 }); b.play('pof', { pitch: 1.2, strong: 0.5, gain: 0.8 }); }, { strong: 0.5 }); }
  /** A Grump is cheered up: two puffs of a clay pipe, no two Grumps alike; a big one: four, and lower. */
  giggle(big: boolean) {
    const now = performance.now();
    if (!big && now - this.lastGiggle < 120) return;
    this.lastGiggle = now;
    const own = 2 + Math.floor(3 * Math.random());
    if (big) this.cue('event', (b) => [0, 1, 0, 2].forEach((step, i) => b.play('pipe', { step, to: 1.02, delay: i * 0.11, long: 0.08, strong: 0.8 })), { strong: 0.4 });
    else this.cue('gain', (b) => [own, own + 1].forEach((step, i) => b.play('pipe', { step, to: 1.02, delay: i * 0.095, long: 0.07, strong: 0.8 })), { strong: 0.3 });
  }
  /** A hero sits down: a sleepy breath out; it is up again: a breath in, and here it is. */
  yawn() { this.cue('bump', (b) => { b.play('whoosh', { hz: 620, to: 0.7, long: 0.3 }); b.play('pipe', { hz: 587, to: 0.84, delay: 0.03, long: 0.26, strong: 0.2, gain: 0.45 }); b.play('pof', { delay: 0.27, pitch: 1.1, strong: 0.3, gain: 0.7 }); }, { strong: 0.1 }); }
  up() { this.cue('event', (b) => { b.play('whoosh', { hz: 520, to: 1.6, long: 0.2, gain: 1.4 }); b.tune('kalimba', [0, 3], { delay: 0.17, every: 0.11, strong: 0.55 }); }, { strong: 0.3 }); }
  /** A Grump puffs up before its big move: two alike on a soft drum, and its breath under them. */
  tell() { this.cue('call', (b) => { b.play('whoosh', { hz: 480, to: 1.4, long: 0.3, gain: 1.5 }); b.play('step', { pitch: 0.8, strong: 0.5, gain: 3 }); for (const delay of [0, 0.17]) { b.play('drum', { pitch: 1.4, delay, strong: 0.4, gain: 0.5 }); b.play('pipe', { step: -1, delay, long: 0.1, strong: 0.5 }); } }, { strong: 0.5 }); }
  /** A moment well caught: a clap, and up the bars. A special into nothing: one pat. */
  caught() { this.cue('event', (b) => { b.play('clap', { strong: 0.7 }); b.tune('marimba', [3, 5, 7], { delay: 0.03, every: 0.08, strong: 0.6 }); }, { strong: 0.8 }); }
  weak() { this.cue('soft', (b) => { b.play('step', { pitch: 0.8, strong: 0.5, gain: 4 }); b.play('drum', { pitch: 2, delay: 0.008, strong: 0.3, gain: 0.5, long: 0.07 }); b.play('knock', { pitch: 1.3, delay: 0.004, strong: 0.2, gain: 0.9, long: 0.05 }); }, { strong: 0.6 }); }
  /** The big move is stopped: its breath let out, and all is calm. */
  hush() { this.cue('event', (b) => { b.play('whoosh', { hz: 760, to: 0.6, long: 0.28, gain: 1.5 }); b.tune('kalimba', [3, 2, 0], { delay: 0.12, every: 0.13, strong: 0.45 }); }, { strong: 0.3 }); }
  floor() { this.cleared(); }
  /** A wooden switch: on, off. */
  toggle(on: boolean) { this.cue('touch', (b) => { b.play('clack', { pitch: on ? 0.65 : 0.85, strong: 0.35 }); b.play('clack', { pitch: on ? 0.9 : 0.6, delay: 0.05, strong: 0.4 }); }, { strong: 0.5 }); }
  /** Something new for the child: the win came a second before (the feast), so it is heard sooner than elsewhere. */
  override fresh() { this.play('new', { delay: 0.65 }); }
}
