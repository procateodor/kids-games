import type { ReactNode } from 'react';
import clsx from 'clsx';
import css from './Progress.module.css';
import { AnimatedNumber } from './AnimatedNumber';

/**
 * "n of m" as dots, one per level of the game, from the level index (doc 12 §A.6). `variant="stones"` (D-102) draws
 * stepping stones: 20 units, the current one 28, done stones green; a `done` stone can carry a small sticker
 * (`marks`, keyed by level order; decorative). `unit="stage"` sizes in stage units for the HUD.
 */
export function ProgressDots({ total, done, current, label, unit = 'px', variant = 'dots', marks }: {
  total: number; done: number[]; current?: number; label: string; unit?: 'px' | 'stage'; variant?: 'dots' | 'stones';
  marks?: Partial<Record<number, ReactNode>>;
}) {
  return (
    <span className={clsx(css.dots, unit === 'stage' && css.stage, variant === 'stones' && css.stones)} role="img" aria-label={label}>
      {Array.from({ length: total }, (_, i) => {
        const order = i + 1;
        const state = order === current ? 'current' : done.includes(order) ? 'done' : 'rest';
        return <span key={order} className={css.dot} data-state={state}>{marks?.[order] && <span className={css.mark}>{marks[order]}</span>}</span>;
      })}
    </span>
  );
}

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
