import { useEffect, useState } from 'react';
import { usePerf } from '@/platform/perf/perf';
import css from './FpsMeter.module.css';

/**
 * The development FPS meter of doc 11 §D.4, toggled with `?fps=1`: current and minimum frames per second over
 * half-second windows, and the `data-perf` state. Exists only in development and VITE_DEV_TOOLS builds.
 */
export default function FpsMeter() {
  const mode = usePerf((p) => p.mode);
  const [now, setNow] = useState(0);
  const [min, setMin] = useState<number | null>(null);
  useEffect(() => {
    let frames = 0;
    let from = performance.now();
    let id = requestAnimationFrame(function tick(t) {
      frames++;
      if (t - from >= 500) {
        const fps = Math.round((frames * 1000) / (t - from));
        setNow(fps);
        if (!document.hidden) setMin((m) => (m === null ? fps : Math.min(m, fps)));
        frames = 0;
        from = t;
      }
      id = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(id);
  }, []);
  return (
    <div className={css.meter} aria-hidden="true" data-testid="fps-meter">
      {now} fps · min {min ?? '—'} · perf {mode}
    </div>
  );
}
