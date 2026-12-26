import { useId } from 'react';
import type { Emblem } from './emblem';
import { FEATS } from './feats';
import { GAMES_ART } from './games';
import { BODY, type Made } from './metal';
import { print } from './print';

export type { Made };

const EMBLEMS: Readonly<Record<string, Emblem>> = { ...FEATS, ...GAMES_ART };
/** Under this many pixels a medal is drawn in its small form: fewer details, a larger picture. */
const SMALL = 44;

export interface MedalProps {
  /** A game's id (`sarpele`) or a feat's (`streak`). */
  id: string;
  /** What it is made of; null: not won yet, its empty shape with its picture as a pale print, waiting for its colours. */
  made: Made | null;
  /**
   * 0 to 1, for the medal to come: `made` in pale, with its colours risen from below as far as the child has got. Left out,
   * the medal is whole.
   */
  risen?: number;
  /** Its width and height in px. */
  size?: number;
  className?: string;
}

/**
 * A medal (D-270): the picture of what it is for, on a body of leaf, wood, silver, gold or crystal. Decoration only
 * (aria-hidden): what it says is said beside it. Nothing is drawn for an id that has none.
 */
export function Medal({ id, made, risen, size = 56, className }: MedalProps) {
  const clip = useId();
  const emblem = EMBLEMS[id];
  if (!emblem) return null;
  const fine = size >= SMALL;
  const body = BODY[made ?? 'leaf'];
  const k = fine ? 0.64 : 0.72;
  const place = `translate(${32 - 32 * k} ${31 - 32 * k}) scale(${k})`;
  // (the colours never stand quite empty once begun, nor quite full before they are)
  const share = made === null ? 0 : risen === undefined || risen >= 1 ? 1 : risen <= 0 ? 0 : 0.1 + 0.8 * risen;
  const top = 63.5 - 63 * share;
  // (the line of a medal to come is of its material, that of an empty place of its picture; mixed
  // with the page's ink it holds 3 to 1 and more on a light card and on a dark one)
  const edge = `color-mix(in srgb, ${made ? body.deep : emblem.hue} 64%, var(--heading))`;
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden data-slot="medal" data-medal={id} data-made={made ?? 'none'} className={className} style={{ flexShrink: 0, overflow: 'visible' }}>
      <g transform={body.fit}>
        {share < 1 && <>
          <path d={body.shape} strokeWidth={body.round + 2.4} strokeLinejoin="round" fill={emblem.hue} stroke={emblem.hue} style={{ fill: edge, stroke: edge }} />
          <path d={body.shape} strokeWidth={Math.max(0, body.round - 1.6)} strokeLinejoin="round" style={{ fill: 'var(--card)', stroke: 'var(--card)' }} />
          <circle cx="32" cy="31" r="21" fill="none" style={{ fill: `color-mix(in srgb, ${emblem.hue} 9%, var(--card))` }} />
          <g transform={place}>{print(emblem.art, emblem.hue)}</g>
        </>}
        {share > 0 && share < 1 && <clipPath id={clip}><path d={`M-4 ${top}q9-3.200 18 0t18 0 18 0 18 0V70H-4Z`} /></clipPath>}
        {share > 0 && <g clipPath={share < 1 ? `url(#${clip})` : undefined}>{body.draw(fine)}<g transform={place}>{emblem.art}</g></g>}
      </g>
    </svg>
  );
}
