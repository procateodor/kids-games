import { cn } from '@poiana/ui';

const C = { tile: '#FFFFFF', edge: '#E5E5E5', roof: '#FF4B4B', roofEdge: '#C11F1F', wall: '#1CB0F6', wallEdge: '#1482B8', sun: '#FFC800', sunEdge: '#CD7900', dash: '#AFAFAF' };

/**
 * Bits and Pieces' game icon (original art; D-203): a little house of two pieces, a red triangle on a blue square,
 * and a yellow circle on its way to the dashed outline that waits for it, on the white tile every game's icon has
 * (D-140). Few, large shapes: it is read at 32 px in the search. Flat: no shading, no highlight. 64 × 64.
 */
export function PiecesIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={cn('pointer-events-none block', className)}>
      {/* the tile: its grey edge (2 round it, 5 below), then the white face */}
      <rect x="2" y="2" width="60" height="60" rx="17" fill={C.edge} />
      <rect x="4" y="4" width="56" height="53" rx="15" fill={C.tile} />
      {/* the outline that waits */}
      <circle cx="46" cy="19" r="8" fill="none" stroke={C.dash} strokeWidth="2.6" strokeDasharray="4.6 3.8" strokeLinecap="round" />
      {/* the house: the wall, then the roof */}
      <rect x="11" y="31" width="24" height="20" rx="2.5" fill={C.wallEdge} />
      <rect x="11" y="28" width="24" height="20" rx="2.5" fill={C.wall} />
      <path d="M23 13.5 38 28.5H8Z" fill={C.roofEdge} stroke={C.roofEdge} strokeWidth="3" strokeLinejoin="round" transform="translate(0 2.5)" />
      <path d="M23 13.5 38 28.5H8Z" fill={C.roof} stroke={C.roof} strokeWidth="3" strokeLinejoin="round" />
      {/* the piece on its way */}
      <circle cx="47" cy="43" r="8" fill={C.sunEdge} />
      <circle cx="47" cy="40.5" r="8" fill={C.sun} />
    </svg>
  );
}
