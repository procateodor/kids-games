import { useSettings } from '@/platform/settings/settingsStore';
import { elsewhere, lastHere, several } from './who';

/**
 * Whose turn is it? Where several children share the device, the games open on „Cine se joacă?” when nobody has been here
 * for a while, so the stars of one never go to the one who played last. Asked of the device each time and not remembered
 * by the page: two tabs, a reload and an update of the app all get the same answer.
 *
 * Half an hour: longer than a snack, a quarrel over the tablet or a lost connection, after which the same child goes on;
 * shorter than a meal or a walk, after which it is often another's turn. A question too many costs one press, one too few
 * costs a child their stars. A night is always longer, so the first opening of a day needs no rule of its own (nor a
 * calendar: a game that goes on past midnight is still the same visit).
 */
export const AWAY_MS = 30 * 60_000;

/** For a device with no room for the mark: at least this page knows that it was answered. */
let known: number | undefined;
export const answered = (): void => { known = Date.now(); };
/** The answer there was is not one any more: a child has been added. */
export const unanswered = (): void => { known = undefined; };

// (either way round: a clock set back leaves a mark in the future, and that says nothing either)
const recent = (at: unknown) => typeof at === 'number' && Math.abs(Date.now() - at) < AWAY_MS;

/** Whether the games are to ask first who plays. Never with one child, never in class mode. */
export const asks = (): boolean => several() && !useSettings.getState().classroomMode && !recent(known) && !recent(lastHere());

/** Whether this page may be the wrong child's: nobody has been here for a while, or another tab has chosen another child. */
export const unsure = (): boolean => elsewhere() || asks();

/** The pages that belong to a child: the games' own, and the games. */
const CHILDS = /^\/(jocuri|joaca)(\/|$)/;
const ASK = 'spre';
/** The address of a page inside the app: without the sub-path the app may be served under. */
export const inApp = (pathname: string): string => pathname.slice(import.meta.env.BASE_URL.length - 1);
export const isChilds = (path: string): boolean => CHILDS.test(path);
/** „Cine se joacă?”, and then on to this page of the games. */
export const askFor = (path: string): string => `/cine/?${new URLSearchParams({ [ASK]: path })}`;
/** The page asked for, out of the address of „Cine se joacă?”; nothing but a page of the games counts, read as the browser would (`/jocuri/../cont` is not one). */
export function wanted(search: string): string | null {
  const to = new URLSearchParams(search).get(ASK);
  if (!to) return null;
  try {
    const { origin, pathname, search: more } = new URL(to, location.origin);
    return origin === location.origin && isChilds(pathname) ? pathname + more : null;
  } catch { return null; }
}
