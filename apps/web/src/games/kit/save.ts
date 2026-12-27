import { useCallback, useMemo } from 'react';
import { keepRest } from '@/platform/storage/keepRest';
import { gamificationActions, selectSave, useGamification, useGamificationStore } from '@/platform/gamification';

/**
 * A game's own save (D-194): what a game with a camp keeps between plays (its heroes and their levels, gear, coins,
 * what its shop has sold). It lives in the record of the child's play (`saves[gameId]`), on the device only, and goes
 * when the progress is deleted; no game writes to the browser's storage itself.
 *
 * `read` turns whatever was kept into the game's own shape, filling in what is missing or wrong (an old save, a
 * hand-edited one): it is the only way in, so a save can never crash the game. It must be a stable function (declared
 * at the top of a file), as the save is read again only when what is kept changes. The setter takes the whole next
 * save, or a function of the one before; a save that is refused (too heavy) leaves the one before in place and
 * answers `false`.
 *
 * Keep a save small and plain: numbers, words, lists and objects of them; ids instead of whole things; never a
 * child's name or anything typed by the child.
 */
export function useGameSave<T extends object>(gameId: string, read: (raw: unknown) => T): readonly [T, (next: T | ((prev: T) => T)) => boolean] {
  const raw = useGamification((d) => selectSave(d, gameId));
  const save = useMemo(() => read(raw), [raw, read]);
  const set = useCallback((next: T | ((prev: T) => T)) => {
    const kept = selectSave(useGamificationStore.getState().data, gameId);
    const prev = read(kept);
    // (what a newer version of the game keeps in it and this one does not know stays, D-279)
    return gamificationActions().saveGame(gameId, keepRest(kept, JSON.parse(JSON.stringify(prev)), typeof next === 'function' ? next(prev) : next));
  }, [gameId, read]);
  return [save, set] as const;
}

/** The save as it is kept now, outside React (an engine's bot, a test): read through the game's own `read`. */
export const readGameSave = <T extends object>(gameId: string, read: (raw: unknown) => T): T => read(selectSave(useGamificationStore.getState().data, gameId));
