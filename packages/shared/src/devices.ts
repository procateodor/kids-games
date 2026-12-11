import { z } from 'zod';

/**
 * Board pairing (doc 13 Phase 16, doc 17 §7): a board shows a code; an adult approves it on their phone for one of
 * their classes; the board claims a device session with a secret only it holds. That session may sync its class and
 * nothing more. Doc 17 §7 was not available: lengths and lifetimes are placeholders (D-080).
 */
/** No 0/O, 1/I/L: a code read across a classroom. 31^6 ≈ 887 million codes. */
export const PAIRING_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
export const PAIRING_CODE_LENGTH = 6;
export const PAIRING_MINUTES = 10;
export const DEVICE_IDLE_DAYS = 180;
export const DEVICE_NAME_MAX = 40;

export const pairingCode = z.string().trim().toUpperCase().regex(new RegExp(`^[${PAIRING_ALPHABET}]{${PAIRING_CODE_LENGTH}}$`));

/** `POST /devices/pairings` (no session): what the board shows and keeps. */
export const pairingStart = z.strictObject({ id: z.string(), code: z.string(), secret: z.string(), expiresAt: z.iso.datetime() });
export type PairingStart = z.infer<typeof pairingStart>;

/** `POST /devices/pairings/:id/claim` with the board's secret. */
export const pairingClaim = z.strictObject({ secret: z.string().min(20).max(100) });
export const deviceSelf = z.strictObject({ id: z.string(), classId: z.string(), className: z.string() });
export type DeviceSelf = z.infer<typeof deviceSelf>;
export const pairingStatus = z.discriminatedUnion('status', [
  z.strictObject({ status: z.literal('waiting') }),
  z.strictObject({ status: z.literal('paired'), device: deviceSelf }),
]);
export type PairingStatus = z.infer<typeof pairingStatus>;

/** `POST /devices` on the adult's phone: approve a code for a class. */
export const pairApprove = z.strictObject({
  code: pairingCode,
  classId: z.uuid(),
  name: z.string().trim().min(1).max(DEVICE_NAME_MAX).regex(/^[^<>{}\u0000-\u001f]*$/u),
});

export const deviceSummary = z.strictObject({
  id: z.string(), name: z.string(), classId: z.string(), className: z.string(),
  createdAt: z.iso.datetime(), lastSeenAt: z.iso.datetime(),
});
export type DeviceSummary = z.infer<typeof deviceSummary>;
export const devicesResponse = z.strictObject({ devices: z.array(deviceSummary) });
