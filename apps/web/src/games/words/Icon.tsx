import { cn } from '@poiana/ui';

const C = { tile: '#FFFFFF', edge: '#E5E5E5', line: '#FF9600', blue: '#1CB0F6', blueEdge: '#1482B8', gold: '#FFC800', goldEdge: '#CD7900', green: '#58CC02', greenEdge: '#3F8F01', ink: '#4A3426' };

/**
 * Pebble Words' game icon (original art; D-216): three pebbles, two with a letter, and the line a finger draws through
 * them, on the white tile every game's icon has (D-140). Few, large shapes: it is read at 32 px in the search. Flat: no
 * shading, no highlight. 64 × 64.
 */
export function WordsIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={cn('pointer-events-none block', className)}>
      {/* the tile: its grey edge (2 round it, 5 below), then the white face */}
      <rect x="2" y="2" width="60" height="60" rx="17" fill={C.edge} />
      <rect x="4" y="4" width="56" height="53" rx="15" fill={C.tile} />
      {/* the line through the three */}
      <path d="M21 36 43 20 48 46" fill="none" stroke={C.line} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      {/* the pebbles */}
      <ellipse cx="21" cy="38.5" rx="13.5" ry="12.5" fill={C.blueEdge} />
      <ellipse cx="21" cy="35.5" rx="13.5" ry="12.5" fill={C.blue} />
      <ellipse cx="43" cy="22.5" rx="12.5" ry="11.5" fill={C.goldEdge} />
      <ellipse cx="43" cy="19.5" rx="12.5" ry="11.5" fill={C.gold} />
      <ellipse cx="48" cy="47.5" rx="7" ry="6" fill={C.greenEdge} />
      <ellipse cx="48" cy="45.5" rx="7" ry="6" fill={C.green} />
      {/* A and B */}
      <path d="M15 42 21 28.5 27 42M17.6 37.6H24.4" fill="none" stroke="#FFFFFF" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M39.4 13.8V25.6H44Q47.6 25.4 47.6 22.2T44 19.4H39.4M43.4 19.4Q46.4 19.2 46.4 16.6T43.4 13.8H39.4" fill="none" stroke={C.ink} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
