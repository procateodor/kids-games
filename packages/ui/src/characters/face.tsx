import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import type { CharacterSpec, Expression } from './types';
import type { Mouth } from './poses';
import { INK, WHITE, c } from './paint';

/*
 * The face: big eyes (a white eye ringed in the body's shade, a dark pupil looking a little inward, a large and a small
 * catchlight; or goggle eyes: a white ball with a dot), brows only when they say something (sad, surprised), and a mouth
 * drawn from a handful of shapes. Sizes scale from the spec's eye size and mouth width.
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

function Eye({ x, y, r, state, side, goggle, lid, ring, look, glance }: {
  x: number; y: number; r: number; state: EyeState; side: 'l' | 'r'; goggle: boolean; lid: string; ring: string;
  /** Where the pupils look (rig units), and whether they glance about when the pose looks nowhere in particular. */
  look: readonly [number, number]; glance: boolean;
}) {
  const stroke = Math.max(1.6, r * 0.55);
  const ball = r * 1.9;
  // the white of a big eye
  const wx = r * (state === 'wide' ? 1.6 : 1.45);
  const wy = r * (state === 'wide' ? 1.7 : 1.75);
  const top = goggle ? ball : wy;
  const dir = side === 'l' ? 1 : -1;
  let shape: ReactNode;
  if (state === 'arc') {
    shape = <path d={`M${x - r * 1.1} ${y + r * 0.35} Q${x} ${y - r * 1.3} ${x + r * 1.1} ${y + r * 0.35}`} fill="none" stroke={INK} strokeWidth={stroke} strokeLinecap="round" />;
  } else if (state === 'shut') {
    shape = <path d={`M${x - r * 1.1} ${y - r * 0.1} Q${x} ${y + r * 0.95} ${x + r * 1.1} ${y - r * 0.1}`} fill="none" stroke={INK} strokeWidth={stroke} strokeLinecap="round" />;
  } else if (goggle) {
    const k = state === 'big' ? 1.15 : state === 'wide' ? 1.22 : state === 'sad' ? 0.95 : 1;
    const rx = r * k;
    const ry = state === 'wide' ? rx * 1.05 : rx * 1.18;
    shape = (
      <Pupils look={look} glance={glance}>
        {/* a glossy bead on the white ball: deep ink and a crisp catchlight */}
        <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={INK} />
        <circle cx={x + rx * 0.32} cy={y - ry * 0.4} r={rx * (state === 'big' ? 0.42 : 0.36)} fill={WHITE} />
        {state === 'big' && <circle cx={x - rx * 0.35} cy={y + ry * 0.4} r={rx * 0.18} fill={WHITE} />}
      </Pupils>
    );
  } else {
    // the pupil: bigger when excited, smaller when surprised, lower when sad, always a little towards the nose
    const pr = r * (state === 'big' ? 1.05 : state === 'wide' ? 0.72 : 0.92);
    const px = x + dir * r * 0.22;
    const py = y + (state === 'sad' ? r * 0.45 : r * 0.12);
    shape = (
      <>
        <ellipse cx={x} cy={y} rx={wx} ry={wy} fill={WHITE} stroke={ring} strokeWidth={Math.max(1, r * 0.22)} />
        <Pupils look={look} glance={glance}>
          <ellipse cx={px} cy={py} rx={pr} ry={pr * 1.08} fill={INK} />
          <circle cx={px + pr * 0.36} cy={py - pr * 0.42} r={pr * (state === 'big' ? 0.44 : 0.38)} fill={WHITE} />
          <circle cx={px - pr * 0.34} cy={py + pr * 0.4} r={pr * 0.17} fill={WHITE} />
        </Pupils>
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

/**
 * The pupils (and their catchlights): they turn to where the pose looks, and when it looks nowhere in particular they
 * glance to one side, back, to the other side and back, now and then (only while the character animates).
 */
function Pupils({ look, glance, children }: { look: readonly [number, number]; glance: boolean; children: ReactNode }) {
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

/** Both eyes for an expression; `look` turns the pupils, `glance` lets them wander when idle. */
export function Eyes({ spec, expression, look = [0, 0], glance = false }: { spec: CharacterSpec; expression: Expression; look?: readonly [number, number]; glance?: boolean }) {
  const { l, r, size, style } = spec.eyes;
  const [sl, sr] = EYES[expression];
  const goggle = style === 'goggle';
  return (
    <>
      <Eye x={l[0]} y={l[1]} r={size} state={sl} side="l" goggle={goggle} lid={spec.colors.body} ring={spec.colors.shade} look={look} glance={glance} />
      <Eye x={r[0]} y={r[1]} r={size} state={sr} side="r" goggle={goggle} lid={spec.colors.body} ring={spec.colors.shade} look={look} glance={glance} />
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
