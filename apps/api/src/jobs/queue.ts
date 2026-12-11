import { PgBoss } from 'pg-boss';
import type { Logger } from '../lib/logger';

export type Handlers = Record<string, (data: object) => Promise<void>>;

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
export async function startQueue(url: string, log: Logger, handlers: Handlers | null): Promise<Queue> {
  const boss = new PgBoss({ connectionString: url, application_name: 'poiana-jobs', max: 4 });
  boss.on('error', (err) => log.error({ err: { name: err.name, message: err.message } }, 'queue.error'));
  let running = false;
  await boss.start();
  running = true;
  for (const [name, handle] of Object.entries(handlers ?? {})) {
    await boss.createQueue(name);
    await boss.work(name, async (jobs) => { for (const job of jobs) await handle(job.data as object); });
  }
  return {
    async send(queue, data, options = {}) { await boss.createQueue(queue); await boss.send(queue, data, options); },
    async stop() { running = false; await boss.stop({ graceful: true, timeout: 20_000 }); },
    started: () => running,
  };
}
