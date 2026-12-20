import { cn } from '@poiana/ui';

const C = { tile: '#FFFFFF', edge: '#E5E5E5', sky: '#DCF2FD', rocket: '#79D634', pod: '#478700', nozzle: '#0C171C', glass: '#14303F', ear: '#F0D9B8', inner: '#FFA9D2', flame: '#FF9600', core: '#FFE08A', fly: '#FFC800', glow: '#FFEFAD' };

/**
 * The Rocket's game icon (original art; D-145): Țup's lime rocket as the game draws it, leaning into its climb with
 * both thrusters lit and his ears out of the nose, a firefly ahead of it, on the white tile every game's icon has
 * (D-140). Few, large shapes, as the other icons: it is read at 32 px in the search. Flat: no shading. 64 × 64.
 */
export function RocketIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={cn('pointer-events-none block', className)}>
      {/* the tile: its grey edge (2 round it, 5 below), then the white face */}
      <rect x="2" y="2" width="60" height="60" rx="17" fill={C.edge} />
      <rect x="4" y="4" width="56" height="53" rx="15" fill={C.tile} />
      {/* a round of sky behind it */}
      <circle cx="32" cy="30.500" r="22" fill={C.sky} />
      {/* the firefly ahead */}
      <circle cx="49.500" cy="14.500" r="6.200" fill={C.glow} />
      <circle cx="49.500" cy="14.500" r="3.100" fill={C.fly} />
      {/* the rocket, leaning into its climb */}
      <g transform="translate(28.500 34.500) rotate(32) scale(.86)">
        {/* both thrusters lit */}
        <path d="M-12.900 12c-.9 5 .9 10.500 3 14 2.100-3.500 3.900-9 3-14zM6.900 12c-.9 5 .9 10.500 3 14 2.100-3.500 3.900-9 3-14z" fill={C.flame} />
        <path d="M-11.500 12c-.5 3 .5 6 1.600 8 1.100-2 2.100-5 1.600-8zM8.300 12c-.5 3 .5 6 1.600 8 1.100-2 2.100-5 1.600-8z" fill={C.core} />
        {/* his ears, out of the nose */}
        <ellipse cx="-3.400" cy="-18.500" rx="2.500" ry="7.500" transform="rotate(-14 -3.400 -18.500)" fill={C.ear} />
        <ellipse cx="3.400" cy="-18.500" rx="2.500" ry="7.500" transform="rotate(14 3.400 -18.500)" fill={C.ear} />
        <ellipse cx="-3.400" cy="-18.500" rx="1.100" ry="4.800" transform="rotate(-14 -3.400 -18.500)" fill={C.inner} />
        <ellipse cx="3.400" cy="-18.500" rx="1.100" ry="4.800" transform="rotate(14 3.400 -18.500)" fill={C.inner} />
        {/* the pods and their nozzles */}
        <path d="M-12.600 9h5.400v4h-5.400zM7.200 9h5.400v4H7.200z" fill={C.nozzle} />
        <rect x="-13.800" y=".600" width="7.800" height="10.200" rx="3" fill={C.pod} />
        <rect x="6" y=".600" width="7.800" height="10.200" rx="3" fill={C.pod} />
        {/* the body, its window and who looks out */}
        <path d="M-8.100 9V-4.200C-8.100-12-3.600-16.200 0-16.200S8.100-12 8.100-4.200V9c0 2.400-1.200 3.600-3.600 3.600h-9c-2.400 0-3.600-1.200-3.600-3.600z" fill={C.rocket} />
        <circle cx="0" cy="-3" r="4.900" fill={C.glass} />
        <circle cx="0" cy="-2.100" r="3.100" fill={C.ear} />
      </g>
    </svg>
  );
}
