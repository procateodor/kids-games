import { cn } from '@poiana/ui';

const C = { tile: '#FFFFFF', edge: '#E5E5E5', red: '#FF4B4B', redEdge: '#C11F1F', gold: '#FFC800', goldEdge: '#CD7900', blue: '#1CB0F6', blueEdge: '#1482B8', green: '#58CC02', greenEdge: '#478700', purple: '#CE82FF', purpleEdge: '#8A4FB3', aim: '#9BDCFB' };

/**
 * Bubbles' game icon (original art; D-187): a small bunch of soap bubbles, the dotted way of the next one and the
 * green bubble on its way up, on the white tile every game's icon has (D-140). Few, large shapes: it is read at
 * 32 px in the search. Flat: no shading, no highlight. 64 × 64.
 */
export function BubblesIcon({ className }: { className?: string }) {
  const bubble = (x: number, y: number, face: string, edge: string, r = 7.5) => (
    <g key={`${x}-${y}`}>
      <circle cx={x} cy={y + 2} r={r} fill={edge} />
      <circle cx={x} cy={y} r={r} fill={face} />
    </g>
  );
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={cn('pointer-events-none block', className)}>
      {/* the tile: its grey edge (2 round it, 5 below), then the white face */}
      <rect x="2" y="2" width="60" height="60" rx="17" fill={C.edge} />
      <rect x="4" y="4" width="56" height="53" rx="15" fill={C.tile} />
      {/* the bunch: three above, two under them */}
      {bubble(16, 16, C.red, C.redEdge)}
      {bubble(32, 16, C.gold, C.goldEdge)}
      {bubble(48, 16, C.blue, C.blueEdge)}
      {bubble(24, 29.5, C.purple, C.purpleEdge)}
      {bubble(40, 29.5, C.green, C.greenEdge)}
      {/* the next bubble and the way it goes */}
      <path d="M27 47 37 39" fill="none" stroke={C.aim} strokeWidth="3.2" strokeLinecap="round" strokeDasharray="0.1 5.4" />
      {bubble(22, 47, C.green, C.greenEdge, 6.5)}
      <circle cx="22" cy="47" r="2.3" fill="#FFFFFF" />
    </svg>
  );
}
