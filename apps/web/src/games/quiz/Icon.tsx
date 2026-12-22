import { cn } from '@poiana/ui';

const C = { tile: '#FFFFFF', edge: '#E5E5E5', blue: '#1CB0F6', blueEdge: '#1482B8', white: '#FFFFFF', gold: '#FFC800', goldEdge: '#CD7900', green: '#58CC02', greenEdge: '#478700' };

/**
 * Bright Sparks' game icon (original art; D-196): a blue question card with its question mark, a gold spark at its
 * corner and a green tick below, on the white tile every game's icon has (D-140). Few, large shapes: it is read at
 * 32 px in the search. Flat: no shading, no highlight. 64 × 64.
 */
export function QuizIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={cn('pointer-events-none block', className)}>
      {/* the tile: its grey edge (2 round it, 5 below), then the white face */}
      <rect x="2" y="2" width="60" height="60" rx="17" fill={C.edge} />
      <rect x="4" y="4" width="56" height="53" rx="15" fill={C.tile} />
      {/* the card */}
      <rect x="11" y="13" width="36" height="38" rx="9" fill={C.blueEdge} />
      <rect x="11" y="10" width="36" height="38" rx="9" fill={C.blue} />
      {/* its question mark */}
      <path d="M22.5 23.5a6.6 6.6 0 1 1 9.6 5.9c-2 1-3.1 2.2-3.1 4.4v0.7" fill="none" stroke={C.white} strokeWidth="4.6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="29" cy="41" r="2.8" fill={C.white} />
      {/* the spark */}
      <path d="M47 5c1.2 5.6 2.9 7.3 8.5 8.5-5.6 1.2-7.3 2.9-8.5 8.5-1.2-5.6-2.9-7.3-8.5-8.5 5.6-1.2 7.3-2.9 8.5-8.5Z" fill={C.goldEdge} transform="translate(0 1.6)" />
      <path d="M47 5c1.2 5.6 2.9 7.3 8.5 8.5-5.6 1.2-7.3 2.9-8.5 8.5-1.2-5.6-2.9-7.3-8.5-8.5 5.6-1.2 7.3-2.9 8.5-8.5Z" fill={C.gold} />
      {/* the tick */}
      <circle cx="46" cy="44.5" r="9" fill={C.greenEdge} />
      <circle cx="46" cy="42.5" r="9" fill={C.green} />
      <path d="M41.6 42.7l3.1 3.1 5.7-6.2" fill="none" stroke={C.white} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
