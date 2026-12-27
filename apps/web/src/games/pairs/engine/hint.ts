import { partnerOf } from './game';
import { halfOf } from './layout';
import type { Card, GameState } from './types';

/**
 * What the friend can truly show of a board (D-275): a pair, the open card's first. A pair whose two cards have both
 * been seen comes before one the child has seen half of, and that before one nobody has seen: so what is shown is, as
 * long as there is any, what the child could have remembered. Two cards about to trade places are left alone: the hand
 * would point at a place that is about to be wrong.
 */
export function pairToShow(s: GameState): [Card, Card] | null {
  if (s.status !== 'playing' || s.stage !== 'play') return null;
  const open = s.picked.length === 1 ? s.cards[s.picked[0]!]! : null;
  if (open) return [open, partnerOf(s, open)];
  const moving = (c: Card) => !!s.swap && (s.swap.a === c.id || s.swap.b === c.id);
  let best: [Card, Card] | null = null;
  let most = -1;
  for (const c of s.cards) {
    if (c.matched) continue;
    const other = partnerOf(s, c);
    if (moving(c) || moving(other)) continue;
    const known = (c.seen ? 1 : 0) + (other.seen ? 1 : 0);
    // (of a pair seen by half, the seen card is turned first: that is how a child would go on)
    if (known > most || (known === most && known === 1 && c.seen && !best![0].seen)) { most = known; best = [c, other]; }
  }
  return best;
}

/**
 * The cards the open one's partner can be among, by the board's own rule (`lay`): its neighbours, the other half of the table, the
 * very place the fold or the copy gives. Empty where the board has no rule or no card is open.
 */
export function whereByRule(s: GameState): Card[] {
  const open = s.picked.length === 1 ? s.cards[s.picked[0]!]! : null;
  const { lay, pairs } = s.spec;
  if (!open || !lay || s.cfg.swapEveryMs) return [];
  const free = s.cards.filter((c) => !c.matched && c.id !== open.id);
  if (lay === 'near') return [partnerOf(s, open)];
  const here = halfOf(open.slot, pairs);
  if (lay === 'halves') return free.filter((c) => halfOf(c.slot, pairs).half !== here.half);
  return free.filter((c) => c.slot === here[lay]);
}
