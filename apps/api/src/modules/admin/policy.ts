/**
 * The back office's rules (doc 22 §10, Phase 19). Who may enter is decided by `requireStaff` (auth/guards.ts): staff
 * with a second factor; everyone else, a paired board included, is answered 404. What staff see is decided here.
 */

/** A search text as a `LIKE` pattern that matches it anywhere, with the pattern's own characters escaped. */
export const likePattern = (q: string) => `%${q.trim().replace(/[%_\\]/g, '\\$&')}%`;

/** A search needs at least this many characters, so staff look for someone rather than list everyone. */
export const MIN_SEARCH = 2;
