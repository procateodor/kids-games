import { create } from 'zustand';

/**
 * Gems won but still on their way: from the moment a chest is opened until its gems land on the counter. The counter had
 * its new number, with a „+19” over it, before the chest's lid was up, and nothing changed as the gems came down on it (D-276).
 * Only what the counter shows waits; the gems are the child's from the first moment.
 */
export const useHeldGems = create<{ held: number }>(() => ({ held: 0 }));
/** Holds back `gems` more, or lets go of so many (below nought): each chest lets go of its own, so one still in the air does not free the next one's. */
export const holdGems = (gems: number): void => useHeldGems.setState((s) => ({ held: Math.max(0, s.held + gems) }));
