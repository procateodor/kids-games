import type { ReactNode } from 'react';
import type { Part, PartPose } from './poses';

/** Everyone in the cast: the three friends of the games, then the four Dot buddies. */
export const CHARACTER_IDS = ['tup', 'martinel', 'ilinca', 'oac', 'mimi', 'nori', 'sori'] as const;
export type CharacterId = (typeof CHARACTER_IDS)[number];

/** Body poses: each moves the rig's parts (body, head, arms, ears), not the whole picture. */
export const POSES = ['idle', 'wave', 'cheer', 'celebrate', 'think', 'talk', 'point', 'sad', 'sleep', 'surprised'] as const;
export type Pose = (typeof POSES)[number];

/** Faces: the eyes, brows and mouth together. */
export const EXPRESSIONS = ['happy', 'excited', 'wink', 'surprised', 'sad', 'sleepy'] as const;
export type Expression = (typeof EXPRESSIONS)[number];

/** A point in the rig's 120 × 120 drawing box. */
export type Pt = readonly [number, number];

/**
 * A drawing that may move on its own while the character animates (an ear that bends, segments that ripple): either
 * plain shapes, or a function of whether the character is animating (false: the still frame).
 */
export type Drawing = ReactNode | ((animated: boolean) => ReactNode);

/** A part that swings about a pivot (an ear, an antenna). */
export interface Swing { pivot: Pt; node: Drawing }

/**
 * One character, drawn on the shared rig (a 120 × 120 box, feet on y ≈ 106). The rig nests:
 * root (hop, spin) › feet + torso (breath, about the feet) › back, arms, body (does not tilt) + head (lean/tilt about
 * `head.pivot`) › ears (behind), head shape, face (extras, cheeks, eyes, mouth), accessory.
 */
/** Limbs, each one flat piece: a rounded limb, a slim one, or a short nub for round toys. */
export type ArmKind = 'stick' | 'thin' | 'nub';
/** Feet: soft ovals, long bunny feet, tiny buttons, or none (the toy sits on its base). */
export type FootKind = 'oval' | 'long' | 'tiny' | 'none';

export interface CharacterSpec {
  id: CharacterId;
  /** Display name (Romanian). */
  name: string;
  /** One line on who they are and where they show up. */
  blurb: string;
  /**
   * Three flat tones (D-129): `body`; `shade`, one step darker, for what sits behind the body (arms, feet, the backs of
   * ears); a `light` patch is drawn by the spec itself.
   */
  colors: { body: string; shade: string };
  /** Behind everything, turning about its pivot (Sori's rays). */
  back?: Swing;
  /** Drawn in the torso, under the head; does not tilt (Ilinca's segments). */
  body?: Drawing;
  head: { pivot: Pt; node: ReactNode };
  ears?: { l?: Swing; r?: Swing };
  /** Muzzle, nose: drawn on the head under the eyes. */
  faceExtras?: ReactNode;
  /** Beret, flower, bow: drawn over the face. */
  accessory?: ReactNode;
  /** In front of the body under the arms (a necklace). */
  bodyFront?: ReactNode;
  /** `dot`: a solid oval; `goggle`: a dot on a white ball (the frog). */
  eyes: { l: Pt; r: Pt; size: number; style: 'dot' | 'goggle' };
  mouth: { x: number; y: number; w: number };
  cheeks?: { l: Pt; r: Pt; r0: number; color: string; opacity?: number };
  /** Shoulders, length and thickness; `kind` shapes them (default `stick`); `rest` is how far out they hang at rest, in degrees (default 26). */
  arms: { l: Pt; r: Pt; len: number; w: number; kind?: ArmKind; rest?: number };
  /** Where the feet sit and how big; `kind` shapes them (default `oval`; `none` for toys that sit on their base). */
  feet: { l: Pt; r: Pt; rx: number; ry: number; kind?: FootKind };
  /** The character's own small idle movement, laid over the shared idle (an ear flick, a heartbeat, turning rays). */
  idle?: Partial<Record<Part, PartPose>>;
  /** Where thought dots, Zs and surprise marks start (upper right of the head). */
  fxAnchor: Pt;
}
