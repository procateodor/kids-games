import { FLAG_KEYS, type FeatureFlags } from '@poiana/shared';
import type { Db } from '../db/client';
import { featureSwitch } from '../db/schema';

export interface Switches {
  /** The in-process copy, at most 30 s old: the table's rows over the configuration's defaults. */
  current(): FeatureFlags;
  /** Reads the table now, then every `everyMs`; returns the stop function. */
  start(onError: (err: unknown) => void, everyMs?: number): Promise<() => void>;
  refresh(): Promise<void>;
  set(key: keyof FeatureFlags, enabled: boolean): Promise<void>;
}

/**
 * Feature switches (doc 16 §3.2, doc 15 §6): defaults from `FLAG_*` variables, a row in `feature_switch` wins, so a switch
 * can be changed without a deploy. The audit row of doc 16 §3.2 arrives with `audit_log` (D-066); the back-office screen in Phase 19.
 */
export function createSwitches(db: Db, defaults: FeatureFlags): Switches {
  let copy: FeatureFlags = { ...defaults };
  const refresh = async () => {
    const rows = await db.select().from(featureSwitch);
    const next = { ...defaults };
    for (const r of rows) if ((FLAG_KEYS as string[]).includes(r.key)) next[r.key as keyof FeatureFlags] = r.enabled;
    copy = next;
  };
  return {
    current: () => copy,
    refresh,
    async start(onError, everyMs = 30_000) {
      try { await refresh(); } catch (e) { onError(e); }
      const timer = setInterval(() => { refresh().catch(onError); }, everyMs);
      timer.unref();
      return () => clearInterval(timer);
    },
    async set(key, enabled) {
      await db.insert(featureSwitch).values({ key, enabled }).onConflictDoUpdate({ target: featureSwitch.key, set: { enabled, updatedAt: new Date() } });
      await refresh();
    },
  };
}
