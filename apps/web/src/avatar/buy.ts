import { gamificationActions, useGamificationStore } from '@/platform/gamification';
import { isKept, useAvatar } from './store';
import type { DrawerId, Wardrobe } from './types';
import { pieceKey } from './unlock';

/** `not-kept`: the device has no room to keep it, so nothing was paid. */
export type Bought = 'bought' | 'owned' | 'short' | 'not-kept';

/**
 * Buys a piece with gems won by playing. The piece and the gems are kept in two records, so the order matters: the piece
 * is put with the child's own, read back from the device, and only then paid for. Whatever stops in between, a child
 * never pays for what they do not get; and a piece already theirs is never paid for again, however often the key is hit.
 */
export function buyPiece(w: Wardrobe, drawer: DrawerId, id: string): Bought {
  const need = w.drawers[drawer].find((p) => p.id === id)?.need;
  const key = pieceKey(drawer, id);
  const { won, tellWon, letGo } = useAvatar.getState();
  if (!need || !('gems' in need) || won.includes(key)) return 'owned';
  if (useGamificationStore.getState().data.gems < need.gems) return 'short';
  tellWon([key]);
  if (!isKept(key)) { letGo(key); return 'not-kept'; }
  if (gamificationActions().spendGems(need.gems).ok) return 'bought';
  letGo(key);
  return 'short';
}
