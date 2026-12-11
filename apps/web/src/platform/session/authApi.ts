import { problemDetails } from '@poiana/shared';
import { NetworkError } from '@/platform/api/client';

/**
 * The calls to the authentication library at /api/auth/* (doc 17 §2). Plain same-origin JSON requests: the library's
 * own browser client is not needed for these few endpoints, so it is not in the bundle (D-071).
 */
export type AuthFailure =
  | 'invalidCredentials' | 'unverified' | 'locked' | 'rateLimited' | 'breached' | 'weakPassword' | 'invalidToken'
  | 'invalidCode' | 'network' | 'outdated' | 'maintenance' | 'unknown';

export class AuthError extends Error {
  constructor(readonly failure: AuthFailure, readonly retryAfter?: number) { super(failure); }
}

/** The library's codes and ours, to the messages of `account:errors.*`. */
function failureOf(status: number, code: string | undefined): AuthFailure {
  switch (code) {
    case 'INVALID_EMAIL_OR_PASSWORD': case 'INVALID_PASSWORD': case 'CREDENTIAL_ACCOUNT_NOT_FOUND': return 'invalidCredentials';
    case 'EMAIL_NOT_VERIFIED': return 'unverified';
    case 'auth.locked': return 'locked';
    case 'rate.limited': return 'rateLimited';
    case 'PASSWORD_COMPROMISED': return 'breached';
    case 'PASSWORD_TOO_SHORT': case 'PASSWORD_TOO_LONG': return 'weakPassword';
    case 'INVALID_TOKEN': case 'TOKEN_EXPIRED': case 'EXPIRED_TOKEN': return 'invalidToken';
    case 'INVALID_CODE': case 'INVALID_TWO_FACTOR_COOKIE': case 'OTP_HAS_EXPIRED': return 'invalidCode';
    case 'client.outdated': return 'outdated';
    case 'service.unavailable': return 'maintenance';
  }
  if (status === 429) return 'rateLimited';
  if (status === 401) return 'invalidCredentials';
  return 'unknown';
}

export async function authCall<T = unknown>(path: string, body?: object, method: 'GET' | 'POST' = body ? 'POST' : 'GET'): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api/auth${path}`, {
      method, credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', 'X-Client-Version': __APP_RELEASE__ },
      body: method === 'POST' ? JSON.stringify(body ?? {}) : undefined,
    });
  } catch {
    throw new AuthError('network');
  }
  const data = await res.json().catch(() => null) as Record<string, unknown> | null;
  if (res.ok) return data as T;
  const ours = problemDetails.safeParse(data);
  const code = ours.success ? ours.data.code : typeof data?.code === 'string' ? data.code : undefined;
  if (!ours.success && !data && res.status >= 500) throw new AuthError('network');
  const retry = Number(res.headers.get('Retry-After') ?? res.headers.get('X-Retry-After'));
  throw new AuthError(failureOf(res.status, code), Number.isFinite(retry) && retry > 0 ? retry : undefined);
}

export const signUp = (b: { name: string; email: string; password: string; locale: 'ro' | 'en'; accept: { terms: true; privacy: true } }) =>
  authCall('/sign-up/email', { ...b, callbackURL: '/cont?verificat=1' });
export const signInPassword = (b: { email: string; password: string }) =>
  authCall<{ twoFactorRedirect?: boolean }>('/sign-in/email', { ...b, callbackURL: '/cont?verificat=1' });
export const verifyTotp = (code: string) => authCall('/two-factor/verify-totp', { code, trustDevice: false });
export const sendMagicLink = (email: string) => authCall('/sign-in/magic-link', { email, callbackURL: '/cont' });
export const resendVerification = (email: string) => authCall('/send-verification-email', { email, callbackURL: '/cont?verificat=1' });
export const requestReset = (email: string) => authCall('/request-password-reset', { email, redirectTo: '/cont/parola-noua' });
export const resetPassword = (token: string, newPassword: string) => authCall('/reset-password', { token, newPassword });
export const signOutServer = () => authCall('/sign-out', {});
export const googleStart = () => authCall<{ url?: string }>('/sign-in/social', { provider: 'google', callbackURL: '/cont' });

export interface ActiveSession { id: string; token: string; createdAt: string; userAgent?: string | null; current?: boolean }
export const listSessions = () => authCall<ActiveSession[]>('/list-sessions');
export const revokeSession = (token: string) => authCall('/revoke-session', { token });
export const revokeOtherSessions = () => authCall('/revoke-other-sessions', {});
export const currentSession = () => authCall<{ session: { token: string } } | null>('/get-session');
export const enableTwoFactor = (password: string) => authCall<{ totpURI: string; backupCodes: string[] }>('/two-factor/enable', { password });
export const disableTwoFactor = (password: string) => authCall('/two-factor/disable', { password });

export { NetworkError };
