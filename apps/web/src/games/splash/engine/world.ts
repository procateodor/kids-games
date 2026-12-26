import { BUSH, FLOOR, POND, WALL, type Room } from './types';

/**
 * A room's ground (D-198): what stands on a tile, whether a round body fits at a place, whether a stream can fly from
 * one place to another. Solid things stop everything; a pond stops feet and mud but not streams; a bush stops nothing
 * and hides who stands in it. Past the room's edge everything is solid.
 */

export const cellAt = (room: Room, x: number, y: number): number => {
  const c = Math.floor(x);
  const r = Math.floor(y);
  return c < 0 || r < 0 || c >= room.w || r >= room.h ? WALL : room.cells[r * room.w + c]!;
};
export const inBush = (room: Room, x: number, y: number): boolean => cellAt(room, x, y) === BUSH;
const stops = (cell: number, pond: boolean): boolean => cell === WALL || (pond && cell === POND);

/** Whether a body of radius `r` at (x, y) overlaps something it cannot enter (`pond`: ponds count, as for feet). */
export function blocked(room: Room, x: number, y: number, r: number, pond: boolean): boolean {
  if (x - r < 0 || y - r < 0 || x + r > room.w || y + r > room.h) return true;
  const c0 = Math.floor(x - r);
  const c1 = Math.floor(x + r);
  const r0 = Math.floor(y - r);
  const r1 = Math.floor(y + r);
  for (let row = r0; row <= r1; row++) {
    for (let col = c0; col <= c1; col++) {
      if (!stops(room.cells[row * room.w + col] ?? WALL, pond)) continue;
      const qx = Math.max(col, Math.min(col + 1, x));
      const qy = Math.max(row, Math.min(row + 1, y));
      if ((x - qx) * (x - qx) + (y - qy) * (y - qy) < r * r) return true;
    }
  }
  return false;
}

/** Moves a body by (dx, dy), each axis by itself so it slides along what it meets. Returns 1 if x was stopped, 2 if y, 3 both. */
export function moveBody(room: Room, b: { x: number; y: number }, dx: number, dy: number, r: number, pond: boolean): number {
  let hit = 0;
  if (dx) { if (blocked(room, b.x + dx, b.y, r, pond)) hit |= 1; else b.x += dx; }
  if (dy) { if (blocked(room, b.x, b.y + dy, r, pond)) hit |= 2; else b.y += dy; }
  return hit;
}

/**
 * A round body caught by a corner goes round it: stopped on its way (dx, dy) by something its middle is clear of, it
 * steps aside, never further than it walks in a step, until the way is free. A way that leans to a side by itself
 * slides already (`moveBody`), and past the middle a block is a block. Returns whether it moved.
 */
export function roundCorner(room: Room, b: { x: number; y: number }, dx: number, dy: number, r: number): boolean {
  const down = Math.abs(dy) > Math.abs(dx);
  const main = down ? dy : dx;
  const lean = down ? dx : dy;
  const ahead = main + Math.sign(main) * r;
  if (Math.abs(lean) > Math.abs(main) * 0.4 || blocked(room, b.x + (down ? 0 : ahead), b.y + (down ? ahead : 0), 0.001, true)) return false;
  for (let off = 0.04; off <= r; off += 0.04) {
    for (const way of lean < 0 ? [-1, 1] : [1, -1]) {
      const x = (k: number): number => b.x + (down ? way * k : 0);
      const y = (k: number): number => b.y + (down ? 0 : way * k);
      const step = Math.min(off, Math.abs(main));
      if (blocked(room, x(off) + (down ? 0 : dx), y(off) + (down ? dy : 0), r, true) || blocked(room, x(step), y(step), r, true)) continue;
      const [nx, ny] = [x(step), y(step)];
      b.x = nx;
      b.y = ny;
      return true;
    }
  }
  return false;
}

/**
 * With a room washed and its gate open, a block between the hero and the gate is no longer a place to stand behind but
 * only in the way (D-233): pushed straight at, the hero goes round it by the nearer end, never further than it walks in
 * a step (dx, dy). Only for a way that is the gate's own. Returns whether it moved.
 */
export function roundToGate(room: Room, b: { x: number; y: number }, dx: number, dy: number, r: number): boolean {
  const main = room.wide ? dx : -dy;
  if (main <= 0 || main < Math.abs(room.wide ? dy : dx)) return false;
  const [ax, ay] = room.wide ? [main, 0] : [0, -main];
  let best = 0;
  let near = Infinity;
  for (const way of [1, -1]) {
    for (let off = 0.04; off < near && off <= ROUND; off += 0.04) {
      const x = b.x + (room.wide ? 0 : way * off);
      const y = b.y + (room.wide ? way * off : 0);
      if (blocked(room, x, y, r, true)) break;
      if (!blocked(room, x + ax, y + ay, r, true)) { near = off; best = way; }
    }
  }
  if (!best) return false;
  const step = best * Math.min(near, main);
  if (room.wide) b.y += step; else b.x += step;
  return true;
}
/** How far aside a way to the gate is looked for (cells). */
const ROUND = 4;

/** Whether nothing solid stands between two places (a stream's way; ponds and bushes do not count). */
export function sight(room: Room, x0: number, y0: number, x1: number, y1: number): boolean {
  const d = Math.hypot(x1 - x0, y1 - y0);
  const n = Math.max(1, Math.ceil(d / 0.3));
  for (let i = 1; i < n; i++) {
    const k = i / n;
    if (cellAt(room, x0 + (x1 - x0) * k, y0 + (y1 - y0) * k) === WALL) return false;
  }
  return true;
}

/** Whether feet can stand on the tile holding (x, y). */
export const walkable = (room: Room, x: number, y: number): boolean => { const c = cellAt(room, x, y); return c === FLOOR || c === BUSH; };

/** The gate's middle (the top's middle; the right side's in a room on its side) and the way in (opposite it). */
export const gateOf = (room: Room): { x: number; y: number } => (room.wide ? { x: room.w - 0.45, y: room.h / 2 } : { x: room.w / 2, y: 0.45 });
export const entryOf = (room: Room): { x: number; y: number } => (room.wide ? { x: 0.8, y: room.h / 2 } : { x: room.w / 2, y: room.h - 0.8 });
/** Whether a place is in the gate's opening. */
export function inGate(room: Room, x: number, y: number): boolean {
  const g = gateOf(room);
  return room.wide ? Math.abs(y - g.y) < 0.95 && x > g.x - 0.35 : Math.abs(x - g.x) < 0.95 && y < g.y + 0.35;
}
/** Whether a point of the board is on the gate itself, its fence included. */
export const atGate = (room: Room, x: number, y: number): boolean => inGate(room, x, y) && x < room.w + 1 && y > -1;
/** The way from the way in to the gate, as an angle: up, or to the right in a room on its side. */
export const aheadOf = (room: Room): number => (room.wide ? 0 : -Math.PI / 2);

/** The smallest turn from angle `b` to angle `a`, -π to π. */
export function turn(a: number, b: number): number {
  let d = (a - b) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  else if (d < -Math.PI) d += Math.PI * 2;
  return d;
}
