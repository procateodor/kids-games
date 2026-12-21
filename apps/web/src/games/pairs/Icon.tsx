import { useId } from 'react';
import { cn } from '@poiana/ui';

const C = { tile: '#FFFFFF', edge: '#E5E5E5', meadow: '#D7FFB8', back: '#58CC02', lip: '#478700', petal: '#79D634', face: '#FFFFFF', gold: '#FFC800', goldLip: '#CD7900', mimi: '#FF6FB5', bow: '#FF4B4B', ink: '#1D1A22' };

/**
 * Pairs' game icon (original art; D-163), to the recipe the other games' icons follow: on the white tile (D-140), a
 * round of meadow behind, and on it the game in two cards: one lying face down, with the flower every back wears,
 * and one turned up in the gold frame of a pair found, Mimi the heart on it. Few, large shapes: it is read at 32 px in
 * the search. Flat. 64 × 64.
 */
export function PairsIcon({ className }: { className?: string }) {
  const clip = useId();
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={cn('pointer-events-none block', className)}>
      <defs><clipPath id={clip}><rect x="4" y="4" width="56" height="53" rx="15" /></clipPath></defs>
      {/* the tile: its grey edge (2 round it, 5 below), then the white face */}
      <rect x="2" y="2" width="60" height="60" rx="17" fill={C.edge} />
      <rect x="4" y="4" width="56" height="53" rx="15" fill={C.tile} />
      <circle cx="32" cy="30.500" r="22" fill={C.meadow} />
      <g clipPath={`url(#${clip})`}>
        {/* the card face down */}
        <g transform="rotate(-12 23 31)">
          <rect x="11.500" y="17.500" width="23" height="30" rx="5.500" fill={C.lip} />
          <rect x="11.500" y="15" width="23" height="30" rx="5.500" fill={C.back} />
          <g fill={C.petal}><circle cx="23" cy="25.200" r="3.700" /><circle cx="27.800" cy="30" r="3.700" /><circle cx="23" cy="34.800" r="3.700" /><circle cx="18.200" cy="30" r="3.700" /></g>
          <circle cx="23" cy="30" r="2.800" fill={C.meadow} />
        </g>
        {/* the card turned up: Mimi, in a found pair's gold */}
        <g transform="rotate(10 42 32)">
          <rect x="30" y="19.500" width="24" height="31" rx="6" fill={C.goldLip} />
          <rect x="30" y="16.500" width="24" height="31" rx="6" fill={C.gold} />
          <rect x="32.600" y="19.100" width="18.800" height="25.800" rx="3.800" fill={C.face} />
          <g transform="translate(42 32.600) scale(1.080)">
            <path d="M0 7C-2.800 4.800-7 2-7-2.500C-7-5.300-5.100-7-2.950-7C-1.500-7-.400-6.150 0-5.050C.400-6.150 1.500-7 2.950-7C5.100-7 7-5.300 7-2.500C7 2 2.800 4.800 0 7Z" fill={C.mimi} />
            <circle cx="-2.300" cy="-1.300" r=".950" fill={C.ink} />
            <circle cx="2.300" cy="-1.300" r=".950" fill={C.ink} />
            <path d="M-1 1.300q1 1.100 2 0" fill="none" stroke={C.ink} strokeWidth=".750" strokeLinecap="round" />
            <g transform="translate(4.600 -6.200) rotate(16)">
              <path d="M0 0C-1.500-2.100-3.300-1.500-3.100 0C-3.300 1.500-1.500 2.100 0 0ZM0 0C1.500-2.100 3.300-1.500 3.100 0C3.300 1.500 1.500 2.100 0 0Z" fill={C.bow} />
            </g>
          </g>
        </g>
      </g>
    </svg>
  );
}
