import { cn } from '@poiana/ui';

const C = { tile: '#FFFFFF', edge: '#E5E5E5', gold: '#FFC800', crust: '#F0A63C', lip: '#C67A1C', light: '#FFD68A', crumb: '#FFF0C9', crumbEdge: '#F3CE8C', seed: '#FFF6DF' };
/** The left half, lying flat with its broken end at the right: the icon turns it, and mirrors it for the other. */
const HALF = 'M-6-6.6H7.4l3.4 2.8-3 3.4 3.4 3.2-2.8 3.8H-6a6.6 6.6 0 0 1 0-13.2z';

/**
 * Snap!'s game icon (original art): a breadstick just snapped in two, its halves falling away from a golden crack, on
 * the white tile every game's icon has (D-140). Few, large shapes: it is read at 32 px in the search. Flat. 64 × 64.
 */
export function SnapIcon({ className }: { className?: string }) {
  const half = (turn: string) => (
    <g transform={turn}>
      <path d="M4-5.8h9l2.6 2.6-2.6 3 3 2.8-2 3.2H4z" fill={C.crumbEdge} />
      <path d="M4-4.4h8.2l1.6 1.6-2.4 2.8 2.8 2.6-1 1.4H4z" fill={C.crumb} />
      <path d={HALF} fill={C.lip} transform="translate(0 2.6)" />
      <path d={HALF} fill={C.crust} />
      <path d="M-5.5-3.2H4" fill="none" stroke={C.light} strokeWidth="2.6" strokeLinecap="round" />
      <path d="M-4.5 2.4h.01M1 1.4h.01" fill="none" stroke={C.seed} strokeWidth="2.8" strokeLinecap="round" />
    </g>
  );
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={cn('pointer-events-none block', className)}>
      {/* the tile: its grey edge (2 round it, 5 below), then the white face */}
      <rect x="2" y="2" width="60" height="60" rx="17" fill={C.edge} />
      <rect x="4" y="4" width="56" height="53" rx="15" fill={C.tile} />
      {/* the crack: rays over the break */}
      <path d="M32 9.5v8M20.5 13l3.6 6.6M43.5 13l-3.6 6.6" fill="none" stroke={C.gold} strokeWidth="4" strokeLinecap="round" />
      {half('translate(18.5 37.5) rotate(-33)')}
      {half('translate(45.5 37.5) scale(-1 1) rotate(-33)')}
      {/* crumbs */}
      <circle cx="32" cy="42.5" r="2.6" fill={C.crust} />
      <circle cx="27.5" cy="48.5" r="1.9" fill={C.lip} />
      <circle cx="37.5" cy="49" r="2.3" fill={C.crust} />
    </svg>
  );
}
