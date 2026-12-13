import type { ReactNode } from 'react';
import { Icon } from './icons/Icon';
import css from './Banner.module.css';

/** A calm note on a page (doc 12; D-102): paper with a tinted icon tile, the landing's benefit-card language. */
export function Banner({ tone = 'info', children }: { tone?: 'info' | 'warning'; children: ReactNode }) {
  return (
    <div role="note" className={css.banner} data-tone={tone}>
      <span className={css.tile} aria-hidden="true"><Icon name={tone === 'info' ? 'info' : 'warning'} size={22} /></span>
      <span className={css.text}>{children}</span>
    </div>
  );
}
