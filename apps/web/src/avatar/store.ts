import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { keepTogether, safeStorage, storageStatus } from '@/platform/storage/safeStorage';
import { keyOf, who } from '@/platform/storage/who';
import type { NickName } from './names';
import { DRAWERS, STANCES, TINTS, type DrawerId, type Look, type Stance } from './types';

/**
 * The child's character on this device: how it looks, its name, the looks it had before (so nothing chosen is ever
 * lost) and the pieces won by playing. Everything is kept the moment it is chosen; there is nothing to save. Only ids
 * are kept, and nothing about a person. What an id stands for is the wardrobe's (catalog/), which loads only where the
 * character is drawn, so this store takes any id and `fitLook` (dress.ts) finds the ones it does not know.
 */

/** Each child of the device has a character of their own (storage/who.ts); the first child's stands under the plain key. */
export const AVATAR_KEY = 'poiana.avatar.v1';
export const AVATAR_VERSION = 1;
/** How many looks back the child can go. */
export const STEPS_BACK = 20;

export interface AvatarMemory {
  /** The character, or nothing for a child who has not made one yet. */
  look: Look | null;
  /** The name turned by the child; until then the page names it after its kind. */
  name: NickName | null;
  /** The looks before this one, the latest last, and those gone back from, the nearest first. */
  past: Look[];
  future: Look[];
  /** The pieces that are the child's for good: won by playing and told of by the page (`unlock.ts`), or bought (`buy.ts`). */
  won: string[];
  /** The long wish the child saves for (`pieceKey`), chosen by the child; its way stands on the page „Eu”. */
  wish: string | null;
}

export const emptyAvatar: AvatarMemory = { look: null, name: null, past: [], future: [], won: [], wish: null };

interface AvatarStore extends AvatarMemory {
  /** Puts on a look; `from` is the one shown until now, for a child whose character is still the wardrobe's first. */
  wear(next: Look, from: Look): void;
  back(): void;
  forward(): void;
  rename(name: NickName): void;
  tellWon(pieces: readonly string[]): void;
  /** Takes back a piece that could not be kept or paid for (`buy.ts`); a piece that is the child's never goes. */
  letGo(piece: string): void;
  saveFor(piece: string | null): void;
}

const isText = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.length <= 40;
const texts = (v: unknown): string[] => (Array.isArray(v) ? v.filter(isText) : []);
const record = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {});

/** A stored look with every place filled: what is missing or broken in one is empty, for `fitLook` to settle. */
function cleanLook(stored: unknown): Look | null {
  const { pieces, tints, stance } = record(stored);
  if (!pieces || typeof pieces !== 'object') return null;
  const fill = <K extends string>(ids: readonly K[], from: unknown, none: string) =>
    Object.fromEntries(ids.map((id) => { const v = record(from)[id]; return [id, isText(v) ? v : none]; })) as Record<K, string>;
  return { pieces: fill<DrawerId>(DRAWERS, pieces, 'none'), tints: fill(TINTS, tints, ''), stance: STANCES.includes(stance as Stance) ? (stance as Stance) : 'idle' };
}
const looks = (v: unknown): Look[] => (Array.isArray(v) ? v.map(cleanLook).filter((l) => l !== null) : []);

/**
 * The wardrobe's first look, by what `fitLook` fills in. A child who turns the name first has made the character that was
 * shown with it: it is theirs, and no friend stands in for them any more.
 */
const BEGUN = cleanLook({ pieces: { kind: 'fox', clothes: 'shirt' }, stance: 'wave' })!;

/** Keeps the well-formed parts of what was stored (a value edited by hand or written by another version never breaks the page). */
export function cleanAvatar(stored: unknown): AvatarMemory {
  const p = record(stored);
  const { noun, word } = record(p.name);
  const name = isText(noun) && isText(word) ? { noun, word } : null;
  return {
    look: cleanLook(p.look) ?? (name && BEGUN),
    name,
    past: looks(p.past).slice(-STEPS_BACK),
    future: looks(p.future).slice(0, STEPS_BACK),
    won: [...new Set(texts(p.won))],
    wish: isText(p.wish) ? p.wish : null,
  };
}

/**
 * Whether a piece is really on the device with the child of this page, read back from it: a write that fails (no room left) says nothing by itself,
 * and the store goes on from memory. On a device that keeps nothing at all, the gems live as long as the piece does.
 */
export function isKept(piece: string): boolean {
  if (!storageStatus.available) return useAvatar.getState().won.includes(piece);
  try {
    const stored = JSON.parse(window.localStorage.getItem(keyOf(AVATAR_KEY)) ?? '') as { state?: unknown };
    return cleanAvatar(stored.state).won.includes(piece);
  } catch {
    return false;
  }
}

export const sameLook = (a: Look, b: Look): boolean =>
  a === b || (a.stance === b.stance && DRAWERS.every((d) => a.pieces[d] === b.pieces[d]) && TINTS.every((t) => a.tints[t] === b.tints[t]));

export const useAvatar = create<AvatarStore>()(
  persist(
    (set) => ({
      ...emptyAvatar,
      wear: (next, from) => set((s) => {
        const now = s.look ?? from;
        // (the first choice makes the character, even when it is the look already shown)
        if (s.look && sameLook(now, next)) return s;
        return { look: next, past: sameLook(now, next) ? s.past : [...s.past, now].slice(-STEPS_BACK), future: [] };
      }),
      back: () => set((s) => (s.look && s.past.length ? { look: s.past.at(-1)!, past: s.past.slice(0, -1), future: [s.look, ...s.future].slice(0, STEPS_BACK) } : s)),
      forward: () => set((s) => (s.look && s.future.length ? { look: s.future[0]!, past: [...s.past, s.look].slice(-STEPS_BACK), future: s.future.slice(1) } : s)),
      rename: (name) => set((s) => ({ name, look: s.look ?? BEGUN })),
      tellWon: (pieces) => set((s) => (pieces.every((p) => s.won.includes(p)) ? s : { won: [...new Set([...s.won, ...pieces])] })),
      letGo: (piece) => set((s) => ({ won: s.won.filter((p) => p !== piece) })),
      saveFor: (wish) => set({ wish }),
    }),
    {
      name: keyOf(AVATAR_KEY),
      version: AVATAR_VERSION,
      storage: createJSONStorage(safeStorage),
      partialize: ({ look, name, past, future, won, wish }) => ({ look, name, past, future, won, wish }),
      migrate: (stored) => cleanAvatar(stored) as AvatarStore,
      // (always from empty: a child who has nothing stored must not be left with the one before)
      merge: (stored, current) => ({ ...current, ...cleanAvatar(stored) }),
    },
  ),
);

keepTogether(useAvatar);

/** The character of any child of the device, to be shown and not changed: another child's is read from what is kept. */
export function avatarOf(child: string): AvatarMemory {
  if (child === who) return useAvatar.getState();
  try {
    return cleanAvatar((JSON.parse(window.localStorage.getItem(keyOf(AVATAR_KEY, child)) ?? '{}') as { state?: unknown }).state);
  } catch {
    return emptyAvatar;
  }
}
