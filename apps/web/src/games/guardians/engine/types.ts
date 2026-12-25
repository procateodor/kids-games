import type { Difficulty, Mode, Text } from '../../kit/types';

export type { Difficulty, Locale, Mode, Text } from '../../kit/types';

/**
 * Sky Guardians („Paznicii Cerului”, D-200): Sori's little rocket flies up through twelve skies and tickles the Sulky
 * Clouds with sunbeams until they turn white and float away. Everything is measured in field units: the field is 10
 * wide and 16 tall, the rocket flies in its lower part and the clouds settle in formations in its upper part. Pure
 * data: nothing here knows a canvas, a clock or the DOM.
 */

/** What the rocket fires: straight sunbeams, a fan of sparks, slow bubbles that pass through, fireflies that seek, a rainbow ribbon that sweeps. */
export type BeamKind = 'sun' | 'spark' | 'bubble' | 'firefly' | 'ribbon';
export const BEAM_KINDS: readonly BeamKind[] = ['sun', 'spark', 'bubble', 'firefly', 'ribbon'];

/** The Sulky Clouds, each kind with its own trick (data.ts), and a boss. */
export type CloudKind =
  | 'pouter' | 'hailer' | 'courier' | 'zigzag' | 'drizzler' | 'puffer' | 'mini' | 'diver' | 'umbrella' | 'grump' | 'shy' | 'snowy'
  | 'mirror' | 'aimer' | 'frosty' | 'windy' | 'wisp' | 'zapper' | 'gloomer' | 'rumbler' | 'streaker' | 'orbiter' | 'boss';

/** What the clouds drop: it bumps the rocket and costs a shield bubble. */
export type HazardKind = 'hail' | 'snow' | 'bolt' | 'meteor' | 'flake' | 'pebble' | 'puff' | 'icicle' | 'star';
/** A gift: a beam's colour (the same raises its power, another changes the beam), or a help. */
export type GiftKind = BeamKind | 'shield' | 'magnet' | 'slow' | 'double';
/** What a wave says a cloud carries: `beam` is settled when it falls (mostly the beam in use), `change` is always another beam. */
export type GiftSpec = 'beam' | 'change' | 'shield' | 'magnet' | 'slow' | 'double';

export type Shape = 'rows' | 'vee' | 'ring' | 'diamond' | 'cross' | 'arc' | 'columns' | 'checker' | 'wings' | 'stairs';
export type Motion = 'still' | 'sway' | 'march' | 'spin' | 'snake' | 'colsway' | 'breathe';
/** A wave: a formation to tickle, a shower to dodge, a flock that only drops raindrops, cloud walls with a gap, or a boss. */
export type WaveType = 'form' | 'meteor' | 'bonus' | 'gap' | 'boss';

export interface WaveSpec {
  type: WaveType;
  shape: Shape;
  motion: Motion;
  /** One cloud per place of the formation. */
  kinds: CloudKind[];
  /** Which way they fly in (0 to 3). */
  entry: number;
  /** A wind that pushes sideways now and then: -1 to the left, 1 to the right, 0 none. */
  wind: number;
  /** What the clouds carry, handed out along the formation. */
  gifts: GiftSpec[];
  /** How long a wave with nothing to tickle lasts, in seconds. */
  sec: number;
  /** Steps between two swoops (0: nobody swoops), and how many may swoop at once. */
  dive: number;
  divers: number;
  /** A boss wave: which of the twelve (0 to 11). */
  boss: number;
}

/** What the rocket starts a stage with: the camp's parts, the rocket and the pilot, as plain numbers (save.ts). */
export interface Loadout {
  bubbles: number;
  power: number;
  beam: BeamKind;
  /** Field units a second. */
  speed: number;
  /** How far raindrops are pulled in from. */
  magnet: number;
  flashes: number;
  /** Raindrops that earn one more flash. */
  need: number;
  /** A beam's tickle, times this. */
  strength: number;
  /** A bump costs no power level (Nori). */
  keepPower: boolean;
  /** Steps a combo holds without a cloud tickled away. */
  comboHold: number;
  /** Points, times this. */
  pointsK: number;
  /** How fast raindrops and gifts fall, times this. */
  fallK: number;
}

export type LostCause = 'bubbles';

export interface GameConfig {
  mode: Mode;
  levelId: string;
  difficulty?: Difficulty;
  seed: number;
  /** Which sky (0 to 11): its backdrop and its clouds. In endless the sky changes as the waves go. */
  sky: number;
  /** The stage's waves; null in endless, which makes its own. */
  waves: readonly WaveSpec[] | null;
  /** How sulky the clouds are (their tickles, times this), and how busy they are (their dropping and swooping pace). */
  hp: number;
  pace: number;
  /** The beams a gift may hold. */
  beams: readonly BeamKind[];
  loadout: Loadout;
  /** The game eases for a player who keeps being bumped (adventure only). */
  ease: boolean;
  /** How often the stage was lost just before (kit/help.ts, 0 to 3): so many more bubbles, and it begins eased by as much. */
  help?: number;
  /** Adventure: the score the third star asks for, and the bubbles that may be lost for the second. */
  par: { score: number; bumps: number };
  starsAt?: readonly [number, number, number];
}

export interface LevelDef {
  id: string;
  unit: number;
  index: number;
  boss?: boolean;
  title: Text;
  tip?: Text;
  sky: number;
  waves: readonly WaveSpec[];
  hp: number;
  pace: number;
  beams: readonly BeamKind[];
  /** The score the third star asks for. */
  par: number;
  /** The clouds that live here (the start panel shows the ones met so far). */
  clouds: readonly CloudKind[];
}

export type EnemyState = 'in' | 'form' | 'tell' | 'dive' | 'back' | 'happy' | 'cross';

export interface Enemy {
  on: boolean;
  id: number;
  kind: CloudKind;
  x: number; y: number; px: number; py: number;
  /** Tickles still needed, and what it began with. */
  hp: number; hp0: number;
  r: number;
  st: EnemyState;
  /** Steps in its state (below 0: still waiting to fly in). */
  t: number;
  /** Its place in the formation, and the wave it came with. */
  slot: number;
  wave: number;
  /** The curve it flies along (a start, two bends, an end). */
  ax: number; ay: number; bx: number; by: number; cx: number; cy: number; dx: number; dy: number;
  /** Where a cloud with no place in the formation hovers (a cloudlet, a boss, a boss's helper), or the height it crosses at. */
  hx: number; hy: number;
  /** Steps until it next drops something (it puffs its cheeks just before), and a timer of its own trick. */
  fireIn: number;
  aux: number;
  /** A frosty cloud's ice: hits it still takes. */
  ice: number;
  gift: GiftSpec | '';
  /** The step it was last tickled on (the picture wobbles it), and whether beams pass it by just now. */
  hitAt: number;
  hid: boolean;
  /** Which way it crosses or sways (-1, 1). */
  dir: number;
  /** It left bored, not tickled (no points). */
  bored: boolean;
}

export interface Shot {
  on: boolean;
  kind: BeamKind;
  x: number; y: number; px: number; py: number;
  vx: number; vy: number;
  dmg: number;
  r: number;
  /** Steps it still flies. */
  life: number;
  /** A bubble passes through: the cloud it touched last. */
  last: number;
}

export interface Hazard {
  on: boolean;
  kind: HazardKind;
  x: number; y: number; px: number; py: number;
  vx: number; vy: number;
  r: number;
  /** Steps it has flown (a snowflake drifts, a zigzag turns). */
  t: number;
}

export interface Pickup {
  on: boolean;
  /** A raindrop (the camp's coin) or a gift. */
  kind: 'drop' | GiftKind;
  x: number; y: number; px: number; py: number;
  vy: number;
  t: number;
}

/** A warning the picture draws before something falls or blows: a lane, a ring round a boss, the wind's arrow. */
export interface Mark { on: boolean; kind: 'lane' | 'ring' | 'wind'; x: number; y: number; w: number; t: number; dur: number; dir: number }

/** A wall of cloud that comes down with a gap to fly through. */
export interface Wall { on: boolean; y: number; py: number; gapX: number; gapW: number; vy: number; hit: boolean }

export interface Rocket {
  x: number; y: number; px: number; py: number;
  bubbles: number;
  power: number;
  beam: BeamKind;
  flashes: number;
  /** Raindrops gathered towards the next flash. */
  charge: number;
  /** Steps it cannot be bumped (it blinks). */
  safe: number;
  fireIn: number;
  /** The ribbon's lean now, in radians from straight up, and whether it reaches a cloud. */
  lean: number;
}

export interface BossState {
  /** Which boss (0 to 11), its enemy's place in the pool, its phase (from 0) and how many it has. */
  id: number;
  at: number;
  phase: number;
  phases: number;
  /** The move it is on in its phase's list, the steps into it, and the steps its weak moment still lasts. */
  move: number;
  t: number;
  weak: number;
  /** A number the move keeps (a gap's lane, an angle), and where it wants to hover meanwhile (NaN: it drifts from side to side). */
  n: number;
  goal: number;
}

export interface GameState {
  cfg: GameConfig;
  rng: number;
  status: 'playing' | 'won' | 'lost';
  cause?: LostCause;
  step: number;
  timeMs: number;
  rocket: Rocket;
  /** What the player asks: a place to go to (a finger, the mouse; NaN none), a way held (keys, a stick), the flash. */
  input: { tx: number; ty: number; hx: number; hy: number; /** What share of the rocket's speed a held way has come to, each part with its sign. */ kx: number; ky: number; flash: boolean };
  enemies: Enemy[];
  shots: Shot[];
  hazards: Hazard[];
  picks: Pickup[];
  marks: Mark[];
  walls: Wall[];
  nextId: number;
  /** The wave being played (from 0), its spec, the steps into it, and the steps until the next one begins (0: it is on). */
  wave: number;
  spec: WaveSpec;
  waveT: number;
  pause: number;
  /** Clouds of the wave still to tickle. */
  left: number;
  /** The formation's clock (it stops for nothing but the snowglobe), and how many places the formation has. */
  formT: number;
  slots: number;
  /** Steps until somebody next swoops, a timed wave's own timer, and the things it has sent so far. */
  diveIn: number;
  sendIn: number;
  sent: number;
  /** The wind: steps into its cycle, its way (0: none), and how hard it pushes just now (units a second). */
  windT: number;
  windDir: number;
  push: number;
  /** A boss's gust (its way, 0: none), and the puffing wind clouds out now with the way they blow. */
  gust: number;
  blowers: number;
  blowDir: number;
  boss: BossState | null;
  score: number;
  combo: number;
  comboIn: number;
  maxCombo: number;
  /** Steps each timed help still runs. */
  power: { magnet: number; slow: number; double: number };
  /** The step of the last flash (the picture's ring), and steps until the next may go. */
  flashAt: number;
  flashIn: number;
  /** How far the game has eased (0 to 3). */
  ease: number;
  easedGift: number;
  /** For the report. */
  tickled: number;
  bumps: number;
  drops: number;
  gifts: number;
  flashesUsed: number;
  /** Endless: the sky the waves come from now. */
  sky: number;
}

export type GameEvent =
  | { type: 'fire'; beam: BeamKind }
  | { type: 'hit'; x: number; y: number }
  | { type: 'block'; x: number; y: number; how: 'umbrella' | 'mirror' | 'ice' | 'pebble' }
  | { type: 'cheer'; x: number; y: number; kind: CloudKind; points: number; combo: number }
  | { type: 'bored' }
  | { type: 'pick'; kind: 'drop' | GiftKind; x: number; y: number; points: number; power: number; beam: BeamKind; changed: boolean }
  | { type: 'charged'; flashes: number }
  | { type: 'bump'; x: number; y: number; left: number }
  | { type: 'flash'; x: number; y: number; cleared: number }
  /** The flash was asked for with none left, or over a sky with nothing in it: nothing is spent. */
  | { type: 'noflash'; x: number; y: number }
  | { type: 'haz'; kind: HazardKind; x: number; y: number }
  | { type: 'tell'; x: number; y: number }
  | { type: 'waveStart'; wave: number; kind: WaveType; wind: number; boss: number }
  | { type: 'wave'; wave: number; bonus: number }
  | { type: 'wind'; dir: number }
  | { type: 'phase'; boss: number; phase: number }
  | { type: 'weak'; on: boolean }
  | { type: 'bossDown'; boss: number; x: number; y: number }
  | { type: 'won'; bonus: number }
  | { type: 'lost'; cause: LostCause };
