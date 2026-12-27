import { rand, randInt, type HasRng } from '../../kit/rng';
import type { BoostKind } from '../../kit/types';
import type { Ball, Brick, GameConfig, GameEvent, GameState, PowerKind } from './types';
import { isFeast, waveLayout } from './waves';

/** The simulation's fixed step: 60 a second. */
export const STEP_MS = 1000 / 60;
const DT = 1 / 60;

/** The field and what stands in it, in blocks. */
export const FIELD = { w: 10, h: 12 } as const;
export const GRID = { cols: 10, rows: 18, top: 1, bw: 1, bh: 0.5 } as const;
export const PADDLE = { y: 11, h: 0.34, speed: 11, wide: 1.5 } as const;
export const BALL_R = 0.17;
/** A block that has come down to this row has reached the paddle's side of the field: the wall has won. */
export const DANGER_ROW = 16;
/** The steepest the ball leaves the paddle from its edge (60°), and the least it may lean when hit dead centre. */
const MAX_ANGLE = Math.PI / 3;
const MIN_ANGLE = 0.1;
/** The ball never flies flatter than this share of its speed up or down, so it always comes back. */
const MIN_RISE = 0.26;
const DROP_SPEED = 3.1;
/** A feast's wide paddle, in steps. */
const FEAST_WIDE = 25 * 60;
export const MAX_BALLS = 6;
export const MAX_LIVES = 5;
/** How long each timed power runs, in steps. */
export const POWER_STEPS = { wide: 14 * 60, slow: 10 * 60, double: 30 * 60, comet: 6 * 60, kite: 9 * 60 } as const;
/** As the other games name it for the shop's tests: the same in ms. */
export const POWER_MS = { wide: 14_000, slow: 10_000, double: 30_000, comet: 6_000, kite: 9_000 } as const;
const SLOW = 0.62;
/** On the kite's string: how far to the side the ball leans at most, from how far off it does, and how quickly it turns (a second). */
const KITE = { lean: 0.86, reach: 2, turn: 5 } as const;
/** The magpie of endless: seconds from one to the next (and as many more, by chance), its pace, and how near a ball must come. */
export const GUEST = { every: 24, more: 14, speed: 1.5, r: 0.62 } as const;
/** The ball on the paddle serves itself after this long, so nobody waits for a key they have not found. */
const SERVE_STEPS = 66;
/** After this long without a block hit, the paddle aims the next ball at a block by itself (the last block is no chore). */
const QUIET_STEPS = 7 * 60;
/**
 * On a level, the last few blocks (the ones ringed in light): so long without a hit is a ball that went up and missed,
 * and the next one is aimed. They took a third of a level, most of it a ball flying past them. An endless run keeps
 * the longer wait, so its records compare.
 */
const LAST_FEW = 3;
const LAST_STEPS = 2.5 * 60;
/** So far a ball aimed by the paddle is followed to find what it will meet, in blocks of way, and the angles tried. */
const LOOK_AHEAD = 60;
const LOOKS = 48;
/** One more chance, when the wall comes down to the paddle's side: it goes back up this many rows. */
const LIFT_ROWS = 6;
export const POINTS = { plain: 10, tough: 20, gift: 10, gold: 30, coin: 50, life: 50, wave: 100 } as const;

/**
 * The dandelion (D-284): so many blocks in one flight, before the ball is back at the paddle, close one on the paddle,
 * where at most two wait. Let go, it opens at the ball: every block within reach gets one seed, and a seed is one hit.
 * With two, each seed that lands sends one more on to the block beside it.
 */
export const FLIGHT = 3;
export const MOST_BLOOMS = 2;
export const REACH = 2.4;
const MOST_SEEDS = 4;
/** From the one that landed to the next block. */
const REACH_ON = 1.15;
/** Steps: from the tap to the ball; the first seed's way and each block of way more; none is let go so soon after a serve. */
export const BLOW_STEPS = 6;
const SEED_STEPS = 5;
const SEED_WAY = 7;
export const AFTER_SERVE = 30;
/** A remembered tap waits at most so long, once the first block is in reach, for more to come. */
const NEAR_STEPS = 10;

/** The boosts an endless run can start with (D-174). */
export const BOOSTS: readonly BoostKind[] = ['shield', 'slow', 'double', 'chance'];

const HUES = 'abcdef';
const GIFT: Record<string, PowerKind> = { W: 'wide', M: 'multi', L: 'slow', N: 'net', C: 'comet', K: 'kite' };

/**
 * Whose chance decides: the run's own, or where two play at once that of the `nth` thing of its sort (`what`), which is
 * the same on both sides whatever either child has done before.
 */
const chanceOf = (s: GameState, what: number, nth: number): HasRng =>
  (s.cfg.shared ? { rng: (s.cfg.seed ^ Math.imul(nth + 1, 0x9e3779b1) ^ Math.imul(what, 0x85ebca6b)) | 0 } : s);

/** Hangs a wall from its signs: `.` nothing, a–f a plain block in that colour, T tough, S stone, * golden, W M L N C K a gift, ? a gift of any power. */
export function buildWall(s: GameState, layout: readonly string[], top: number, by: HasRng = s): void {
  s.bricks.fill(null);
  let left = 0;
  layout.forEach((row, r) => {
    for (let c = 0; c < GRID.cols; c++) {
      const sign = row[c] ?? '.';
      if (sign === '.') continue;
      const hue = (r + top) % 6;
      let b: Brick;
      if (sign === 'T') b = { kind: 'tough', hp: 2, hue, hitAt: -1 };
      else if (sign === 'S') b = { kind: 'stone', hp: 1, hue, hitAt: -1 };
      else if (sign === '*') b = { kind: 'gold', hp: 1, hue, hitAt: -1 };
      else if (GIFT[sign]) b = { kind: 'gift', hp: 1, hue, power: GIFT[sign], hitAt: -1 };
      else if (sign === '?') b = { kind: 'gift', hp: 1, hue, power: s.cfg.powers[Math.floor(rand(by) * s.cfg.powers.length)] ?? 'wide', hitAt: -1 };
      else b = { kind: 'plain', hp: 1, hue: Math.max(0, HUES.indexOf(sign)), hitAt: -1 };
      s.bricks[(r + top) * GRID.cols + c] = b;
      if (b.kind !== 'stone') left++;
    }
  });
  s.left = left;
  s.total = left;
}

/** Endless: the wall of the wave the run has come to. */
function hangWave(s: GameState): void {
  const by = chanceOf(s, 1, s.wave);
  buildWall(s, waveLayout(by, s.wave), 1, by);
  s.bloom.seeds.length = 0;
  if (s.bloom.openAt >= 0) { s.bloom.openAt = -1; s.bloom.n = Math.min(MOST_BLOOMS, s.bloom.n + (s.bloom.big ? 2 : 1)); }
}

const startSpeed = (s: GameState): number => Math.min(s.cfg.speed.max, s.cfg.speed.start + (s.wave - 1) * 0.3);

/** A new ball waiting on the paddle. */
function putBall(s: GameState): void {
  const y = PADDLE.y - BALL_R;
  s.balls.length = 0;
  s.balls.push({ x: s.paddle.x, y, px: s.paddle.x, py: y, dx: 0, dy: -1, speed: startSpeed(s), stuck: true });
  s.serveIn = SERVE_STEPS;
  s.combo = 0;
}

export function createGame(cfg: GameConfig): GameState {
  const s: GameState = {
    cfg, rng: cfg.seed | 0, status: 'playing', step: 0, timeMs: 0,
    bricks: new Array<Brick | null>(GRID.cols * GRID.rows).fill(null), left: 0, total: 0,
    balls: [], drops: [], nextId: 1,
    paddle: { x: FIELD.w / 2, px: FIELD.w / 2, w: cfg.paddle },
    input: { target: null, dir: 0, serve: false, blow: false },
    bloom: { n: cfg.blooms ?? 0, grown: 0, done: false, armed: false, nearAt: -1, had: 0, servedAt: 0, seeds: [], openAt: -1, big: false },
    lives: cfg.lives, spare: 0, score: 0, combo: 0, maxCombo: 0,
    power: { wide: 0, slow: 0, double: 0, comet: 0, kite: 0 }, net: 0, guest: null, guestIn: cfg.mode === 'endless' ? 18 * 60 : -1, guests: 0,
    serveIn: SERVE_STEPS, quiet: 0, sinkIn: Math.round(cfg.sinkSec * 60), sunkAt: -1000, wave: 1,
    broken: 0, dropped: 0, coins: 0, powerUpsUsed: 0,
  };
  if (cfg.layout) buildWall(s, cfg.layout, cfg.top); else hangWave(s);
  putBall(s);
  return s;
}

/** A run's boosts, put in before its first step (D-174): a power from the start, or one more ball held back. */
export function applyBoosts(s: GameState, boosts: readonly BoostKind[]): void {
  for (const b of boosts) {
    if (b === 'chance') s.spare++;
    else if (b === 'shield') s.net = 1;
    else if (b === 'slow') s.power.slow = POWER_STEPS.slow * 2;
    else if (b === 'double') s.power.double = POWER_STEPS.double;
  }
}

/** The paddle's width now (a gift may have widened it). */
export const paddleWidth = (s: GameState): number => s.cfg.paddle * (s.power.wide > 0 ? PADDLE.wide : 1);
export const multiplier = (s: GameState): number => Math.max(1, Math.min(5, s.combo));

/* ---------------- input: plain values the screen writes before a step ---------------- */

/** A finger or the mouse: the paddle's middle goes to `x` (in blocks from the field's left). Null lets go. */
export function aimAt(s: GameState, x: number | null): void { s.input.target = x; }
/** Keys or a stick: -1 left, 1 right, 0 still (a stick gives the values between). Holding a side lets go of a finger's place. */
export function hold(s: GameState, dir: number): void {
  s.input.dir = Math.max(-1, Math.min(1, dir));
  if (dir) s.input.target = null;
}
/** Serve the ball waiting on the paddle. */
export function serve(s: GameState): void { s.input.serve = true; }
/** Let the dandelions on the paddle go: now, or, with the ball far off, when it is next by the wall (nothing happens where none waits). */
export function blow(s: GameState): void { s.input.blow = true; }
/** The one button there is: it serves a ball that waits, and that press does nothing else; with none, it lets the dandelions go. */
export function act(s: GameState): void { if (s.balls.some((b) => b.stuck)) serve(s); else blow(s); }

/* ---------------- the dandelion ---------------- */

const middleX = (i: number): number => (i % GRID.cols) + 0.5;
const middleY = (i: number): number => GRID.top + (Math.floor(i / GRID.cols) + 0.5) * GRID.bh;
const AIMS = new Int16Array(MOST_SEEDS);
const AIM_WAY = new Float64Array(MOST_SEEDS);
/** The blocks that seeds from a place would go to, the nearest first, in `out`; how many. Nothing is made: the picture asks every frame. */
function reached(s: GameState, x: number, y: number, out: Int16Array): number {
  let n = 0;
  const r0 = Math.max(0, Math.floor((y - REACH - GRID.top) / GRID.bh));
  for (let r = r0; r < GRID.rows; r++) for (let c = 0; c < GRID.cols; c++) {
    const i = r * GRID.cols + c;
    const b = s.bricks[i];
    if (!b || b.kind === 'stone') continue;
    const d = Math.hypot(c + 0.5 - x, middleY(i) - y);
    if (d > REACH || (n === MOST_SEEDS && d >= AIM_WAY[n - 1]!)) continue;
    if (n < MOST_SEEDS) n++;
    let k = n - 1;
    for (; k > 0 && AIM_WAY[k - 1]! > d; k--) { out[k] = out[k - 1]!; AIM_WAY[k] = AIM_WAY[k - 1]!; }
    out[k] = i; AIM_WAY[k] = d;
  }
  return n;
}
/** The ball a dandelion would open at: the highest that flies and has a block in reach; with none, the highest. */
export function bloomBall(s: GameState): Ball | null {
  let best: Ball | null = null;
  let has = false;
  for (const b of s.balls) {
    if (b.stuck) continue;
    const near = reached(s, b.x, b.y, AIMS) > 0;
    if (!best || (near && !has) || (near === has && b.y < best.y)) { best = b; has = near; }
  }
  return best;
}
/** How many blocks a dandelion let go now would reach (a tap that would reach none is remembered). */
export function inReach(s: GameState): number {
  if (!s.bloom.n || s.bloom.openAt >= 0 || s.step - s.bloom.servedAt < AFTER_SERVE) return 0;
  const b = bloomBall(s);
  return b ? reached(s, b.x, b.y, AIMS) : 0;
}
/** Which blocks those are, in `out`. */
export function seedAims(s: GameState, out: Int16Array): number {
  const b = bloomBall(s);
  return b ? reached(s, b.x, b.y, out) : 0;
}

/** It opens at the ball: a seed to every block in reach, the nearest first; with two, one more from each to a block beside it. */
function open(s: GameState): void {
  const f = s.bloom;
  f.openAt = -1;
  const b = bloomBall(s);
  if (!b) { f.n = Math.min(MOST_BLOOMS, f.n + (f.big ? 2 : 1)); return; }
  const near: Array<{ i: number; d: number }> = [];
  s.bricks.forEach((q, i) => { if (q && q.kind !== 'stone') near.push({ i, d: Math.hypot(middleX(i) - b.x, middleY(i) - b.y) }); });
  near.sort((p, q) => p.d - q.d || p.i - q.i);
  // (the ball has flown on a little since the tap: the nearest three are always in reach)
  const first = near.filter((q, k) => q.d <= REACH || (k < 3 && q.d <= REACH + 0.8)).slice(0, MOST_SEEDS);
  const seeds: Array<{ i: number; x: number; y: number; fx: number; fy: number; from: number; to: number }> = first.map(({ i, d }) => ({ i, x: middleX(i), y: middleY(i), fx: b.x, fy: b.y, from: 0, to: SEED_STEPS + Math.round(d * SEED_WAY) }));
  if (f.big) {
    const taken = new Set(first.map((q) => q.i));
    for (const from of [...seeds]) {
      const next = near.filter((q) => !taken.has(q.i) && Math.hypot(middleX(q.i) - from.x, middleY(q.i) - from.y) <= REACH_ON)[0];
      if (!next) continue;
      taken.add(next.i);
      seeds.push({ i: next.i, x: middleX(next.i), y: middleY(next.i), fx: from.x, fy: from.y, from: from.to, to: from.to + SEED_STEPS + SEED_WAY });
    }
  }
  for (const q of seeds) f.seeds.push({ i: q.i, at: s.step + q.to });
  events.push({ type: 'open', x: b.x, y: b.y, big: f.big, seeds });
}

/** The dandelion's part of a step: a tap lets it go, it opens, its seeds land. */
function bloomStep(s: GameState, tapped: boolean): void {
  const f = s.bloom;
  const locked = !f.n || f.openAt >= 0 || s.step - f.servedAt < AFTER_SERVE;
  const n = locked ? 0 : inReach(s);
  let go = tapped && n > 0;
  // a tap with the ball far off is remembered until the ball is by the wall; another before that takes it back
  if (tapped && !locked && !go) { f.armed = !f.armed; f.nearAt = -1; events.push({ type: 'lean', on: f.armed }); }
  if (f.armed && n) {
    // (not at the first block that comes in reach: when no more are coming, or the moment is nearly over)
    if (f.nearAt < 0) f.nearAt = s.step;
    go ||= n >= MOST_SEEDS || n < f.had || s.step - f.nearAt >= NEAR_STEPS;
  } else if (!n) f.nearAt = -1;
  f.had = n;
  if (go) {
    f.armed = false;
    f.big = f.n >= 2;
    f.n = 0;
    f.openAt = s.step + BLOW_STEPS;
    events.push({ type: 'blow', big: f.big });
  }
  if (f.openAt >= 0 && s.step >= f.openAt) open(s);
  for (let k = f.seeds.length - 1; k >= 0; k--) {
    const q = f.seeds[k]!;
    if (s.step < q.at) continue;
    f.seeds.splice(k, 1);
    if (s.bricks[q.i]) hitBrick(s, q.i, null);
  }
}

/* ---------------- a step ---------------- */

const events: GameEvent[] = [];
const SEED = { seed: true } as const;

function setHeading(b: Ball, dx: number, dy: number): void {
  // never too flat: the ball always comes back down, or up
  if (Math.abs(dy) < MIN_RISE) {
    dy = (dy < 0 ? -1 : 1) * MIN_RISE;
    dx = (dx < 0 ? -1 : 1) * Math.sqrt(1 - MIN_RISE * MIN_RISE);
  }
  const len = Math.hypot(dx, dy) || 1;
  b.dx = dx / len;
  b.dy = dy / len;
}

/** A block hit by a ball, or by a dandelion's seed (`ball` null): a seed takes one layer, comet or not, and adds nothing to the ball's flight. */
function hitBrick(s: GameState, i: number, ball: Ball | null): void {
  const b = s.bricks[i]!;
  const x = (i % GRID.cols) + 0.5;
  const y = GRID.top + (Math.floor(i / GRID.cols) + 0.5) * GRID.bh;
  b.hitAt = s.step;
  if (b.kind === 'stone') {
    events.push({ type: 'brick', x, y, kind: 'stone', hue: b.hue, broke: false, points: 0, combo: s.combo });
    return;
  }
  s.quiet = 0;
  b.hp = ball && s.power.comet > 0 ? 0 : b.hp - 1;
  if (b.hp > 0) {
    events.push({ type: 'brick', x, y, kind: b.kind, hue: b.hue, broke: false, points: 0, combo: s.combo, ...(ball ? {} : SEED) });
    return;
  }
  s.bricks[i] = null;
  s.left--;
  s.broken++;
  if (ball) {
    s.combo++;
    if (s.combo > s.maxCombo) s.maxCombo = s.combo;
  }
  const points = POINTS[b.kind] * multiplier(s) * (s.power.double > 0 ? 2 : 1);
  s.score += points;
  if (b.kind === 'gift' && b.power) s.drops.push({ id: s.nextId++, kind: b.power, x, y, py: y });
  else if (b.kind === 'gold') s.drops.push({ id: s.nextId++, kind: 'coin', x, y, py: y });
  events.push({ type: 'brick', x, y, kind: b.kind, hue: b.hue, broke: true, points, combo: s.combo, ...(ball ? {} : SEED) });
  if (!ball) {
    // (so many blocks fewer, so the ball is quicker: a wall helped along is over sooner, and not much easier)
    for (const b of s.balls) if (!b.stuck) b.speed = Math.min(s.cfg.speed.max, b.speed + s.cfg.speed.gain * 0.5);
    return;
  }
  const f = s.bloom;
  if (s.cfg.bloom && f.n < MOST_BLOOMS && !f.done && ++f.grown >= s.cfg.bloom) { f.grown = 0; f.done = true; f.n++; events.push({ type: 'bloom', n: f.n }); }
  // a ball gains a little with every block, as with every touch of the paddle
  ball.speed = Math.min(s.cfg.speed.max, ball.speed + s.cfg.speed.gain * 0.25);
}

/** Whether the ball met a side of the field, or its top, on the last part of its way. */
let metSide = false;
let metTop = false;

/** Moves a ball `v` blocks on, off the field's sides and top and off the wall. Returns the block it met, or -1. */
function travel(s: GameState, b: Ball, v: number): number {
  b.x += b.dx * v;
  b.y += b.dy * v;
  metSide = metTop = false;

  // the field's sides and its top
  if (b.x < BALL_R) { b.x = BALL_R; if (b.dx < 0) { b.dx = -b.dx; metSide = true; } }
  else if (b.x > FIELD.w - BALL_R) { b.x = FIELD.w - BALL_R; if (b.dx > 0) { b.dx = -b.dx; metSide = true; } }
  if (b.y < BALL_R) { b.y = BALL_R; if (b.dy < 0) { b.dy = -b.dy; metTop = true; } }

  // the wall: the block the ball is deepest in, of the few places it can touch
  const c0 = Math.max(0, Math.floor(b.x - BALL_R));
  const c1 = Math.min(GRID.cols - 1, Math.floor(b.x + BALL_R));
  const r0 = Math.max(0, Math.floor((b.y - BALL_R - GRID.top) / GRID.bh));
  const r1 = Math.min(GRID.rows - 1, Math.floor((b.y + BALL_R - GRID.top) / GRID.bh));
  let hit = -1;
  let near = BALL_R * BALL_R;
  let nx = 0;
  let ny = 0;
  for (let r = r0; r <= r1; r++) {
    for (let c = c0; c <= c1; c++) {
      const i = r * GRID.cols + c;
      if (!s.bricks[i]) continue;
      const top = GRID.top + r * GRID.bh;
      const qx = Math.max(c, Math.min(c + GRID.bw, b.x));
      const qy = Math.max(top, Math.min(top + GRID.bh, b.y));
      const d = (b.x - qx) * (b.x - qx) + (b.y - qy) * (b.y - qy);
      if (d < near) { near = d; hit = i; nx = b.x - qx; ny = b.y - qy; }
    }
  }
  // (a comet flies on through what it breaks: only a stone turns it)
  if (hit < 0 || (s.power.comet > 0 && s.bricks[hit]!.kind !== 'stone')) return hit;
  const r = Math.floor(hit / GRID.cols);
  const c = hit % GRID.cols;
  const top = GRID.top + r * GRID.bh;
  if (nx === 0 && ny === 0) {
    // the ball's middle is inside the block (the wall came down on it): out the way it came
    ny = -b.dy;
  }
  if (Math.abs(nx) > Math.abs(ny)) {
    b.dx = (nx > 0 ? 1 : -1) * Math.abs(b.dx);
    b.x = nx > 0 ? c + GRID.bw + BALL_R : c - BALL_R;
  } else {
    b.dy = (ny > 0 ? 1 : -1) * Math.abs(b.dy);
    b.y = ny > 0 ? top + GRID.bh + BALL_R : top - BALL_R;
  }
  setHeading(b, b.dx, b.dy);
  return hit;
}

const SCOUT: Ball = { x: 0, y: 0, px: 0, py: 0, dx: 0, dy: -1, speed: 1, stuck: false };
/**
 * The angle that brings a ball leaving the paddle at `x` to a block that breaks soonest, off the sides, the top and the
 * stones where it must (a stone in the straight line to the last block sent every ball back). Null when none does.
 */
function wayToBlock(s: GameState, x: number): number | null {
  let best = Infinity;
  let angle: number | null = null;
  for (let k = 0; k <= LOOKS; k++) {
    // the middle angles first, so that of two ways as long the steeper one is taken
    const a = ((k & 1 ? -1 : 1) * Math.ceil(k / 2) * MAX_ANGLE) / (LOOKS / 2);
    if (Math.abs(a) < MIN_ANGLE / 2) continue;
    SCOUT.x = x;
    SCOUT.y = PADDLE.y - BALL_R;
    SCOUT.dx = Math.sin(a);
    SCOUT.dy = -Math.cos(a);
    for (let way = 0; way < LOOK_AHEAD && way < best - 0.5; way += 0.085) {
      const hit = travel(s, SCOUT, 0.085);
      if (hit >= 0 && s.bricks[hit]!.kind !== 'stone') { best = way; angle = a; break; }
      if (SCOUT.dy > 0 && SCOUT.y >= PADDLE.y - BALL_R) break;
    }
  }
  return angle;
}

/** On the kite's string a ball turns, up or down, towards the place over the paddle: the hand flies it. */
function steer(s: GameState, b: Ball, dt: number): void {
  const want = Math.max(-1, Math.min(1, (s.paddle.x - b.x) / KITE.reach)) * KITE.lean;
  const up = b.dy < 0;
  const dx = b.dx + (want - b.dx) * Math.min(1, KITE.turn * dt);
  setHeading(b, dx, (up ? -1 : 1) * Math.sqrt(Math.max(0, 1 - dx * dx)));
}

/** Moves one ball a part of a step. False when it has fallen out of the field. */
function moveBall(s: GameState, b: Ball, dt: number): boolean {
  if (s.power.kite > 0) steer(s, b, dt);
  const hit = travel(s, b, b.speed * (s.power.slow > 0 ? SLOW : 1) * dt);
  if (metSide) events.push({ type: 'wall', x: b.x < FIELD.w / 2 ? 0 : FIELD.w, y: b.y });
  if (metTop) events.push({ type: 'wall', x: b.x, y: 0 });
  if (hit >= 0) hitBrick(s, hit, b);
  // a ball that goes round and round between the stones and the field's top would never come down: after a long quiet
  // each bounce up there turns it a little, until it finds its way out
  if (s.quiet > QUIET_STEPS && (metTop || hit >= 0)) {
    const turn = (rand(s) < 0.5 ? -1 : 1) * (0.08 + 0.2 * rand(s));
    const up = b.dy < 0;
    setHeading(b, b.dx * Math.cos(turn) - b.dy * Math.sin(turn), b.dx * Math.sin(turn) + b.dy * Math.cos(turn));
    if (b.dy < 0 !== up) b.dy = -b.dy;
  }

  // the paddle: where the ball lands on it decides where it goes
  const half = s.paddle.w / 2;
  if (b.dy > 0 && b.y + BALL_R >= PADDLE.y && b.y - BALL_R < PADDLE.y + PADDLE.h && Math.abs(b.x - s.paddle.x) <= half + BALL_R) {
    const off = Math.max(-1, Math.min(1, (b.x - s.paddle.x) / half));
    let angle = off * MAX_ANGLE;
    if (Math.abs(angle) < MIN_ANGLE) angle = (b.dx < 0 ? -1 : 1) * MIN_ANGLE;
    if (s.quiet > (s.cfg.mode === 'adventure' && s.left <= LAST_FEW ? LAST_STEPS : QUIET_STEPS)) {
      const to = wayToBlock(s, b.x);
      if (to !== null) {
        angle = to;
        s.quiet = QUIET_STEPS / 2;
      }
    }
    b.y = PADDLE.y - BALL_R;
    b.speed = Math.min(s.cfg.speed.max, b.speed + s.cfg.speed.gain);
    setHeading(b, Math.sin(angle), -Math.cos(angle));
    s.combo = 0;
    // (the plant folds back by one step, not to nothing)
    s.bloom.grown = Math.max(0, s.bloom.grown - 1);
    s.bloom.done = false;
    events.push({ type: 'paddle', x: b.x, y: PADDLE.y });
  }

  // on the kite's string no ball is lost: the string draws up again the one that has gone by beside the paddle
  if (s.power.kite > 0 && b.dy > 0 && b.y + BALL_R > FIELD.h - 0.12) {
    b.y = FIELD.h - 0.12 - BALL_R;
    b.dy = -b.dy;
    s.combo = 0;
    events.push({ type: 'wall', x: b.x, y: FIELD.h });
  }

  // the net under the paddle saves one ball
  if (s.net > 0 && b.dy > 0 && b.y + BALL_R > FIELD.h - 0.12) {
    s.net--;
    b.y = FIELD.h - 0.12 - BALL_R;
    b.dy = -b.dy;
    events.push({ type: 'net', x: b.x });
  }
  return b.y - BALL_R <= FIELD.h;
}

/** The ball on the paddle leaves it, leaning a little to one side. */
function letGo(s: GameState, b: Ball): void {
  b.stuck = false;
  s.bloom.servedAt = s.step;
  // (a flight of its own: after a ball lost its first blocks grew nothing, where the flight before had closed a dandelion)
  s.bloom.done = false;
  const lean = (rand(s) < 0.5 ? -1 : 1) * (0.2 + rand(s) * 0.25);
  setHeading(b, Math.sin(lean), -Math.cos(lean));
  events.push({ type: 'serve' });
}

/** A coin that is the child's: its points, and its number where it was. */
function coin(s: GameState, x: number, y: number): void {
  const points = POINTS.coin * (s.power.double > 0 ? 2 : 1);
  s.score += points;
  s.coins++;
  events.push({ type: 'caught', kind: 'coin', x, y, points });
}

function takePower(s: GameState, kind: PowerKind): void {
  s.powerUpsUsed++;
  if (kind === 'wide') s.power.wide = POWER_STEPS.wide;
  // (never less than what is left: the shop's slow start is longer than a gift's)
  else if (kind === 'slow') s.power.slow = Math.max(s.power.slow, POWER_STEPS.slow);
  else if (kind === 'net') s.net = 1;
  else if (kind === 'comet') s.power.comet = POWER_STEPS.comet;
  else if (kind === 'kite') {
    s.power.kite = POWER_STEPS.kite;
    for (const b of s.balls) if (b.stuck) letGo(s, b);
  }
  else {
    // two more balls from each one flying, as far as the field holds (one still waiting on the paddle is served first)
    if (s.balls.every((b) => b.stuck)) for (const b of s.balls) letGo(s, b);
    const flying = s.balls.filter((b) => !b.stuck);
    for (const b of flying) {
      for (const turn of [-0.5, 0.5]) {
        if (s.balls.length >= MAX_BALLS) break;
        const cos = Math.cos(turn);
        const sin = Math.sin(turn);
        const n: Ball = { ...b, stuck: false };
        setHeading(n, b.dx * cos - b.dy * sin, b.dx * sin + b.dy * cos);
        s.balls.push(n);
      }
    }
  }
}

/**
 * Endless: the magpie. She flies across the open air between the wall and the paddle, and only where there is room.
 * A ball goes through her as through the air; the basket it touches lets a gift fall and a coin beside it. She is gone
 * without a word if nothing does.
 */
function visit(s: GameState): void {
  const g = s.guest;
  if (!g) {
    if (s.guestIn < 0 || --s.guestIn > 0) return;
    const foot = GRID.top + (lowestRow(s) + 1) * GRID.bh;
    if (foot > PADDLE.y - 4) { s.guestIn = 5 * 60; return; }
    const by = chanceOf(s, 2, s.guests++);
    const dir = rand(by) < 0.5 ? 1 : -1;
    const x = dir > 0 ? -1 : FIELD.w + 1;
    s.guest = { x, px: x, y: (Math.max(foot, 4) + PADDLE.y) / 2, dir, given: false };
    s.guestIn = Math.round((GUEST.every + rand(by) * GUEST.more) * 60);
    events.push({ type: 'guest', x: s.guest.x, y: s.guest.y, given: false });
    return;
  }
  g.px = g.x;
  g.x += g.dir * GUEST.speed * (g.given ? 2.2 : 1) * DT;
  if (g.x < -1.2 || g.x > FIELD.w + 1.2) { s.guest = null; return; }
  if (g.given || g.x < 0.6 || g.x > FIELD.w - 0.6) return;
  for (const b of s.balls) {
    if (b.stuck || Math.hypot(b.x - g.x, b.y - (g.y + 0.35)) > GUEST.r) continue;
    g.given = true;
    const kind = s.cfg.powers[randInt(chanceOf(s, 3, s.guests), s.cfg.powers.length)] ?? 'wide';
    for (const [k, off] of [[kind, -0.35], ['coin', 0.35]] as const) s.drops.push({ id: s.nextId++, kind: k, x: g.x + off, y: g.y + 0.5, py: g.y + 0.5 });
    events.push({ type: 'guest', x: g.x, y: g.y + 0.35, given: true });
    return;
  }
}

/** The wall comes down a row. True when a block has reached the paddle's side. */
function sink(s: GameState): boolean {
  for (let i = s.bricks.length - 1; i >= GRID.cols; i--) s.bricks[i] = s.bricks[i - GRID.cols]!;
  for (let i = 0; i < GRID.cols; i++) s.bricks[i] = null;
  for (const q of s.bloom.seeds) q.i += GRID.cols;
  s.sunkAt = s.step;
  for (let i = DANGER_ROW * GRID.cols; i < s.bricks.length; i++) if (s.bricks[i] && s.bricks[i]!.kind !== 'stone') return true;
  return false;
}
/** The wall goes back up, by `LIFT_ROWS` or as far as there is room. */
function lift(s: GameState): void {
  let first = 0;
  while (first < GRID.rows && s.bricks.slice(first * GRID.cols, (first + 1) * GRID.cols).every((b) => !b)) first++;
  const by = Math.min(LIFT_ROWS, first) * GRID.cols;
  for (let i = 0; i < s.bricks.length; i++) s.bricks[i] = i + by < s.bricks.length ? s.bricks[i + by]! : null;
  for (const q of s.bloom.seeds) q.i -= by;
  s.sunkAt = -1000;
}
/** The lowest row a breakable block hangs in (-1: none). */
export function lowestRow(s: GameState): number {
  for (let i = s.bricks.length - 1; i >= 0; i--) if (s.bricks[i] && s.bricks[i]!.kind !== 'stone') return Math.floor(i / GRID.cols);
  return -1;
}

/** One step of 1/60 s. Returns what happened (the same array each time: read it before the next step). */
export function tick(s: GameState): readonly GameEvent[] {
  events.length = 0;
  if (s.status !== 'playing') return events;
  s.step++;
  s.timeMs += STEP_MS;

  // the powers run down
  if (s.power.wide > 0) s.power.wide--;
  if (s.power.slow > 0) s.power.slow--;
  if (s.power.double > 0) s.power.double--;
  if (s.power.comet > 0) s.power.comet--;
  if (s.power.kite > 0) s.power.kite--;

  // the paddle: to the finger's place at once (a child's hand is the paddle), or along at a steady pace under a key
  const p = s.paddle;
  p.px = p.x;
  p.w = paddleWidth(s);
  if (s.input.target !== null) p.x = s.input.target;
  else if (s.input.dir) p.x += s.input.dir * PADDLE.speed * DT;
  p.x = Math.max(p.w / 2, Math.min(FIELD.w - p.w / 2, p.x));

  // the balls
  for (let i = s.balls.length - 1; i >= 0; i--) {
    const b = s.balls[i]!;
    b.px = b.x;
    b.py = b.y;
    if (b.stuck) {
      // (from where the paddle was: drawn between two steps, the ball stays on it)
      b.px = p.px;
      b.x = p.x;
      b.y = PADDLE.y - BALL_R;
      if (--s.serveIn <= 0 || s.input.serve) letGo(s, b);
      continue;
    }
    // two half steps: the ball never moves further than it is wide between two looks at the wall
    if (!(moveBall(s, b, DT / 2) && moveBall(s, b, DT / 2))) s.balls.splice(i, 1);
  }
  bloomStep(s, s.input.blow);
  s.input.serve = s.input.blow = false;
  s.quiet++;
  visit(s);

  // what falls: caught by the paddle, or gone
  for (let i = s.drops.length - 1; i >= 0; i--) {
    const d = s.drops[i]!;
    d.py = d.y;
    d.y += DROP_SPEED * DT;
    if (d.y + 0.3 >= PADDLE.y && d.y - 0.3 <= PADDLE.y + PADDLE.h && Math.abs(d.x - p.x) <= p.w / 2 + 0.35) {
      s.drops.splice(i, 1);
      if (d.kind === 'coin') coin(s, d.x, PADDLE.y);
      else { takePower(s, d.kind); events.push({ type: 'caught', kind: d.kind, x: d.x, y: PADDLE.y, points: 0 }); }
    } else if (d.y > FIELD.h + 0.6) s.drops.splice(i, 1);
  }

  // the wall is down
  if (s.left === 0) {
    // the coins still in the air are the child's too; a gift goes on falling into the next wall
    for (const d of s.drops) if (d.kind === 'coin') coin(s, d.x, d.y);
    s.drops = s.drops.filter((d) => d.kind !== 'coin');
    if (s.cfg.mode === 'adventure') {
      const bonus = POINTS.life * s.lives;
      s.score += bonus;
      s.status = 'won';
      events.push({ type: 'won', bonus });
      return events;
    }
    const bonus = POINTS.wave * s.wave;
    s.score += bonus;
    s.wave++;
    const life = s.wave % 3 === 1 && s.lives < MAX_LIVES;
    if (life) s.lives++;
    hangWave(s);
    putBall(s);
    // a feast: a golden wall, a wide paddle and the net under it, so there is nothing to lose there
    const feast = isFeast(s.wave);
    if (feast) { s.power.wide = Math.max(s.power.wide, FEAST_WIDE); s.net = 1; }
    s.sinkIn = Math.round(s.cfg.sinkSec * 60);
    s.quiet = 0;
    events.push({ type: 'wave', wave: s.wave, bonus, life, feast });
    return events;
  }

  // every ball is gone
  if (s.balls.length === 0) {
    s.dropped++;
    const spare = s.spare > 0;
    if (spare) s.spare--; else s.lives--;
    events.push({ type: 'dropped', left: s.lives, spare });
    if (s.lives <= 0) {
      s.status = 'lost';
      s.cause = 'balls';
      events.push({ type: 'lost', cause: 'balls' });
      return events;
    }
    putBall(s);
  }

  // the wall comes down
  if (s.cfg.sinkSec > 0 && --s.sinkIn <= 0) {
    s.sinkIn = Math.round(s.cfg.sinkSec * 60);
    const reached = sink(s);
    events.push({ type: 'sink', danger: reached || lowestRow(s) >= DANGER_ROW - 3 });
    if (reached && s.spare > 0) {
      // one more chance: the wall goes back up, as far as there is room over it
      s.spare--;
      lift(s);
      events.push({ type: 'lifted' });
    } else if (reached) {
      s.status = 'lost';
      s.cause = 'wall';
      events.push({ type: 'lost', cause: 'wall' });
    }
  }
  return events;
}
