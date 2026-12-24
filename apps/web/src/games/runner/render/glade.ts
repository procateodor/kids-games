import { TAU, clamp, clamp01 } from '../../kit/canvas';
import { blinkAt, drawFriend, newFace, type FriendId } from '../../kit/cast';
import type { RunnerId } from '../who';
import type { Palette } from './palette';
import type { View } from './scenery';

/**
 * What there is to enjoy before the first row, and who watches: a string of small flags over the start, the cast's
 * other friends on the grass (many at the start, one now and then after it), and dandelions on the path, whose seeds
 * fly up when they are run through. None of it counts: no points, nothing to miss, nothing in the way.
 */

type G = CanvasRenderingContext2D;
/** What they see: how far the runner has come and where it stands on the screen, how glad they are (1 to 0 after a turn, a jump or a slide). */
export interface Mood { now: number; still: boolean; dist: number; x: number; y: number; cheer: number; gasp: boolean; won: boolean }

const FANS: readonly FriendId[] = ['mimi', 'martinel', 'oac', 'sori', 'ilinca', 'nori', 'tup'];
/** They stand every `DENSE` metres for the first `NEAR` of them, then every `FAR`. */
const DENSE = 7; const NEAR = 4; const FAR = 34;
const face = newFace();

export function drawFans(g: G, pal: Palette, v: View, who: RunnerId, m: Mood) {
  const { cell } = v;
  const from = v.cam - (v.y1 - v.run) / v.m - 2;
  const to = v.cam + (v.run - v.y0) / v.m + 2;
  for (let side = 0; side < 2; side++) {
    const s = side ? 1 : -1;
    const edge = side ? v.right : v.left;
    const room = side ? v.x1 - edge : edge - v.x0;
    const u = Math.min(cell * 0.27, room * 0.5);
    if (u < 6) continue;
    const x = edge + s * Math.max(Math.min(room * 0.56, cell * 0.6), u + cell * 0.08);
    for (let i = from < NEAR * DENSE ? 0 : Math.max(0, NEAR + Math.floor((from - NEAR * DENSE) / FAR) - 1); ; i++) {
      const at = i < NEAR ? 1.5 + (i + side * 0.5) * DENSE : NEAR * DENSE + (i - NEAR + side * 0.5) * FAR;
      if (at > to) break;
      if (at < from) continue;
      const key = i * 2 + side;
      let id = FANS[key % FANS.length]!;
      // (the one that runs does not watch itself)
      if (id === who) id = FANS[(key + 3) % FANS.length]!;
      const y = v.run - (at - v.cam) * v.m;
      const near = clamp01(1.25 - Math.abs(at - m.dist) / 6);
      const joy = m.gasp ? 0 : m.won ? 1 : Math.max(near, m.cheer * clamp01(1.6 - Math.abs(at - m.dist) / 12));
      const beat = m.now / 165 + key * 1.3;
      const hop = m.still ? 0 : Math.abs(Math.sin(beat)) * joy;
      face.blink = blinkAt(m.now, key * 0.7);
      face.mood = m.gasp ? 2 : joy > 0.1 ? 1 : 0.4;
      face.lookX = clamp((m.x - x) / cell, -1, 1);
      face.lookY = clamp((m.y - y) / (cell * 2), -1, 1);
      face.stretch = m.still ? 1 : 1 + (hop - 0.45 * joy) * 0.18;
      g.fillStyle = pal.shadow;
      g.beginPath(); g.ellipse(x, y, u * (0.95 - hop * 0.2), u * 0.26, 0, 0, TAU); g.fill();
      drawFriend(g, id, x, y - u - hop * u * 0.65, u, face, m.still ? 0 : m.now);
    }
  }
}

/** The dandelions: where along the path (metres) and in which lane each stands; two are never beside one another. */
export const DANDELIONS = 6;
export const clockAt = (i: number) => 5.5 + i * 3.1;
export const clockLane = (i: number) => [2, 0, 1, 2, 1, 0][i % 6]!;

/** A dandelion that is still whole, or its bare stem once it has been run through. */
export function drawClocks(g: G, pal: Palette, v: View, gone: readonly boolean[], now: number, still: boolean) {
  const { cell } = v;
  for (let i = 0; i < DANDELIONS; i++) {
    const y = v.run - (clockAt(i) - v.cam) * v.m;
    if (y > v.y1 + cell || y < v.y0 - cell) continue;
    const x = v.left + (clockLane(i) + 0.5) * cell;
    for (let k = -1; k <= 1; k++) {
      const tall = cell * (k ? 0.17 : 0.27); const fx = x + k * cell * 0.17; const lean = (still ? 0 : Math.sin(now / 700 + i + k) * 0.05) + k * 0.12;
      const hx = fx + lean * cell; const hy = y - tall; const r = cell * (k ? 0.075 : 0.105);
      g.strokeStyle = pal.shrub; g.lineWidth = Math.max(1.5, cell * 0.022); g.lineCap = 'round';
      g.beginPath(); g.moveTo(fx, y); g.quadraticCurveTo(fx, y - tall * 0.5, hx, hy); g.stroke();
      if (!gone[i]) {
        g.fillStyle = pal.dash;
        g.beginPath(); g.arc(hx, hy, r * 1.22, 0, TAU); g.fill();
        g.fillStyle = pal.mark;
        g.beginPath(); g.arc(hx, hy, r, 0, TAU); g.fill();
      }
      g.fillStyle = pal.shrubLip;
      g.beginPath(); g.arc(hx, hy, r * 0.3, 0, TAU); g.fill();
    }
  }
}

/** The string of flags over the start, from a post on each side: over the runner, as it hangs in the air. */
export function drawBunting(g: G, pal: Palette, v: View, m: Mood) {
  const { cell } = v;
  const y = v.run - (3.2 - v.cam) * v.m;
  if (y > v.y1 + cell) return;
  const a = Math.max(v.x0, v.left - cell * 0.12); const b = Math.min(v.x1, v.right + cell * 0.12);
  const sag = cell * 0.34;
  const n = 10;
  const on = (t: number) => y + sag * 4 * t * (1 - t);
  g.strokeStyle = pal.post; g.lineWidth = Math.max(1.5, cell * 0.03); g.lineCap = 'round';
  g.beginPath(); g.moveTo(a, y); g.quadraticCurveTo((a + b) / 2, y + sag * 2, b, y); g.stroke();
  for (let c = 0; c < 3; c++) {
    g.fillStyle = c === 2 ? pal.waterLight : pal.flowers[c]!;
    g.beginPath();
    for (let i = c; i < n; i += 3) {
      const t = (i + 0.5) / n; const w = (b - a) / n; const x = a + (b - a) * t;
      const swing = m.still ? 0 : Math.sin(m.now / 420 + i * 0.7) * w * 0.16;
      g.moveTo(x - w * 0.42, on(t - 0.42 / n)); g.lineTo(x + w * 0.42, on(t + 0.42 / n)); g.lineTo(x + swing, on(t) + cell * 0.25); g.closePath();
    }
    g.fill();
  }
  g.fillStyle = pal.post;
  g.beginPath(); g.arc(a, y, cell * 0.06, 0, TAU); g.moveTo(b + cell * 0.06, y); g.arc(b, y, cell * 0.06, 0, TAU); g.fill();
}

/**
 * A near miss (a friendly sign, worth nothing): three short strokes on the side that was close (0: under the feet), and
 * the drop of a "phew" that flies off the other way. `t` runs 0 to 1.
 */
export function drawPhew(g: G, pal: Palette, side: number, half: number, r: number, t: number, still: boolean) {
  const go = still ? 0.6 : 1 - (1 - t) * (1 - t);
  g.globalAlpha = Math.min(1, (1 - t) * 3);
  g.strokeStyle = pal.logLip; g.lineCap = 'round'; g.lineWidth = Math.max(2.5, r * 0.18);
  const a = side ? (side > 0 ? 0 : Math.PI) : Math.PI / 2;
  g.beginPath();
  for (let i = -1; i <= 1; i++) { const b = a + i * 0.4; const d = half + r * (0.1 + go * 0.4); const l = r * (i ? 0.34 : 0.48); g.moveTo(Math.cos(b) * d, Math.sin(b) * d); g.lineTo(Math.cos(b) * (d + l), Math.sin(b) * (d + l)); }
  g.stroke();
  const x = (side > 0 ? -1 : 1) * (half * 0.85 + go * r * 1.1); const y = -r * 0.9 - Math.sin(Math.min(1, go * 1.15) * Math.PI * 0.8) * r * 0.75; const d = r * 0.3;
  g.fillStyle = pal.water; g.strokeStyle = pal.mark;
  g.beginPath(); g.moveTo(x, y - d * 1.9); g.quadraticCurveTo(x + d * 1.1, y - d * 0.5, x + d, y); g.arc(x, y, d, 0, Math.PI); g.quadraticCurveTo(x - d * 1.1, y - d * 0.5, x, y - d * 1.9);
  g.lineWidth = Math.max(1.5, r * 0.12); g.stroke(); g.fill();
  g.globalAlpha = 1;
}
