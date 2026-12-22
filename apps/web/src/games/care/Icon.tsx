import { cn } from '@poiana/ui';

const C = { tile: '#FFFFFF', edge: '#E5E5E5', wood: '#E08A1E', woodEdge: '#A85F0A', band: '#FFC800', foam: '#B9E6FC', foamEdge: '#8ED8FB', bubble: '#1CB0F6', sponge: '#FFC800', spongeEdge: '#CD7900', hole: '#E5A400' };

/**
 * Bath Time's game icon (original art; D-191): a wooden tub heaped with foam, two soap bubbles rising from it and the
 * sponge beside them, on the white tile every game's icon has (D-140). Few, large shapes: it is read at 32 px in the
 * search. Flat: no shading, no highlight. 64 × 64.
 */
export function CareIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={cn('pointer-events-none block', className)}>
      {/* the tile: its grey edge (2 round it, 5 below), then the white face */}
      <rect x="2" y="2" width="60" height="60" rx="17" fill={C.edge} />
      <rect x="4" y="4" width="56" height="53" rx="15" fill={C.tile} />
      {/* the foam, heaped over the rim */}
      <g fill={C.foamEdge}>
        <circle cx="20" cy="31" r="8" />
        <circle cx="32" cy="27" r="10" />
        <circle cx="44" cy="31" r="8" />
      </g>
      <g fill={C.foam}>
        <circle cx="20" cy="30" r="6.4" />
        <circle cx="32" cy="26" r="8.4" />
        <circle cx="44" cy="30" r="6.4" />
        <rect x="16" y="28" width="32" height="8" />
      </g>
      {/* the tub */}
      <path d="M11 36h42l-4 14a4 4 0 0 1-3.8 3H18.8a4 4 0 0 1-3.8-3z" fill={C.woodEdge} />
      <path d="M11 34h42l-4 14a4 4 0 0 1-3.8 3H18.8a4 4 0 0 1-3.8-3z" fill={C.wood} />
      <rect x="9" y="32" width="46" height="6" rx="3" fill={C.woodEdge} />
      <rect x="14.5" y="42" width="35" height="3.6" fill={C.band} />
      {/* two bubbles on their way up */}
      <circle cx="47" cy="15" r="4.6" fill="none" stroke={C.bubble} strokeWidth="2.6" />
      <circle cx="38.5" cy="10.5" r="2.3" fill={C.bubble} />
      {/* the sponge */}
      <g transform="rotate(-14 18 14)">
        <rect x="9" y="10" width="18" height="12" rx="4" fill={C.spongeEdge} />
        <rect x="9" y="8" width="18" height="12" rx="4" fill={C.sponge} />
        <circle cx="14" cy="13" r="1.7" fill={C.hole} />
        <circle cx="20" cy="15.5" r="1.4" fill={C.hole} />
        <circle cx="22.5" cy="11.5" r="1.1" fill={C.hole} />
      </g>
    </svg>
  );
}
