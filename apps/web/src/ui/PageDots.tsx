import clsx from 'clsx';
import css from './PageDots.module.css';

export interface PageDotsProps {
  /** How many pages (cards) there are. */
  count: number;
  /** The current one (0-based). */
  value: number;
  /** A dot was pressed: show that page. */
  onChange(index: number): void;
  /** The group's name: what the dots are for (e.g. „Alege cartonașul”). */
  label: string;
  /** Each dot's name: the page it shows (e.g. the card's title). */
  labelFor(index: number): string;
  /** `page` (default): on a plain page. `scene`: on painted scenery (the album's violet band), the dots in the scene's
   *  light text colour. */
  tone?: 'page' | 'scene';
  className?: string;
}

/**
 * Where a swipe row is: one dot per page, the current one long (`aria-current`). Each dot is a real button, 32 × 44 px,
 * named after its page. A resting dot keeps 3:1 against the page (--dot-rest, WCAG 1.4.11); the current one is also
 * longer, so the two never differ by colour alone. On a scene both are the scene's light text, the current one opaque
 * and long.
 */
export function PageDots({ count, value, onChange, label, labelFor, tone = 'page', className }: PageDotsProps) {
  return (
    <div className={clsx(css.dots, tone === 'scene' && css.scene, className)} role="group" aria-label={label}>
      {Array.from({ length: count }, (_, i) => (
        <button key={i} type="button" className={css.dot} aria-label={labelFor(i)} aria-current={i === value || undefined} onClick={() => onChange(i)} />
      ))}
    </div>
  );
}
