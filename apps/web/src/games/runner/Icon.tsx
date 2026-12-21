import { useId } from 'react';
import { cn } from '@poiana/ui';

const C = {
  tile: '#FFFFFF', edge: '#E5E5E5', sky: '#DCF2FD', grass: '#79D634', tree: '#58CC02', path: '#FFD9A8', lip: '#EDB57A', mark: '#FFFFFF',
  fur: '#F0D9B8', furShade: '#D9B88E', furLight: '#FFF6E8', inner: '#FFB2B2', carrot: '#FF9600', shade: '#C26400', leaf: '#58CC02',
};

/**
 * The Dash's game icon (original art; D-165), to the recipe the other games' icons follow: on the white tile (D-140),
 * a round of sky with the glade's path running away into it between two trees, Țup on the path seen from behind as
 * the game shows him, in mid-stride, and what he is after, a carrot, ahead at the top right. Few, large shapes: it is
 * read at 32 px in the search. Flat. 64 × 64.
 */
export function RunnerIcon({ className }: { className?: string }) {
  const clip = useId();
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={cn('pointer-events-none block', className)}>
      <defs><clipPath id={clip}><circle cx="32" cy="30.500" r="22" /></clipPath></defs>
      {/* the tile: its grey edge (2 round it, 5 below), then the white face */}
      <rect x="2" y="2" width="60" height="60" rx="17" fill={C.edge} />
      <rect x="4" y="4" width="56" height="53" rx="15" fill={C.tile} />
      {/* a round of sky; the grass, two trees on the far side and the path running away between them */}
      <circle cx="32" cy="30.500" r="22" fill={C.sky} />
      <g clipPath={`url(#${clip})`}>
        <rect x="8" y="29" width="48" height="26" fill={C.grass} />
        <circle cx="15" cy="27" r="6" fill={C.tree} />
        <circle cx="49.500" cy="26.500" r="6.500" fill={C.tree} />
        <path d="M28.600 29h6.800L55 56H9z" fill={C.lip} />
        <path d="M29.200 29h5.600L52 56H12z" fill={C.path} />
        <path d="M31 32.500l-1 5M29.400 42l-1.300 6.500M33 32.500l1 5M34.600 42l1.300 6.500" fill="none" stroke={C.mark} strokeWidth="1.300" strokeLinecap="round" />
      </g>
      {/* the carrot ahead */}
      <g transform="translate(47.500 14.500) rotate(-30) scale(.9)">
        <path d="M-3-7.400c.3-2.400 1-3.600 1.600-3.600.5 0 1 .8 1.400 2 .4-1.200.9-2 1.400-2 .6 0 1.300 1.200 1.600 3.600z" fill={C.leaf} />
        <path d="M-4.300-6c2.800-1.700 5.800-1.700 8.600 0C3.600.2 2 5.200.8 8.600c-.3.900-1.300.900-1.600 0C-2 5.200-3.600.2-4.300-6z" fill={C.carrot} />
        <path d="M-2.600-1.200h2.600M.2 3h2" fill="none" stroke={C.shade} strokeWidth="1.100" strokeLinecap="round" />
      </g>
      {/* Țup from behind, running: the long ears, the round body, the white tail, one foot up */}
      <g transform="translate(32 40)">
        <ellipse cx="-3.200" cy="-12" rx="2.300" ry="6.400" transform="rotate(-14 -3.200 -12)" fill={C.furShade} />
        <ellipse cx="3.200" cy="-12" rx="2.300" ry="6.400" transform="rotate(14 3.200 -12)" fill={C.furShade} />
        <ellipse cx="-8" cy="-1.500" rx="1.800" ry="3.200" transform="rotate(30 -8 -1.500)" fill={C.furShade} />
        <ellipse cx="8" cy="-.500" rx="1.800" ry="3.200" transform="rotate(-35 8 -.500)" fill={C.furShade} />
        <ellipse cx="-3" cy="9.400" rx="2.600" ry="1.800" fill={C.furShade} />
        <ellipse cx="3.400" cy="7.200" rx="2.600" ry="1.800" fill={C.furShade} />
        <rect x="-7" y="-9" width="14" height="17.500" rx="7" fill={C.fur} />
        <circle cx="0" cy="4" r="2.600" fill={C.furLight} />
      </g>
    </svg>
  );
}
