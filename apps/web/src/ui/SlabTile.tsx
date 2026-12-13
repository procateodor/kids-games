import type { CSSProperties, ReactNode } from 'react';
import clsx from 'clsx';
import { PlayDisc } from './PlayDisc';
import { useInView, useTilt } from './scenery/motion';
import css from './SlabTile.module.css';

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
  /** The plate's first row, beside the round play disc and centred with it: the title and the tagline. */
  children: ReactNode;
  /** A small label above the title, inside the plate (a „Nou” Tag). */
  flag?: ReactNode;
  /** The rows under it, across the plate's whole width: facts, progress. */
  rows?: ReactNode;
  className?: string;
  plateClassName?: string;
  goClassName?: string;
  tilt?: number;
  testId?: string;
}

/**
 * A „place in the glade” (D-098), the one tile of the landing and the library (D-102): a looping diorama on top, a
 * frosted plate under its moving part (first row: the title and tagline beside a round play disc, centred together;
 * then full-width rows for the facts and progress), a tilt that follows the mouse, a pressable
 * edge. The whole tile is one action (product owner): an empty link or button laid over the tile, the tile's child, not
 * the title's (the plate's backdrop-filter makes the plate the containing block of anything absolutely placed inside
 * it, so a link stretched from the title covered only the plate). Nothing interactive sits inside that action; a second
 * control (the library's „Detalii”) is a sibling above it.
 */
export function SlabTile({ face, edge, scene, period, index, action, extras, flag, children, rows, className, plateClassName, goClassName, tilt = 7, testId }: SlabTileProps) {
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
        <div className={css.head}>{flag && <span className={css.flag}>{flag}</span>}{children}</div>
        {/* the visible „play” affordance; the action over the tile is what takes the tap */}
        <PlayDisc size="sm" className={clsx(css.go, goClassName)} />
        {rows && <div className={css.rows}>{rows}</div>}
      </div>
      <span className={css.shine} aria-hidden="true" />
      {action}
      {extras}
    </article>
  );
}
