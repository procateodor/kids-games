import type { ReactNode } from 'react';
import { Button } from './Button';
import css from './ErrorPanel.module.css';

export interface ErrorAction { label: string; onAction: () => void; primary?: boolean }

/**
 * Every recoverable error, shell and Play (doc 12 §B.12). The only place `--status-error-line` appears.
 * `heading` makes the message the page's h1 (the not-found screen, which has no other heading).
 */
export function ErrorPanel({ message, actions, art, heading }: { message: string; actions: ErrorAction[]; art?: ReactNode; heading?: boolean }) {
  const Message = heading ? 'h1' : 'p';
  const sorted = [...actions].sort((a, b) => Number(!!b.primary) - Number(!!a.primary));
  return (
    <div className={css.panel} role="alert">
      {art && <div className={css.art} aria-hidden="true">{art}</div>}
      <Message className={css.message}>{message}</Message>
      <div className={css.actions}>
        {sorted.map((a, i) => (
          <Button key={a.label} variant={a.primary || (i === 0 && !sorted.some((x) => x.primary)) ? 'primary' : 'quiet'}
            autoFocus={i === 0} onClick={a.onAction}>{a.label}</Button>
        ))}
      </div>
    </div>
  );
}
