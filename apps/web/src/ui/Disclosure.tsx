import type { ReactNode } from 'react';
import { Icon } from './icons/Icon';
import css from './Disclosure.module.css';

/** Native details/summary: works without any script (doc 12 §A.6). */
export function Disclosure({ summary, children, defaultOpen }: { summary: ReactNode; children: ReactNode; defaultOpen?: boolean }) {
  return (
    <details className={css.details} open={defaultOpen}>
      <summary className={css.summary}><span>{summary}</span><Icon name="chevron-down" size={24} className={css.chevron} /></summary>
      <div className={css.body}>{children}</div>
    </details>
  );
}
