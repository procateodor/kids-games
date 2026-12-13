import { useId, type CSSProperties, type ReactNode } from 'react';
import { Link } from 'react-router';
import { Icon } from '@/ui/icons/Icon';
import { useInView, useTilt } from './motion';
import css from './GameTile.module.css';

export interface GameTileProps {
  to: string;
  title: string;
  tagline: string;
  chips: string[];
  /** Palette tokens of the painted square: its face and its darker bottom edge. */
  face: string;
  edge: string;
  scene: ReactNode;
  /** The scene's loop length in seconds (Diorama.tsx): the play ring pulses in step with it. */
  period?: number;
  /** The play button's tooltip („Intră”). */
  open: string;
  index: number;
  onOpen(): void;
}

/**
 * A „place in the glade”: a looping diorama on top, a frosted plate under its moving part with the title, the tagline
 * and the facts (all shown at rest), a tilt that follows the mouse. One focus stop: the title link, stretched over the whole square.
 */
export function GameTile({ to, title, tagline, chips, face, edge, scene, period, open, index, onOpen }: GameTileProps) {
  const tilt = useTilt<HTMLElement>(7);
  const [live, inView] = useInView<HTMLDivElement>({ live: true, margin: '0px' });
  const taglineId = useId();
  const style = { '--_tile': `var(${face})`, '--_tile-edge': `var(${edge})`, '--_i': index, '--_period': period ? `${period}s` : undefined } as CSSProperties;
  return (
    <article ref={tilt} className={css.tile} style={style} data-live={inView || undefined}>
      <div ref={live} className={css.stage} aria-hidden="true">
        <span className={css.pattern} />
        <div className={css.lift}>{scene}</div>
      </div>
      <div className={css.plate}>
        <h3 className={css.title}>
          <Link to={to} className={css.link} aria-describedby={taglineId} onClick={onOpen}>{title}</Link>
        </h3>
        <p id={taglineId} className={css.tagline}>{tagline}</p>
        <ul className={css.chips}>{chips.map((c) => <li key={c}>{c}</li>)}</ul>
        {/* the visible „play” affordance; the stretched title link is what takes the tap */}
        <span className={css.go} aria-hidden="true" title={open}><Icon name="play" size={26} /></span>
      </div>
      <span className={css.shine} aria-hidden="true" />
    </article>
  );
}
