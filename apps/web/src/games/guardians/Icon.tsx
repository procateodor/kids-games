import { cn } from '@poiana/ui';

const C = { tile: '#FFFFFF', edge: '#E5E5E5', sky: '#DDF4FF', cloud: '#8B97A8', cloudEdge: '#6B7687', happy: '#FFFFFF', happyEdge: '#BFE3F7', ink: '#3C3C3C', beam: '#FFC800', body: '#FFD84D', bodyEdge: '#E0A800', trim: '#FF9600', glass: '#BDE9FF', flame: '#FF9600' } as const;

/**
 * Sky Guardians' game icon (original art; D-200): Sori's little rocket under a sulky cloud, a sunbeam on its way up
 * and a cloud already cheered, on the white tile every game's icon has (D-140). Few, large shapes: it is read at
 * 32 px in the search. Flat: no shading, no highlight. 64 × 64.
 */
export function GuardiansIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={cn('pointer-events-none block', className)}>
      {/* the tile: its grey edge (2 round it, 5 below), then the white face */}
      <rect x="2" y="2" width="60" height="60" rx="17" fill={C.edge} />
      <rect x="4" y="4" width="56" height="53" rx="15" fill={C.tile} />
      <rect x="8" y="8" width="48" height="45" rx="11" fill={C.sky} />
      {/* the sulky cloud */}
      <g>
        <path d="M14 26a6 6 0 0 1 3-11 9 9 0 0 1 17-1 6.5 6.5 0 0 1 3 12.4Z" fill={C.cloudEdge} />
        <path d="M14 24a6 6 0 0 1 3-11 9 9 0 0 1 17-1 6.5 6.5 0 0 1 3 12Z" fill={C.cloud} />
        <circle cx="21.5" cy="17.5" r="1.7" fill={C.ink} />
        <circle cx="29.5" cy="17.5" r="1.7" fill={C.ink} />
        <path d="M18.6 14.6l4 1.5M32.4 14.6l-4 1.5M22.6 22.2q3-2.2 6 0" fill="none" stroke={C.ink} strokeWidth="1.5" strokeLinecap="round" />
      </g>
      {/* a cloud already cheered up, floating off */}
      <g>
        <path d="M41 21.4a4 4 0 0 1 1.6-7.6 6 6 0 0 1 11 0.4 4 4 0 0 1 0.6 7.2Z" fill={C.happyEdge} />
        <path d="M41 20a4 4 0 0 1 1.6-7.6 6 6 0 0 1 11 0.4 4 4 0 0 1 0.6 7.2Z" fill={C.happy} />
        <path d="M44.6 15.4q1.2-1.4 2.4 0M49.4 15.4q1.2-1.4 2.4 0" fill="none" stroke={C.ink} strokeWidth="1.2" strokeLinecap="round" />
        <path d="M46 17.2a2.3 2.3 0 0 0 4.6 0Z" fill={C.ink} />
      </g>
      {/* the sunbeams */}
      <rect x="24.4" y="27.5" width="3.2" height="6" rx="1.6" fill={C.beam} />
      <rect x="24.4" y="35" width="3.2" height="4" rx="1.6" fill={C.beam} />
      {/* the rocket */}
      <path d="M18 48 13.5 53.5 19 52ZM34 48l4.5 5.5-5.5-1.5Z" fill={C.trim} />
      <path d="M26 53 22.5 50h7Z" fill={C.flame} />
      <path d="M19.5 51.5V45c0-4 3-7.5 6.5-9.5C29.5 37.5 32.5 41 32.5 45v6.5Z" fill={C.bodyEdge} />
      <path d="M19.5 50V45c0-4 3-7.5 6.5-9.5C29.5 37.5 32.5 41 32.5 45v5Z" fill={C.body} />
      <circle cx="26" cy="44.5" r="3.4" fill={C.trim} />
      <circle cx="26" cy="44.5" r="2.3" fill={C.glass} />
    </svg>
  );
}
