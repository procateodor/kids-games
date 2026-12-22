import { cn } from '@poiana/ui';

const C = { tile: '#FFFFFF', edge: '#E5E5E5', wood: '#E8A33D', woodEdge: '#B0700F', pale: '#F4C473', paleEdge: '#C98B2B', green: '#58CC02', greenEdge: '#478700', gold: '#FFC800', shade: '#F0E2C8' };

/**
 * The Tower's game icon (original art; D-190): three planks stacked, each a little narrower than the one under it, and
 * a fourth on its way down with a star on it, on the white tile every game's icon has (D-140). Few, large shapes: it
 * is read at 32 px in the search. Flat: no shading, no highlight. 64 × 64.
 */
export function StackIcon({ className }: { className?: string }) {
  const plank = (x: number, y: number, w: number, face: string, edge: string) => (
    <g key={`${x}-${y}`}>
      <rect x={x} y={y + 2.5} width={w} height="8" rx="2.4" fill={edge} />
      <rect x={x} y={y} width={w} height="8" rx="2.4" fill={face} />
    </g>
  );
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={cn('pointer-events-none block', className)}>
      {/* the tile: its grey edge (2 round it, 5 below), then the white face */}
      <rect x="2" y="2" width="60" height="60" rx="17" fill={C.edge} />
      <rect x="4" y="4" width="56" height="53" rx="15" fill={C.tile} />
      {/* the tower */}
      {plank(11, 42, 42, C.wood, C.woodEdge)}
      {plank(14, 31.5, 36, C.pale, C.paleEdge)}
      {plank(17, 21, 30, C.wood, C.woodEdge)}
      {/* the plank coming down, a little to one side */}
      {plank(24, 7.5, 30, C.green, C.greenEdge)}
      <path d="m39 7.2 1.5 3 3.3.5-2.4 2.3.6 3.3-3-1.6-3 1.6.6-3.3-2.4-2.3 3.3-.5z" fill={C.gold} />
    </svg>
  );
}
