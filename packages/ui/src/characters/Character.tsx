import * as React from 'react';
import { motion, useAnimationControls, useInView, useReducedMotionConfig, type MotionStyle, type Transition } from 'motion/react';
import { cn } from '../lib/cn';
import { CAST } from './cast';
import { Cheeks, Eyes, MouthShape, eyesOpen } from './face';
import { Effects } from './fx';
import { POSE_DEFS, REST, type Loop, type Move, type MoveKey, type Part, type PartPose } from './poses';
import type { ArmKind, CharacterId, CharacterSpec, Drawing, Expression, Pose, Pt } from './types';

export interface CharacterProps extends Omit<React.SVGProps<SVGSVGElement>, 'ref' | 'children'> {
  /** Who: `tup`, `martinel`, `ilinca`, or a Dot buddy (`oac`, `mimi`, `nori`, `sori`). */
  who: CharacterId;
  /** The body pose; each moves the rig's parts with springs and loops. */
  pose?: Pose;
  /** The face; defaults to the pose's own (sleep always keeps the eyes shut). */
  expression?: Expression;
  /** Width and height in px (the drawing is square). */
  size?: number;
  /** Animate (default). Off, or under reduced motion, the character holds the pose still. */
  motion?: boolean;
  /** Mirror the character (face and point to the left). */
  flip?: boolean;
  /** Draw the ground shadow (default). */
  shadow?: boolean;
  /** An accessible name; without one the character is decorative (aria-hidden). */
  label?: string;
  /**
   * Raise this number to make the character react once (a tap, a right answer): it crouches, hops with a stretch, lands
   * with a squash and beams for a moment. Under reduced motion only the face beams.
   */
  react?: number;
}

/**
 * Turn about a point of the 120 × 120 drawing: with `transform-box: view-box` the origin is a fraction of the viewBox,
 * so Motion's own originX/originY carry it (a raw transform-origin in style would be overwritten by Motion's default).
 */
const pivot = ([x, y]: Pt): MotionStyle => ({ transformBox: 'view-box', originX: x / 120, originY: y / 120 });
const NEUTRAL: Required<Move> = { x: 0, y: 0, rotate: 0, scale: 1, scaleX: 1, scaleY: 1 };
// a pose arrives smoothly and settles with barely an overshoot (calmer since D-131)
const SPRING: Transition = { type: 'spring', stiffness: 220, damping: 24, mass: 0.9 };
const SETTLE: Transition = { type: 'spring', stiffness: 200, damping: 22 };
const INSTANT: Transition = { duration: 0 };

function loopTransition(p: PartPose, loop: Loop): Transition {
  const t: Transition = {
    duration: p.duration ?? 2,
    times: p.times,
    delay: p.delay ?? 0,
    repeatDelay: p.repeatDelay ?? 0,
    repeat: Infinity,
    ease: p.ease ?? 'easeInOut',
  };
  const perKey: Record<string, Transition> = {};
  for (const k of Object.keys(loop) as MoveKey[]) perKey[k] = t;
  return { default: SETTLE, ...perKey } as Transition;
}

/**
 * One moving part: an outer group springs to the pose's resting place, an inner group plays its loop on top. Both
 * turn about the same pivot (in rig units).
 */
function Rigged({ part, at, p, rest, animated, children }: { part: Part; at: Pt; p?: PartPose; rest?: Move; animated: boolean; children: React.ReactNode }) {
  const base = { ...NEUTRAL, ...REST[part], ...rest, ...p?.base };
  const loop = animated ? p?.loop : undefined;
  return (
    <motion.g data-part={part} style={pivot(at)} initial={false} animate={base} transition={animated ? SPRING : INSTANT}>
      <motion.g style={pivot(at)} initial={false} animate={loop ? { ...NEUTRAL, ...loop } : NEUTRAL} transition={loop && p ? loopTransition(p, loop) : animated ? SETTLE : INSTANT}>
        {children}
      </motion.g>
    </motion.g>
  );
}

/**
 * A one-piece limb, hanging from the shoulder (the rig rotates it): narrow at the top, widening to a soft rounded tip,
 * like a toy's flipper or paw. No forearm, no hand, no thumb: never a human arm.
 */
function limb(x: number, y: number, len: number, top: number, tip: number): string {
  const end = y + len;
  return `M${x - top} ${y} L${x - tip} ${end} A${tip} ${tip} 0 0 0 ${x + tip} ${end} L${x + top} ${y} A${top} ${top} 0 0 0 ${x - top} ${y} Z`;
}

/** How each kind of limb is cut: [width at the shoulder, width at the tip, share of the length], the widths as multiples of `w`. */
const LIMBS: Record<ArmKind, readonly [number, number, number]> = { stick: [0.4, 0.58, 1], thin: [0.22, 0.42, 1], nub: [0.5, 0.6, 0.62] };

/** One arm: a single flat piece in the shade tone, drawn behind the body so only its tip shows at rest. */
function Arm({ at, len, w, color, kind = 'stick' }: { at: Pt; len: number; w: number; color: string; kind?: ArmKind }) {
  const [top, tip, share] = LIMBS[kind];
  return <path d={limb(at[0], at[1], len * share, w * top, w * tip)} fill={color} />;
}

/** The two feet, flat ovals in the shade tone; they tuck 2 units up into the body so they stay fused when the torso leans. */
function Feet({ feet, color }: { feet: CharacterSpec['feet']; color: string }) {
  const { l, r, rx, ry, kind = 'oval' } = feet;
  if (kind === 'none') return null;
  const one = ([cx, cy]: Pt, side: 'l' | 'r') => {
    const y = cy - 2;
    const out = side === 'l' ? -1 : 1;
    if (kind === 'long') return <ellipse key={side} cx={cx + out * 2} cy={y} rx={rx * 1.2} ry={ry + 1.2} transform={`rotate(${out * 8} ${cx + out * 2} ${y})`} fill={color} />;
    if (kind === 'tiny') return <circle key={side} cx={cx} cy={y} r={ry + 1} fill={color} />;
    return <ellipse key={side} cx={cx} cy={y} rx={rx} ry={ry + 1} fill={color} />;
  };
  return <>{one(l, 'l')}{one(r, 'r')}</>;
}

const BLINK_OFFSET: Record<CharacterId, number> = { tup: 0, martinel: 1.3, ilinca: 0.6, oac: 2.1, mimi: 0.9, nori: 1.7, sori: 2.6 };

/**
 * A member of the cast (D-125), drawn in code on a shared rig and animated with Motion: `<Character who="tup"
 * pose="wave" />`. Poses move parts (body, head, arms, ears) with springs and gentle loops; the eyes blink; effects
 * (sparkles, thought dots, Zs) sit around the pose; `react` plays a one-off hop with squash and stretch. Static when
 * `motion={false}`, under reduced motion, or off screen.
 */
export const Character = React.forwardRef<SVGSVGElement, CharacterProps>(function Character(
  { who, pose = 'idle', expression, size = 160, motion: motionOn = true, flip = false, shadow = true, label, react = 0, className, style, ...props },
  forwarded,
) {
  const spec = CAST[who];
  const def = POSE_DEFS[pose];
  const reduced = useReducedMotionConfig();
  const local = React.useRef<SVGSVGElement>(null);
  React.useImperativeHandle(forwarded, () => local.current as SVGSVGElement);
  const inView = useInView(local, { margin: '120px' });
  const animated = motionOn && !reduced && inView;
  // a reaction: the body hops (squash and stretch) and the face beams for a moment
  const hop = useAnimationControls();
  const hopShadow = useAnimationControls();
  const [beaming, setBeaming] = React.useState(false);
  const reacted = React.useRef(react);
  React.useEffect(() => {
    if (react === reacted.current) return;
    reacted.current = react;
    setBeaming(true);
    const done = window.setTimeout(() => setBeaming(false), 1000);
    if (motionOn && !reduced) {
      const times = [0, 0.16, 0.46, 0.76, 0.9, 1];
      void hop.start({ y: [0, 1.5, -15, 0, -1.5, 0], scaleY: [1, 0.84, 1.12, 0.86, 1.03, 1], scaleX: [1, 1.12, 0.93, 1.12, 0.98, 1] }, { duration: 0.75, times, ease: 'easeOut' });
      void hopShadow.start({ scale: [1, 1.06, 0.65, 1.08, 1, 1] }, { duration: 0.75, times, ease: 'easeOut' });
    }
    return () => window.clearTimeout(done);
  }, [react, motionOn, reduced, hop, hopShadow]);
  const posed: Expression = def.forceExpression ? def.expression : (expression ?? def.expression);
  const face: Expression = beaming && !def.forceExpression ? 'excited' : posed;
  const rawId = React.useId();
  const rigId = `rig-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  // what sits behind the body is one tone darker (D-129)
  const armColor = spec.colors.shade;
  // a character may hang its arms further out than the rig's own rest (Sori's are two of its rays)
  const rest: Partial<Record<Part, Move>> = spec.arms.rest === undefined ? {} : { armL: { rotate: spec.arms.rest }, armR: { rotate: -spec.arms.rest } };
  // the character's own idle movement lies over the shared idle
  const parts = pose === 'idle' && spec.idle ? { ...def.parts, ...spec.idle } : def.parts;
  const blink = animated && eyesOpen(face);
  const gaze = def.gaze ?? [0, 0];
  // behind the body the shoulders sit 2 px further out, so a resting hand peeks past the silhouette
  const front = { armL: def.armsInFront?.includes('armL') ?? false, armR: def.armsInFront?.includes('armR') ?? false };
  const shoulderL: Pt = front.armL ? spec.arms.l : [spec.arms.l[0] - 2, spec.arms.l[1]];
  const shoulderR: Pt = front.armR ? spec.arms.r : [spec.arms.r[0] + 2, spec.arms.r[1]];
  // a drawing that moves on its own gets told whether the character is animating
  const draw = (d: Drawing | undefined): React.ReactNode => (typeof d === 'function' ? d(animated) : d);
  const R = (part: Part, at: Pt, children: React.ReactNode) => (
    <Rigged part={part} at={at} p={parts[part]} rest={rest[part]} animated={animated}>{children}</Rigged>
  );
  const armL = R('armL', shoulderL, <Arm at={shoulderL} len={spec.arms.len} w={spec.arms.w} color={armColor} kind={spec.arms.kind} />);
  const armR = R('armR', shoulderR, <Arm at={shoulderR} len={spec.arms.len} w={spec.arms.w} color={armColor} kind={spec.arms.kind} />);

  return (
    <svg
      ref={local}
      viewBox="0 0 120 120"
      width={size}
      height={size}
      data-slot="character"
      data-character={who}
      data-pose={pose}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
      className={cn('shrink-0 overflow-visible select-none', className)}
      style={style}
      {...props}
    >
      {shadow && (
        <motion.g style={pivot([60, 109])} initial={false} animate={hopShadow}>
          {R('shadow', [60, 110], (
            <ellipse cx={60} cy={108.5} rx={26} ry={3.6} className="fill-[#8f8fbd]/40 dark:fill-black/45" />
          ))}
        </motion.g>
      )}
      <motion.g style={pivot([60, 108])} initial={false} animate={hop}>
      {R('root', [60, 72], (
        <g>
          {/* the character: flat shapes in three tones, what is behind one tone darker, no outlines (D-129) */}
          <g id={rigId} transform={flip ? 'translate(120 0) scale(-1 1)' : undefined}>
            <Feet feet={spec.feet} color={spec.colors.shade} />
            {R('torso', [60, 106], (
              <>
                {spec.back && R('back', spec.back.pivot, draw(spec.back.node))}
                {/* arms grow from behind the body (and behind a separate head), like a toy's paws */}
                {!front.armL && armL}
                {!front.armR && armR}
                {draw(spec.body)}
                {R('head', spec.head.pivot, (
                  <>
                    {spec.ears?.l && R('earL', spec.ears.l.pivot, draw(spec.ears.l.node))}
                    {spec.ears?.r && R('earR', spec.ears.r.pivot, draw(spec.ears.r.node))}
                    {spec.head.node}
                    {spec.bodyFront}
                    {spec.faceExtras}
                    <Cheeks spec={spec} />
                    {/* the eyes blink, and turn to the pose's gaze (or glance about when idle) */}
                    <motion.g
                      initial={false}
                      animate={blink ? { scaleY: [1, 1, 0.08, 1, 1] } : { scaleY: 1 }}
                      transition={blink ? { duration: 4.4, times: [0, 0.9, 0.93, 0.96, 1], repeat: Infinity, delay: BLINK_OFFSET[who] } : INSTANT}
                    >
                      <Eyes spec={spec} expression={face} look={gaze} glance={animated} />
                    </motion.g>
                    <MouthShape spec={spec} expression={face} mouth={def.mouth} talking={animated && def.mouth === 'talk'} />
                    {spec.accessory}
                  </>
                ))}
                {front.armL && armL}
                {front.armR && armR}
              </>
            ))}
          </g>
        </g>
      ))}
      </motion.g>
      <Effects fx={def.fx} anchor={spec.fxAnchor} flip={flip} animated={animated} />
    </svg>
  );
});

/** A character's display name and one-line blurb (for captions, alt text, pickers). */
export function characterInfo(who: CharacterId): { name: string; blurb: string } {
  const { name, blurb } = CAST[who];
  return { name, blurb };
}
