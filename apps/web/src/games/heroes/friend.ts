import { spotOf } from '../kit/friend/spots';
import type { Friend } from '../kit/friend/types';
import { canRelease } from './engine/game';
import type { GameEvent, GameState } from './engine/types';

/** What a friend knows of Eroii (D-275): the key that places the best team, and the portrait that glows and waits. */
const glows = (s: GameState): number => (s.stage === 'match' && !s.auto ? s.team.findIndex((_, i) => canRelease(s, i)) : -1);

export const FRIEND: Friend<GameState, GameEvent> = {
  waits: (s) => s.status === 'playing' && !s.feast && (s.stage === 'place' || glows(s) >= 0),
  hear(events, _s, feed) {
    for (const e of events) if (e.type === 'go' || e.type === 'special' || e.type === 'floor') feed.near();
  },
  sign(s, box) {
    const at = s.stage === 'place' ? spotOf(box, '[data-best]') : null;
    return at && [at];
  },
  tip: (s) => (s.stage === 'place' ? 'heroes.best' : glows(s) >= 0 ? 'heroes.spark' : null),
  can: (s) => s.stage === 'place' || glows(s) >= 0,
  show(s, box) {
    const at = spotOf(box, s.stage === 'place' ? '[data-best]' : `[data-portrait="${glows(s)}"]`);
    return at && { gestures: [{ do: 'press', from: at }], lit: [at] };
  },
};
