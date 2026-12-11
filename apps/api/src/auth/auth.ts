import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { haveIBeenPwned, magicLink, organization, twoFactor } from 'better-auth/plugins';
import { createAccessControl } from 'better-auth/plugins/access';
import { adminAc, defaultStatements, memberAc, ownerAc } from 'better-auth/plugins/organization/access';
import type { EmailMessage, Locale } from '@poiana/emails';
import type { Env } from '../config';
import type { Db } from '../db/client';
import * as schema from '../db/schema';
import { newId } from '../lib/ids';

/** Hands a message to the e-mail queue (src/email/send.ts); the library never talks to SMTP itself. */
export interface Mailer {
  send(m: { to: string; userId: string | null; locale: Locale; message: EmailMessage }): Promise<void>;
}

export const SESSION_DAYS = 30;
export const VERIFY_HOURS = 24;
export const MAGIC_LINK_MINUTES = 10;
export const RESET_MINUTES = 60;
/** The address our handler sets from the socket and the trusted proxy hops (lib/security.ts `clientIp`); a client's own value is replaced. */
export const CLIENT_IP_HEADER = 'x-poiana-client-ip';

/** Schools (doc 17 §5, D-078): three roles. An owner and an admin manage members and classes; a teacher teaches. */
const ac = createAccessControl(defaultStatements);
export const ORG_ROLES = {
  owner: ac.newRole(ownerAc.statements),
  admin: ac.newRole(adminAc.statements),
  teacher: ac.newRole(memberAc.statements),
};
export type OrgRole = keyof typeof ORG_ROLES;
export const INVITATION_DAYS = 7;
export const ORGS_PER_USER = 3;
export const MEMBERS_PER_ORG = 200;

const localeOf = (u: object): Locale => ('locale' in u && u.locale === 'en' ? 'en' : 'ro');

/**
 * The authentication library (doc 17 §2; the configuration printed there was not in the plan received, D-070).
 * Adults only: e-mail and password with verification required, magic link (existing accounts only), Google when
 * configured, an optional second factor (required for staff by `requireStaff`), a breached-password check.
 * Sessions live in our database; the cookie is host-only, HttpOnly, Secure outside local and test, SameSite=Lax,
 * named `__Secure-poiana.session_token` (doc 15 §1).
 */
/**
 * `onPasswordReset` runs after a successful reset with the account's address: the app clears the account's sign-in
 * lockout there, since the lockout message tells the person to reset their password (doc 17 §3, D-070).
 */
export function createAuth(o: { env: Env; db: Db; mailer: Mailer; onPasswordReset?: (email: string) => Promise<void> }) {
  const { env } = o;
  const secure = env.APP_ENV === 'staging' || env.APP_ENV === 'production';
  const google = env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
    ? { google: { clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET, prompt: 'select_account' as const } }
    : undefined;

  return betterAuth({
    appName: 'Poiana',
    baseURL: env.APP_ORIGIN,
    basePath: '/api/auth',
    secret: env.AUTH_SECRET,
    trustedOrigins: [env.APP_ORIGIN],
    telemetry: { enabled: false },                    // no request leaves for the library's own statistics
    database: drizzleAdapter(o.db, { provider: 'pg', schema }),
    user: {
      additionalFields: {
        locale: { type: 'string', required: false, defaultValue: 'ro', input: true },
        staff: { type: 'boolean', required: false, defaultValue: false, input: false },
      },
    },
    session: {
      expiresIn: SESSION_DAYS * 86_400,
      updateAge: 86_400,
      freshAge: 15 * 60,                              // deleting, changing the e-mail or the second factor needs a recent sign-in
    },
    account: { accountLinking: { enabled: true, trustedProviders: ['google'] } },
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: true,
      autoSignIn: false,
      minPasswordLength: 10,
      maxPasswordLength: 128,
      revokeSessionsOnPasswordReset: true,
      resetPasswordTokenExpiresIn: RESET_MINUTES * 60,
      sendResetPassword: async ({ user, url }) => {
        await o.mailer.send({ to: user.email, userId: user.id, locale: localeOf(user), message: { template: 'reset', data: { url, minutes: RESET_MINUTES } } });
      },
      onPasswordReset: async ({ user }) => {
        await o.onPasswordReset?.(user.email);
        await o.mailer.send({ to: user.email, userId: user.id, locale: localeOf(user), message: { template: 'password-changed', data: { date: new Date() } } });
      },
    },
    emailVerification: {
      sendOnSignUp: true,
      sendOnSignIn: true,
      autoSignInAfterVerification: true,
      expiresIn: VERIFY_HOURS * 3600,
      sendVerificationEmail: async ({ user, url }) => {
        await o.mailer.send({ to: user.email, userId: user.id, locale: localeOf(user), message: { template: 'verify', data: { url, hours: VERIFY_HOURS } } });
      },
    },
    ...(google ? { socialProviders: google } : {}),
    rateLimit: {
      enabled: env.RATE_LIMIT_ENABLED,
      storage: 'database',
      modelName: 'authRateLimit',
      window: 60,
      max: 60,
      // Per network (/24, /48), placeholders for doc 17 §2 and doc 21 §2 (D-070). A school signs in from one address,
      // so these only stop spraying; five wrong passwords for one account are counted per account (auth/routes.ts).
      // Sign-in allows 300 per network in 15 minutes: the load check's single school (60 classes behind one address,
      // doc 14 §8.4) must never meet a 429, retries and a second device included (D-096).
      customRules: {
        '/sign-in/email': { window: 900, max: 300 },
        '/sign-up/email': { window: 3600, max: 10 },
        '/sign-in/magic-link': { window: 900, max: 3 },
        '/request-password-reset': { window: 900, max: 3 },
        '/send-verification-email': { window: 900, max: 3 },
        '/two-factor/verify-totp': { window: 900, max: 5 },
        '/two-factor/verify-backup-code': { window: 900, max: 5 },
      },
    },
    advanced: {
      cookiePrefix: 'poiana',
      useSecureCookies: secure,
      defaultCookieAttributes: { sameSite: 'lax', httpOnly: true, secure },
      ipAddress: { ipAddressHeaders: [CLIENT_IP_HEADER] },
      database: { generateId: () => newId() },
    },
    // Library endpoints that must not exist over HTTP in this product (doc 17 §2.6, verbatim list). Server-side calls
    // through auth.api.* still work. The organization ones would hand every member the addresses of colleagues that
    // GET /api/v1/orgs/:orgId hides from teachers (DECISIONS.md D-099).
    disabledPaths: [
      '/device/token', '/device/approve',
      '/admin/list-users', '/admin/get-user', '/admin/ban-user', '/admin/unban-user', '/admin/list-user-sessions',
      '/admin/revoke-user-session', '/admin/revoke-user-sessions', '/admin/has-permission', '/admin/impersonate-user',
      '/admin/stop-impersonating', '/admin/create-user', '/admin/set-user-password', '/admin/set-role', '/admin/update-user',
      '/admin/remove-user',
      '/organization/delete', '/organization/list-members', '/organization/get-full-organization', '/organization/update',
      '/two-factor/send-otp', '/two-factor/verify-otp',
    ],
    plugins: [
      magicLink({
        expiresIn: MAGIC_LINK_MINUTES * 60,
        disableSignUp: true,                          // a magic link signs in; accounts are created with the form and its consents
        sendMagicLink: async ({ email, url }) => {
          const user = await o.db.query.user.findFirst({ where: (u, { eq }) => eq(u.email, email.toLowerCase()) });
          if (!user) return;                          // nothing to say to a stranger, and nothing is sent
          await o.mailer.send({ to: email, userId: user.id, locale: localeOf(user), message: { template: 'magic-link', data: { url, minutes: MAGIC_LINK_MINUTES } } });
        },
      }),
      twoFactor({ issuer: 'Poiana', skipVerificationOnEnable: false }),
      organization({
        ac,
        roles: ORG_ROLES,
        creatorRole: 'owner',
        // Only a verified adult creates a school or is invited into one; invitations go to the address typed.
        allowUserToCreateOrganization: (u) => u.emailVerified === true,
        organizationLimit: ORGS_PER_USER,
        membershipLimit: MEMBERS_PER_ORG,
        invitationExpiresIn: INVITATION_DAYS * 86_400,
        cancelPendingInvitationsOnReInvite: true,
        requireEmailVerificationOnInvitation: true,
        sendInvitationEmail: async (d) => {
          const url = `${env.APP_ORIGIN}/cont/invitatie?id=${encodeURIComponent(d.id)}`;
          const existing = await o.db.query.user.findFirst({ where: (u, { eq }) => eq(u.email, d.email.toLowerCase()) });
          await o.mailer.send({
            to: d.email, userId: existing?.id ?? null, locale: existing ? localeOf(existing) : localeOf(d.inviter.user),
            message: { template: 'invitation', data: { url, school: d.organization.name, inviter: d.inviter.user.name, days: INVITATION_DAYS } },
          });
        },
      }),
      ...(env.AUTH_BREACHED_PASSWORD_CHECK ? [haveIBeenPwned()] : []),
    ],
  });
}
export type Auth = ReturnType<typeof createAuth>;
