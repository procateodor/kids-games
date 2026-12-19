import * as React from 'react';
import { motion, useAnimationControls, useInView, useReducedMotion, type MotionStyle, type Transition } from 'motion/react';
import { cn } from '../lib/cn';
import feltUrl from './felt.webp';
import { CAST } from './cast';
import { Cheeks, Eyes, MouthShape, eyesOpen } from './face';
import { Effects } from './fx';
import { POSE_DEFS, REST, type Loop, type Move, type MoveKey, type Part, type PartPose } from './poses';
import type { ArmKind, CharacterId, CharacterSpec, Expression, Pose, Pt } from './types';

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
const SPRING: Transition = { type: 'spring', stiffness: 260, damping: 18, mass: 0.9 };
const SETTLE: Transition = { type: 'spring', stiffness: 200, damping: 22 };
const INSTANT: Transition = { duration: 0 };

function loopTransition(p: PartPose, loop: Loop): Transition {
  const t: Transition = {
    duration: p.duration ?? 2,
    times: p.times,
    delay: p.delay ?? 0,
    repeatDelay: p.repeatDelay ?? 0,
    repeat: Infinity,
    ease: 'easeInOut',
  };
  const perKey: Record<string, Transition> = {};
  for (const k of Object.keys(loop) as MoveKey[]) perKey[k] = t;
  return { default: SETTLE, ...perKey } as Transition;
}

/**
 * One moving part: an outer group springs to the pose's resting place, an inner group plays its loop on top. Both
 * turn about the same pivot (in rig units).
 */
function Rigged({ part, at, pose, animated, children }: { part: Part; at: Pt; pose: Pose; animated: boolean; children: React.ReactNode }) {
  const p = POSE_DEFS[pose].parts[part];
  const base = { ...NEUTRAL, ...REST[part], ...p?.base };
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

/** One arm; each kind is its own silhouette, all in the body colour (drawn behind the body, so only the tip shows). */
function Arm({ at, len, w, color, accent, kind = 'stick' }: { at: Pt; len: number; w: number; color: string; accent: string; kind?: ArmKind }) {
  const [x, y] = at;
  const end = y + len;
  switch (kind) {
    case 'mitten': { // a soft bunny paw
      const d = limb(x, y, len, w * 0.34, w * 0.62);
      return <g><path d={d} fill={color} /></g>;
    }
    case 'paw': // a fat bear paw with a pad
      return (
        <g>
          <path d={limb(x, y, len, w * 0.5, w * 0.74)} fill={color} />
          
          <ellipse cx={x} cy={end + w * 0.3} rx={w * 0.42} ry={w * 0.3} fill={accent} />
        </g>
      );
    case 'thin': { // a slim little limb
      const d = limb(x, y, len, w * 0.2, w * 0.4);
      return <g><path d={d} fill={color} /></g>;
    }
    case 'webbed': { // a frog's flipper: three soft bumps along the tip
      const tip = w * 0.6;
      return (
        <g fill={color}>
          <path d={limb(x, y, len, w * 0.32, tip)} />
          
          {[35, 90, 145].map((deg) => {
            const r = (deg * Math.PI) / 180;
            return <circle key={deg} cx={x + Math.cos(r) * tip * 0.85} cy={end + Math.sin(r) * tip * 0.85} r={w * 0.27} />;
          })}
        </g>
      );
    }
    case 'nub': { // a short soft nub, for round toys
      const d = limb(x, y, len * 0.6, w * 0.5, w * 0.6);
      return <g><path d={d} fill={color} /></g>;
    }
    default: {
      const d = limb(x, y, len, w * 0.42, w * 0.55);
      return <g><path d={d} fill={color} /></g>;
    }
  }
}

/** The two feet; they tuck 2 units up into the body so they stay fused when the torso leans. */
function Feet({ feet, color, accent }: { feet: CharacterSpec['feet']; color: string; accent: string }) {
  const { l, r, rx, ry, kind = 'oval' } = feet;
  if (kind === 'none') return null;
  const one = ([cx, cy]: Pt, side: 'l' | 'r') => {
    const y = cy - 2;
    const out = side === 'l' ? -1 : 1;
    switch (kind) {
      case 'long':
      { // long bunny feet, toes turned out
        const foot = (fill: string) => <ellipse cx={cx + out * 2} cy={y} rx={rx * 1.2} ry={ry + 1.2} transform={`rotate(${out * 10} ${cx + out * 2} ${y})`} fill={fill} />;
        return <g key={side}>{foot(color)}</g>;
      }
      case 'paw': // a paw with toe beans
        return (
          <g key={side}>
            <ellipse cx={cx} cy={y} rx={rx} ry={ry + 1.4} fill={color} />
            
            <g fill={accent}>
              <circle cx={cx - rx * 0.45} cy={y + ry * 0.55} r={1.3} /><circle cx={cx} cy={y + ry * 0.75} r={1.4} /><circle cx={cx + rx * 0.45} cy={y + ry * 0.55} r={1.3} />
            </g>
          </g>
        );
      case 'webbed': // three round toes along the front
        return (
          <g key={side} fill={color}>
            <ellipse cx={cx} cy={y} rx={rx * 0.85} ry={ry + 0.6} />
            <circle cx={cx - rx * 0.7} cy={y + ry * 0.7} r={ry * 0.75} /><circle cx={cx} cy={y + ry * 1.05} r={ry * 0.75} /><circle cx={cx + rx * 0.7} cy={y + ry * 0.7} r={ry * 0.75} />
          </g>
        );
      case 'tiny':
        return <circle key={side} cx={cx} cy={y} r={ry + 1} fill={color} />;
      default:
        return <g key={side}><ellipse cx={cx} cy={y} rx={rx} ry={ry + 1} fill={color} /></g>;
    }
  };
  return <>{one(l, 'l')}{one(r, 'r')}</>;
}

/** A soft contact shadow under the feet (darker in the middle, fading out). */
function GroundFilter({ id }: { id: string }) {
  return (
    <filter id={id} x="-30%" y="-200%" width="160%" height="500%">
      <feGaussianBlur stdDeviation="2.2" />
    </filter>
  );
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
  const reduced = useReducedMotion();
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
  const filterId = `clay-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const rigId = `${filterId}-rig`;
  // below 64 px the felt would only read as noise
  const finish = size >= 64;
  // limbs share the body's colour, so the fused silhouette reads as one moulded shape
  const armColor = spec.colors.body;
  const blink = animated && eyesOpen(face);
  const gaze = def.gaze ?? [0, 0];
  // behind the body the shoulders sit 2 px further out, so a resting hand peeks past the silhouette
  const front = { armL: def.armsInFront?.includes('armL') ?? false, armR: def.armsInFront?.includes('armR') ?? false };
  const shoulderL: Pt = front.armL ? spec.arms.l : [spec.arms.l[0] - 2, spec.arms.l[1]];
  const shoulderR: Pt = front.armR ? spec.arms.r : [spec.arms.r[0] + 2, spec.arms.r[1]];
  const R = (part: Part, at: Pt, children: React.ReactNode) => (
    <Rigged part={part} at={at} pose={pose} animated={animated}>{children}</Rigged>
  );
  const accent = spec.colors.accent ?? spec.colors.shade;
  const armL = R('armL', shoulderL, <Arm at={shoulderL} len={spec.arms.len} w={spec.arms.w} color={armColor} accent={accent} kind={spec.arms.kind} />);
  const armR = R('armR', shoulderR, <Arm at={shoulderR} len={spec.arms.len} w={spec.arms.w} color={armColor} accent={accent} kind={spec.arms.kind} />);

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
      <defs>
        <GroundFilter id={`${filterId}-ground`} />
        <radialGradient id={`${filterId}-vol`} gradientUnits="userSpaceOnUse" cx="46" cy="50" r="66">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.7" />
          <stop offset="0.42" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="0.5" stopColor="#000000" stopOpacity="0" />
          <stop offset="1" stopColor="#000000" stopOpacity="0.55" />
        </radialGradient>
        <mask id={`${filterId}-mask`} maskUnits="userSpaceOnUse" x="-20" y="-20" width="160" height="160" style={{ maskType: 'alpha' }}>
          <use href={`#${rigId}`} />
        </mask>
        <pattern id={`${filterId}-felt`} patternUnits="userSpaceOnUse" width="44" height="44">
          <image href={feltUrl} width="44" height="44" />
        </pattern>
      </defs>
      {shadow && (
        <motion.g style={pivot([60, 109])} initial={false} animate={hopShadow}>
          {R('shadow', [60, 110], (
            <g filter={`url(#${filterId}-ground)`}>
              <ellipse cx={60} cy={109} rx={31} ry={5} className="fill-black/10 dark:fill-black/40" />
              <ellipse cx={60} cy={108.5} rx={20} ry={3} className="fill-black/15 dark:fill-black/45" />
            </g>
          ))}
        </motion.g>
      )}
      <motion.g style={pivot([60, 108])} initial={false} animate={hop}>
      {R('root', [60, 72], (
        <g>
          {/* the character, pure vector; the finish below is masked to a live copy of it */}
          <g id={rigId} transform={flip ? 'translate(120 0) scale(-1 1)' : undefined}>
            <Feet feet={spec.feet} color={spec.colors.body} accent={accent} />
            {R('torso', [60, 106], (
              <>
                {/* arms grow from behind the body (and behind a separate head), like a toy's paws */}
                {!front.armL && armL}
                {!front.armR && armR}
                {spec.body}
                {R('head', spec.head.pivot, (
                  <>
                    {spec.ears?.l && R('earL', spec.ears.l.pivot, spec.ears.l.node)}
                    {spec.ears?.r && R('earR', spec.ears.r.pivot, spec.ears.r.node)}
                    {spec.head.node}
                    {spec.bodyFront}
                    {spec.faceExtras}
                    <Cheeks spec={spec} />
                    {/* the eyes blink; their pupils turn to the pose's gaze (or glance about when idle) */}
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
          {/* the finish: one soft light and one felt texture over the whole silhouette, so body, limbs and ears read as
              one plush toy (no per-part shading seams). Vector paints and blend modes only, no filters: as sharp moving as still */}
          {finish && (
            <>
              {/* a mask isolates its group, so each blend sits on its own masked group and blends with the character */}
              <g mask={`url(#${filterId}-mask)`} pointerEvents="none" style={{ mixBlendMode: 'soft-light' }}>
                <rect x={-10} y={-10} width={140} height={140} fill={`url(#${filterId}-vol)`} />
              </g>
              <g mask={`url(#${filterId}-mask)`} pointerEvents="none" opacity={0.75} style={{ mixBlendMode: 'overlay' }}>
                <rect x={-10} y={-10} width={140} height={140} fill={`url(#${filterId}-felt)`} />
              </g>
            </>
          )}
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
