import { Icon } from './icons/Icon';
import css from './LockBadge.module.css';

/**
 * The only lock in the product (doc 22 §7.2, doc 18 §7): a small padlock on a level a plan opens. It never shines,
 * glows or counts down; tapped, it nudges like anything else that is not available (doc 08 §3). `nudge` changes to
 * replay the nudge.
 */
export function LockBadge({ size, nudge = 0 }: { size: number; nudge?: number }) {
  return (
    <span key={nudge} className={css.lock} data-nudge={nudge > 0 || undefined} data-testid="lock-badge" aria-hidden="true">
      <Icon name="lock" size={size} />
    </span>
  );
}
