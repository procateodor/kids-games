import type { Friend } from '../kit/friend/types';
import type { GameEvent, GameState } from './engine/types';

/** What a friend knows of Trosc! (D-275): the rule of the thing on the table. The hand that bends it is the picture's own, and after three slips the thing gives anyway. */
let early = false;

export const FRIEND: Friend<GameState, GameEvent> = {
  waits: (s) => s.status === 'playing' && s.phase === 'work' && !s.input.grip,
  begin() { early = false; },
  hear(events, _s, feed) {
    for (const e of events) {
      if (e.type === 'snap' || e.type === 'line' || e.type === 'enter' || e.type === 'wave') { early = false; feed.near(); }
      else if (e.type === 'slip') feed.wrong(e.kind);
      else if (e.type === 'notyet') { early = true; feed.wrong('order'); }
      else if (e.type === 'grab' || e.type === 'wear') feed.busy();
    }
  },
  sign: 'own',
  tip(s) {
    if (s.phase !== 'work') return null;
    const { sizes } = s.thing.spec;
    // (a line has a rule of its own; which line comes first is the thing's)
    return early || s.thing.rule === 'order' ? (sizes ? 'snap.fits' : 'snap.order') : `snap.${s.thing.rule}`;
  },
};
