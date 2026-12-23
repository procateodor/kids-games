import type { Mode, Text } from '../../kit/types';

export type { Locale, Mode, Text } from '../../kit/types';

/**
 * Bits and Pieces („Bucățele”, D-203): a shape puzzle for children of three to six who cannot read yet. A picture of
 * the meadow's world is shown as outlines on a board; its pieces wait in a tray and are put where they belong, by
 * dragging or by a tap on the piece and a tap on the outline. A game of levels only, and a gentle one (D-193): no
 * clock, no lives, a level ends when its picture is whole and cannot be lost; a piece let go in the wrong place
 * glides back to the tray and costs nothing but a star's worth of care. Pure data: nothing here knows a canvas, a
 * clock or the DOM.
 */

/** The shapes a piece may have: the eight a small child names, and the two more a tangram needs. */
export const SHAPES = ['circle', 'square', 'triangle', 'rect', 'oval', 'half', 'star', 'heart', 'right', 'para'] as const;
export type Shape = (typeof SHAPES)[number];

/** The fixed colours of a piece (things of the world, like the cast's own: they read on the light card and the dark one). */
export const HUES = ['red', 'orange', 'yellow', 'green', 'blue', 'purple', 'pink', 'brown', 'cream', 'grey', 'teal'] as const;
export type Hue = (typeof HUES)[number];

/** What a finished picture does for a moment. */
export type Alive = 'bob' | 'flap' | 'hop' | 'sway' | 'roll' | 'spin' | 'grow' | 'swim' | 'wiggle';

/** An outline on the board: a shape of a size, standing a number of quarter turns from its own way up, at a place. */
export interface Slot {
  shape: Shape;
  /** The shape's own box, before any turn (a rectangle, an oval and a parallelogram lie: wider than tall). */
  w: number;
  h: number;
  /** Quarter turns clockwise, 0 to 3. */
  rot: number;
  /** Its centre in the picture, in the picture's own units from its top left corner. */
  x: number;
  y: number;
  hue: Hue;
}

/** A picture as it is dealt for a run: its outlines in drawing order (what lies on top comes later) and its box. */
export interface Picture {
  /** Its key among the pictures (`'easy'` for a practice picture the game makes up). */
  key: string;
  w: number;
  h: number;
  slots: Slot[];
  alive: Alive;
}

/** A piece: made for one outline (`home`), free to fit any outline of its shape and size. */
export interface Piece {
  id: number;
  home: number;
  shape: Shape;
  w: number;
  h: number;
  hue: Hue;
  /** Quarter turns clockwise as it stands now; it only ever grows (a turn adds one), so a picture of it turns the same way each time. */
  rot: number;
  /** The outline it sits in (-1: still in the tray). */
  at: number;
  /** Its place in the tray, kept for the whole picture: a piece put right leaves its place empty. */
  cell: number;
  /** Wrong drops of this piece. */
  wrongs: number;
}

/** How the outlines are drawn: each in its piece's colour; all in one neutral colour; only the whole picture's edge. */
export type Outline = 'colour' | 'neutral' | 'shadow';

/** What a wrong drop was: another shape; the right shape in another size; the right piece standing another way; the right piece at another place of a shadow. */
export type Slip = 'shape' | 'size' | 'turn' | 'place';
export const SLIPS: readonly Slip[] = ['turn', 'size', 'place', 'shape'];

export interface LevelDef {
  id: string;
  unit: number;
  index: number;
  boss?: boolean;
  title: Text;
  tip?: Text;
  /** Which picture (a key of `PICTURES`): the level's idea and its size. Colours, the tray and the turns come from the seed. */
  picture: string;
  outline: Outline;
  /** How many pieces lie turned in the tray (0: nothing turns in this level), and how many quarter turns one may need. */
  turned: number;
  turns: number;
  /** The level shows its idea once: a hand takes the first piece to its outline (or turns it first). */
  guide?: boolean;
  /** Wrong drops the second star allows, and pieces that may take more than one try for the third. */
  misses: number;
  slips: number;
}

export interface GameConfig {
  mode: Mode;
  levelId: string;
  seed: number;
  level: LevelDef;
  /** The picture's pieces. */
  pieces: number;
  par: { misses: number; first: number };
}

export interface GameState {
  cfg: GameConfig;
  rng: number;
  /** A level is never lost: it is being played or it is done. */
  status: 'playing' | 'won' | 'lost';
  step: number;
  timeMs: number;
  /** 0: the level's own picture; 1: one more, easier, for practice. */
  round: number;
  picture: Picture;
  outline: Outline;
  /** A shadow whose inner edges show faintly from the start (a practice picture). */
  reveal: boolean;
  /** Whether pieces turn in this picture. */
  turning: boolean;
  /** The picture shows its idea: once it waits, a hand takes its first piece to its outline. */
  guide: boolean;
  pieces: Piece[];
  /** Which piece sits in each outline (-1: none yet). */
  filled: number[];
  /** `in`: the picture arrives; `play`: it waits for the child, as long as it takes; `alive`: it is whole and moves for a moment. */
  phase: 'in' | 'play' | 'alive';
  phaseIn: number;
  /** The piece taken (-1: none): a tap on an outline puts it there. */
  held: number;
  /** The piece the hand shows the way for (-1: none). */
  hand: number;
  /** The level's own picture: wrong drops, pieces put right at the first try, and how often each kind of slip happened. */
  misses: number;
  firsts: number;
  slips: Record<Slip, number>;
  /** The kind of slip the practice picture is about (null: none was needed). */
  encore: Slip | null;
  score: number;
  /** Pieces put right in a row at the first try (never shown: the quests count it). */
  streak: number;
  maxStreak: number;
  /** What happened last, for the picture to play once: which piece, which outline, at which change. */
  last: { what: 'none' | 'right' | 'wrong' | 'back' | 'turn' | 'nope'; piece: number; slot: number; at: number; slip?: Slip };
  /** Grows with everything that changes the picture. */
  rev: number;
  /** What the input did since the last step: the next step reports it. */
  pending: GameEvent[];
}

export type GameEvent =
  | { type: 'deal'; round: number; guide: boolean }
  | { type: 'ready' }
  | { type: 'take'; piece: number }
  | { type: 'turn'; piece: number }
  | { type: 'right'; piece: number; slot: number; first: boolean; points: number; left: number }
  | { type: 'wrong'; piece: number; slot: number; slip: Slip; glow: boolean; hand: boolean }
  | { type: 'back'; piece: number }
  | { type: 'nope' }
  | { type: 'alive'; round: number }
  | { type: 'won' };
