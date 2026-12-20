import { cn } from '@poiana/ui';

/** The snake on the icon: from its tail, along the bottom, up and round, along the top to its head (rounded turns, as the game draws it). */
const BODY = 'M16 45H34.5a7.75 7.75 0 0 0 0-15.5H29.5a7.75 7.75 0 0 1 0-15.5H40';
const SPOTS: Array<[number, number]> = [[22, 45], [33, 45], [41.2, 37.2], [32, 29.5], [22.8, 21.8], [31, 14]];
const C = { tile: '#FFFFFF', edge: '#E5E5E5', body: '#79D634', spot: '#58CC02', ink: '#1B1B1F', cheek: '#FF8FC4', apple: '#FF4B4B', leaf: '#58CC02' };

/**
 * Snake's game icon (original art; D-138): the snake as the game draws it (a soft lime with darker spots, two dot
 * eyes, pink cheeks) and the red apple it is after, on a white tile, as the game's own board is (D-140), with a grey
 * line round it that is thicker below (the cards' and the plain keys' edge), so the tile reads on a white card too.
 * White in the night theme as well: it is the game's picture, not a surface. Flat: no shading, no highlight. 64 × 64.
 */
export function SnakeIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={cn('pointer-events-none block', className)}>
      {/* the tile: its grey edge (2 round it, 5 below), then the white face */}
      <rect x="2" y="2" width="60" height="60" rx="17" fill={C.edge} />
      <rect x="4" y="4" width="56" height="53" rx="15" fill={C.tile} />
      {/* the snake: one stroke, its spots, a round head */}
      <path d={BODY} fill="none" stroke={C.body} strokeWidth="9.5" strokeLinecap="round" strokeLinejoin="round" />
      <g fill={C.spot}>{SPOTS.map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.9" />)}</g>
      <ellipse cx="42" cy="14" rx="7" ry="6.6" fill={C.body} />
      <circle cx="44.2" cy="11.6" r="1.5" fill={C.ink} />
      <circle cx="44.2" cy="16.4" r="1.5" fill={C.ink} />
      <ellipse cx="40.6" cy="8.9" rx="1.5" ry="1" fill={C.cheek} />
      <ellipse cx="40.6" cy="19.1" rx="1.5" ry="1" fill={C.cheek} />
      {/* the apple it is after */}
      <circle cx="48.5" cy="45" r="6.2" fill={C.apple} />
      <path d="M48.9 38.8c.4-2.4 2-3.9 4.4-4.1-.2 2.4-1.9 3.9-4.4 4.1Z" fill={C.leaf} />
    </svg>
  );
}
