import type { ReactNode } from 'react';
import clsx from 'clsx';
import css from './Callout.module.css';

export interface CalloutProps {
  children: ReactNode;
  /** `paper`: a white card lifted off the page (a note over a level trail); `plate`: the page's soft tinted plate. */
  tone?: 'paper' | 'plate';
  /** Announce it (`role="status"`, default). Off inside a live region that already announces it. */
  live?: boolean;
  as?: 'p' | 'span' | 'div';
  /** Position and offsets (a note over its stone) belong to the caller. */
  className?: string;
  [data: `data-${string}`]: string | undefined;
}

/**
 * A short note that appears where the child or the teacher just tapped (D-102): „Nivelul 2 nu a fost jucat încă.”, a
 * locked level's „Cere ajutorul unui adult”. Small words on a rounded plate, as wide as its words.
 */
export function Callout({ children, tone = 'paper', live = true, as: Tag = 'p', className, ...rest }: CalloutProps) {
  return (
    <Tag className={clsx(css.callout, css[tone], className)} role={live ? 'status' : undefined} {...rest}>
      {children}
    </Tag>
  );
}
