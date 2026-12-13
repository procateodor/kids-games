import type { ReactNode } from 'react';
import clsx from 'clsx';
import { Icon, type IconName } from './icons/Icon';
import css from './IconTile.module.css';

/** The semantic tint and ink pairs of a tile (D-098 „Pe scurt”): `neutral` is the sunken grey. */
export type IconTileTone = 'neutral' | 'info' | 'success' | 'brand' | 'retry';

export interface IconTileProps {
  /** An icon from the set, or any small decorative art in its place. */
  icon?: IconName;
  art?: ReactNode;
  tone?: IconTileTone;
  /** `sm` 40 px (a heading's tile), `md` 56 px (a stat tile; 44 px on a phone). */
  size?: 'sm' | 'md';
  /** With a label and a value the tile becomes a stat tile on paper: the icon tile, the label, the value, a line under it. */
  label?: ReactNode;
  value?: ReactNode;
  sub?: ReactNode;
  as?: 'div' | 'li';
  className?: string;
  [data: `data-${string}`]: string | undefined;
}

/**
 * The landing's tinted icon tile (D-098): a rounded square in a status tint with its icon in the matching ink. Alone it
 * is decoration (a settings group's heading, the adult row); with `label` and `value` it is a stat tile of the
 * teacher's report (the icon tile, the label, the value). Decorative: the words beside it carry the meaning.
 */
export function IconTile({ icon, art, tone = 'neutral', size = 'md', label, value, sub, as: Tag = 'div', className, ...rest }: IconTileProps) {
  const alone = label === undefined && value === undefined;
  const square = (
    <span className={clsx(css.square, css[size], alone && className)} data-tone={tone} aria-hidden="true" {...(alone ? rest : null)}>
      {art ?? (icon && <Icon name={icon} size={size === 'sm' ? 22 : 26} />)}
    </span>
  );
  if (alone) return square;
  return (
    <Tag className={clsx(css.stat, className)} {...rest}>
      {square}
      <span className={css.label}>{label}</span>
      <span className={css.value}>{value}</span>
      {sub && <span className={css.sub}>{sub}</span>}
    </Tag>
  );
}
