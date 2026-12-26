/*
 * Leaving a run is a step back, not a new page (D-262): it put the game's page on the trail a second time, so the phone's
 * own Back opened the level just left. A run begun from the game's page goes back to that page; one begun elsewhere (the hub,
 * a quest, an address) is replaced by it. What the page should show (the level left, or the pace) goes beside the trail,
 * for a step back carries nothing.
 */

/** How the game's page opens a run: the play screen then knows the page is right behind it. */
export const FROM_PAGE = { fromPage: true } as const;
export const cameFromPage = (state: unknown): boolean => (state as Partial<typeof FROM_PAGE> | null)?.fromPage === true;

export interface Left { endless?: string; level?: string }
let left: { page: string; what: Left } | null = null;
export const noteLeft = (page: string, what: Left) => { left = { page, what }; };
/** What was just left for this page; the page forgets it once it stands. */
export const leftFor = (page: string): Left | null => (left?.page === page ? left.what : null);
export const forgetLeft = () => { left = null; };
