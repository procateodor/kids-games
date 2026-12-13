import clsx from 'clsx';
import { Icon } from './icons/Icon';
import { usePressed } from './usePressed';
import css from './PlayDisc.module.css';

export type PlayDiscSize = 'sm' | 'md' | 'lg';

/**
 * The round „play” on a game (D-098, D-104): a sun-yellow slab disc with its edge, the one sign a child reads as „press
 * here to play”. Decorative (`aria-hidden`): the tile or window it sits on is the action and carries the name.
 * `md` on every game tile (the landing and the games page alike), `lg` on the game page's window; classroom mode
 * makes both larger, to read from the back of the class.
 */
export function PlayDisc({ size = 'md', className }: { size?: PlayDiscSize; className?: string }) {
  return (
    <span className={clsx(css.disc, css[size], className)} aria-hidden="true">
      <Icon name="play" size={size === 'lg' ? 34 : size === 'sm' ? 24 : 30} />
    </span>
  );
}

export interface PlayDiscButtonProps {
  /** The button's name: what it plays („Continuă Drumul lui Țup, nivelul 3”). */
  'aria-label': string;
  onClick(): void;
  size?: PlayDiscSize;
  className?: string;
  [data: `data-${string}`]: string | undefined;
}

/**
 * The same disc as a button of its own, where the disc itself is the action (the library's „Continuă” plate): the same
 * sizes and classroom growth, and a press that sinks it onto its edge (the slab's travel). It reserves its edge's
 * height under it, so pressing never moves its neighbours.
 */
export function PlayDiscButton({ size = 'md', className, onClick, ...rest }: PlayDiscButtonProps) {
  const pressed = usePressed<HTMLButtonElement>();
  return (
    <button type="button" className={clsx(css.disc, css[size], css.button, className)} onClick={onClick} {...pressed} {...rest}>
      <Icon name="play" size={size === 'lg' ? 34 : size === 'sm' ? 24 : 30} />
    </button>
  );
}
