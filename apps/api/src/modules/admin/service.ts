import { and, count, desc, eq, gt, ilike, inArray, isNull, lt, or, sql } from 'drizzle-orm';
import {
  maskEmail, PAGE_SIZE, type AdminPrivacyRequest, type AdminSchoolDetail, type AdminSchoolSummary, type AdminUserDetail, type AdminUserSummary,
  type AuditEntry, type PrivacyRequestStatus, type WebhookEventView,
} from '@poiana/shared';
import type { Db } from '../../db/client';
import { member, organization, session, user } from '../../db/auth-schema';
import { auditLog, device, licence, privacyRequest, schoolClass, schoolRequest, webhookEvent } from '../../db/schema';
import { audit } from '../../lib/audit';
import { AppError } from '../../lib/errors';
import { resolutionFor } from '../entitlements/service';
import { likePattern } from './policy';

const summary = (u: typeof user.$inferSelect): AdminUserSummary => ({
  id: u.id, name: u.name, email: maskEmail(u.email), createdAt: u.createdAt.toISOString(), emailVerified: u.emailVerified, staff: !!u.staff, twoFactor: !!u.twoFactorEnabled,
});

/** Users by part of the address or the name; the addresses come back masked. */
export async function searchUsers(db: Db, q: string): Promise<AdminUserSummary[]> {
  const p = likePattern(q);
  const rows = await db.select().from(user).where(or(ilike(user.email, p), ilike(user.name, p))).orderBy(desc(user.createdAt)).limit(PAGE_SIZE);
  return rows.map(summary);
}

/** What staff need to help one adult (doc 22 §10): counts and states, never the content of their classes. Audited. */
export async function userDetail(db: Db, actorId: string, id: string, plusContent: boolean, now: Date): Promise<AdminUserDetail> {
  const [u] = await db.select().from(user).where(eq(user.id, id));
  if (!u) throw new AppError('not_found');
  const kinds = await db.select({ kind: schoolClass.kind, n: count() }).from(schoolClass).where(eq(schoolClass.ownerId, id)).groupBy(schoolClass.kind);
  const [sessions] = await db.select({ n: count() }).from(session).where(and(eq(session.userId, id), gt(session.expiresAt, now)));
  const [devices] = await db.select({ n: count() }).from(device).where(and(eq(device.approvedBy, id), isNull(device.revokedAt)));
  const schools = await db.select({ id: organization.id, name: organization.name, role: member.role }).from(member)
    .innerJoin(organization, eq(organization.id, member.organizationId)).where(eq(member.userId, id));
  const privacy = await db.select().from(privacyRequest).where(eq(privacyRequest.userId, id)).orderBy(desc(privacyRequest.createdAt)).limit(10);
  const { resolution } = await resolutionFor(db, { kind: 'user', userId: id }, plusContent, now);
  await audit(db, { actorId, action: 'user.view', targetType: 'user', targetId: id });
  return {
    ...summary(u), locale: u.locale ?? 'ro', plan: resolution.plan,
    classes: kinds.find((k) => k.kind === 'class')?.n ?? 0, children: kinds.find((k) => k.kind === 'child')?.n ?? 0,
    sessions: sessions?.n ?? 0, devices: devices?.n ?? 0, schools,
    privacy: privacy.map((p) => ({ kind: p.kind as 'export' | 'delete', status: p.status as PrivacyRequestStatus, dueAt: p.dueAt?.toISOString() ?? null })),
  };
}

/** An address shown in full, one at a time, written to the audit log first (Phase 19). */
export async function revealEmail(db: Db, actorId: string, target: { type: 'user' | 'school_request'; id: string }): Promise<string> {
  const [row] = target.type === 'user'
    ? await db.select({ email: user.email }).from(user).where(eq(user.id, target.id))
    : await db.select({ email: schoolRequest.email }).from(schoolRequest).where(eq(schoolRequest.id, target.id));
  if (!row) throw new AppError('not_found');
  await audit(db, { actorId, action: 'email.reveal', targetType: target.type, targetId: target.id });
  return row.email;
}

/** Signs an adult out everywhere, for example after they report a lost phone. */
export async function endSessions(db: Db, actorId: string, id: string): Promise<number> {
  const [u] = await db.select({ id: user.id }).from(user).where(eq(user.id, id));
  if (!u) throw new AppError('not_found');
  const gone = await db.delete(session).where(eq(session.userId, id)).returning({ id: session.id });
  await audit(db, { actorId, action: 'user.sessions_ended', targetType: 'user', targetId: id, detail: { sessions: gone.length } });
  return gone.length;
}

// ── Schools ─────────────────────────────────────────────────────────────────────────────────────────────────────────

async function schoolSummaries(db: Db, rows: { id: string; name: string; createdAt: Date }[], now: Date): Promise<AdminSchoolSummary[]> {
  if (!rows.length) return [];
  const ids = rows.map((r) => r.id);
  const members = await db.select({ orgId: member.organizationId, n: count() }).from(member).where(inArray(member.organizationId, ids)).groupBy(member.organizationId);
  const classes = await db.select({ orgId: schoolClass.orgId, n: count() }).from(schoolClass).where(inArray(schoolClass.orgId, ids)).groupBy(schoolClass.orgId);
  const licences = await db.select({ orgId: licence.orgId, endsAt: sql<Date>`max(${licence.endsAt})` }).from(licence)
    .where(and(inArray(licence.orgId, ids), isNull(licence.revokedAt), gt(licence.endsAt, now))).groupBy(licence.orgId);
  return rows.map((r) => {
    const ends = licences.find((l) => l.orgId === r.id)?.endsAt;
    return {
      id: r.id, name: r.name, createdAt: r.createdAt.toISOString(), members: members.find((m) => m.orgId === r.id)?.n ?? 0,
      classes: classes.find((c) => c.orgId === r.id)?.n ?? 0, licenceEndsAt: ends ? new Date(ends).toISOString() : null,
    };
  });
}

export async function searchSchools(db: Db, q: string, now: Date) {
  const rows = await db.select({ id: organization.id, name: organization.name, createdAt: organization.createdAt }).from(organization)
    .where(q ? ilike(organization.name, likePattern(q)) : undefined).orderBy(desc(organization.createdAt)).limit(PAGE_SIZE);
  return schoolSummaries(db, rows, now);
}

export async function schoolDetail(db: Db, actorId: string, id: string, now: Date): Promise<AdminSchoolDetail> {
  const [o] = await db.select({ id: organization.id, name: organization.name, createdAt: organization.createdAt }).from(organization).where(eq(organization.id, id));
  if (!o) throw new AppError('not_found');
  const [s] = await schoolSummaries(db, [o], now);
  const people = await db.select({ userId: member.userId, name: user.name, email: user.email, role: member.role }).from(member)
    .innerJoin(user, eq(user.id, member.userId)).where(eq(member.organizationId, id)).orderBy(member.createdAt);
  const lic = await db.select().from(licence).where(eq(licence.orgId, id)).orderBy(desc(licence.startsAt));
  await audit(db, { actorId, action: 'org.view', targetType: 'org', targetId: id });
  return {
    ...s!, people: people.map((p) => ({ ...p, email: maskEmail(p.email) })),
    licences: lic.map((l) => ({ id: l.id, startsAt: l.startsAt.toISOString(), endsAt: l.endsAt.toISOString(), revokedAt: l.revokedAt?.toISOString() ?? null, reference: l.reference })),
  };
}

// ── Data requests, the audit log, the webhook log ──────────────────────────────────────────────────────────────────

export async function listPrivacyRequestsForStaff(db: Db, status?: PrivacyRequestStatus): Promise<AdminPrivacyRequest[]> {
  const rows = await db.select({ r: privacyRequest, name: user.name }).from(privacyRequest).leftJoin(user, eq(user.id, privacyRequest.userId))
    .where(status ? eq(privacyRequest.status, status) : undefined).orderBy(desc(privacyRequest.createdAt)).limit(PAGE_SIZE * 2);
  return rows.map(({ r, name }) => ({
    id: r.id, userId: r.userId, userName: name, kind: r.kind as 'export' | 'delete', status: r.status as PrivacyRequestStatus,
    createdAt: r.createdAt.toISOString(), dueAt: r.dueAt?.toISOString() ?? null, completedAt: r.completedAt?.toISOString() ?? null,
  }));
}

/** Newest first; `before` is the last id of the previous page (ids are time-ordered). */
export async function listAudit(db: Db, o: { targetType?: string; targetId?: string; action?: string; before?: string }): Promise<AuditEntry[]> {
  const rows = await db.select({ a: auditLog, actorName: user.name }).from(auditLog).leftJoin(user, eq(user.id, auditLog.actorId))
    .where(and(
      o.targetType ? eq(auditLog.targetType, o.targetType) : undefined, o.targetId ? eq(auditLog.targetId, o.targetId) : undefined,
      o.action ? eq(auditLog.action, o.action) : undefined, o.before ? lt(auditLog.id, o.before) : undefined,
    )).orderBy(desc(auditLog.id)).limit(PAGE_SIZE);
  return rows.map(({ a, actorName }) => ({
    id: a.id, at: a.at.toISOString(), actorId: a.actorId, actorName, action: a.action, targetType: a.targetType, targetId: a.targetId,
    detail: (a.detail ?? {}) as Record<string, unknown>,
  }));
}

export async function listWebhookEvents(db: Db, o: { before?: string; unprocessed?: boolean }): Promise<WebhookEventView[]> {
  const rows = await db.select().from(webhookEvent)
    .where(and(o.unprocessed ? isNull(webhookEvent.processedAt) : undefined, o.before ? lt(webhookEvent.receivedAt, new Date(o.before)) : undefined))
    .orderBy(desc(webhookEvent.receivedAt)).limit(PAGE_SIZE);
  return rows.map((e) => ({ id: e.id, type: e.type, receivedAt: e.receivedAt.toISOString(), processedAt: e.processedAt?.toISOString() ?? null }));
}
