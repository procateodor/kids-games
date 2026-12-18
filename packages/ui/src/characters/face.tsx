import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import type { CharacterSpec, Expression } from './types';
import type { Mouth } from './poses';
import { INK, WHITE, c } from './paint';

/*
 * The face: dot eyes with a catchlight (or goggle eyes: a white ball with a dot), brows only when they say something
 * (sad, surprised), and a mouth drawn from a handful of shapes. Sizes scale from the spec's eye size and mouth width.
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

function Eye({ x, y, r, state, side, goggle, lid }: { x: number; y: number; r: number; state: EyeState; side: 'l' | 'r'; goggle: boolean; lid: string }) {
  const stroke = Math.max(1.6, r * 0.55);
  const ball = r * 1.9;
  const top = goggle ? ball : r * 1.2;
  const dir = side === 'l' ? 1 : -1;
  let shape: ReactNode;
  if (state === 'arc') {
    shape = <path d={`M${x - r * 1.1} ${y + r * 0.35} Q${x} ${y - r * 1.3} ${x + r * 1.1} ${y + r * 0.35}`} fill="none" stroke={INK} strokeWidth={stroke} strokeLinecap="round" />;
  } else if (state === 'shut') {
    shape = <path d={`M${x - r * 1.1} ${y - r * 0.1} Q${x} ${y + r * 0.95} ${x + r * 1.1} ${y - r * 0.1}`} fill="none" stroke={INK} strokeWidth={stroke} strokeLinecap="round" />;
  } else {
    const k = state === 'big' ? 1.15 : state === 'wide' ? 1.22 : state === 'sad' ? 0.95 : 1;
    const rx = r * k;
    const ry = state === 'wide' ? rx * 1.05 : rx * 1.18;
    shape = (
      <>
        {/* a glossy bead: deep ink and a crisp catchlight */}
        <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={INK} />
        <circle cx={x + rx * 0.32} cy={y - ry * 0.4} r={rx * (state === 'big' ? 0.42 : 0.36)} fill={WHITE} />
        {state === 'big' && <circle cx={x - rx * 0.35} cy={y + ry * 0.4} r={rx * 0.18} fill={WHITE} />}
      </>
    );
  }
  return (
    <g>
      {goggle && <circle cx={x} cy={y} r={ball} fill={WHITE} />}
      {goggle && (state === 'arc' || state === 'shut') && <circle cx={x} cy={y} r={ball + 0.4} fill={lid} />}
      {shape}
      {state === 'sad' && (
        <path d={`M${x - dir * r * 1.2} ${y - top - 1.2} L${x + dir * r} ${y - top - 3.8}`} stroke={INK} strokeWidth={stroke * 0.8} strokeLinecap="round" />
      )}
      {state === 'wide' && (
        <path d={`M${x - r} ${y - top - 3} Q${x} ${y - top - 6.5} ${x + r} ${y - top - 3}`} fill="none" stroke={INK} strokeWidth={stroke * 0.8} strokeLinecap="round" />
      )}
    </g>
  );
}

/** Both eyes for an expression. */
export function Eyes({ spec, expression }: { spec: CharacterSpec; expression: Expression }) {
  const { l, r, size, style } = spec.eyes;
  const [sl, sr] = EYES[expression];
  const goggle = style === 'goggle';
  return (
    <>
      <Eye x={l[0]} y={l[1]} r={size} state={sl} side="l" goggle={goggle} lid={spec.colors.body} />
      <Eye x={r[0]} y={r[1]} r={size} state={sr} side="r" goggle={goggle} lid={spec.colors.body} />
    </>
  );
}

type MouthShape = 'smile' | 'grin' | 'o' | 'frown' | 'snore' | 'hmm' | 'open';
const MOUTHS: Record<Expression, MouthShape> = { happy: 'smile', excited: 'grin', wink: 'smile', surprised: 'o', sad: 'frown', sleepy: 'snore' };

/** The mouth for an expression, unless the pose speaks (talk) or ponders (hmm). `talking` animates the open mouth. */
export function MouthShape({ spec, expression, mouth, talking }: { spec: CharacterSpec; expression: Expression; mouth?: Mouth; talking: boolean }) {
  const { x, y, w } = spec.mouth;
  const shape: MouthShape = expression === 'sleepy' ? 'snore' : mouth === 'talk' ? 'open' : mouth === 'hmm' ? 'hmm' : MOUTHS[expression];
  const sw = Math.min(2.6, Math.max(1.8, w * 0.2));
  const line = { fill: 'none', stroke: INK, strokeWidth: sw, strokeLinecap: 'round' as const };
  switch (shape) {
    case 'smile':
      return <path d={`M${x - w / 2} ${y} Q${x} ${y + w * 0.6} ${x + w / 2} ${y}`} {...line} />;
    case 'grin':
      return (
        <g>
          <path d={`M${x - w * 0.6} ${y - 1} Q${x} ${y + w * 1.05} ${x + w * 0.6} ${y - 1} Z`} fill={INK} stroke={INK} strokeWidth={1.2} strokeLinejoin="round" />
          <ellipse cx={x} cy={y + w * 0.3} rx={w * 0.24} ry={w * 0.12} fill={c('pink-500')} />
        </g>
      );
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
          <ellipse cx={x} cy={y + 1 + w * 0.14} rx={w * 0.2} ry={w * 0.1} fill={c('pink-500')} />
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
