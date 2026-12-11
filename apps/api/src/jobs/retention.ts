import type { Db } from '../db/client';
import type { Logger } from '../lib/logger';
import { applyRetention } from '../modules/privacy/retention';

/** Daily (jobs/queue.ts SCHEDULES): rows past their retention period go (Phase 19 task 4); only counts are logged. */
export function retentionJob(o: { db: Db; log: Logger; now?: () => Date }) {
  return async () => {
    o.log.info(await applyRetention(o.db, (o.now ?? (() => new Date()))()), 'privacy.retention');
  };
}
