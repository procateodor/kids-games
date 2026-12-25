import { fetchBootstrap, fetchMe } from '@/platform/api/client';
import { queryClient } from '@/platform/api/queryClient';
import { googleStart, requestReset, resendVerification, resetPassword, sendMagicLink, signInPassword, signUp, verifyTotp, type AuthFailure } from '@/platform/session/authApi';
import { getI18n } from '@/platform/i18n/init';
import { failureOf } from '@/screens/account/failure';
import { useSession } from '@/platform/session/sessionStore';
import { signOut } from '@/platform/session/signOut';
import { establish } from '@/platform/session/useMe';
import type { Accounts, Answer, Failure } from './types';

/**
 * The server's accounts behind the same calls: a thin coat over what the build with accounts has (platform/session), in
 * that build only. The session is a cookie this code cannot read; nothing typed is kept.
 */
const WHY: Partial<Record<AuthFailure, Failure>> = {
  invalidCredentials: 'credentials', unverified: 'unverified', locked: 'locked', rateLimited: 'busy', breached: 'known', weakPassword: 'short',
  invalidToken: 'stale', invalidCode: 'code', network: 'network', outdated: 'outdated', maintenance: 'maintenance',
};
const answer = async (call: () => Promise<Answer>): Promise<Answer> => {
  try { return await call(); } catch (e) {
    const failure = failureOf(e);
    // (what no way in is about by itself has its sentence in the catalogue of the account's pages)
    return WHY[failure] ? { step: 'no', why: WHY[failure] } : { step: 'no', why: 'unknown', says: getI18n().t(`account:errors.${failure}`) };
  }
};
const comeIn = async (): Promise<Answer> => { establish(await fetchMe()); return { step: 'in' }; };

export interface ServerAccounts extends Accounts { readonly kind: 'server' }

export const serverAccounts: ServerAccounts = {
  kind: 'server',
  asks: { name: true, consents: true, email: true },
  async ways() {
    const google = await queryClient.fetchQuery({ queryKey: ['system', 'bootstrap'], queryFn: fetchBootstrap, staleTime: 5 * 60_000 }).then((b) => b.auth.google, () => false);
    return google ? ['password', 'link', 'google'] : ['password', 'link'];
  },
  open() {
    const { profile } = useSession.getState();
    return profile && { trial: false, name: profile.name };
  },
  signUp: ({ address, password, name = '', accepted, locale }) => answer(async () => {
    if (!accepted) return { step: 'no', why: 'unknown' };
    await signUp({ name, email: address, password, locale, accept: { terms: true, privacy: true } });
    return { step: 'mail', to: address };
  }),
  signIn: ({ address, password }) => answer(async () => ((await signInPassword({ email: address, password }))?.twoFactorRedirect ? { step: 'code', from: 'app' } : comeIn())),
  begin: (way, to = '') => answer(async () => {
    if (way === 'link') { await sendMagicLink(to); return { step: 'mail', to }; }
    const { url } = way === 'google' ? await googleStart() : {};
    return url ? { step: 'away', url } : { step: 'no', why: 'unknown' };
  }),
  // (Google's way ends at /cont with the session's cookie already set: who is it?)
  back: () => fetchMe().then((me): Answer => { establish(me); return { step: 'in' }; }, () => ({ step: 'no', why: 'cancelled' })),
  code: (digits) => answer(async () => { await verifyTotp(digits); return comeIn(); }),
  // (the server ties Google to the account with the same confirmed address by itself)
  link: () => Promise.resolve({ step: 'no', why: 'unknown' }),
  renew: (password, token = '') => answer(async () => { await resetPassword(token, password); useSession.getState().clear(false); return { step: 'in' }; }),
  resend: (to) => resendVerification(to).then(() => undefined, () => undefined),
  forgot: (address) => answer(async () => { await requestReset(address); return { step: 'mail', to: address }; }),
  async signOut() { await signOut(); },
};
