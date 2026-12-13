import clsx from 'clsx';
import css from './Badge.module.css';

export type BadgeTone = 'action' | 'danger' | 'accent' | 'neutral';

/**
 * A notification badge (D-110): a count in a small round pill (22 px, at least as wide as tall), white-ringed so it
 * reads on any face. `max`: above it shows „9+”. Alone it is a plain marker; `Button`'s `badge` places one on the
 * button's top-right corner. Decorative by default (the control's own name carries the count); pass `label` for a
 * badge that is the only place the number is said.
 */
export function Badge({ count, max = 9, tone = 'action', label, className }: {
  count: number; max?: number; tone?: BadgeTone; label?: string; className?: string;
}) {
  if (count <= 0) return null;
  return (
    <span className={clsx(css.badge, className)} data-tone={tone} aria-hidden={label ? undefined : true} aria-label={label} role={label ? 'status' : undefined}>
      {count > max ? `${max}+` : count}
    </span>
  );
}
