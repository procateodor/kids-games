import { partnerOf } from './game';
import type { Card, GameState } from './types';

/** The bot presses a card every so many steps (0.6 s): about as fast as a child who knows what to turn. */
export const BOT_EVERY = 36;

const bySlot = (a: Card, b: Card) => a.slot - b.slot;

/**
 * A player with perfect memory, for the tests and the dev-tools' autopilot: the card to press at this step, or null
 * for none. It knows exactly what a child has been shown (the cards marked `seen`) and nothing else, and it plays
 * through the same press a child has. Its way: finish a pair it knows; otherwise turn a card nobody has seen (the next
 * one in reading order), and then that card's partner if it has been shown, or another unseen card. It never turns a
 * card it has seen without making a pair, so it makes no mistake; a trade of places does not fool it, since it follows
 * the cards and not the places. It waits out the peek, as a child told to look would.
 */
export function botTurn(s: GameState): number | null {
  if (s.status !== 'playing' || s.stage !== 'play' || s.tick % BOT_EVERY !== 0) return null;
  const left = s.cards.filter((c) => !c.matched).sort(bySlot);
  const first = s.picked.length === 1 ? s.cards[s.picked[0]!]! : null;
  if (first) {
    const partner = partnerOf(s, first);
    if (partner.seen) return partner.id;
    return left.find((c) => !c.seen)?.id ?? null;
  }
  // two it knows to be a pair (two that differ and are still being looked at count as lying down: the press turns them back)
  const known = left.find((c) => c.seen && partnerOf(s, c).seen);
  if (known) return s.picked.includes(known.id) ? partnerOf(s, known).id : known.id;
  return left.find((c) => !c.seen)?.id ?? null;
}
