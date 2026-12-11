import { createLocalJWKSet, jwtVerify } from 'jose';
import { ENTITLEMENT_AUDIENCE, ENTITLEMENT_ISSUER, entitlementClaims, type KeySet } from '@poiana/shared';
import type { StoredEntitlements } from './store';

/**
 * Checks a statement in the browser (doc 18 §5) against the key set fetched with it: signature, issuer, audience and
 * expiry. Loaded only by the platform build's background modules, so `jose` is never on the games' path.
 */
export async function verifyToken(token: string, keys: KeySet, now = new Date()): Promise<StoredEntitlements['claims'] | null> {
  try {
    const { payload } = await jwtVerify(token, createLocalJWKSet(keys), { issuer: ENTITLEMENT_ISSUER, audience: ENTITLEMENT_AUDIENCE, algorithms: ['ES256'], currentDate: now });
    const c = entitlementClaims.parse(payload);
    return { cap: c.cap, plan: c.plan, exp: c.exp * 1000, sub: c.sub };
  } catch {
    return null;
  }
}
