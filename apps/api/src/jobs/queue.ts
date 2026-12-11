import { PgBoss, type QueueOptions } from 'pg-boss';
import type { Logger } from '../lib/logger';

export type Handlers = Record<string, (data: object) => Promise<void>>;

/**
 * Per-queue settings (doc 16 §7). `email.send` carries an address and a one-time link, so a finished job is deleted
 * after an hour and an unstarted one after a day; a failure is retried with backoff.
 */
export const QUEUE_OPTIONS: Record<string, QueueOptions> = {
  'email.send': { retryLimit: 5, retryDelay: 30, retryBackoff: true, retentionSeconds: 86_400, deleteAfterSeconds: 3_600, expireInSeconds: 120 },
  'privacy.export': { retryLimit: 3, retryDelay: 60, retryBackoff: true, deleteAfterSeconds: 3_600, expireInSeconds: 600 },
};

/** Recurring jobs (doc 16 §7), in UTC: the job runs on one instance whatever the number of processes. */
export const SCHEDULES: Record<string, string> = {
  'devices.expire': '17 3 * * *',
  'billing.reconcile': '43 4 * * *',
  'billing.reminders': '11 9 * * *',
  'privacy.deletions': '7 * * * *',
  'privacy.retention': '29 2 * * *',
};

export interface Queue {
  send(queue: string, data: object, options?: { singletonKey?: string; startAfter?: Date }): Promise<void>;
  stop(): Promise<void>;
  started(): boolean;
}

/**
 * The Postgres job queue (doc 15 §1, doc 16 §7.1). The queue names and handlers of doc 16 §7 belong to the features
 * that need them; Phase 13 starts the queue so that sending works and readiness can check it. With `handlers` null
 * (`JOBS_ENABLED=false`) this instance sends jobs but works none.
 */
export async function startQueue(url: string, log: Logger, handlers: Handlers | null, report?: (err: unknown, job: string) => void): Promise<Queue> {
  const boss = new PgBoss({ connectionString: url, application_name: 'poiana-jobs', max: 4 });
  boss.on('error', (err) => log.error({ err: { name: err.name, message: err.message } }, 'queue.error'));
  let running = false;
  await boss.start();
  running = true;
  for (const [name, handle] of Object.entries(handlers ?? {})) {
    await boss.createQueue(name, QUEUE_OPTIONS[name]);
    // A failing job is reported (lib/sentry.ts) and rethrown, so the queue's retries still apply.
    await boss.work(name, async (jobs) => {
      for (const job of jobs) {
        try { await handle(job.data as object); } catch (err) { report?.(err, name); throw err; }
      }
    });
    if (SCHEDULES[name]) await boss.schedule(name, SCHEDULES[name], {}, { tz: 'UTC' });
  }
  return {
    async send(queue, data, options = {}) { await boss.createQueue(queue, QUEUE_OPTIONS[queue]); await boss.send(queue, data, options); },
    async stop() { running = false; await boss.stop({ graceful: true, timeout: 20_000 }); },
    started: () => running,
  };
}
