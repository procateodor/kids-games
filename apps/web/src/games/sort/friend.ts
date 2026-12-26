import { spotOf, spotsOf } from '../kit/friend/spots';
import { stage } from '../kit/stage';
import type { Friend } from '../kit/friend/types';
import { topRun } from './engine/game';
import { CAP } from './engine/solver';
import type { GameState, SortEvent } from './engine/types';

/**
 * What a friend knows of Cosurile (D-275). The solver has judged every board, so „nearer” is plain: the way to the end is shorter than it
 * has ever been in this puzzle. Moves that do not shorten it are wandering.
 */
let puzzle = -1;
let way = Infinity;
let idle = 0;
let last: { from: number | null; to: number } | null = null;

const basket = (box: HTMLElement, i: number) => spotOf(box, `[data-basket="${i}"]`);
const full = (s: GameState, i: number) => (s.baskets[i]?.length ?? 0) >= CAP;

export const FRIEND: Friend<GameState, SortEvent> = {
  waits: (s) => s.status === 'playing' && !s.nextAtMs,
  begin(s) { puzzle = s.puzzle; way = Infinity; idle = 0; last = null; },
  hear(events, s, feed) {
    if (s.puzzle !== puzzle) { FRIEND.begin!(s); feed.near(); }
    if (s.verdict === 'open' && s.way) {
      if (s.way.length < way) { way = s.way.length; idle = 0; feed.near(); }
    }
    for (const e of events) {
      if (e.type === 'done') { idle = 0; feed.near(); }
      else if (e.type === 'lift' || e.type === 'putBack') feed.busy();
      else if (e.type === 'wrong') { last = { from: s.held, to: e.basket }; feed.wrong(`${s.held}-${e.basket}`); }
      else if (e.type === 'move') { last = null; feed.did(); if (++idle > 3) feed.wrong(`wander${idle}`); }
      else if (e.type === 'dead') feed.wrong('dead');
      else if (e.type === 'rescue' || e.type === 'undo' || e.type === 'hint') { last = null; feed.did(); }
    }
  },
  // the basket to lift from, by the way that was proved; on a board that cannot be sorted any more the lit key speaks
  sign(s, box) {
    const m = s.verdict === 'open' ? s.way?.[0] : undefined;
    return m ? spotsOf(basket(box, s.held === m.from ? m.to : m.from)) : null;
  },
  tip(s) {
    if (s.verdict === 'dead') return 'sort.dead';
    // (an endless run counts every hint)
    if (stage.step >= 3 && s.cfg.mode === 'adventure') return 'sort.free';
    if (last && last.from !== null) return full(s, last.to) ? 'sort.full' : 'sort.same';
    if (s.hidden.some((n) => n > 0) && s.baskets.some((b) => !b.length)) return 'sort.cloth';
    return 'sort.empty';
  },
  ownKey: true,
  show(s, box) {
    if (!s.hint) return null;
    const from = basket(box, s.hint.from);
    const to = basket(box, s.hint.to);
    if (!from || !to || !topRun(s, s.hint.from).length) return null;
    return { gestures: [{ do: 'press', from }, { do: 'press', from: to }], lit: [from, to] };
  },
};
