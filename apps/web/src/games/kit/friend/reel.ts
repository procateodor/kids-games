import type { FilmOf } from './film';

/**
 * The seconds before a loss, for the friend to play them once more (D-274). While a child who has lost here before plays, the
 * run is copied now and then (the numbers of the world, never a picture); when it is lost, the friend takes the run over a few
 * seconds before that, and what he does is worked out before anything is shown: only a place he truly comes through is.
 */

/** How often the run is copied, and how many copies are kept (some seven seconds). */
const EVERY_MS = 700;
const KEPT = 10;
/** How long before the loss the film begins at the latest, and how long it goes on after that moment. */
export const LEAD_MS = 1800;
export const TAIL_MS = 1700;
/** A level is played from its start only so far (twenty minutes of a world at sixty steps a second). */
const MOST_STEPS = 72_000;

type Cfg = { cfg?: unknown };
/** A copy of a run; its level (`cfg`) is the same one, which no step changes and a renderer knows by its identity. */
export function copy<S>(s: S): S {
  const { cfg, ...rest } = s as S & Cfg;
  return { ...structuredClone(rest), cfg } as S;
}

export class Reel<S> {
  private kept: { s: S; at: number }[] = [];
  private at = 0;
  private run: S | null = null;
  private broken = false;

  /** After each step of the child's run. */
  step(s: S, ms: number): void {
    if (this.broken) return;
    if (s !== this.run) { this.run = s; this.kept = []; this.at = 0; }
    this.at += ms;
    if (this.at - (this.kept.at(-1)?.at ?? -EVERY_MS) < EVERY_MS) return;
    // (a run that cannot be copied has no film: the words are there without it)
    try { this.kept.push({ s: copy(s), at: this.at }); } catch { this.broken = true; return; }
    if (this.kept.length > KEPT) this.kept.shift();
  }

  /** Where the film begins and how long it lasts, or null. A generator, so that whoever asks can take breath between two pieces of the work. */
  *find(film: FilmOf<S>): Generator<void, { from: S; ms: number } | null> {
    const lost = this.run;
    if (!lost || this.broken) return null;
    // (what the clock ended has nothing after it)
    const tail = film.late?.(lost) ? -300 : TAIL_MS;
    // from the latest moment that leaves time to see what is done, back to the oldest one there is
    for (const { s, at } of [...this.kept].reverse()) {
      const before = this.at - at;
      if (before < LEAD_MS + TAIL_MS - tail) continue;
      const ms = before + tail;
      if (film.live(s) && through(film, copy(s), ms)) return { from: s, ms };
      yield;
    }
    if (!film.again || !film.place || film.late?.(lost)) return null;
    // no way out from there: the same level from its start, played by the friend up to the place
    const to = film.place(lost);
    const played = yield* wind(film, film.again(lost), (s) => film.place!(s) >= to);
    if (played === null) return null;
    const start = Math.max(0, played - LEAD_MS);
    const from = film.again(lost);
    const ms = (yield* wind(film, from, (_, t) => t >= start)) ?? 0;
    const all = played - ms + TAIL_MS;
    return film.live(from) && through(film, copy(from), all) ? { from, ms: all } : null;
  }
}

/** Plays on until `there`; the time it took, or null when the run ended first. */
function* wind<S>(film: FilmOf<S>, s: S, there: (s: S, ms: number) => boolean): Generator<void, number | null> {
  const play = film.player();
  let ms = 0;
  for (let n = 0; n < MOST_STEPS && film.live(s); n++) {
    if (there(s, ms)) return ms;
    ms += film.stepMs(s);
    play(s);
    if (n % 300 === 299) yield;
  }
  return null;
}

/** Whether the friend comes through these milliseconds with nothing lost (a run won on the way is as good). */
export function through<S>(film: FilmOf<S>, s: S, ms: number): boolean {
  const play = film.player();
  const harm = film.harm(s);
  for (let t = 0; t < ms && film.live(s); t += film.stepMs(s)) {
    // (a shield that breaks is a bump as well: the friend is to show the way past, not what forgives)
    if (play(s).events.some((e) => (e as { type?: string }).type === 'shieldBreak') || film.harm(s) > harm) return false;
  }
  return film.live(s) || film.won(s);
}
