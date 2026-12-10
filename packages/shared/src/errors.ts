/** Stable error codes shared by the API and the web app (doc 16 §4.2). Filled from Phase 13 on. */
export const ERROR_CODES = [] as const;
export type ErrorCode = (typeof ERROR_CODES)[number];
