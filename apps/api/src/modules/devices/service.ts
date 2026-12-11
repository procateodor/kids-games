import { and, eq, gt, inArray, isNull, lt, or } from 'drizzle-orm';
import type { DeviceSelf, DeviceSummary, PairingStart, PairingStatus } from '@poiana/shared';
import type { Db } from '../../db/client';
import { device, devicePairing, member, schoolClass } from '../../db/schema';
import { AppError } from '../../lib/errors';
import { roleIn, usableClass } from '../classes/service';
import { hashSecret, idleSince, isExpired, newCode, newSecret, pairingExpiry, SEEN_EVERY_MS } from './policy';

type DeviceRow = typeof device.$inferSelect;

/** The board asks for a code. A code is unique among the pairings still open. */
export async function startPairing(db: Db, now: Date): Promise<PairingStart> {
  for (let i = 0; i < 5; i++) {
    const code = newCode();
    const open = await db.select({ id: devicePairing.id }).from(devicePairing)
      .where(and(eq(devicePairing.code, code), gt(devicePairing.expiresAt, now), isNull(devicePairing.claimedAt)));
    if (open.length) continue;
    const secret = newSecret();
    const [row] = await db.insert(devicePairing).values({ code, secretHash: hashSecret(secret), expiresAt: pairingExpiry(now) }).returning();
    return { id: row!.id, code, secret, expiresAt: row!.expiresAt.toISOString() };
  }
  throw new AppError('internal');
}

/**
 * The adult approves a code for a class they may use. A code that is unknown, expired, already approved or already
 * claimed is `not_found` alike, so nothing is learned by guessing.
 */
export async function approvePairing(db: Db, userId: string, o: { code: string; classId: string; name: string }, now: Date) {
  return db.transaction(async (tx) => {
    const cls = await usableClass(tx, { kind: 'user', userId }, o.classId);
    const [p] = await tx.select().from(devicePairing)
      .where(and(eq(devicePairing.code, o.code), isNull(devicePairing.deviceId), isNull(devicePairing.claimedAt), gt(devicePairing.expiresAt, now)))
      .for('update');
    if (!p) throw new AppError('not_found');
    const [d] = await tx.insert(device).values({ classId: cls.id, approvedBy: userId, name: o.name, lastSeenAt: now, createdAt: now }).returning();
    await tx.update(devicePairing).set({ deviceId: d!.id }).where(eq(devicePairing.id, p.id));
    return { device: d!, className: cls.name };
  });
}

/**
 * The board polls with its secret. Once approved it receives its device token, once: the pairing is then claimed.
 * A wrong secret, an expired or an already-claimed pairing are `not_found`.
 */
export async function claimPairing(db: Db, id: string, secret: string, now: Date): Promise<{ status: PairingStatus; token?: string }> {
  return db.transaction(async (tx) => {
    const [p] = await tx.select().from(devicePairing).where(eq(devicePairing.id, id)).for('update');
    if (!p || p.secretHash !== hashSecret(secret) || p.claimedAt) throw new AppError('not_found');
    if (!p.deviceId) {
      if (isExpired(p, now)) throw new AppError('not_found');
      return { status: { status: 'waiting' } };
    }
    const token = newSecret();
    const [d] = await tx.update(device).set({ tokenHash: hashSecret(token), lastSeenAt: now })
      .where(and(eq(device.id, p.deviceId), isNull(device.revokedAt))).returning();
    if (!d) throw new AppError('not_found');
    await tx.update(devicePairing).set({ claimedAt: now }).where(eq(devicePairing.id, p.id));
    const [cls] = await tx.select({ name: schoolClass.name }).from(schoolClass).where(eq(schoolClass.id, d.classId));
    return { status: { status: 'paired', device: { id: d.id, classId: d.classId, className: cls?.name ?? '' } }, token };
  });
}

/** The device session behind a cookie, or null: unknown, revoked, idle too long, or its class gone. */
export async function deviceForToken(db: Db, token: string, now: Date): Promise<DeviceRow | null> {
  const [d] = await db.select().from(device).where(eq(device.tokenHash, hashSecret(token)));
  if (!d || d.revokedAt || d.lastSeenAt < idleSince(now)) return null;
  if (now.getTime() - d.lastSeenAt.getTime() > SEEN_EVERY_MS) await db.update(device).set({ lastSeenAt: now }).where(eq(device.id, d.id));
  return d;
}

export async function deviceSelf(db: Db, deviceId: string): Promise<DeviceSelf> {
  const [d] = await db.select({ id: device.id, classId: device.classId, className: schoolClass.name })
    .from(device).innerJoin(schoolClass, eq(schoolClass.id, device.classId)).where(eq(device.id, deviceId));
  if (!d) throw new AppError('not_found');
  return d;
}

const summary = (d: DeviceRow & { className: string }): DeviceSummary => ({
  id: d.id, name: d.name, classId: d.classId, className: d.className, createdAt: d.createdAt.toISOString(), lastSeenAt: d.lastSeenAt.toISOString(),
});

/**
 * The devices an adult sees on „Dispozitive”: those they approved, and those of classes they manage (their own, and
 * their schools' as owner or admin). Revoked devices are not listed.
 */
export async function listDevices(db: Db, userId: string): Promise<DeviceSummary[]> {
  const managed = (await db.select({ orgId: member.organizationId }).from(member)
    .where(and(eq(member.userId, userId), inArray(member.role, ['owner', 'admin'])))).map((m) => m.orgId);
  const rows = await db.select({ d: device, className: schoolClass.name }).from(device)
    .innerJoin(schoolClass, eq(schoolClass.id, device.classId))
    .where(and(isNull(device.revokedAt), or(
      eq(device.approvedBy, userId), eq(schoolClass.ownerId, userId), managed.length ? inArray(schoolClass.orgId, managed) : undefined,
    )))
    .orderBy(device.createdAt);
  return rows.map((r) => summary({ ...r.d, className: r.className }));
}

/** Revoking takes effect at the board's next request. Allowed to whoever sees the device in their list. */
export async function revokeDevice(db: Db, userId: string, id: string, now: Date): Promise<void> {
  const [row] = await db.select({ d: device, ownerId: schoolClass.ownerId, orgId: schoolClass.orgId }).from(device)
    .innerJoin(schoolClass, eq(schoolClass.id, device.classId)).where(and(eq(device.id, id), isNull(device.revokedAt)));
  if (!row) throw new AppError('not_found');
  const role = await roleIn(db, userId, row.orgId);
  const allowed = row.d.approvedBy === userId || row.ownerId === userId || role === 'owner' || role === 'admin';
  if (!allowed) throw new AppError('not_found');
  await db.update(device).set({ revokedAt: now, tokenHash: null }).where(eq(device.id, id));
}

/** The board unpairs itself (doc 17 §8.4). */
export async function unpairSelf(db: Db, deviceId: string, now: Date): Promise<void> {
  await db.update(device).set({ revokedAt: now, tokenHash: null }).where(eq(device.id, deviceId));
}

/** The job of doc 16 §7: device sessions unused for 180 days end; old pairings are deleted. */
export async function expireDevices(db: Db, now: Date): Promise<{ devices: number; pairings: number }> {
  const gone = await db.update(device).set({ revokedAt: now, tokenHash: null })
    .where(and(isNull(device.revokedAt), lt(device.lastSeenAt, idleSince(now)))).returning({ id: device.id });
  const old = await db.delete(devicePairing).where(lt(devicePairing.expiresAt, new Date(now.getTime() - 86_400_000))).returning({ id: devicePairing.id });
  return { devices: gone.length, pairings: old.length };
}
