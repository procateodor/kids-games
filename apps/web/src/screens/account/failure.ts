import { ApiError, NetworkError } from '@/platform/api/client';
import { AuthError, type AuthFailure } from '@/platform/session/authApi';

/** Any failed call, from our API or the authentication library's, to a message of `account:errors.*` (doc 22 §7). */
export const failureOf = (e: unknown): AuthFailure =>
  e instanceof AuthError ? e.failure
    : e instanceof NetworkError ? 'network'
      : e instanceof ApiError
        ? e.code === 'rate.limited' ? 'rateLimited' : e.code === 'client.outdated' ? 'outdated' : e.code === 'service.unavailable' ? 'maintenance' : 'unknown'
        : 'network';
