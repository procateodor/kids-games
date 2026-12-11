import type { Db } from '../db/client';
import type { Logger } from '../lib/logger';
import type { Mailer } from '../auth/auth';
import { sendReminders } from '../modules/billing/service';

/** Daily (jobs/queue.ts SCHEDULES): a trial ending in three days, a licence ending in thirty (doc 18 §9). Each once. */
export function remindersJob(o: { db: Db; log: Logger; mailer: Mailer; origin: string; now?: () => Date }) {
  return async () => {
    const r = await sendReminders({ db: o.db, mailer: o.mailer, origin: o.origin, now: (o.now ?? (() => new Date()))() });
    o.log.info(r, 'billing.reminders_sent');
  };
}
