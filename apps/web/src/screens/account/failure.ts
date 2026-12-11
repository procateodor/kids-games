import type { ErrorCode } from '@poiana/shared';
import { ApiError, NetworkError } from '@/platform/api/client';
import { AuthError, type AuthFailure } from '@/platform/session/authApi';

/**
 * Every code of the API (doc 16 §4.2) to a message of `account:errors.*` (doc 22 §7). A `Record` over the codes, so a
 * new code does not compile until it has a message; the catalogue's types make that message exist in both languages.
 */
export const MESSAGE_OF: Record<ErrorCode, AuthFailure> = {
  'validation.failed': 'validation',
  'auth.required': 'signInRequired',
  'auth.unverified': 'unverified',
  'auth.forbidden': 'forbidden',
  'auth.second_factor_required': 'secondFactor',
  'auth.locked': 'locked',
  'origin.refused': 'originRefused',
  not_found: 'notFound',
  'capability.required': 'capability',
  'limit.reached': 'limitReached',
  'privacy.school_owner': 'schoolOwner',
  'privacy.subscription_live': 'subscriptionLive',
  'request.too_large': 'tooLarge',
  'request.unsupported_type': 'unsupportedType',
  'client.outdated': 'outdated',
  'rate.limited': 'rateLimited',
  internal: 'internal',
  'service.unavailable': 'maintenance',
};

/** Any failed call, from our API or the authentication library's, to a message of `account:errors.*` (doc 22 §7). */
export const failureOf = (e: unknown): AuthFailure =>
  e instanceof AuthError ? e.failure
    : e instanceof NetworkError ? 'network'
      : e instanceof ApiError ? MESSAGE_OF[e.code as ErrorCode] ?? 'unknown'
        : 'network';
