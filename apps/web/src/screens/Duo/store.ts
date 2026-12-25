import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { CHARACTER_IDS, type CharacterId } from '@poiana/ui';
import { safeStorage } from '@/platform/storage/safeStorage';
import { across, type Side } from './match';

/**
 * The two friends last chosen in „În doi”, so the same two children find theirs again. It is all that is kept of them:
 * no name, no age, no score, nothing about who they are. Like the settings it never leaves the device.
 */
export type Faces = Record<Side, CharacterId>;

export const DUO_KEY = 'poiana.duo.v1';
export const FIRST_FACES: Faces = { left: 'tup', right: 'martinel' };

const isFriend = (id: unknown): id is CharacterId => CHARACTER_IDS.includes(id as CharacterId);

/** Two known friends, not the same one twice; anything else that was stored is let go. */
export function cleanFaces(stored: unknown): Faces {
  const { left, right } = (stored ?? {}) as Partial<Record<Side, unknown>>;
  return isFriend(left) && isFriend(right) && left !== right ? { left, right } : FIRST_FACES;
}

/** A player takes a friend; the other player's own is handed over for the one it takes the place of. */
export const withFace = (faces: Faces, side: Side, who: CharacterId): Faces =>
  (faces[side] === who ? faces : { ...faces, [side]: who, ...(faces[across(side)] === who ? { [across(side)]: faces[side] } : {}) } as Faces);

/** The friend who swims up with what a bridge lacks: the frog, unless a player is one. */
export const helperFor = (faces: Faces): CharacterId => (['oac', 'nori', 'mimi'] as const).find((who) => who !== faces.left && who !== faces.right)!;

interface DuoStore extends Faces { choose(side: Side, who: CharacterId): void }

export const useDuo = create<DuoStore>()(persist(
  (set) => ({ ...FIRST_FACES, choose: (side, who) => set((s) => withFace({ left: s.left, right: s.right }, side, who)) }),
  {
    name: DUO_KEY,
    version: 1,
    storage: createJSONStorage(safeStorage),
    partialize: ({ left, right }): Faces => ({ left, right }),
    merge: (stored, now) => ({ ...now, ...cleanFaces(stored) }),
  },
));
