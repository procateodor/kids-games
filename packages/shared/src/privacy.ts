import { z } from 'zod';

/**
 * Self-service export and deletion (doc 13 Phase 19, doc 21 §4). Doc 21 was not received: the periods below are
 * placeholders recorded in DECISIONS.md D-092 until the specialist fixes them.
 */
export const PRIVACY_REQUEST_KINDS = ['export', 'delete'] as const;
export const PRIVACY_REQUEST_STATUSES = ['pending', 'ready', 'scheduled', 'cancelled', 'done', 'expired', 'failed'] as const;
export type PrivacyRequestKind = (typeof PRIVACY_REQUEST_KINDS)[number];
export type PrivacyRequestStatus = (typeof PRIVACY_REQUEST_STATUSES)[number];

/** Days between asking for deletion and the erasure, during which the adult can change their mind. */
export const DELETION_GRACE_DAYS = 14;
/** Days an export can be downloaded. */
export const EXPORT_KEEP_DAYS = 7;

export const privacyRequestView = z.object({
  id: z.string(),
  kind: z.enum(PRIVACY_REQUEST_KINDS),
  status: z.enum(PRIVACY_REQUEST_STATUSES),
  createdAt: z.string(),
  /** Deletion: when the erasure runs. */
  dueAt: z.string().nullable(),
  /** Export: until when the file can be downloaded. */
  expiresAt: z.string().nullable(),
  completedAt: z.string().nullable(),
  /** Export: the file's size in bytes. */
  size: z.number().nullable(),
});
export type PrivacyRequestView = z.infer<typeof privacyRequestView>;
export const privacyRequestsResponse = z.object({ requests: z.array(privacyRequestView) });

/** `POST /privacy/delete`: the adult types their own address, so a stray click cannot start it. */
export const deleteAccountInput = z.strictObject({ email: z.string().trim().max(254) });
