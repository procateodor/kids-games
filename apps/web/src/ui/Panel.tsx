import { useId, type ReactNode } from 'react';
import clsx from 'clsx';
import css from './Panel.module.css';

/**
 * A titled section of an adult page (account, school, admin): a raised card with a heading and its content in a column.
 * `tone="danger"` frames destructive actions (erase, close the account). The heading names the section (`aria-labelledby`).
 */
export function Panel({ title, children, actions, tone = 'default', headingLevel = 2, className, id, ...data }: {
  title: ReactNode; children: ReactNode; actions?: ReactNode; tone?: 'default' | 'danger'; headingLevel?: 2 | 3; className?: string; id?: string;
  /** Test ids and state markers (`data-testid`, `data-state`). */
  [data: `data-${string}`]: string | undefined;
}) {
  const headingId = useId();
  const H = `h${headingLevel}` as 'h2' | 'h3';
  return (
    <section id={id} aria-labelledby={headingId} className={clsx(css.panel, tone === 'danger' && css.danger, className)} {...data}>
      <div className={css.head}>
        <H id={headingId} className={css.title}>{title}</H>
        {actions && <div className={css.actions}>{actions}</div>}
      </div>
      {children}
    </section>
  );
}
