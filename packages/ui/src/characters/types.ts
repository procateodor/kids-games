import type { ReactNode } from 'react';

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

/** A part that swings about a pivot (an ear, an antenna). */
export interface Swing { pivot: Pt; node: ReactNode }

/**
 * One character, drawn on the shared rig (a 120 × 120 box, feet on y ≈ 106). The rig nests:
 * root (hop, spin) › feet + torso (breath, about the feet) › body (does not tilt) + head (lean/tilt about `head.pivot`)
 * › ears (behind), head shape, face (cheeks, extras, eyes, mouth), accessory, arms.
 */
/** Hands: a plain rounded limb, a mitten with a thumb, a padded paw, a thin little arm, a webbed three-toed hand, a short nub. */
export type ArmKind = 'stick' | 'mitten' | 'paw' | 'thin' | 'webbed' | 'nub';
/** Feet: soft ovals, long bunny feet, padded paws, webbed toes, tiny buttons, or none (the toy sits on its base). */
export type FootKind = 'oval' | 'long' | 'paw' | 'webbed' | 'tiny' | 'none';

export interface CharacterSpec {
  id: CharacterId;
  /** Display name (Romanian). */
  name: string;
  /** One line on who they are and where they show up. */
  blurb: string;
  /** `accent`: paw pads, toe beans (defaults to the shade). */
  colors: { body: string; shade: string; arm?: string; accent?: string };
  /** Drawn in the torso, under the head; does not tilt (Ilinca's segments). */
  body?: ReactNode;
  head: { pivot: Pt; node: ReactNode };
  ears?: { l?: Swing; r?: Swing };
  /** Muzzle, nose: drawn on the head under the eyes. */
  faceExtras?: ReactNode;
  /** Glasses, beret, flower: drawn over the face. */
  accessory?: ReactNode;
  /** In front of the body under the arms (a necklace). */
  bodyFront?: ReactNode;
  eyes: { l: Pt; r: Pt; size: number; style: 'dot' | 'goggle' };
  mouth: { x: number; y: number; w: number };
  cheeks?: { l: Pt; r: Pt; r0: number; color: string; opacity?: number };
  /** Shoulders, length and thickness; `kind` gives each character its own hands (default `stick`). */
  arms: { l: Pt; r: Pt; len: number; w: number; kind?: ArmKind };
  /** Where the feet sit and how big; `kind` shapes them (default `oval`; `none` for toys that sit on their base). */
  feet: { l: Pt; r: Pt; rx: number; ry: number; kind?: FootKind };
  /** Where thought dots, Zs and surprise marks start (upper right of the head). */
  fxAnchor: Pt;
}
