import type { ReactNode } from 'react';
import css from './EmptyState.module.css';

/** Nothing to show: art (a mascot), one sentence, one action (doc 12 §A.6). */
export function EmptyState({ art, text, action }: { art?: ReactNode; text: string; action?: ReactNode }) {
  return (
    <div className={css.empty}>
      {art && <div className={css.art} aria-hidden="true">{art}</div>}
      <p className={css.text}>{text}</p>
      {action}
    </div>
  );
}
