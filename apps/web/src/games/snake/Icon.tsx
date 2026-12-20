import { cn } from '@poiana/ui';

/** The snake on the icon: from its tail, along the bottom, up and round, along the top to its head (rounded turns, as the game draws it). */
const BODY = 'M16.5 43H30a5.75 5.75 0 0 0 0-11.5H25.5a5.75 5.75 0 0 1 0-11.5H33';
const SPOTS: Array<[number, number]> = [[20, 43], [27.5, 43], [35.75, 37.25], [27.75, 31.5], [19.75, 25.75], [27, 20]];
const C = { tile: '#FFFFFF', edge: '#E5E5E5', meadow: '#FFF1C2', body: '#79D634', spot: '#58CC02', ink: '#1B1B1F', cheek: '#FF8FC4', apple: '#FF4B4B', leaf: '#58CC02' };

/**
 * Snake's game icon (original art; D-138, redrawn in D-153 to the recipe the other games' icons follow): on the white
 * tile every game's icon has (D-140), a round of colour behind (a sunny meadow, as the rocket and the car have their
 * sky), the snake as the game draws it (a soft lime with darker spots, two dot eyes, pink cheeks) at the middle, and
 * what it is after, the red apple, ahead of it at the top right, where the firefly and the acorn are. White in the
 * night theme as well: it is the game's picture, not a surface. Flat: no shading, no highlight. 64 × 64.
 */
export function SnakeIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={cn('pointer-events-none block', className)}>
      {/* the tile: its grey edge (2 round it, 5 below), then the white face */}
      <rect x="2" y="2" width="60" height="60" rx="17" fill={C.edge} />
      <rect x="4" y="4" width="56" height="53" rx="15" fill={C.tile} />
      {/* a round of meadow behind it */}
      <circle cx="32" cy="30.5" r="22" fill={C.meadow} />
      {/* the apple ahead */}
      <circle cx="49.5" cy="15.5" r="5.6" fill={C.apple} />
      <path d="M49.8 9.9c.3-2.200 1.800-3.500 4-3.700-.2 2.200-1.700 3.500-4 3.700Z" fill={C.leaf} />
      {/* the snake: one stroke, its spots, a round head */}
      <path d={BODY} fill="none" stroke={C.body} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
      <g fill={C.spot}>{SPOTS.map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.6" />)}</g>
      <ellipse cx="35" cy="20" rx="6" ry="5.6" fill={C.body} />
      <circle cx="36.9" cy="18" r="1.3" fill={C.ink} />
      <circle cx="36.9" cy="22" r="1.3" fill={C.ink} />
      <ellipse cx="33.8" cy="15.7" rx="1.3" ry=".9" fill={C.cheek} />
      <ellipse cx="33.8" cy="24.3" rx="1.3" ry=".9" fill={C.cheek} />
    </svg>
  );
}
