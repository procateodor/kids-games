import { z } from 'zod';
import { featureFlags } from './api/bootstrap';
import { PRIVACY_REQUEST_KINDS, PRIVACY_REQUEST_STATUSES } from './privacy';

/**
 * The back office, second part (doc 13 Phase 19, doc 22 §10): staff read what they need to help, with addresses
 * masked until a reveal that goes to the audit log.
 */
export function maskEmail(email: string) {
  const at = email.lastIndexOf('@');
  if (at < 1) return '***';
  return `${email[0]}***${email.slice(at)}`;
}

export const adminUserSummary = z.object({
  id: z.string(), name: z.string(), email: z.string(), createdAt: z.string(), emailVerified: z.boolean(), staff: z.boolean(), twoFactor: z.boolean(),
});
export type AdminUserSummary = z.infer<typeof adminUserSummary>;
export const adminUserDetail = adminUserSummary.extend({
  locale: z.string(),
  plan: z.string(),
  classes: z.number(),
  children: z.number(),
  sessions: z.number(),
  devices: z.number(),
  schools: z.array(z.object({ id: z.string(), name: z.string(), role: z.string() })),
  privacy: z.array(z.object({ kind: z.enum(PRIVACY_REQUEST_KINDS), status: z.enum(PRIVACY_REQUEST_STATUSES), dueAt: z.string().nullable() })),
});
export type AdminUserDetail = z.infer<typeof adminUserDetail>;

export const adminSchoolSummary = z.object({
  id: z.string(), name: z.string(), createdAt: z.string(), members: z.number(), classes: z.number(), licenceEndsAt: z.string().nullable(),
});
export type AdminSchoolSummary = z.infer<typeof adminSchoolSummary>;
export const adminSchoolDetail = adminSchoolSummary.extend({
  people: z.array(z.object({ userId: z.string(), name: z.string(), email: z.string(), role: z.string() })),
  licences: z.array(z.object({ id: z.string(), startsAt: z.string(), endsAt: z.string(), revokedAt: z.string().nullable(), reference: z.string() })),
});
export type AdminSchoolDetail = z.infer<typeof adminSchoolDetail>;

export const adminPrivacyRequest = z.object({
  id: z.string(), userId: z.string().nullable(), userName: z.string().nullable(), kind: z.enum(PRIVACY_REQUEST_KINDS), status: z.enum(PRIVACY_REQUEST_STATUSES),
  createdAt: z.string(), dueAt: z.string().nullable(), completedAt: z.string().nullable(),
});
export type AdminPrivacyRequest = z.infer<typeof adminPrivacyRequest>;

export const auditEntry = z.object({
  id: z.string(), at: z.string(), actorId: z.string().nullable(), actorName: z.string().nullable(), action: z.string(), targetType: z.string(), targetId: z.string(),
  detail: z.record(z.string(), z.unknown()),
});
export type AuditEntry = z.infer<typeof auditEntry>;

export const webhookEventView = z.object({ id: z.string(), type: z.string(), receivedAt: z.string(), processedAt: z.string().nullable() });
export type WebhookEventView = z.infer<typeof webhookEventView>;

/** `PATCH /admin/switches`: one or more switches by name; unknown names are refused. */
export const switchesPatch = featureFlags.partial().strict().refine((v) => Object.keys(v).length > 0, { message: 'empty' });
export type SwitchesPatch = z.infer<typeof switchesPatch>;

/** Paging for the long lists (audit, webhooks): newest first, the next page before the last id seen. */
export const PAGE_SIZE = 50;
