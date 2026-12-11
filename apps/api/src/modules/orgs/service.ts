import { and, eq, gt } from 'drizzle-orm';
import type { OrgDetail, OrgRoleName } from '@poiana/shared';
import { ORG_ROLES } from '@poiana/shared';
import type { Db } from '../../db/client';
import { invitation, member, organization, schoolClass, user } from '../../db/schema';
import { AppError } from '../../lib/errors';
import { roleIn, summaries } from '../classes/service';
import { seesAddresses } from './policy';

const roleOf = (r: string): OrgRoleName => ((ORG_ROLES as readonly string[]).includes(r) ? r as OrgRoleName : 'teacher');

export async function listOrgs(db: Db, userId: string) {
  const rows = await db.select({ id: organization.id, name: organization.name, role: member.role }).from(member)
    .innerJoin(organization, eq(organization.id, member.organizationId)).where(eq(member.userId, userId)).orderBy(organization.name);
  return { orgs: rows.map((r) => ({ id: r.id, name: r.name, role: roleOf(r.role) })) };
}

export async function orgDetail(db: Db, userId: string, orgId: string, now: Date): Promise<OrgDetail> {
  const role = await roleIn(db, userId, orgId);
  if (!role) throw new AppError('not_found');
  const [org] = await db.select().from(organization).where(eq(organization.id, orgId));
  if (!org) throw new AppError('not_found');
  const admin = seesAddresses(role);
  const members = await db.select({ id: member.id, userId: member.userId, role: member.role, createdAt: member.createdAt, name: user.name, email: user.email })
    .from(member).innerJoin(user, eq(user.id, member.userId)).where(eq(member.organizationId, orgId)).orderBy(member.createdAt);
  const invitations = admin
    ? await db.select().from(invitation).where(and(eq(invitation.organizationId, orgId), eq(invitation.status, 'pending'), gt(invitation.expiresAt, now)))
    : [];
  const classes = await db.select().from(schoolClass).where(and(eq(schoolClass.orgId, orgId), eq(schoolClass.kind, 'class'))).orderBy(schoolClass.createdAt);
  return {
    id: org.id, name: org.name, role,
    members: members.map((m) => ({ id: m.id, userId: m.userId, name: m.name, email: admin ? m.email : null, role: roleOf(m.role), joinedAt: m.createdAt.toISOString() })),
    invitations: invitations.map((i) => ({ id: i.id, email: i.email, role: roleOf(i.role ?? 'teacher'), expiresAt: i.expiresAt.toISOString() })),
    classes: await summaries(db, userId, classes),
    licence: { status: 'none' },
  };
}
