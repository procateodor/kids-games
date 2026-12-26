import { GameSound } from '../../kit/sound';

/** Garden paths, water and mud (D-265), and creatures that only want a wash; the rest is the kit's. */
export class SplashSound extends GameSound {
  private sprayed = -1e9;
  private since = 0;
  private landed = -1e9;
  private giggles = 0;
  /** The sprayer: fine water, three times a second at most; sprayed for long, it steps back. */
  spray() {
    const now = performance.now();
    if (now - this.sprayed < 320) return;
    if (now - this.sprayed > 900) this.since = now;
    this.sprayed = now;
    this.play('spray', { pitch: 0.56, long: 0.1, as: 'hum', strong: now - this.since > 3000 ? 0.3 : 0.75 });
  }
  /** A drop on mud, five a second at most, every one another size; on what stops it, a lid. */
  hit(blocked: boolean) {
    const now = performance.now();
    if (now - this.landed < 200) return;
    this.landed = now;
    if (blocked) this.play('clack', { pitch: 1.3, strong: 0.3, as: 'hum' });
    else this.cue('hum', (b) => { b.play('splash', { pitch: 1.2, strong: 0, long: 0.03, gain: 0.7 }); b.play('drop', { pitch: 1 + (now % 7) * 0.09, strong: 0.2, long: 0.06 }); }, { strong: 0.3 });
  }
  /** One is washed: the last of the water, and two puffs of a giggle. */
  giggle() { const step = this.giggles++ % 2 ? 3 : 2; this.cue('gain', (b) => { b.play('splash', { pitch: 1.2, strong: 0.2, long: 0.06, gain: 0.7 }); b.play('pipe', { step, delay: 0.03, long: 0.06, strong: 0.6 }); b.play('pipe', { step: step + 1, delay: 0.1, long: 0.07, strong: 0.6 }); }); }
  /** One is about to throw: two thick bubbles in the mud, the second higher. */
  tell() { this.cue('call', (b) => { b.play('splash', { pitch: 0.6, strong: 0.1, long: 0.08 }); b.play('pop', { pitch: 0.75, strong: 0.5 }); b.play('pop', { pitch: 1.1, delay: 0.09, strong: 0.5 }); }, { strong: 0.1 }); }
  /** Mud on the path. */
  plop() { this.cue('soft', (b) => { b.play('thud', { pitch: 1.5, strong: 0.4, long: 0.05 }); b.play('pof', { strong: 0.5, long: 0.06, gain: 0.7 }); b.play('gravel', { pitch: 0.6, delay: 0.03, long: 0.05, gain: 0.5 }); }, { strong: 0.3 }); }
  /** Mud on the child: a fat, wet splat, and a drip after it. */
  splat() { this.cue('bump', (b) => { b.play('splash', { pitch: 0.7, strong: 0.7, long: 0.12 }); b.play('pof', { pitch: 1.1, strong: 0.9, gain: 1.4 }); b.play('drop', { pitch: 0.9, delay: 0.2, strong: 0.4, gain: 0.6 }); }, { strong: 0.6 }); }
  /** The big bubble took it: it bursts, and all is well. */
  pop() { this.cue('event', (b) => { b.play('pop', { pitch: 1.4, strong: 0.9, gain: 1.2 }); b.play('rain', { pitch: 1.3, delay: 0.02, long: 0.12, gain: 0.7 }); b.play('kalimba', { step: 3, delay: 0.09, strong: 0.45 }); b.play('kalimba', { step: 2, delay: 0.19, strong: 0.4 }); }, { strong: 0.3 }); }
  drop() { this.cue('gain', (b) => { b.play('splash', { pitch: 1.3, strong: 0, long: 0.03, gain: 0.8 }); b.play('drop', { pitch: 1.3, delay: 0.006, strong: 0.4 }); }); }
  /** A heart back between two gardens. */
  heal() { this.tune('kalimba', [0, 2], { every: 0.11, strong: 0.45, as: 'event' }); }
  /** The garden's gate: its latch, its hinge, and on. */
  gate() { this.cue('event', (b) => { b.play('knock', { pitch: 1.3, strong: 0.6 }); b.play('creak', { hz: 620, to: 1.3, delay: 0.04, long: 0.16, gain: 1.3 }); b.play('cleared', { delay: 0.18 }); }, { strong: 0.5 }); }
  /** Three cards laid down, and a question. */
  offer() { this.cue('event', (b) => { for (const i of [0, 1, 2]) { b.play('rustle', { delay: i * 0.08, long: 0.06, gain: 1.4 }); b.play('knock', { pitch: 1.5, delay: i * 0.08 + 0.02, strong: 0.2, gain: 0.35 }); } b.play('hint', { delay: 0.27 }); }, { strong: 0.2 }); }
  /** A big one comes, or changes its mood. */
  warn() { this.cue('call', (b) => { b.play('warn'); b.play('drum', { strong: 0.4, gain: 0.7 }); b.play('drum', { delay: 0.15, strong: 0.5, gain: 0.7 }); }); }
  /** The big one is clean: water poured over, and one wide chord. The win, when it follows, waits for it. */
  bossGone() { this.big(); this.cue('big', (b) => { b.play('splash', { strong: 0.8, gain: 0.9 }); b.play('rain', { delay: 0.1, long: 0.4, strong: 1 }); [0, 2, 3, 5, 7].forEach((step, i) => b.play('marimba', { step, delay: 0.36 + i * 0.028, strong: 0.65 })); }, { strong: 0.2 }); }
}
