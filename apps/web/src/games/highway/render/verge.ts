import { TAU, clamp, clamp01 } from '../../kit/canvas';
import type { Place } from '../../kit/place';
import { blinkAt, drawFriend, newFace, type FriendId } from '../../kit/cast';
import type { Palette } from './palette';
import { noise, type View } from './scenery';

/**
 * Who waves the car off, and what is there to enjoy before the first traffic comes: the cast's friends along the road
 * (many at the start, one now and then after it; none by the motorway, where nobody should stand), a string of small
 * flags over the start, and daisies chalked on the road whose petals fly when they are driven over. None of it counts:
 * no points, nothing to miss, nothing in the way. Drawn in the box's own frame, the right way up.
 */

type G = CanvasRenderingContext2D;
/** What they see: the car's place along the road and on the screen, how glad they are (1 to 0 after a turn of the wheel). */
export interface Mood { now: number; still: boolean; dist: number; carX: number; carY: number; cheer: number; gasp: boolean; won: boolean }

/** Not Țup, who drives. */
const FANS: readonly FriendId[] = ['ilinca', 'martinel', 'mimi', 'oac', 'sori', 'nori'];
/** The start: friends stand every `DENSE` cells for the first `NEAR` of them, then every `FAR`. */
const DENSE = 3.1; const NEAR = 6; const FAR = 11;
const placeAt = (i: number) => (i < NEAR ? 0.4 + i * DENSE : NEAR * DENSE + (i - NEAR) * FAR);
const face = newFace();

export function drawFans(g: G, pal: Palette, v: View, place: Place, m: Mood) {
  if (place === 3) return;
  const { cell } = v;
  const from = (v.zero - v.y1) / cell;
  const to = (v.zero - v.y0) / cell;
  for (let side = 0; side < 2; side++) {
    const s = side ? 1 : -1;
    const edge = side ? v.right : v.left;
    const room = side ? v.x1 - edge : edge - v.x0;
    const u = Math.min(cell * 0.36, room * 0.4);
    if (u < 6) continue;
    const x = edge + s * Math.max(Math.min(room * 0.55, cell * 0.7), u + cell * 0.1);
    for (let i = from < NEAR * DENSE ? 0 : Math.max(0, NEAR + Math.floor((from - NEAR * DENSE) / FAR) - 1); ; i++) {
      const at = placeAt(i) + side * (i < NEAR ? DENSE : FAR) * 0.5;
      if (at > to + 1) break;
      if (at < from - 1) continue;
      const key = i * 2 + side;
      const y = v.zero - at * cell;
      const near = clamp01(1.2 - Math.abs(at - m.dist) / 2.6);
      const joy = m.gasp ? 0 : m.won ? 1 : Math.max(near, m.cheer * clamp01(1.6 - Math.abs(at - m.dist) / 6));
      const beat = m.now / 165 + key * 1.3;
      const hop = m.still ? 0 : Math.abs(Math.sin(beat)) * joy;
      face.blink = blinkAt(m.now, key * 0.7);
      face.mood = m.gasp ? 2 : joy > 0.1 ? 1 : 0.4;
      face.lookX = clamp((m.carX - x) / (cell * 1.5), -1, 1);
      face.lookY = clamp((m.carY - y) / (cell * 2.5), -1, 1);
      face.stretch = m.still ? 1 : 1 + (hop - 0.45 * joy) * 0.18;
      g.fillStyle = pal.roadShade;
      g.beginPath(); g.ellipse(x, y + u, u * (0.95 - hop * 0.2), u * 0.24, 0, 0, TAU); g.fill();
      drawFriend(g, FANS[key % FANS.length]!, x, y - hop * u * 0.65, u, face, m.still ? 0 : m.now);
    }
  }
}

/** The chalk daisies of the start: how many, and where along the road (cells) and in which lane each lies. */
export const DAISIES = 4;
export const daisyAt = (i: number) => 3.6 + i * 2.7;
export const daisyLane = (i: number, lanes: number) => (i % 2 ? 0 : 1 + Math.floor(noise(i + 31) * (lanes - 1))) % lanes;

/** The daisies: paint on the road, so flat, faint and still; one that has been driven over keeps its heart only. */
export function drawDaisies(g: G, pal: Palette, v: View, lanes: number, gone: readonly number[]) {
  const { cell } = v;
  const lane = (v.right - v.left) / lanes;
  for (let i = 0; i < DAISIES; i++) {
    const y = v.zero - daisyAt(i) * cell;
    if (y > v.y1 + cell || y < v.y0 - cell) continue;
    const x = v.left + (daisyLane(i, lanes) + 0.5) * lane;
    const r = cell * 0.17;
    g.globalAlpha = 0.72;
    if (gone[i] === undefined) {
      g.fillStyle = pal.mark;
      g.beginPath();
      for (let p = 0; p < 7; p++) { const a = (p / 7) * TAU + i; const px = x + Math.cos(a) * r * 1.35; const py = y + Math.sin(a) * r * 1.35; g.moveTo(px + r * 0.62, py); g.arc(px, py, r * 0.62, 0, TAU); }
      g.fill();
    }
    g.fillStyle = pal.flowers[1]!;
    g.beginPath(); g.arc(x, y, r * 0.72, 0, TAU); g.fill();
    g.globalAlpha = 1;
  }
}

/** The string of flags over the start, from a post on each verge: over the car, as it hangs in the air. */
export function drawBunting(g: G, pal: Palette, v: View, m: Mood) {
  const { cell } = v;
  const y = v.zero - 2.1 * cell;
  if (y > v.y1 + cell * 2) return;
  const a = Math.max(v.x0, v.left - cell * 0.18); const b = Math.min(v.x1, v.right + cell * 0.18);
  const sag = cell * 0.55;
  const n = Math.max(6, Math.round((b - a) / (cell * 0.42)));
  const on = (t: number) => y + sag * 4 * t * (1 - t);
  g.strokeStyle = pal.wood; g.lineWidth = Math.max(1.5, cell * 0.035); g.lineCap = 'round';
  g.beginPath(); g.moveTo(a, y); g.quadraticCurveTo((a + b) / 2, y + sag * 2, b, y); g.stroke();
  for (let c = 0; c < 3; c++) {
    g.fillStyle = pal.paints[c === 2 ? 4 : c]!.roof;
    g.beginPath();
    for (let i = c; i < n; i += 3) {
      const t = (i + 0.5) / n; const w = (b - a) / n; const x = a + (b - a) * t;
      const swing = m.still ? 0 : Math.sin(m.now / 420 + i * 0.7) * w * 0.16;
      g.moveTo(x - w * 0.42, on(t - 0.42 / n)); g.lineTo(x + w * 0.42, on(t + 0.42 / n)); g.lineTo(x + swing, on(t) + cell * 0.36); g.closePath();
    }
    g.fill();
  }
  g.fillStyle = pal.wood;
  g.beginPath(); g.arc(a, y, cell * 0.09, 0, TAU); g.moveTo(b + cell * 0.09, y); g.arc(b, y, cell * 0.09, 0, TAU); g.fill();
}

/**
 * A near miss (a friendly sign, worth nothing): three short strokes on the side that was close, and the drop of a "phew"
 * that flies off the other way. `t` runs 0 to 1; `side` is where the other car was, −1 left, 1 right.
 */
export function drawPhew(g: G, pal: Palette, side: number, half: number, r: number, t: number, still: boolean) {
  const go = still ? 0.6 : 1 - (1 - t) * (1 - t);
  g.globalAlpha = Math.min(1, (1 - t) * 3);
  g.strokeStyle = pal.white; g.lineCap = 'round'; g.lineWidth = Math.max(2.5, r * 0.2);
  g.beginPath();
  for (let i = -1; i <= 1; i++) { const a = i * 0.55; const d = half + r * (0.15 + go * 0.45); const l = r * (i ? 0.4 : 0.58); g.moveTo(side * (d + (Math.cos(a) - 1) * r), Math.sin(a) * d); g.lineTo(side * (d + (Math.cos(a) - 1) * r + Math.cos(a) * l), Math.sin(a) * (d + l)); }
  g.stroke();
  const x = -side * (half * 1.05 + go * r * 1.1); const y = -r * 0.9 - Math.sin(Math.min(1, go * 1.15) * Math.PI * 0.8) * r * 0.75; const d = r * 0.3;
  g.fillStyle = pal.paints[0]!.body;
  g.beginPath(); g.moveTo(x, y - d * 1.9); g.quadraticCurveTo(x + d * 1.1, y - d * 0.5, x + d, y); g.arc(x, y, d, 0, Math.PI); g.quadraticCurveTo(x - d * 1.1, y - d * 0.5, x, y - d * 1.9);
  g.lineWidth = Math.max(1.5, r * 0.12); g.stroke(); g.fill();
  g.globalAlpha = 1;
}
