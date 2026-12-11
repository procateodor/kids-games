import { z } from 'zod';
import { CAPABILITIES, PLAN_IDS } from './plans';

/** Where a capability comes from (doc 18 §2): the free plan, a trial, an adult's own plan, a school's licence, staff. */
export const GRANT_SOURCES = ['trial', 'plan', 'licence', 'staff'] as const;
export type GrantSource = (typeof GRANT_SOURCES)[number];

export const entitlementSource = z.strictObject({
  source: z.enum(GRANT_SOURCES), plan: z.enum(PLAN_IDS), endsAt: z.iso.datetime().nullable(),
  /** The school, for a licence. */
  orgName: z.string().nullable(),
});

/** `GET /api/v1/me/entitlements` (doc 18 §2, §5). The token is what the app keeps for offline use. */
export const entitlementsResponse = z.strictObject({
  plan: z.enum(PLAN_IDS),
  capabilities: z.array(z.enum(CAPABILITIES)),
  sources: z.array(entitlementSource),
  trial: z.strictObject({ available: z.boolean(), endsAt: z.iso.datetime().nullable() }),
  token: z.string(),
  expiresAt: z.iso.datetime(),
});
export type EntitlementsResponse = z.infer<typeof entitlementsResponse>;

/** The token's claims (a JWT signed with ES256; the key set is at `GET /api/v1/entitlements/keys`). */
export const entitlementClaims = z.object({
  sub: z.string(), cap: z.array(z.enum(CAPABILITIES)), plan: z.enum(PLAN_IDS), iat: z.number(), exp: z.number(),
});
export type EntitlementClaims = z.infer<typeof entitlementClaims>;

/** One public key of the key set (EC P-256). */
export const publicJwk = z.object({ kty: z.literal('EC'), crv: z.literal('P-256'), x: z.string(), y: z.string(), kid: z.string(), alg: z.literal('ES256').optional(), use: z.literal('sig').optional() });
export const keySet = z.strictObject({ keys: z.array(publicJwk) });
export type KeySet = z.infer<typeof keySet>;

/** `GET /api/v1/content/manifest` (doc 18 §6): the plus levels, each with a hash, for the offline pack. */
export const contentManifest = z.strictObject({
  version: z.string(),
  levels: z.array(z.strictObject({ gameId: z.string(), levelId: z.string(), hash: z.string(), bytes: z.number().int().nonnegative() })),
});
export type ContentManifest = z.infer<typeof contentManifest>;
