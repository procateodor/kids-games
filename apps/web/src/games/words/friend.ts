import type { Friend } from '../kit/friend/types';
import { stage } from '../kit/stage';
import { roundOf } from './engine/game';
import type { GameEvent, GameState } from './engine/types';

/** What a friend knows of Cuvintel (D-275). Pointing at the letters, one after another, is the board's own; the bulb is free once the child is stuck. */
let far = false;

export const FRIEND: Friend<GameState, GameEvent> = {
  waits: (s) => s.status === 'playing' && !s.endAt && !s.path.length && !s.flights.length,
  begin() { far = false; },
  rules: { sign: 20, tip: 33, show: 48, latest: 30 },
  hear(events, _s, feed) {
    for (const e of events) {
      if (e.type === 'found' || e.type === 'listed' || e.type === 'jar' || e.type === 'whole') { far = false; feed.near(); }
      else if (e.type === 'no') feed.wrong(e.ids.join('.'));
      else if (e.type === 'far') { far = true; feed.wrong('far'); }
      else if (e.type === 'pick' || e.type === 'back' || e.type === 'tell' || e.type === 'shuffle') feed.busy();
    }
  },
  sign: 'own',
  tip(s) {
    if (stage.step >= 3 && !s.crate) return 'words.free';
    if (far) return 'words.near';
    const kind = roundOf(s)?.kind;
    if (s.crate || kind === 'free') return 'words.any';
    return s.slots.some((q) => !q.got && q.card === 'picture') ? 'words.picture' : 'words.say';
  },
  ownKey: true,
};
