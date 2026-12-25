import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import type { CharacterSpec, Expression } from './types';
import type { Mouth } from './poses';
import { INK, WHITE } from './paint';

/*
 * The face (flat since D-129): solid dot eyes (or goggle eyes: a dot on a white ball), brows only when they say
 * something (sad, surprised), and a mouth drawn from a handful of shapes. No catchlights, no whites, no tongues.
 * Sizes scale from the spec's eye size and mouth width.
 */

type EyeState = 'open' | 'big' | 'wide' | 'sad' | 'arc' | 'shut';

const EYES: Record<Expression, readonly [EyeState, EyeState]> = {
  happy: ['open', 'open'],
  excited: ['big', 'big'],
  wink: ['open', 'arc'],
  surprised: ['wide', 'wide'],
  sad: ['sad', 'sad'],
  sleepy: ['shut', 'shut'],
};

/** Whether the face's eyes are open (and so can blink). */
export const eyesOpen = (e: Expression) => EYES[e].every((s) => s !== 'arc' && s !== 'shut');

/** How big the dot is in each open state: [rx, ry] as multiples of the eye size. */
const DOT: Record<'open' | 'big' | 'wide' | 'sad', readonly [number, number]> = {
  open: [1, 1.22],
  big: [1.22, 1.5],
  wide: [1.08, 1.08],
  sad: [0.95, 1.1],
};

function Eye({ x, y, r, state, side, goggle, lid, look, glance }: {
  x: number; y: number; r: number; state: EyeState; side: 'l' | 'r'; goggle: boolean; lid: string;
  /** Where the eyes look (rig units), and whether they glance about when the pose looks nowhere in particular. */
  look: readonly [number, number]; glance: boolean;
}) {
  const stroke = Math.max(2, r * 0.7);
  const ball = r * 1.95;
  const dir = side === 'l' ? 1 : -1;
  // closed eyes are a little wider than the dot they replace, so a wink reads at small sizes
  const half = r * 1.35;
  let shape: ReactNode;
  let top = goggle ? ball : r * 1.22;
  if (state === 'arc') {
    shape = <path d={`M${x - half} ${y + r * 0.4} Q${x} ${y - r * 1.4} ${x + half} ${y + r * 0.4}`} fill="none" stroke={INK} strokeWidth={stroke} strokeLinecap="round" />;
  } else if (state === 'shut') {
    shape = <path d={`M${x - half} ${y - r * 0.1} Q${x} ${y + r * 1.1} ${x + half} ${y - r * 0.1}`} fill="none" stroke={INK} strokeWidth={stroke} strokeLinecap="round" />;
  } else {
    const [kx, ky] = DOT[state];
    const rx = r * kx;
    const ry = r * ky;
    if (!goggle) top = ry;
    shape = (
      <Pupils look={look} glance={glance}>
        <ellipse cx={x} cy={y + (state === 'sad' ? r * 0.25 : 0)} rx={rx} ry={ry} fill={INK} />
      </Pupils>
    );
  }
  return (
    <g>
      {goggle && <circle cx={x} cy={y} r={ball} fill={WHITE} />}
      {goggle && (state === 'arc' || state === 'shut') && <circle cx={x} cy={y} r={ball + 0.4} fill={lid} />}
      {shape}
      {state === 'sad' && (
        <path d={`M${x - dir * r * 1.3} ${y - top - 1.6} L${x + dir * r * 1.1} ${y - top - 4.4}`} stroke={INK} strokeWidth={stroke * 0.85} strokeLinecap="round" />
      )}
      {state === 'wide' && (
        <path d={`M${x - r * 1.1} ${y - top - 3} Q${x} ${y - top - 6} ${x + r * 1.1} ${y - top - 3}`} fill="none" stroke={INK} strokeWidth={stroke * 0.85} strokeLinecap="round" />
      )}
    </g>
  );
}

/**
 * The dots of the eyes: they turn to where the pose looks, and when it looks nowhere in particular they
 * glance to one side, back, to the other side and back, now and then (only while the character animates).
 */
export function Pupils({ look, glance, children }: { look: readonly [number, number]; glance: boolean; children: ReactNode }) {
  const idle = glance && look[0] === 0 && look[1] === 0;
  return (
    <motion.g
      initial={false}
      animate={idle ? { x: [0, 0, 1.6, 1.6, 0, 0, -1.4, -1.4, 0], y: [0, 0, -0.3, -0.3, 0, 0, 0.2, 0.2, 0] } : { x: look[0], y: look[1] }}
      transition={idle
        ? { duration: 9, times: [0, 0.3, 0.34, 0.46, 0.5, 0.7, 0.74, 0.86, 0.9], repeat: Infinity, ease: 'easeInOut' }
        : { type: 'spring', stiffness: 260, damping: 20 }}
    >
      {children}
    </motion.g>
  );
}

/** Both eyes for an expression; `look` turns them, `glance` lets them wander when idle. */
export function Eyes({ spec, expression, look = [0, 0], glance = false }: { spec: CharacterSpec; expression: Expression; look?: readonly [number, number]; glance?: boolean }) {
  const { l, r, size, style } = spec.eyes;
  const [sl, sr] = EYES[expression];
  const goggle = style === 'goggle';
  return (
    <>
      <Eye x={l[0]} y={l[1]} r={size} state={sl} side="l" goggle={goggle} lid={spec.colors.body} look={look} glance={glance} />
      <Eye x={r[0]} y={r[1]} r={size} state={sr} side="r" goggle={goggle} lid={spec.colors.body} look={look} glance={glance} />
    </>
  );
}

type MouthShape = 'smile' | 'grin' | 'o' | 'frown' | 'snore' | 'hmm' | 'open';
const MOUTHS: Record<Expression, MouthShape> = { happy: 'smile', excited: 'grin', wink: 'smile', surprised: 'o', sad: 'frown', sleepy: 'snore' };

/** The mouth for an expression, unless the pose speaks (talk) or ponders (hmm). `talking` animates the open mouth. */
export function MouthShape({ spec, expression, mouth, talking }: { spec: CharacterSpec; expression: Expression; mouth?: Mouth; talking: boolean }) {
  const { x, y, w } = spec.mouth;
  const shape: MouthShape = expression === 'sleepy' ? 'snore' : mouth === 'talk' ? 'open' : mouth === 'hmm' ? 'hmm' : MOUTHS[expression];
  const sw = Math.min(2.6, Math.max(2, w * 0.26));
  const line = { fill: 'none', stroke: INK, strokeWidth: sw, strokeLinecap: 'round' as const };
  switch (shape) {
    case 'smile':
      return <path d={`M${x - w / 2} ${y} Q${x} ${y + w * 0.6} ${x + w / 2} ${y}`} {...line} />;
    case 'grin':
      return <path d={`M${x - w * 0.6} ${y - 1} Q${x} ${y + w * 1.05} ${x + w * 0.6} ${y - 1} Z`} fill={INK} stroke={INK} strokeWidth={1.4} strokeLinejoin="round" />;
    case 'o':
      return <ellipse cx={x} cy={y + 1} rx={w * 0.22} ry={w * 0.3} fill={INK} />;
    case 'frown':
      return <path d={`M${x - w * 0.36} ${y + w * 0.28} Q${x} ${y - w * 0.18} ${x + w * 0.36} ${y + w * 0.28}`} {...line} />;
    case 'snore':
      return <ellipse cx={x} cy={y + 1} rx={w * 0.14} ry={w * 0.11} fill={INK} />;
    case 'hmm':
      return <path d={`M${x - w * 0.34} ${y + 1.2} Q${x} ${y - 0.4} ${x + w * 0.4} ${y - 1.4}`} {...line} />;
    case 'open':
      return (
        <motion.g
          initial={false}
          animate={talking ? { scaleY: [0.35, 1, 0.5, 0.95, 0.35] } : { scaleY: 0.8 }}
          transition={talking ? { duration: 0.9, repeat: Infinity, ease: 'easeInOut' } : { duration: 0 }}
        >
          <ellipse cx={x} cy={y + 1} rx={w * 0.36} ry={w * 0.32} fill={INK} />
        </motion.g>
      );
  }
}

/** Blush. */
export function Cheeks({ spec }: { spec: CharacterSpec }) {
  const ch = spec.cheeks;
  if (!ch) return null;
  return (
    <g fill={ch.color} opacity={ch.opacity ?? 0.4}>
      <ellipse cx={ch.l[0]} cy={ch.l[1]} rx={ch.r0} ry={ch.r0 * 0.62} />
      <ellipse cx={ch.r[0]} cy={ch.r[1]} rx={ch.r0} ry={ch.r0 * 0.62} />
    </g>
  );
}
