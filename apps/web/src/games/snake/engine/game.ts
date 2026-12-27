import { spawnBody } from './config';
import { rand, randInt, type HasRng } from '../../kit/rng';
import type { BoostKind } from '../../kit/types';
import {
  DX, DY, TIMED_POWERS, opposite,
  type CrashCause, type Dir, type GameConfig, type GameState, type Item, type ItemKind, type Patroller, type PowerKind,
  type SnakeEvent, type TimedPower,
} from './types';

/**
 * The simulation: a fixed-step, deterministic Snake. `tick` advances one cell (the loop calls it every `state.stepMs`
 * of play) and returns what happened as events, for the renderer, the sound and the HUD. Same config, seed and inputs
 * give the same run. `tick` mutates the state in place (no allocations beyond the events of the tick).
 */

export const POWER_MS: Record<TimedPower, number> = { slow: 6000, ghost: 5000, magnet: 8000, shield: 15000, double: 8000, ring: 12000 };
/** A ring closed is worth so much for every cell inside it, up to so many cells. */
export const RING = { points: 10, most: 30 } as const;
/** The apples' dance in a long run: after how many bites the first and each next one, how many dance, for how long, and a step every so many of the snake's. */
export const DANCE = { first: 12, every: 20, apples: 5, ms: 12000, step: 3, slow: 1.35, after: 1500 } as const;
export const COMBO_MS = 2500;
export const MAX_MULTIPLIER = 5;
export const GOLDEN_MS = 6000;
export const POWER_ITEM_MS = 9000;
export const POISON_MOVE_MS = 9000;
export const SLOW_FACTOR = 1.6;
export const MAGNET_RADIUS = 5;
export const POINTS = { apple: 10, golden: 50, gem: 25, poison: 20 } as const;
export const GROWTH = { apple: 1, golden: 3 } as const;
export const POISON_CUT = 2;
export const SHRINK_CUT = 3;
export const MIN_LENGTH = 2;
const NEVER = Number.MAX_SAFE_INTEGER;

export function createGame(cfg: GameConfig): GameState {
  const s: GameState = {
    cfg,
    status: 'playing',
    cause: null,
    crashCell: -1,
    crashX: 0,
    crashY: 0,
    snake: spawnBody(cfg),
    dir: cfg.dir,
    moved: cfg.dir,
    queue: [],
    pendingGrowth: 0,
    items: [],
    nextId: 1,
    laid: {},
    patrollers: cfg.patrollers.map((p): Patroller => ({
      cells: p.cells, i: 0, step: 1, every: p.every, loop: p.loop, wait: 0, cell: p.cells[0]!, prevCell: p.cells[0]!,
    })),
    rng: cfg.seed | 0,
    tick: 0,
    timeMs: 0,
    stepMs: cfg.speed.startMs,
    score: 0,
    foodEaten: 0,
    gemsTotal: cfg.gems.length + cfg.gemTrail.length,
    gemsTaken: 0,
    trailNext: 0,
    maxLength: cfg.startLength,
    hurt: 0,
    powerUpsUsed: 0, powersDue: [],
    combo: 0,
    maxCombo: 0,
    comboUntilMs: 0,
    power: { slow: 0, ghost: 0, magnet: 0, shield: 0, double: 0, ring: 0 },
    powerFrom: { slow: 0, ghost: 0, magnet: 0, shield: 0, double: 0, ring: 0 },
    graceUsed: false,
    spare: 0,
    held: false,
    restUntilMs: 0,
    nextPowerMs: cfg.powerUps.length ? Math.round(cfg.powerEveryMs * 0.6) : NEVER,
    trail: [], dance: null, freeUntilMs: 0, nextDance: cfg.mode === 'endless' ? DANCE.first : NEVER,
  };
  for (const g of cfg.gems) s.items.push({ id: s.nextId++, kind: 'gem', cell: g, bornMs: 0, expiresMs: 0 });
  const sink: SnakeEvent[] = [];
  showNextTrailGem(s, sink);
  for (let i = 0; i < cfg.apples; i++) spawnItem(s, 'apple', sink);
  for (let i = 0; i < cfg.poison; i++) spawnItem(s, 'poison', sink);
  s.stepMs = computeStepMs(s);
  return s;
}

/** How long the snake waits for a turn after a hit that a shield or one more chance took (D-206). */
export const REST_MS = 3000;
/** How long the snake is a ghost after a forgiven hit that left it no way to turn, in ms. */
const SLIP_MS = 1500;

/** The boosts the Snake sells for an endless run (D-174): power-ups of its own from the start, and one more chance. */
export const BOOSTS: readonly BoostKind[] = ['shield', 'magnet', 'double', 'chance'];

/**
 * A run's boosts, put in before its first step (D-174): a power-up runs from the start for its usual time, as if it had
 * been picked up on the starting line (it is not counted as picked up); one more chance forgives the first crash, as a shield would. Nothing
 * else of the run changes: the same course for the same seed.
 */
export function applyBoosts(s: GameState, boosts: readonly BoostKind[]): void {
  for (const b of boosts) {
    if (b === 'chance') s.spare++;
    else if (b === 'slow' || b === 'magnet' || b === 'shield' || b === 'double') {
      s.power[b] = s.timeMs + POWER_MS[b];
      s.powerFrom[b] = s.timeMs;
    }
  }
}

/**
 * The way the body goes, which a turn must not run back along. A snake held still by what it turned into faces that
 * hit, but its neck still lies behind its last step: from a wall above it, down is the way out, not a turn on itself.
 */
export const heading = (s: GameState): Dir => (s.held ? s.moved : s.dir);

/**
 * Buffers a turn (at most two ahead). A turn back on itself or a repeat of the last buffered direction is ignored.
 * Returns whether it was taken.
 */
export function queueTurn(s: GameState, d: Dir): boolean {
  if (s.status !== 'playing') return false;
  const q = s.queue;
  // the heading a queued turn starts from: the turn before it, or the way the snake is going
  const before = (i: number): Dir => (i > 0 ? q[i - 1]! : heading(s));
  const last = q.length ? q[q.length - 1]! : s.dir;
  if (d === last) return false;
  if (q.length < 2 && d !== opposite(q.length ? last : heading(s))) { q.push(d); return true; }
  // the newest wish is never just lost (D-132): a change of mind before the turn has happened (up, then down), or a
  // third turn while two wait, takes the last place in the queue when it is a real turn from the heading before it
  if (q.length) {
    const from = before(q.length - 1);
    if (d !== from && d !== opposite(from)) { q[q.length - 1] = d; return true; }
  }
  return false;
}

/** Ms per cell now: faster as the snake grows, slower under slow-mo. */
export function computeStepMs(s: GameState): number {
  const { startMs, minMs, perLenMs } = s.cfg.speed;
  const grown = Math.max(0, s.snake.length - s.cfg.startLength);
  const base = Math.max(minMs, startMs - perLenMs * grown);
  // (while the apples dance the snake takes its time too, unless it is slower still)
  return Math.round(base * (s.power.slow ? SLOW_FACTOR : s.dance ? DANCE.slow : 1));
}

export interface Target { cell: number; edge: boolean; via: 'move' | 'wrap' | 'portal'; portalFrom: number }

/** Where a step from `cell` towards `dir` lands: off the edge (`edge`), round it (wrap or ghost), or out of a portal. */
export function nextCell(cfg: GameConfig, cell: number, dir: Dir, ghost: boolean): Target {
  let x = (cell % cfg.w) + DX[dir]!;
  let y = Math.floor(cell / cfg.w) + DY[dir]!;
  let via: Target['via'] = 'move';
  if (x < 0 || y < 0 || x >= cfg.w || y >= cfg.h) {
    if (!cfg.wrap && !ghost) return { cell: -1, edge: true, via, portalFrom: -1 };
    x = (x + cfg.w) % cfg.w;
    y = (y + cfg.h) % cfg.h;
    via = 'wrap';
  }
  const c = y * cfg.w + x;
  const twin = cfg.portal[c]!;
  if (twin >= 0) return { cell: twin, edge: false, via: 'portal', portalFrom: c };
  return { cell: c, edge: false, via, portalFrom: -1 };
}

/** Whether the body (head excluded) covers `cell`; the tail counts only if it stays (growing). */
export function bodyCovers(s: GameState, cell: number): boolean {
  const n = s.snake.length;
  const last = s.pendingGrowth > 0 ? n : n - 1;
  for (let i = 1; i < last; i++) if (s.snake[i] === cell) return true;
  return false;
}

const patrollerAt = (s: GameState, cell: number) => s.patrollers.some((p) => p.cell === cell);

/** Whether the snake may go across itself now: under the ring's power, and while the apples dance and a moment after. */
export const crossing = (s: GameState): boolean => s.power.ring > 0 || s.timeMs < s.freeUntilMs;

/** What a step onto `t` would hit, or null. Ghosts pass through everything. */
function hazardOf(s: GameState, t: Target): CrashCause | null {
  if (s.power.ghost) return null;
  if (t.edge) return 'wall';
  if (s.cfg.walls[t.cell]) return 'wall';
  if (!crossing(s) && bodyCovers(s, t.cell)) return 'self';
  if (patrollerAt(s, t.cell)) return 'hazard';
  return null;
}

/** Whether the head sits where it could not if it were solid (ghost lingers until it is out). */
function headInSolid(s: GameState): boolean {
  const head = s.snake[0]!;
  if (s.cfg.walls[head] || patrollerAt(s, head)) return true;
  for (let i = 1; i < s.snake.length; i++) if (s.snake[i] === head) return true;
  return false;
}

export function tick(s: GameState): SnakeEvent[] {
  const ev: SnakeEvent[] = [];
  if (s.status !== 'playing') return ev;
  const t = s.timeMs;

  // power-ups running out (a ghost inside a wall or its own body stays a ghost until it is out)
  for (const p of TIMED_POWERS) {
    if (!s.power[p] || s.power[p] > t) continue;
    if (p === 'ghost' && headInSolid(s)) { s.power.ghost = t + s.stepMs; continue; }
    // (nor does the ring's end leave it lying across itself)
    if (p === 'ring' && s.snake.indexOf(s.snake[0]!, 1) > 0) { s.power.ring = t + s.stepMs; continue; }
    s.power[p] = 0;
    if (p === 'ring') s.trail = [];
    ev.push({ type: 'powerEnd', power: p });
  }
  if (s.combo && t > s.comboUntilMs) { s.combo = 0; ev.push({ type: 'comboEnd' }); }

  // items that time out: golden apples and power-ups go, poison moves elsewhere
  const wish = s.queue[0] ?? s.dir;
  const ahead = nextCell(s.cfg, s.snake[0]!, wish === opposite(heading(s)) ? s.dir : wish, s.power.ghost > 0).cell;
  for (let i = s.items.length - 1; i >= 0; i--) {
    const it = s.items[i]!;
    // (a treat the head is about to take is not whisked away from under its nose; poison is, and gladly)
    if (!it.expiresMs || it.expiresMs > t || (it.cell === ahead && it.kind !== 'poison')) continue;
    s.items.splice(i, 1);
    ev.push({ type: 'expire', item: it });
    if (it.kind === 'poison') spawnItem(s, 'poison', ev);
    if (it.kind === 'power') s.nextPowerMs = t + nextPowerGap(s);
  }

  for (const p of s.patrollers) movePatroller(s, p);
  danceOn(s, ev);
  // (nor does it end while the snake lies across itself)
  if (s.dance) s.freeUntilMs = s.timeMs + DANCE.after;
  else if (s.freeUntilMs > s.timeMs && s.freeUntilMs - s.timeMs <= s.stepMs && s.snake.indexOf(s.snake[0]!, 1) > 0) s.freeUntilMs += s.stepMs;

  const turn = s.queue.shift();
  if (turn !== undefined && turn !== opposite(heading(s))) s.dir = turn;

  const head = s.snake[0]!;
  const target = nextCell(s.cfg, head, s.dir, s.power.ghost > 0);
  const cause = hazardOf(s, target);
  if (cause) {
    if (t < s.restUntilMs) {
      // after a hit that was forgiven the snake waits for a turn: it still faces what it hit
      s.held = true;
    } else if (!s.graceUsed) {
      // a late turn is forgiven: hold still one tick before the crash
      s.graceUsed = true;
      s.held = true;
      ev.push({ type: 'grace' });
    } else if (s.power.shield || s.spare > 0) {
      // the shield takes the hit first; one more chance (D-174) is kept for a hit with no shield on
      const spare = !s.power.shield;
      if (spare) s.spare--; else s.power.shield = 0;
      s.hurt++;
      s.graceUsed = false;
      s.held = true;
      s.restUntilMs = t + REST_MS;
      // with nowhere to turn to, being let off would only put the end off: it slips through as a ghost
      if (([0, 1, 2, 3] as Dir[]).every((d) => d === opposite(heading(s)) || hazardOf(s, nextCell(s.cfg, head, d, false)))) { s.power.ghost = t + SLIP_MS; s.powerFrom.ghost = t; }
      ev.push({ type: 'shieldBreak', cell: target.edge ? head : target.cell, ...(spare ? { spare } : {}) });
    } else {
      s.status = 'lost';
      s.cause = cause;
      s.crashCell = target.edge ? -1 : target.cell;
      s.crashX = (head % s.cfg.w) + DX[s.dir]!;
      s.crashY = Math.floor(head / s.cfg.w) + DY[s.dir]!;
      ev.push({ type: 'crash', cause, cell: s.crashCell }, { type: 'lose', cause });
      return ev;
    }
    return advance(s, ev);
  }

  s.snake.unshift(target.cell);
  if (s.pendingGrowth > 0) s.pendingGrowth--;
  else s.snake.pop();
  s.graceUsed = false;
  s.held = false;
  s.moved = s.dir;
  if (target.via === 'portal') ev.push({ type: 'portal', from: target.portalFrom, to: target.cell });
  else if (target.via === 'wrap') ev.push({ type: 'wrap' });

  const bite = s.items.findIndex((it) => it.cell === target.cell);
  if (bite >= 0) eat(s, bite, ev);
  if (s.power.magnet) pull(s, ev);
  if (s.power.ring) draw(s, target.via === 'move', ev);

  if (s.cfg.powerUps.length && t >= s.nextPowerMs && !s.items.some((it) => it.kind === 'power')) {
    const kind = nextPower(s);
    if (spawnItem(s, 'power', ev, kind)) s.nextPowerMs = NEVER;
  }
  return advance(s, ev);
}

/** Ends the tick: the clock, the length record, the goal and the time limit, the next step's length. */
function advance(s: GameState, ev: SnakeEvent[]): SnakeEvent[] {
  s.timeMs += s.stepMs;
  // under slow-motion the next apple is as many cells away as ever and longer on its way: the combo waits for it
  if (s.power.slow && s.combo) s.comboUntilMs += s.stepMs * (1 - 1 / SLOW_FACTOR);
  s.tick++;
  if (s.snake.length > s.maxLength) s.maxLength = s.snake.length;
  if (goalMet(s)) {
    s.status = 'won';
    // (the goal counts the length still to grow, so the win card does too: a goal of 10 reached is a length of 10)
    s.maxLength = Math.max(s.maxLength, s.snake.length + s.pendingGrowth);
    ev.push({ type: 'win' });
  } else if (s.cfg.timeLimitMs && s.timeMs >= s.cfg.timeLimitMs) {
    s.status = 'lost';
    s.cause = 'time';
    ev.push({ type: 'lose', cause: 'time' });
  }
  s.stepMs = computeStepMs(s);
  return ev;
}

export function goalMet(s: GameState): boolean {
  const g = s.cfg.goal;
  if (!g) return false;
  switch (g.kind) {
    case 'eat': return s.foodEaten >= g.count;
    case 'length': return s.snake.length + s.pendingGrowth >= g.length;
    case 'gems': return s.gemsTaken >= s.gemsTotal;
    case 'score': return s.score >= g.score;
  }
}

function multiplierFor(s: GameState): number {
  s.combo = s.combo > 0 ? s.combo + 1 : 1;
  s.maxCombo = Math.max(s.maxCombo, s.combo);
  s.comboUntilMs = s.timeMs + COMBO_MS;
  return Math.min(MAX_MULTIPLIER, s.combo);
}

const doubled = (s: GameState, points: number) => (s.power.double ? points * 2 : points);

function eat(s: GameState, index: number, ev: SnakeEvent[]) {
  const it = s.items[index]!;
  s.items.splice(index, 1);
  const t = s.timeMs;
  switch (it.kind) {
    case 'apple':
    case 'golden': {
      const m = multiplierFor(s);
      const points = doubled(s, POINTS[it.kind] * m);
      s.score += points;
      s.foodEaten++;
      if (!it.dance) s.pendingGrowth += GROWTH[it.kind];
      ev.push({ type: 'eat', item: it.kind, cell: it.cell, points, multiplier: m });
      if (it.kind === 'apple' && !it.dance) {
        spawnItem(s, 'apple', ev);
        if (s.cfg.goldenChance && !s.items.some((o) => o.kind === 'golden') && rand(chanceOf(s, 1, s.foodEaten)) < s.cfg.goldenChance) spawnItem(s, 'golden', ev);
      }
      break;
    }
    case 'gem': {
      const m = multiplierFor(s);
      const points = doubled(s, POINTS.gem * m);
      s.score += points;
      s.gemsTaken++;
      ev.push({ type: 'eat', item: 'gem', cell: it.cell, points, multiplier: m });
      if (it.seq) showNextTrailGem(s, ev);
      break;
    }
    case 'poison': {
      const cut = cutTail(s, POISON_CUT);
      const points = Math.min(s.score, POINTS.poison);
      s.score -= points;
      s.hurt++;
      if (s.combo) { s.combo = 0; ev.push({ type: 'comboEnd' }); }
      ev.push({ type: 'poison', cell: it.cell, points: -points, cut });
      spawnItem(s, 'poison', ev);
      break;
    }
    case 'power': {
      const p = it.power!;
      s.powerUpsUsed++;
      s.nextPowerMs = t + nextPowerGap(s);
      ev.push({ type: 'power', power: p, cell: it.cell });
      if (p === 'shrink') ev.push({ type: 'shrink', cut: cutTail(s, SHRINK_CUT) });
      else {
        s.power[p] = t + POWER_MS[p];
        s.powerFrom[p] = t;
        if (p === 'ring') s.trail = [];
      }
      break;
    }
  }
}

/** The ring's line: the head's new cell goes on it, and where it meets itself again the ring is closed. */
function draw(s: GameState, on: boolean, ev: SnakeEvent[]) {
  const head = s.snake[0]!;
  // (a jump, through a portal or round the edge, begins it anew)
  if (!on) s.trail = [];
  const from = s.trail.indexOf(head);
  if (from < 0) { s.trail.push(head); return; }
  const loop = s.trail.slice(from);
  const cells = inside(s.cfg, loop);
  s.trail = s.trail.slice(0, from + 1);
  if (!cells.length) return;
  s.trail = [head];
  const points = doubled(s, RING.points * Math.min(RING.most, cells.length));
  s.score += points;
  ev.push({ type: 'ring', loop, cells, points });
  // everything in it is the snake's; the poison is not, and goes elsewhere
  for (const it of s.items.filter((o) => cells.includes(o.cell))) {
    const i = s.items.indexOf(it);
    if (it.kind !== 'poison') { eat(s, i, ev); continue; }
    s.items.splice(i, 1);
    ev.push({ type: 'expire', item: it });
    spawnItem(s, 'poison', ev);
  }
}

/** The floor inside a closed line: what cannot be reached from the edge without crossing it. */
export function inside(cfg: GameConfig, loop: readonly number[]): number[] {
  const { w, h, walls } = cfg;
  // a border of one cell round the board, to come in from
  const W = w + 2;
  const seen = new Uint8Array(W * (h + 2));
  for (const c of loop) seen[(Math.floor(c / w) + 1) * W + (c % w) + 1] = 1;
  const stack = [0];
  seen[0] = 1;
  while (stack.length) {
    const c = stack.pop()!;
    const x = c % W;
    for (const [d, ok] of [[1, x < W - 1], [-1, x > 0], [W, true], [-W, true]] as const) {
      const n = c + d;
      if (ok && n >= 0 && n < seen.length && !seen[n]) { seen[n] = 1; stack.push(n); }
    }
  }
  const cells: number[] = [];
  for (let c = 0; c < w * h; c++) if (!walls[c] && !seen[(Math.floor(c / w) + 1) * W + (c % w) + 1]) cells.push(c);
  return cells;
}

/** The apples' dance: it begins on a free square of four by four away from the head, goes round, and ends by itself. */
function danceOn(s: GameState, ev: SnakeEvent[]) {
  const { w, h, walls, portal } = s.cfg;
  if (s.dance) {
    const { cells } = s.dance;
    // (one the magnet drew off the square has left the round: it does not fly back to its corner)
    const all = s.items.filter((it) => it.dance && cells.includes(it.cell));
    if (!all.length || s.timeMs >= s.dance.until) { s.dance = null; return; }
    if (s.tick % DANCE.step) return;
    const to = all.map((it) => cells[(cells.indexOf(it.cell) + 1) % cells.length]!);
    // (they wait while the snake, or anything else, is in their way)
    if (to.some((c) => c < 0 || s.snake.includes(c) || s.items.some((o) => !o.dance && o.cell === c))) return;
    all.forEach((it, i) => { it.cell = to[i]!; });
    return;
  }
  if (s.foodEaten < s.nextDance) return;
  const head = s.snake[0]!;
  const by = chanceOf(s, 2, s.nextDance);
  for (let tries = 0; tries < 12; tries++) {
    const x0 = 1 + randInt(by, w - 5);
    const y0 = 1 + randInt(by, h - 5);
    if (Math.abs(x0 + 1.5 - (head % w)) + Math.abs(y0 + 1.5 - Math.floor(head / w)) < 6) continue;
    const at = (x: number, y: number) => (y0 + y) * w + x0 + x;
    const cells = [at(0, 0), at(1, 0), at(2, 0), at(3, 0), at(3, 1), at(3, 2), at(3, 3), at(2, 3), at(1, 3), at(0, 3), at(0, 2), at(0, 1)];
    if (cells.some((c) => walls[c] || portal[c]! >= 0 || s.snake.includes(c) || s.items.some((it) => it.cell === c))) continue;
    s.dance = { cells, until: s.timeMs + DANCE.ms };
    s.nextDance = s.foodEaten + DANCE.every;
    for (let i = 0; i < DANCE.apples; i++) {
      const item: Item = { id: s.nextId++, kind: 'apple', cell: cells[i * 2]!, bornMs: s.timeMs, expiresMs: s.dance.until, dance: true };
      s.items.push(item);
      ev.push({ type: 'spawn', item });
    }
    ev.push({ type: 'dance', cells });
    return;
  }
}

/** The next power-up: each kind the run has comes once before any comes again (left to chance, a road with a shield and a magnet showed four magnets). */
function nextPower(s: GameState): PowerKind {
  if (!s.powersDue.length) s.powersDue = [...s.cfg.powerUps];
  return s.powersDue.splice(randInt(chanceOf(s, 3, s.laid.power ?? 0), s.powersDue.length), 1)[0]!;
}

/** Puts the trail's next gem on the board (its cell is reserved, so nothing else can be there). */
function showNextTrailGem(s: GameState, ev: SnakeEvent[]) {
  const cell = s.cfg.gemTrail[s.trailNext];
  if (cell === undefined) return;
  s.trailNext++;
  const item: Item = { id: s.nextId++, kind: 'gem', cell, bornMs: s.timeMs, expiresMs: 0, seq: s.trailNext };
  s.items.push(item);
  ev.push({ type: 'spawn', item });
}

function cutTail(s: GameState, n: number): number {
  const cut = Math.max(0, Math.min(n, s.snake.length - MIN_LENGTH));
  s.snake.length -= cut;
  return cut;
}

const nextPowerGap = (s: GameState) => Math.round(s.cfg.powerEveryMs * (0.8 + rand(chanceOf(s, 4, s.laid.power ?? 0)) * 0.4));

/** The magnet: apples within reach slide one cell towards the head each tick; one next to the head is swallowed. */
function pull(s: GameState, ev: SnakeEvent[]) {
  const { w, walls, portal } = s.cfg;
  const head = s.snake[0]!;
  const hx = head % w;
  const hy = Math.floor(head / w);
  for (let i = s.items.length - 1; i >= 0; i--) {
    const it = s.items[i];
    if (!it || (it.kind !== 'apple' && it.kind !== 'golden')) continue;
    const x = it.cell % w;
    const y = Math.floor(it.cell / w);
    const dx = hx - x;
    const dy = hy - y;
    const dist = Math.abs(dx) + Math.abs(dy);
    if (dist > MAGNET_RADIUS || dist === 0) continue;
    if (dist === 1) { eat(s, i, ev); continue; }
    const steps: Array<[number, number]> = Math.abs(dx) >= Math.abs(dy)
      ? [[Math.sign(dx), 0], [0, Math.sign(dy)]]
      : [[0, Math.sign(dy)], [Math.sign(dx), 0]];
    for (const [sx, sy] of steps) {
      if (!sx && !sy) continue;
      const c = (y + sy) * w + (x + sx);
      if (walls[c] || portal[c]! >= 0 || s.snake.includes(c) || s.items.some((o) => o.cell === c)) continue;
      it.cell = c;
      if (Math.abs(hx - x - sx) + Math.abs(hy - y - sy) === 1) eat(s, i, ev);
      break;
    }
  }
}

function movePatroller(s: GameState, p: Patroller) {
  p.prevCell = p.cell;
  if (++p.wait < p.every) return;
  p.wait = 0;
  const n = p.cells.length;
  if (n < 2) return;
  const along = (step: 1 | -1): number => {
    let j = p.i + step;
    if (p.loop) j = (j + n) % n;
    else if (j < 0 || j >= n) return -1;
    return j;
  };
  // it turns back at the end of its path, and when the snake's body is in the way
  for (const step of [p.step, -p.step as 1 | -1]) {
    const j = along(step);
    if (j < 0) continue;
    if (s.snake.includes(p.cells[j]!) && !s.power.ghost) continue;
    p.step = step;
    p.i = j;
    p.cell = p.cells[j]!;
    return;
  }
}

/**
 * A random free cell for a new item: off walls, portals, patrol paths, the snake and other items; not on or next to
 * the head; and not in a dead-end pocket when there is a choice. -1 if the board is full. `by`: whose chance it is.
 */
export function freeCell(s: GameState, by: HasRng = s): number {
  const { w, h, walls, portal, noSpawn, wrap } = s.cfg;
  const n = w * h;
  const head = s.snake[0]!;
  const hx = head % w;
  const hy = Math.floor(head / w);
  const taken = (c: number) => s.snake.includes(c) || s.items.some((it) => it.cell === c);
  const ok = (c: number, strict: boolean) => {
    if (walls[c] || portal[c]! >= 0 || noSpawn[c] || taken(c)) return false;
    const x = c % w;
    const y = Math.floor(c / w);
    if (Math.abs(x - hx) <= 1 && Math.abs(y - hy) <= 1) return false;
    if (!strict) return true;
    let blocked = 0;
    for (let d = 0; d < 4; d++) {
      const nx = x + DX[d]!;
      const ny = y + DY[d]!;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) { if (!wrap) blocked++; } else if (walls[ny * w + nx]) blocked++;
    }
    return blocked < 3;
  };
  for (let i = 0; i < 48; i++) {
    const c = randInt(by, n);
    if (ok(c, true)) return c;
  }
  const start = randInt(by, n);
  for (const strict of [true, false]) for (let i = 0; i < n; i++) {
    const c = (start + i) % n;
    if (ok(c, strict)) return c;
  }
  return -1;
}

/**
 * Whose chance decides: the run's own, or on a course two share that of the `nth` thing of its sort (`what`), which is
 * the same on both sides whatever either child has done before.
 */
const chanceOf = (s: GameState, what: number, nth: number): HasRng =>
  (s.cfg.shared ? { rng: (s.cfg.seed ^ Math.imul(nth, 0x9e3779b1) ^ Math.imul(what, 0x85ebca6b)) | 0 } : s);

function spawnItem(s: GameState, kind: ItemKind, ev: SnakeEvent[], power?: PowerKind): boolean {
  const nth = (s.laid[kind] = (s.laid[kind] ?? 0) + 1);
  // (on a course two share the third apple lies where the other's third apple lies, whatever each has eaten when)
  const cell = freeCell(s, chanceOf(s, kind.charCodeAt(2), nth));
  if (cell < 0) return false;
  const t = s.timeMs;
  const expiresMs = kind === 'golden' ? t + GOLDEN_MS : kind === 'power' ? t + POWER_ITEM_MS : kind === 'poison' ? t + POISON_MOVE_MS : 0;
  const item: Item = { id: s.nextId++, kind, cell, bornMs: t, expiresMs, ...(power ? { power } : {}) };
  s.items.push(item);
  ev.push({ type: 'spawn', item });
  return true;
}

/** How far through a timed power-up (1 = just started, 0 = over). */
export function powerLeft(s: GameState, p: TimedPower): number {
  const end = s.power[p];
  if (!end) return 0;
  const span = Math.max(1, end - s.powerFrom[p]);
  return Math.max(0, Math.min(1, (end - s.timeMs) / span));
}
