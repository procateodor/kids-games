import { useId } from 'react';
import { cn } from '@poiana/ui';

const C = { tile: '#FFFFFF', edge: '#E5E5E5', sky: '#DCF2FD', grass: '#58CC02', car: '#79D634', wheel: '#0C171C', hub: '#E9E9E9', glass: '#14303F', ear: '#F0D9B8', inner: '#FFA9D2', nut: '#FFA51A', cap: '#9B5000' };

/**
 * The Hills' game icon (original art; D-146): Țup's lime car as the game draws it, from the side, climbing a green
 * hill with his ears out of the roof and an acorn ahead of it, on the white tile every game's icon has (D-140). Few,
 * large shapes, as the other icons: it is read at 32 px in the search. Flat: no shading. 64 × 64.
 */
export function HillsIcon({ className }: { className?: string }) {
  const clip = useId();
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={cn('pointer-events-none block', className)}>
      <defs><clipPath id={clip}><circle cx="32" cy="30.500" r="22" /></clipPath></defs>
      {/* the tile: its grey edge (2 round it, 5 below), then the white face */}
      <rect x="2" y="2" width="60" height="60" rx="17" fill={C.edge} />
      <rect x="4" y="4" width="56" height="53" rx="15" fill={C.tile} />
      {/* a round of sky, and the hill across it */}
      <circle cx="32" cy="30.500" r="22" fill={C.sky} />
      <path d="M4 51.800C22 47 42 38 60 27.500V57H4z" fill={C.grass} clipPath={`url(#${clip})`} />
      {/* the acorn ahead */}
      <g transform="translate(48.500 14.500) rotate(16)">
        <path d="M-3.200-.800C-3.200 2.900-1 4.900 0 5.300 1 4.900 3.200 2.900 3.200-.800z" fill={C.nut} />
        <path d="M-4.100-.400C-4.100-3.900-1.800-4.900 0-4.900s4.100 1 4.100 4.500c0 .5-.3.700-.8.700h-6.600c-.5 0-.8-.2-.8-.7z" fill={C.cap} />
        <rect x="-.500" y="-6.300" width="1" height="2" rx=".400" fill={C.cap} />
      </g>
      {/* the car, climbing */}
      <g transform="translate(26.500 33.500) rotate(-24)">
        {/* his ears, out of the roof, streaming back */}
        <ellipse cx="-3.400" cy="-9.300" rx="1.300" ry="3.900" transform="rotate(-34 -3.400 -9.300)" fill={C.ear} />
        <ellipse cx="-.800" cy="-9.900" rx="1.300" ry="3.900" transform="rotate(-12 -.800 -9.900)" fill={C.ear} />
        <ellipse cx="-3.400" cy="-9.300" rx=".550" ry="2.400" transform="rotate(-34 -3.400 -9.300)" fill={C.inner} />
        <ellipse cx="-.800" cy="-9.900" rx=".550" ry="2.400" transform="rotate(-12 -.800 -9.900)" fill={C.inner} />
        {/* the body and cabin: one shape, its corners rounded by its own edge */}
        <path d="M-9.300 2V-.600l3.100-.600 1.600-4.500h6.500l3.500 4.500 3.900 1V2z" fill={C.car} stroke={C.car} strokeWidth="2.600" strokeLinejoin="round" />
        <path d="M-4.300-2.300l.9-2.600h4.400l2 2.600z" fill={C.glass} stroke={C.glass} strokeWidth=".900" strokeLinejoin="round" />
        <circle cx="-.500" cy="-3.300" r="1.550" fill={C.ear} />
        {/* the wheels */}
        <circle cx="-6.800" cy="4.800" r="4.100" fill={C.wheel} />
        <circle cx="6.800" cy="4.800" r="4.100" fill={C.wheel} />
        <circle cx="-6.800" cy="4.800" r="1.900" fill={C.hub} />
        <circle cx="6.800" cy="4.800" r="1.900" fill={C.hub} />
      </g>
    </svg>
  );
}
