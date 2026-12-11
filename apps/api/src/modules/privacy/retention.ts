import { and, eq, inArray, isNotNull, lt } from 'drizzle-orm';
import type { Db } from '../../db/client';
import { authRateLimit, session, user, verification } from '../../db/auth-schema';
import { auditLog, device, devicePairing, emailLog, privacyExport, privacyRequest, reminderSent, schoolRequest, webhookEvent } from '../../db/schema';
import { eraseUser } from './data';
import { daysBefore, RETENTION_DAYS as R } from './policy';

/**
 * The retention job (doc 13 Phase 19 task 4): removes every row whose period of RETENTION_DAYS has passed. Each step
 * is one statement and safe to repeat; the counts go to the log, never the rows.
 */
export async function applyRetention(db: Db, now: Date) {
  const before = (days: number) => daysBefore(now, days);
  const count = async (q: Promise<unknown[]>) => (await q).length;
  const expiredExports = await db.select({ id: privacyRequest.id }).from(privacyRequest)
    .where(and(eq(privacyRequest.kind, 'export'), eq(privacyRequest.status, 'ready'), lt(privacyRequest.expiresAt, now)));
  if (expiredExports.length) {
    await db.delete(privacyExport).where(inArray(privacyExport.requestId, expiredExports.map((e) => e.id)));
    await db.update(privacyRequest).set({ status: 'expired' }).where(inArray(privacyRequest.id, expiredExports.map((e) => e.id)));
  }
  return {
    exports: expiredExports.length,
    sessions: await count(db.delete(session).where(lt(session.expiresAt, before(R.expiredSessions))).returning({ id: session.id })),
    verifications: await count(db.delete(verification).where(lt(verification.expiresAt, before(R.expiredVerifications))).returning({ id: verification.id })),
    pairings: await count(db.delete(devicePairing).where(lt(devicePairing.expiresAt, before(R.pairings))).returning({ id: devicePairing.id })),
    authRateLimits: await count(db.delete(authRateLimit).where(lt(authRateLimit.lastRequest, before(R.authRateLimits).getTime())).returning({ id: authRateLimit.id })),
    devices: await count(db.delete(device).where(and(isNotNull(device.revokedAt), lt(device.revokedAt, before(R.revokedDevices)))).returning({ id: device.id })),
    emailLog: await count(db.delete(emailLog).where(lt(emailLog.createdAt, before(R.emailLog))).returning({ id: emailLog.id })),
    webhookEvents: await count(db.delete(webhookEvent).where(and(isNotNull(webhookEvent.processedAt), lt(webhookEvent.processedAt, before(R.webhookEvents)))).returning({ id: webhookEvent.id })),
    reminders: await count(db.delete(reminderSent).where(lt(reminderSent.sentAt, before(R.reminders))).returning({ kind: reminderSent.kind })),
    unverifiedAccounts: await eraseUnverified(db, before(R.unverifiedAccounts)),
    schoolRequests: await count(db.delete(schoolRequest).where(and(inArray(schoolRequest.status, ['licensed', 'declined']), lt(schoolRequest.updatedAt, before(R.schoolRequests)))).returning({ id: schoolRequest.id })),
    auditLog: await count(db.delete(auditLog).where(lt(auditLog.at, before(R.auditLog))).returning({ id: auditLog.id })),
    privacyRequests: await count(db.delete(privacyRequest).where(and(inArray(privacyRequest.status, ['done', 'cancelled', 'expired', 'failed']), lt(privacyRequest.completedAt, before(R.privacyRequests)))).returning({ id: privacyRequest.id })),
  };
}

/** Accounts whose address was never confirmed, erased by the same rules as a deletion. */
async function eraseUnverified(db: Db, createdBefore: Date) {
  const ids = await db.select({ id: user.id }).from(user).where(and(eq(user.emailVerified, false), lt(user.createdAt, createdBefore)));
  for (const { id } of ids) await db.transaction((tx) => eraseUser(tx, id));
  return ids.length;
}
