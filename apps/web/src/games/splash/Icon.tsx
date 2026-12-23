import { cn } from '@poiana/ui';

const C = { tile: '#FFFFFF', edge: '#E5E5E5', ground: '#FFF1C2', mud: '#8A5A2B', mudEdge: '#6B4420', ink: '#3C3C3C', white: '#FFFFFF', water: '#1CB0F6', waterEdge: '#1482B8', waterLight: '#BDE9FF', can: '#FFC800', canEdge: '#CD7900', cheek: '#FF9FC4' } as const;

/**
 * Splash Trail's game icon (original art; D-198): a Mudling with its cheeky brows, a stream of drops on its way to
 * it from a sprayer's nozzle, and a clean drop of a sprite already hopping off, on the white tile every game's icon
 * has (D-140). Few, large shapes: it is read at 32 px in the search. Flat: no shading. 64 × 64.
 */
export function SplashIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={cn('pointer-events-none block', className)}>
      {/* the tile: its grey edge (2 round it, 5 below), then the white face */}
      <rect x="2" y="2" width="60" height="60" rx="17" fill={C.edge} />
      <rect x="4" y="4" width="56" height="53" rx="15" fill={C.tile} />
      <rect x="8" y="8" width="48" height="45" rx="11" fill={C.ground} />
      {/* the Mudling */}
      <path d="M12 34c0-10 5-16 12-16s12 6 12 16c0 5-5 7-12 7s-12-2-12-7Z" fill={C.mudEdge} />
      <path d="M12 32c0-10 5-16 12-16s12 6 12 16c0 5-5 7-12 7s-12-2-12-7Z" fill={C.mud} />
      <circle cx="19.5" cy="27" r="3.4" fill={C.white} />
      <circle cx="28.5" cy="27" r="3.4" fill={C.white} />
      <circle cx="20.6" cy="27.6" r="1.7" fill={C.ink} />
      <circle cx="29.6" cy="27.6" r="1.7" fill={C.ink} />
      <path d="M15.6 22.4l5 1.6M32.4 22.4l-5 1.6M20.4 33.4q3.6 2.6 7.2 0" fill="none" stroke={C.ink} strokeWidth="1.6" strokeLinecap="round" />
      {/* the nozzle and its stream */}
      <path d="M44 49l7-7 4 4-7 7Z" fill={C.canEdge} />
      <path d="M44 47.6l7-7 4 4-7 7Z" fill={C.can} />
      <circle cx="43" cy="40.5" r="2.4" fill={C.water} />
      <circle cx="38.6" cy="36.4" r="2" fill={C.water} />
      <circle cx="35" cy="33" r="1.6" fill={C.water} />
      {/* a clean sprite hopping off */}
      <path d="M46 12.8c2 3.4 6 6 6 10.4a6 6 0 0 1-12 0c0-4.400 4-7 6-10.400Z" fill={C.waterEdge} />
      <path d="M46 11.6c2 3.4 6 6 6 10.4a6 6 0 0 1-12 0c0-4.400 4-7 6-10.400Z" fill={C.waterLight} />
      <circle cx="43.8" cy="21.4" r="1.1" fill={C.ink} />
      <circle cx="48.2" cy="21.4" r="1.1" fill={C.ink} />
      <path d="M44.2 24.2q1.8 1.6 3.600 0" fill="none" stroke={C.ink} strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}
