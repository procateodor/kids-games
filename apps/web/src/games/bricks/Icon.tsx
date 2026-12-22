import { cn } from '@poiana/ui';

const C = { tile: '#FFFFFF', edge: '#E5E5E5', red: '#FF4B4B', redEdge: '#C11F1F', gold: '#FFC800', goldEdge: '#CD7900', blue: '#1CB0F6', blueEdge: '#1482B8', green: '#58CC02', greenEdge: '#478700', purple: '#CE82FF', purpleEdge: '#8A4FB3', wood: '#E08A1E', woodEdge: '#A85F0A', ball: '#14303F', trail: '#B9E6FC' };

/**
 * The Wall's game icon (original art; D-184): three rows of toy blocks, one of them knocked out, the ball on its way
 * back up from the plank, on the white tile every game's icon has (D-140). Few, large shapes: it is read at 32 px in
 * the search. Flat: no shading, no highlight. 64 × 64.
 */
export function BricksIcon({ className }: { className?: string }) {
  const block = (x: number, y: number, face: string, edge: string) => (
    <g key={`${x}-${y}`}>
      <rect x={x} y={y + 2} width="14" height="8" rx="2.4" fill={edge} />
      <rect x={x} y={y} width="14" height="8" rx="2.4" fill={face} />
    </g>
  );
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={cn('pointer-events-none block', className)}>
      {/* the tile: its grey edge (2 round it, 5 below), then the white face */}
      <rect x="2" y="2" width="60" height="60" rx="17" fill={C.edge} />
      <rect x="4" y="4" width="56" height="53" rx="15" fill={C.tile} />
      {/* the wall: one block is gone */}
      {block(9, 10, C.red, C.redEdge)}
      {block(25, 10, C.gold, C.goldEdge)}
      {block(41, 10, C.blue, C.blueEdge)}
      {block(9, 22, C.green, C.greenEdge)}
      {block(41, 22, C.purple, C.purpleEdge)}
      {/* the ball, and the way it came */}
      <path d="M22 46 31.5 33" fill="none" stroke={C.trail} strokeWidth="3.4" strokeLinecap="round" strokeDasharray="0.1 5.6" />
      <circle cx="33" cy="31" r="4.4" fill={C.ball} />
      {/* the plank */}
      <rect x="12" y="48" width="26" height="6" rx="3" fill={C.woodEdge} />
      <rect x="12" y="46" width="26" height="6" rx="3" fill={C.wood} />
    </svg>
  );
}
