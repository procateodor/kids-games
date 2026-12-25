import type { GameState, Stone } from './types';

/*
 * The crate's stones: discs that fall, bounce a little, roll into the gaps and lie still. Positions are moved and then
 * pushed apart until nothing overlaps, and the speeds are read back from where the stones ended up; so a heap settles by
 * itself and never trembles. The steps are the engine's own (1/60 s, cut in four): the same stones and the same width
 * give the same heap on every screen.
 */
const SUB = 4;
const H = 1 / 60 / SUB;
const GRAVITY = 34;
const ROUNDS = 5;
/** How much of a hit comes back, and how hard one must be to bounce or to be heard. */
const BOUNCE = 0.24;
const HARD = 2.2;
/** Under this speed a stone that lies on something is still. */
const CALM = 0.3;
/** Slower than this, a stone that lies is held back more and more: a heap that has fallen lies down, it does not creep. */
const SLOW = 2.4;
/** No stone moves faster than this, whatever pushes it: two that came to overlap part, they do not fly off. */
const FAST = 15;
/** Steps the whole heap must be calm before it sleeps. */
export const SLEEP = 10;
/** How far apart two stones may lie and still be neighbours: a little more than touching. */
export const NEAR = 1.2;

/** What holds a stone: something under it, on its left and on its right. With all three it lies; with fewer it rolls off, however many it touches. */
const UNDER = 1; const LEFT = 2; const RIGHT = 4; const LYING = 7;
/** Held by a stone that lies towards (nx, ny): one straight under it holds it on both sides. */
const heldBy = (nx: number, ny: number): number => (ny > 0.12 ? UNDER | (nx < 0.12 ? LEFT : 0) | (nx > -0.12 ? RIGHT : 0) : 0);

type Heap = Pick<GameState, 'stones' | 'w' | 'rest'>;
const hits: { id: number; force: number }[] = [];

/** One step of the heap. Returns the hits that are heard (the list is reused). */
export function fall(s: Heap): readonly { id: number; force: number }[] {
  hits.length = 0;
  const b = s.stones;
  for (const a of b) { a.px = a.x; a.py = a.y; }
  if (s.rest >= SLEEP) return hits;
  const n = b.length;
  for (let q = 0; q < SUB; q++) {
    for (let i = 0; i < n; i++) { const a = b[i]!; a.vy += GRAVITY * H; ox[i] = a.x; oy[i] = a.y; a.x += a.vx * H; a.y += a.vy * H; held[i] = 0; }
    for (let k = 0; k < ROUNDS; k++) {
      for (let i = 0; i < n; i++) {
        const a = b[i]!;
        for (let j = i + 1; j < n; j++) {
          const c = b[j]!;
          const dx = c.x - a.x; const dy = c.y - a.y; const min = a.r + c.r;
          if (dx > min || dx < -min || dy > min || dy < -min) continue;
          const d2 = dx * dx + dy * dy;
          if (d2 >= min * min) continue;
          const d = Math.sqrt(d2) || 1e-6;
          const nx = d2 ? dx / d : 0; const ny = d2 ? dy / d : -1;
          if (!k) {
            const v = (c.vx - a.vx) * nx + (c.vy - a.vy) * ny;
            if (v < -HARD) { const back = -v * BOUNCE * 0.5; kx[i]! -= nx * back; ky[i]! -= ny * back; kx[j]! += nx * back; ky[j]! += ny * back; if (!q || -v > 5) hits.push({ id: (a.vy > c.vy ? a : c).id, force: -v }); }
          }
          // the lower one gives way less: a heap carries itself
          const low = ny > 0.3 ? 0.62 : ny < -0.3 ? 0.38 : 0.5;
          const gap = min - d;
          a.x -= nx * gap * low; a.y -= ny * gap * low; c.x += nx * gap * (1 - low); c.y += ny * gap * (1 - low);
          held[i]! |= heldBy(nx, ny); held[j]! |= heldBy(-nx, -ny);
        }
      }
      for (let i = 0; i < n; i++) {
        const a = b[i]!;
        if (a.x < a.r) { if (!k && a.vx < -HARD) kx[i]! -= a.vx * BOUNCE; a.x = a.r; held[i]! |= LEFT; }
        if (a.x > s.w - a.r) { if (!k && a.vx > HARD) kx[i]! -= a.vx * BOUNCE; a.x = s.w - a.r; held[i]! |= RIGHT; }
        if (a.y > -a.r) { if (!k && a.vy > HARD) { ky[i]! -= a.vy * BOUNCE; hits.push({ id: a.id, force: a.vy }); } a.y = -a.r; held[i]! |= LYING; }
      }
    }
    for (let i = 0; i < n; i++) {
      const a = b[i]!;
      a.vx = (a.x - ox[i]!) / H; a.vy = (a.y - oy[i]!) / H;
      const top = Math.hypot(a.vx, a.vy);
      if (top > FAST) { a.vx *= FAST / top; a.vy *= FAST / top; }
      if ((held[i]! & LYING) === LYING) {
        const v = Math.hypot(a.vx, a.vy);
        const hold = v < SLOW ? 0.9 + 0.088 * (v / SLOW) : 0.988;
        a.vx *= hold; a.vy *= hold;
        if (v < CALM) { a.x = ox[i]!; a.y = oy[i]!; a.vx = 0; a.vy = 0; }
      }
      a.vx += kx[i]!; a.vy += ky[i]!; kx[i] = 0; ky[i] = 0;
    }
  }
  let most = 0;
  for (const a of b) most = Math.max(most, Math.abs(a.x - a.px), Math.abs(a.y - a.py));
  s.rest = most < 0.004 ? s.rest + 1 : 0;
  if (s.rest >= SLEEP) for (const a of b) { a.vx = 0; a.vy = 0; }
  return hits;
}
const MAX = 64;
const ox = new Float64Array(MAX); const oy = new Float64Array(MAX); const kx = new Float64Array(MAX); const ky = new Float64Array(MAX);
const held = new Uint8Array(MAX);

/** Whether a line may go straight from one stone to the other. */
export const near = (a: Stone, b: Stone): boolean => Math.hypot(a.x - b.x, a.y - b.y) < (a.r + b.r) * NEAR;

/** Every stone's neighbours, by place in the list. */
export function neighbours(stones: readonly Stone[]): number[][] {
  const out: number[][] = stones.map(() => []);
  for (let i = 0; i < stones.length; i++) for (let j = i + 1; j < stones.length; j++) if (near(stones[i]!, stones[j]!)) { out[i]!.push(j); out[j]!.push(i); }
  return out;
}
/** A copy of the heap to look ahead with. */
export const copyOf = (stones: readonly Stone[]): Stone[] => stones.map((a) => ({ ...a }));
