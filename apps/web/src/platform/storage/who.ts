/**
 * Whose record this page reads and writes. Several children may share one tablet, each with a record of their own, under
 * keys of their own. The first child keeps the very keys there always were: what is on the device stays theirs, and an
 * older version of the app still finds it.
 *
 * Read once, as the page loads: a page belongs to one child for its whole life. Another child's turn is one write of
 * `poiana.who.v1` and a new page (family.ts), so no store, no game and no variable can carry over from one to the other.
 */
export const WHO_KEY = 'poiana.who.v1';

const stored = (): { now?: unknown; kids?: unknown[]; gone?: unknown; at?: unknown } => {
  try { return JSON.parse(localStorage.getItem(WHO_KEY)!) ?? {}; } catch { return {}; }
};
const idOf = (now: unknown): string => (typeof now === 'string' && /^[\w-]*$/.test(now) ? now : '');

/** The child who plays on this page: `''` is the first one, and the only one until a grown-up adds another. */
export const who = idOf(stored().now);

/** Where a child's record of this name is kept: `keyOf('poiana.avatar.v1')` for the one who plays here. */
export const keyOf = (key: string, child = who): string => (child ? `${key}@${child}` : key);

/** When somebody was last seen at the games here (turn.ts); kept only where several children play. */
export const lastHere = (): unknown => stored().at;

/** Whether more than one child plays on this device (asked each time: a grown-up may have just added one). */
export const several = (): boolean => (stored().kids?.length ?? 0) > 1;

/**
 * Whether another child was chosen on the device since this page was loaded (in another tab). Only one who is in the list:
 * then the page loaded in this one's place is theirs, and a list nobody can read right leads nowhere for ever.
 */
export const elsewhere = (): boolean => {
  const { now, kids, gone } = stored();
  return now !== who && idOf(now) === now && Array.isArray(kids) && kids.some((k) => (k as { id?: unknown } | null)?.id === now) && !(Array.isArray(gone) && gone.includes(now));
};
