import { rand, randInt } from '../../kit/rng';
import type { BoostKind } from '../../kit/types';
import { ALL_POWERS } from './types';
import type { Action, GameConfig, GameState, Item, Obstacle, ObstacleKind, PowerKind, RowKind, RunnerEvent } from './types';

/** The simulation's fixed step: 60 a second, whatever the display's rate (the picture is drawn in between). */
export const STEP_MS = 1000 / 60;
const DT = STEP_MS / 1000;

export const LANES = 3;
/** How fast the runner crosses the path, in lanes a second: a lane change takes a tenth of a second. */
export const LANE_SPEED = 10;
/**
 * The jump: the speed up it starts with and the pull down (metres a second, each second). It lasts `AIR` seconds and
 * rises `APEX` metres, two and a half logs high: long enough that a press a little early or a little late still clears.
 */
export const JUMP_V = 8.06;
export const GRAVITY = 26;
export const AIR = (2 * JUMP_V) / GRAVITY;
export const APEX = (JUMP_V * JUMP_V) / (2 * GRAVITY);
/** A slide asked for in the air sends the runner down at this speed, so a child is never stuck up there. */
export const FAST_FALL = 14;
/** How long a slide lasts, and how fast the runner gets down and up again (a share a second: flat in 70 ms). */
export const SLIDE_MS = 700;
const DUCK_RATE = 14;
/** A jump asked for this long before the landing is done on the landing. */
export const JUMP_BUFFER_MS = 180;
/** The runner: how tall upright and sliding, and how long along the path. */
export const STAND_H = 1.2;
export const SLIDE_H = 0.55;
const RUNNER_DEPTH = 0.5;
/** A log's height, the underside of a low bough, a hedgehog's height. */
export const LOG_H = 0.5;
export const BOUGH_Y = 0.8;
export const HOG_H = 0.4;
/** How long each thing is along the path. */
export const DEPTH: Record<ObstacleKind, number> = { log: 0.6, bough: 0.4, bush: 0.9, rock: 0.9, puddle: 1.4, roller: 0.6, hog: 0.6 };
/**
 * How much smaller than the drawings things are when they meet (along the path, and up and down), and how near across
 * the path the runner must be to touch a thing that fills one lane, or a hedgehog: a near miss is a miss.
 */
const FORGIVE = 0.1;
const FORGIVE_Y = 0.12;
export const HIT_ACROSS = 0.6;
export const HOG_ACROSS = 0.5;
/** Rows are made this far ahead of the runner (past the mist at the far end of the path), the first one this far from the start. */
export const SPAWN_AHEAD = 90;
/**
 * Things behind the runner are let go this far back (metres). Drawn full screen the path runs on under the on-screen
 * keys, so they must last until they are past the screen's bottom edge on every board (D-177; it was 6 for what is
 * gathered and 8 for what stands, which ended inside that margin on a phone). Nothing behind the runner is played.
 */
export const BEHIND = 16;
export const FIRST_ROW = 26;
/** No row lies this near before the finish line. */
const FINISH_CLEAR = 12;
/** A rolling log starts to roll when the runner is this near, at this speed (metres a second, towards the runner). */
export const ROLL_FROM = 26;
export const ROLL_SPEED = 4;
/** A lane is never left unfilled for more than this many rows in a row (see `spawnRow`). */
export const OPEN_ROWS = 6;
export const POINTS = { fruit: 10, golden: 50, row: 5, metre: 1 } as const;
/** A streak lasts while the next thing is gathered within this time; every `COMBO_STEP` in a streak raise the multiplier. */
export const COMBO_MS = 4000;
export const COMBO_STEP = 8;
export const MAX_MULTIPLIER = 5;
export const POWER_MS: Record<PowerKind, number> = { shield: 12000, magnet: 8000, slow: 5000, double: 8000, kite: 6500 };
/** The kite: how high it carries the runner (over everything on the path), how fast it lifts, how long nothing hits after it lets go. */
export const KITE = { high: 3.2, rise: 9, safeMs: 1100 } as const;
/** A feast's length along the path, and the first one's place as a share of the way between two. */
export const FEAST = { long: 40, first: 0.6 } as const;
export const SLOW_FACTOR = 0.6;
/** The magnet reaches this far ahead, across the whole path. */
export const MAGNET_REACH = 9;
/** After a stumble (or a broken shield) nothing can hit the runner for this long. */
export const SAFE_MS = 1500;
/** A puddle slows the runner for this long, to this share of the speed. */
export const SOGGY_MS = 900;
const SOGGY_FACTOR = 0.6;
/** The height things to gather lie at over the ground, and the runner's middle. */
export const ITEM_Y = 0.6;

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

/** How high a jump is `t` seconds after it began. */
export const jumpHeight = (t: number): number => Math.max(0, JUMP_V * t - 0.5 * GRAVITY * t * t);

/**
 * The speed the path asks for at `z` metres, before slow-motion: it grows with the distance run, not with the time,
 * so the rows of a path depend on its seed alone and a level is the same path for every child and every try.
 */
export const speedAt = (cfg: GameConfig, z: number): number => Math.min(cfg.speed.max, cfg.speed.start + cfg.speed.accel * (z / 100));

/** Where a hedgehog is across the path at `timeMs` of the world's own clock (`flowMs`): it walks from the left lane to the right one and back. */
export function hogX(o: Obstacle, timeMs: number): number {
  const u = (((o.phase + (o.rate * timeMs) / 4000) % 1) + 1) % 1;
  return u < 0.5 ? 4 * u : 4 * (1 - u);
}

export function createGame(cfg: GameConfig): GameState {
  return {
    cfg, status: 'playing', cause: null,
    rng: cfg.seed | 0, tick: 0, timeMs: 0, pace: 1, flowMs: 0,
    dist: 0, speed: cfg.speed.start,
    lane: 1, x: 1, y: 0, vy: 0, slideUntilMs: 0, duck: 0, jumpAskedMs: -1, slideOnLand: false, queue: [],
    jumpedMs: -1e9, landedMs: -1e9, turnedMs: -1e9, turnDir: 0,
    obstacles: [], items: [], nextId: 1,
    nextRowZ: FIRST_ROW, rowCount: 0, way: 1, open: [0, 0, 0], spawnDone: false,
    nextPowerAt: cfg.powerEvery * 0.5,
    score: 0, paid: 0, fruits: 0, rows: 0, hitRow: 0, lives: cfg.lives, bonusLives: 0, stumbles: 0, powerUpsUsed: 0, powersDue: [],
    streak: 0, combo: 1, maxCombo: 1, comboUntilMs: 0,
    power: { shield: 0, magnet: 0, slow: 0, double: 0, kite: 0 },
    powerFrom: { shield: 0, magnet: 0, slow: 0, double: 0, kite: 0 },
    feast: null, nextFeastAt: cfg.feastEvery ? cfg.feastEvery * FEAST.first : Infinity,
    safeUntilMs: 0, soggyUntilMs: 0,
  };
}

/** The boosts the Chase sells for an endless run (D-174): power-ups of its own from the start, and one more chance. */
export const BOOSTS: readonly BoostKind[] = ['shield', 'slow', 'magnet', 'chance'];

/**
 * A run's boosts, put in before its first step (D-174): a power-up runs from the start for its usual time, as if it had
 * been picked up on the starting line (it is not counted as picked up); one more chance is a life more. Nothing
 * else of the run changes: the same course for the same seed.
 */
export function applyBoosts(s: GameState, boosts: readonly BoostKind[]): void {
  for (const b of boosts) {
    if (b === 'chance') { s.lives++; s.bonusLives++; }
    else if (b === 'shield' || b === 'magnet' || b === 'slow' || b === 'double') {
      s.power[b] = s.timeMs + POWER_MS[b];
      s.powerFrom[b] = s.timeMs;
    }
  }
}

/** Asks the runner for something: the next step does it. True while the run is live. */
export function act(s: GameState, a: Action): boolean {
  if (s.status !== 'playing') return false;
  if (s.queue.length < 6) s.queue.push(a);
  return true;
}

export const powerOn = (s: GameState, p: PowerKind) => s.power[p] > s.timeMs;
/** The share of a power-up still left (1 just taken, 0 gone). */
export function powerLeft(s: GameState, p: PowerKind): number {
  if (!powerOn(s, p)) return 0;
  return (s.power[p] - s.timeMs) / Math.max(1, s.power[p] - s.powerFrom[p]);
}
/** The world's own clock at a frame, `share` of the way from the last step to this one (for the picture between two steps). */
export const flowAt = (s: GameState, share: number) => s.flowMs - (1 - share) * STEP_MS * s.pace;
export const sliding = (s: GameState) => s.slideUntilMs > s.timeMs;
export const safe = (s: GameState) => s.timeMs < s.safeUntilMs;

/* ---------------- the path ---------------- */

/** The next power-up: each kind the run has comes once before any comes again (left to chance, a road with a shield and a magnet showed four magnets). */
function nextPower(s: GameState): PowerKind {
  if (!s.powersDue.length) s.powersDue = [...s.cfg.powerUps];
  return s.powersDue.splice(randInt(s, s.powersDue.length), 1)[0]!;
}

/** Seconds of running between the row at `z` and the next (endless: less and less, down to `everyMin`). */
function restAfter(s: GameState, z: number): number {
  const { every } = s.cfg.course;
  const tight = Math.max(0, 1 - s.cfg.tighten * (z / 100));
  return Math.max(s.cfg.everyMin, (every[0] + rand(s) * (every[1] - every[0])) * tight);
}

function pickRow(s: GameState): RowKind {
  const w = s.cfg.course.rows;
  let total = 0;
  for (const k in w) total += w[k as RowKind];
  let at = rand(s) * total;
  for (const k in w) {
    at -= w[k as RowKind];
    if (at < 0) return k as RowKind;
  }
  return 'side';
}

/** The kinds of row that fill a lane or two with a bush or a rock. */
const FILLS: Record<RowKind, boolean> = { side: true, pair: true, hop: true, duck: true, pick: true, logs: false, bough: false, puddles: false, roller: false, hog: false };

function put(s: GameState, row: number, kind: ObstacleKind, lane: number, z: number, span: 1 | 3 = 1): Obstacle {
  const first = !s.obstacles.some((o) => o.row === row);
  const o: Obstacle = { id: s.nextId++, row, lead: first, kind, lane, span, z, pz: z, depth: DEPTH[kind], phase: 0, rate: 0, passed: false, hit: false };
  s.obstacles.push(o);
  return o;
}

const drop = (s: GameState, kind: Item['kind'], x: number, y: number, z: number, power?: PowerKind): Item => {
  const it: Item = { id: s.nextId++, kind, x, y, z, px: x, py: y, ...(power ? { power } : {}) };
  s.items.push(it);
  return it;
};

/**
 * The things to gather along a row's way through, placed where a run that passes the row well will be: on the ground
 * through an open lane, along the jump's own arc over a log (the top of it is reached only by jumping), low under a bough.
 */
function line(s: GameState, lane: number, z: number, v: number, need: 'free' | 'jump' | 'slide') {
  const golden = rand(s) < s.cfg.goldenChance;
  if (need === 'jump') {
    drop(s, 'fruit', lane, ITEM_Y, z - v * (AIR / 2) - 2.6);
    drop(s, 'fruit', lane, ITEM_Y, z - v * (AIR / 2) - 1.2);
    for (let i = -2; i <= 2; i++) {
      const t = i * 0.125;
      drop(s, i === 0 && golden ? 'golden' : 'fruit', lane, ITEM_Y + jumpHeight(AIR / 2 + t), z + t * v);
    }
    return;
  }
  if (need === 'slide') {
    drop(s, 'fruit', lane, ITEM_Y, z - 4.4);
    drop(s, 'fruit', lane, ITEM_Y, z - 2.9);
    for (let i = -1; i <= 1; i++) drop(s, i === 1 && golden ? 'golden' : 'fruit', lane, 0.4, z + i * 1.4);
    return;
  }
  for (let i = 0; i < 5; i++) drop(s, i === 4 && golden ? 'golden' : 'fruit', lane, ITEM_Y, z - 4.5 + i * 1.5);
}

/**
 * The next row. Every row leaves a way through: a lane left open, or one whose log can be jumped or whose bough can be
 * slid under; no row ever fills all three lanes. Rows lie a set time of running apart (`course.every`, never under
 * `everyMin`), longer than a jump and a lane change together, so what a row asks can always be begun after the row
 * before is passed. And no lane is left unfilled for more than `OPEN_ROWS` rows in a row: a runner who never changes
 * lane meets a bush sooner or later, whichever lane it keeps to.
 */
function spawnRow(s: GameState) {
  const { cfg } = s;
  const z = s.nextRowZ;
  if (z >= s.nextFeastAt) { spawnFeast(s, z); return; }
  const v = speedAt(cfg, z);
  const row = ++s.rowCount;
  let kind = pickRow(s);
  // the lane left unfilled the longest: a row that fills a lane fills this one once it has been open for a while
  const stale = s.open.indexOf(Math.max(s.open[0], s.open[1], s.open[2]));
  const due = s.open[stale]! >= 2;
  // (one row fills one lane, so with all three lanes waiting the last of them is filled two rows later)
  if (s.open[stale]! >= OPEN_ROWS - 2 && !FILLS[kind]) kind = 'side';
  const filler = (): ObstacleKind => (rand(s) < 0.5 ? 'bush' : 'rock');
  /** A lane other than `a` (and than `b`). */
  const other = (a: number, b = -1): number => {
    let l = randInt(s, LANES);
    while (l === a || l === b) l = (l + 1) % LANES;
    return l;
  };
  /** The one lane a row leaves open: not the stale one when that is due, and more often than not a lane away from the last way through. */
  const oneOpen = (): number => (due ? other(stale) : rand(s) < 0.7 ? other(s.way) : randInt(s, LANES));
  const fillBut = (open: number) => { for (let l = 0; l < LANES; l++) if (l !== open) put(s, row, filler(), l, z); };

  let way = s.way;
  let need: 'free' | 'jump' | 'slide' = 'free';
  let far = z;
  switch (kind) {
    case 'side': {
      const fill = due ? stale : rand(s) < 0.6 ? s.way : randInt(s, LANES);
      put(s, row, filler(), fill, z);
      way = other(fill);
      break;
    }
    case 'pair': way = oneOpen(); fillBut(way); break;
    case 'logs': put(s, row, 'log', 1, z, 3); need = 'jump'; break;
    case 'hop': way = oneOpen(); put(s, row, 'log', way, z); fillBut(way); need = 'jump'; break;
    case 'bough': put(s, row, 'bough', 1, z, 3); need = 'slide'; break;
    case 'duck': way = oneOpen(); put(s, row, 'bough', way, z); fillBut(way); need = 'slide'; break;
    case 'pick': {
      const fill = due ? stale : randInt(s, LANES);
      const log = other(fill);
      const bough = other(fill, log);
      put(s, row, 'log', log, z);
      put(s, row, 'bough', bough, z);
      put(s, row, filler(), fill, z);
      if (rand(s) < 0.5) { way = log; need = 'jump'; } else { way = bough; need = 'slide'; }
      break;
    }
    case 'puddles': {
      const first = rand(s) < 0.7 ? s.way : randInt(s, LANES);
      put(s, row, 'puddle', first, z);
      const second = rand(s) < 0.4 ? other(first) : -1;
      if (second >= 0) put(s, row, 'puddle', second, z);
      way = other(first, second);
      break;
    }
    case 'roller': {
      // it starts further off and rolls to about here by the time the runner arrives
      far = z + (ROLL_SPEED * ROLL_FROM) / (v + ROLL_SPEED);
      const first = rand(s) < 0.7 ? s.way : randInt(s, LANES);
      put(s, row, 'roller', first, far);
      const second = rand(s) < 0.35 ? other(first) : -1;
      if (second >= 0) put(s, row, 'roller', second, far);
      way = other(first, second);
      break;
    }
    case 'hog': {
      const hog = put(s, row, 'hog', 1, z);
      hog.phase = rand(s);
      hog.rate = 1 + rand(s) * 0.6;
      break;
    }
  }
  const filled = [false, false, false];
  for (const o of s.obstacles) if (o.row === row && (o.kind === 'bush' || o.kind === 'rock')) filled[o.lane] = true;
  for (let l = 0; l < LANES; l++) s.open[l] = filled[l] ? 0 : s.open[l]! + 1;

  // a power-up when one is due, half-way from the row before, on the way through
  if (z >= s.nextPowerAt && cfg.powerUps.length) {
    const power = nextPower(s);
    drop(s, 'power', way, ITEM_Y + 0.15, z - Math.min(9, v * 0.8), power);
    s.nextPowerAt = z + cfg.powerEvery * (0.8 + rand(s) * 0.4);
  }
  if (rand(s) < cfg.items) line(s, way, z, v, need);

  s.way = way;
  // (a rolling log has the path between its start and the next row to itself)
  s.nextRowZ = Math.max(z + restAfter(s, z) * v, far + 6);
}

/**
 * A feast (D-253): `FEAST.long` metres of path with nothing on it but a line of fruit that winds from lane to lane, a
 * leap over the middle of it, and three golden ones side by side at its end.
 */
function spawnFeast(s: GameState, z: number) {
  s.feast = { from: z - 2, to: z + FEAST.long, on: false };
  s.nextFeastAt = z + s.cfg.feastEvery!;
  const turn = rand(s) < 0.5 ? 0 : 2;
  const lanes = [1, turn, 1, 2 - turn, 1];
  lanes.forEach((lane, i) => { for (let k = 0; k < 4; k++) drop(s, 'fruit', lane, ITEM_Y + (i === 2 ? jumpHeight(AIR * (0.2 + 0.2 * k)) : 0), z + i * 7 + k * 1.5); });
  for (let l = 0; l < LANES; l++) drop(s, 'golden', l, ITEM_Y, z + 36);
  s.way = 1;
  s.nextRowZ = z + FEAST.long + restAfter(s, z) * speedAt(s.cfg, z);
}

/**
 * The kite is up: fruit in the air all the way it will carry the runner, winding from lane to lane, the last golden.
 * Where they lie comes from the place it was taken at, not from the run's dice: the path below stays the same path.
 */
function skyLine(s: GameState) {
  const v = speedAt(s.cfg, s.dist) * s.pace;
  const end = s.dist + v * (POWER_MS.kite / 1000 - 0.35);
  let lane = s.lane;
  let dir = s.lane === 0 ? 1 : s.lane === 2 ? -1 : Math.floor(s.dist) % 2 ? 1 : -1;
  let n = 0;
  for (let z = s.dist + v * 0.75; z < end; z += v * 0.19) {
    drop(s, z + v * 0.19 >= end ? 'golden' : 'fruit', lane, KITE.high + ITEM_Y, z);
    if (++n % 4) continue;
    // (a lane over, with room to get there)
    if (lane + dir < 0 || lane + dir >= LANES) dir = -dir;
    lane += dir;
    z += v * 0.12;
  }
}

/* ---------------- a step ---------------- */

function startJump(s: GameState, ev: RunnerEvent[]) {
  s.vy = JUMP_V;
  s.slideUntilMs = 0;
  s.jumpAskedMs = -1;
  s.slideOnLand = false;
  s.jumpedMs = s.timeMs;
  ev.push({ type: 'jump' });
}
function startSlide(s: GameState, ev: RunnerEvent[]) {
  s.slideUntilMs = s.timeMs + SLIDE_MS;
  s.slideOnLand = false;
  ev.push({ type: 'slide' });
}

/** One step of the simulation. Returns what happened, for the picture and the sound. */
export function tick(s: GameState): RunnerEvent[] {
  const ev: RunnerEvent[] = [];
  if (s.status !== 'playing') return ev;
  const { cfg } = s;
  s.tick++;
  s.timeMs += STEP_MS;

  for (const p of ALL_POWERS) {
    if (s.power[p] && s.power[p] <= s.timeMs) {
      s.power[p] = 0;
      ev.push({ type: 'powerEnd', power: p });
      // let down from the kite, on whatever lies there: nothing hits for a moment
      if (p === 'kite') s.safeUntilMs = Math.max(s.safeUntilMs, s.timeMs + KITE.safeMs);
    }
  }
  const was = s.pace;
  s.pace += ((powerOn(s, 'slow') ? SLOW_FACTOR : 1) - was) * Math.min(1, DT * 3);
  const slow = s.pace;
  s.speed *= slow / was;
  const flow = DT * slow;
  s.flowMs += STEP_MS * slow;
  // (the next thing to gather is as far away as ever and longer on its way: the streak waits for it)
  if (s.streak) s.comboUntilMs += STEP_MS * (1 - slow);
  if (s.slideUntilMs) s.slideUntilMs += STEP_MS * (1 - slow);
  if (s.streak && s.timeMs > s.comboUntilMs) { s.streak = 0; if (s.combo > 1) ev.push({ type: 'comboEnd' }); s.combo = 1; }

  // What was asked, in order. A lane change takes hold at once and may follow another before the first is done; a
  // jump cancels a slide and a slide cancels a jump, so the runner is never stuck in a pose.
  for (const a of s.queue) {
    if (a === 'left' || a === 'right') {
      const dir = a === 'left' ? -1 : 1;
      const to = clamp(s.lane + dir, 0, LANES - 1);
      if (to !== s.lane) { s.lane = to; s.turnedMs = s.timeMs; s.turnDir = dir; ev.push({ type: 'lane', dir }); } else ev.push({ type: 'edge', dir });
    } else if (powerOn(s, 'kite')) {
      // (under the kite there is nothing to jump over or to slide under)
    } else if (a === 'jump') {
      if (s.y <= 0) startJump(s, ev);
      else { s.jumpAskedMs = s.timeMs; s.slideOnLand = false; }
    } else if (s.y <= 0) startSlide(s, ev);
    else { s.vy = Math.min(s.vy, -FAST_FALL); s.slideOnLand = true; s.jumpAskedMs = -1; }
  }
  s.queue.length = 0;

  // across the path, at a steady speed: the first step already moves the runner
  const across = LANE_SPEED * DT;
  s.x += clamp(s.lane - s.x, -across, across);

  // up and down
  if (powerOn(s, 'kite')) {
    s.y += (KITE.high - s.y) * Math.min(1, KITE.rise * DT);
    s.vy = 0;
  } else if (s.y > 0 || s.vy > 0) {
    s.vy -= GRAVITY * flow;
    s.y += s.vy * flow;
    if (s.y <= 0) {
      s.y = 0;
      s.vy = 0;
      s.landedMs = s.timeMs;
      ev.push({ type: 'land' });
      // what was asked for in the air a moment ago is done now
      if (s.jumpAskedMs >= 0 && s.timeMs - s.jumpAskedMs <= JUMP_BUFFER_MS / slow) startJump(s, ev);
      else if (s.slideOnLand) startSlide(s, ev);
      s.jumpAskedMs = -1;
      s.slideOnLand = false;
    }
  }
  if (s.slideUntilMs && s.slideUntilMs <= s.timeMs) s.slideUntilMs = 0;
  s.duck = clamp(s.duck + (s.slideUntilMs ? DUCK_RATE : -DUCK_RATE) * DT, 0, 1);

  // along the path: the speed eases towards what the path asks for
  const want = speedAt(cfg, s.dist) * slow * (s.timeMs < s.soggyUntilMs ? SOGGY_FACTOR : 1);
  s.speed += (want - s.speed) * Math.min(1, DT * 3);
  s.dist += s.speed * DT;
  const metres = Math.floor(s.dist);
  if (metres > s.paid) { s.score += (metres - s.paid) * POINTS.metre; s.paid = metres; }

  if (s.feast) {
    if (!s.feast.on && s.dist >= s.feast.from) { s.feast.on = true; ev.push({ type: 'feast' }); }
    if (s.dist > s.feast.to + BEHIND) s.feast = null;
  }
  if (!s.spawnDone) {
    while (s.nextRowZ - s.dist < SPAWN_AHEAD) {
      if (cfg.goal && cfg.goal.kind !== 'items' && s.nextRowZ > cfg.goal.metres - FINISH_CLEAR) { s.spawnDone = true; break; }
      spawnRow(s);
    }
  }

  // gather (the magnet draws things in from the whole width of the path)
  const magnet = powerOn(s, 'magnet');
  const double = powerOn(s, 'double') ? 2 : 1;
  const mid = s.y + ITEM_Y - 0.3 * s.duck;
  for (let i = s.items.length - 1; i >= 0; i--) {
    const it = s.items[i]!;
    const dz = it.z - s.dist;
    if (dz < -BEHIND) { s.items.splice(i, 1); continue; }
    it.px = it.x;
    it.py = it.y;
    if (magnet && it.kind !== 'power' && dz < MAGNET_REACH && dz > -1) {
      it.x += clamp(s.x - it.x, -8 * DT, 8 * DT);
      it.y += clamp(mid - it.y, -8 * DT, 8 * DT);
    }
    if (Math.abs(dz) > 0.7 || Math.abs(it.x - s.x) > 0.6 || Math.abs(it.y - mid) > 0.95) continue;
    s.items.splice(i, 1);
    if (it.kind === 'power') {
      const p = it.power!;
      s.power[p] = s.timeMs + POWER_MS[p];
      s.powerFrom[p] = s.timeMs;
      s.powerUpsUsed++;
      if (p === 'kite') { s.slideUntilMs = 0; s.jumpAskedMs = -1; s.slideOnLand = false; skyLine(s); }
      ev.push({ type: 'power', power: p, x: it.x, y: it.y, z: it.z });
      continue;
    }
    s.streak++;
    s.combo = Math.min(MAX_MULTIPLIER, 1 + Math.floor(s.streak / COMBO_STEP));
    s.maxCombo = Math.max(s.maxCombo, s.combo);
    s.comboUntilMs = s.timeMs + COMBO_MS;
    const golden = it.kind === 'golden';
    const points = (golden ? POINTS.golden : POINTS.fruit) * s.combo * double;
    s.score += points;
    s.fruits++;
    ev.push({ type: 'item', golden, x: it.x, y: it.y, z: it.z, points, multiplier: s.combo });
  }

  // pass, or meet
  const top = s.y + STAND_H - (STAND_H - SLIDE_H) * s.duck;
  for (let i = s.obstacles.length - 1; i >= 0; i--) {
    const o = s.obstacles[i]!;
    o.pz = o.z;
    if (o.kind === 'roller' && !o.passed && o.z - s.dist < ROLL_FROM) o.z -= ROLL_SPEED * flow;
    const dz = o.z - s.dist;
    if (dz < -BEHIND) { s.obstacles.splice(i, 1); continue; }
    if (o.passed) continue;
    const half = o.depth / 2 + RUNNER_DEPTH / 2 - FORGIVE;
    if (dz < -half) {
      o.passed = true;
      if (o.lead && s.hitRow !== o.row) {
        s.rows++;
        s.score += POINTS.row * double;
        ev.push({ type: 'row' });
      }
      continue;
    }
    if (o.hit || dz > half || powerOn(s, 'kite')) continue;
    const ox = o.kind === 'hog' ? hogX(o, s.flowMs) : o.lane;
    if (o.span === 1 && Math.abs(s.x - ox) >= (o.kind === 'hog' ? HOG_ACROSS : HIT_ACROSS)) continue;
    let touch = true;
    if (o.kind === 'log' || o.kind === 'roller') touch = s.y < LOG_H - FORGIVE_Y;
    else if (o.kind === 'bough') touch = top > BOUGH_Y + FORGIVE_Y;
    else if (o.kind === 'hog') touch = s.y < HOG_H - FORGIVE_Y;
    else if (o.kind === 'puddle') touch = s.y < 0.05;
    if (!touch) continue;
    if (o.kind === 'puddle') {
      // a puddle is not a stumble: it slows the runner and ends the streak
      o.hit = true;
      s.soggyUntilMs = s.timeMs + SOGGY_MS;
      s.speed *= 0.8;
      s.streak = 0;
      if (s.combo > 1) ev.push({ type: 'comboEnd' });
      s.combo = 1;
      ev.push({ type: 'splash', x: s.x, z: o.z });
      continue;
    }
    // let through: the mercy lasts until the runner is out of it again
    if (safe(s)) { s.safeUntilMs = Math.max(s.safeUntilMs, s.timeMs + 2 * STEP_MS); continue; }
    // the last thing asked for came in this very step: that is what counts
    if (goalMet(s)) break;
    o.hit = true;
    s.hitRow = o.row;
    s.safeUntilMs = s.timeMs + SAFE_MS;
    if (powerOn(s, 'shield')) {
      s.power.shield = 0;
      ev.push({ type: 'shieldBreak', x: s.x, z: o.z }, { type: 'powerEnd', power: 'shield' });
      continue;
    }
    s.lives--;
    s.stumbles++;
    s.speed *= 0.5;
    s.streak = 0;
    if (s.combo > 1) ev.push({ type: 'comboEnd' });
    s.combo = 1;
    ev.push({ type: 'stumble', kind: o.kind, x: s.x, z: o.z });
    if (s.lives <= 0) {
      s.status = 'lost';
      s.cause = 'obstacle';
      ev.push({ type: 'lose', cause: 'obstacle' });
      return ev;
    }
  }

  if (goalMet(s)) { s.status = 'won'; ev.push({ type: 'win' }); return ev; }
  if (cfg.timeLimitMs && s.timeMs >= cfg.timeLimitMs) {
    s.status = 'lost';
    s.cause = 'time';
    ev.push({ type: 'lose', cause: 'time' });
  }
  return ev;
}

export function goalMet(s: GameState): boolean {
  const g = s.cfg.goal;
  if (!g) return false;
  return g.kind === 'items' ? s.fruits >= g.count : s.dist >= g.metres;
}
