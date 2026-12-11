import type { CONSENT_DOCUMENTS } from '@poiana/shared';
import type { Env } from '../../config';

export type ConsentDocument = (typeof CONSENT_DOCUMENTS)[number];

/**
 * The versions in force of the documents an adult accepts (doc 21 §4). Set per environment once the texts exist;
 * until then 'unset', so a later acceptance of the real text is recorded as new (D-070).
 */
export const currentVersions = (env: Pick<Env, 'LEGAL_TERMS_VERSION' | 'LEGAL_PRIVACY_VERSION'>): Record<ConsentDocument, string> => ({
  terms: env.LEGAL_TERMS_VERSION ?? 'unset',
  privacy: env.LEGAL_PRIVACY_VERSION ?? 'unset',
});

/** An acceptance is recorded only when it is of a version the adult has not accepted yet: the record is append-only. */
export const needsRecord = (latestAccepted: string | undefined, inForce: string) => latestAccepted !== inForce;

/**
 * Retention (doc 13 Phase 19 task 4, doc 21 §4): how long each kind of row is kept once it no longer serves its
 * purpose, in days. Doc 21 was not received: every period is a placeholder for the specialist (DECISIONS.md D-092).
 * Rows without a period here live as long as the account or class they belong to, and go with it.
 */
export const RETENTION_DAYS = {
  /** Sessions and one-time tokens: from their expiry. */
  expiredSessions: 0,
  expiredVerifications: 0,
  /** Pairing codes: from their expiry. */
  pairings: 1,
  /** The authentication library's per-network counters: from the last request. */
  authRateLimits: 1,
  /** Revoked boards: from revocation. */
  revokedDevices: 90,
  /** The e-mail log (template, status, a keyed hash of the address): from creation. */
  emailLog: 90,
  /** The provider's event ids: from processing. */
  webhookEvents: 90,
  /** Reminders sent: from sending. */
  reminders: 400,
  /** Accounts whose address was never confirmed: from creation. */
  unverifiedAccounts: 30,
  /** Handled school requests (licensed or declined): from the last change. */
  schoolRequests: 730,
  /** The staff audit log: from the action. */
  auditLog: 730,
  /** Finished export and deletion requests (the record that they happened): from completion. */
  privacyRequests: 1095,
} as const;

export const daysBefore = (now: Date, days: number) => new Date(now.getTime() - days * 86_400_000);
