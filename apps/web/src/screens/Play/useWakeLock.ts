import { useEffect } from 'react';

/** Screen wake lock while a level is open in classroom mode; unsupported or denied is ignored (doc 10 §3.4). */
export function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active || !('wakeLock' in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let cancelled = false;
    const acquire = async () => {
      try { lock = await navigator.wakeLock.request('screen'); } catch { /* denied or unsupported */ }
      if (cancelled) void lock?.release();
    };
    const onVisible = () => { if (document.visibilityState === 'visible') void acquire(); };
    void acquire();
    document.addEventListener('visibilitychange', onVisible);
    return () => { cancelled = true; document.removeEventListener('visibilitychange', onVisible); void lock?.release(); };
  }, [active]);
}
