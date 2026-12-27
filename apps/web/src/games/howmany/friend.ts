import { spotOf, spotsOf } from '../kit/friend/spots';
import type { Friend } from '../kit/friend/types';
import { asking, current, have, tellTotal } from './engine/game';
import { showWay } from './engine/hint';
import type { GameEvent, GameState } from './engine/types';

/** What a friend knows of Cate sunt? (D-275): how each kind of task is worked out. The counting aloud is the game's own; now it also comes to a child who waits. */
export const FRIEND: Friend<GameState, GameEvent> = {
  // (while the game counts aloud the child listens)
  waits: (s) => asking(s) && !(s.teach >= 0 && s.told < tellTotal(current(s))),
  hear(events, _s, feed) {
    for (const e of events) {
      if (e.type === 'right' || e.type === 'task') feed.near();
      else if (e.type === 'wrong') feed.wrong('answer');
      else if (e.type === 'count' || e.type === 'put' || e.type === 'back') feed.busy();
    }
  },
  sign(s, box) {
    const t = current(s);
    if (t.kind === 'count') { const i = s.marks.findIndex((m) => !m); return i < 0 ? null : spotsOf(spotOf(box, `[data-thing="${i}"]`)); }
    if (t.form === 'fill') return spotsOf(spotOf(box, s.placed < t.answer ? '[data-heap]' : '[data-done]'));
    if (t.form === 'give') return spotsOf(spotOf(box, s.basket.length < t.answer ? '[data-pool]:not([disabled])' : '[data-done]'));
    return null;
  },
  tip(s) {
    const t = current(s);
    if (t.kind === 'count') return 'howmany.tap';
    if (t.form === 'give' || t.form === 'fill') return have(s) > t.answer ? 'howmany.over' : s.wrongs ? 'howmany.under' : 'howmany.give';
    if (t.form === 'more' || t.form === 'fewer') return 'howmany.pairs';
    if (t.kind === 'next' || t.form === 'moreNum' || t.form === 'fewerNum') return 'howmany.row';
    return t.kind === 'join' ? 'howmany.together' : t.form === 'find' ? 'howmany.count' : 'howmany.count';
  },
  can: asking,
  show: (s) => (showWay(s) ? { gestures: [] } : null),
};
