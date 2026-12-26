import type { Difficulty, Mode, Text } from '../../kit/types';

export type { Difficulty, Locale, Mode, Text } from '../../kit/types';

/**
 * Splash Trail („Poteca Stropilor”, D-198): a friend with a garden sprayer walks a trail of rooms seen from above and
 * washes the Mudlings that have crept over it. It sprays by itself while it stands still and never while it walks, so
 * every moment is a choice between dodging and washing. Everything is measured in tiles: a room is 10 wide and 12
 * tall (the last room of a trail 12 by 14), the same on every screen. Pure data: nothing here knows a canvas, a clock
 * or the DOM.
 */

/** What a tile holds: open floor, something solid, a pond (no walking, streams fly over it), a bush (hides who stands in it). */
export const FLOOR = 0;
export const WALL = 1;
export const POND = 2;
export const BUSH = 3;

export interface Room {
  w: number;
  h: number;
  /** `w × h` tiles, row by row from the top. */
  cells: number[];
  /** Which room of the trail this is, from 0. */
  index: number;
  /** The trail's last room (larger). */
  final: boolean;
  /** Laid on its side for a wide screen: the way in is on the left and the gate on the right (upright: bottom and top). A low room is one too. */
  wide: boolean;
}

export type KindId =
  | 'pic' | 'mini' | 'squirt' | 'clump' | 'rolly' | 'twosie' | 'burrow' | 'triplet' | 'shieldy' | 'leapy'
  | 'drizzle' | 'dashy' | 'puffer' | 'smudge' | 'hen' | 'patcher' | 'mortar' | 'ricochet' | 'longshot' | 'biggie';

/** What a Mudling can do after a wind-up that shows where the mud will go. */
export type Act = 'shot' | 'fan' | 'ring' | 'spiral' | 'lob' | 'mortar' | 'rain' | 'roll' | 'dash' | 'jump' | 'pop' | 'summon' | 'mend' | 'stomp';

export interface Move {
  act: Act;
  /** Steps of wind-up (the pose, the line or the ring on the ground). */
  wind: number;
  /** Steps of rest after it. */
  cool: number;
  /** How many (shots, marks, little ones). */
  n?: number;
  /** Tiles a second (a shot, a roll, a dash). */
  speed?: number;
  /** Bounces off walls (a shot, a roll). */
  bounce?: number;
  /** The radius of what lands. */
  r?: number;
}

/** How a Mudling gets about between its moves. */
export type Walk = 'chase' | 'away' | 'wander' | 'still' | 'trail';

export interface KindDef {
  hp: number;
  r: number;
  /** Tiles a second. */
  speed: number;
  walk: Walk;
  moves: readonly Move[];
  xp: number;
  coins: number;
  /** Its weight in a room's budget. */
  cost: number;
  /** A leaf held in front: streams from the front splash off it. */
  shield?: boolean;
  /** Washed, it becomes this many little ones. */
  split?: number;
}

export interface BossDef {
  hp: number;
  r: number;
  speed: number;
  walk: Walk;
  /** Its moves in order, round and round; from half its mud down it rests less between them. */
  moves: readonly Move[];
}

export type MudState = 'spawn' | 'idle' | 'wind' | 'act' | 'rest' | 'under';

export interface Mud {
  id: number;
  kind: KindId;
  /** A big one: its number in `BOSSES`, else -1. */
  boss: number;
  x: number; y: number;
  px: number; py: number;
  r: number;
  hp: number;
  maxHp: number;
  state: MudState;
  /** Steps left in the state, and what the state began with (the picture's wind-up). */
  t: number;
  total: number;
  /** Which of its moves comes next. */
  move: number;
  /** Where a wound-up move points (radians), and the shield's facing. */
  aim: number;
  face: number;
  vx: number; vy: number;
  bounces: number;
  /** Where it is going (a wander's place, a jump's landing). */
  tx: number; ty: number;
  /** Steps it is still slowed by cold water. */
  slow: number;
  /** The step a stream last washed it (the picture flashes), and the step a ring last touched it. */
  hitAt: number;
  orbAt: number;
  /** A big one's phase, 0 to 2; of the others, how many times it has called little ones or put mud back. */
  phase: number;
  /** Counted when the room was made (little ones called later bring no points to the bar). */
  xp: number;
  coins: number;
}

/** A drop of the hero's stream. */
export interface Drop {
  x: number; y: number; px: number; py: number;
  vx: number; vy: number;
  r: number;
  wash: number;
  /** Steps it still flies. */
  life: number;
  pierce: number;
  bounce: number;
  chain: number;
  /** The Mudling it last washed (it never washes the same one twice in a row). */
  last: number;
  cold: boolean;
}

/** A ball of mud flying straight. */
export interface Shot { x: number; y: number; px: number; py: number; vx: number; vy: number; r: number; life: number; bounce: number }

/** A place on the ground where mud will land: shown as a ring from the wind-up on, so it can be left in time. */
export interface Mark {
  x: number; y: number; r: number;
  /** Steps until it lands, and what it began with. */
  t: number; total: number;
  kind: 'ball' | 'rain' | 'pop' | 'jump' | 'stomp' | 'geyser';
  /** Where a thrown ball comes from. */
  fx: number; fy: number;
  /** The Mudling that comes down here (a jump, a pop), 0 none. */
  owner: number;
}

/** A patch on the ground: mud slows the hero, the hero's own puddle slows Mudlings. */
export interface Puddle { x: number; y: number; r: number; t: number; water: boolean }

export type PickKind = 'coin' | 'heart' | 'tank' | 'bubble';
export interface Pickup { id: number; kind: PickKind; x: number; y: number; px: number; py: number; value: number; age: number; /** One of two: the other goes when it is taken. */ pair?: boolean }

export type SkillId =
  | 'twin' | 'side' | 'back' | 'diag' | 'bounce' | 'pierce' | 'big' | 'pump' | 'reach' | 'bubble' | 'rainbow' | 'puddle'
  | 'magnet' | 'heart' | 'shine' | 'sprinkler' | 'cold' | 'foam' | 'chain' | 'step' | 'calm' | 'tank' | 'geyser' | 'cloud'
  | 'lucky' | 'towel' | 'burst' | 'focus';
/** Common, rare, special: said by a colour and by a mark on the card. */
export type Tier = 0 | 1 | 2;
export interface SkillDef { tier: Tier; max: number }

export type HeroId = 'oac' | 'tup' | 'mimi' | 'nori';
export type SprayerId = 'can' | 'fan' | 'long' | 'quick' | 'bubbler';

/** What the hero starts a trail with: the friend, the gear and the talents as plain numbers (engine/save.ts builds it). */
export interface Loadout {
  hero: HeroId;
  sprayer: SprayerId;
  hat: string;
  shine: number;
  /** What one drop washes. */
  wash: number;
  /** Steps between two sprays. */
  rate: number;
  /** Tiles a second. */
  speed: number;
  /** How far a drop flies, in tiles. */
  range: number;
  /** Steps of standing still before the first spray. */
  settle: number;
  /** How far a pick-up is gathered from. */
  pickup: number;
  coinK: number;
  /** Steps of safety after a splat. */
  safe: number;
  /** Which skill choices show a fourth card: every second (2), every third (3), both of those (6), none (0). */
  card4: number;
  /** A second chance once a trail. */
  second: boolean;
  xpK: number;
  /** Wind-ups last this much longer. */
  windK: number;
  /** More wash on big ones. */
  bossK: number;
  /** A soap bubble from the start. */
  bubble: boolean;
  /** Steps of the big tank from the start. */
  tank: number;
  /** Mud on the ground does not slow. */
  mudproof: boolean;
  /** A heart back at the last room's door (and after each big one in the long trail). */
  mender: boolean;
}

export interface RoomPlan {
  /** The template (rooms.ts). */
  tpl: number;
  /** Who waits in it; a big one by its number + 100. */
  budget: number;
  boss: number;
  /** Something lying in the room: a heart, the big tank. */
  pick?: PickKind;
  /** A fixed cast (the first trails teach with it). */
  cast?: readonly KindId[];
  /** Whom the room is filled from, where that is not everyone met so far. */
  kinds?: readonly KindId[];
  /** Everyone stands in rows, or patches of clean water or of mud lie about from the start. */
  own?: 'rows' | 'water' | 'mud';
  /** Two gifts lie in it, one to each side: taking one sends the other away. */
  gifts?: boolean;
}

export type LostCause = 'shine';

export interface GameConfig {
  mode: Mode;
  levelId: string;
  difficulty?: Difficulty;
  seed: number;
  /** The place (0 to 9): its floor, its obstacles and its Mudlings. */
  unit: number;
  /** The trail's stage along the path, from 1 (endless: where its numbers begin). */
  stage: number;
  /** Adventure: the rooms. Endless makes them as it goes. */
  rooms: readonly RoomPlan[] | null;
  /** The Mudlings rooms are filled from. */
  kinds: readonly KindId[];
  /** How much mud a Mudling carries, how quick it is. */
  hpK: number;
  paceK: number;
  coinK: number;
  loadout: Loadout;
  /** Adventure: seconds for the third star, and the most shine a trail may cost for the second. */
  par: number;
  splats: number;
  /** Endless: the score each star asks for, and how fast the trail grows harder. */
  starsAt?: readonly [number, number, number];
  growth: number;
  /** Adventure: a struggling player is eased. */
  ease: boolean;
  /** The experience bar and the skills are in play (the very first trails are without them). */
  skills: boolean;
  /**
   * The rooms' shape, chosen once as the trail is made and kept to its end: upright (the gate at the top) or, for a
   * screen wider than tall, the same rooms turned a quarter (the gate on the right). The same seed and shape replay the same.
   */
  wide: boolean;
  /** On its side and low as well, for a phone held sideways: 16 by 8 (18 by 8 at a trail's end), so all of it shows at a good size. */
  low: boolean;
  /** How many times running this trail has been lost (at most 2): the more, the gentler it begins. */
  help: number;
}

export interface LevelDef {
  id: string;
  unit: number;
  index: number;
  boss?: boolean;
  title: Text;
  tip?: Text;
  /** The place, 0 to 9, and the stage along the path from 1. */
  place: number;
  stage: number;
  rooms: readonly RoomPlan[];
  kinds: readonly KindId[];
  /** The two or three Mudlings a practice trail is about. */
  cast?: readonly KindId[];
  /** The Mudling this trail brings for the first time. */
  fresh?: KindId;
  hpK: number;
  paceK: number;
  coinK: number;
  par: number;
  /** The most shine lost that still earns the second star. */
  splats: number;
}

export interface Hero {
  x: number; y: number; px: number; py: number;
  /** Where it looks (radians): at what it sprays, or where it walks. */
  face: number;
  moving: boolean;
  /** On its way round to the open gate, by itself (D-243). */
  round: boolean;
  /** Steps for which it still counts as standing at the shut gate it was last pushed into. */
  shut: number;
  /** Steps it has stood still. */
  still: number;
  /** Steps until the next spray, and sprays so far. */
  cool: number;
  volleys: number;
  /** A second spray on its way (the double hose). */
  echo: number;
  shine: number;
  maxShine: number;
  /** Steps of safety left. */
  safe: number;
  /** Soap bubbles held, and steps until one grows back. */
  bubble: number;
  bubbleIn: number;
  /** Steps of the big tank left. */
  tank: number;
  /** Tiles walked since the last puddle was left. */
  walked: number;
}

/** What the hero's skills, gear and talents come to, worked out when one changes. */
export interface Stats {
  wash: number; rate: number; speed: number; range: number; dropSpeed: number; dropR: number; settle: number;
  pickup: number; coinK: number; safe: number; windK: number;
}

export interface GameState {
  cfg: GameConfig;
  rng: number;
  status: 'playing' | 'won' | 'lost';
  cause?: LostCause;
  step: number;
  timeMs: number;
  room: Room;
  /** Rooms in the trail (endless: 0). */
  rooms: number;
  /** The room is clean: the gate at its top is open. */
  clear: boolean;
  /** Steps of the walk between two rooms still to go (nothing else moves), and steps until a won trail ends. */
  fade: number;
  ending: number;
  hero: Hero;
  stats: Stats;
  skills: Record<SkillId, number>;
  muds: Mud[];
  drops: Drop[];
  shots: Shot[];
  marks: Mark[];
  puddles: Puddle[];
  picks: Pickup[];
  nextId: number;
  /** What the player asks: a way to walk (keys, a stick: each -1 to 1) or a place to walk to (a held pointer). */
  input: { dx: number; dy: number; tx: number | null; ty: number; pick: number };
  /** The experience bar, what fills it, and the skills chosen so far. */
  xp: number;
  xpNeed: number;
  level: number;
  /** The room whose bar last came full: the open gate does not fill it a second time. */
  chose: number;
  /** The cards on offer while time stands still, and steps until a choice that is due is shown. */
  choice: SkillId[] | null;
  due: number;
  offers: number;
  /** A struggling player's ease, 0 to 2, and whether the courier has come to this room. */
  ease: number;
  courier: boolean;
  secondLeft: boolean;
  score: number;
  washed: number;
  /** Shine lost in the trail. */
  splats: number;
  coins: number;
  roomsDone: number;
  /** The big one in the room (its id), 0 none. */
  bossId: number;
}

export type GameEvent =
  | { type: 'spray'; x: number; y: number }
  | { type: 'hit'; x: number; y: number; blocked: boolean }
  | { type: 'wash'; x: number; y: number; r: number; kind: KindId; boss: number; points: number }
  | { type: 'splat'; x: number; y: number; left: number; saved: boolean }
  | { type: 'tell'; act: Act; x: number; y: number }
  | { type: 'throw'; act: Act; x: number; y: number }
  | { type: 'land'; x: number; y: number; r: number; water: boolean }
  | { type: 'pick'; kind: PickKind; value: number; x: number; y: number }
  | { type: 'clear'; room: number; last: boolean }
  | { type: 'room'; room: number; boss: number }
  | { type: 'offer'; skills: readonly SkillId[] }
  | { type: 'skill'; skill: SkillId; level: number }
  | { type: 'phase'; boss: number; phase: number }
  | { type: 'ease'; level: number }
  /** The hero is pushed into the gate while it is shut: once for each time it comes up to it. */
  | { type: 'shut' }
  | { type: 'courier'; x: number; y: number }
  | { type: 'second' }
  | { type: 'heal'; left: number }
  | { type: 'won'; bonus: number }
  | { type: 'lost'; cause: LostCause };
