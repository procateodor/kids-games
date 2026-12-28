import type { CharacterId } from '@poiana/ui';
import { NAMES } from '@/screens/Family/words';
import { WHO_KEY, who } from '@/platform/storage/who';

/**
 * The friend who stands in for the child of this page until they make a character of their own: the one on „Cine se joacă?”
 * (storage/family.ts, `kidsOf`), also where one child plays alone, so their face is the same before and after a second
 * child is added. Nobody has chosen it there: it is the first of the friends.
 */
export function myFriend(): CharacterId {
  let kids: Array<{ id?: unknown; face?: string } | null> = [];
  try { kids = (JSON.parse(localStorage.getItem(WHO_KEY)!) as { kids: typeof kids }).kids; if (!Array.isArray(kids)) kids = []; } catch { /* nothing kept, or unreadable: one child */ }
  const face = kids.find((k) => k?.id === who)?.face;
  const all = Object.keys(NAMES) as CharacterId[];
  return all.find((f) => f === face) ?? all.find((f) => !kids.some((k) => k?.face === f)) ?? all[0]!;
}
