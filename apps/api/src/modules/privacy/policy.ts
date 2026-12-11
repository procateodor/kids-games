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
