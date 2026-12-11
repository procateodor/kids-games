import { ANONYMOUS, type Identity } from './actor';
import type { Auth } from './auth';

/** The session cookie → the actor (doc 16 §5.2), through the library; an expired or unknown session is anonymous. */
export function authIdentity(auth: Auth): Identity {
  return {
    async resolve(headers) {
      if (!headers.get('cookie')) return ANONYMOUS;
      const s = await auth.api.getSession({ headers });
      if (!s) return ANONYMOUS;
      const u = s.user as typeof s.user & { staff?: boolean | null; twoFactorEnabled?: boolean | null; locale?: string | null };
      return {
        kind: 'user', userId: u.id, sessionId: s.session.id, emailVerified: u.emailVerified, staff: u.staff === true,
        twoFactor: u.twoFactorEnabled === true, locale: u.locale === 'en' ? 'en' : 'ro', sessionCreatedAt: new Date(s.session.createdAt),
      };
    },
  };
}
