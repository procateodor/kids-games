import { z } from 'zod';

/**
 * Stable error codes shared by the API and the web app (doc 15 §6, doc 16 §4.2). The API answers every failure with
 * `application/problem+json` carrying one of these; the web maps the code to a message in both languages and never shows
 * `title` or `detail`, which are English for developers. Doc 16 §4.2's full list was in the part of the blueprint this
 * work did not receive (DECISIONS.md D-066): these are the codes doc 16 §1 names, plus the three Phase 13 needs. A module
 * adds its codes here.
 */
export const ERROR_CODES = [
  'validation.failed',      // 400: a body, query or parameter failed its schema (unknown keys included)
  'auth.required',          // 401: no session where one is needed (Phase 14)
  'auth.unverified',        // 403: the e-mail address is not verified yet (sync, checkout, account changes; doc 17 §3)
  'auth.forbidden',         // 403: signed in, but this actor may not do this (staff routes, another user's data)
  'auth.second_factor_required', // 403: a staff account without a second factor (doc 17 §4)
  'auth.locked',            // 429: too many wrong passwords for one account; with Retry-After (doc 17 §10)
  'origin.refused',         // 403: a write from another origin (doc 21 §2.3)
  'not_found',              // 404: unknown /api path or resource; also another teacher's class, so its existence is not revealed
  'capability.required',    // 403: the account's plan does not include this (more than one class, doc 18 §1)
  'limit.reached',          // 409: a fixed limit, not a plan's (child profiles per adult, Phase 16)
  'privacy.school_owner',   // 409: deletion asked by the only owner of a school that has other members (Phase 19)
  'privacy.subscription_live', // 409: deletion asked while a paid subscription still renews (Phase 19)
  'request.too_large',      // 413: body over the route's limit (doc 16 §1.5)
  'request.unsupported_type', // 415: a write that is not application/json (doc 21 §2.3)
  'client.outdated',        // 426: X-Client-Version older than MIN_CLIENT_VERSION (doc 16 §4.8)
  'rate.limited',           // 429: with Retry-After (doc 21 §2.4)
  'internal',               // 500: anything that is not an AppError; logged with its stack
  'service.unavailable',    // 503: maintenance switch, with Retry-After: 600 (doc 16 §3.2)
] as const;
export type ErrorCode = (typeof ERROR_CODES)[number];
export const errorCode = z.enum(ERROR_CODES);

/** One field problem of `validation.failed`: where and which rule, never the rejected value. */
export const fieldIssue = z.strictObject({ path: z.array(z.union([z.string(), z.number()])), code: z.string() });

/** RFC 9457 problem details with our `code` and the request id. */
export const problemDetails = z.object({
  type: z.string(),
  title: z.string(),
  status: z.number().int(),
  code: errorCode,
  requestId: z.string().optional(),
  detail: z.string().optional(),
  issues: z.array(fieldIssue).optional(),
  retryAfter: z.number().int().optional(),
});
export type ProblemDetails = z.infer<typeof problemDetails>;

/** HTTP status of each code, used by the API's `problem()` helper. */
export const STATUS_OF: Record<ErrorCode, number> = {
  'validation.failed': 400, 'auth.required': 401, 'auth.unverified': 403, 'auth.forbidden': 403,
  'auth.second_factor_required': 403, 'auth.locked': 429, 'origin.refused': 403, not_found: 404, 'capability.required': 403, 'limit.reached': 409, 'privacy.school_owner': 409, 'privacy.subscription_live': 409, 'request.too_large': 413,
  'request.unsupported_type': 415, 'client.outdated': 426, 'rate.limited': 429, internal: 500, 'service.unavailable': 503,
};
