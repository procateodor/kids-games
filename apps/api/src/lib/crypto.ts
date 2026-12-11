import { randomUUID } from 'node:crypto';
import { exportJWK, generateKeyPair, importJWK, jwtVerify, SignJWT, type CryptoKey, type JWK, type JWTPayload } from 'jose';
import { ENTITLEMENT_AUDIENCE, ENTITLEMENT_ISSUER, publicJwk, type KeySet } from '@poiana/shared';

/**
 * The entitlement signing key (doc 18 §5, doc 21 §3). The private key comes from `ENTITLEMENT_SIGNING_KEY` (an EC
 * P-256 JWK with `kid`), held by the host as a secret and never logged; staging and production refuse to start
 * without it (config.ts). Locally and in tests a key is made for the life of the process. The key set publishes the
 * current public key and those still accepted after a rotation.
 */
export interface Signer {
  kid: string;
  sign(claims: JWTPayload & { sub: string }, expiresAt: Date, now: Date): Promise<string>;
  verify(token: string, now: Date): Promise<JWTPayload>;
  keySet(): KeySet;
}

const ALG = 'ES256';
const publicPart = (jwk: JWK): JWK => ({ kty: jwk.kty, crv: jwk.crv, x: jwk.x, y: jwk.y, kid: jwk.kid, alg: ALG, use: 'sig' });

export class KeyError extends Error {}

export async function createSigner(o: { privateJwk?: string; previous?: string }): Promise<Signer> {
  let jwk: JWK;
  if (o.privateJwk) {
    try { jwk = JSON.parse(o.privateJwk) as JWK; } catch { throw new KeyError('ENTITLEMENT_SIGNING_KEY is not JSON'); }
    if (jwk.kty !== 'EC' || jwk.crv !== 'P-256' || !jwk.d || !jwk.kid) throw new KeyError('ENTITLEMENT_SIGNING_KEY must be an EC P-256 private JWK with a kid');
  } else {
    const pair = await generateKeyPair(ALG, { extractable: true });
    jwk = { ...(await exportJWK(pair.privateKey)), kid: `local-${randomUUID()}` };
  }
  const kid = jwk.kid!;
  const privateKey = await importJWK(jwk, ALG) as CryptoKey;
  const current = publicPart(jwk);
  let previous: JWK[] = [];
  if (o.previous) {
    try { previous = (JSON.parse(o.previous) as unknown[]).map((k) => publicJwk.parse(k) as JWK); } catch { throw new KeyError('ENTITLEMENT_PREVIOUS_KEYS must be a JSON array of public JWKs'); }
  }
  const all = [current, ...previous.map(publicPart)];
  const verifiers = new Map<string, CryptoKey>();
  for (const k of all) verifiers.set(k.kid!, await importJWK(k, ALG) as CryptoKey);

  return {
    kid,
    async sign(claims, expiresAt, now) {
      return new SignJWT(claims).setProtectedHeader({ alg: ALG, kid, typ: 'JWT' }).setIssuer(ENTITLEMENT_ISSUER).setAudience(ENTITLEMENT_AUDIENCE)
        .setIssuedAt(Math.floor(now.getTime() / 1000)).setExpirationTime(Math.floor(expiresAt.getTime() / 1000)).sign(privateKey);
    },
    async verify(token, now) {
      const { payload } = await jwtVerify(token, async (header) => {
        const key = header.kid ? verifiers.get(header.kid) : undefined;
        if (!key) throw new KeyError('unknown key');
        return key;
      }, { issuer: ENTITLEMENT_ISSUER, audience: ENTITLEMENT_AUDIENCE, algorithms: [ALG], currentDate: now });
      return payload;
    },
    keySet: () => ({ keys: all.map((k) => publicJwk.parse(k)) }),
  };
}
