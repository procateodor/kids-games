import { useId } from 'react';
import { cn } from '@poiana/ui';

const C = { tile: '#FFFFFF', edge: '#E5E5E5', sky: '#DCF2FD', grass: '#79D634', trunk: '#AA572A', leaf: '#58CC02', nori: '#63C9F9', hat: '#FF9600', band: '#C26400', pom: '#FFB84D', drop: '#1CB0F6', glint: '#C2EBFD' };

/**
 * The Little Cloud's game icon (original art; D-154), to the recipe the other games' icons follow: on the white tile
 * (D-140), a round of sky behind with a strip of grass and a tree's crown rising from it, Nori the little cloud at the
 * middle in his beanie, climbing, and what he is after, a raindrop, ahead at the top right. Few, large shapes: it is
 * read at 32 px in the search. Flat. 64 × 64.
 */
export function CloudIcon({ className }: { className?: string }) {
  const clip = useId();
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={cn('pointer-events-none block', className)}>
      <defs><clipPath id={clip}><circle cx="32" cy="30.500" r="22" /></clipPath></defs>
      {/* the tile: its grey edge (2 round it, 5 below), then the white face */}
      <rect x="2" y="2" width="60" height="60" rx="17" fill={C.edge} />
      <rect x="4" y="4" width="56" height="53" rx="15" fill={C.tile} />
      {/* a round of sky, the grass along its foot and a tree on it */}
      <circle cx="32" cy="30.500" r="22" fill={C.sky} />
      <g clipPath={`url(#${clip})`}>
        <rect x="8" y="46" width="48" height="8" fill={C.grass} />
        <rect x="44.500" y="38" width="3" height="9" rx="1" fill={C.trunk} />
        <circle cx="46" cy="36.500" r="6.200" fill={C.leaf} />
      </g>
      {/* the raindrop ahead */}
      <g transform="translate(49.500 14.500) rotate(12)">
        <path d="M0-6.300C1.600-2.800 4.700-.600 4.700 1.900a4.700 4.700 0 0 1-9.400 0C-4.700-.600-1.600-2.800 0-6.300Z" fill={C.drop} />
        <ellipse cx="-1.700" cy="1.700" rx=".850" ry="1.500" transform="rotate(22 -1.700 1.700)" fill={C.glint} />
      </g>
      {/* Nori, climbing */}
      <g transform="translate(26 30) rotate(-10) scale(1.22)">
        <path d="M-10.200 4.500c0-2.600 2.100-4.700 4.700-4.700h11c2.600 0 4.700 2.100 4.700 4.700s-2.100 4.700-4.700 4.700h-11c-2.600 0-4.700-2.100-4.700-4.700z" fill={C.nori} />
        <circle cx="-5" cy="-.500" r="4.600" fill={C.nori} />
        <circle cx=".800" cy="-3.200" r="6" fill={C.nori} />
        <circle cx="6.200" cy=".200" r="4" fill={C.nori} />
        <g transform="rotate(-7 .800 -6.200)">
          <circle cx=".800" cy="-11.400" r="1.600" fill={C.pom} />
          <path d="M-4.200-6.200c0-5.800 10-5.800 10 0z" fill={C.hat} />
          <rect x="-5" y="-7.600" width="11.600" height="2.600" rx="1.300" fill={C.band} />
        </g>
        <circle cx="-1.600" cy="2.200" r=".850" fill="#131F24" />
        <circle cx="3.850" cy="2.200" r=".850" fill="#131F24" />
        <path d="M.200 4.300q.950 1.100 1.900 0" fill="none" stroke="#131F24" strokeWidth=".700" strokeLinecap="round" />
      </g>
    </svg>
  );
}
