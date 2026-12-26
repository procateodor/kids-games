import { Character, cn, type CharacterId } from '@poiana/ui';

/** A friend's face on a disc, as `AvatarFace` is for a character of one's own: in a small key the whole figure was a pea nobody could tell. */
export const FriendFace = ({ who, size, className }: { who: CharacterId; size: number; className?: string }) => (
  <Character who={who} pose="idle" size={size} motion={false} shadow={false} viewBox="20 14 80 80" className={cn('overflow-hidden rounded-full bg-info-soft', className)} />
);
