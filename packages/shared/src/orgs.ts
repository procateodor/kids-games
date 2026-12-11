import { z } from 'zod';
import { classSummary } from './classes';

/**
 * Schools (doc 13 Phase 16, doc 17 §5): organizations of the authentication library with three roles. Creating a
 * school, inviting, accepting, changing a role and removing a member go through `/api/auth/organization/*`; the API's
 * own `/orgs` routes read, and manage the school's classes. Doc 17 §5 was not available (D-078).
 */
export const ORG_ROLES = ['owner', 'admin', 'teacher'] as const;
export type OrgRoleName = (typeof ORG_ROLES)[number];
export const ORG_NAME_MAX = 80;
export const orgName = z.string().trim().min(2).max(ORG_NAME_MAX).regex(/^[^<>{}\u0000-\u001f]*$/u);

export const orgSummary = z.strictObject({ id: z.string(), name: z.string(), role: z.enum(ORG_ROLES) });
export const orgsResponse = z.strictObject({ orgs: z.array(orgSummary) });

export const orgMember = z.strictObject({
  id: z.string(), userId: z.string(), name: z.string(),
  /** Shown to the school's owner and admins only; `null` for a teacher. */
  email: z.string().nullable(),
  role: z.enum(ORG_ROLES), joinedAt: z.iso.datetime(),
});
export const orgInvitation = z.strictObject({ id: z.string(), email: z.string(), role: z.enum(ORG_ROLES), expiresAt: z.iso.datetime() });
export const orgDetail = z.strictObject({
  id: z.string(), name: z.string(), role: z.enum(ORG_ROLES),
  members: z.array(orgMember),
  /** Pending invitations, for owners and admins; empty for a teacher. */
  invitations: z.array(orgInvitation),
  classes: z.array(classSummary),
  /** Licences arrive with plans (Phase 17). */
  licence: z.strictObject({ status: z.literal('none') }),
});
export type OrgDetail = z.infer<typeof orgDetail>;
export const orgIdParam = z.strictObject({ id: z.string().min(1).max(64) });
