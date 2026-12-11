import clsx from 'clsx';
import css from './Progress.module.css';

/** "n of m" as dots: one per level of the game, from the level index (doc 12 §A.6). */
export function ProgressDots({ total, done, current, label, unit = 'px' }: {
  total: number; done: number[]; current?: number; label: string; unit?: 'px' | 'stage';
}) {
  return (
    <span className={clsx(css.dots, unit === 'stage' && css.stage)} role="img" aria-label={label}>
      {Array.from({ length: total }, (_, i) => {
        const order = i + 1;
        const state = order === current ? 'current' : done.includes(order) ? 'done' : 'rest';
        return <span key={order} className={css.dot} data-state={state} />;
      })}
    </span>
  );
}

export function ProgressBar({ value, max, label, segments }: { value: number; max: number; label: string; segments?: boolean }) {
  const pct = max === 0 ? 0 : Math.min(100, (value / max) * 100);
  return (
    <span className={clsx(css.bar, segments && css.segments)} role="progressbar" aria-valuenow={value} aria-valuemin={0}
      aria-valuemax={max} aria-label={label}
      style={segments ? { backgroundSize: `${100 / Math.max(max, 1)}% 100%` } : undefined}>
      <span className={css.fill} style={{ transform: `scaleX(${pct / 100})` }} />
    </span>
  );
}
