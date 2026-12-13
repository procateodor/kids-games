import type { CSSProperties, ReactNode } from 'react';
import clsx from 'clsx';
import { hasMascotHead, MascotHead } from './scenery/MascotHead';
import css from './MascotDisc.module.css';

export interface MascotDiscProps {
  /** A game's mascot (a `CharacterDef` id). One without a head glyph shows `fallback` (a small full character). */
  who: string;
  fallback?: ReactNode;
  /**
   * The scale: `sm` 40 px, `md` 56 px (a heading's friend: the report's cards, the album's bands), `lg` 72 px; classroom
   * mode enlarges all three, and the head glyph is 80 % of the disc. `fill` leaves the size to the caller's class (the
   * game's banner, in stage units); a number is a diameter in px (kept for older callers). Default `md`.
   */
  size?: 'sm' | 'md' | 'lg' | 'fill' | number;
  /** The head glyph's size in px (MascotHead's 48 × 48 box), for `fill` and a px size. */
  headSize?: number;
  /** A semantic colour variable name for the disc, e.g. '--status-success-bg'. Default '--selected-bg'. */
  tint?: string;
  /** Clip the art to the disc (default). Off where a badge sits on the rim (the banner's muted sign). */
  clip?: boolean;
  className?: string;
  /** Overlays drawn over the head (the banner's talking mouth, its muted badge). */
  children?: ReactNode;
  [data: `data-${string}`]: string | boolean | undefined;
}

/**
 * A friend's head in a tinted circle (D-102): a report card's heading, an album band's heading, the game banner's
 * speaker. Decorative (`aria-hidden`): the words next to it name the game.
 */
export function MascotDisc({ who, fallback, size = 'md', headSize, tint = '--selected-bg', clip = true, className, children, ...rest }: MascotDiscProps) {
  const px = typeof size === 'number';
  const scale = size === 'sm' || size === 'md' || size === 'lg' ? size : undefined;
  const style = { '--_tint': `var(${tint})`, ...(px ? { '--_size': `${size}px` } : null) } as CSSProperties;
  const head = headSize ?? (px ? Math.round(size * 0.8) : 48);
  return (
    <span className={clsx(css.disc, px && css.sized, scale && css[scale], clip && css.clip, className)} style={style} aria-hidden="true" {...rest}>
      {hasMascotHead(who) ? <MascotHead who={who} size={head} className={scale ? css.head : undefined} /> : fallback}
      {children}
    </span>
  );
}
