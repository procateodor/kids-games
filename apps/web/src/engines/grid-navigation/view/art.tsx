import { petals } from '@/art/glade/paths';
import type { BlockedKind } from '../logic/types';

/**
 * Tiles, obstacles and goals (doc 06 §7), painted in the landing's hand (D-102): units relative to a cell of size
 * c = 100 in the viewBox; light from the top left, like every slab of the app (D-120). Gradients live once in <NavDefs> (prefix `p`); the board's colours
 * are the scene's custom properties (Scene.module.css), so the board turns to night with the colour theme.
 */
const v = (n: string) => `var(${n})`;

export function NavDefs({ p }: { p: string }) {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${p}turf`} x1="0" y1="0" x2="0.3" y2="1"><stop offset="0" stopColor={v('--_t1')} /><stop offset="1" stopColor={v('--_t2')} /></linearGradient>
        <linearGradient id={`${p}turfAlt`} x1="0" y1="0" x2="0.3" y2="1"><stop offset="0" stopColor={v('--_a1')} /><stop offset="1" stopColor={v('--_a2')} /></linearGradient>
        <radialGradient id={`${p}sheen`} cx="0.3" cy="0.08" r="0.7"><stop offset="0" stopColor="var(--_hi)" stopOpacity="0.5" /><stop offset="1" stopColor="var(--_hi)" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${p}soil`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={v('--_s1')} /><stop offset="1" stopColor={v('--_s2')} /></linearGradient>
        <radialGradient id={`${p}rock`} cx="0.62" cy="0.28" r="0.8"><stop offset="0" stopColor={v('--stone-300')} /><stop offset="0.6" stopColor={v('--stone-500')} /><stop offset="1" stopColor={v('--stone-700')} /></radialGradient>
        <radialGradient id={`${p}moss`} cx="0.6" cy="0.2"><stop offset="0" stopColor={v('--grass-400')} /><stop offset="1" stopColor={v('--grass-700')} /></radialGradient>
        <radialGradient id={`${p}leaf`} cx="0.62" cy="0.3"><stop offset="0" stopColor={v('--grass-300')} /><stop offset="0.55" stopColor={v('--grass-500')} /><stop offset="1" stopColor={v('--grass-700')} /></radialGradient>
        <radialGradient id={`${p}water`} cx="0.4" cy="0.35" r="0.75"><stop offset="0" stopColor={v('--water-400')} /><stop offset="1" stopColor={v('--water-600')} /></radialGradient>
        <linearGradient id={`${p}carrot`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor={v('--carrot-700')} /><stop offset="0.45" stopColor={v('--carrot-500')} /><stop offset="1" stopColor={v('--carrot-700')} /></linearGradient>
        <radialGradient id={`${p}mound`} cx="0.6" cy="0.25" r="0.85"><stop offset="0" stopColor={v('--earth-300')} /><stop offset="1" stopColor={v('--earth-500')} /></radialGradient>
        <radialGradient id={`${p}puddle`} cx="0.35" cy="0.3" r="0.8"><stop offset="0" stopColor={v('--water-400')} stopOpacity="0.95" /><stop offset="1" stopColor={v('--water-600')} stopOpacity="0.9" /></radialGradient>
        <linearGradient id={`${p}wood`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={v('--earth-300')} /><stop offset="1" stopColor={v('--earth-500')} /></linearGradient>
        <linearGradient id={`${p}gold`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={v('--sun-300')} /><stop offset="1" stopColor={v('--sun-600')} /></linearGradient>
        <radialGradient id={`${p}spines`} cx="0.35" cy="0.25" r="0.85"><stop offset="0" stopColor={v('--earth-500')} /><stop offset="1" stopColor={v('--earth-700')} /></radialGradient>
        <radialGradient id={`${p}trail`}><stop offset="0" stopColor={v('--earth-300')} stopOpacity="0.85" /><stop offset="0.7" stopColor={v('--earth-300')} stopOpacity="0.6" /><stop offset="1" stopColor={v('--earth-300')} stopOpacity="0" /></radialGradient>
      </defs>
    </svg>
  );
}

/** Short strokes of grass on a tile's face, three patterns. */
const GRAIN = [
  'M20 46l-2-6M24 47l1-7M62 30l-2-6M66 31l1-6M70 66l-2-6M74 67l1-7M40 72l-1-6',
  'M30 36l-2-6M34 37l1-7M58 56l-2-6M62 57l1-6M18 70l-1-6M80 40l-2-6',
  'M46 28l-2-6M50 29l1-7M24 58l-2-6M28 59l1-6M68 48l-2-6M72 49l1-6M56 76l-1-6',
];

/** A small deterministic hash of a cell, for the tufts and flowers that grow on some tiles. */
export const cellSeed = (col: number, row: number) => ((col * 73 + row * 151 + 17) * 2654435761) % 1000;

/**
 * A turf tile: a rounded slab of meadow with a soil lip, a soft top light and, on some tiles, a tuft or a flower
 * (`seed`). Two shades alternate like a chequer, so the child can count the steps.
 */
export function TileArt({ alt, p, seed = 0 }: { alt: boolean; p: string; seed?: number }) {
  return (
    <svg viewBox="0 0 100 100" width="100%" height="100%" overflow="visible" aria-hidden="true">
      <rect x="2" y="12" width="96" height="86" rx="18" fill={`url(#${p}soil)`} />
      <rect x="2" y="2" width="96" height="86" rx="18" fill={`url(#${p}${alt ? 'turfAlt' : 'turf'})`} />
      <rect x="2" y="2" width="96" height="86" rx="18" fill={`url(#${p}sheen)`} />
      <path d={GRAIN[seed % 3]} stroke="var(--_tuft)" strokeWidth="2.2" fill="none" strokeLinecap="round" opacity="0.28" />
      {seed % 3 === 0 && (
        <g data-tuft fill="var(--_tuft)" transform={`translate(${seed % 2 ? 66 : 14} ${seed % 5 > 1 ? 64 : 58}) scale(0.5)`}>
          <path d="M6 30 C 6 18 4 10 0 4 C 8 10 11 18 12 30 Z M16 30 C 16 14 18 6 22 0 C 22 10 22 20 24 30 Z M27 30 C 28 20 32 12 40 8 C 35 15 33 22 33 30 Z" />
        </g>
      )}
      {seed % 7 === 2 && (
        <g transform="translate(76 34) scale(0.42)">
          <path d={petals(5, 6, 4.5, 7)} fill={seed % 2 ? v('--white') : v('--ear-pink')} />
          <circle r="4.5" fill={v('--sun-400')} />
        </g>
      )}
    </svg>
  );
}

export function ObstacleArt({ kind, p }: { kind: BlockedKind; p: string }) {
  if (kind === 'void') return null;
  if (kind === 'pond')
    return (
      <svg viewBox="0 0 100 100" width="100%" height="100%" overflow="visible" aria-hidden="true">
        <path d="M10 52c0-24 18-40 42-40s40 14 40 38-18 42-42 42S10 76 10 52z" fill="var(--_s2)" />
        <path d="M12 50c0-22 17-36 40-36s38 13 38 35-17 38-40 38S12 72 12 50z" fill={`url(#${p}water)`} />
        <path d="M24 34 Q40 24 58 26" stroke={v('--white')} strokeWidth="4" fill="none" strokeLinecap="round" opacity="0.5" />
        <path d="M58 60c6-4 13-4 19 0" stroke={v('--white')} strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.6" />
        {/* a lily pad with its flower */}
        <path d="M30 62 a14 10 0 1 0 14 -4 L36 62 Z" fill={v('--grass-500')} />
        <path d="M33 60 a10 6 0 0 1 8 -3" stroke={v('--grass-300')} strokeWidth="2" fill="none" />
        <g transform="translate(40 58) scale(0.55)"><path d={petals(6, 5, 4, 8)} fill={v('--ear-pink')} /><circle r="4" fill={v('--sun-400')} /></g>
        {/* reeds at the bank */}
        <path d="M82 66 C84 50 84 40 86 30 M88 68 C90 54 92 46 96 40" stroke={v('--grass-700')} strokeWidth="3.5" fill="none" strokeLinecap="round" />
        <ellipse cx="86" cy="32" rx="3" ry="7" fill={v('--earth-700')} />
      </svg>
    );
  if (kind === 'rock')
    return (
      <svg viewBox="0 0 100 100" width="100%" height="100%" overflow="visible" aria-hidden="true">
        <ellipse cx="50" cy="87" rx="38" ry="7" fill="rgba(36,31,71,0.22)" />
        <path d="M12 82c-2-24 10-46 32-48 8-1 13 3 17 7 15-1 27 15 27 41z" fill={`url(#${p}rock)`} />
        <path d="M16 70c2-14 10-24 20-28" stroke={v('--white')} strokeWidth="4" fill="none" strokeLinecap="round" opacity="0.35" />
        {/* moss on the crown */}
        <path d="M34 40c6-6 16-8 24-3 6 0 12 2 16 7-6 4-14 3-20 1-6 3-14 3-20-5z" fill={`url(#${p}moss)`} />
        <path d="M60 41c4-1 8 0 10 3" stroke={v('--grass-300')} strokeWidth="2.5" fill="none" strokeLinecap="round" />
        <path d="M58 64l8 6-4 8" stroke={v('--stone-700')} strokeWidth="2.5" fill="none" strokeLinecap="round" opacity="0.6" />
      </svg>
    );
  return (
    <svg viewBox="0 0 100 100" width="100%" height="100%" overflow="visible" aria-hidden="true">
      <ellipse cx="50" cy="89" rx="40" ry="7" fill="rgba(36,31,71,0.22)" />
      <circle cx="28" cy="64" r="24" fill={`url(#${p}leaf)`} /><circle cx="72" cy="64" r="24" fill={`url(#${p}leaf)`} />
      <circle cx="50" cy="44" r="29" fill={`url(#${p}leaf)`} />
      <ellipse cx="58" cy="28" rx="12" ry="7" fill={v('--grass-300')} opacity="0.7" />
      {[[30, 56], [62, 40], [72, 70], [46, 70], [48, 32], [20, 70]].map(([x, y]) => (
        <g key={`${x}${y}`}><circle cx={x} cy={y} r="4" fill={v('--apple-500')} /><circle cx={x! - 1.2} cy={y! - 1.2} r="1.3" fill={v('--white')} opacity="0.8" /></g>
      ))}
    </svg>
  );
}

export function CarrotArt({ p }: { p: string }) {
  return (
    <svg viewBox="0 0 50 72" width="100%" height="100%" overflow="visible" aria-hidden="true">
      <ellipse cx="25" cy="70" rx="12" ry="3" fill="rgba(36,31,71,0.2)" />
      <g transform="rotate(12 25 40)">
        <path d="M18 14c-6-10 2-14 7-6M25 14c0-12 8-12 6-2M30 14c6-8 12-4 6 4" stroke="var(--leaf-500)" strokeWidth="6" strokeLinecap="round" fill="none" />
        <path d="M23 12c-1-6 2-8 4-4" stroke="var(--grass-300)" strokeWidth="2.5" strokeLinecap="round" fill="none" />
        <path d="M12 18h26c2 0 3 2 2 4L27 68c-1 3-3 3-4 0L10 22c-1-2 0-4 2-4z" fill={`url(#${p}carrot)`} />
        <path d="M15 22h10" stroke="var(--white)" strokeWidth="3" strokeLinecap="round" opacity="0.45" />
        <path d="M18 32h8M20 44h6M22 54h4" stroke="var(--carrot-700)" strokeWidth="3" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/** The burrow: a mound with its dark doorway, grass on top and two pebbles (the landing's burrow, D-101). */
export function BurrowArt({ p }: { p: string }) {
  return (
    <svg viewBox="0 0 90 70" width="100%" height="100%" overflow="visible" aria-hidden="true">
      <ellipse cx="45" cy="67" rx="44" ry="5" fill="rgba(36,31,71,0.22)" />
      <path d="M2 66C4 28 24 8 45 8s41 20 43 58z" fill={`url(#${p}mound)`} />
      <path d="M8 60C10 34 22 18 36 14 24 26 18 42 18 62z" fill={v('--earth-500')} opacity="0.4" />
      <path d="M24 66c0-24 42-24 42 0z" fill={v('--night-900')} />
      <path d="M24 66c0-24 42-24 42 0" fill="none" stroke={v('--earth-700')} strokeWidth="3" />
      <path d="M36 10c-2-8-6-11-10-13 6 2 10 6 12 12zM44 8c0-9 3-13 6-16-1 6-2 11-3 16zM52 10c3-6 8-9 14-10-6 4-9 7-11 11z" fill={v('--grass-500')} />
      <circle cx="12" cy="62" r="3.5" fill={v('--stone-300')} /><circle cx="80" cy="60" r="3" fill={v('--stone-300')} />
    </svg>
  );
}

/** Trodden earth where Țup has been (games design P2): a soft patch, not a button-like ring. */
export function TrailArt({ p, turn }: { p: string; turn: number }) {
  return (
    <svg viewBox="0 0 100 60" width="100%" height="100%" aria-hidden="true">
      <ellipse cx="50" cy="30" rx="46" ry="26" fill={`url(#${p}trail)`} transform={`rotate(${turn} 50 30)`} />
      <path d="M30 30a3 3 0 1 0 0.1 0M58 22a2.4 2.4 0 1 0 0.1 0M66 38a2 2 0 1 0 0.1 0" fill={v('--earth-500')} opacity="0.55" />
    </svg>
  );
}

/**
 * A slippery puddle on a turf tile (D-120): shallow water with a bright rim and two ripples. Țup slides across it to the
 * next dry tile. Drawn over the tile's face (the 0…88 band of TileArt's viewBox).
 */
export function PuddleArt({ p }: { p: string }) {
  return (
    <svg viewBox="0 0 100 100" width="100%" height="100%" overflow="visible" aria-hidden="true" data-puddle="">
      <path d="M14 46c0-16 14-26 34-26 22 0 38 8 38 24s-14 30-38 30C26 74 14 62 14 46z" fill="var(--_s1)" opacity="0.55" />
      <path d="M16 44c0-14 13-22 32-22 20 0 36 7 36 21s-13 27-36 27C28 70 16 58 16 44z" fill={`url(#${p}puddle)`} />
      <path d="M28 36 Q40 28 56 30" stroke={v('--white')} strokeWidth="4" fill="none" strokeLinecap="round" opacity="0.65" />
      <ellipse cx="60" cy="50" rx="12" ry="5" fill="none" stroke={v('--white')} strokeWidth="2.4" opacity="0.5" />
      <ellipse cx="60" cy="50" rx="5" ry="2" fill="none" stroke={v('--white')} strokeWidth="2" opacity="0.5" />
    </svg>
  );
}

/**
 * A wooden garden gate between two posts (D-120). Closed it stops Țup like a bush; `open` (Țup has the key) swings the
 * door aside on its hinge (Scene.module.css `gateDoor`).
 */
export function GateArt({ p, open }: { p: string; open: boolean }) {
  return (
    <svg viewBox="0 0 100 100" width="100%" height="100%" overflow="visible" aria-hidden="true">
      <ellipse cx="50" cy="90" rx="42" ry="6" fill="rgba(36,31,71,0.2)" />
      <rect x="6" y="18" width="14" height="72" rx="5" fill={v('--earth-700')} />
      <rect x="80" y="18" width="14" height="72" rx="5" fill={v('--earth-700')} />
      <circle cx="13" cy="16" r="8" fill={v('--earth-500')} /><circle cx="87" cy="16" r="8" fill={v('--earth-500')} />
      <g data-gate-door="" data-open={open || undefined}>
        <rect x="20" y="30" width="60" height="52" rx="6" fill={`url(#${p}wood)`} />
        <path d="M34 32v48M50 32v48M66 32v48" stroke={v('--earth-700')} strokeWidth="2.5" opacity="0.45" />
        <path d="M22 40h56M22 72h56" stroke={v('--earth-700')} strokeWidth="5" strokeLinecap="round" />
        <path d="M24 72 L76 40" stroke={v('--earth-700')} strokeWidth="5" strokeLinecap="round" />
        {/* the lock: a keyhole that waits for the key */}
        <circle cx="70" cy="56" r="7" fill={`url(#${p}gold)`} />
        <path d="M70 53v6" stroke={v('--ink-900')} strokeWidth="2.6" strokeLinecap="round" />
        <path d="M26 34 Q40 31 54 32" stroke={v('--white')} strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.4" />
      </g>
    </svg>
  );
}

/** The gate key (D-120): a gold key with a round bow and two teeth, on its own tile. */
export function KeyArt({ p }: { p: string }) {
  return (
    <svg viewBox="0 0 60 60" width="100%" height="100%" overflow="visible" aria-hidden="true">
      <ellipse cx="30" cy="56" rx="16" ry="3.5" fill="rgba(36,31,71,0.2)" />
      <g transform="rotate(-24 30 30)">
        <circle cx="17" cy="30" r="12" fill={`url(#${p}gold)`} />
        <circle cx="17" cy="30" r="4.5" fill="var(--_t2)" />
        <rect x="26" y="26" width="30" height="8" rx="4" fill={`url(#${p}gold)`} />
        <path d="M46 34v8M53 34v6" stroke={v('--sun-600')} strokeWidth="5" strokeLinecap="round" />
        <path d="M10 25 Q13 20 19 20" stroke={v('--white')} strokeWidth="2.6" fill="none" strokeLinecap="round" opacity="0.7" />
      </g>
    </svg>
  );
}

/** The garden hedgehog (D-120): a round brown back of spines, a pale face looking right, small feet. */
export function HedgehogArt({ p }: { p: string }) {
  return (
    <svg viewBox="0 0 100 80" width="100%" height="100%" overflow="visible" aria-hidden="true">
      <ellipse cx="50" cy="74" rx="38" ry="6" fill="rgba(36,31,71,0.22)" />
      <path d="M12 66C8 42 26 18 50 18c22 0 36 14 38 34 1 10-3 16-10 18H20c-5 0-8-1-8-4z" fill={`url(#${p}spines)`} />
      <path d="M22 36l-6-8M32 26l-2-10M45 20l0-10M58 21l4-10M70 28l7-8M16 50l-9-3M82 42l8-5" stroke={v('--earth-700')} strokeWidth="4" strokeLinecap="round" />
      <path d="M58 70c0-16 12-26 24-24 10 2 14 10 10 16-4 6-16 9-34 8z" fill={v('--fur-300')} />
      <circle cx="93" cy="61" r="4.5" fill={v('--ink-900')} />
      <circle cx="78" cy="55" r="3.2" fill={v('--ink-900')} /><circle cx="79" cy="54" r="1.1" fill={v('--white')} />
      <path d="M28 72v5M44 72v5M66 72v5" stroke={v('--earth-700')} strokeWidth="6" strokeLinecap="round" />
      <path d="M22 46c3-12 12-20 24-22" stroke={v('--white')} strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.3" />
    </svg>
  );
}
