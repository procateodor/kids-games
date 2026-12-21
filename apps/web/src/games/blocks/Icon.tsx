import { cn } from '@poiana/ui';

const C = {
  tile: '#FFFFFF', edge: '#E5E5E5', soil: '#F0D2B3', soilLip: '#D9A877', hollow: '#E6BE96',
  green: ['#58CC02', '#478700'], blue: ['#1CB0F6', '#1482B8'], orange: ['#FF9600', '#C26400'], pink: ['#FF6FB5', '#B84F82'], gold: ['#FFC800', '#CD7900'],
  petal: '#FFFFFF', heart: '#FFC800',
} as const;

/** A cell of the plot: a small slab with its darker lip under it (the board's tiles are drawn the same way). */
function Slab({ x, y, tone }: { x: number; y: number; tone: readonly [string, string] }) {
  return (
    <>
      <rect x={x} y={y} width="11" height="11" rx="3" fill={tone[1]} />
      <rect x={x} y={y} width="11" height="8.600" rx="3" fill={tone[0]} />
    </>
  );
}

/**
 * Patches' game icon (original art; D-164), to the recipe the other games' icons follow: on the white tile (D-140), a
 * slab of soil with three beds by three; the top bed is planted from end to end and blooms, a flower opening on it;
 * under it a few patches planted and two hollows of free ground. Few, large shapes: it is read at 32 px in the
 * search. Flat. 64 × 64.
 */
export function BlocksIcon({ className }: { className?: string }) {
  const at = (i: number) => 14 + i * 12.200;
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={cn('pointer-events-none block', className)}>
      {/* the tile: its grey edge (2 round it, 5 below), then the white face */}
      <rect x="2" y="2" width="60" height="60" rx="17" fill={C.edge} />
      <rect x="4" y="4" width="56" height="53" rx="15" fill={C.tile} />
      {/* the plot on its lip */}
      <rect x="11" y="12.500" width="42" height="41" rx="9" fill={C.soilLip} />
      <rect x="11" y="10" width="42" height="41" rx="9" fill={C.soil} />
      {/* the top bed, full: three seedlings of one patch */}
      <Slab x={at(0)} y={at(0) - 1} tone={C.green} />
      <Slab x={at(1)} y={at(0) - 1} tone={C.green} />
      <Slab x={at(2)} y={at(0) - 1} tone={C.green} />
      {/* the rows under it: a corner, a pair, two hollows */}
      <Slab x={at(0)} y={at(1) - 1} tone={C.blue} />
      <rect x={at(1)} y={at(1) - 1} width="11" height="11" rx="3" fill={C.hollow} />
      <Slab x={at(2)} y={at(1) - 1} tone={C.orange} />
      <Slab x={at(0)} y={at(2) - 1} tone={C.blue} />
      <Slab x={at(1)} y={at(2) - 1} tone={C.blue} />
      <rect x={at(2)} y={at(2) - 1} width="11" height="11" rx="3" fill={C.hollow} />
      {/* the bloom over the full bed */}
      <g transform={`translate(${at(1) + 5.500} ${at(0) + 3.300})`}>
        {[0, 72, 144, 216, 288].map((a) => (
          <circle key={a} cx={Math.cos(((a - 90) * Math.PI) / 180) * 3.600} cy={Math.sin(((a - 90) * Math.PI) / 180) * 3.600} r="2.800" fill={C.petal} />
        ))}
        <circle r="2.300" fill={C.heart} />
      </g>
    </svg>
  );
}
