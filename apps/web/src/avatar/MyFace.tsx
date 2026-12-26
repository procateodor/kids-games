import { useMemo } from 'react';
import type { GamificationData } from '@/platform/gamification';
import { fitLook } from './dress';
import { FriendFace } from './FriendFace';
import { myFriend } from './friend';
import { useAvatar } from './store';
import { newlyWon } from './unlock';
import { useCloset } from './useCloset';

/** A plain smiling face, for a child who has made nobody yet and for whom nobody has chosen a friend. */
const Smile = ({ size }: { size: number }) => (
  <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden focusable="false">
    <circle cx="16" cy="16" r="15" fill="var(--color-gold-500)" />
    <g fill="var(--color-gold-800)"><ellipse cx="11" cy="13" rx="2" ry="2.600" /><ellipse cx="21" cy="13" rx="2" ry="2.600" /></g>
    <path d="M9.500 19.500c2.500 5 10.500 5 13 0" fill="none" stroke="var(--color-gold-800)" strokeWidth="2.600" strokeLinecap="round" />
  </svg>
);

/**
 * The child's own face, wherever the app shows the child: the sign of a tab, a row of the league. The drawings come
 * after the page is there, and only for a child who has a character; until then its place is kept by an empty disc.
 */
export function MyFace({ size }: { size: number }) {
  const look = useAvatar((s) => s.look);
  const closet = useCloset(!!look);
  const fitted = useMemo(() => look && closet && fitLook(look, closet.WARDROBE), [look, closet]);
  if (!look) { const friend = myFriend(); return friend ? <FriendFace who={friend} size={size} /> : <Smile size={size} />; }
  if (!closet || !fitted) return <span aria-hidden className="block rounded-full bg-track" style={{ width: size, height: size }} />;
  return <closet.AvatarFace look={fitted} size={size} />;
}

/** How many things won wait on the child's page to be seen. None before there is a character: nobody is called to make one. */
export function useThingsToSee(data: GamificationData): number {
  const { look, won } = useAvatar();
  const closet = useCloset(!!look);
  return useMemo(() => (look && closet ? newlyWon(closet.WARDROBE, data, won).length : 0), [look, closet, data, won]);
}
