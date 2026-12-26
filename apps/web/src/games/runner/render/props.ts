import { TAU, noise } from '../../kit/canvas';
import type { Place } from '../../kit/place';
import type { Palette } from './palette';
import type { View } from './scenery';

/**
 * What lies and stands on the path, seen from above and a little behind (x across the board, y down it): flat shapes in
 * two or three steps of a colour, the light from the top left. What is jumped lies low and long (a log, a puddle), what
 * is gone round is round and tall (a bush, a rock), what is slid under stands on posts, so each is known by its outline.
 */

type G = CanvasRenderingContext2D;
const dot = (g: G, x: number, y: number, r: number) => { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); };
const oval = (g: G, x: number, y: number, rx: number, ry: number, turn = 0) => { g.moveTo(x + rx * Math.cos(turn), y + rx * Math.sin(turn)); g.ellipse(x, y, rx, ry, turn, 0, TAU); };

/** A log `L` long and `T` thick; `roll` (radians) turns the bark and the cuts of one that rolls towards the runner. */
export function drawLog(g: G, pal: Palette, x: number, y: number, L: number, T: number, n: number, roll: number | null) {
  g.fillStyle = pal.shadow;
  g.beginPath(); g.roundRect(x - L / 2 + T * 0.1, y - T / 2 + T * 0.38, L, T, T / 2); g.fill();
  g.fillStyle = pal.logLip;
  g.beginPath(); g.roundRect(x - L / 2, y - T / 2 + T * 0.16, L, T, T / 2); g.fill();
  g.fillStyle = pal.log;
  g.beginPath(); g.roundRect(x - L / 2, y - T / 2, L, T, T / 2); g.fill();
  if (roll === null) {
    // the light along its top
    g.fillStyle = pal.logLight;
    g.beginPath(); g.roundRect(x - L / 2 + T * 0.55, y - T * 0.38, L - T * 1.1, T * 0.2, T * 0.1); g.fill();
  }
  g.strokeStyle = pal.logLip;
  g.lineWidth = Math.max(1.5, T * 0.08);
  g.lineCap = 'round';
  g.beginPath();
  const inner = L - T * 1.5;
  if (roll !== null) {
    // the bark's grain goes round with it, broken in three pieces
    for (let i = 0; i < 4; i++) {
      const t = roll + (i * TAU) / 4;
      if (Math.cos(t) < 0.12) continue;
      const gy = y + Math.sin(t) * T * 0.38;
      for (let k = 0; k < Math.max(2, Math.round(L / T / 2)); k++) {
        const m = Math.max(2, Math.round(L / T / 2)); const a = x - inner / 2 + (inner * (k + 0.12 + (i % 2) * 0.12)) / m;
        g.moveTo(a, gy); g.lineTo(a + (inner / m) * 0.6, gy);
      }
    }
  } else {
    const m = Math.max(2, Math.round(L / T / 1.4));
    for (let k = 0; k < m; k++) {
      const a = x - inner / 2 + (inner * (k + noise(k + n * 90) * 0.35)) / m; const gy = y + (k % 2 ? 0.02 : 0.24) * T;
      g.moveTo(a, gy); g.lineTo(a + (inner / m) * 0.55, gy);
    }
  }
  g.stroke();
  if (roll === null) {
    // a knot in the bark, a cushion of moss on it, and on some a small mushroom (brown: nothing here is a berry's red)
    const kx = x + (n - 0.5) * inner * 0.5;
    g.fillStyle = pal.logLip; g.beginPath(); oval(g, kx, y - T * 0.02, T * 0.17, T * 0.13); g.fill();
    g.fillStyle = pal.logLight; g.beginPath(); oval(g, kx, y - T * 0.03, T * 0.08, T * 0.055); g.fill();
    const mx = x + (n < 0.5 ? 1 : -1) * inner * 0.33;
    g.fillStyle = pal.shrubLip; g.beginPath(); g.moveTo(mx - T * 0.5, y - T * 0.26); g.quadraticCurveTo(mx - T * 0.3, y + T * 0.1, mx - T * 0.1, y - T * 0.12); g.quadraticCurveTo(mx + T * 0.12, y + T * 0.14, mx + T * 0.5, y - T * 0.26); g.quadraticCurveTo(mx, y - T * 0.78, mx - T * 0.5, y - T * 0.26); g.fill();
    g.fillStyle = pal.shrub; g.beginPath(); oval(g, mx, y - T * 0.4, T * 0.42, T * 0.15); g.fill();
    if (n > 0.6 || L > T * 5) {
      const hx = x - (mx - x) * 0.7; const q = T * 0.2;
      g.fillStyle = pal.grove.stem; g.beginPath(); g.roundRect(hx - q * 0.32, y - T * 0.6, q * 0.64, q * 1.5, q * 0.2); g.fill();
      g.fillStyle = pal.grove.cap[0]; g.beginPath(); g.moveTo(hx - q, y - T * 0.52); g.bezierCurveTo(hx - q, y - T * 0.86, hx + q, y - T * 0.86, hx + q, y - T * 0.52); g.closePath(); g.fill();
      g.fillStyle = pal.grove.cap[1]; g.beginPath(); oval(g, hx - q * 0.3, y - T * 0.66, q * 0.28, q * 0.16); g.fill();
    }
  }
  // the cut ends with their rings (on a rolling one a notch that turns with it)
  for (let side = -1; side <= 1; side += 2) {
    const ex = x + side * (L / 2 - T * 0.2);
    g.fillStyle = pal.logRing; g.beginPath(); g.ellipse(ex, y, T * 0.24, T * 0.5, 0, 0, TAU); g.fill();
    g.fillStyle = pal.logEnd; g.beginPath(); g.ellipse(ex + side * T * 0.01, y, T * 0.19, T * 0.43, 0, 0, TAU); g.fill();
    g.strokeStyle = pal.logRing; g.lineWidth = Math.max(1, T * 0.055);
    g.beginPath(); oval(g, ex, y, T * 0.12, T * 0.28); oval(g, ex, y, T * 0.05, T * 0.12);
    if (roll !== null) { g.moveTo(ex, y); g.lineTo(ex + Math.cos(roll) * T * 0.17, y + Math.sin(roll) * T * 0.4); }
    g.stroke();
  }
}

/** A round bush, `R` about half its width: its lip, three clumps, light and leaves on them, and white flowers on some. */
export function drawBush(g: G, pal: Palette, x: number, y: number, R: number, n: number) {
  g.fillStyle = pal.shadow;
  g.beginPath(); g.ellipse(x + R * 0.12, y + R * 0.58, R * 1.28, R * 0.5, 0, 0, TAU); g.fill();
  const clumps = (dx: number, dy: number, k: number) => { g.beginPath(); dot(g, x - R * 0.5 + dx, y + R * 0.12 + dy, R * 0.68 * k); dot(g, x + R * 0.5 + dx, y + R * 0.15 + dy, R * 0.64 * k); dot(g, x + dx, y - R * 0.27 + dy, R * 0.8 * k); g.fill(); };
  g.fillStyle = pal.shrubLip; clumps(0, R * 0.2, 1);
  g.fillStyle = pal.shrub; clumps(0, 0, 1);
  g.fillStyle = pal.shrubLight;
  g.beginPath(); dot(g, x - R * 0.26, y - R * 0.52, R * 0.32); dot(g, x - R * 0.72, y - R * 0.05, R * 0.17); dot(g, x + R * 0.58, y - R * 0.1, R * 0.2); g.fill();
  // leaves: small strokes with two rounded sides
  g.fillStyle = pal.shrubLip;
  g.beginPath();
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU + n * 6; const lx = x + Math.cos(a) * R * 0.62; const ly = y + Math.sin(a) * R * 0.5 + R * 0.06; const l = R * 0.15;
    g.moveTo(lx - l, ly); g.quadraticCurveTo(lx, ly - l * 0.95, lx + l, ly); g.quadraticCurveTo(lx, ly + l * 0.95, lx - l, ly);
  }
  g.fill();
  if (n < 0.45) return;
  for (let i = 0; i < 3; i++) {
    const fx = x + [-0.42, 0.3, 0.05][i]! * R; const fy = y + [0.14, 0.22, -0.5][i]! * R; const q = R * 0.08;
    g.fillStyle = pal.flowers[2]!; g.beginPath(); for (let k = 0; k < 5; k++) dot(g, fx + Math.cos((k / 5) * TAU + i) * q * 1.3, fy + Math.sin((k / 5) * TAU + i) * q * 1.3, q); g.fill();
    g.fillStyle = pal.flowers[1]!; g.beginPath(); dot(g, fx, fy, q * 0.8); g.fill();
  }
}

/** The rock's outline: eight corners, the lower ones flatter; [x, y] in its radius. */
const CORNERS = [[-1, 0.12], [-0.82, -0.44], [-0.32, -0.8], [0.34, -0.82], [0.86, -0.42], [1.02, 0.14], [0.68, 0.6], [-0.62, 0.62]] as const;

/** A rock, `R` about half its width: a cut stone with its lit top, its two darker sides, a crack and some moss. */
export function drawRock(g: G, pal: Palette, x: number, y: number, R: number, n: number) {
  const flip = n < 0.5 ? -1 : 1;
  const at = (i: number, k = 1, dy = 0) => { const [cx, cy] = CORNERS[i]!; const w = 0.94 + noise(i + n * 300) * 0.12; g.lineTo(x + cx * flip * R * k * w, y + (cy * k * w + dy) * R); };
  const shape = (k: number, dy: number) => { g.beginPath(); for (let i = 0; i < 8; i++) at(i, k, dy); g.closePath(); g.fill(); };
  g.lineJoin = 'round';
  g.fillStyle = pal.shadow;
  g.beginPath(); g.ellipse(x + R * 0.12, y + R * 0.52, R * 1.22, R * 0.5, 0, 0, TAU); g.fill();
  g.fillStyle = g.strokeStyle = pal.rockLip; g.lineWidth = R * 0.16;
  shape(0.96, 0.14); g.stroke();
  g.fillStyle = g.strokeStyle = pal.rock;
  shape(0.94, -0.02); g.stroke();
  // its lit top, and a small face beside it
  g.fillStyle = g.strokeStyle = pal.rockLight; g.lineWidth = R * 0.1;
  g.beginPath(); for (const [px, py] of [[-0.62, -0.38], [-0.24, -0.68], [0.3, -0.7], [0.5, -0.36], [0.02, -0.14]] as const) g.lineTo(x + px * R, y + py * R); g.closePath(); g.fill(); g.stroke();
  g.strokeStyle = pal.rockLip; g.lineWidth = Math.max(1, R * 0.06); g.lineCap = 'round';
  g.beginPath(); g.moveTo(x + R * 0.02, y - R * 0.14); g.lineTo(x + R * 0.1, y + R * 0.2); g.lineTo(x - R * 0.06, y + R * 0.42); g.moveTo(x + R * 0.1, y + R * 0.2); g.lineTo(x + R * 0.36, y + R * 0.36); g.stroke();
  // moss at its foot and two pebbles
  g.fillStyle = pal.shrub;
  g.beginPath(); dot(g, x - flip * R * 0.72, y + R * 0.4, R * 0.2); dot(g, x - flip * R * 0.48, y + R * 0.56, R * 0.17); dot(g, x - flip * R * 0.86, y + R * 0.2, R * 0.12); g.fill();
  g.fillStyle = pal.rock; g.beginPath(); oval(g, x + flip * R * 1.02, y + R * 0.66, R * 0.15, R * 0.11); oval(g, x + flip * R * 0.76, y + R * 0.8, R * 0.09, R * 0.07); g.fill();
}

/** A puddle, `R` half its width: its wet edge, the water, the sky's light in it, and rings that open slowly (`t` in ms; under reduced motion one still ring). */
export function drawPuddle(g: G, pal: Palette, x: number, y: number, R: number, n: number, t: number | null) {
  const f = n < 0.5 ? -1 : 1;
  const pool = (k: number) => { g.beginPath(); oval(g, x, y, R * k, R * 0.64 * k); oval(g, x + f * R * 0.52, y + R * 0.28, R * 0.44 * k, R * 0.32 * k); oval(g, x - f * R * 0.56, y - R * 0.22, R * 0.36 * k, R * 0.26 * k); g.fill(); };
  g.fillStyle = pal.wet; pool(1.09);
  g.fillStyle = pal.waterLip; pool(1);
  g.save(); g.translate(0, R * 0.05); g.fillStyle = pal.water; pool(0.93); g.restore();
  g.fillStyle = pal.waterLight;
  g.beginPath(); oval(g, x - R * 0.34, y - R * 0.26, R * 0.32, R * 0.085, -0.2); oval(g, x + R * 0.06, y - R * 0.38, R * 0.09, R * 0.045); oval(g, x + R * 0.44, y + R * 0.36, R * 0.2, R * 0.05, -0.1); g.fill();
  g.strokeStyle = pal.waterLight; g.lineWidth = Math.max(1, R * 0.045);
  const k = t === null ? 0.5 : (t / 2200 + n) % 1;
  g.globalAlpha = Math.min(1, (1 - k) * 1.4) * 0.8;
  g.beginPath(); oval(g, x + R * 0.12, y + R * 0.06, R * 0.42 * k + R * 0.04, (R * 0.42 * k + R * 0.04) * 0.55); g.stroke();
  g.globalAlpha = 1;
}

/** A hedgehog at (x, y) going `dir` (−1 left, 1 right), seen from above: two rows of spikes over a brown back, a pale face with its nose ahead. `step` swings its feet. */
export function drawHog(g: G, pal: Palette, x: number, y: number, R: number, dir: number, step: number) {
  g.fillStyle = pal.shadow;
  g.beginPath(); g.ellipse(x + R * 0.1, y + R * 0.6, R * 1.35, R * 0.55, 0, 0, TAU); g.fill();
  g.save();
  g.translate(x, y); g.scale(dir, 1);
  g.fillStyle = pal.hogFace;
  g.beginPath();
  for (let i = 0; i < 4; i++) oval(g, (i < 2 ? 0.52 : -0.55) * R + (i % 3 ? -1 : 1) * step, (i % 2 ? 1 : -1) * R * 0.78, R * 0.2, R * 0.14);
  g.fill();
  // the face: two ears, the pointed snout and its nose, cheeks
  g.fillStyle = pal.hog; g.beginPath(); dot(g, R * 0.62, -R * 0.42, R * 0.19); dot(g, R * 0.62, R * 0.42, R * 0.19); g.fill();
  g.fillStyle = pal.hogFace;
  g.beginPath(); g.moveTo(R * 0.4, -R * 0.52); g.quadraticCurveTo(R * 1, -R * 0.5, R * 1.44, -R * 0.09); g.quadraticCurveTo(R * 1.5, 0, R * 1.44, R * 0.09); g.quadraticCurveTo(R * 1, R * 0.5, R * 0.4, R * 0.52); g.closePath(); g.fill();
  g.fillStyle = pal.cast.earPink; g.beginPath(); dot(g, R * 0.86, -R * 0.33, R * 0.09); dot(g, R * 0.86, R * 0.33, R * 0.09); g.fill();
  g.fillStyle = pal.cast.ink; g.beginPath(); dot(g, R * 1.46, 0, R * 0.14); dot(g, R * 1.04, -R * 0.2, R * 0.08); dot(g, R * 1.04, R * 0.2, R * 0.08); g.fill();
  // the coat
  for (let ring = 0; ring < 2; ring++) {
    const k = ring ? 0.72 : 1;
    g.fillStyle = ring ? pal.hog : pal.hogSpike;
    g.beginPath();
    for (let i = 0; i <= 18; i++) { const a = 0.72 + (i / 18) * (TAU - 1.44); const d = R * k * (i % 2 ? 1.24 : 0.95); g.lineTo(-R * 0.14 + Math.cos(a) * d, Math.sin(a) * d * 0.84); }
    g.lineTo(R * 0.5 * k, 0); g.closePath(); g.fill();
  }
  g.strokeStyle = pal.hogSpike; g.lineWidth = Math.max(1, R * 0.09); g.lineCap = 'round';
  g.beginPath(); for (const [sx, sy] of [[0.1, -0.24], [0.1, 0.24], [-0.24, 0], [-0.3, -0.36], [-0.3, 0.36], [-0.62, -0.16], [-0.62, 0.18]] as const) { g.moveTo(sx * R, sy * R); g.lineTo((sx - 0.2) * R, sy * R * 1.12); } g.stroke();
  g.restore();
}

/**
 * A low bough on its two forked posts, `L` long, its feet at `y` and its branch at `by`: leaves all along it in two
 * greens, flowers among them and short vines that hang (and swing a little: `sway`), so it reads as something over the path.
 */
export function drawBough(g: G, pal: Palette, x: number, y: number, by: number, L: number, cell: number, id: number, clumps: number, sway: number) {
  const pw = cell * 0.1;
  for (let side = -1; side <= 1; side += 2) {
    const px = x + (side * L) / 2;
    g.fillStyle = pal.logLip; g.beginPath(); g.roundRect(px - pw / 2, by, pw, y - by, pw * 0.4); g.fill();
    g.fillStyle = pal.post; g.beginPath(); g.roundRect(px - pw / 2, by, pw * 0.66, y - by, pw * 0.3); g.fill();
    g.strokeStyle = pal.post; g.lineWidth = pw * 0.55; g.lineCap = 'round';
    g.beginPath(); g.moveTo(px, by + cell * 0.08); g.lineTo(px + side * cell * 0.09, by - cell * 0.12); g.moveTo(px, by + cell * 0.08); g.lineTo(px - side * cell * 0.08, by - cell * 0.12); g.stroke();
    // a tuft at its foot
    g.fillStyle = pal.shrubLip; g.beginPath(); dot(g, px - cell * 0.05, y, cell * 0.05); dot(g, px + cell * 0.05, y + cell * 0.01, cell * 0.045); g.fill();
  }
  // the vines, behind the leaves
  g.strokeStyle = pal.shrubLip; g.lineWidth = Math.max(1.2, cell * 0.025); g.lineCap = 'round';
  g.beginPath();
  for (let i = 0; i < clumps; i++) {
    if (noise(id * 17 + i) < 0.4) continue;
    const vx = x + ((i + 0.5) / clumps - 0.5) * L * 0.9; const l = cell * (0.17 + noise(id * 19 + i) * 0.08);
    g.moveTo(vx, by); g.quadraticCurveTo(vx + sway * cell * 0.02, by + l * 0.6, vx + sway * cell * 0.05, by + l);
  }
  g.stroke();
  g.fillStyle = pal.leaf; g.beginPath();
  for (let i = 0; i < clumps; i++) {
    if (noise(id * 17 + i) < 0.4) continue;
    dot(g, x + ((i + 0.5) / clumps - 0.5) * L * 0.9 + sway * cell * 0.05, by + cell * (0.17 + noise(id * 19 + i) * 0.08), cell * 0.035);
  }
  g.fill();
  g.fillStyle = pal.logLip; g.beginPath(); g.roundRect(x - L / 2 - pw, by - cell * 0.05, L + pw * 2, cell * 0.13, cell * 0.06); g.fill();
  g.fillStyle = pal.log; g.beginPath(); g.roundRect(x - L / 2 - pw, by - cell * 0.065, L + pw * 2, cell * 0.105, cell * 0.05); g.fill();
  for (let k = 0; k < 3; k++) {
    g.fillStyle = k === 0 ? pal.shrubLip : k === 1 ? pal.leaf : pal.leafLight;
    g.beginPath();
    for (let i = 0; i < clumps; i++) {
      const lx = x + ((i + 0.5) / clumps - 0.5) * L * 0.96;
      const r = cell * (0.13 + noise(id * 31 + i) * 0.045); const ly = by - cell * 0.03 + (i % 2 ? -cell * 0.045 : cell * 0.02);
      if (k === 0) { dot(g, lx, ly + cell * 0.028, r); dot(g, lx + r * 0.95, ly + cell * 0.028, r * 0.62); }
      else if (k === 1) { dot(g, lx, ly, r); dot(g, lx + r * 0.95, ly, r * 0.6); }
      else dot(g, lx - r * 0.28, ly - r * 0.3, r * 0.42);
    }
    g.fill();
  }
  // a few white flowers
  for (let i = 0; i < clumps; i++) {
    if (noise(id * 23 + i) < 0.55) continue;
    const fx = x + ((i + 0.8) / clumps - 0.5) * L * 0.92; const fy = by + cell * 0.01; const q = cell * 0.024;
    g.fillStyle = pal.flowers[2]!; g.beginPath(); for (let k = 0; k < 5; k++) dot(g, fx + Math.cos((k / 5) * TAU) * q * 1.3, fy + Math.sin((k / 5) * TAU) * q * 1.3, q); g.fill();
    g.fillStyle = pal.flowers[1]!; g.beginPath(); dot(g, fx, fy, q * 0.8); g.fill();
  }
}

/** Small quiet things on the path by place: pebbles and tufts creeping in over its sides; in the forest also roots and fallen needles. */
export function drawPathBits(g: G, pal: Palette, v: View, place: Place) {
  const { cell } = v;
  const step = 2.6;
  const first = Math.floor((v.cam - (v.y1 - v.run) / v.m) / step) - 2;
  const last = Math.ceil((v.cam + (v.run - v.y0) / v.m) / step) + 1;
  const wide = v.right - v.left;
  g.fillStyle = pal.pebble;
  g.beginPath();
  for (let k = first; k <= last; k++) {
    const key = k * 11 + 400; const y = v.run - ((k + noise(key)) * step - v.cam) * v.m;
    if (noise(key + 1) < 0.62) { const x = v.left + wide * (0.05 + noise(key + 2) * 0.9); const r = cell * (0.022 + noise(key + 3) * 0.022); oval(g, x, y, r * 1.25, r); if (noise(key + 4) < 0.5) oval(g, x + r * 2.6, y + r * 1.2, r * 0.8, r * 0.6); }
    if (place === 3) { const x = v.left + wide * noise(key + 5); const a = noise(key + 7) * Math.PI; oval(g, x, y, cell * 0.055, cell * 0.011, a); oval(g, x + Math.cos(a) * cell * 0.03, y + Math.sin(a) * cell * 0.03, cell * 0.045, cell * 0.011, a + 0.6); }
  }
  g.fill();
  if (place === 3) {
    // roots that come out of the ground at the path's sides
    g.strokeStyle = pal.pathEdge; g.lineCap = 'round'; g.lineWidth = cell * 0.055;
    g.beginPath();
    for (let k = first; k <= last; k++) {
      const key = k * 13 + 700; if (noise(key) < 0.6) continue;
      const s = k & 1 ? 1 : -1; const x = s > 0 ? v.left : v.right; const y = v.run - ((k + 0.5) * step - v.cam) * v.m; const l = cell * (0.22 + noise(key + 1) * 0.22);
      g.moveTo(x - s * cell * 0.05, y); g.quadraticCurveTo(x + s * l * 0.5, y - cell * 0.07, x + s * l, y + cell * 0.05); g.moveTo(x + s * l * 0.45, y - cell * 0.03); g.lineTo(x + s * l * 0.7, y - cell * 0.12);
    }
    g.stroke();
    return;
  }
  // grass over the edges, in the ground's own green
  g.fillStyle = pal.ground[place];
  g.beginPath();
  for (let k = first; k <= last; k++) for (let side = 0; side < 2; side++) {
    const key = k * 17 + side * 5 + 900; if (noise(key) < 0.4) continue;
    const s = side ? -1 : 1; const x = (side ? v.right : v.left) - s * cell * 0.09; const y = v.run - ((k + noise(key + 1)) * step - v.cam) * v.m; const d = cell * (0.13 + noise(key + 2) * 0.1);
    g.moveTo(x, y - d * 1.9); g.quadraticCurveTo(x + s * d * 0.1, y - d, x + s * d * 0.8, y - d * 0.75); g.quadraticCurveTo(x + s * d * 1.25, y, x + s * d * 0.75, y + d * 0.7); g.quadraticCurveTo(x + s * d * 0.1, y + d, x, y + d * 1.9); g.closePath();
  }
  g.fill();
}

/** The finish: two rows of squares across the path and a string of pennants between two posts. `sway` moves the pennants. */
export function drawFinish(g: G, pal: Palette, left: number, right: number, y: number, cell: number, sway: number) {
  const cols = 10; const sq = (right - left) / cols;
  for (let col = 0; col < cols; col++) for (let row = 0; row < 2; row++) { g.fillStyle = pal.check[(col + row) % 2]!; g.fillRect(left + col * sq, y - (row + 1) * sq, sq + 0.5, sq + 0.5); }
  const a = left - cell * 0.12; const b = right + cell * 0.12; const top = y - cell * 0.98;
  for (const x of [a, b]) {
    g.fillStyle = pal.shadow; g.beginPath(); g.ellipse(x + cell * 0.05, y + cell * 0.02, cell * 0.14, cell * 0.06, 0, 0, TAU); g.fill();
    g.fillStyle = pal.logLip; g.beginPath(); g.roundRect(x - cell * 0.055, top, cell * 0.11, y - top + cell * 0.03, cell * 0.05); g.fill();
    g.fillStyle = pal.log; g.beginPath(); g.roundRect(x - cell * 0.055, top, cell * 0.075, y - top + cell * 0.03, cell * 0.04); g.fill();
    g.fillStyle = pal.goldShade; g.beginPath(); dot(g, x, top - cell * 0.02, cell * 0.11); g.fill();
    g.fillStyle = pal.gold; g.beginPath(); dot(g, x - cell * 0.012, top - cell * 0.035, cell * 0.088); g.fill();
  }
  const at = (t: number) => [a + (b - a) * t, top + cell * 0.1 + Math.sin(t * Math.PI) * cell * 0.17] as const;
  g.strokeStyle = pal.logLip; g.lineWidth = Math.max(1.5, cell * 0.025);
  g.beginPath(); for (let i = 0; i <= 12; i++) g.lineTo(...at(i / 12)); g.stroke();
  const colors = [pal.power.magnet, pal.gold, pal.power.shield, pal.leaf, pal.power.slow];
  for (let i = 0; i < 11; i++) {
    const [x0, y0] = at((i + 0.12) / 11); const [x1, y1] = at((i + 0.88) / 11); const lean = Math.sin(sway + i * 0.8) * cell * 0.03;
    g.fillStyle = colors[i % 5]!; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.lineTo((x0 + x1) / 2 + lean, (y0 + y1) / 2 + cell * 0.22); g.closePath(); g.fill();
  }
}

/** The kite's sign: a small kite and its tail. */
export const kiteSign = (g: G, r: number, ink: string, face: string) => {
  g.fillStyle = ink;
  g.beginPath(); g.moveTo(r * 0.16, -r * 0.66); g.lineTo(r * 0.56, -r * 0.18); g.lineTo(r * 0.04, r * 0.3); g.lineTo(-r * 0.36, -r * 0.3); g.closePath(); g.fill();
  g.lineWidth = r * 0.12;
  g.beginPath(); g.moveTo(r * 0.04, r * 0.3); g.quadraticCurveTo(-r * 0.06, r * 0.62, -r * 0.28, r * 0.46); g.quadraticCurveTo(-r * 0.46, r * 0.36, -r * 0.56, r * 0.58); g.stroke();
  g.strokeStyle = face; g.lineWidth = r * 0.08;
  g.beginPath(); g.moveTo(r * 0.16, -r * 0.66); g.lineTo(r * 0.04, r * 0.3); g.moveTo(r * 0.56, -r * 0.18); g.lineTo(-r * 0.36, -r * 0.3); g.stroke();
};

/** The kite over the runner's head at (0, 0), `u` the runner's unit: a wide cloth in four colours, its two strings down to the hands at `hands`, and a tail with bows. `t` moves the tail (0: still). */
export function drawKite(g: G, pal: Palette, u: number, hands: number, t: number) {
  const w = u * 1.4; const nose = -u * 1.3; const tail = u * 0.85;
  g.lineJoin = g.lineCap = 'round';
  g.strokeStyle = pal.logLip; g.lineWidth = Math.max(1.5, u * 0.07);
  g.beginPath(); for (const s of [-1, 1]) { g.moveTo(s * u * 0.95, -u * 0.1); g.lineTo(s * u * 0.62, hands); } g.stroke();
  // the tail streams back past the runner's side, a bow at every bend
  const bend = (k: number) => [u * (1.0 + k * 0.16) + Math.sin(t * 5 - k * 1.5) * u * 0.16, tail + u * (0.1 + k * 0.52)] as const;
  g.beginPath(); g.moveTo(w * 0.42, u * 0.05); for (let k = 0; k <= 4; k++) g.lineTo(...bend(k)); g.stroke();
  const colors = [pal.gold, pal.power.shield, pal.leaf, pal.power.magnet];
  for (let k = 1; k <= 4; k++) { const [x, y] = bend(k); const b = u * 0.17; g.fillStyle = colors[k - 1]!; g.beginPath(); g.moveTo(x - b, y - b * 0.7); g.lineTo(x + b, y + b * 0.7); g.lineTo(x + b, y - b * 0.7); g.lineTo(x - b, y + b * 0.7); g.closePath(); g.fill(); }
  const cloth = (dy: number, four: readonly string[]) => {
    const at = [[0, nose], [w, 0], [0, tail], [-w, 0]] as const;
    for (let i = 0; i < 4; i++) { const a = at[i]!; const b = at[(i + 1) % 4]!; g.fillStyle = four[i]!; g.beginPath(); g.moveTo(0, -u * 0.12 + dy); g.lineTo(a[0], a[1] + dy); g.quadraticCurveTo((a[0] + b[0]) * 0.48, (a[1] + b[1]) * 0.48 + dy, b[0], b[1] + dy); g.closePath(); g.fill(); }
  };
  cloth(u * 0.12, [pal.logLip, pal.logLip, pal.logLip, pal.logLip]);
  cloth(0, [pal.power.kite, pal.gold, pal.power.kite, pal.gold]);
  g.strokeStyle = pal.log; g.lineWidth = Math.max(1.5, u * 0.08);
  g.beginPath(); g.moveTo(0, nose); g.lineTo(0, tail); g.moveTo(-w, 0); g.lineTo(0, -u * 0.12); g.lineTo(w, 0); g.stroke();
}

/** A feast on the path (engine `spawnFeast`), from `from` to `to` metres: petals strewn over the sand and balloons along both sides. */
export function drawFeast(g: G, pal: Palette, v: View, from: number, to: number, now: number) {
  const { cell } = v;
  const colors = [pal.power.magnet, pal.gold, pal.power.shield, pal.leaf, pal.power.slow];
  const y = (z: number) => v.run - (z - v.cam) * v.m;
  for (let i = 0; i < 90; i++) {
    const z = from + noise(i * 7 + 3) * (to - from); const py = y(z);
    if (py < v.y0 - cell || py > v.y1 + cell) continue;
    const x = v.left + (0.06 + noise(i * 11 + 5) * 2.88) * cell;
    g.fillStyle = colors[i % 5]!; g.globalAlpha = 0.6;
    g.beginPath(); oval(g, x, py, cell * 0.055, cell * 0.032, noise(i + 60) * TAU); g.fill();
  }
  g.globalAlpha = 1;
  for (let k = 0; ; k++) {
    const z = from + 1 + k * 5.2;
    if (z > to) break;
    const py = y(z);
    if (py < v.y0 - cell * 2 || py > v.y1 + cell * 2) continue;
    for (const s of [-1, 1]) {
      const room = s < 0 ? v.left - v.x0 : v.x1 - v.right;
      const x = (s < 0 ? v.left : v.right) + s * Math.min(cell * 0.42, room * 0.5);
      g.fillStyle = pal.shadow; g.beginPath(); oval(g, x, py + cell * 0.04, cell * 0.16, cell * 0.06); g.fill();
      for (let b = 0; b < 3; b++) {
        const sway = now ? Math.sin(now / 700 + k * 1.3 + b * 2) * cell * 0.03 : 0;
        const bx = x + (b - 1) * cell * 0.17 + sway; const by = py - cell * (b === 1 ? 0.74 : 0.55); const r = cell * 0.13;
        g.strokeStyle = pal.logLip; g.lineWidth = Math.max(1, cell * 0.018);
        g.beginPath(); g.moveTo(x, py); g.quadraticCurveTo(x, by + r * 2, bx, by + r); g.stroke();
        g.fillStyle = colors[(k * 3 + b + (s > 0 ? 1 : 0)) % 5]!;
        g.beginPath(); oval(g, bx, by, r, r * 1.2); g.fill();
        g.fillStyle = '#ffffff'; g.globalAlpha = 0.55; g.beginPath(); oval(g, bx - r * 0.35, by - r * 0.45, r * 0.2, r * 0.32, 0.5); g.fill(); g.globalAlpha = 1;
      }
    }
  }
}

/** Butterflies over the grass beside the path, each about a place of its own along it (none under reduced motion). */
export function drawButterflies(g: G, pal: Palette, v: View, now: number) {
  const { cell } = v;
  const step = 19;
  const first = Math.floor((v.cam - (v.y1 - v.run) / v.m) / step) - 1;
  const last = Math.ceil((v.cam + (v.run - v.y0) / v.m) / step);
  for (let k = first; k <= last; k++) {
    const s = noise(k * 3 + 800) < 0.5 ? -1 : 1; const room = s > 0 ? v.x1 - v.right : v.left - v.x0;
    const t = now / 1000 + k * 2.1;
    const x = (s > 0 ? v.right : v.left) + s * (Math.min(room * 0.55, cell * 1.4) + Math.sin(t * 0.7) * Math.min(cell * 0.35, room * 0.3));
    const y = v.run - ((k + 0.5) * step - v.cam) * v.m + Math.sin(t * 1.1) * cell * 0.3;
    const q = cell * 0.075; const flap = 0.25 + 0.75 * Math.abs(Math.sin(now / 130 + k));
    g.fillStyle = pal.shadow; g.beginPath(); oval(g, x + cell * 0.08, y + cell * 0.2, q * 1.4 * flap, q * 0.5); g.fill();
    g.fillStyle = pal.flowers[(k & 1) * 3]!;
    g.beginPath(); for (let w = -1; w <= 1; w += 2) { oval(g, x + w * q * 0.95 * flap, y - q * 0.5, q * flap, q * 0.85, w * 0.35); oval(g, x + w * q * 0.75 * flap, y + q * 0.6, q * 0.72 * flap, q * 0.6, -w * 0.3); } g.fill();
    g.fillStyle = pal.logLip; g.beginPath(); g.roundRect(x - q * 0.16, y - q * 0.9, q * 0.32, q * 1.9, q * 0.16); g.fill();
  }
}

/** A five-pointed star about (x, y), `r` to its points, on the current path. */
export function star(g: G, x: number, y: number, r: number) {
  for (let k = 0; k < 10; k++) {
    const a = -Math.PI / 2 + (k / 10) * TAU; const d = k % 2 ? r * 0.48 : r;
    if (k) g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); else g.moveTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  g.closePath();
}
