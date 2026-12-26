import type * as BandModule from './band';
import type { CueName, Score } from './band/cues';
import type { Kind } from './band/kinds';
import type { SoundName } from './band/sounds';
import { AudioSleeper, setAmbientSession } from './session';

export type { CueName, Kind, SoundName };

/** How a sound is played. None is needed: `play('crunch')` is an ordinary bite, as loud as a bite should be beside the rest. */
export interface PlayOptions {
  /** On the Glade's five notes (C D E G A): 0 is C5, 5 the C above, −1 the A below. For what plays a melody. */
  step?: number;
  /** The how-manyth in a row, from 1: a step of the ladder every game climbs, C5 to G6 at the ninth, then round on top. In place of `step`. */
  combo?: number;
  /** A pitch in Hz, where a step will not do. */
  hz?: number;
  /** Its natural pitch times this: 0.7 is a bigger thing, 1.4 a smaller one. */
  pitch?: number;
  /** Where the pitch slides, times where it starts: 1.5 up, 0.7 down. Of what is blown, moved or rubbed only. */
  to?: number;
  /** How hard, 0 to 1 (0.5): louder and brighter. */
  strong?: number;
  /** How loud beside what it is by nature (1). Leave it, unless a thing is heard all the time or hardly matters. */
  gain?: number;
  /** Seconds from now. */
  delay?: number;
  /** Seconds it lasts: how long it is blown or poured; of a struck thing, when a hand stills it. */
  long?: number;
  /** What kind of thing it is (band/kinds.ts): the band then sees to its loudness and to what gives way. `cue` says it of several sounds at once. */
  as?: Kind;
}
/** Of a whole cue: `strong` 0..1 is where in its kind's loudness it stands (0.5). */
export interface CueOptions { strong?: number; delay?: number; gain?: number }
export interface TuneOptions extends Omit<PlayOptions, 'step' | 'combo' | 'hz' | 'to'> {
  /** Seconds from a note to the next (0.1). */
  every?: number;
}

type Band = typeof BandModule;
let band: Band | null = null;
let coming: Promise<void> | null = null;
/**
 * The Glade's band (D-259): some 10 kB of their own, fetched only by who has the sound on, or is being asked. A fetch that
 * failed is tried again by the next cue.
 */
export const fetchBand = (): Promise<void> => (coming ??= import('./band').then((m) => { band = m; }, () => { coming = null; }));

/** The band, and these cues made ready in idle moments before anyone asks for them. */
export const prepare = (cues: readonly CueName[]): Promise<void> => fetchBand().then(() => band?.prepare(cues));

const TOUCH = ['pointerdown', 'keydown'] as const;
/** What was asked for this long ago is no longer news: only the newest cue waits for a context that stands still, or for the band. */
const STALE_MS = 250;
/** The newest waits longer for a band still on its way: it is most often the sound that says „the sound is on”. */
const FIRST_MS = 700;

/**
 * Where the band stands: one context, its room and its volume. A game has one of its own; two games side by side on a tablet
 * share one (`Player.seatAt`), so what both sound together keeps to one room. The context is made on the first `open()`, which
 * must come from a gesture, as browsers require. It sleeps between sounds and while the page is hidden, so iOS does not take
 * the app for a music player (D-182).
 */
export class Desk {
  ctx: AudioContext | null = null;
  private mixer: InstanceType<Band['Mixer']> | null = null;
  private readonly sleeper = new AudioSleeper(() => this.ctx);
  private unwatch: (() => void) | null = null;
  private asked = 0;
  private readonly players = new Set<() => number>();
  private readonly level = () => Math.max(0, ...[...this.players].map((l) => l()));

  open(player: () => number) {
    if (typeof window === 'undefined') return;
    this.players.add(player);
    if (this.ctx) { this.wake(); this.sleeper.awake(); return; }
    if (!window.AudioContext) return;
    // before the context exists, so it is a game's sound from the start (D-182)
    setAmbientSession();
    try {
      this.ctx = new window.AudioContext();
      const rest = this.sleeper.watch();
      for (const e of TOUCH) window.addEventListener(e, this.touched, { capture: true, passive: true });
      this.unwatch = () => { rest(); for (const e of TOUCH) window.removeEventListener(e, this.touched, { capture: true }); };
      this.sleeper.awake();
      this.wake();
      if (this.level() > 0) this.band();
    } catch {
      this.ctx = null;
    }
  }

  /** The last to leave puts out the light. */
  leave(player: () => number) {
    this.players.delete(player);
    if (this.players.size) return;
    this.unwatch?.();
    this.unwatch = null;
    this.mixer?.dispose();
    this.mixer = null;
    void this.ctx?.close?.();
    this.ctx = null;
  }

  /**
   * A finger or a key goes down: what it does will be heard in a moment, so a context asleep is woken now and the cue itself
   * is on time (waking takes some 20 to 100 ms). If nothing follows it sleeps again, `IDLE_MS` later.
   */
  private readonly touched = () => { if (this.sleeper.asleep && this.level() > 0 && document.visibilityState !== 'hidden') { this.wake(); this.sleeper.awake(); } };

  /** The band, or null while it is on its way. */
  private band() {
    if (!this.mixer && this.ctx && band) this.mixer = new band.Mixer(this.ctx, this.level);
    return this.mixer;
  }

  /**
   * Asks the browser to run the context, whatever holds it: a gesture not made yet, or on an iPhone a call or another
   * app that took the sound (`interrupted`, not `suspended`), which is given back only when asked for. Its clock stood
   * still meanwhile, so what was asked for long ago would all sound now, at once: that is dropped.
   */
  private wake() {
    if (!this.ctx || this.ctx.state === 'running') return;
    if (performance.now() - this.asked > STALE_MS) this.mixer?.silence();
    void this.ctx.resume?.()?.catch(() => {});
  }

  /** Sounds it from `pan` (−1 left, 1 right); false when the band is not here yet. */
  sound(say: Say, pan: number, late: number): boolean {
    // wakes a sleeping context (a suspended one plays what is scheduled once it runs again) and keeps it awake to the end
    this.wake();
    this.asked = performance.now();
    const m = this.band();
    if (!m) return false;
    m.seat = pan;
    say(m, band!, late);
    this.sleeper.awake(Math.max(0, m.end - this.ctx!.currentTime) * 1000);
    return true;
  }
}
type Say = (m: InstanceType<Band['Mixer']>, b: Band, late: number) => void;

/**
 * Plays the band. Every sound respects the app's mute and effects volume, read fresh through `level()`, also while it plays.
 */
export class Player {
  private desk = new Desk();
  private pan = 0;
  private asked = false;
  private waiting: { at: number; say: Say }[] = [];

  /** `level()` returns 0 when muted, else the effects volume 0..1. */
  constructor(protected readonly level: () => number) {
    if (typeof window !== 'undefined' && window.AudioContext && level() > 0) this.askAhead();
  }

  /** The cues that will surely be asked for: made ready before they are. */
  protected needs(): readonly CueName[] { return []; }
  private askAhead() { this.asked = true; void prepare(this.needs()); }

  /**
   * Two players in one page, each with a whole game: both sit at one `desk` (`new Desk()`, kept by who holds the two), a little
   * apart (`pan` −0.35 and 0.35). Together they are no louder than one game; the same cue from both within 60 ms is heard once,
   * from the middle; what gives way to what is each player's own affair. Before the first `unlock()`.
   */
  seatAt(desk: Desk, pan = 0): this {
    this.desk.leave(this.level);
    this.desk = desk;
    this.pan = pan;
    return this;
  }

  unlock() {
    this.desk.open(this.level);
    if (this.desk.ctx && this.level() > 0 && !(this.asked && band)) this.askAhead();
  }

  dispose() {
    this.waiting = [];
    this.desk.leave(this.level);
  }

  private catchUp() {
    const mine = this.waiting;
    this.waiting = [];
    if (!band) return;
    mine.forEach(({ at, say }, i) => { const late = performance.now() - at; if (late <= (i === mine.length - 1 ? FIRST_MS : STALE_MS)) this.sound(say, late / 1000); });
  }

  /** Has the band sound something, once it is here. */
  protected sound(say: Say, late = 0) {
    if (!this.desk.ctx || this.level() <= 0 || this.desk.sound(say, this.pan, late)) return;
    this.waiting.push({ at: performance.now(), say });
    if (this.waiting.length < 2) void fetchBand().then(() => this.catchUp());
  }

  /**
   * One thing that happened, of one kind (band/kinds.ts): however it is written, the band brings the whole of it to that kind's
   * loudness, and sees to what gives way when several meet. `strong` 0..1 moves it within the kind.
   */
  protected cue(as: Kind, write: (band: Score) => void, o: CueOptions = {}) { this.sound((m, _, late) => m.cue(as, write, { ...o, delay: (o.delay ?? 0) - late })); }
  /** One sound of the band by its name (band/sounds.ts: every instrument, every thing), or a whole cue (band/cues.ts). */
  protected play(name: SoundName | CueName, o: PlayOptions = {}) { this.sound((m, _, late) => m.ask(name, late ? { ...o, delay: (o.delay ?? 0) - late } : o)); }
  /** A line of notes on the Glade's five (`step`), phrased as a player would; null is a rest, `[0, 2]` two at once. */
  protected tune(name: SoundName, steps: readonly (number | null | readonly number[])[], o: TuneOptions = {}) { this.sound((m, _, late) => m.line(name, steps, late ? { ...o, delay: (o.delay ?? 0) - late } : o)); }
}
