import { addOne, asking, cardsOpen, current, done, have, pickCard, pickSide, putIn, takeBack, tapThing } from './game';
import type { GameState, Task } from './types';

/**
 * A player for the tests and the dev tools' autopilot. It works the answer out from what a child sees (it counts
 * the things on the table, reads the row, compares the two), never from the answer the task keeps, and plays
 * through the same input as a finger: one touch every fifth of a second.
 */
export const BOT_PACE = 12;

/** What is right, from the picture alone: the card's number, which of two, or how many to put in. */
export function seen(t: Task): number {
  const g = t.groups;
  switch (t.form) {
    case 'count': case 'countAsk': case 'howmany': case 'read': return g[0]!.n;
    case 'empty': return t.boxes * 10 - g[0]!.n;
    case 'find': return g[0]!.n === t.n ? 0 : 1;
    case 'onemore': return g[0]!.n + 1;
    case 'oneless': return g[0]!.n - 1;
    case 'join': case 'sum': return g[0]!.n + g[1]!.n;
    case 'more': return g[0]!.n > g[1]!.n ? 0 : 1;
    case 'fewer': return g[0]!.n < g[1]!.n ? 0 : 1;
    case 'moreNum': return t.cards[0]! > t.cards[1]! ? 0 : 1;
    case 'fewerNum': return t.cards[0]! < t.cards[1]! ? 0 : 1;
    // the row goes up by one: the missing number is its neighbour's neighbour
    case 'next': case 'between': return t.hole > 0 ? t.row[t.hole - 1]! + 1 : t.row[1]! - 1;
    // the number on the card that asks
    case 'give': case 'fill': return t.n;
  }
}

/**
 * One move. `careless`: at every task that can go wrong, the first try is a wrong one (another card, the other
 * group, one too many in the basket), as a child who guesses would; the second is right.
 */
export function botMove(s: GameState, careless = false): void {
  if (!asking(s) || s.step % BOT_PACE !== 0) return;
  const t = current(s);
  const want = seen(t);
  const slip = careless && s.wrongs === 0;
  if (t.kind === 'count' && s.count < t.n) { tapThing(s, s.marks.indexOf(0)); return; }
  if (t.kind === 'compare') { pickSide(s, slip ? 1 - want : want); return; }
  if (t.form === 'give' || t.form === 'fill') {
    const room = t.form === 'give' ? t.groups[0]!.n : t.boxes * 10;
    const aim = slip ? (want < room ? want + 1 : want - 1) : want;
    const n = have(s);
    if (n > aim) takeBack(s);
    else if (n < aim) { if (t.form === 'fill') addOne(s); else putIn(s, t.groups[0]!.n - 1 - n); }
    else done(s);
    return;
  }
  if (!cardsOpen(s)) return;
  const at = t.cards.findIndex((c, i) => !s.off[i] && (c === want) !== slip);
  pickCard(s, at >= 0 ? at : t.cards.indexOf(want));
}
