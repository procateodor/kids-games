import clsx from 'clsx';
import css from './Progress.module.css';
import { AnimatedNumber } from './AnimatedNumber';

/**
 * A progress bar (10 px, D-102), optionally with its „1/15” beside it (`showValue`). `segments` marks each step.
 */
export function ProgressBar({ value, max, label, segments, showValue }: { value: number; max: number; label: string; segments?: boolean; showValue?: boolean }) {
  const pct = max === 0 ? 0 : Math.min(100, (value / max) * 100);
  const bar = (
    <span className={clsx(css.bar, segments && css.segments)} role="progressbar" aria-valuenow={value} aria-valuemin={0}
      aria-valuemax={max} aria-label={label}
      style={segments ? { backgroundSize: `${100 / Math.max(max, 1)}% 100%` } : undefined}>
      <span className={css.fill} style={{ transform: `scaleX(${pct / 100})` }} />
    </span>
  );
  if (!showValue) return bar;
  return <span className={css.row}>{bar}<span className={css.value} aria-hidden="true"><AnimatedNumber value={value} />/{max}</span></span>;
}
