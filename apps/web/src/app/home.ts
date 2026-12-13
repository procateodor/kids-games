/**
 * The router state the logo (the header's and the landing hero's) sends with its link to `/`: with it the landing is
 * shown even to a returning visitor, whom opening `/` by its address takes to the games (router.tsx, Landing).
 */
export const HOME_STATE = { home: true } as const;

/** Whether a location's state came from the logo's link. */
export const isHomeState = (state: unknown) => (state as { home?: unknown } | null)?.home === true;
