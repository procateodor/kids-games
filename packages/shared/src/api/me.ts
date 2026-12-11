import { z } from 'zod';

/** `GET /api/v1/me` (doc 16 §4): the signed-in adult as the app shows them. Never the session or its token. */
export const meResponse = z.strictObject({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  emailVerified: z.boolean(),
  locale: z.enum(['ro', 'en']),
  twoFactorEnabled: z.boolean(),
  staff: z.boolean(),
  createdAt: z.iso.datetime(),
});
export type MeResponse = z.infer<typeof meResponse>;

/** Display names: what an adult calls themselves on their own screens, never shown to a class (doc 21 §2.6). */
export const displayName = z.string().trim().min(1).max(60).regex(/^[^<>{}\u0000-\u001f]*$/u);

/** `PATCH /api/v1/me`: unknown keys are refused (`validation.failed`). */
export const mePatch = z.strictObject({
  name: displayName.optional(),
  locale: z.enum(['ro', 'en']).optional(),
}).refine((v) => Object.keys(v).length > 0, { message: 'empty' });
export type MePatch = z.infer<typeof mePatch>;

/** Documents an adult accepts or acknowledges (doc 21 §4). Their text and versions belong to the product owner. */
export const CONSENT_DOCUMENTS = ['terms', 'privacy'] as const;
export const consentDocument = z.enum(CONSENT_DOCUMENTS);
export const consentRecord = z.strictObject({ document: consentDocument, version: z.string(), acceptedAt: z.iso.datetime() });
export const consentsResponse = z.strictObject({ consents: z.array(consentRecord) });
export type ConsentsResponse = z.infer<typeof consentsResponse>;
/** `POST /api/v1/me/consents`: accepts the current version of a document. */
export const consentAccept = z.strictObject({ document: consentDocument });
