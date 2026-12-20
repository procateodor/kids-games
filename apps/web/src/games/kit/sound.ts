/**
 * Tiny synthesized blips (WebAudio, no files), the ones every game plays (D-143): the countdown, a key's click, a win,
 * a loss, a crash. A game extends this class with its own sounds, built from `tone`. The context is created on the
 * first `unlock()`, which the game calls from a user gesture (the start key, a key press), as browsers require. Every
 * sound respects the app's mute and effects volume, read fresh through `level()` each time.
 */
export class GameSound {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;

  /** `level()` returns 0 when muted, else the effects volume 0..1. */
  constructor(private readonly level: () => number) {}

  unlock() {
    if (this.ctx || typeof window === 'undefined') { void this.ctx?.resume?.(); return; }
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    try {
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.connect(this.ctx.destination);
    } catch {
      this.ctx = null;
    }
  }

  dispose() {
    void this.ctx?.close?.();
    this.ctx = null;
  }

  /** One note: `freq` Hz for `dur` seconds, sliding to `to` when given. Open to a game's own sounds. */
  protected tone(freq: number, dur: number, opts: { type?: OscillatorType; to?: number; gain?: number; delay?: number } = {}) {
    const vol = this.level();
    const ctx = this.ctx;
    if (!ctx || !this.master || vol <= 0) return;
    if (ctx.state === 'suspended') void ctx.resume();
    const t0 = ctx.currentTime + (opts.delay ?? 0);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = opts.type ?? 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (opts.to) osc.frequency.exponentialRampToValueAtTime(opts.to, t0 + dur);
    const peak = (opts.gain ?? 0.18) * vol;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(peak, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  crash() { this.tone(220, 0.45, { type: 'sawtooth', to: 55, gain: 0.14 }); this.tone(90, 0.3, { type: 'square', to: 40, gain: 0.08 }); }
  win() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.22, { type: 'triangle', delay: i * 0.1, gain: 0.18 })); }
  lose() { [392, 330, 262].forEach((f, i) => this.tone(f, 0.25, { type: 'triangle', delay: i * 0.14, gain: 0.14 })); }
  count(final: boolean) { this.tone(final ? 880 : 440, final ? 0.25 : 0.12, { type: 'square', gain: 0.07 }); }
  click() { this.tone(660, 0.04, { type: 'square', gain: 0.04 }); }
}
