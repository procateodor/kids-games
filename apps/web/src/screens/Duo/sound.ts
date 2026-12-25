import { AudioSleeper, setAmbientSession } from '@/platform/audio/session';
import type { Side } from './match';

/** The five lilies of a turn, one step up each: a small tune that a good turn plays to its end. */
const STEPS = [523.25, 587.33, 659.25, 783.99, 880];
/** Each player's own two notes and voice: the left one low and round, the right one higher and brighter. */
const CALL: Readonly<Record<Side, { notes: readonly [number, number]; type: OscillatorType; gain: number }>> = {
  left: { notes: [329.63, 493.88], type: 'sine', gain: 0.2 },
  right: { notes: [554.37, 830.61], type: 'triangle', gain: 0.13 },
};

interface Tone { type?: OscillatorType; to?: number; gain?: number; delay?: number }

/**
 * The pond's sounds: whose turn it is, a lily that opens, a hop, a clap. Synthesized, in a context made on the first
 * gesture that sleeps between them (D-182). Not built on the games' own class (kit/sound.ts): taken from there alone, it
 * stood in a file of its own and every game's download grew by it, and a few soft notes need none of its care for
 * many at once.
 */
export class DuoSound {
  private ctx: AudioContext | null = null;
  private readonly sleeper = new AudioSleeper(() => this.ctx);
  private unwatch: (() => void) | null = null;

  /** `level()` returns 0 when muted, else the effects volume 0..1. */
  constructor(private readonly level: () => number) {}

  /** From a gesture: a browser lets no page sound before one. */
  unlock() {
    if (this.ctx) { this.wake(); return; }
    if (typeof window === 'undefined' || !window.AudioContext) return;
    setAmbientSession();
    try { this.ctx = new AudioContext(); } catch { return; }
    this.unwatch = this.sleeper.watch();
    this.wake();
  }

  /** Asks for the context to run, whatever holds it: a finger that has only landed is not yet the gesture a phone waits for. */
  private wake(ms = 0) {
    this.sleeper.awake(ms);
    if (this.ctx?.state !== 'running') void this.ctx?.resume?.()?.catch(() => {});
  }

  dispose() {
    this.unwatch?.();
    this.unwatch = null;
    void this.ctx?.close?.();
    this.ctx = null;
  }

  private tone(freq: number, dur: number, { type = 'sine', to, gain = 0.18, delay = 0 }: Tone = {}) {
    const { ctx } = this;
    const vol = this.level();
    if (!ctx || vol <= 0) return;
    this.wake((delay + dur) * 1000);
    const from = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, from);
    if (to) osc.frequency.exponentialRampToValueAtTime(to, from + dur);
    g.gain.setValueAtTime(0.0001, from);
    g.gain.exponentialRampToValueAtTime(gain * vol, from + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, from + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start(from);
    osc.stop(from + dur + 0.02);
  }

  call(side: Side) {
    const { notes: [a, b], type, gain } = CALL[side];
    this.tone(a, 0.16, { type, gain });
    this.tone(b, 0.34, { type, gain, delay: 0.14 });
  }

  /** The `n`th lily of the turn (from 1) opens. */
  bloom(n: number, side: Side) {
    const f = STEPS[Math.max(0, Math.min(STEPS.length, n) - 1)]!;
    this.tone(f, 0.18, { type: CALL[side].type, gain: 0.11 });
    this.tone(f * 1.5, 0.22, { type: 'sine', gain: 0.05, delay: 0.06 });
  }

  /** From one lily to the next: a drop falling into water. */
  hop(n: number) { this.tone(300 + n * 26, 0.1, { type: 'sine', to: 170 + n * 15, gain: 0.12 }); }

  /** Two soft claps, no louder than the game under them. */
  clap() { this.tone(1450, 0.03, { type: 'triangle', to: 900, gain: 0.05 }); this.tone(1650, 0.035, { type: 'triangle', to: 950, gain: 0.05, delay: 0.11 }); }

  chosen() { this.tone(620, 0.07, { type: 'sine', to: 780, gain: 0.09 }); }

  /** Everyone at the picnic. */
  feast() { [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5].forEach((f, i) => this.tone(f, i === 5 ? 0.5 : 0.18, { type: 'triangle', delay: i * 0.13, gain: 0.15 })); }
}
