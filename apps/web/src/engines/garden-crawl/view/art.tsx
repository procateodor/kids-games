import type { Direction, Power } from '../logic/types';

/** The garden's drawings (palette colours inline, doc 20 §3): grass tiles, rocks, leaves, power-ups, Ilinca. */

/** A small deterministic hash of a cell, for the clover and daisies that grow on some tiles. */
export const cellSeed = (col: number, row: number) => ((col * 37 + row * 101 + 7) * 2654435761) % 997;

/** Blades of grass on a tile's face, three patterns. */
const BLADES = [
  'M18 64q2-8 5-10M24 66q0-7 2-11M68 30q2-8 5-10M74 32q0-7 2-11',
  'M30 40q2-8 5-10M36 42q0-7 2-11M62 70q2-8 5-10M68 72q0-7 2-11',
  'M58 24q2-8 5-10M64 26q0-7 2-11M20 52q2-8 5-10M26 54q0-7 2-11M72 66q2-8 5-10',
];

/**
 * A lawn cell (D-121): flat, edge to edge with its neighbours, two shades in a chequer so the child can count the steps,
 * blades of grass and, on some cells, a clover or a daisy (`seed`). The bed under the lawn is the raised slab (the
 * board in Scene.module.css), so the lawn reads as one garden rather than a floor of tiles. Colours are the scene's
 * custom properties, so the garden turns to dusk with the theme.
 */
export function TileArt({ alt, seed = 0 }: { alt: boolean; seed?: number }) {
  return (
    <svg viewBox="0 0 100 100" width="100%" height="100%" preserveAspectRatio="none" aria-hidden="true">
      <rect width="100" height="100" fill={alt ? 'var(--_turfAlt)' : 'var(--_turf)'} />
      <path d={BLADES[seed % 3]} stroke="var(--_blade)" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.4" />
      {seed % 9 === 1 && (
        <g transform={`translate(${seed % 2 ? 70 : 26} ${seed % 3 ? 66 : 30})`} fill="var(--_blade)" opacity="0.6">
          <circle cx="-4" cy="-3" r="4.5" /><circle cx="4" cy="-3" r="4.5" /><circle cx="0" cy="4" r="4.5" />
        </g>
      )}
      {seed % 17 === 3 && (
        <g transform={`translate(${seed % 2 ? 30 : 72} ${seed % 3 ? 30 : 70})`}>
          {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="0" cy="-6" rx="3.5" ry="6" fill="var(--white)" transform={`rotate(${a})`} />)}
          <circle r="3.5" fill="var(--sun-400)" />
        </g>
      )}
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
  // D-121: a round, glossy body bead like the Ilinca character's: two little feet, a darker belly, a top-left light
  return (
    <svg viewBox="0 0 100 100" width="100%" height="100%" overflow="visible" aria-hidden="true">
      <ellipse cx="36" cy="90" rx="8" ry="5" fill="var(--grass-700)" /><ellipse cx="64" cy="90" rx="8" ry="5" fill="var(--grass-700)" />
      <circle cx="50" cy="52" r="40" fill={fill} />
      <path d="M14 60 A40 40 0 0 0 86 60 A40 30 0 0 1 14 60 Z" fill="var(--grass-700)" opacity={rainbow ? 0.15 : 0.28} />
      <ellipse cx="37" cy="34" rx="13" ry="9" fill="var(--white)" opacity="0.5" transform="rotate(-24 37 34)" />
      <circle cx="50" cy="52" r="40" fill="none" stroke="var(--grass-700)" strokeWidth="3" opacity="0.35" />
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
      <path d="M8 62 A44 44 0 0 0 92 62 A44 32 0 0 1 8 62 Z" fill="var(--grass-700)" opacity="0.22" />
      <ellipse cx="32" cy="28" rx="14" ry="8" fill="var(--white)" opacity="0.45" transform="rotate(-24 32 28)" />
      <circle cx="50" cy="54" r="44" fill="none" stroke="var(--grass-700)" strokeWidth="3" opacity="0.35" />
      {/* her flower, as on the Ilinca character */}
      <g transform="translate(70 20)">{[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="0" cy="-6" rx="4.5" ry="6.5" fill="var(--ear-pink)" transform={`rotate(${a})`} />)}<circle r="4" fill="var(--sun-400)" /></g>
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

const ROT: Record<Direction, number> = { right: 0, down: 90, left: 180, up: 270 };
/**
 * A D-pad arrow: a chunky white arrow (the shaft and a filled head, as on Țup's Path's blocks). The button under it is
 * the slab, in its direction's colour (Scene.module.css).
 */
export function ArrowArt({ dir }: { dir: Direction }) {
  return (
    <svg viewBox="0 0 128 128" width="100%" height="100%" aria-hidden="true">
      <g transform={`rotate(${ROT[dir]} 64 64)`}>
        <path d="M30 64h46" stroke="var(--white)" strokeWidth="20" strokeLinecap="round" />
        <path d="M68 36l30 28-30 28z" fill="var(--white)" stroke="var(--white)" strokeWidth="8" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

/** A ladybug seen from above, her head towards where she walks: a red dome with black spots, a soft shadow under her. */
export function BugArt({ dir }: { dir: Direction }) {
  return (
    <svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true">
      <ellipse cx="50" cy="60" rx="30" ry="26" fill="var(--ink-900)" opacity="0.16" />
      <g transform={`rotate(${ROT[dir]} 50 50)`}>
        <path d="M70 38 L84 30 M70 62 L84 70 M62 30 L66 20 M62 70 L66 80 M42 30 L40 20 M42 70 L40 80" stroke="var(--ink-900)" strokeWidth="4" strokeLinecap="round" />
        <circle cx="74" cy="50" r="12" fill="var(--ink-900)" />
        <circle cx="79" cy="45" r="3" fill="var(--white)" /><circle cx="79" cy="55" r="3" fill="var(--white)" />
        <ellipse cx="46" cy="50" rx="30" ry="27" fill="var(--apple-500)" />
        <path d="M70 50 H16" stroke="var(--ink-900)" strokeWidth="3" />
        <g fill="var(--ink-900)">
          <circle cx="56" cy="36" r="5" /><circle cx="56" cy="64" r="5" /><circle cx="36" cy="34" r="4.4" /><circle cx="36" cy="66" r="4.4" />
          <circle cx="28" cy="50" r="4" />
        </g>
        <ellipse cx="40" cy="36" rx="12" ry="5" fill="var(--white)" opacity="0.35" transform="rotate(-12 40 36)" />
      </g>
    </svg>
  );
}

/** The two burrows' colours: holes of the same colour are joined under the ground. */
export const BURROW_TINT = ['var(--carrot-500)', 'var(--violet-500)'] as const;
/** A burrow's hole, dug into the tile: a ring of earth in the pair's colour around a dark opening. */
export function BurrowArt({ pair }: { pair: number }) {
  return (
    <svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true">
      <ellipse cx="50" cy="52" rx="38" ry="30" fill="var(--earth-500)" />
      <ellipse cx="50" cy="52" rx="38" ry="30" fill="none" stroke={BURROW_TINT[pair % 2]} strokeWidth="7" />
      <ellipse cx="50" cy="56" rx="26" ry="19" fill="var(--earth-700)" />
      <ellipse cx="50" cy="60" rx="20" ry="13" fill="var(--ink-900)" opacity="0.85" />
      <path d="M24 42 C 30 32, 42 27, 54 27" stroke="var(--earth-300)" strokeWidth="5" fill="none" strokeLinecap="round" opacity="0.8" />
    </svg>
  );
}

/**
 * A flower bud. Closed, it stands on its stem and blocks the cell, with a tag showing the leaf it waits for; open, it lies
 * on the grass as a flower Ilinca crawls over.
 */
export function BudArt({ open, label }: { open: boolean; label: string }) {
  if (open) return (
    <svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true">
      {[0, 60, 120, 180, 240, 300].map((a) => <ellipse key={a} cx="50" cy="28" rx="13" ry="20" fill="var(--ear-pink)" transform={`rotate(${a} 50 50)`} />)}
      {[30, 150, 270].map((a) => <ellipse key={a} cx="50" cy="32" rx="8" ry="14" fill="var(--ear-pink-edge)" opacity="0.6" transform={`rotate(${a} 50 50)`} />)}
      <circle cx="50" cy="50" r="12" fill="var(--sun-400)" />
      <circle cx="46" cy="46" r="4" fill="var(--white)" opacity="0.6" />
    </svg>
  );
  return (
    <svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true">
      <ellipse cx="50" cy="90" rx="22" ry="6" fill="var(--ink-900)" opacity="0.16" />
      <path d="M50 88 V50" stroke="var(--grass-700)" strokeWidth="6" strokeLinecap="round" />
      <path d="M50 80 C 40 74, 30 72, 24 62 C 36 62, 46 68, 50 80 Z M50 74 C 60 68, 68 60, 72 52 C 62 54, 54 62, 50 74 Z" fill="var(--leaf-500)" />
      <path d="M32 26 C 32 46, 40 56, 50 56 C 60 56, 68 46, 68 26 C 62 30, 56 22, 50 12 C 44 22, 38 30, 32 26 Z" fill="var(--ear-pink-edge)" />
      <path d="M50 12 C 44 24, 42 38, 50 56 C 58 38, 56 24, 50 12 Z" fill="var(--ear-pink)" />
      <path d="M38 52 C 42 56, 58 56, 62 52 L 58 62 H 42 Z" fill="var(--grass-500)" />
      <circle cx="76" cy="24" r="17" fill="var(--white)" stroke="var(--ink-900)" strokeOpacity="0.2" strokeWidth="2" />
      <text x="76" y="25" textAnchor="middle" dominantBaseline="central" fontSize={label.length > 2 ? 13 : label.length > 1 ? 16 : 20}
        fontWeight="800" fill="var(--ink-900)" fontFamily="var(--font-display)">{label}</text>
    </svg>
  );
}
