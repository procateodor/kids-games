import type { ReactNode } from 'react';
import clsx from 'clsx';
import css from './ProgressDots.module.css';

/**
 * "n of m" as dots, one per level of the game, from the level index (doc 12 §A.6). (The play screen's stepping stones are its own level trail, engine-kit/hud, D-119.) A `done` dot can carry a small sticker
 * (`marks`, keyed by level order; decorative). `unit="stage"` sizes in stage units for the HUD.
 */
export function ProgressDots({ total, done, current, label, unit = 'px', marks }: {
  total: number; done: number[]; current?: number; label: string; unit?: 'px' | 'stage';
  marks?: Partial<Record<number, ReactNode>>;
}) {
  return (
    <span className={clsx(css.dots, unit === 'stage' && css.stage)} role="img" aria-label={label}>
      {Array.from({ length: total }, (_, i) => {
        const order = i + 1;
        const state = order === current ? 'current' : done.includes(order) ? 'done' : 'rest';
        return <span key={order} className={css.dot} data-state={state}>{marks?.[order] && <span className={css.mark}>{marks[order]}</span>}</span>;
      })}
    </span>
  );
}
