import { problemDetails } from '@poiana/shared';
import { NetworkError } from '@/platform/api/client';

/**
 * The calls to the authentication library at /api/auth/* (doc 17 §2). Plain same-origin JSON requests: the library's
 * own browser client is not needed for these few endpoints, so it is not in the bundle (D-071).
 */
export type AuthFailure =
  | 'invalidCredentials' | 'unverified' | 'locked' | 'rateLimited' | 'breached' | 'weakPassword' | 'invalidToken'
  | 'invalidCode' | 'network' | 'outdated' | 'maintenance' | 'unknown'
  // Phase 19: one message for each of the API's other codes (doc 16 §4.2), so none falls back to „unknown”.
  | 'validation' | 'signInRequired' | 'forbidden' | 'secondFactor' | 'originRefused' | 'notFound' | 'capability' | 'limitReached'
  | 'schoolOwner' | 'subscriptionLive' | 'tooLarge' | 'unsupportedType' | 'internal';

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

// Schools (doc 17 §5, Phase 16): created and managed through the library's organization endpoints; read through `/orgs`.
const slugOf = () => `scoala-${crypto.randomUUID().slice(0, 8)}`;
export const createSchool = (name: string) => authCall<{ id: string }>('/organization/create', { name, slug: slugOf() });
export const inviteMember = (organizationId: string, email: string, role: 'admin' | 'teacher') =>
  authCall('/organization/invite-member', { organizationId, email, role });
export const cancelInvitation = (invitationId: string) => authCall('/organization/cancel-invitation', { invitationId });
export const removeMember = (organizationId: string, memberIdOrEmail: string) => authCall('/organization/remove-member', { organizationId, memberIdOrEmail });
export const updateMemberRole = (organizationId: string, memberId: string, role: 'admin' | 'teacher') =>
  authCall('/organization/update-member-role', { organizationId, memberId, role });
export const leaveSchool = (organizationId: string) => authCall('/organization/leave', { organizationId });
export interface InvitationView { id: string; organizationId: string; organizationName: string; inviterEmail?: string; role: string; status: string; expiresAt: string }
export const getInvitation = (id: string) => authCall<InvitationView>(`/organization/get-invitation?id=${encodeURIComponent(id)}`);
export const acceptInvitation = (invitationId: string) => authCall('/organization/accept-invitation', { invitationId });
export const rejectInvitation = (invitationId: string) => authCall('/organization/reject-invitation', { invitationId });
