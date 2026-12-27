import { spotOf, spotsOf } from '../kit/friend/spots';
import type { Friend } from '../kit/friend/types';
import { partnerOf } from './engine/game';
import { pairToShow, whereByRule } from './engine/hint';
import type { Card, GameState, PairsEvent } from './engine/types';

/** What a friend knows of Perechile (D-275). Turning a card nobody has seen is how the board is learnt: only a mistake is a try that did not help. */
const card = (box: HTMLElement, c: Card | undefined) => spotOf(box, c && `[data-card="${c.id}"]`);
const open = (s: GameState): Card | null => (s.picked.length === 1 ? s.cards[s.picked[0]!]! : null);

export const FRIEND: Friend<GameState, PairsEvent> = {
  waits: (s) => s.status === 'playing' && s.stage === 'play' && !s.litUntilMs,
  rules: { wrongs: [2, 4, 6] },
  hear(events, s, feed) {
    for (const e of events) {
      if (e.type === 'pair' || e.type === 'deal') feed.near();
      else if (e.type === 'miss' && e.mistake) { feed.busy(); feed.wrong(`${s.cards[e.a]!.pair}`); }
      else if (e.type === 'up') feed.busy();
    }
  },
  // the open card's partner is among these by the board's own rule; else one card that is worth turning
  sign(s, box) {
    const among = whereByRule(s);
    if (among.length) return spotsOf(...among.map((c) => card(box, c)));
    const two = pairToShow(s);
    return two && !open(s) ? spotsOf(card(box, two[0])) : null;
  },
  tip(s) {
    const { lay, kind } = s.spec;
    // (cards that trade places do not keep to the rule they were laid by)
    if (lay && !s.cfg.swapEveryMs) return `pairs.${lay}`;
    const c = open(s);
    if (c && partnerOf(s, c).seen) return 'pairs.seen';
    if (kind === 'belong') return 'pairs.belong';
    return s.cards.some((q) => !q.seen && !q.matched) ? 'pairs.order' : null;
  },
  can: (s) => pairToShow(s) !== null,
  show(s, box) {
    const two = pairToShow(s);
    if (!two) return null;
    const lit = two.map((c) => card(box, c)).filter((p) => p !== null);
    if (lit.length < 2) return null;
    return { gestures: (two[0].up ? lit.slice(1) : lit).map((from) => ({ do: 'press', from })), lit };
  },
};
