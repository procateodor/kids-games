/** Where the keyboard's (and a gamepad's) focus may go inside a panel. */
const STOPS = 'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';

/** The things of a panel that take the focus, in order, without what is hidden or inert. */
export const focusStops = (panel: Element): HTMLElement[] =>
  [...panel.querySelectorAll<HTMLElement>(STOPS)].filter((el) => !el.closest('[inert]') && (el.checkVisibility?.() ?? true));

/** The panel on top of the page, if one is open: a game's own, or a window of the app over it (a camp, a shop). */
export const topPanel = (): Element | null => {
  const all = document.querySelectorAll('[role="dialog"], [role="alertdialog"]');
  return all[all.length - 1] ?? null;
};
