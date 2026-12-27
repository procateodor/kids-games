import type { Way } from '../firstKeys';
import type { FilmOf } from './film';

export type Key = Exclude<Way, 'both'>;

/** A key shown pressed stays so at least this long, or nobody sees it. */
const SEEN_MS = 280;
/** It may be shown for this much longer than it was pressed before it comes up. */
const OVER_MS = 100;
/** After this long without a press nothing of the old ones counts. */
const QUIET_MS = 150;

const AGAINST: Record<Key, Key> = { left: 'right', right: 'left', up: 'down', down: 'up' };

/**
 * Which keys are shown pressed in a film (D-274), from what the friend presses at each step of the world. He has the hands
 * of an engine: over a rock his two thrusters change sixty times a second, and drawn as they are the keys only flicker. A
 * child can follow, and do, presses of a quarter of a second: a key is shown down for as long as it was pressed on the whole,
 * in pieces that can be seen. Where keys are held or steer freely two may be down at once; elsewhere a new one takes the old one's place.
 */
export class Held {
  private clock = 0;
  private readonly keys = new Map<Key, { lit: boolean; from: number; last: number; over: number }>();

  constructor(private readonly touch: FilmOf<never>['touch']) {}

  /** `ms` of the world go by with this pressed: the keys shown down after it. */
  see(press: Way | null, ms: number): Key[] {
    this.clock += ms;
    const down: readonly Key[] = press === 'both' ? ['left', 'right'] : press ? [press] : [];
    for (const k of down) {
      const key = this.keys.get(k) ?? { lit: false, from: 0, last: -QUIET_MS, over: 0 };
      this.keys.set(k, key);
      if (this.clock - key.last >= QUIET_MS && !key.lit) key.over = 0;
      if (!key.lit) key.over -= ms;
      key.last = this.clock;
      if (key.lit || key.over > 0) continue;
      const against = this.touch === 'board' ? this.keys.get(AGAINST[k]) : undefined;
      if (against?.lit && this.clock - against.from < SEEN_MS / 2) continue;
      key.lit = true;
      key.from = this.clock;
      key.over = 0;
      if (this.touch === 'board') this.keys.delete(AGAINST[k]);
      else if (this.touch !== 'hold') for (const other of [...this.keys.keys()]) if (other !== k) this.keys.delete(other);
    }
    for (const [k, key] of this.keys) {
      if (!key.lit || down.includes(k)) continue;
      key.over += ms;
      if (this.clock - key.from >= SEEN_MS && key.over >= OVER_MS) key.lit = false;
    }
    return [...this.keys].filter(([, key]) => key.lit).map(([k]) => k).sort();
  }

  /** The film rests: nothing is pressed. */
  rest(): Key[] { this.keys.clear(); return []; }
}
