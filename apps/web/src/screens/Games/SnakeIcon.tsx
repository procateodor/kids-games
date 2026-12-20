import { cn } from '@poiana/ui';

/** The snake on the icon: from its tail, along the bottom, up and round, along the top to its head (rounded right angles, as the game draws it). */
const BODY = 'M15 44.5H34a7.5 7.5 0 0 0 0-15H29a7.5 7.5 0 0 1 0-15H42';
const C = { tile: '#58CC02', lip: '#46A302', body: '#fff', shade: '#3E9102', ink: '#1C2A36', apple: '#FF4B4B', appleLip: '#D93636', leaf: '#89E219' };

/**
 * Snake's game icon (D-128 icons v2; original art): an app-style tile that is the icon itself, flat, in the brand
 * green with a darker lip, and the game in one picture on it: a white snake turning in rounded right angles, with two
 * eyes and a red tongue, heading for a red apple. 64 × 64.
 */
export function SnakeIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={cn('pointer-events-none block', className)}>
      {/* the tile and its lip */}
      <rect x="2" y="5" width="60" height="57" rx="16" fill={C.lip} />
      <rect x="2" y="2" width="60" height="57" rx="16" fill={C.tile} />
      {/* the snake: its shade, its body, its head */}
      <path d={BODY} transform="translate(0 2)" fill="none" stroke={C.shade} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
      <path d={BODY} fill="none" stroke={C.body} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="43.5" cy="16.5" r="5.6" fill={C.shade} />
      <circle cx="43.5" cy="14.5" r="5.6" fill={C.body} />
      <circle cx="45.2" cy="12.6" r="1.35" fill={C.ink} />
      <circle cx="45.2" cy="16.4" r="1.35" fill={C.ink} />
      <path d="M49 14.5h3.4m0 0 1.6-1.5m-1.6 1.5 1.6 1.5" stroke={C.apple} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      {/* the apple it is after */}
      <circle cx="47.5" cy="46" r="6.6" fill={C.appleLip} />
      <circle cx="47.5" cy="44.6" r="6.6" fill={C.apple} />
      <path d="M48 38.4c.3-2.2 1.8-3.6 4-3.8-.2 2.2-1.7 3.6-4 3.8Z" fill={C.leaf} />
      <ellipse cx="45" cy="42.6" rx="1.3" ry="2" fill="#fff" opacity={0.55} transform="rotate(28 45 42.6)" />
    </svg>
  );
}
