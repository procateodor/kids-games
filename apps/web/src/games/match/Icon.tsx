import { cn } from '@poiana/ui';

const C = { tile: '#FFFFFF', edge: '#E5E5E5', wood: '#E08A1E', woodEdge: '#A85F0A', well: '#FBE7C8', lime: '#8ACB01', limeEdge: '#478700', blue: '#1CB0F6', blueEdge: '#1482B8', red: '#FF4B4B', redEdge: '#C11F1F', stem: '#7A4A12', spark: '#FFC800' };

/**
 * The Orchard's game icon (original art; D-188): a wooden crate with three green apples lined up across it, a drop
 * and a strawberry beside them, on the white tile every game's icon has (D-140). Few, large shapes: it is read at
 * 32 px in the search. Flat: no shading, no highlight. 64 × 64.
 */
export function MatchIcon({ className }: { className?: string }) {
  const apple = (x: number, y: number) => (
    <g key={`${x}-${y}`}>
      <rect x={x - 1} y={y - 8.5} width="2" height="4" rx="1" fill={C.stem} />
      <circle cx={x} cy={y + 1.2} r="5.6" fill={C.limeEdge} />
      <circle cx={x} cy={y} r="5.6" fill={C.lime} />
    </g>
  );
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={cn('pointer-events-none block', className)}>
      {/* the tile: its grey edge (2 round it, 5 below), then the white face */}
      <rect x="2" y="2" width="60" height="60" rx="17" fill={C.edge} />
      <rect x="4" y="4" width="56" height="53" rx="15" fill={C.tile} />
      {/* the crate, and its two rows of wells */}
      <rect x="9" y="13" width="46" height="38" rx="8" fill={C.woodEdge} />
      <rect x="9" y="10" width="46" height="38" rx="8" fill={C.wood} />
      <rect x="12" y="13" width="40" height="15" rx="5" fill={C.well} />
      <rect x="12" y="30" width="40" height="15" rx="5" fill={C.well} />
      {/* above: a drop and a strawberry that do not match */}
      <path d="M19 15c2.6 3.4 4.4 5.2 4.4 7.4a4.4 4.4 0 0 1-8.8 0c0-2.200 1.800-4 4.400-7.400Z" fill={C.blue} />
      <path d="M32 26.500c-3.600-1.600-6-4.400-5.400-7.600.5-2.600 3.600-3 5.400-1.300 1.800-1.700 4.900-1.300 5.400 1.300.6 3.200-1.800 6-5.400 7.600Z" fill={C.red} />
      <path d="M45 15c2.6 3.4 4.4 5.2 4.4 7.4a4.4 4.4 0 0 1-8.800 0c0-2.200 1.800-4 4.400-7.400Z" fill={C.blue} />
      {/* below: three apples in a row */}
      {apple(19, 38)}
      {apple(32, 38)}
      {apple(45, 38)}
    </svg>
  );
}
