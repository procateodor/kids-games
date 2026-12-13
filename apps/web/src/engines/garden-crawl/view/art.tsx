import type { Direction, Power } from '../logic/types';

/** The garden's drawings (palette colours inline, doc 20 §3): grass tiles, rocks, leaves, power-ups, Ilinca. */
export function TileArt({ alt }: { alt: boolean }) {
  return (
    <svg viewBox="0 0 100 100" width="100%" height="100%" preserveAspectRatio="none" aria-hidden="true">
      <rect x="2" y="2" width="96" height="96" rx="16" fill={alt ? 'var(--grass-300)' : 'var(--grass-400)'} />
      <path d="M22 70 q3 -10 6 0 M70 30 q3 -10 6 0" stroke="var(--grass-500)" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.6" />
    </svg>
  );
}

export function RockArt() {
  return (
    <svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true">
      <ellipse cx="50" cy="82" rx="38" ry="9" fill="var(--ink-900)" opacity="0.14" />
      <path d="M14 74 C10 48 28 22 52 20 C76 18 92 42 86 70 C82 82 22 86 14 74 Z" fill="var(--stone-500)" />
      <path d="M22 62 C22 42 36 30 54 28 C70 27 80 40 80 52" stroke="var(--stone-300)" strokeWidth="7" fill="none" strokeLinecap="round" />
    </svg>
  );
}

/** A leaf with its number: `state` next (glows), later (waits), decoy (a wrong number, dimmer). */
export function LeafArt({ label, state }: { label: string; state: 'next' | 'later' | 'decoy' }) {
  const fill = state === 'decoy' ? 'var(--stone-300)' : 'var(--leaf-500)';
  const vein = state === 'decoy' ? 'var(--stone-500)' : 'var(--grass-700)';
  return (
    <svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true">
      <ellipse cx="50" cy="86" rx="30" ry="7" fill="var(--ink-900)" opacity="0.14" />
      <path d="M50 8 C82 22 88 60 50 84 C12 60 18 22 50 8 Z" fill={fill} />
      <path d="M50 18 V80" stroke={vein} strokeWidth="3" strokeLinecap="round" opacity="0.5" />
      <circle cx="50" cy="46" r="21" fill="var(--white)" />
      <text x="50" y="47" textAnchor="middle" dominantBaseline="central" fontSize={label.length > 2 ? 18 : label.length > 1 ? 23 : 28}
        fontWeight="800" fill={state === 'decoy' ? 'var(--ink-500)' : 'var(--ink-900)'} fontFamily="var(--font-display)">{label}</text>
    </svg>
  );
}

export function PowerArt({ kind }: { kind: Power | 'gift' }) {
  if (kind === 'heart') return (
    <svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true">
      <path d="M50 84 C20 64 8 46 14 30 C20 14 42 12 50 30 C58 12 80 14 86 30 C92 46 80 64 50 84 Z" fill="var(--apple-500)" />
      <path d="M28 30 C30 24 36 22 40 24" stroke="var(--white)" strokeWidth="6" fill="none" strokeLinecap="round" opacity="0.7" />
    </svg>
  );
  if (kind === 'snail') return (
    <svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true">
      <path d="M10 80 H80 C88 80 92 74 90 68 L70 66 Z" fill="var(--muzzle-200)" />
      <circle cx="52" cy="50" r="28" fill="var(--carrot-500)" />
      <path d="M52 50 m-14 0 a14 14 0 1 1 14 14 a8 8 0 1 1 -8 -8" stroke="var(--carrot-700)" strokeWidth="5" fill="none" strokeLinecap="round" />
      <path d="M84 66 L90 46 M90 68 L96 50" stroke="var(--muzzle-200)" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
  if (kind === 'scissors') return (
    <svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true">
      <circle cx="30" cy="72" r="13" fill="none" stroke="var(--dir-up)" strokeWidth="8" />
      <circle cx="70" cy="72" r="13" fill="none" stroke="var(--dir-up)" strokeWidth="8" />
      <path d="M38 62 L66 14 M62 62 L34 14" stroke="var(--stone-500)" strokeWidth="8" strokeLinecap="round" />
    </svg>
  );
  if (kind === 'rainbow') return (
    <svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true">
      {['var(--apple-500)', 'var(--carrot-500)', 'var(--sun-400)', 'var(--leaf-500)', 'var(--dir-up)'].map((c, i) => (
        <path key={c} d={`M${12 + i * 7} 74 A${38 - i * 7} ${38 - i * 7} 0 0 1 ${88 - i * 7} 74`} stroke={c} strokeWidth="7" fill="none" />
      ))}
    </svg>
  );
  return (
    <svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true">
      <rect x="16" y="40" width="68" height="46" rx="8" fill="var(--violet-500)" />
      <rect x="10" y="28" width="80" height="18" rx="6" fill="var(--violet-600)" />
      <rect x="44" y="28" width="12" height="58" fill="var(--sun-400)" />
      <path d="M50 28 C38 10 22 18 34 28 M50 28 C62 10 78 18 66 28" stroke="var(--sun-400)" strokeWidth="7" fill="none" strokeLinecap="round" />
      <text x="50" y="72" textAnchor="middle" fontSize="22" fontWeight="800" fill="var(--white)" fontFamily="var(--font-display)">?</text>
    </svg>
  );
}

const RAINBOW = ['var(--apple-500)', 'var(--carrot-500)', 'var(--sun-400)', 'var(--leaf-500)', 'var(--dir-up)', 'var(--violet-500)'];
/** A segment of Ilinca: green with a spot, or a rainbow colour under the surprise. */
export function SegmentArt({ index, rainbow }: { index: number; rainbow: boolean }) {
  const fill = rainbow ? RAINBOW[index % RAINBOW.length] : index % 2 ? 'var(--grass-500)' : 'var(--leaf-500)';
  return (
    <svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true">
      <circle cx="50" cy="54" r="40" fill={fill} />
      <circle cx="38" cy="40" r="10" fill="var(--white)" opacity="0.35" />
      <circle cx="62" cy="64" r="7" fill="var(--grass-700)" opacity={rainbow ? 0 : 0.35} />
    </svg>
  );
}

const LOOK: Record<Direction, readonly [number, number]> = { up: [0, -5], down: [0, 5], left: [-5, 0], right: [5, 0] };
/** Ilinca's head: eyes looking where she crawls, cheeks, two antennae. */
export function HeadArt({ dir, rainbow, mood }: { dir: Direction; rainbow: boolean; mood: 'happy' | 'oops' | 'cheer' }) {
  const [lx, ly] = LOOK[dir];
  return (
    <svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true">
      <path d="M36 24 C30 10 24 6 18 8 M64 24 C70 10 76 6 82 8" stroke="var(--grass-700)" strokeWidth="5" fill="none" strokeLinecap="round" />
      <circle cx="17" cy="8" r="6" fill="var(--apple-500)" /><circle cx="83" cy="8" r="6" fill="var(--apple-500)" />
      <circle cx="50" cy="54" r="44" fill={rainbow ? 'var(--sun-400)' : 'var(--leaf-500)'} />
      <circle cx="36" cy="48" r="12" fill="var(--white)" /><circle cx="64" cy="48" r="12" fill="var(--white)" />
      {mood === 'oops' ? (
        <path d="M28 48 L44 48 M56 48 L72 48" stroke="var(--ink-900)" strokeWidth="5" strokeLinecap="round" />
      ) : (
        <>
          <circle cx={36 + lx} cy={48 + ly} r="6.5" fill="var(--ink-900)" />
          <circle cx={64 + lx} cy={48 + ly} r="6.5" fill="var(--ink-900)" />
        </>
      )}
      <circle cx="24" cy="66" r="7" fill="var(--blush)" opacity="0.7" /><circle cx="76" cy="66" r="7" fill="var(--blush)" opacity="0.7" />
      {mood === 'cheer'
        ? <path d="M38 68 Q50 84 62 68 Z" fill="var(--apple-700)" />
        : <path d="M40 70 Q50 78 60 70" stroke="var(--ink-900)" strokeWidth="4" fill="none" strokeLinecap="round" />}
    </svg>
  );
}

const ARROW_ROT: Record<Direction, number> = { right: 0, down: 90, left: 180, up: 270 };
/** A D-pad arrow in its direction's colour (the palette's dir-* pair, as in Țup's Path). */
export function ArrowArt({ dir }: { dir: Direction }) {
  return (
    <svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true">
      <rect x="4" y="10" width="92" height="86" rx="26" fill={`var(--dir-${dir}-edge)`} />
      <rect x="4" y="4" width="92" height="84" rx="26" fill={`var(--dir-${dir})`} />
      <rect x="12" y="10" width="76" height="22" rx="11" fill="var(--white)" opacity="0.18" />
      <g transform={`rotate(${ARROW_ROT[dir]} 50 46)`}>
        <path d="M26 46 H66 M52 30 L70 46 L52 62" stroke="var(--white)" strokeWidth="11" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
}
