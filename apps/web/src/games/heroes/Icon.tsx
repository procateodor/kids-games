import { cn } from '@poiana/ui';

const C = { tile: '#FFFFFF', edge: '#E5E5E5', sky: '#DDF4FF', grass: '#8FDB5A', hero: '#FF9600', heroEdge: '#D97A00', belly: '#FFF1DC', cloud: '#8B97A8', cloudEdge: '#6B7687', ink: '#3C3C3C', spark: '#FFC800', cheek: '#FF9FC4' } as const;

/**
 * Heroes of the Meadow's game icon (original art; D-197): a small round hero on the left, a sulky Grump on the right
 * and the spark between them, on the white tile every game's icon has (D-140). Few, large shapes: it is read at 32 px
 * in the search. Flat: no shading, no highlight. 64 × 64.
 */
export function HeroesIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={cn('pointer-events-none block', className)}>
      {/* the tile: its grey edge (2 round it, 5 below), then the white face */}
      <rect x="2" y="2" width="60" height="60" rx="17" fill={C.edge} />
      <rect x="4" y="4" width="56" height="53" rx="15" fill={C.tile} />
      <rect x="8" y="8" width="48" height="45" rx="11" fill={C.sky} />
      <path d="M8 40h48v2a11 11 0 0 1-11 11H19A11 11 0 0 1 8 42Z" fill={C.grass} />
      {/* the hero: round, two ears, a smile */}
      <path d="M12.5 27l1.5-8 5 5ZM28.5 27 27 19l-5 5Z" fill={C.heroEdge} />
      <rect x="10.5" y="23" width="20" height="23" rx="10" fill={C.heroEdge} />
      <rect x="10.5" y="23" width="20" height="21" rx="10" fill={C.hero} />
      <ellipse cx="20.5" cy="38.5" rx="5.5" ry="4.5" fill={C.belly} />
      <circle cx="16.8" cy="31" r="1.7" fill={C.ink} />
      <circle cx="24.2" cy="31" r="1.7" fill={C.ink} />
      <path d="M18 35q2.5 2.4 5 0" fill="none" stroke={C.ink} strokeWidth="1.5" strokeLinecap="round" />
      {/* the Grump: a small sulky cloud */}
      <path d="M38 46a5 5 0 0 1 1.5-9.6 7.5 7.5 0 0 1 14-1 5.5 5.5 0 0 1 1 10.6Z" fill={C.cloudEdge} />
      <path d="M38 44a5 5 0 0 1 1.5-9.6 7.5 7.5 0 0 1 14-1 5.5 5.5 0 0 1 1 10.6Z" fill={C.cloud} />
      <circle cx="43.6" cy="38.6" r="1.5" fill={C.ink} />
      <circle cx="50.4" cy="38.6" r="1.5" fill={C.ink} />
      <path d="M41.4 36l3.4 1.3M52.6 36l-3.4 1.3M44.6 42.6q2.4-1.8 4.8 0" fill="none" stroke={C.ink} strokeWidth="1.4" strokeLinecap="round" />
      {/* the spark, ready */}
      <path d="m35 11 2.4 5.2 5.6.7-4.1 3.9 1 5.6-4.9-2.7-4.9 2.7 1-5.6-4.1-3.9 5.6-.7Z" fill={C.spark} />
    </svg>
  );
}
