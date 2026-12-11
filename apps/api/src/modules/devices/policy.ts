import { createHash, randomBytes, randomInt } from 'node:crypto';
import { DEVICE_IDLE_DAYS, PAIRING_ALPHABET, PAIRING_CODE_LENGTH, PAIRING_MINUTES } from '@poiana/shared';

/**
 * Board pairing (doc 17 §7, D-080): pure rules. The code is what a person reads; the secret is what proves the claim
 * comes from the board that asked; the device token is the board's session. Only hashes of secrets are stored.
 */
export const newCode = () => Array.from({ length: PAIRING_CODE_LENGTH }, () => PAIRING_ALPHABET[randomInt(PAIRING_ALPHABET.length)]).join('');
export const newSecret = () => randomBytes(32).toString('base64url');
export const hashSecret = (s: string) => createHash('sha256').update(s).digest('hex');

export const pairingExpiry = (now: Date) => new Date(now.getTime() + PAIRING_MINUTES * 60_000);
export const isExpired = (p: { expiresAt: Date }, now: Date) => p.expiresAt.getTime() <= now.getTime();

/** A device session lapses after this long unused (the job of doc 16 §7 revokes it). */
export const idleSince = (now: Date) => new Date(now.getTime() - DEVICE_IDLE_DAYS * 86_400_000);
/** `lastSeenAt` is written at most hourly, so a board's every request is not a database write. */
export const SEEN_EVERY_MS = 3_600_000;

/** The board's cookie: host-only, HttpOnly, SameSite=Lax, Secure outside local (as the adult session, doc 15 §1). */
export const deviceCookie = (secure: boolean) => (secure ? '__Secure-poiana.device' : 'poiana.device');
/** Browsers keep a cookie at most 400 days; the server's idle rule is what ends a session. */
export const COOKIE_MAX_AGE = 400 * 86_400;
