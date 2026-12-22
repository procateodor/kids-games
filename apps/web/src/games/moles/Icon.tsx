import { cn } from '@poiana/ui';

const C = { tile: '#FFFFFF', edge: '#E5E5E5', mound: '#D9B48A', moundEdge: '#A87C4F', hole: '#4A2E14', mole: '#7C4A1C', belly: '#D2B193', nose: '#FF6FB5', paw: '#FFB3D6', tooth: '#FFFFFF', eye: '#1D1A22', leaf: '#58CC02', leafEdge: '#478700', carrot: '#FF9600' };

/**
 * The Moles' game icon (original art; D-186): a mole with a pink nose and two teeth looking out of its burrow, a
 * carrot's leaves beside it, on the white tile every game's icon has (D-140). Few, large shapes: it is read at 32 px
 * in the search. Flat: no shading, no highlight. 64 × 64.
 */
export function MolesIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={cn('pointer-events-none block', className)}>
      {/* the tile: its grey edge (2 round it, 5 below), then the white face */}
      <rect x="2" y="2" width="60" height="60" rx="17" fill={C.edge} />
      <rect x="4" y="4" width="56" height="53" rx="15" fill={C.tile} />
      {/* a carrot's leaves, behind the mound */}
      <path d="M49 37 C47 28 49 22 53 19 C55 25 54 31 51 37Z" fill={C.leaf} />
      <path d="M47 38 C43 32 42 27 43 23 C47 26 49 31 50 38Z" fill={C.leafEdge} />
      {/* the mound and its hole */}
      <ellipse cx="32" cy="46" rx="23" ry="8.5" fill={C.moundEdge} />
      <ellipse cx="32" cy="43.5" rx="23" ry="8.5" fill={C.mound} />
      <ellipse cx="32" cy="42" rx="16" ry="5.4" fill={C.hole} />
      {/* the mole, out to its shoulders */}
      <path d="M19.5 42 V26.5 a12.5 12.5 0 0 1 25 0 V42 Q32 48.5 19.5 42Z" fill={C.mole} />
      <ellipse cx="32" cy="32.5" rx="6.6" ry="4.8" fill={C.belly} />
      <rect x="29.4" y="32.4" width="5.2" height="4.6" rx="1" fill={C.tooth} />
      <rect x="31.7" y="33" width="0.6" height="4" fill={C.belly} />
      <ellipse cx="32" cy="30.6" rx="3.1" ry="2.3" fill={C.nose} />
      <circle cx="26.6" cy="25.6" r="1.7" fill={C.eye} />
      <circle cx="37.4" cy="25.6" r="1.7" fill={C.eye} />
      {/* the mound's front edge, over the mole, and its paws on it */}
      <path d="M9 43.5 a23 8.5 0 0 0 46 0 h-7 a16 5.4 0 0 1 -32 0Z" fill={C.mound} />
      <ellipse cx="20.5" cy="43.4" rx="3.6" ry="2.3" fill={C.paw} />
      <ellipse cx="43.5" cy="43.4" rx="3.6" ry="2.3" fill={C.paw} />
    </svg>
  );
}
