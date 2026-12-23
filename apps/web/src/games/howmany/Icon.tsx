import { cn } from '@poiana/ui';

const C = { tile: '#FFFFFF', edge: '#E5E5E5', card: '#1CB0F6', cardEdge: '#1482B8', dot: '#FFFFFF', red: '#FF4B4B', redEdge: '#C11F1F', leaf: '#58CC02', stem: '#7A4A1E' };

/**
 * How Many?'s game icon (original art; D-202): a blue number card with three dots, as on a die, and an apple to
 * count, on the white tile every game's icon has (D-140). Few, large shapes: it is read at 32 px in the search.
 * Flat: no shading, no highlight. 64 × 64.
 */
export function HowManyIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={cn('pointer-events-none block', className)}>
      {/* the tile: its grey edge (2 round it, 5 below), then the white face */}
      <rect x="2" y="2" width="60" height="60" rx="17" fill={C.edge} />
      <rect x="4" y="4" width="56" height="53" rx="15" fill={C.tile} />
      {/* the card with its three dots */}
      <rect x="9" y="12" width="30" height="36" rx="8" fill={C.cardEdge} />
      <rect x="9" y="9" width="30" height="36" rx="8" fill={C.card} />
      <g fill={C.dot}>
        <circle cx="16.5" cy="17" r="3.6" />
        <circle cx="24" cy="27" r="3.6" />
        <circle cx="31.5" cy="37" r="3.6" />
      </g>
      {/* the apple */}
      <path d="M43 32.5c-5.6-3.7-12 0-10.8 7.6 1 5.7 5 9.4 8.2 9.4 1 0 1.7-.5 2.6-.5s1.6.5 2.6.5c3.2 0 7.2-3.7 8.2-9.4 1.2-7.6-5.2-11.3-10.8-7.6Z" fill={C.redEdge} transform="translate(0 2)" />
      <path d="M43 32.5c-5.6-3.7-12 0-10.8 7.6 1 5.7 5 9.4 8.2 9.4 1 0 1.7-.5 2.6-.5s1.6.5 2.6.5c3.2 0 7.2-3.7 8.2-9.4 1.2-7.6-5.2-11.3-10.8-7.6Z" fill={C.red} />
      <path d="M43 33c0-3 1-5 2.6-6.3" stroke={C.stem} strokeWidth="2.2" strokeLinecap="round" fill="none" />
      <path d="M45.5 29.5c2.6-3.2 6.4-3.2 7.7-1.9-1.3 3.2-5.1 4.5-7.7 1.9Z" fill={C.leaf} />
    </svg>
  );
}
