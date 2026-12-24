import { cn } from '@poiana/ui';

const C = { tile: '#FFFFFF', edge: '#E5E5E5', road: '#E2E6EA', mark: '#FFFFFF', car: '#79D634', shade: '#58CC02', goggle: '#FFC800', pod: '#478700', nozzle: '#0C171C', glass: '#14303F', fur: '#C07F41', furShade: '#AA572A', muzzle: '#E5AE7C', flame: '#FF9600', core: '#FFE08A', bar: '#FF4B4B', berry: '#FF4B4B', seed: '#FFE9A3', leaf: '#58CC02' };

/**
 * The Jet Car's game icon (original art; D-153), to the recipe the other games' icons follow: on the white tile
 * (D-140), a round of road behind, the lime car from above at the middle, leaning across the road with both
 * thrusters lit and Martinel the bear at the wheel (it is his game), the end of a gate's striped barrier at the left, and what it is after, a
 * strawberry, ahead at the top right. Few, large shapes: it is read at 32 px in the search. Flat. 64 × 64.
 */
export function JetIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={cn('pointer-events-none block', className)}>
      {/* the tile: its grey edge (2 round it, 5 below), then the white face */}
      <rect x="2" y="2" width="60" height="60" rx="17" fill={C.edge} />
      <rect x="4" y="4" width="56" height="53" rx="15" fill={C.tile} />
      {/* a round of road, and the line down its middle */}
      <circle cx="32" cy="30.5" r="22" fill={C.road} />
      <path d="M32 13v6M32 25v6M32 37v6M32 48v3" fill="none" stroke={C.mark} strokeWidth="2.4" strokeLinecap="round" />
      {/* the end of a gate's barrier, striped */}
      <rect x="10.5" y="19" width="11" height="5.2" rx="1.6" fill={C.bar} />
      <path d="M13.2 19h2.6l-2 5.2h-2.600zM18.200 19h2.600l-2 5.200h-2.600z" fill={C.tile} />
      {/* the strawberry ahead */}
      <g transform="translate(49.5 15)">
        <path d="M0 6.2C-3 4.400-5.800 1-5.100-2.200-4.500-4.800-1.300-5 0-3.400 1.300-5 4.500-4.800 5.100-2.200 5.800 1 3 4.400 0 6.200Z" fill={C.berry} />
        <ellipse cx="-2.200" cy="-.400" rx=".500" ry=".750" fill={C.seed} />
        <ellipse cx="2.200" cy="-.400" rx=".500" ry=".750" fill={C.seed} />
        <ellipse cx="0" cy="2.200" rx=".500" ry=".750" fill={C.seed} />
        <path d="M-4.200-3.700c1.500-1.500 3-1.500 4.200-.300 1.200-1.200 2.700-1.200 4.200.300-1.500.900-2.900.900-4.200.200-1.300.700-2.700.700-4.200-.200Z" fill={C.leaf} />
      </g>
      {/* the car from above, leaning across the road, its nose up */}
      <g transform="translate(30 34) rotate(24)">
        {/* both thrusters lit */}
        <path d="M-8.600 9.500c-.9 4 .4 8 2.100 10.500 1.700-2.500 3-6.500 2.100-10.500zM4.400 9.500c-.9 4 .4 8 2.100 10.500 1.700-2.500 3-6.500 2.100-10.500z" fill={C.flame} />
        <path d="M-7.500 9.500c-.5 2.400.2 4.600 1 6.100.8-1.500 1.500-3.700 1-6.100zM5.500 9.500c-.5 2.400.2 4.600 1 6.100.8-1.500 1.500-3.700 1-6.100z" fill={C.core} />
        {/* the pods and their nozzles */}
        <path d="M-8.400 8.200h3.800v2.600h-3.800zM4.600 8.200h3.800v2.600H4.600z" fill={C.nozzle} />
        <rect x="-9.600" y=".600" width="6" height="9" rx="2.400" fill={C.pod} />
        <rect x="3.600" y=".600" width="6" height="9" rx="2.400" fill={C.pod} />
        {/* the round-nosed body with its stripes and its wing, the open cabin and the seat */}
        <path d="M-6.200 6.500V-5.500c0-4.500 3-7.800 6.200-7.800s6.200 3.300 6.200 7.800v12c0 2.300-1.200 3.500-3.500 3.500h-5.400c-2.300 0-3.500-1.200-3.500-3.500z" fill={C.car} />
        <path d="M-1.700-12.300h1.200v4h-1.200zM.500-12.300h1.200v4H.500z" fill={C.mark} />
        <rect x="-4.600" y="7.300" width="9.200" height="1.700" rx=".800" fill={C.shade} />
        <rect x="-4.500" y="-7.200" width="9" height="12.400" rx="3.400" fill={C.glass} />
        <rect x="-3.200" y="1" width="6.400" height="3.200" rx="1.300" fill={C.shade} />
        {/* Martinel at the wheel: two round ears, his head, his goggles, his muzzle ahead */}
        <circle cx="-2.500" cy="-.800" r="1.500" fill={C.furShade} />
        <circle cx="2.500" cy="-.800" r="1.500" fill={C.furShade} />
        <circle cx="0" cy="-2.200" r="2.900" fill={C.fur} />
        <ellipse cx="0" cy="-4.300" rx="1.400" ry="1.150" fill={C.muzzle} />
        <path d="M-1.250-2.900h2.500" stroke={C.goggle} strokeWidth="1.700" strokeLinecap="round" />
      </g>
    </svg>
  );
}
