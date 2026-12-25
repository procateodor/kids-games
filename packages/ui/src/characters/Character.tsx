import * as React from 'react';
import { useInView, useReducedMotionConfig } from 'motion/react';
import { useHeld } from './hold';
import { cn } from '../lib/cn';
import { CAST } from './cast';
import { Cheeks, Eyes, MouthShape, eyesOpen } from './face';
import { Effects } from './fx';
import { POSE_DEFS, REST, type Loop, type Move, type Part, type PartPose } from './poses';
import type { ArmKind, CharacterId, CharacterSpec, Drawing, Expression, Pose, Pt } from './types';

export interface CharacterProps extends Omit<React.SVGProps<SVGSVGElement>, 'ref' | 'children'> {
  /** Who: `tup`, `martinel`, `ilinca`, or a Dot buddy (`oac`, `mimi`, `nori`, `sori`); Țup if neither this nor `spec` is given. */
  who?: CharacterId;
  /** A character of one's own on the same rig, in place of a member of the cast. Keep the object: a new one is drawn anew. */
  spec?: CharacterSpec;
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

/*
 * The rig moves by the browser's own animations (CSS transitions and Web Animations), not by a script that writes every
 * part on every frame: seven friends on the screen were most of what a slow tablet did all day.
 */

/** Turn about a point of the 120 × 120 drawing. */
const pivot = ([x, y]: Pt): React.CSSProperties => ({ transformBox: 'view-box', transformOrigin: `${x}px ${y}px` });
const NEUTRAL: Required<Move> = { x: 0, y: 0, rotate: 0, scale: 1, scaleX: 1, scaleY: 1 };
/** Where a pose holds a part: always the same functions in the same order, so a turn goes by its degrees and not the short way. */
const toTransform = (m: Move): string => {
  const { x, y, rotate, scale, scaleX, scaleY } = { ...NEUTRAL, ...m };
  return `translate(${x}px, ${y}px) scale(${scale * scaleX}, ${scale * scaleY}) rotate(${rotate}deg)`;
};
/** A loop's move as a keyframe: the three apart, so the turn a loop has come to can be read back in degrees. */
const toFrame = (m: Move) => {
  const { x, y, rotate, scale, scaleX, scaleY } = { ...NEUTRAL, ...m };
  return { translate: `${x}px ${y}px`, rotate: `${rotate}deg`, scale: `${scale * scaleX} ${scale * scaleY}` };
};
// a pose arrives smoothly and settles with barely an overshoot (calmer since D-131): the curves of two springs, 220/24/0.9 and 200/22
const ARRIVE = 'transform 343ms cubic-bezier(0.23, 0.09, 0.273, 1.053)';
const SETTLE = { duration: 447, easing: 'cubic-bezier(0.246, 0.174, 0.201, 1.215)' };

/** Keyframes of a movement: `at(i)` for each time, each step eased; `rest` (s) holds the last one before it comes round again. */
function framesOf(at: (i: number) => Move, times: readonly number[], duration: number, rest = 0, easing = 'ease-in-out'): Keyframe[] {
  const share = duration / (duration + rest);
  const frames: Keyframe[] = times.map((t, i) => ({ ...toFrame(at(i)), offset: t * share, easing }));
  if (rest) frames.push({ ...toFrame(at(times.length - 1)), offset: 1 });
  return frames;
}

interface Loops { key: string; frames: Keyframe[]; options: KeyframeAnimationOptions }
const LOOPS = new WeakMap<PartPose, Loops>();
/** A part's loop as the browser plays it (made once for each pose of a part); `key` tells two that are the same movement. */
function loopOf(p: PartPose, loop: Loop): Loops {
  let made = LOOPS.get(p);
  if (!made) {
    const lists = Object.entries(loop) as [keyof Move, number[]][];
    const n = lists[0]?.[1].length ?? 1;
    const { duration = 2, repeatDelay = 0, delay = 0, ease = 'easeInOut' } = p;
    const times = p.times ?? Array.from({ length: n }, (_, i) => i / (n - 1));
    const frames = framesOf((i) => Object.fromEntries(lists.map(([k, v]) => [k, v[i]])), times, duration, repeatDelay, ease === 'linear' ? 'linear' : 'ease-in-out');
    const options: KeyframeAnimationOptions = { duration: (duration + repeatDelay) * 1000, delay: delay * 1000, iterations: Infinity };
    made = { key: JSON.stringify([frames, options.duration, delay]), frames, options };
    LOOPS.set(p, made);
  }
  return made;
}

/** Plays `loop` on a part while it is given, and lets the part down softly from wherever it is when it ends (`animated`), or at once. `held`: it stands where it is. */
function useLoop(loop: Loops | undefined, animated: boolean, held: boolean) {
  const ref = React.useRef<SVGGElement>(null);
  const playing = React.useRef<Animation | null>(null);
  const latest = React.useRef(loop);
  latest.current = loop;
  const key = loop?.key;
  React.useLayoutEffect(() => {
    const el = ref.current;
    if (typeof el?.animate !== 'function') return;
    const was = playing.current;
    let left: Keyframe | null = null;
    if (was?.playState === 'running' && animated && !key) {
      const { translate, rotate, scale } = getComputedStyle(el);
      left = { translate, rotate, scale };
    }
    was?.cancel();
    const next = latest.current;
    playing.current = key && next ? el.animate(next.frames, next.options) : left && el.animate([left, toFrame(NEUTRAL)], SETTLE);
  }, [key, animated]);
  React.useLayoutEffect(() => {
    const a = playing.current;
    if (held) a?.pause?.();
    else if (a?.playState === 'paused') a.play();
  }, [key, animated, held]);
  React.useLayoutEffect(() => () => { playing.current?.cancel(); playing.current = null; }, []);
  return ref;
}

/** Whether the friend a part belongs to is held (hold.ts). */
const Held = React.createContext(false);

/**
 * One moving part: an outer group goes to the pose's resting place, an inner group plays its loop on top. Both
 * turn about the same pivot (in rig units). A drawing uses it for a part of its own (a propeller, a tail): then it has no `part`.
 */
export function Rigged({ part, at, p, rest, animated, children }: { part?: Part; at: Pt; p?: PartPose; rest?: Move; animated: boolean; children: React.ReactNode }) {
  const held = React.useContext(Held);
  // (a drawing is told „not moving” while its friend is held: the part stands where it is and is not let down)
  const [was, setWas] = React.useState(animated);
  if (!held && was !== animated) setWas(animated);
  const moving = held ? was : animated;
  const loop = useLoop(moving && p?.loop ? loopOf(p, p.loop) : undefined, moving, held);
  return (
    <g data-part={part} style={{ ...pivot(at), transform: toTransform({ ...(part && REST[part]), ...rest, ...p?.base }), transition: moving ? ARRIVE : 'none' }}>
      <g ref={loop} style={pivot(at)}>
        {children}
      </g>
    </g>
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
const BLINK: Record<string, Loops> = {};
/** The eyes shut about their own middle. */
const EYES: React.CSSProperties = { transformBox: 'fill-box', transformOrigin: 'center' };
/** The blink, each friend's at its own moment. */
const blinkOf = (who: CharacterId): Loops => BLINK[who] ??= {
  key: who,
  frames: framesOf((i) => ({ scaleY: i === 2 ? 0.08 : 1 }), [0, 0.9, 0.93, 0.96, 1], 4.4),
  options: { duration: 4400, delay: BLINK_OFFSET[who] * 1000, iterations: Infinity },
};

/** The hop of a reaction, and what the shadow under it does. */
const HOP_TIMES = [0, 0.16, 0.46, 0.76, 0.9, 1];
const hopFrames = (y: number[], scaleX: number[], scaleY: number[]) => framesOf((i) => ({ y: y[i], scaleX: scaleX[i], scaleY: scaleY[i] }), HOP_TIMES, 0.75, 0, 'ease-out');
const HOP_BODY = hopFrames([0, 1.5, -15, 0, -1.5, 0], [1, 1.12, 0.93, 1.12, 0.98, 1], [1, 0.84, 1.12, 0.86, 1.03, 1]);
const HOP_SHADOW = hopFrames([0, 0, 0, 0, 0, 0], [1, 1.06, 0.65, 1.08, 1, 1], [1, 1.06, 0.65, 1.08, 1, 1]);

/**
 * A member of the cast (D-125), drawn in code on a shared rig and animated by the browser: `<Character who="tup"
 * pose="wave" />`. Poses move parts (body, head, arms, ears) with springs and gentle loops; the eyes blink; effects
 * (sparkles, thought dots, Zs) sit around the pose; `react` plays a one-off hop with squash and stretch. Static when
 * `motion={false}`, under reduced motion, or off screen, and held behind a panel (hold.ts). Drawn again only when something about it changed: it stands in
 * bars and panels that are drawn many times a second.
 */
export const Character = React.memo(React.forwardRef<SVGSVGElement, CharacterProps>(function Character(
  { who = 'tup', spec = CAST[who], pose = 'idle', expression, size = 160, motion: motionOn = true, flip = false, shadow = true, label, react = 0, className, style, ...props },
  forwarded,
) {
  const def = POSE_DEFS[pose];
  const reduced = useReducedMotionConfig();
  const local = React.useRef<SVGSVGElement>(null);
  React.useImperativeHandle(forwarded, () => local.current as SVGSVGElement);
  const inView = useInView(local, { margin: '120px' });
  const animated = motionOn && !reduced && inView;
  // behind a panel: the browser's loops pause where they are, and what a script moves (eyes, tails, effects) stops
  const held = useHeld(local);
  const lively = animated && !held;
  // a reaction: the body hops (squash and stretch) and the face beams for a moment
  const hop = React.useRef<SVGGElement>(null);
  const hopShadow = React.useRef<SVGGElement>(null);
  const [beaming, setBeaming] = React.useState(false);
  const reacted = React.useRef(react);
  React.useEffect(() => {
    if (react === reacted.current) return;
    reacted.current = react;
    setBeaming(true);
    const done = window.setTimeout(() => setBeaming(false), 1000);
    if (motionOn && !reduced) {
      for (const [g, frames] of [[hop.current, HOP_BODY], [hopShadow.current, HOP_SHADOW]] as const) {
        if (typeof g?.animate !== 'function') continue;
        for (const a of g.getAnimations()) a.cancel();
        g.animate(frames, 750);
      }
    }
    return () => window.clearTimeout(done);
  }, [react, motionOn, reduced]);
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
  const blink = useLoop(animated && eyesOpen(face) ? blinkOf(who) : undefined, false, held);
  const gaze = def.gaze ?? [0, 0];
  // behind the body the shoulders sit 2 px further out, so a resting hand peeks past the silhouette
  const front = { armL: def.armsInFront?.includes('armL') ?? false, armR: def.armsInFront?.includes('armR') ?? false };
  const shoulderL: Pt = front.armL ? spec.arms.l : [spec.arms.l[0] - 2, spec.arms.l[1]];
  const shoulderR: Pt = front.armR ? spec.arms.r : [spec.arms.r[0] + 2, spec.arms.r[1]];
  // a drawing that moves on its own gets told whether the character is animating
  const draw = (d: Drawing | undefined): React.ReactNode => (typeof d === 'function' ? d(lively) : d);
  const R = (part: Part, at: Pt, children: React.ReactNode) => (
    <Rigged part={part} at={at} p={parts[part]} rest={rest[part]} animated={animated}>{children}</Rigged>
  );
  const arm = (side: 'l' | 'r', at: Pt) => spec.arms.draw?.(side, at, lively)
    ?? <Arm at={at} len={spec.arms.len} w={spec.arms.w} color={armColor} kind={spec.arms.kind} />;
  const armL = R('armL', shoulderL, arm('l', shoulderL));
  const armR = R('armR', shoulderR, arm('r', shoulderR));

  return (
    <Held.Provider value={held}>
    <svg
      ref={local}
      viewBox="0 0 120 120"
      width={size}
      height={size}
      data-slot="character"
      data-character={spec.id}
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
        <g ref={hopShadow} style={pivot([60, 109])}>
          {R('shadow', [60, 110], (
            <ellipse cx={60} cy={108.5} rx={26} ry={3.6} className="fill-[#8f8fbd]/40 dark:fill-black/45" />
          ))}
        </g>
      )}
      <g ref={hop} style={pivot([60, 108])}>
      {R('root', [60, 72], (
        <g>
          {/* the character: flat shapes in three tones, what is behind one tone darker, no outlines (D-129) */}
          <g id={rigId} transform={flip ? 'translate(120 0) scale(-1 1)' : undefined}>
            <Feet feet={spec.feet} color={spec.colors.shade} />
            {R('torso', [60, 106], (
              <>
                {spec.back && R('back', spec.back.pivot, draw(spec.back.node))}
                {spec.headBack && R('head', spec.head.pivot, draw(spec.headBack))}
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
                    <g ref={blink} style={EYES}>
                      {spec.eyes.draw?.(face, gaze, lively) ?? <Eyes spec={spec} expression={face} look={gaze} glance={lively} />}
                    </g>
                    {spec.mouth.draw?.(face, def.mouth, lively) ?? <MouthShape spec={spec} expression={face} mouth={def.mouth} talking={lively && def.mouth === 'talk'} />}
                    {draw(spec.accessory)}
                  </>
                ))}
                {front.armL && armL}
                {front.armR && armR}
                {draw(spec.front)}
              </>
            ))}
          </g>
        </g>
      ))}
      </g>
      {draw(spec.beside)}
      <Effects fx={def.fx} anchor={spec.fxAnchor} flip={flip} animated={lively} />
    </svg>
    </Held.Provider>
  );
}));

/** A character's display name and one-line blurb (for captions, alt text, pickers). */
export function characterInfo(who: CharacterId): { name: string; blurb: string } {
  const { name, blurb } = CAST[who];
  return { name, blurb };
}
