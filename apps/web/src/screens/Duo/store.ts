import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { CHARACTER_IDS, type CharacterId } from '@poiana/ui';
import { safeStorage } from '@/platform/storage/safeStorage';
import { across, type Side } from './match';

/**
 * The two friends last chosen in „În doi”, so the same two children find theirs again. It is all that is kept of them:
 * no name, no age, no score, nothing about who they are. Like the settings it never leaves the device.
 */
type Friends = Record<Side, CharacterId>;

/** Who plays: one of the friends, or (the first player only) the child's own character, made on „Profilul meu”. */
export type Who = CharacterId | 'me';
export type Faces = Readonly<Record<Side, Who>>;

export const DUO_KEY = 'poiana.duo.v1';
export const FIRST_FACES: Friends = { left: 'tup', right: 'martinel' };

const isFriend = (id: unknown): id is CharacterId => CHARACTER_IDS.includes(id as CharacterId);

/** Two known friends, not the same one twice; anything else that was stored is let go. */
export function cleanFaces(stored: unknown): Friends {
  const { left, right } = (stored ?? {}) as Partial<Record<Side, unknown>>;
  return isFriend(left) && isFriend(right) && left !== right ? { left, right } : FIRST_FACES;
}

/** A player takes a friend; the other player's own is handed over for the one it takes the place of. */
export const withFace = (faces: Friends, side: Side, who: CharacterId): Friends =>
  (faces[side] === who ? faces : { ...faces, [side]: who, ...(faces[across(side)] === who ? { [across(side)]: faces[side] } : {}) } as Friends);

/** The friend who swims up with what a bridge lacks: the frog, unless a player is one. */
export const helperFor = (faces: Faces): CharacterId => (['oac', 'nori', 'mimi'] as const).find((who) => who !== faces.left && who !== faces.right)!;

interface DuoStore extends Friends {
  /** The first player plays as their own character, when the child has one; until a friend is picked in its place. */
  mine: boolean;
  choose(side: Side, who: Who): void;
}
/** The two as they play; `own`: the child has a character, and it can be drawn. */
export const facesOf = ({ left, right, mine }: Friends & { mine: boolean }, own: boolean): Faces => ({ left: own && mine ? 'me' : left, right });

export const useDuo = create<DuoStore>()(persist(
  (set) => ({
    ...FIRST_FACES,
    mine: true,
    choose: (side, who) => set((s) => (who === 'me' ? { mine: true } : { ...withFace({ left: s.left, right: s.right }, side, who), mine: s.mine && side !== 'left' })),
  }),
  {
    name: DUO_KEY,
    version: 1,
    storage: createJSONStorage(safeStorage),
    partialize: ({ left, right, mine }) => ({ left, right, mine }),
    merge: (stored, now) => ({ ...now, ...cleanFaces(stored), mine: (stored as { mine?: unknown } | undefined)?.mine !== false }),
  },
));
