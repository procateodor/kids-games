import { useId, type CSSProperties, type ReactNode } from 'react';
import { Link } from 'react-router';
import clsx from 'clsx';
import { Icon } from '@/ui/icons/Icon';
import { useInView, useTilt } from './motion';
import css from './GameTile.module.css';

/** The class of a slab tile's main action, laid over the whole tile (a link or a button; SlabTile's `action`). */
export const slabCover = css.cover;

export interface SlabTileProps {
  /** Palette tokens of the painted square: its face and its darker bottom edge. */
  face: string;
  edge: string;
  /** The picture on top (a diorama, or a mascot for a game without one). */
  scene: ReactNode;
  /** The scene's loop length in seconds (Diorama.tsx): the play ring pulses in step with it. */
  period?: number;
  index: number;
  /** The tile's one main action, laid over the whole tile: a link or a button with the class `slabCover`. */
  action: ReactNode;
  /** Anything placed on the tile above the action, outside it (a ribbon, a second control), positioned by the caller. */
  extras?: ReactNode;
  /** The plate's words (the round play disc is added after them). */
  children: ReactNode;
  className?: string;
  plateClassName?: string;
  goClassName?: string;
  tilt?: number;
  testId?: string;
}

/**
 * A „place in the glade” (D-098), the one tile of the landing and the library (D-102): a looping diorama on top, a
 * frosted plate under its moving part with the words and a round play disc, a tilt that follows the mouse, a pressable
 * edge. The whole tile is one action (product owner): an empty link or button laid over the tile, the tile's child, not
 * the title's (the plate's backdrop-filter makes the plate the containing block of anything absolutely placed inside
 * it, so a link stretched from the title covered only the plate). Nothing interactive sits inside that action; a second
 * control (the library's „Detalii”) is a sibling above it.
 */
export function SlabTile({ face, edge, scene, period, index, action, extras, children, className, plateClassName, goClassName, tilt = 7, testId }: SlabTileProps) {
  const tiltRef = useTilt<HTMLElement>(tilt);
  const [live, inView] = useInView<HTMLDivElement>({ live: true, margin: '0px' });
  const style = { '--_tile': `var(${face})`, '--_tile-edge': `var(${edge})`, '--_i': index, '--_period': period ? `${period}s` : undefined } as CSSProperties;
  return (
    <article ref={tiltRef} className={clsx(css.tile, className)} style={style} data-live={inView || undefined} data-testid={testId}>
      <div ref={live} className={css.stage} aria-hidden="true">
        <span className={css.pattern} />
        <div className={css.lift}>{scene}</div>
      </div>
      <div className={clsx(css.plate, plateClassName)}>
        {children}
        {/* the visible „play” affordance; the action over the tile is what takes the tap */}
        <span className={clsx(css.go, goClassName)} aria-hidden="true"><Icon name="play" size={26} /></span>
      </div>
      <span className={css.shine} aria-hidden="true" />
      {action}
      {extras}
    </article>
  );
}

export interface GameTileProps {
  to: string;
  title: string;
  tagline: string;
  chips: string[];
  face: string;
  edge: string;
  scene: ReactNode;
  period?: number;
  /** The tile's tooltip („Intră”). */
  open: string;
  index: number;
  onOpen(): void;
}

/** The landing's tile: the whole tile is a link to the game's page, named by the title and described by the tagline. */
export function GameTile({ to, title, tagline, chips, face, edge, scene, period, open, index, onOpen }: GameTileProps) {
  const titleId = useId();
  const taglineId = useId();
  return (
    <SlabTile face={face} edge={edge} scene={scene} period={period} index={index}
      action={<Link to={to} className={css.cover} aria-labelledby={titleId} aria-describedby={taglineId} title={open} onClick={onOpen} />}>
      <h3 id={titleId} className={css.title}>{title}</h3>
      <p id={taglineId} className={css.tagline}>{tagline}</p>
      <ul className={css.chips}>{chips.map((c) => <li key={c}>{c}</li>)}</ul>
    </SlabTile>
  );
}
