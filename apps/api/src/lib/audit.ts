import type { Db } from '../db/client';
import { auditLog } from '../db/schema';

export type Tx = Parameters<Parameters<Db['transaction']>[0]>[0];

/**
 * One line of the staff audit log (doc 22 §10): who, what, to which record, and the values that changed. Never a
 * card, a password or a token. Also written by the system (actor null) for changes no person made, such as a school's
 * ownership passing on when its owner's account is erased.
 */
export async function audit(db: Db | Tx, e: { actorId: string | null; action: string; targetType: string; targetId: string; detail?: Record<string, unknown> }) {
  await db.insert(auditLog).values({ actorId: e.actorId, action: e.action, targetType: e.targetType, targetId: e.targetId, detail: e.detail ?? {} });
}
