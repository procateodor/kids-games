import type { Db } from '../db/client';
import type { Logger } from '../lib/logger';
import type { Mailer } from '../auth/auth';
import { emailUser } from '../modules/billing/service';
import { buildExport } from '../modules/privacy/service';

/** `privacy.export` (Phase 19): builds one adult's export and tells them it can be downloaded from their account. */
export function exportDataJob(o: { db: Db; log: Logger; mailer: Mailer; origin: string; now?: () => Date }) {
  return async (data: object) => {
    const requestId = (data as { requestId?: unknown }).requestId;
    if (typeof requestId !== 'string') return;
    const done = await buildExport(o.db, requestId, (o.now ?? (() => new Date()))());
    if (!done) return;
    await emailUser(o.db, o.mailer, done.userId, { template: 'export-ready', data: { date: done.expiresAt, url: new URL('/cont/date', o.origin).toString() } });
    o.log.info({ requestId }, 'privacy.export_ready');
  };
}
