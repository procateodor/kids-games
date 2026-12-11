import type { Db } from '../db/client';
import type { Logger } from '../lib/logger';
import { expireDevices } from '../modules/devices/service';

/** Daily (jobs/queue.ts SCHEDULES): board sessions unused for 180 days end; pairings older than a day go (doc 16 §7). */
export function expireDevicesJob(o: { db: Db; log: Logger; now?: () => Date }) {
  return async () => {
    const r = await expireDevices(o.db, (o.now ?? (() => new Date()))());
    o.log.info(r, 'devices.expired');
  };
}
