import { and, asc, eq, inArray, like, ne, or, sql } from 'drizzle-orm';
import { strToU8, zipSync } from 'fflate';
import type { Db } from '../../db/client';
import { account, invitation, member, organization, session, twoFactor, user, verification } from '../../db/auth-schema';
import {
  auditLog, billingCustomer, classLevelState, consent, device, emailLog, entitlementGrant, privacyExport, privacyRequest, progressEvent,
  reminderSent, schoolClass, schoolRequest, subscription,
} from '../../db/schema';
import { audit, type Tx } from '../../lib/audit';

const iso = (d: Date | null | undefined) => (d ? d.toISOString() : null);

/**
 * Everything the database holds about one adult (doc 21 §4's data inventory, as this database has it): their account,
 * sign-in methods, sessions, consents, classes and child profiles with their progress, schools, boards, plans,
 * payments as our record has them, school requests, the e-mails sent to them, privacy requests, and what staff did
 * to their account. Never another person's address or name, a password hash, a token or a secret.
 */
export async function collectData(db: Db, userId: string) {
  const [u] = await db.select().from(user).where(eq(user.id, userId));
  if (!u) return null;
  const classes = await db.select().from(schoolClass).where(eq(schoolClass.ownerId, userId)).orderBy(asc(schoolClass.createdAt));
  const classIds = classes.map((c) => c.id);
  const events = classIds.length ? await db.select().from(progressEvent).where(inArray(progressEvent.classId, classIds)).orderBy(asc(progressEvent.seq)) : [];
  const states = classIds.length ? await db.select().from(classLevelState).where(inArray(classLevelState.classId, classIds)) : [];
  const orgs = await db.select({ id: organization.id, name: organization.name, role: member.role, joinedAt: member.createdAt })
    .from(member).innerJoin(organization, eq(member.organizationId, organization.id)).where(eq(member.userId, userId));
  const sent = await db.select({ organizationId: invitation.organizationId, role: invitation.role, status: invitation.status, expiresAt: invitation.expiresAt })
    .from(invitation).where(eq(invitation.inviterId, userId));
  const boards = await db.select().from(device).where(eq(device.approvedBy, userId));
  const grants = await db.select().from(entitlementGrant).where(eq(entitlementGrant.userId, userId));
  const subs = await db.select().from(subscription).where(eq(subscription.userId, userId));
  const [customer] = await db.select().from(billingCustomer).where(eq(billingCustomer.userId, userId));
  const requests = await db.select().from(schoolRequest).where(eq(schoolRequest.userId, userId));
  const mails = await db.select().from(emailLog).where(eq(emailLog.userId, userId)).orderBy(asc(emailLog.createdAt));
  const privacy = await db.select().from(privacyRequest).where(eq(privacyRequest.userId, userId)).orderBy(asc(privacyRequest.createdAt));
  const aboutMe = await db.select({ at: auditLog.at, action: auditLog.action }).from(auditLog)
    .where(and(eq(auditLog.targetType, 'user'), eq(auditLog.targetId, userId))).orderBy(asc(auditLog.at));
  const byMe = u.staff ? await db.select({ at: auditLog.at, action: auditLog.action, targetType: auditLog.targetType }).from(auditLog).where(eq(auditLog.actorId, userId)) : [];

  return {
    account: { id: u.id, name: u.name, email: u.email, emailVerified: u.emailVerified, locale: u.locale, twoFactorEnabled: !!u.twoFactorEnabled, staff: !!u.staff, createdAt: iso(u.createdAt), updatedAt: iso(u.updatedAt) },
    signInMethods: (await db.select({ providerId: account.providerId, createdAt: account.createdAt }).from(account).where(eq(account.userId, userId))).map((a) => ({ method: a.providerId, since: iso(a.createdAt) })),
    sessions: (await db.select().from(session).where(eq(session.userId, userId))).map((s) => ({ createdAt: iso(s.createdAt), expiresAt: iso(s.expiresAt), ipAddress: s.ipAddress, userAgent: s.userAgent })),
    secondFactor: (await db.select({ id: twoFactor.id }).from(twoFactor).where(eq(twoFactor.userId, userId))).length > 0,
    consents: (await db.select().from(consent).where(eq(consent.userId, userId))).map((c) => ({ document: c.document, version: c.version, acceptedAt: iso(c.acceptedAt) })),
    classes: classes.map((c) => ({
      id: c.id, kind: c.kind, name: c.name, avatar: c.avatar, ageBand: c.ageBand, schoolId: c.orgId, archivedAt: iso(c.archivedAt), progressResetAt: iso(c.resetAt), createdAt: iso(c.createdAt),
      levels: states.filter((s) => s.classId === c.id).map(({ classId: _, ...s }) => ({ ...s, firstCompletedAt: iso(s.firstCompletedAt), lastPlayedAt: iso(s.lastPlayedAt) })),
      events: events.filter((e) => e.classId === c.id).map(({ classId: _, seq: __, ...e }) => ({ ...e, occurredAt: iso(e.occurredAt), receivedAt: iso(e.receivedAt) })),
    })),
    schools: orgs.map((o) => ({ id: o.id, name: o.name, role: o.role, joinedAt: iso(o.joinedAt) })),
    invitationsSent: sent.map((i) => ({ schoolId: i.organizationId, role: i.role, status: i.status, expiresAt: iso(i.expiresAt) })),
    boards: boards.map((d) => ({ name: d.name, classId: d.classId, createdAt: iso(d.createdAt), lastSeenAt: iso(d.lastSeenAt), revokedAt: iso(d.revokedAt) })),
    plans: grants.map((g) => ({ source: g.source, plan: g.plan, startsAt: iso(g.startsAt), endsAt: iso(g.endsAt) })),
    subscriptions: subs.map((s) => ({ plan: s.plan, interval: s.interval, state: s.state, currentPeriodEnd: iso(s.currentPeriodEnd), endedAt: iso(s.endedAt), createdAt: iso(s.createdAt) })),
    paymentProviderCustomer: customer ? { id: customer.customerId, createdAt: iso(customer.createdAt) } : null,
    schoolRequests: requests.map((r) => ({ school: r.school, city: r.city, contactName: r.contactName, role: r.role, teachers: r.teachers, message: r.message, status: r.status, createdAt: iso(r.createdAt) })),
    emails: mails.map((m) => ({ template: m.template, locale: m.locale, status: m.status, createdAt: iso(m.createdAt), sentAt: iso(m.sentAt) })),
    privacyRequests: privacy.map((p) => ({ kind: p.kind, status: p.status, createdAt: iso(p.createdAt), dueAt: iso(p.dueAt), completedAt: iso(p.completedAt) })),
    staffActionsOnThisAccount: aboutMe.map((a) => ({ at: iso(a.at), action: a.action })),
    staffActionsByThisAccount: byMe.map((a) => ({ at: iso(a.at), action: a.action, targetType: a.targetType })),
  };
}
export type CollectedData = NonNullable<Awaited<ReturnType<typeof collectData>>>;

const README = {
  ro: 'Datele contului tău Poiana, așa cum le păstrăm. Fiecare fișier .json conține o parte: contul, clasele și profilurile copiilor cu progresul lor, școlile, tablele conectate, planurile, mesajele trimise și cererile tale. Parolele, codurile și cheile nu sunt incluse.\n',
  en: 'Your Poiana account data as we keep it. Each .json file holds one part: the account, the classes and child profiles with their progress, the schools, the connected boards, the plans, the messages sent and your requests. Passwords, codes and keys are not included.\n',
};

/** The export file: a zip with a README in both languages and one JSON file per part. */
export function buildZip(data: CollectedData, at: Date): Uint8Array {
  const files: Record<string, Uint8Array> = {
    'CITESTE.txt': strToU8(README.ro),
    'README.txt': strToU8(README.en),
    'export.json': strToU8(JSON.stringify({ format: 'poiana-export', version: 1, createdAt: at.toISOString() }, null, 2)),
  };
  for (const [part, value] of Object.entries(data)) files[`${part}.json`] = strToU8(JSON.stringify(value, null, 2));
  return zipSync(files, { level: 6, mtime: at });
}

/**
 * The deletion rule for schools (doc 17 §9 was not received; DECISIONS.md D-092): the only owner of a school that has
 * other members may not ask for deletion; they name another owner first. Returns the schools that block it.
 */
export async function blockingSchools(db: Db | Tx, userId: string) {
  const owned = await db.select({ orgId: member.organizationId }).from(member).where(and(eq(member.userId, userId), eq(member.role, 'owner')));
  const blocking: string[] = [];
  for (const { orgId } of owned) {
    const others = await db.select({ role: member.role }).from(member).where(and(eq(member.organizationId, orgId), ne(member.userId, userId)));
    if (others.length && !others.some((o) => o.role === 'owner')) blocking.push(orgId);
  }
  return blocking;
}

/**
 * Erases one adult (doc 21 §4's erase-or-anonymise table, D-092), in one transaction:
 * - their account, sign-in methods, sessions, second factor, consents, plans, subscriptions as our record has them,
 *   their payment customer link, boards, own classes and child profiles with all their progress: deleted (by cascade
 *   from the user row where the schema has one);
 * - school requests, the e-mail log, one-time tokens and invitations addressed to them: deleted;
 * - reminders about them and their exports' files: deleted;
 * - a school class they created in a school that continues: kept by the school, passed to its owner;
 * - a school whose only member they are: deleted with its licences;
 * - if, at erasure, they are still a school's only owner with other members, the longest-standing administrator
 *   (else member) becomes owner, written to the audit log by the system;
 * - the audit log keeps staff actions on the account (the id no longer leads to anyone) and loses the actor where
 *   they were staff; the privacy request stays as the record that an erasure happened, without the user.
 */
export async function eraseUser(tx: Tx, userId: string) {
  const [u] = await tx.select({ email: user.email }).from(user).where(eq(user.id, userId));
  if (!u) return false;
  const memberships = await tx.select({ orgId: member.organizationId, role: member.role }).from(member).where(eq(member.userId, userId));
  for (const m of memberships) {
    const others = await tx.select({ id: member.id, userId: member.userId, role: member.role, createdAt: member.createdAt }).from(member)
      .where(and(eq(member.organizationId, m.orgId), ne(member.userId, userId))).orderBy(asc(member.createdAt));
    if (!others.length) { await tx.delete(organization).where(eq(organization.id, m.orgId)); continue; }
    let owner = others.find((o) => o.role === 'owner');
    if (!owner && m.role === 'owner') {
      owner = others.find((o) => o.role === 'admin') ?? others[0]!;
      await tx.update(member).set({ role: 'owner' }).where(eq(member.id, owner.id));
      await audit(tx, { actorId: null, action: 'school.owner_on_erasure', targetType: 'org', targetId: m.orgId, detail: { newOwner: owner.userId } });
    }
    const heir = owner ?? others.find((o) => o.role === 'admin') ?? others[0]!;
    await tx.update(schoolClass).set({ ownerId: heir.userId }).where(and(eq(schoolClass.ownerId, userId), eq(schoolClass.orgId, m.orgId)));
  }
  const exports = await tx.select({ id: privacyRequest.id }).from(privacyRequest).where(and(eq(privacyRequest.userId, userId), eq(privacyRequest.kind, 'export')));
  if (exports.length) {
    await tx.delete(privacyExport).where(inArray(privacyExport.requestId, exports.map((e) => e.id)));
    await tx.delete(privacyRequest).where(inArray(privacyRequest.id, exports.map((e) => e.id)));
  }
  const subs = await tx.select({ id: subscription.id }).from(subscription).where(eq(subscription.userId, userId));
  await tx.delete(reminderSent).where(inArray(reminderSent.refId, [userId, ...subs.map((s) => s.id)]));
  await tx.delete(schoolRequest).where(eq(schoolRequest.userId, userId));
  await tx.delete(emailLog).where(eq(emailLog.userId, userId));
  const email = u.email.toLowerCase();
  await tx.delete(verification).where(or(eq(verification.identifier, email), like(verification.value, `%"${email.replace(/[%_\\]/g, '\\$&')}"%`)));
  await tx.delete(invitation).where(sql`lower(${invitation.email}) = ${email}`);
  await tx.delete(user).where(eq(user.id, userId));
  return true;
}
