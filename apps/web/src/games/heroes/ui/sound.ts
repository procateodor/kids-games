import { GameSound } from '../../kit/sound';

/**
 * Heroes of the Meadow's own blips, on the shared ones (kit/sound.ts): soft ticks for the moves (never more than a
 * few a second, however many heroes are at it), a giggle when a Grump is cheered up, a chime when a spark is ready,
 * a fanfare of three notes for a special, a yawn when a hero sits down.
 */
export class HeroesSound extends GameSound {
  private lastMove = -1e9;
  private lastGiggle = -1e9;
  move(role: string) {
    const now = performance.now();
    if (now - this.lastMove < 140) return;
    this.lastMove = now;
    const f = role === 'guard' ? 196 : role === 'cheer' ? 330 : role === 'toss' ? 520 : role === 'help' ? 660 : role === 'trick' ? 587 : 150;
    this.tone(f, 0.04, { type: role === 'grump' ? 'sine' : 'triangle', to: f * (role === 'grump' ? 0.8 : 1.25), gain: role === 'grump' ? 0.03 : 0.04 });
  }
  place() { this.tone(523, 0.05, { type: 'triangle', to: 659, gain: 0.1 }); }
  lift() { this.tone(440, 0.04, { type: 'triangle', to: 392, gain: 0.08 }); }
  go() { [392, 523, 659].forEach((f, i) => this.tone(f, 0.1, { type: 'triangle', delay: i * 0.07, gain: 0.13 })); }
  ready() { [784, 1175].forEach((f, i) => this.tone(f, 0.1, { type: 'sine', delay: i * 0.08, gain: 0.12 })); }
  special() { [523, 784, 1047, 1568].forEach((f, i) => this.tone(f, 0.11, { type: 'triangle', delay: i * 0.05, gain: 0.13 })); }
  /** A heavy special (or a boss) comes down: a soft low thump, with a knock a small loudspeaker carries. */
  land() { this.tone(150, 0.2, { type: 'sine', to: 58, gain: 0.2 }); this.tone(300, 0.07, { type: 'triangle', to: 150, gain: 0.13 }); }
  giggle(big: boolean) {
    const now = performance.now();
    if (!big && now - this.lastGiggle < 120) return;
    this.lastGiggle = now;
    const f = big ? 523 : 659;
    for (let i = 0; i < (big ? 5 : 3); i++) this.tone(f * Math.pow(2, (i * 2) / 12), 0.07, { type: 'triangle', to: f * Math.pow(2, (i * 2 + 3) / 12), delay: i * 0.07, gain: 0.13 });
  }
  yawn() { this.tone(440, 0.4, { type: 'sine', to: 220, gain: 0.12 }); }
  up() { this.tone(330, 0.2, { type: 'sine', to: 660, gain: 0.1 }); }
  /** A Grump puffs up before its big move: where a phone's loudspeaker carries it, and rounder than `up`, so a warning is not taken for good news. */
  tell() { this.tone(330, 0.3, { type: 'triangle', to: 520, gain: 0.1 }); }
  /** A moment well caught: a bright rising pair. A special into nothing: one soft low note. */
  caught() { [784, 1047, 1568].forEach((f, i) => this.tone(f, 0.09, { type: 'triangle', delay: i * 0.06, gain: 0.13 })); }
  weak() { this.tone(330, 0.12, { type: 'sine', to: 262, gain: 0.08 }); }
  hush() { [660, 880, 1320].forEach((f, i) => this.tone(f, 0.08, { type: 'sine', delay: i * 0.05, gain: 0.12 })); }
  floor() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.1, { type: 'triangle', delay: i * 0.06, gain: 0.12 })); }
  toggle(on: boolean) { this.tone(on ? 660 : 440, 0.05, { type: 'triangle', gain: 0.08 }); }
  /** Something new for the child (a friend, a piece of gear, a look): a small bright run of bells, once the winning tune has had its say. */
  fresh() { [1047, 1319, 1568, 2093].forEach((f, i) => this.tone(f, 0.2, { type: 'sine', delay: 0.62 + i * 0.09, gain: 0.12 })); }
}
