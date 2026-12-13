import type { ReactNode } from 'react';
import clsx from 'clsx';
import { Icon, type IconName } from './icons/Icon';
import css from './Tag.module.css';

/**
 * Tags (D-107): small flat labels, never pressed, so they have no edge. A tone says what the label is about:
 * `neutral` a fact (an age, a count), `new` something not yet played or just earned („Nou”), `brand` a subject,
 * `info` / `success` / `warning` / `retry` a status, `sun` a highlight, `glass` a label on painted scenery. `solid` is the strong form (a „Nou” on a picture);
 * `soft` (default) the tinted form for a row of facts. A tag placed on a corner of a tile takes its position from the
 * caller's `className`.
 */
export type TagTone = 'neutral' | 'new' | 'brand' | 'info' | 'success' | 'warning' | 'retry' | 'sun' | 'glass';

export function Tag({ children, tone = 'neutral', variant = 'soft', size = 'md', icon, className }: {
  children: ReactNode; tone?: TagTone; variant?: 'soft' | 'solid'; size?: 'sm' | 'md'; icon?: IconName; className?: string;
}) {
  return (
    <span className={clsx(css.tag, css[size], className)} data-tone={tone} data-variant={variant}>
      {icon && <Icon name={icon} size={size === 'sm' ? 14 : 16} />}
      <span>{children}</span>
    </span>
  );
}

/**
 * A wrapping row of tags. `variant="plain"`: the same facts as one quiet line of text with neutral middots (a game
 * tile's „3–6 ani · 7–10 ani · 15 niveluri”: pills were too busy on a card, D-108). `label` names the list.
 */
export function TagList({ items, tone = 'neutral', size = 'sm', variant = 'tags', label, className }: {
  items: string[]; tone?: TagTone; size?: 'sm' | 'md'; variant?: 'tags' | 'plain'; label?: string; className?: string;
}) {
  if (variant === 'plain')
    return (
      <ul className={clsx(css.plain, className)} aria-label={label}>
        {items.map((m) => <li key={m}>{m}</li>)}
      </ul>
    );
  return (
    <ul className={clsx(css.list, className)} aria-label={label}>
      {items.map((m) => <li key={m}><Tag tone={tone} size={size}>{m}</Tag></li>)}
    </ul>
  );
}
