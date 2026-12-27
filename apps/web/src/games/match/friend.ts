import type { Friend } from '../kit/friend/types';
import { bestMove } from './engine/board';
import { atRest, wantOf } from './engine/game';
import type { GameEvent, GameState, Goal } from './engine/types';
import type { MatchRenderer } from './render/renderer';

/** What a friend knows of Livada (D-275). A match can always be made; being stuck is making matches that bring the goal no nearer. */
const share = (s: GameState, g: Goal): number =>
  (g.type === 'score' ? s.score / g.n : g.type === 'pick' ? s.picked[g.kind]! / g.n : g.type === 'crates' ? s.cratesBroken / g.n : g.type === 'help' ? s.helped / g.n : s.leavesTotal ? 1 - s.leavesLeft / s.leavesTotal : 1);
const far = (s: GameState): number => s.cfg.goals.reduce((sum, g) => sum + Math.min(1, share(s, g)), 0) + (s.cfg.goals.length ? 0 : s.score);

let best = 0;
let moves = 0;
let refused = false;

export const FRIEND: Friend<GameState, GameEvent, MatchRenderer> = {
  waits: (s) => s.status === 'playing' && atRest(s),
  begin(s) { best = far(s); moves = 0; refused = false; },
  hear(events, s, feed) {
    for (const e of events) {
      if (e.type === 'nope') { refused = true; feed.wrong('nope'); }
      else if (e.type === 'swap') { refused = false; feed.did(); moves++; if (moves > 2) feed.wrong(`${moves}`); }
    }
    const now = far(s);
    if (now > best) { best = now; moves = 0; feed.near(); }
  },
  // (the crate hints a good swap by itself after a few seconds of quiet)
  sign: 'own',
  tip(s) {
    if (refused) return 'match.three';
    const g = s.cfg.goals.find((_, i) => !s.goalDone[i]);
    if (g?.type === 'pick') return 'match.pick';
    if (g?.type === 'leaves' && s.leavesLeft) return 'match.leaves';
    if (g?.type === 'crates') return 'match.crates';
    return s.cfg.specials ? 'match.four' : 'match.more';
  },
  can: (s) => atRest(s),
  show(s, _box, r) {
    const m = bestMove(s, s.cfg.specials, wantOf(s));
    if (!m || !r) return null;
    const from = r.cellSpot(m.a);
    const to = r.cellSpot(m.b);
    // (a helper to be set off where it stands: tapped twice)
    if (m.a === m.b) return { gestures: [{ do: 'press', from }, { do: 'press', from }], lit: [from] };
    return { gestures: [{ do: 'drag', from, to }], lit: [from, to] };
  },
};
