import { useId } from 'react';
import { cn } from '@poiana/ui';
import { treatArt } from './render/things';

const C = { tile: '#FFFFFF', edge: '#E5E5E5', glade: '#D7FFB8', straw: '#F2D29B', weave: '#D9AC66', lip: '#B98D55' };

/**
 * The Baskets' game icon (original art; D-166), to the recipe the other games' icons follow: on the white tile (D-140),
 * a round of the glade's pale green, and in front of it a straw basket with three of the treats standing up out of it
 * (a carrot, a strawberry, a raindrop: three shapes as well as three colours). Few, large shapes: it is read at 32 px in
 * the search. Flat. 64 × 64.
 */
export function SortIcon({ className }: { className?: string }) {
  const clip = useId();
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={cn('pointer-events-none block', className)}>
      <defs><clipPath id={clip}><circle cx="32" cy="30.500" r="22" /></clipPath></defs>
      {/* the tile: its grey edge (2 round it, 5 below), then the white face */}
      <rect x="2" y="2" width="60" height="60" rx="17" fill={C.edge} />
      <rect x="4" y="4" width="56" height="53" rx="15" fill={C.tile} />
      <circle cx="32" cy="30.500" r="22" fill={C.glade} />
      <g clipPath={`url(#${clip})`}>
        {/* the treats behind the rim, leaning out of the basket */}
        <g transform="translate(9.500 10) rotate(-14 10 10) scale(.36)">{treatArt(0)}</g>
        <g transform="translate(22 8.500) scale(.32)">{treatArt(4)}</g>
        <g transform="translate(33.500 11) rotate(12 10 10) scale(.33)">{treatArt(5)}</g>
      </g>
      {/* the basket: its lip, its straw body with two weave bands, and the rim over all */}
      <path d="M14 34h36l-3.200 16.500a5 5 0 0 1-4.900 4H22.100a5 5 0 0 1-4.900-4z" fill={C.lip} />
      <path d="M14 32h36l-3.200 16.500a5 5 0 0 1-4.900 4H22.100a5 5 0 0 1-4.900-4z" fill={C.straw} />
      <rect x="16" y="39" width="32" height="2.600" rx="1.300" fill={C.weave} />
      <rect x="17.500" y="45" width="29" height="2.600" rx="1.300" fill={C.weave} />
      <rect x="11.500" y="31.500" width="41" height="6" rx="3" fill={C.lip} />
      <rect x="11.500" y="29.500" width="41" height="6" rx="3" fill={C.weave} />
    </svg>
  );
}
