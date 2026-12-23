import { HAZARDS, CLOUDS } from './data';
import type { CloudKind, Enemy, GameEvent, GameState, GiftKind, Hazard, HazardKind, Mark, Pickup, Shot, Wall } from './types';

/**
 * The field and what flies in it (D-200): the sizes, the pools every flying thing comes from (nothing is made while a
 * stage runs) and the few helpers the step and the bosses share.
 */

/** The simulation's fixed step: 60 a second. */
export const STEP_MS = 1000 / 60;
export const DT = 1 / 60;
export const TAU = Math.PI * 2;

export const FIELD = { w: 10, h: 16 } as const;
/** The rocket: how near something must come to bump it, the part of the field it flies in, where it waits, and how close it comes to the sides. */
export const ROCKET = { r: 0.32, top: 9, bottom: 15.3, home: 13.7, side: 0.55 } as const;
export const MAX = { enemies: 72, shots: 200, hazards: 150, picks: 64, marks: 28, walls: 6 } as const;
/** Steps: flying in, the wobble before a swoop, a swoop, the way back, a boss's weak moment, a wave nobody finishes. */
export const TIME = { entry: 85, tell: 52, dive: 150, back: 70, weak: 175, patience: 40 * 60, safe: 110 } as const;
/** Steps: a puffball flies to where a ring was drawn and bursts; a star hangs, twinkling, and then falls. */
export const FUSE = { puff: 56, star: 62 } as const;
/** What comes down a lit lane, by the lane's `dir` (0: nothing). */
export const LANE_KIND: readonly HazardKind[] = ['hail', 'hail', 'meteor', 'bolt', 'icicle'];
export const MAX_POWER = 10;
export const MAX_FLASHES = 5;

/** What the last step reported: the same array each time. */
export const events: GameEvent[] = [];

export const clamp = (n: number, lo: number, hi: number): number => (n < lo ? lo : n > hi ? hi : n);
export const easeInOut = (t: number): number => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) * (1 - t));

export const newEnemy = (): Enemy => ({
  on: false, id: 0, kind: 'pouter', x: 0, y: 0, px: 0, py: 0, hp: 1, hp0: 1, r: 0.5, st: 'in', t: 0, slot: -1, wave: -1,
  ax: 0, ay: 0, bx: 0, by: 0, cx: 0, cy: 0, dx: 0, dy: 0, hx: 0, hy: 0, fireIn: 0, aux: 0, ice: 0, gift: '', hitAt: -1000, hid: false, dir: 1, bored: false,
});
export const newShot = (): Shot => ({ on: false, kind: 'sun', x: 0, y: 0, px: 0, py: 0, vx: 0, vy: 0, dmg: 0, r: 0.14, life: 0, last: -1 });
export const newHazard = (): Hazard => ({ on: false, kind: 'hail', x: 0, y: 0, px: 0, py: 0, vx: 0, vy: 0, r: 0.2, t: 0 });
export const newPick = (): Pickup => ({ on: false, kind: 'drop', x: 0, y: 0, px: 0, py: 0, vy: 0, t: 0 });
export const newMark = (): Mark => ({ on: false, kind: 'lane', x: 0, y: 0, w: 1, t: 0, dur: 1, dir: 0 });
export const newWall = (): Wall => ({ on: false, y: 0, py: 0, gapX: 5, gapW: 3, vy: 3, hit: false });

/** How sulky the clouds are now: the stage's own factor, and in endless a little more with every wave. */
export const hpNow = (s: GameState): number => s.cfg.hp * (s.cfg.mode === 'endless' ? 1 + Math.max(0, s.wave) * 0.05 : 1);
/** How busy the clouds are now (their dropping and swooping pace); it eases for a player who keeps being bumped. */
export const paceNow = (s: GameState): number =>
  Math.min(1.5, s.cfg.pace * (s.cfg.mode === 'endless' ? 1 + Math.max(0, s.wave) * 0.012 : 1)) / (1 + 0.45 * s.ease);
/** The snowglobe slows the clouds and what they drop to half. */
export const slowK = (s: GameState): number => (s.power.slow > 0 ? 0.5 : 1);
/** How fast what falls is, times its own pace. */
export const fallK = (s: GameState): number => (0.72 + 0.36 * paceNow(s)) * (1 - 0.08 * s.ease);

/** A cloud from the pool, at rest: the caller gives it its place and its way in. Null when the sky is full. */
export function spawnEnemy(s: GameState, kind: CloudKind, wave: number, slot: number): Enemy | null {
  for (const e of s.enemies) {
    if (e.on) continue;
    const def = CLOUDS[kind];
    e.on = true; e.id = s.nextId++; e.kind = kind; e.r = def.r; e.hp = e.hp0 = def.hp * hpNow(s);
    e.st = 'in'; e.t = 0; e.slot = slot; e.wave = wave; e.x = e.px = 5; e.y = e.py = -2;
    e.fireIn = (def.every ?? 0) * (0.5 + ((e.id * 37) % 60) / 60); e.aux = (e.id * 53) % 120; e.ice = kind === 'frosty' ? 6 : 0;
    e.gift = ''; e.hitAt = -1000; e.hid = false; e.dir = e.id % 2 ? 1 : -1; e.bored = false; e.hx = 5; e.hy = 3;
    return e;
  }
  return null;
}

export function spawnHazard(s: GameState, kind: HazardKind, x: number, y: number, vx: number, vy: number): Hazard | null {
  for (const h of s.hazards) {
    if (h.on) continue;
    h.on = true; h.kind = kind; h.x = h.px = x; h.y = h.py = y; h.vx = vx; h.vy = vy; h.r = HAZARDS[kind].r; h.t = 0;
    return h;
  }
  return null;
}

export function spawnPick(s: GameState, kind: 'drop' | GiftKind, x: number, y: number): Pickup | null {
  for (const p of s.picks) {
    if (p.on) continue;
    p.on = true; p.kind = kind; p.x = p.px = clamp(x, 0.5, FIELD.w - 0.5); p.y = p.py = y; p.vy = (kind === 'drop' ? 2.7 : 2.2) * s.cfg.loadout.fallK; p.t = 0;
    return p;
  }
  return null;
}

/** A warning: a lane that something will fall down (`dir`: 0 nothing, 1 hail, 2 a shooting star, 3 a zigzag, 4 an icicle), a ring, the wind's arrow. */
export function addMark(s: GameState, kind: Mark['kind'], x: number, y: number, w: number, dur: number, dir = 0): void {
  for (const m of s.marks) {
    if (m.on) continue;
    m.on = true; m.kind = kind; m.x = x; m.y = y; m.w = w; m.t = 0; m.dur = dur; m.dir = dir;
    return;
  }
}

export function addWall(s: GameState, gapX: number, gapW: number, vy: number): void {
  for (const w of s.walls) {
    if (w.on) continue;
    w.on = true; w.y = w.py = -1; w.gapX = gapX; w.gapW = gapW; w.vy = vy; w.hit = false;
    return;
  }
}

/** Sends a cloud down a swoop towards where the rocket is now: it wobbles first, and the picture draws the path. */
export function tellDive(s: GameState, e: Enemy): void {
  const tx = clamp(s.rocket.x, 1, FIELD.w - 1);
  const side = e.x < tx ? 1 : -1;
  e.st = 'tell'; e.t = 0;
  e.bx = e.x - side * 2.2; e.by = e.y - 1.3;
  e.cx = clamp(tx + side * 2.6, 0.4, FIELD.w - 0.4); e.cy = 9.2;
  e.dx = tx; e.dy = FIELD.h + 1.6;
  events.push({ type: 'tell', x: e.x, y: e.y });
}

/** The living things a beam can reach just now. */
export const ticklish = (e: Enemy): boolean => e.on && e.st !== 'happy' && e.t >= 0 && !e.hid;
