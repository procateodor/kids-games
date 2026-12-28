import { useMemo } from 'react';
import type { GamificationData } from '@/platform/gamification';
import { fitLook } from './dress';
import { FriendFace } from './FriendFace';
import { myFriend } from './friend';
import { useAvatar } from './store';
import { newlyWon } from './unlock';
import { useCloset } from './useCloset';

/**
 * The child's own face, wherever the app shows the child: the sign of a tab, a row of the league; before they have made a
 * character, the friend who stands in for them. The drawings come
 * after the page is there, and only for a child who has a character; until then its place is kept by an empty disc.
 */
export function MyFace({ size }: { size: number }) {
  const look = useAvatar((s) => s.look);
  const closet = useCloset(!!look);
  const fitted = useMemo(() => look && closet && fitLook(look, closet.WARDROBE), [look, closet]);
  if (!look) return <FriendFace who={myFriend()} size={size} />;
  if (!closet || !fitted) return <span aria-hidden className="block rounded-full bg-track" style={{ width: size, height: size }} />;
  return <closet.AvatarFace look={fitted} size={size} />;
}

/** How many things won wait on the child's page to be seen. None before there is a character: nobody is called to make one. */
export function useThingsToSee(data: GamificationData): number {
  const { look, won } = useAvatar();
  const closet = useCloset(!!look);
  return useMemo(() => (look && closet ? newlyWon(closet.WARDROBE, data, won).length : 0), [look, closet, data, won]);
}
