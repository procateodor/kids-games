import { randInt, hashString, type HasRng } from '../../kit/rng';
import { DX, DY, type Difficulty, type GameConfig, type LevelDef, type PowerKind } from './types';

/** Endless arena size. */
export const ENDLESS_W = 24;
export const ENDLESS_H = 16;

export interface EndlessSpec {
  wrap: boolean;
  speed: { startMs: number; minMs: number; perLenMs: number };
  apples: number;
  goldenChance: number;
  poison: number;
  powerUps: readonly PowerKind[];
  powerEveryMs: number;
  /** Random blocks scattered at the start. */
  obstacles: number;
  starsAt: readonly [number, number, number];
}

/** Calm: the edges wrap round, slow and roomy. Classic: walled edges. Turbo: fast, rocks and poison. */
export const ENDLESS: Record<Difficulty, EndlessSpec> = {
  calm: {
    wrap: true, speed: { startMs: 170, minMs: 110, perLenMs: 2 }, apples: 2, goldenChance: 0.15, poison: 0,
    powerUps: ['slow', 'magnet', 'shield', 'double', 'shrink', 'ring'], powerEveryMs: 9000, obstacles: 0, starsAt: [100, 300, 600],
  },
  classic: {
    wrap: false, speed: { startMs: 135, minMs: 70, perLenMs: 2 }, apples: 1, goldenChance: 0.15, poison: 0,
    powerUps: ['slow', 'ghost', 'magnet', 'shield', 'double', 'shrink', 'ring'], powerEveryMs: 9000, obstacles: 0, starsAt: [150, 400, 800],
  },
  turbo: {
    wrap: false, speed: { startMs: 105, minMs: 52, perLenMs: 1.5 }, apples: 1, goldenChance: 0.2, poison: 1,
    powerUps: ['slow', 'ghost', 'magnet', 'shield', 'double', 'shrink', 'ring'], powerEveryMs: 8000, obstacles: 9, starsAt: [200, 500, 1000],
  },
};

const PORTAL_LETTERS = 'abcdef';

/** Builds a run's config from a handcrafted level. Throws on a malformed map (levels.test.ts keeps them valid). */
export function configFromLevel(def: LevelDef, seed = hashString(def.id)): GameConfig {
  const h = def.map.length;
  const w = def.map[0]?.length ?? 0;
  const n = w * h;
  const walls = new Uint8Array(n);
  const portal = new Int16Array(n).fill(-1);
  const portalPair = new Int8Array(n).fill(-1);
  const ends = new Map<string, number[]>();
  const gems: number[] = [];
  const trail: Array<[number, number]> = [];
  let spawn = -1;
  def.map.forEach((row, y) => {
    if (row.length !== w) throw new Error(`${def.id}: row ${y} is ${row.length} wide, expected ${w}`);
    for (let x = 0; x < w; x++) {
      const ch = row[x]!;
      const c = y * w + x;
      if (ch === '#') walls[c] = 1;
      else if (ch === 'S') spawn = c;
      else if (ch === 'K') gems.push(c);
      else if (ch >= '1' && ch <= '9') trail.push([Number(ch), c]);
      else if (PORTAL_LETTERS.includes(ch.toLowerCase()) && ch !== '.') {
        const key = ch.toLowerCase();
        const list = ends.get(key) ?? [];
        list[ch === key ? 0 : 1] = c;
        ends.set(key, list);
      } else if (ch !== '.') throw new Error(`${def.id}: unknown map character "${ch}"`);
    }
  });
  if (spawn < 0) throw new Error(`${def.id}: no spawn`);
  [...ends.keys()].sort().forEach((key, pair) => {
    const [a, b] = ends.get(key)!;
    if (a === undefined || b === undefined) throw new Error(`${def.id}: portal ${key} is not paired`);
    portal[a] = b; portal[b] = a;
    portalPair[a] = pair; portalPair[b] = pair;
  });
  const patrollers = (def.patrollers ?? []).map((p) => ({ cells: expandPath(p.path, w, !!p.loop), every: p.every, loop: !!p.loop }));
  const noSpawn = new Uint8Array(n);
  for (const p of patrollers) for (const c of p.cells) noSpawn[c] = 1;
  for (const [, c] of trail) noSpawn[c] = 1;
  return {
    mode: 'adventure',
    levelId: def.id,
    seed,
    w, h,
    wrap: !!def.wrap,
    walls, portal, portalPair,
    spawn,
    dir: def.dir,
    startLength: def.startLength ?? 3,
    goal: def.goal,
    gems,
    gemTrail: trail.sort((a, b) => a[0] - b[0]).map(([, c]) => c),
    timeLimitMs: (def.timeLimitSec ?? 0) * 1000,
    speed: def.speed,
    apples: def.apples ?? 1,
    goldenChance: def.goldenChance ?? 0,
    poison: def.poison ?? 0,
    powerUps: def.powerUps ?? [],
    powerEveryMs: def.powerEveryMs ?? 8000,
    patrollers,
    par: def.par,
    noSpawn,
  };
}

/**
 * The same board with its columns and rows changed over (D-153): a wide board becomes a tall one for a screen held
 * upright, where a wide board's cells are small. Every cell (x, y) goes to (y, x), so walls, portals, gems and the
 * patrollers' paths keep their places against each other, and a heading turns with them (up and left change over, as
 * do right and down). Doing it twice gives the board back. The run itself (speeds, goal, stars) is untouched.
 */
export function transposeConfig(cfg: GameConfig): GameConfig {
  const { w, h } = cfg;
  const n = w * h;
  const to = (c: number) => (c % w) * h + Math.floor(c / w);
  const walls = new Uint8Array(n);
  const noSpawn = new Uint8Array(n);
  const portal = new Int16Array(n).fill(-1);
  const portalPair = new Int8Array(n).fill(-1);
  for (let c = 0; c < n; c++) {
    const d = to(c);
    walls[d] = cfg.walls[c]!;
    noSpawn[d] = cfg.noSpawn[c]!;
    portalPair[d] = cfg.portalPair[c]!;
    portal[d] = cfg.portal[c]! < 0 ? -1 : to(cfg.portal[c]!);
  }
  return {
    ...cfg,
    w: h, h: w,
    walls, noSpawn, portal, portalPair,
    spawn: to(cfg.spawn),
    dir: ([3, 2, 1, 0] as const)[cfg.dir],
    gems: cfg.gems.map(to),
    gemTrail: cfg.gemTrail.map(to),
    patrollers: cfg.patrollers.map((p) => ({ ...p, cells: p.cells.map(to) })),
  };
}

/**
 * Whether a board `w` × `h` cells shows larger in a box of this size with its columns and rows changed over: only when
 * its cells gain a tenth or more, so a box that suits both ways keeps the board as it was drawn.
 */
export function fitsBetterTransposed(w: number, h: number, boxW: number, boxH: number): boolean {
  if (boxW <= 0 || boxH <= 0) return false;
  return Math.min(boxW / h, boxH / w) > Math.min(boxW / w, boxH / h) * 1.1;
}

/** Every cell along axis-aligned waypoints, in walking order; a loop leaves out the closing duplicate. */
export function expandPath(path: ReadonlyArray<readonly [number, number]>, w: number, loop: boolean): number[] {
  const cells: number[] = [];
  const pts = loop ? [...path, path[0]!] : path;
  for (let k = 0; k < pts.length - 1; k++) {
    const [x0, y0] = pts[k]!;
    const [x1, y1] = pts[k + 1]!;
    if (x0 !== x1 && y0 !== y1) throw new Error(`patroller path is not axis-aligned at ${x0},${y0}`);
    const sx = Math.sign(x1 - x0);
    const sy = Math.sign(y1 - y0);
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let i = 0; i < steps; i++) cells.push((y0 + sy * i) * w + (x0 + sx * i));
  }
  if (!loop) {
    const [lx, ly] = pts[pts.length - 1]!;
    cells.push(ly * w + lx);
  }
  return cells;
}

/** Builds an endless run: an open arena, with rocks in Turbo. */
export function configForEndless(difficulty: Difficulty, seed: number): GameConfig {
  const spec = ENDLESS[difficulty];
  const w = ENDLESS_W;
  const h = ENDLESS_H;
  const n = w * h;
  const walls = new Uint8Array(n);
  const spawnY = Math.floor(h / 2);
  const spawn = spawnY * w + 5;
  placeObstacles(walls, w, h, spec.obstacles, spawnY, { rng: (seed ^ 0x9e3779b9) | 0 });
  return {
    mode: 'endless',
    levelId: `endless-${difficulty}`,
    difficulty,
    seed,
    w, h,
    wrap: spec.wrap,
    walls,
    portal: new Int16Array(n).fill(-1),
    portalPair: new Int8Array(n).fill(-1),
    spawn,
    dir: 1,
    startLength: 4,
    goal: null,
    gems: [],
    gemTrail: [],
    timeLimitMs: 0,
    speed: spec.speed,
    apples: spec.apples,
    goldenChance: spec.goldenChance,
    poison: spec.poison,
    powerUps: spec.powerUps,
    powerEveryMs: spec.powerEveryMs,
    patrollers: [],
    par: { score: 0, timeSec: 0 },
    starsAt: spec.starsAt,
    noSpawn: new Uint8Array(n),
  };
}

/**
 * Scatters small rocks (1×1 to 2×2). Each keeps a free ring of one cell round it and stays off the edge and off the
 * spawn row, so no rock ever closes a pocket and the start is clear.
 */
function placeObstacles(walls: Uint8Array, w: number, h: number, count: number, spawnY: number, r: HasRng) {
  const shapes: Array<[number, number]> = [[1, 1], [2, 1], [1, 2], [2, 2]];
  let placed = 0;
  for (let tries = 0; placed < count && tries < 400; tries++) {
    const [bw, bh] = shapes[randInt(r, shapes.length)]!;
    const x0 = 2 + randInt(r, w - 3 - bw);
    const y0 = 2 + randInt(r, h - 3 - bh);
    if (y0 <= spawnY + 1 && y0 + bh - 1 >= spawnY - 1 && x0 < 14) continue;
    let ok = true;
    for (let y = y0 - 1; y <= y0 + bh && ok; y++) for (let x = x0 - 1; x <= x0 + bw && ok; x++) {
      if (x < 1 || y < 1 || x > w - 2 || y > h - 2 || walls[y * w + x]) ok = false;
    }
    if (!ok) continue;
    for (let y = y0; y < y0 + bh; y++) for (let x = x0; x < x0 + bw; x++) walls[y * w + x] = 1;
    placed++;
  }
}

/** The cells of the starting body, head first. */
export function spawnBody(cfg: GameConfig): number[] {
  const x = cfg.spawn % cfg.w;
  const y = Math.floor(cfg.spawn / cfg.w);
  const body: number[] = [];
  for (let i = 0; i < cfg.startLength; i++) body.push((y - DY[cfg.dir]! * i) * cfg.w + (x - DX[cfg.dir]! * i));
  return body;
}
