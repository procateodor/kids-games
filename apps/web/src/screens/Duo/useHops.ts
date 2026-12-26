import { useEffect, useRef, useState } from 'react';
import type { CharacterId } from '@poiana/ui';
import { LILIES, SIDES, isOver, laid, whoseTurn, type Match, type Side } from './match';
import { ASHORE, hopMs, isWindy, standing, type Standing } from './pondPlan';
import type { DuoSound } from './sound';
import { helperFor, type Faces } from './store';

/** The pond has come up over the game before anyone moves on it. */
const ARRIVE_MS = 420;
/** The butterfly over both, before it chooses. */
const FLIGHT_MS = 1900;
/** The wind is seen and its words are read before it lifts the two. */
const WIND_MS = 750;
/** From the last hop to the next thing. */
const REST_MS = 260;
/** The picnic is looked forward to for this long. */
const PICNIC_MS = 900;

/** How long the friends take from one standing to the next. */
const walkMs = (from: Standing, to: Standing) => Math.max(...SIDES.map((side) => { const n = Math.abs(to.at[side] - from.at[side]); return n * hopMs(n); }));

export interface Hops {
  stand: Standing;
  butterfly: 'flies' | Side | null;
  helper: CharacterId | null;
  windy: boolean;
  /** All have come to where they go: the next may begin. */
  ready: boolean;
}

/**
 * What happens on the pond between two turns, in its order: whoever has just played hops over the lilies they opened
 * (`fresh` turns: one, or two where both played at once), the wind before the last round, the bridge finished by a friend
 * after the last, and then `onReady`, or `onPicnic` when the match is over. Told once, as it stood when the pond came up.
 */
export function useHops({ match, fresh = 1, chance, faces, still, sound, onReady, onPicnic }: {
  match: Match; fresh?: number; /** The butterfly chooses who begins: the first match on the page. */ chance: boolean; faces: Faces; still: boolean; sound: DuoSound; onReady(): void; onPicnic(): void;
}): Hops {
  const turn = match.turns.length;
  const over = isOver(match);
  const side = whoseTurn(match);
  const missing = match.way === 'together' && over ? Math.max(0, match.bridge - laid(match)) : 0;
  const before = (): Standing => (turn ? standing({ ...match, turns: match.turns.slice(0, -fresh) }) : ASHORE);
  const [stand, setStand] = useState<Standing>(before);
  const [butterfly, setButterfly] = useState<'flies' | Side | null>(chance ? (still ? side : 'flies') : null);
  const [helper, setHelper] = useState<CharacterId | null>(null);
  const [windy, setWindy] = useState(false);
  const [ready, setReady] = useState(false);
  const latest = useRef({ onReady, onPicnic });
  useEffect(() => { latest.current = { onReady, onPicnic }; });
  useEffect(() => {
    const timers: number[] = [];
    let t = still ? 0 : ARRIVE_MS;
    const then = (act: () => void, takes: number) => { timers.push(window.setTimeout(act, t)); t += takes; };
    let now = before();
    const go = (to: Standing) => { const ms = still ? 0 : walkMs(now, to); now = to; then(() => setStand(to), ms + REST_MS); };
    if (chance && !still) { t = FLIGHT_MS; then(() => { setButterfly(side); sound.chosen(); }, 600); }
    go(standing(match, false));
    if (isWindy(match)) {
      then(() => { setWindy(true); sound.wind(); }, still ? 1400 : WIND_MS);
      go(standing(match));
      then(() => setWindy(false), 0);
    }
    if (!over) then(() => { setReady(true); latest.current.onReady(); }, 0);
    else {
      if (missing) {
        const whole = [...now.laid, ...Array<'friend'>(missing).fill('friend')];
        const { at } = now;
        then(() => { setHelper(helperFor(faces)); setStand({ at, laid: whole }); sound.bloom(LILIES, side); }, still ? 600 : 700 + missing * 120);
        now = { at, laid: whole };
      }
      if (match.way === 'together') go({ at: { left: match.bridge + 1, right: match.bridge + 1 }, laid: now.laid });
      then(() => latest.current.onPicnic(), PICNIC_MS);
    }
    return () => { for (const timer of timers) window.clearTimeout(timer); };
    // (a hand-over is made anew for every turn: what it was made with is what it shows)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return { stand, butterfly, helper, windy, ready };
}
