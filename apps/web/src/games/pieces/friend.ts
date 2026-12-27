import { spotOf, spotsOf } from '../kit/friend/spots';
import type { Friend } from '../kit/friend/types';
import { playing, targetOf, turnsLeft } from './engine/game';
import { pieceToShow, showPiece } from './engine/hint';
import type { GameEvent, GameState, Slip } from './engine/types';

/** What a friend knows of Bucatelele (D-275): the last slip, and the picture's own hand, which now also comes to a child who waits. */
let slip: Slip | null = null;

export const FRIEND: Friend<GameState, GameEvent> = {
  waits: playing,
  begin() { slip = null; },
  hear(events, _s, feed) {
    for (const e of events) {
      if (e.type === 'right' || e.type === 'deal') { slip = null; feed.near(); }
      else if (e.type === 'wrong') { slip = e.slip; feed.wrong(e.slip); }
      else if (e.type === 'back') feed.wrong('back');
      else if (e.type === 'take' || e.type === 'turn') feed.busy();
    }
  },
  sign(s, box) {
    const p = pieceToShow(s);
    if (!p) return null;
    return spotsOf(spotOf(box, `[data-piece="${p.id}"]`), turnsLeft(s, p) ? null : spotOf(box, `[data-slot="${targetOf(s, p)}"]`));
  },
  tip(s) {
    if (slip) return `pieces.${slip}`;
    const p = pieceToShow(s);
    return p && turnsLeft(s, p) ? 'pieces.turn' : 'pieces.drag';
  },
  can: (s) => pieceToShow(s) !== null,
  // the hand is the picture's own: it nods at a piece to be turned, glides to the outline after that, and stays till the piece is home
  show: (s) => (showPiece(s) ? { gestures: [] } : null),
};
