import { Icon } from './icons/Icon';
import css from './LockBadge.module.css';

/**
 * The only lock sign in the product (doc 22 §7.2, doc 18 §7; D-102): a small closed garden gate on the corner of a level
 * a plan opens, the same on the game's trail, the teacher's strip and the report. It never shines, glows or counts
 * down; tapped, it nudges like anything else that is not available (doc 08 §3). `nudge` changes to replay the nudge.
 * The badge takes 38 % of its node (LevelNode); `size` fixes the glyph in px, otherwise it is 62 % of the badge.
 */
export function LockBadge({ size, nudge = 0 }: { size?: number; nudge?: number }) {
  return (
    <span key={nudge} className={css.lock} data-nudge={nudge > 0 || undefined} data-sized={size ? '' : undefined} data-testid="lock-badge" aria-hidden="true">
      <Icon name="gate" size={size ?? 24} />
    </span>
  );
}
