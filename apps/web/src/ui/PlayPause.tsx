import clsx from 'clsx';
import { Icon } from './icons/Icon';
import pill from './Pill.module.css';
import css from './PlayPause.module.css';

/** The bottom-right placement of a play/pause control in its full-width section (from the window's edge). */
export const playPauseCorner = css.corner;

/**
 * The landing's play/pause control (the hero's motion switch and the sticker band's pause; D-109, D-111): the header's
 * grouped pill with one option, drawn with the navbar's own classes (Pill.module.css), so every state (rest, hover,
 * pressed, chosen, focus, high contrast, forced colours) is the navbar's by construction. The „pause” icon while the
 * motion runs, „play” once it is stopped, then the option is the chosen violet chip. `label` is its accessible name
 * (and tooltip); `pressed` makes it a toggle button with that one fixed name, for a caller whose name does not change.
 */
export function PlayPauseButton({ stopped, label, pressed, className, onClick }:
  { stopped: boolean; label: string; pressed?: boolean; className?: string; onClick(): void }) {
  return (
    <span className={clsx(pill.pill, css.ring, className)}>
      <button type="button" className={clsx(pill.option, pill.icon, css.option)} data-on={stopped || undefined} aria-pressed={pressed}
        aria-label={label} title={label} onClick={onClick}>
        <Icon name={stopped ? 'play' : 'pause'} size={24} />
      </button>
    </span>
  );
}
