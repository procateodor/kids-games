import clsx from 'clsx';
import css from './MetaList.module.css';

/**
 * A row of short facts with hairline dividers („3–6 ani | 7–10 ani | 15 niveluri”), plain text on any surface. Every
 * item carries its divider on the left; the list starts one gap early and clips, so the first item of each line has none.
 */
export function MetaList({ items, className, label }: { items: string[]; className?: string; label?: string }) {
  return <ul className={clsx(css.list, className)} aria-label={label}>{items.map((m) => <li key={m}>{m}</li>)}</ul>;
}
