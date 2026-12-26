import { BODY, type Made } from './art/metal';

// (one file for the drawings, whichever of them a page shows)
export { Medal } from './art';

/** A medal of a hub card, too small for a picture and standing on the game's own: only what it is made of, with a rim in the card's colour. */
export function Bare({ made, size }: { made: Made; size: number }) {
  const body = BODY[made];
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden data-slot="medal" data-made={made} style={{ overflow: 'visible' }}>
      <g transform={body.fit}>
        <path d={body.shape} transform="translate(0 1.4)" strokeWidth={body.round + 12} strokeLinejoin="round" style={{ fill: 'var(--card)', stroke: 'var(--card)' }} />
        {body.draw(false)}
      </g>
    </svg>
  );
}
