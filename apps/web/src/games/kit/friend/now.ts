import type { GameModule } from '@/games/registry';
import type { FilmOf } from './film';
import { Reel } from './reel';
import type { Friend } from './types';

/**
 * What the friend keeps of the run on the screen between the board and the card of a level lost (D-274): the last seconds of
 * it (kit/friend/reel.ts) and, once it is lost, the film made of them. One run is on the screen at a time; nothing of it is kept.
 */
export interface Shot { film: FilmOf<unknown>; from: unknown; ms: number }

let reel = new Reel<unknown>();
let shot: Shot | null = null;
let work = 0;
const heard = new Set<() => void>();
const tell = (next: Shot | null) => { if (next === shot) return; shot = next; for (const cb of [...heard]) cb(); };

/** The film of the run just lost, once it is made (null: none, or not yet). For `useSyncExternalStore`. */
export const shotNow = (): Shot | null => shot;
export const hearShot = (cb: () => void): (() => void) => { heard.add(cb); return () => { heard.delete(cb); }; };

let said: string | null = null;
/** The tip of the run on the screen, for its picture on the card after a loss: the one given last, or the one that fitted at its start. */
export const tipNow = (): string | null => said;
export const noteTip = (tip: string | null): void => { said = tip; };

export const filming = {
  /** A step of the child's run; a new run lets the last one's film go. */
  step(s: unknown, ms: number, fresh: boolean): void { if (fresh) this.drop(); reel.step(s, ms); },
  /** The run is lost: the film is worked out in short pieces, so that the board's last picture never stands still for it. */
  lost(film: FilmOf<unknown>): void {
    window.clearTimeout(work);
    const search = reel.find(film);
    const some = () => {
      const until = performance.now() + 6;
      let r: ReturnType<typeof search.next>;
      // (a film is never worth a broken card)
      try { do r = search.next(); while (!r.done && performance.now() < until); } catch { return; }
      if (r.done) { if (r.value) tell({ film, ...r.value }); } else work = window.setTimeout(some, 0);
    };
    some();
  },
  drop(): void { window.clearTimeout(work); tell(null); },
  /** The game was left. */
  end(): void { this.drop(); reel = new Reel(); },
};

const known = new WeakMap<NonNullable<GameModule['friend']>, Promise<Friend | null>>();
/** What a game knows of helping, asked for once; null where it could not be fetched (then there is no help, and nothing else is missing). */
export function friendOf(load: GameModule['friend']): Promise<Friend | null> {
  if (!load) return Promise.resolve(null);
  let p = known.get(load);
  if (!p) known.set(load, p = load().then((m) => m.FRIEND, () => null));
  return p;
}
