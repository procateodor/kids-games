import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { CHARACTER_IDS, type CharacterId } from '@poiana/ui';
import { safeStorage } from '@/platform/storage/safeStorage';
import type { Seat } from './both/seats';
import { SIDES, across, type Side } from './match';

/**
 * Who sat down last in „În doi”, so the same two children find their places again: two friends and, where several children
 * share the device, which of them was the second player (an id made at random, storage/family.ts). And how they sat (Table). It is all that is
 * kept: no name, no age, no score, nothing about who they are. Like the settings it never leaves the device.
 */
type Friends = Record<Side, CharacterId>;

/** A child of the device as their own character, made on „Profilul meu”. */
export type KidWho = `kid:${string}`;
/** Who plays: one of the friends, or a child as their own character. */
export type Who = CharacterId | KidWho;
export type Faces = Readonly<Record<Side, Who>>;

/** A child of the device, and who they play as: their character, or the friend their parent chose until they make one. */
export interface Kid { id: string; who: Who; face: CharacterId }
/** The children, the one who plays on this page first (kids.ts). */
export type Kids = readonly Kid[];
/** Several children share the device: each may be themselves, on either side. One alone is themselves on the left, until another friend is picked there. */
const several = (kids: Kids) => kids.length > 1;

export const DUO_KEY = 'poiana.duo.v1';
export const FIRST_FACES: Friends = { left: 'tup', right: 'martinel' };

const isFriend = (id: unknown): id is CharacterId => CHARACTER_IDS.includes(id as CharacterId);

/** Two known friends, not the same one twice; anything else that was stored is let go. */
export function cleanFaces(stored: unknown): Friends {
  const { left, right } = (stored ?? {}) as Partial<Record<Side, unknown>>;
  return isFriend(left) && isFriend(right) && left !== right ? { left, right } : FIRST_FACES;
}

/** The same among the friends alone. */
export const withFace = (faces: Friends, side: Side, who: CharacterId): Friends =>
  (faces[side] === who ? faces : { ...faces, [side]: who, ...(faces[across(side)] === who ? { [across(side)]: faces[side] } : {}) } as Friends);

/** The friend who swims up with what a bridge lacks: the frog, unless a player is one. */
export const helperFor = (faces: Faces): CharacterId => (['oac', 'nori', 'mimi'] as const).find((who) => who !== faces.left && who !== faces.right)!;

/**
 * Who may be chosen on a side: the children first (on the left the one who plays now, on the right the others), then the
 * friends. A friend who stands for another child gives that child's character their place, so the row is never longer than
 * eight, however many share the device.
 */
export function rowOf(kids: Kids, side: Side): readonly Who[] {
  if (!several(kids)) return kids[0] && side === 'left' ? [...new Set<Who>([...kids.map((k) => k.who).filter(isKid), ...CHARACTER_IDS])] : CHARACTER_IDS;
  const [now, ...others] = kids;
  const first = (side === 'left' ? kids : [...others, now!]).map((k) => k.who);
  const stoodFor = others.filter((k) => isKid(k.who)).map((k) => k.face);
  return [...new Set<Who>([...first, ...CHARACTER_IDS.filter((id) => !stoodFor.includes(id))])];
}
const isKid = (who: Who): who is KidWho => who.startsWith('kid:');

/** Where each sits. `false`: a friend was picked there; nothing: whoever is offered first. */
interface Seats extends Friends {
  /** The only child of the device plays as themselves: their own character, or the friend who stands in for them; until another is picked in its place. */
  mine: boolean;
  /** The child on the left, while the app is open: each time it opens, the one who plays now is offered there. */
  first?: string | false;
  second?: string | false;
}

/** The two as they play. A child who has gone from the device since leaves the place to the next one there is. */
export function facesOf(seats: Seats, kids: Kids): Faces {
  const { left, right, mine } = seats;
  if (!several(kids)) {
    const own = mine ? kids[0]?.who : undefined;
    // (the friend offered on the right may be this child's own: the two change places)
    return own ? { left: own, right: own === right ? left : right } : { left, right };
  }
  const sits = (side: Side, seat: string | false | undefined, not?: Who): Who => {
    const row = rowOf(kids, side).filter((who) => who !== not);
    const who = seat === false ? seats[side] : kids.find((k) => k.id === seat)?.who;
    return who && row.includes(who) ? who : row[0]!;
  };
  const first = sits('left', seats.first);
  return { left: first, right: sits('right', seats.second, first) };
}

/** How the two sat down last: by turns or both at once, where on a screen held wide and on a tall one, and whether each sees the other's play. */
export interface Table {
  both?: boolean;
  wide?: Seat;
  tall?: Seat;
  /** Each sees the other's play, faintly, in their own half: unless it was switched off. */
  ghosts?: boolean;
}

interface DuoStore extends Seats, Table {
  sit(how: Table): void;
  /** A player picks who they are; the other player's own is handed over for the one it takes the place of. */
  choose(side: Side, who: Who, kids?: Kids): void;
}

export const useDuo = create<DuoStore>()(persist(
  (set) => ({
    ...FIRST_FACES,
    mine: true,
    sit: (how) => set(how),
    choose: (side, who, kids = []) => set((s) => {
      const now = facesOf(s, kids);
      if (!several(kids)) {
        if (isKid(who)) return { mine: true };
        const two = withFace({ left: isKid(now.left) ? s.left : now.left, right: now.right as CharacterId }, side, who);
        // (themselves on the left; picked on the right, they are there, and the left is a friend's)
        return { ...two, mine: who === kids[0]?.who ? side === 'left' : s.mine && side !== 'left' };
      }
      const next: Faces = { ...now, ...(now[across(side)] === who ? { [across(side)]: now[side] } : {}), [side]: who };
      const seat = (at: Side) => kids.find((k) => k.who === next[at])?.id ?? false;
      let friends: Friends = { left: s.left, right: s.right };
      for (const at of SIDES) { const now = next[at]; if (seat(at) === false && !isKid(now)) friends = withFace(friends, at, now); }
      return { ...friends, first: seat('left'), second: seat('right') };
    }),
  }),
  {
    name: DUO_KEY,
    version: 1,
    storage: createJSONStorage(safeStorage),
    partialize: ({ left, right, mine, second, both, wide, tall, ghosts }) => ({ left, right, mine, second, both, wide, tall, ghosts }),
    merge: (stored, now) => {
      const { mine, second, both, wide, tall, ghosts } = (stored ?? {}) as Record<string, unknown>;
      const seat = (at: unknown) => (at === 'side' || at === 'face' ? at : undefined);
      return { ...now, ...cleanFaces(stored), mine: mine !== false, ...(second === false || typeof second === 'string' ? { second } : {}), both: typeof both === 'boolean' ? both : undefined, wide: seat(wide), tall: seat(tall), ghosts: ghosts === false ? false : undefined };
    },
  },
));
