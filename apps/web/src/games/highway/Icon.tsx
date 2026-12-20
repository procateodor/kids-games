import { cn } from '@poiana/ui';

const C = { tile: '#FFFFFF', edge: '#E5E5E5', road: '#DBDBDB', mark: '#FFFFFF', car: '#79D634', roof: '#AEE685', glass: '#14303F', wheel: '#0C171C', ear: '#F0D9B8', inner: '#FFA9D2', lamp: '#FFE9A3', tail: '#FF4B4B', carrot: '#FF9600', shade: '#C26400', leaf: '#58CC02' };

/**
 * The Highway's game icon (original art; D-144): Țup's lime car as the game draws it, his ears out of the roof, on
 * the road with a carrot ahead, on the white tile every game's icon has (D-140). Few, large shapes, as Snake's icon:
 * it is read at 32 px in the search. Flat: no shading, no highlight. 64 × 64.
 */
export function HighwayIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={cn('pointer-events-none block', className)}>
      {/* the tile: its grey edge (2 round it, 5 below), then the white face */}
      <rect x="2" y="2" width="60" height="60" rx="17" fill={C.edge} />
      <rect x="4" y="4" width="56" height="53" rx="15" fill={C.tile} />
      {/* the road across the tile, and its lane marks */}
      <rect x="4" y="15" width="56" height="32" fill={C.road} />
      <path d="M39 31h8M53 31h5" fill="none" stroke={C.mark} strokeWidth="2.6" strokeLinecap="round" />
      {/* the car, leaning into a lane change */}
      <g transform="rotate(-10 25 32)">
        <path d="M13.5 22.6h6.4v3h-6.4zM29 22.6h6.4v3H29zM13.5 38.4h6.4v3h-6.4zM29 38.4h6.4v3H29z" fill={C.wheel} />
        <rect x="8" y="24" width="33" height="16" rx="5.6" fill={C.car} />
        <rect x="15.8" y="26.4" width="16.4" height="11.2" rx="3.2" fill={C.glass} />
        <rect x="19" y="28" width="8.4" height="8" rx="2.2" fill={C.roof} />
        <path d="M38.4 26.4h1.7v3.4h-1.7zM38.4 34.2h1.7v3.4h-1.7z" fill={C.lamp} />
        <path d="M8.7 26.6h1.4v3h-1.4zM8.7 34.4h1.4v3h-1.4z" fill={C.tail} />
        {/* his ears, streaming back, and his head */}
        <ellipse cx="16" cy="28.4" rx="7.2" ry="2.1" transform="rotate(15 16 28.4)" fill={C.ear} />
        <ellipse cx="16" cy="35.6" rx="7.2" ry="2.1" transform="rotate(-15 16 35.6)" fill={C.ear} />
        <ellipse cx="15.2" cy="28.2" rx="4" ry=".9" transform="rotate(15 15.2 28.2)" fill={C.inner} />
        <ellipse cx="15.2" cy="35.8" rx="4" ry=".9" transform="rotate(-15 15.2 35.8)" fill={C.inner} />
        <circle cx="23.4" cy="32" r="3.5" fill={C.ear} />
      </g>
      {/* the carrot ahead */}
      <g transform="translate(49 23.5) rotate(-35)">
        <path d="M-3-7.4c.3-2.4 1-3.6 1.6-3.6.5 0 1 .8 1.4 2 .4-1.2.9-2 1.4-2 .6 0 1.300 1.200 1.600 3.600z" fill={C.leaf} />
        <path d="M-4.300-6c2.800-1.700 5.800-1.700 8.600 0C3.600.2 2 5.200.8 8.600c-.3.900-1.300.900-1.600 0C-2 5.200-3.600.2-4.300-6z" fill={C.carrot} />
        <path d="M-2.600-1.200h2.600M.2 3h2" fill="none" stroke={C.shade} strokeWidth="1.100" strokeLinecap="round" />
      </g>
    </svg>
  );
}
