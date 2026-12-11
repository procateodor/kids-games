import type { Db } from '../db/client';
import type { Logger } from '../lib/logger';
import type { BillingProvider } from '../modules/billing/provider';
import { reconcile } from '../modules/billing/service';

/** Daily (jobs/queue.ts SCHEDULES): every subscription that is not over is compared with the provider (doc 18 §4). */
export function reconcileBillingJob(o: { db: Db; log: Logger; provider: BillingProvider | null; now?: () => Date }) {
  return async () => {
    if (!o.provider) { o.log.info('billing.reconcile_skipped'); return; }
    const r = await reconcile(o.db, o.provider, (o.now ?? (() => new Date()))());
    o.log.info(r, 'billing.reconciled');
  };
}
