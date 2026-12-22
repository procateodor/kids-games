import { cn } from '@poiana/ui';

const C = { tile: '#FFFFFF', edge: '#E5E5E5', red: '#FF4B4B', redLight: '#FF9A9A', leaf: '#58CC02', leafEdge: '#478700', stem: '#7A4A12', wicker: '#E0A04A', wickerEdge: '#A8691A', rim: '#F0BE78', rimEdge: '#C4873A', gold: '#FFC800' };

/**
 * The Harvest's game icon (original art; D-185): a wicker basket with an apple falling into it and a golden one
 * already inside, on the white tile every game's icon has (D-140). Few, large shapes: it is read at 32 px in the
 * search. Flat: no shading, no highlight. 64 × 64.
 */
export function CatchIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={cn('pointer-events-none block', className)}>
      {/* the tile: its grey edge (2 round it, 5 below), then the white face */}
      <rect x="2" y="2" width="60" height="60" rx="17" fill={C.edge} />
      <rect x="4" y="4" width="56" height="53" rx="15" fill={C.tile} />
      {/* the apple on its way down, with its stalk and leaf */}
      <path d="M32 14v-4" fill="none" stroke={C.stem} strokeWidth="2.6" strokeLinecap="round" />
      <path d="M33 11c2.5-4 7-4.5 9.5-2.5-2 3.5-6 4.5-9.5 2.5z" fill={C.leaf} />
      <circle cx="32" cy="22" r="9.5" fill={C.red} />
      <path d="M26.5 19.5c.6-2 2-3.3 3.8-3.9" fill="none" stroke={C.redLight} strokeWidth="2.2" strokeLinecap="round" />
      {/* what is in the basket already */}
      <circle cx="23" cy="38" r="6" fill={C.gold} />
      <circle cx="41.5" cy="38.5" r="5.5" fill={C.red} />
      {/* the basket: its body on its lip, the weave, the rim */}
      <path d="M13 39h38l-4.2 12.4a4 4 0 0 1-3.8 2.7H21a4 4 0 0 1-3.8-2.7z" fill={C.wickerEdge} />
      <path d="M13 37h38l-4.2 12.4a4 4 0 0 1-3.8 2.7H21a4 4 0 0 1-3.8-2.7z" fill={C.wicker} />
      <path d="M16.5 44.5h31" fill="none" stroke={C.wickerEdge} strokeWidth="2" strokeLinecap="round" />
      <rect x="10.5" y="36.5" width="43" height="6" rx="3" fill={C.rimEdge} />
      <rect x="10.5" y="35" width="43" height="6" rx="3" fill={C.rim} />
    </svg>
  );
}
