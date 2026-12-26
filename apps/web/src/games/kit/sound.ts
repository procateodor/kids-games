import { AudioSleeper, setAmbientSession } from '@/platform/audio/session';
import { speaking } from '@/platform/audio/speaking';

/** The most the notes sounding at one moment add up to at full volume: over 1 a sum is cut flat and crackles. */
export const ROOM = 0.8;
/** The same note asked for again this soon (two crates broken on one step) is the one already sounding, not a louder one. */
const TWIN_S = 0.02;
/** What was asked for this long ago of a context that stands still is no longer news: only the newest cue waits for it. */
const STALE_MS = 250;
/** How often a cue under way looks whether the sound was turned off or its volume changed. */
const LOOK_MS = 50;
/** How much of a cue is left while a line is spoken over it: softer, never gone. */
export const UNDER_VOICE = 0.45;

interface Note { freq: number; type: OscillatorType; gain: number; from: number; to: number }

/**
 * Tiny synthesized blips (WebAudio, no files), the ones every game plays (D-143): the countdown, a key's click, a win,
 * a loss, a crash, a power gathered and one that ran out. A game extends this class with its own sounds, built from
 * `tone`. The context is created on the first `unlock()`, which the game calls from a user gesture (the start key, a key
 * press), as browsers require. Every sound respects the app's mute and effects volume, read fresh through `level()`,
 * also while it plays. The context sleeps between blips and while the page is hidden, so iOS does not take the game for
 * a music player (D-182).
 */
export class GameSound {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private readonly sleeper = new AudioSleeper(() => this.ctx);
  private unwatch: (() => void) | null = null;
  private notes: Note[] = [];
  private volume = 0;
  private under = false;
  private asked = 0;
  private look = 0;
  /** What this moment (one step of the game) has to say: nothing yet, a power's end, or something bigger over it. */
  private moment: 'free' | 'fade' | 'big' = 'free';

  /** `level()` returns 0 when muted, else the effects volume 0..1. */
  constructor(private readonly level: () => number) {}

  unlock() {
    if (typeof window === 'undefined') return;
    if (this.ctx) { this.wake(); this.sleeper.awake(); return; }
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    // before the context exists, so it is a game's sound from the start (D-182)
    setAmbientSession();
    try {
      this.ctx = new Ctor();
      this.master = this.newMaster(this.ctx);
      this.unwatch = this.sleeper.watch();
      this.sleeper.awake();
      this.wake();
    } catch {
      this.ctx = null;
    }
  }

  dispose() {
    this.unwatch?.();
    this.unwatch = null;
    window.clearInterval(this.look);
    this.look = 0;
    void this.ctx?.close?.();
    this.ctx = null;
  }

  /**
   * Asks the browser to run the context, whatever holds it: a gesture not made yet, or on an iPhone a call or another
   * app that took the sound (`interrupted`, not `suspended`), which is given back only when asked for. Its clock stood
   * still meanwhile, so what was asked for long ago would all sound now, at once: that is dropped.
   */
  private wake() {
    if (!this.ctx || this.ctx.state === 'running') return;
    if (performance.now() - this.asked > STALE_MS) this.silence();
    void this.ctx.resume?.()?.catch(() => {});
  }

  private newMaster(ctx: AudioContext): GainNode {
    const m = ctx.createGain();
    this.volume = this.level();
    this.under = speaking.now;
    m.gain.value = this.heard();
    m.connect(ctx.destination);
    return m;
  }

  /** The volume the cues are played at: the effects' own, less while a line is spoken (0 stays 0). */
  private heard(): number { return this.volume * (this.under ? UNDER_VOICE : 1); }

  /** Silence now, also for the notes still to come. A short fade, so there is no click. */
  private silence() {
    const { ctx, master } = this;
    if (!ctx || !master) return;
    if (ctx.state === 'running') {
      master.gain.setTargetAtTime(0, ctx.currentTime, 0.008);
      window.setTimeout(() => master.disconnect(), 80);
    } else master.disconnect();
    this.master = this.newMaster(ctx);
    this.notes = [];
  }

  /** While notes sound: the mute silences them, a new volume is taken at once. */
  private watchLevel() {
    this.look ||= window.setInterval(() => {
      const vol = this.level();
      if (vol !== this.volume || speaking.now !== this.under) this.follow(vol);
      if (!this.ctx || !this.notes.some((n) => n.to > this.ctx!.currentTime)) { window.clearInterval(this.look); this.look = 0; }
    }, LOOK_MS);
  }

  private follow(vol: number) {
    // (a third of the time each: about 60 ms down under a voice, 200 ms up after it)
    const ease = speaking.now === this.under ? 0.01 : speaking.now ? 0.02 : 0.067;
    this.volume = vol;
    this.under = speaking.now;
    if (vol <= 0) this.silence();
    else if (this.notes.length) this.master!.gain.setTargetAtTime(this.heard(), this.ctx!.currentTime, ease);
    else this.master!.gain.setValueAtTime(this.heard(), this.ctx!.currentTime);
  }

  /** One note: `freq` Hz for `dur` seconds, sliding to `to` when given. Open to a game's own sounds. */
  protected tone(freq: number, dur: number, opts: { type?: OscillatorType; to?: number; gain?: number; delay?: number } = {}) {
    const vol = this.level();
    const ctx = this.ctx;
    if (!ctx || !this.master || vol <= 0) return;
    // wakes a sleeping context (a suspended one plays what is scheduled once it runs again) and keeps it awake to the end
    this.wake();
    this.sleeper.awake(((opts.delay ?? 0) + dur) * 1000);
    this.asked = performance.now();
    this.notes = this.notes.filter((n) => n.to > ctx.currentTime);
    if (vol !== this.volume || speaking.now !== this.under) this.follow(vol);
    const type = opts.type ?? 'sine';
    const t0 = ctx.currentTime + (opts.delay ?? 0);
    const end = t0 + dur + 0.02;
    const want = opts.gain ?? 0.18;
    // however many cues come together, they share the room there is
    if (this.notes.some((n) => n.freq === freq && n.type === type && n.gain >= want && Math.abs(n.from - t0) < TWIN_S)) return;
    const taken = this.notes.reduce((sum, n) => (n.from < end && n.to > t0 ? sum + n.gain : sum), 0);
    const peak = Math.min(want, ROOM - taken);
    if (peak < 0.01) return;
    this.notes.push({ freq, type, gain: peak, from: t0, to: end });
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (opts.to) osc.frequency.exponentialRampToValueAtTime(opts.to, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(peak, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(this.master!);
    osc.start(t0);
    osc.stop(end);
    this.watchLevel();
  }

  /**
   * The tap on top of a thud. A phone's speaker leaves almost nothing of a note under 300 Hz, so a thud alone is felt on
   * a laptop and not heard at all on a phone.
   */
  protected tap(gain: number) { this.tone(680, 0.045, { type: 'sine', to: 420, gain }); }

  /** A bump that ends the run: a soft knock and a small falling „aww”, never a buzzer. */
  crash() { this.big(); this.tone(260, 0.14, { type: 'triangle', to: 130, gain: 0.15 }); this.tone(440, 0.34, { type: 'sine', to: 220, delay: 0.09, gain: 0.12 }); }
  win() { this.big(); [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.22, { type: 'triangle', delay: i * 0.1, gain: 0.18 })); }
  lose() { this.big(); [392, 330, 262].forEach((f, i) => this.tone(f, 0.25, { type: 'triangle', delay: i * 0.14, gain: 0.14 })); }
  /** The record falls in the middle of a run: three short notes and a long high one, as a trumpet would. */
  record() { this.big(); [784, 784, 784].forEach((f, i) => this.tone(f, 0.08, { type: 'triangle', delay: 0.06 + i * 0.11, gain: 0.14 })); this.tone(1175, 0.4, { type: 'triangle', delay: 0.42, gain: 0.16 }); }
  /** A mark goes by in a long run (kit/milestone.ts): two soft notes, as a bell on a gate. */
  mark() { this.tone(988, 0.16, { type: 'sine', gain: 0.09 }); this.tone(1319, 0.28, { type: 'sine', delay: 0.1, gain: 0.08 }); }
  count(final: boolean) { this.tone(final ? 880 : 440, final ? 0.25 : 0.12, { type: 'square', gain: 0.07 }); }
  click() { this.tone(660, 0.04, { type: 'square', gain: 0.04 }); }
  /** A power gathered: three quick notes up, the same in every game that has them. */
  power() { this.big(); [440, 660, 990].forEach((f, i) => this.tone(f, 0.11, { type: 'square', delay: i * 0.05, gain: 0.07 })); }
  /** A shield taking the bump: a bright glide down, in the games that have one. */
  shield() { this.big(); this.tone(900, 0.25, { type: 'triangle', to: 300, gain: 0.18 }); this.tone(1400, 0.15, { type: 'sine', to: 600, gain: 0.08 }); }
  /**
   * A power has run out: two small, round notes down. It waits for the end of the step: however many powers end
   * together it sounds once, and not at all when the run ends, a shield breaks or a new power comes in the same moment.
   */
  fade() {
    if (this.moment !== 'free') return;
    this.moment = 'fade';
    queueMicrotask(() => {
      if (this.moment !== 'fade') return;
      this.moment = 'free';
      [740, 587].forEach((f, i) => this.tone(f, 0.1, { type: 'sine', delay: i * 0.1, gain: 0.08 }));
    });
  }
  /** Something touched that has nothing to do just now, and likes it: a small chuckle, two notes up and one down. */
  chuckle() { [660, 784, 698].forEach((f, i) => this.tone(f, 0.07, { type: 'triangle', delay: i * 0.075, gain: 0.08 })); }
  /** The steps each power still runs, told after every step of a run: `fade()` once one of them has just run out. */
  powers(left: Readonly<Record<string, number>>) {
    let n = 0;
    for (const k in left) if (left[k]! > 0) n++;
    if (left === this.left && n < this.lit) this.fade();
    this.left = left;
    this.lit = n;
  }
  private left?: Readonly<Record<string, number>>;
  private lit = 0;
  /** A wish that cannot be: a soft knock on wood. It was heard, and that is as far as it goes; never a telling-off. */
  knock() { this.tone(262, 0.07, { type: 'sine', to: 208, gain: 0.08 }); }
  private big() { this.moment = 'big'; queueMicrotask(() => { this.moment = 'free'; }); }
}
