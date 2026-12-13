import type { ReactNode } from 'react';
import clsx from 'clsx';
import css from './HillDisc.module.css';

/**
 * A round window on the glade (D-102): a sky and two hills in the `scene-*` tokens (day or night with the theme), with a
 * friend (or any art) standing on the near hill. `scene` is drawn over the whole disc on a 200 × 200 box (SVG children:
 * a signpost, a gate), behind the friend. Used by the empty and error states. Decorative.
 */
export function HillDisc({ children, scene, className, size = 'md', align = 'center' }: {
  children?: ReactNode; scene?: ReactNode; className?: string; size?: 'md' | 'lg';
  /** `start`: the friend steps to the left of the hill, leaving the right to the scene. */
  align?: 'center' | 'start';
}) {
  return (
    <div className={clsx(css.disc, size === 'lg' && css.lg, align === 'start' && css.start, className)} aria-hidden="true">
      <span className={css.sky}>
        <svg className={css.hills} viewBox="0 0 200 80" preserveAspectRatio="none" focusable="false">
          <path d="M0 34 C 40 14 80 14 120 28 C 150 38 175 22 200 20 V80 H0 Z" fill="var(--scene-hill-far)" />
          <path d="M0 52 C 50 38 110 40 150 50 C 170 55 188 50 200 46 V80 H0 Z" fill="var(--scene-hill-near)" />
          <path d="M0 52 C 50 38 110 40 150 50 C 170 55 188 50 200 46" fill="none" stroke="var(--highlight)" strokeWidth="2.5" />
        </svg>
      </span>
      {scene && <svg className={css.scene} viewBox="0 0 200 200" focusable="false">{scene}</svg>}
      {children && <div className={css.art}>{children}</div>}
    </div>
  );
}
