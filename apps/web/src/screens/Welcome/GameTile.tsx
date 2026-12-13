import { useId, type ReactNode } from 'react';
import { Link } from 'react-router';
import { SlabTile } from '@/ui/SlabTile';
import { TagList } from '@/ui/Tag';
import css from '@/ui/SlabTile.module.css';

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
      action={<Link to={to} className={css.cover} aria-labelledby={titleId} aria-describedby={taglineId} title={open} onClick={onOpen} />}
      rows={<TagList variant="plain" items={chips} />}>
      <h3 id={titleId} className={css.title}>{title}</h3>
      <p id={taglineId} className={css.tagline}>{tagline}</p>
    </SlabTile>
  );
}
