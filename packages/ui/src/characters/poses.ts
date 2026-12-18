import type { Expression, Pose } from './types';

/** The rig's moving parts. */
export type Part = 'shadow' | 'root' | 'torso' | 'head' | 'armL' | 'armR' | 'earL' | 'earR';
export type MoveKey = 'x' | 'y' | 'rotate' | 'scale' | 'scaleX' | 'scaleY';
export type Move = Partial<Record<MoveKey, number>>;
export type Loop = Partial<Record<MoveKey, number[]>>;

/**
 * How a part holds a pose: `base` is where it springs to (and stays when motion is off); `loop` is a repeating
 * movement on top of it (keyframes start at rest, so a loop can begin anywhere without a jump).
 */
export interface PartPose { base?: Move; loop?: Loop; duration?: number; times?: number[]; repeatDelay?: number; delay?: number }

export type Mouth = 'talk' | 'hmm';
export type Fx = 'sparkles' | 'thought' | 'zzz' | 'surprise';

export interface PoseDef {
  /** The face the pose comes with (an `expression` prop overrides it, except while asleep). */
  expression: Expression;
  /** Asleep keeps the eyes shut whatever the expression. */
  forceExpression?: boolean;
  mouth?: Mouth;
  /** Where the pupils look, in rig units. */
  gaze?: readonly [number, number];
  fx?: Fx;
  /** Arms are drawn behind the body (only what sticks out shows); list one here when the pose brings that hand in front (to the chin). */
  armsInFront?: ReadonlyArray<'armL' | 'armR'>;
  parts: Partial<Record<Part, PartPose>>;
}

/** Arms hang a little outward at rest. */
export const REST: Partial<Record<Part, Move>> = { armL: { rotate: 26 }, armR: { rotate: -26 } };

const breathe = (duration = 3.2, amount = 0.03): PartPose => ({ loop: { scaleY: [1, 1 + amount, 1], scaleX: [1, 1 - amount / 3, 1] }, duration });
const sway = (key: MoveKey, values: number[], duration: number, extra: Omit<PartPose, 'loop' | 'duration'> = {}): PartPose => ({ loop: { [key]: values } as Loop, duration, ...extra });

const HOP = [0, 0.4, 0.75, 1];
const SPIN = [0, 0.2, 0.6, 0.8, 1];
const STARTLE = [0, 0.12, 0.3, 1];

/** Every pose, as targets for the rig's parts (rotate in degrees; arms: 0 hangs straight down, +° swings the left arm up and out). */
export const POSE_DEFS: Record<Pose, PoseDef> = {
  idle: {
    expression: 'happy',
    parts: {
      torso: breathe(),
      armL: sway('rotate', [0, 5, 0], 3.2),
      armR: sway('rotate', [0, -5, 0], 3.2),
      earL: sway('rotate', [0, -4, 0], 3.2, { delay: 0.3 }),
      earR: sway('rotate', [0, 4, 0], 3.2, { delay: 0.6 }),
    },
  },
  wave: {
    expression: 'happy',
    parts: {
      torso: breathe(2.4, 0.02),
      head: { base: { rotate: -4 }, ...sway('rotate', [0, -2, 0], 1.5) },
      armR: { base: { rotate: -140 }, ...sway('rotate', [0, -26, 6, -26, 0], 1.2, { repeatDelay: 0.3 }) },
      earR: sway('rotate', [0, 7, 0], 1.5),
    },
  },
  cheer: {
    expression: 'excited',
    parts: {
      root: sway('y', [0, -14, 0, 0], 0.9, { times: HOP }),
      shadow: sway('scale', [1, 0.7, 1, 1], 0.9, { times: HOP }),
      torso: { loop: { scaleY: [1, 1.05, 0.9, 1], scaleX: [1, 0.97, 1.06, 1] }, duration: 0.9, times: HOP },
      armL: { base: { rotate: 150 }, ...sway('rotate', [0, 14, 0, 0], 0.9, { times: HOP }) },
      armR: { base: { rotate: -150 }, ...sway('rotate', [0, -14, 0, 0], 0.9, { times: HOP }) },
      earL: sway('rotate', [0, -10, 6, 0], 0.9, { times: HOP }),
      earR: sway('rotate', [0, 10, -6, 0], 0.9, { times: HOP }),
    },
  },
  celebrate: {
    expression: 'excited',
    fx: 'sparkles',
    parts: {
      root: { loop: { y: [0, -18, -18, 0, 0], rotate: [0, 0, 360, 360, 360] }, duration: 1.8, times: SPIN, repeatDelay: 0.25 },
      shadow: sway('scale', [1, 0.6, 0.6, 1, 1], 1.8, { times: SPIN, repeatDelay: 0.25 }),
      torso: sway('scaleY', [1, 0.92, 1.04, 0.92, 1], 1.8, { times: SPIN, repeatDelay: 0.25 }),
      armL: { base: { rotate: 140 }, ...sway('rotate', [0, 16, 0], 0.6) },
      armR: { base: { rotate: -140 }, ...sway('rotate', [0, -16, 0], 0.6) },
    },
  },
  think: {
    expression: 'happy',
    mouth: 'hmm',
    gaze: [1.6, -1.8],
    fx: 'thought',
    armsInFront: ['armR'],
    parts: {
      torso: breathe(3.6, 0.02),
      head: { base: { rotate: -8 }, ...sway('rotate', [0, -3, 0], 3.6) },
      armL: { base: { rotate: 10 } },
      armR: { base: { rotate: 152 }, ...sway('rotate', [0, 5, 0], 1.8) },
      earL: sway('rotate', [0, -5, 0], 3.6),
    },
  },
  talk: {
    expression: 'happy',
    mouth: 'talk',
    parts: {
      torso: breathe(2.4, 0.02),
      head: sway('rotate', [0, 3, -2, 0], 1.6),
      armL: sway('rotate', [0, 4, 0], 1.6),
      armR: { base: { rotate: -50 }, ...sway('rotate', [0, -16, 0], 1.6) },
    },
  },
  point: {
    expression: 'happy',
    gaze: [2.2, 0],
    parts: {
      torso: breathe(),
      head: { base: { rotate: 5 } },
      armL: { base: { rotate: 12 } },
      armR: { base: { rotate: -100 }, ...sway('rotate', [0, -10, 0], 0.8, { repeatDelay: 0.7 }) },
      earR: { base: { rotate: 6 } },
    },
  },
  sad: {
    expression: 'sad',
    parts: {
      root: sway('x', [0, -1, 0, 1, 0], 5),
      torso: { base: { scaleY: 0.95, scaleX: 1.02 }, ...sway('scaleY', [1, 1.015, 1], 4) },
      head: { base: { rotate: 6, y: 3 } },
      armL: { base: { rotate: 5 } },
      armR: { base: { rotate: -5 } },
      earL: { base: { rotate: -42 } },
      earR: { base: { rotate: 42 } },
    },
  },
  sleep: {
    expression: 'sleepy',
    forceExpression: true,
    fx: 'zzz',
    parts: {
      torso: { loop: { scaleY: [1, 1.05, 1], scaleX: [1, 0.985, 1] }, duration: 4.2 },
      head: { base: { rotate: 9, y: 2 } },
      armL: { base: { rotate: 8 } },
      armR: { base: { rotate: -8 } },
      earL: { base: { rotate: -18 } },
      earR: { base: { rotate: 18 } },
    },
  },
  surprised: {
    expression: 'surprised',
    fx: 'surprise',
    parts: {
      root: sway('y', [0, -8, 0, 0], 2.2, { times: STARTLE }),
      shadow: sway('scale', [1, 0.85, 1, 1], 2.2, { times: STARTLE }),
      torso: { base: { scaleY: 1.04, scaleX: 0.98 } },
      armL: { base: { rotate: 115 }, ...sway('rotate', [0, 10, 0, 0], 2.2, { times: STARTLE }) },
      armR: { base: { rotate: -115 }, ...sway('rotate', [0, -10, 0, 0], 2.2, { times: STARTLE }) },
      earL: { base: { rotate: 8 } },
      earR: { base: { rotate: -8 } },
    },
  },
};
