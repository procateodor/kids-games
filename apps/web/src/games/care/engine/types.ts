import type { Mode, Text } from '../../kit/types';

export type { Locale, Mode, Text } from '../../kit/types';

/**
 * Bath Time („Baia”, D-191): the friends come back from the meadow muddy and hungry, and the child looks after them.
 * A friend has spots at fixed places on its body; the right tool, rubbed over a spot or tapped on it, takes it a
 * stage on (mud, foam, drops, clean; or leaves, clean). A clean friend asks for a treat. Everything is measured in
 * the friend's own units, about its middle (kit/cast.ts: a body is two units wide and two tall). Pure data: nothing
 * here knows a canvas, a clock or the DOM. A level cannot be lost (D-193): mistakes only cost stars.
 */

export type Tool = 'sponge' | 'shower' | 'towel' | 'brush';
/** The tools in the order a bath needs them, which is their order on the tray. */
export const TOOLS: readonly Tool[] = ['sponge', 'shower', 'towel', 'brush'];

/** The treats a friend may ask for: four of the kit's collectibles. */
export type Food = 'carrot' | 'apple' | 'berry' | 'acorn';
export const FOODS: readonly Food[] = ['carrot', 'apple', 'berry', 'acorn'];

/** The friends who come to be washed (the cloud and the sun stay in the sky). */
export type Who = 'tup' | 'martinel' | 'oac' | 'mimi' | 'ilinca';
export const CAST: readonly Who[] = ['tup', 'martinel', 'oac', 'mimi', 'ilinca'];

export type SpotKind = 'mud' | 'leaf';
/** A mud spot's stages: 0 mud, 1 foam, 2 drops, 3 clean. Leaves go from 0 straight to 3. */
export const STAGE = { mud: 0, foam: 1, wet: 2, clean: 3 } as const;

export interface Spot {
  kind: SpotKind;
  /** Its middle and its size, in the friend's units. */
  x: number; y: number; r: number;
  stage: number;
  /** Not there yet: it shows at the friend's first rinse. */
  hidden: boolean;
  /** Dried mud: the sponge takes twice as long. */
  tough: boolean;
  /** The work done on the stage it is at, 0 to 1. */
  work: number;
  /** The step its stage last changed on, and the step it was last worked on (the picture reads both). */
  at: number;
  workAt: number;
}

/** A friend to look after, as a level asks for it; who it is, where its spots lie and what it wants come from the seed. */
export interface FriendPlan {
  who?: Who;
  /** Mud spots showing from the start. */
  mud: number;
  /** Leaves and twigs (the brush). */
  leaves?: number;
  /** Mud spots that show only after the first rinse. */
  hidden?: number;
  /** How many of the mud spots are dried on. */
  tough?: number;
  /** The spots' size, in the friend's units. */
  r?: number;
  /** Treats it asks for, in order (0 to 2), out of how many on the tray. */
  wants?: number;
  choices?: number;
  /** A puddle party: its spots take one touch a stage and everything scores double. */
  party?: boolean;
}

/** What the tray holds: only the next tool needed, the tools the level uses, or all four. */
export type Tray = 'next' | 'needed' | 'all';

export interface GameConfig {
  mode: Mode;
  levelId: string;
  seed: number;
  friends: readonly FriendPlan[];
  /** The stage mud starts at and the stage it is done at (a first level stops at foam). */
  first: number;
  last: number;
  tray: Tray;
  /** The tools the level uses (the tray, when it holds the needed ones). */
  tools: readonly Tool[];
  /** Quiet seconds before the tool to take pulses. */
  hintSec: number;
  /** Soap bubbles rise from the foam. */
  bubbles: boolean;
  /** Seconds until the sun sets (0: the level has no sun). Nothing ends with it: it is a star's measure. */
  sunSec: number;
  /** What the bar counts. */
  goal: 'spots' | 'friends';
  /** The score and the wrong picks that the second and third star allow. */
  par: { score: number; misses: number };
}

export interface LevelDef {
  id: string;
  unit: number;
  index: number;
  boss?: boolean;
  title: Text;
  tip?: Text;
  friends: readonly FriendPlan[];
  first?: number;
  last?: number;
  tray: Tray;
  hintSec: number;
  bubbles?: boolean;
  /** The second star is won before the sun sets, not by the score. */
  sun?: boolean;
  /** Wrong picks allowed for the third star. */
  misses: number;
}

export interface Friend {
  who: Who;
  spots: Spot[];
  /** The treats it asks for, in order, how many it has had, and what lies on the tray. */
  wants: Food[];
  fed: number;
  choices: Food[];
  party: boolean;
  /** Its hidden spots have shown. */
  revealed: boolean;
}

/** A soap bubble floating up; one in four holds a gem. */
export interface Bubble { on: boolean; id: number; x: number; y: number; px: number; py: number; gem: boolean }

/** How a friend leaves the tub: covered in foam or only rinsed (the first levels stop there), clean, or clean and fed. */
export type Standing = 'foam' | 'rinsed' | 'clean' | 'full';

/** A friend arrives, is washed, is fed, is glad; then the next one comes. */
export type Phase = 'arrive' | 'wash' | 'feed' | 'glad';

export interface GameState {
  cfg: GameConfig;
  rng: number;
  /** A level is never lost: `lost` is here only because every game's session knows the word. */
  status: 'playing' | 'won' | 'lost';
  step: number;
  timeMs: number;
  phase: Phase;
  /** Steps left of an arrival or of a friend's gladness. */
  timer: number;
  /** The friend in the tub (from 0), how many are done, and the friend itself. */
  index: number;
  done: number;
  friend: Friend;
  /** A friend has just come in: the next step says so. */
  fresh: boolean;
  /** The tool in hand. */
  tool: Tool;
  /**
   * What the player asks: where the tool is (a finger, the mouse, the ring), whether it is pressed, a press that has
   * just begun (a tap is a pass), whether a pointer is there at all, a treat chosen, a tool just picked.
   */
  input: { x: number; y: number; down: boolean; tap: boolean; seen: boolean; food: number; picked: boolean };
  /** The tool's place now and a step ago (the picture draws between the two; rubbing is the way between them). */
  hand: { x: number; y: number; px: number; py: number };
  /** Keys and a gamepad: the spot (or the treat) the ring is on, and whether the ring shows. */
  ring: number;
  ringOn: boolean;
  score: number;
  /** Stages and treats in a row with no wrong pick; the multiplier grows with it. */
  combo: number;
  maxCombo: number;
  /**
   * Wrong picks: a tool that fits nothing on the friend pressed on a spot (once for a tool, however often it is
   * tried), a treat the friend did not ask for.
   */
  misses: number;
  /** Steps since something was last done right (the hint waits on it), and the step of the last wrong pick. */
  quiet: number;
  nopeAt: number;
  /** The tool in hand has already been counted as a wrong pick: trying it again is not another. */
  warned: boolean;
  bubbles: Bubble[];
  /** Foams until the next bubble, and bubbles blown so far. */
  bubbleIn: number;
  blown: number;
  /** Steps until the sun sets (0: set, or none). */
  sunLeft: number;
  /** For the bar and the report. */
  spotsDone: number;
  spotsTotal: number;
  stages: number;
  fed: number;
  popped: number;
  gems: number;
}

export type GameEvent =
  | { type: 'arrive'; who: Who; party: boolean; index: number; /** those that show (what hides is not told) */ spots: number }
  | { type: 'tool'; tool: Tool; auto: boolean }
  | { type: 'work'; tool: Tool }
  | { type: 'stage'; i: number; x: number; y: number; kind: SpotKind; to: number; done: boolean; points: number; combo: number }
  | { type: 'reveal'; count: number }
  | { type: 'nope'; tool: Tool; need: Tool }
  | { type: 'elsewhere'; tool: Tool }
  | { type: 'ask'; who: Who; food: Food }
  | { type: 'fed'; i: number; food: Food; points: number; next: Food | null }
  | { type: 'refuse'; i: number; food: Food; want: Food }
  | { type: 'friend'; who: Who; bonus: number; last: boolean }
  | { type: 'bubble'; x: number; y: number }
  | { type: 'pop'; x: number; y: number; points: number; gem: boolean }
  | { type: 'sunset' }
  | { type: 'won' };
