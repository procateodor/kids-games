import type { ReactNode } from 'react';
import clsx from 'clsx';
import css from './ButtonRow.module.css';

/**
 * Buttons side by side (D-107): one row that never overflows. Each button grows with its words, so the one with the
 * longest label is the widest; when the row is too narrow, labels wrap inside their buttons (balanced, two lines at
 * most in practice) instead of pushing the row sideways. Every button in the row is as tall as the tallest.
 * `stack="phone"`: under 600 px the buttons stack, full width.
 */
export function ButtonRow({ children, align = 'start', stack = 'never', className }: {
  children: ReactNode; align?: 'start' | 'end' | 'stretch'; stack?: 'never' | 'phone'; className?: string;
}) {
  return <div className={clsx(css.row, css[align], stack === 'phone' && css.stackPhone, className)}>{children}</div>;
}
