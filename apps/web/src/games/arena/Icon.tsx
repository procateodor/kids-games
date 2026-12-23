import { cn } from '@poiana/ui';

const C = { tile: '#FFFFFF', edge: '#E5E5E5', water: '#84D8FF', waterEdge: '#1CB0F6', log: '#C98A4B', logEdge: '#8F5A2B', ring: '#F3D3A8', fox: '#FF9600', foxEdge: '#CD7900', belly: '#FFE9C7', frog: '#58CC02', frogBelly: '#D7FFB8', ink: '#14303F', noodleA: '#FF4B4B', noodleB: '#CE82FF', pad: '#FFFFFF' };

/**
 * The Tournament's game icon (original art; D-199): two small contestants face to face on a log over the pond, each
 * with a soft pool noodle, on the white tile every game's icon has (D-140). Few, large shapes: it is read at 32 px in
 * the search. Flat: no shading, no highlight. 64 × 64.
 */
export function ArenaIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={cn('pointer-events-none block', className)}>
      {/* the tile: its grey edge (2 round it, 5 below), then the white face */}
      <rect x="2" y="2" width="60" height="60" rx="17" fill={C.edge} />
      <rect x="4" y="4" width="56" height="53" rx="15" fill={C.tile} />
      {/* the pond */}
      <path d="M4 45h56v-3c0 8.3-6.7 15-15 15H19C10.7 57 4 50.3 4 42z" fill={C.water} />
      <path d="M11 52h9M40 51h11" stroke={C.waterEdge} strokeWidth="2.2" strokeLinecap="round" />
      {/* the log */}
      <rect x="7" y="40" width="50" height="8" rx="4" fill={C.logEdge} />
      <rect x="7" y="38" width="50" height="8" rx="4" fill={C.log} />
      <ellipse cx="11" cy="42" rx="2.4" ry="3.2" fill={C.ring} />
      {/* the fox, on the left */}
      <path d="m15 17 3 7-6 1zM26 17l-3 7 6 1z" fill={C.foxEdge} />
      <ellipse cx="20.5" cy="33" rx="7" ry="6.5" fill={C.fox} />
      <circle cx="20.5" cy="25" r="6.5" fill={C.fox} />
      <ellipse cx="22" cy="34" rx="4" ry="4.2" fill={C.belly} />
      <circle cx="19" cy="24.5" r="1.3" fill={C.ink} /><circle cx="23.8" cy="24.5" r="1.3" fill={C.ink} />
      {/* the frog, on the right */}
      <circle cx="40" cy="20.5" r="3" fill={C.frog} /><circle cx="47" cy="20.5" r="3" fill={C.frog} />
      <ellipse cx="43.5" cy="33" rx="7.2" ry="6.5" fill={C.frog} />
      <ellipse cx="43.5" cy="25.5" rx="7" ry="6" fill={C.frog} />
      <ellipse cx="42" cy="34" rx="4" ry="4.2" fill={C.frogBelly} />
      <circle cx="40" cy="20.8" r="1.3" fill={C.ink} /><circle cx="47" cy="20.8" r="1.3" fill={C.ink} />
      {/* the two noodles, crossed between them */}
      <path d="M24 34 38 15" stroke={C.noodleA} strokeWidth="4.4" strokeLinecap="round" />
      <path d="M40 34 26 15" stroke={C.noodleB} strokeWidth="4.4" strokeLinecap="round" />
    </svg>
  );
}
