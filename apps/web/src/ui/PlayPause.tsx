import clsx from 'clsx';
import { Icon } from './icons/Icon';
import css from './PlayPause.module.css';

/** The bottom-right placement of a play/pause disc in its full-width section (from the window's edge). */
export const playPauseCorner = css.corner;

/**
 * The landing's round play/pause disc (the hero's motion switch and the sticker band's pause share its look): the
 * „pause” icon while the motion runs, „play” once it is stopped. `label` is its accessible name (and tooltip);
 * `pressed` makes it a toggle button with that one fixed name, for a caller whose name does not change.
 */
export function PlayPauseButton({ stopped, label, pressed, className, onClick }:
  { stopped: boolean; label: string; pressed?: boolean; className?: string; onClick(): void }) {
  return (
    <button type="button" className={clsx(css.disc, className)} data-stopped={stopped || undefined} aria-pressed={pressed} aria-label={label} title={label} onClick={onClick}>
      <Icon name={stopped ? 'play' : 'pause'} size={22} />
    </button>
  );
}
