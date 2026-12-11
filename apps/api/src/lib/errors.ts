import type { Context } from 'hono';
import { STATUS_OF, type ErrorCode, type ProblemDetails } from '@poiana/shared';

/** A failure the API means to report: the error handler turns it into problem details (doc 16 §4.2). */
export class AppError extends Error {
  constructor(readonly code: ErrorCode, readonly status: number = STATUS_OF[code], readonly extra: Partial<ProblemDetails> = {}) {
    super(code);
  }
}

/** English, for developers only; the web shows its own text for the code (doc 16 §1.4). */
const TITLES: Record<ErrorCode, string> = {
  'validation.failed': 'The request did not match its schema.',
  'auth.required': 'Sign-in required.',
  'auth.unverified': 'E-mail address not verified.',
  'auth.forbidden': 'Not allowed.',
  'auth.second_factor_required': 'A second factor is required for this account.',
  'auth.locked': 'Too many wrong passwords; try again later.',
  'capability.required': "The account's plan does not include this.",
  'limit.reached': 'A limit has been reached.',
  'privacy.school_owner': 'Transfer or close the school before deleting this account.',
  'privacy.subscription_live': 'Cancel the subscription before deleting this account.',
  'origin.refused': 'Cross-origin write refused.',
  not_found: 'Not found.',
  'request.too_large': 'Request body too large.',
  'request.unsupported_type': 'Writes must be application/json.',
  'client.outdated': 'Client version too old.',
  'rate.limited': 'Too many requests.',
  internal: 'Internal error.',
  'service.unavailable': 'Service temporarily unavailable.',
};

/** The one builder of error responses: `application/problem+json` with our `code` and the request id. */
export function problem(c: Context, code: ErrorCode, status: number = STATUS_OF[code], extra: Partial<ProblemDetails> = {}) {
  const body: ProblemDetails = { type: 'about:blank', title: TITLES[code], status, code, requestId: c.get('requestId') as string | undefined, ...extra };
  if (extra.retryAfter !== undefined) c.header('Retry-After', String(extra.retryAfter));
  return c.body(JSON.stringify(body), status as 400, { 'Content-Type': 'application/problem+json' });
}
