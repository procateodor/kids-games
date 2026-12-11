import type { Db } from '../db/client';
import type { Logger } from '../lib/logger';
import type { Mailer } from '../auth/auth';
import { runDueDeletions } from '../modules/privacy/service';

/** Hourly (jobs/queue.ts SCHEDULES): every deletion whose grace period has passed is carried out (Phase 19). */
export function deleteAccountsJob(o: { db: Db; log: Logger; mailer: Mailer; now?: () => Date }) {
  return async () => {
    const r = await runDueDeletions(o.db, (o.now ?? (() => new Date()))(), ({ email, locale }) =>
      o.mailer.send({ to: email, userId: null, locale, message: { template: 'deletion-completed', data: {} } }));
    if (r.erased) o.log.info(r, 'privacy.accounts_erased');
  };
}
