import type { ReactNode } from 'react';
import { BODY, type Made } from './art/metal';

// (one file for the drawings, whichever of them a page shows)
export { Medal } from './art';

/** Five points with soft corners, about the middle of a medal. */
const STAR = 'M32.0 17.3L36.1 26.1L45.8 27.3L38.7 34.0L40.5 43.5L32.0 38.8L23.5 43.5L25.3 34.0L18.2 27.3L27.9 26.1Z';

/** A medal of a hub card, too small for a picture and standing on the game's own: only what it is made of and a star in its darker tone, with a rim in the card's colour. */
export function Bare({ made, size }: { made: Made; size: number }): ReactNode {
  const body = BODY[made];
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden data-slot="medal" data-made={made} style={{ overflow: 'visible' }}>
      <g transform={body.fit}>
        <path d={body.shape} transform="translate(0 1.4)" strokeWidth={body.round + 12} strokeLinejoin="round" style={{ fill: 'var(--card)', stroke: 'var(--card)' }} />
        {body.draw(false)}
        <path d={STAR} fill={body.deep} stroke={body.deep} strokeWidth="4" strokeLinejoin="round" />
      </g>
    </svg>
  );
}
