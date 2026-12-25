import { useEffect, useMemo, useState } from 'react';
import type { Locale } from '@poiana/shared';
import { Character, cn, type CharacterId } from '@poiana/ui';
import { fitLook } from '@/avatar/dress';
import { FriendFace } from '@/avatar/FriendFace';
import { nameFor, nameText } from '@/avatar/names';
import { avatarOf, useAvatar, type AvatarMemory } from '@/avatar/store';
import { openCloset, useCloset } from '@/avatar/useCloset';
import type { Kid } from '@/platform/storage/family';
import { who } from '@/platform/storage/who';
import { NAMES } from './words';

const ownName = ({ look, name }: AvatarMemory, locale: Locale) => look && nameText(name ?? nameFor(look.pieces.kind), locale);
/** What a child goes by here: the name of their character, or of the friend chosen for them; of two alike, each with their friend's too. */
export function nameOf(kid: Kid, kids: readonly Kid[], locale: Locale): string {
  const own = ownName(avatarOf(kid.id), locale);
  if (!own) return NAMES[kid.face];
  return kids.some((k) => k.id !== kid.id && ownName(avatarOf(k.id), locale) === own) ? `${own} (${NAMES[kid.face]})` : own;
}
export const hasCharacter = (kid: Kid): boolean => !!avatarOf(kid.id).look;

/**
 * A child as the app shows them: their own character's face, or the friend chosen for them until they make one. The
 * wardrobe comes after the page, and only for a child with a character: until then their place is an empty disc; if it
 * cannot come, the friend stands there.
 */
export function KidFace({ kid, size, className, chosen = false, still = true }: { kid: Kid; size: number; className?: string; chosen?: boolean; still?: boolean }) {
  const mine = useAvatar((s) => s.look);
  const look = useMemo(() => (kid.id === who ? mine : avatarOf(kid.id).look), [kid, mine]);
  const closet = useCloset(!!look);
  const [lost, setLost] = useState(false);
  useEffect(() => { if (look) openCloset().catch(() => setLost(true)); }, [look]);
  const fitted = useMemo(() => look && closet && fitLook(look, closet.WARDROBE), [look, closet]);
  const box = cn('pointer-events-none', className);
  if ((!look || (lost && !closet)) && size < 48) return <FriendFace who={kid.face} size={size} className={box} />;
  if (!look || (lost && !closet)) return <Character who={kid.face} pose={chosen ? 'celebrate' : 'idle'} react={chosen ? 1 : 0} motion={!still && chosen} size={size} shadow={false} className={box} />;
  if (!closet || !fitted) return <span aria-hidden className={cn('block aspect-square rounded-full bg-track', box)} style={{ width: size }} />;
  return <closet.AvatarFace look={fitted} size={size} className={cn('transition-transform duration-300 motion-reduce:transition-none', chosen && !still && '-translate-y-2 scale-105', box)} />;
}

/** The same on a tile, for a row of a list. */
export function Face({ kid, size, className }: { kid: Kid; size: number; className?: string }) {
  return (
    <span aria-hidden className={cn('grid shrink-0 place-items-center overflow-hidden rounded-2xl bg-info-soft', className)}>
      <KidFace kid={kid} size={size} className="h-auto w-[86%]" />
    </span>
  );
}

/** The free friends side by side: one press chooses. */
export function FacePicker({ label, faces, onPick }: { label: string; faces: readonly CharacterId[]; onPick(face: CharacterId): void }) {
  return (
    <div role="group" aria-label={label} className="grid grid-cols-[repeat(auto-fill,minmax(min(4.5rem,100%),1fr))] gap-2">
      {faces.map((f) => (
        <button key={f} type="button" data-face={f} onClick={() => onPick(f)}
          className="grid justify-items-center gap-0.5 rounded-2xl border-2 border-b-4 border-border-strong bg-card px-1 pt-2 pb-1 text-caption font-extrabold text-foreground transition-[background-color,translate] duration-150 hover:bg-muted active:mb-0.5 active:translate-y-0.5 active:border-b-2">
          <Character who={f} pose="idle" size={56} motion={false} shadow={false} className="pointer-events-none" />
          {NAMES[f]}
        </button>
      ))}
    </div>
  );
}
