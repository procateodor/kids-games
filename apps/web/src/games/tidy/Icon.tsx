import { cn } from '@poiana/ui';

const C = { tile: '#FFFFFF', edge: '#E5E5E5', glass: '#B9E6FC', glassEdge: '#63C9F9', lid: '#FF4B4B', lidEdge: '#C11F1F', label: '#FFFFFF', red: '#FF4B4B', redEdge: '#C11F1F', gold: '#FFC800', goldEdge: '#CD7900', blue: '#1CB0F6', blueEdge: '#1482B8' };

/**
 * The Pantry's game icon (original art; D-192): a glass jar whose label asks for red, a red ball on its way in, and a
 * yellow star and a blue block that belong elsewhere, on the white tile every game's icon has (D-140). Few, large
 * shapes: it is read at 32 px in the search. Flat: no shading, no highlight. 64 × 64.
 */
export function TidyIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={cn('pointer-events-none block', className)}>
      {/* the tile: its grey edge (2 round it, 5 below), then the white face */}
      <rect x="2" y="2" width="60" height="60" rx="17" fill={C.edge} />
      <rect x="4" y="4" width="56" height="53" rx="15" fill={C.tile} />
      {/* the jar, its lid ring and its label */}
      <rect x="10" y="25" width="30" height="28" rx="8" fill={C.glassEdge} />
      <rect x="10" y="23" width="30" height="28" rx="8" fill={C.glass} />
      <rect x="13" y="20" width="24" height="6" rx="3" fill={C.lidEdge} />
      <rect x="13" y="18.5" width="24" height="6" rx="3" fill={C.lid} />
      <rect x="15" y="31" width="20" height="15" rx="4" fill={C.label} />
      <circle cx="25" cy="38.5" r="4.6" fill={C.red} />
      {/* the red ball goes in */}
      <circle cx="25" cy="11.6" r="5" fill={C.redEdge} />
      <circle cx="25" cy="10.4" r="5" fill={C.red} />
      {/* what belongs elsewhere: a star and a block */}
      <path d="M49.5 17.2l2.5 5.1 5.6.8-4 4 .9 5.6-5-2.7-5 2.7.9-5.6-4-4 5.6-.8z" fill={C.goldEdge} />
      <path d="M49.5 15.6l2.5 5.1 5.6.8-4 4 .9 5.6-5-2.7-5 2.7.9-5.6-4-4 5.6-.8z" fill={C.gold} />
      <rect x="44" y="40.5" width="12" height="12" rx="3" fill={C.blueEdge} />
      <rect x="44" y="39" width="12" height="12" rx="3" fill={C.blue} />
    </svg>
  );
}
