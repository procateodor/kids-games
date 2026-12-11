import { and, desc, eq, gt, inArray, lte, or } from 'drizzle-orm';
import { DELETION_GRACE_DAYS, EXPORT_KEEP_DAYS, type ConsentsResponse, type PrivacyRequestView } from '@poiana/shared';
import type { Db } from '../../db/client';
import { user } from '../../db/auth-schema';
import { consent, privacyExport, privacyRequest, subscription } from '../../db/schema';
import { AppError } from '../../lib/errors';
import { blockingSchools, buildZip, collectData, eraseUser } from './data';
import { needsRecord, type ConsentDocument } from './policy';

/** The newest acceptance of each document. */
export async function readConsents(db: Db, userId: string): Promise<ConsentsResponse> {
  const rows = await db.select().from(consent).where(eq(consent.userId, userId)).orderBy(desc(consent.acceptedAt));
  const latest = new Map<string, (typeof rows)[number]>();
  for (const r of rows) if (!latest.has(r.document)) latest.set(r.document, r);
  return { consents: [...latest.values()].map((r) => ({ document: r.document as ConsentDocument, version: r.version, acceptedAt: r.acceptedAt.toISOString() })) };
}

export async function acceptConsent(db: Db, userId: string, document: ConsentDocument, version: string): Promise<ConsentsResponse> {
  const [current] = await db.select().from(consent).where(and(eq(consent.userId, userId), eq(consent.document, document))).orderBy(desc(consent.acceptedAt)).limit(1);
  if (needsRecord(current?.version, version)) await db.insert(consent).values({ userId, document, version });
  return readConsents(db, userId);
}

/** At sign-up: both documents, at the versions in force (doc 21 §4). */
export async function recordSignUpConsents(db: Db, userId: string, versions: Record<ConsentDocument, string>) {
  await db.insert(consent).values((Object.keys(versions) as ConsentDocument[]).map((document) => ({ userId, document, version: versions[document] })));
}

// ── Export and deletion (Phase 19, doc 21 §4) ────────────────────────────────────────────────────────────────────────

const view = (r: typeof privacyRequest.$inferSelect, size: number | null = null): PrivacyRequestView => ({
  id: r.id, kind: r.kind as PrivacyRequestView['kind'], status: r.status as PrivacyRequestView['status'], createdAt: r.createdAt.toISOString(),
  dueAt: r.dueAt?.toISOString() ?? null, expiresAt: r.expiresAt?.toISOString() ?? null, completedAt: r.completedAt?.toISOString() ?? null, size,
});

export async function listPrivacyRequests(db: Db, userId: string): Promise<PrivacyRequestView[]> {
  const rows = await db.select({ r: privacyRequest, size: privacyExport.size }).from(privacyRequest)
    .leftJoin(privacyExport, eq(privacyExport.requestId, privacyRequest.id))
    .where(eq(privacyRequest.userId, userId)).orderBy(desc(privacyRequest.createdAt)).limit(20);
  return rows.map(({ r, size }) => view(r, size));
}

/** One export at a time, and at most one a day: building one reads every row the adult has. */
export async function requestExport(db: Db, userId: string, now: Date): Promise<PrivacyRequestView> {
  const recent = await db.select().from(privacyRequest).where(and(eq(privacyRequest.userId, userId), eq(privacyRequest.kind, 'export'),
    or(eq(privacyRequest.status, 'pending'), gt(privacyRequest.createdAt, new Date(now.getTime() - 86_400_000)))));
  if (recent.length) throw new AppError('limit.reached');
  const [row] = await db.insert(privacyRequest).values({ userId, kind: 'export', status: 'pending', createdAt: now }).returning();
  return view(row!);
}

/** The job: builds the file, keeps it for EXPORT_KEEP_DAYS and tells the adult it is ready. */
export async function buildExport(db: Db, requestId: string, now: Date): Promise<{ userId: string; expiresAt: Date } | null> {
  const [r] = await db.select().from(privacyRequest).where(eq(privacyRequest.id, requestId));
  if (!r || r.kind !== 'export' || r.status !== 'pending' || !r.userId) return null;
  const data = await collectData(db, r.userId);
  if (!data) return null;
  const file = Buffer.from(buildZip(data, now));
  const expiresAt = new Date(now.getTime() + EXPORT_KEEP_DAYS * 86_400_000);
  await db.transaction(async (tx) => {
    await tx.insert(privacyExport).values({ requestId, file, size: file.length }).onConflictDoNothing();
    await tx.update(privacyRequest).set({ status: 'ready', completedAt: now, expiresAt }).where(eq(privacyRequest.id, requestId));
  });
  return { userId: r.userId, expiresAt };
}

/** The file, only for the adult who asked, only while it is kept. */
export async function exportFile(db: Db, userId: string, requestId: string, now: Date) {
  const [row] = await db.select({ r: privacyRequest, file: privacyExport.file }).from(privacyRequest)
    .innerJoin(privacyExport, eq(privacyExport.requestId, privacyRequest.id))
    .where(and(eq(privacyRequest.id, requestId), eq(privacyRequest.userId, userId), eq(privacyRequest.status, 'ready')));
  if (!row || !row.r.expiresAt || row.r.expiresAt <= now) throw new AppError('not_found');
  return { file: row.file, name: `poiana-${row.r.completedAt!.toISOString().slice(0, 10)}.zip` };
}

/**
 * Asks for deletion: the adult types their address; the erasure runs after DELETION_GRACE_DAYS unless cancelled. Refused
 * while a paid subscription still renews, and for the only owner of a school with other members (D-092).
 */
export async function requestDeletion(db: Db, userId: string, typedEmail: string, now: Date): Promise<PrivacyRequestView> {
  const [u] = await db.select({ email: user.email }).from(user).where(eq(user.id, userId));
  if (!u || u.email.toLowerCase() !== typedEmail.trim().toLowerCase()) throw new AppError('validation.failed', undefined, { issues: [{ path: ['email'], code: 'mismatch' }] });
  const [open] = await db.select().from(privacyRequest).where(and(eq(privacyRequest.userId, userId), eq(privacyRequest.kind, 'delete'), eq(privacyRequest.status, 'scheduled')));
  if (open) return view(open);
  const live = await db.select({ id: subscription.id }).from(subscription).where(and(eq(subscription.userId, userId), inArray(subscription.state, ['active', 'past_due', 'pending'])));
  if (live.length) throw new AppError('privacy.subscription_live');
  if ((await blockingSchools(db, userId)).length) throw new AppError('privacy.school_owner');
  const [row] = await db.insert(privacyRequest).values({ userId, kind: 'delete', status: 'scheduled', createdAt: now, dueAt: new Date(now.getTime() + DELETION_GRACE_DAYS * 86_400_000) }).returning();
  return view(row!);
}

export async function cancelDeletion(db: Db, userId: string, now: Date): Promise<boolean> {
  const done = await db.update(privacyRequest).set({ status: 'cancelled', completedAt: now })
    .where(and(eq(privacyRequest.userId, userId), eq(privacyRequest.kind, 'delete'), eq(privacyRequest.status, 'scheduled'))).returning({ id: privacyRequest.id });
  return done.length > 0;
}

/** The job: every deletion whose grace has passed is carried out, each in its own transaction. */
export async function runDueDeletions(db: Db, now: Date, notify: (o: { email: string; locale: 'ro' | 'en' }) => Promise<void>) {
  const due = await db.select().from(privacyRequest).where(and(eq(privacyRequest.kind, 'delete'), eq(privacyRequest.status, 'scheduled'), lte(privacyRequest.dueAt, now)));
  let erased = 0;
  for (const r of due) {
    if (!r.userId) continue;
    const [u] = await db.select({ email: user.email, locale: user.locale }).from(user).where(eq(user.id, r.userId));
    const ok = await db.transaction(async (tx) => {
      const gone = await eraseUser(tx, r.userId!);
      await tx.update(privacyRequest).set({ status: 'done', completedAt: now, userId: null }).where(eq(privacyRequest.id, r.id));
      return gone;
    });
    if (ok && u) { erased++; await notify({ email: u.email, locale: u.locale === 'en' ? 'en' : 'ro' }); }
  }
  return { erased };
}
