/**
 * The app's sound as a game's, never a music player's (D-178, D-182). iOS shows a player on the lock screen and in
 * Control Centre for a page whose audio is running, even silent: D-178 made the session 'ambient' and offered no media
 * session, and the player still showed, because both audio contexts (the shared effects' and a game's blips) kept
 * running between sounds and while the phone was locked. So the session is 'ambient' before any context exists, and
 * every context sleeps (is suspended) a moment after its last sound and at once when the page is hidden; the next sound
 * wakes it. A context the page has started once may be resumed without a gesture, so waking needs none.
 */

/** Makes the page's audio session 'ambient' (mixes with other audio, follows the silent switch). Safe to call often. */
export function setAmbientSession(): void {
  try {
    const session = (navigator as { audioSession?: { type: string } }).audioSession;
    if (session && session.type !== 'ambient') session.type = 'ambient';
  } catch { /* no audio session here */ }
}

/** How long a context stays awake after its last sound ends. */
export const IDLE_MS = 1500;

/**
 * Puts one audio context to sleep when it has been quiet for `IDLE_MS` and when the page is hidden, and wakes it for
 * the next sound. `busy` says whether something is still sounding that the sleeper did not time (a sound of unknown
 * length): then it looks again later rather than cut it off.
 */
export class AudioSleeper {
  private timer = 0;
  private sleeping = false;
  /** The context that has been seen running: one never started still waits for a gesture. */
  private ran: AudioContext | null = null;

  constructor(private readonly ctx: () => AudioContext | null | undefined, private readonly busy: () => boolean = () => false) {}

  /**
   * Whether the context has run before and stands still now, so it may be woken without a gesture: put to sleep here, or
   * stopped by the device (a call takes the sound, and iOS leaves the context `interrupted`, or suspended, after it).
   */
  get asleep(): boolean {
    const ctx = this.ctx();
    return !!ctx && ctx === this.ran && ctx.state !== 'running' && ctx.state !== 'closed';
  }

  /** Before a sound of `ms` (0 when not known): wakes the context and keeps it awake until the sound has ended. */
  awake(ms = 0): void {
    const ctx = this.ctx();
    if (!ctx) return;
    // (just put to sleep, it may still say that it runs)
    if (this.sleeping || this.asleep) void ctx.resume?.().catch(() => {});
    if (ctx.state === 'running') this.ran = ctx;
    this.sleeping = false;
    clearTimeout(this.timer);
    this.timer = window.setTimeout(() => this.idle(), ms + IDLE_MS);
  }

  /** Suspends the context now (the page is hidden, or it has been quiet). */
  sleep(): void {
    clearTimeout(this.timer);
    const ctx = this.ctx();
    if (!ctx || ctx.state !== 'running') return;
    this.ran = ctx;
    this.sleeping = true;
    void ctx.suspend?.().catch(() => {});
  }

  /** Listens for the page being hidden; returns the way to stop. */
  watch(): () => void {
    const onVisibility = () => { if (document.visibilityState === 'hidden') this.sleep(); };
    const onPageHide = () => this.sleep();
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', onPageHide);
    return () => {
      clearTimeout(this.timer);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', onPageHide);
    };
  }

  private idle(): void {
    if (this.busy()) { this.timer = window.setTimeout(() => this.idle(), IDLE_MS); return; }
    this.sleep();
  }
}
