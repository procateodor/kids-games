/**
 * The router state the logo (the header's and the landing hero's) sends with its link to `/`. Since D-118 `/` is always
 * the landing, so nothing depends on it any more; kept so the logo's link stays recognisable in tests and analytics-free
 * logs.
 */
export const HOME_STATE = { home: true } as const;

/** Whether a location's state came from the logo's link. */
export const isHomeState = (state: unknown) => (state as { home?: unknown } | null)?.home === true;
