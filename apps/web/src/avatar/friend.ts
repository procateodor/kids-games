import type { CharacterId } from '@poiana/ui';
import { NAMES } from '@/screens/Family/words';
import { WHO_KEY, several, who } from '@/platform/storage/who';

/**
 * The friend a grown-up chose for the child of this page, who stands in for them until they make a character of their own.
 * Nobody where one child plays: there nobody was asked to choose.
 */
export function myFriend(): CharacterId | null {
  if (!several()) return null;
  try {
    const { kids } = JSON.parse(localStorage.getItem(WHO_KEY)!) as { kids: Array<{ id?: unknown; face?: string }> };
    const face = kids.find((k) => k.id === who)?.face;
    return typeof NAMES[face as CharacterId] === 'string' ? (face as CharacterId) : null;
  } catch { return null; }
}
