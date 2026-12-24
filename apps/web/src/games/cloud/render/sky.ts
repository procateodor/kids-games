import { TAU, noise } from '../../kit/canvas';
import type { Place } from '../../kit/place';
import type { Palette } from './palette';

/** What is far away and what grows on the ground, by place along the sky (no state). */

type G = CanvasRenderingContext2D;
/** What is on screen, in the box's coordinates, the cell's size and the time in seconds (0 with reduced motion). */
export interface Seen { x0: number; x1: number; y0: number; y1: number; cell: number; t: number }
const dot = (g: G, x: number, y: number, r: number) => { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); };

/** Stars at night, some of them twinkling slowly. */
export function drawStars(ctx: G, pal: Palette, b: Seen, foot: number) {
  ctx.fillStyle = pal.white;
  for (let k = 0; k < 28; k++) {
    ctx.globalAlpha = 0.32 + (b.t ? 0.22 * Math.sin(b.t * 0.85 + k * 2.1) : 0);
    ctx.beginPath(); ctx.arc(b.x0 + noise(k * 3 + 400) * (b.x1 - b.x0), b.y0 + noise(k * 3 + 401) * (foot - b.y0), b.cell * (0.02 + noise(k * 3 + 402) * 0.03), 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** The sun in its light, or the moon with its face. */
export function drawSun(ctx: G, pal: Palette, x: number, y: number, r: number) {
  ctx.fillStyle = pal.sun;
  ctx.globalAlpha = 0.2;
  ctx.beginPath(); ctx.arc(x, y, r * 1.42, 0, TAU); ctx.fill();
  ctx.globalAlpha = 1;
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  if (!pal.dark) return;
  ctx.fillStyle = pal.sky;
  ctx.globalAlpha = 0.22;
  ctx.beginPath(); dot(ctx, x - r * 0.3, y - r * 0.26, r * 0.2); dot(ctx, x + r * 0.36, y + r * 0.1, r * 0.15); dot(ctx, x - r * 0.1, y + r * 0.5, r * 0.11); ctx.fill();
  ctx.globalAlpha = 1;
}

/** Hills `wide` cells across at a share of the camera's pace; `each` is told every hill's top, for what stands on it. */
export function drawHills(ctx: G, color: string, b: Seen, cam: number, pace: number, wide: number, least: number, more: number, seed: number, ground: number, each?: (x: number, y: number, k: number) => void) {
  const { cell } = b;
  const by = cam * pace;
  const first = Math.floor((by + b.x0 / cell) / wide) - 1;
  ctx.fillStyle = color;
  ctx.beginPath();
  const tops = (f: (x: number, tall: number, k: number) => void) => { for (let k = first; (k * wide - by) * cell < b.x1 + cell; k++) f((k * wide - by) * cell, cell * (least + noise(k * 13 + seed) * more), k); };
  tops((x, tall) => { ctx.moveTo(x - wide * cell * 0.12, ground + 1); ctx.quadraticCurveTo(x + wide * cell * 0.5, ground - tall * 2, x + wide * cell * 1.12, ground + 1); });
  ctx.fill();
  if (each) tops((x, tall, k) => each(x + wide * cell * 0.5, ground - tall, k));
}

/** A row of far trees along the hills' feet: round ones and slim ones, bent over where it blows. */
export function drawFarTrees(ctx: G, pal: Palette, b: Seen, cam: number, pace: number, ground: number, bend: number) {
  const { cell } = b;
  const by = cam * pace;
  const gap = 1.2;
  for (let pass = 0; pass < 3; pass++) {
    ctx.fillStyle = pass === 0 ? pal.farTrunk : pass === 1 ? pal.tree : pal.treeLight;
    ctx.beginPath();
    for (let k = Math.floor((by + b.x0 / cell) / gap) - 1; ; k++) {
      const x = (k * gap + noise(k * 21) * 0.7 - by) * cell;
      if (x > b.x1 + cell) break;
      if (noise(k * 21 + 1) > 0.5) continue;
      const y = ground - cell * (0.02 + noise(k * 21 + 4) * 0.3);
      const u = cell * (0.24 + noise(k * 21 + 2) * 0.14);
      const dx = bend * u * (1 + (b.t ? 0.12 * Math.sin(b.t * 2 + k) : 0));
      const slim = noise(k * 21 + 3) < 0.35;
      if (pass === 0) { ctx.moveTo(x - u * 0.13, y); ctx.lineTo(x + dx * 0.5 - u * 0.1, y - u * 1.3); ctx.lineTo(x + dx * 0.5 + u * 0.1, y - u * 1.3); ctx.lineTo(x + u * 0.13, y); ctx.closePath(); }
      else if (slim) {
        if (pass === 1) { ctx.moveTo(x + dx + u * 0.55, y - u * 1.9); ctx.ellipse(x + dx, y - u * 1.9, u * 0.55, u * 1.35, bend * 0.25, 0, TAU); }
        else { ctx.moveTo(x + dx, y - u * 2.4); ctx.ellipse(x + dx - u * 0.18, y - u * 2.4, u * 0.17, u * 0.5, bend * 0.25, 0, TAU); }
      } else if (pass === 1) { dot(ctx, x + dx, y - u * 1.75, u * 0.95); dot(ctx, x + dx * 0.8 - u * 0.6, y - u * 1.4, u * 0.6); dot(ctx, x + dx * 0.8 + u * 0.6, y - u * 1.4, u * 0.6); }
      else dot(ctx, x + dx - u * 0.3, y - u * 2.05, u * 0.32);
    }
    ctx.fill();
  }
}

/** A cottage on a far hill, its foot at (x, y). */
export function drawHouse(ctx: G, pal: Palette, x: number, y: number, u: number, smoke: number) {
  ctx.fillStyle = pal.far;
  ctx.globalAlpha = 0.7;
  if (smoke) { ctx.beginPath(); for (let i = 0; i < 3; i++) { const f = (smoke * 0.25 + i / 3) % 1; dot(ctx, x + u * (0.32 + f * 0.5), y - u * (1.15 + f * 0.9), u * (0.06 + f * 0.12) * (f > 0.8 ? (1 - f) * 5 : 1)); } ctx.fill(); }
  ctx.globalAlpha = 1;
  ctx.fillStyle = pal.wall;
  ctx.beginPath(); ctx.rect(x - u * 0.5, y - u * 0.5, u, u * 0.75); ctx.fill();
  ctx.fillStyle = pal.roof;
  ctx.beginPath(); ctx.moveTo(x - u * 0.66, y - u * 0.46); ctx.lineTo(x - u * 0.34, y - u * 0.92); ctx.lineTo(x + u * 0.34, y - u * 0.92); ctx.lineTo(x + u * 0.66, y - u * 0.46); ctx.closePath(); ctx.rect(x + u * 0.2, y - u * 1.1, u * 0.14, u * 0.3); ctx.fill();
  ctx.fillStyle = pal.window;
  ctx.beginPath(); ctx.roundRect(x - u * 0.34, y - u * 0.32, u * 0.2, u * 0.2, u * 0.04); ctx.roundRect(x + u * 0.14, y - u * 0.32, u * 0.2, u * 0.2, u * 0.04); ctx.fill();
}

const STEP = 1.25;
/**
 * The ground under the sky: folds of land one in front of the other, bushes on their edges, and on each what grows in
 * its place: flowers and tufts, puddles with rings where the rain falls, sheaves of tall grass. `from` is the camera's
 * place at the box's left edge, in cells.
 */
export function drawGround(ctx: G, pal: Palette, b: Seen, place: Place, ground: number, from: number) {
  const { cell, x0, x1, t } = b;
  const deep = cell * 1.35;
  const rows = Math.max(1, Math.ceil((b.y1 - ground) / deep) + 1);
  const wave = (row: number, x: number) => {
    if (!row) return ground;
    const w = x / cell + from;
    return ground + deep * row + cell * (Math.sin(w * 0.55 + row * 2.1) * 0.2 + Math.sin(w * 0.23 + row * 4.7) * 0.24 - 0.28);
  };
  const lean = place === 3 ? 0.5 : 0;
  const first = Math.floor((from + x0 / cell) / STEP) - 1;
  for (let row = 0; row < rows; row++) {
    ctx.fillStyle = row % 2 ? pal.fold : pal.grass;
    ctx.beginPath();
    if (!row) ctx.rect(x0, ground, x1 - x0, b.y1 - ground);
    else { const step = cell * 0.5; ctx.moveTo(x0 - 1, b.y1); for (let x = x0 - 1; x < x1 + step; x += step) ctx.lineTo(x, wave(row, x)); ctx.lineTo(x1 + step, b.y1); ctx.closePath(); }
    ctx.fill();
    if (!row) { ctx.fillStyle = pal.grassEdge; ctx.fillRect(x0, ground, x1 - x0, Math.max(3, cell * 0.12)); }

    // bushes on the fold's edge
    for (let pass = 0; row && pass < 2; pass++) {
      ctx.fillStyle = pass ? pal.bushLight : pal.grassEdge;
      ctx.beginPath();
      for (let k = Math.floor(first / 2); ; k++) {
        const key = k * 19 + row * 53 + 7;
        const x = (k * STEP * 2 + noise(key) * 2 - from) * cell;
        if (x > x1 + cell) break;
        if (noise(key + 1) > 0.42) continue;
        const u = cell * (0.2 + noise(key + 2) * 0.1); const y = wave(row, x) + cell * 0.03;
        if (pass) { dot(ctx, x - u * 0.15, y - u * 0.75, u * 0.34); dot(ctx, x - u * 1.1, y - u * 0.35, u * 0.22); } else { dot(ctx, x, y - u * 0.45, u); dot(ctx, x - u, y - u * 0.1, u * 0.7); dot(ctx, x + u, y - u * 0.1, u * 0.7); ctx.rect(x - u * 1.7, y - u * 0.1, u * 3.4, u * 0.7); }
      }
      ctx.fill();
    }

    const each = (f: (x: number, y: number, size: number, kind: number, key: number, k: number) => void) => {
      for (let k = first; ; k++) {
        const key = k * 11 + row * 211;
        const x = (k * STEP + noise(key) * STEP * 0.8 - from) * cell;
        if (x > x1 + cell) return;
        const room = wave(row + 1, x) - wave(row, x) - cell * 0.12;
        f(x, wave(row, x) + room * (0.36 + noise(key + 2) * 0.6), cell * (0.22 + noise(key + 3) * 0.14), noise(key + 1), key, k);
      }
    };
    const wet = place === 2;
    if (wet) {
      // puddles, their light, and rings that open on them
      for (let pass = 0; pass < 2; pass++) {
        ctx.fillStyle = pass ? pal.far : pal.sky;
        ctx.beginPath();
        each((x, y, size, kind) => { if (kind >= 0.4) return; if (pass) ctx.roundRect(x - size, y - size * 0.12, size * 0.9, size * 0.13, size * 0.06); else { ctx.moveTo(x + size * 1.7, y); ctx.ellipse(x, y, size * 1.7, size * 0.46, 0, 0, TAU); } });
        ctx.fill();
      }
      ctx.strokeStyle = pal.rain; ctx.lineWidth = Math.max(1, cell * 0.03);
      each((x, y, size, kind, key) => {
        if (kind >= 0.4 || !t) return;
        const f = (t * 0.9 + noise(key + 5)) % 1;
        ctx.globalAlpha = 0.7 * (1 - f);
        ctx.beginPath(); ctx.ellipse(x + size * 0.5, y + size * 0.05, size * (0.15 + f * 0.8), size * (0.05 + f * 0.24), 0, 0, TAU); ctx.stroke();
      });
      ctx.globalAlpha = 1;
    }
    ctx.strokeStyle = pal.grassEdge; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(1.5, cell * 0.05);
    ctx.beginPath();
    each((x, y, size, kind, _key, k) => {
      if (wet && kind < 0.4) return;
      const s = lean + (t ? Math.sin(t * (lean ? 2.6 : 1.5) + k * 0.9) * 0.13 : 0);
      if (kind < 0.45 && !wet) { ctx.moveTo(x, y); ctx.lineTo(x + s * size, y - size); } else for (let a = -1; a <= 1; a++) { const q = a * 0.5 + s; ctx.moveTo(x + a * size * 0.12, y); ctx.lineTo(x + Math.sin(q) * size * 0.85, y - Math.cos(q) * size * 0.85); }
    });
    ctx.stroke();
    if (wet) continue;
    const n = pal.flowers.length;
    for (let c = 0; c <= n; c++) {
      ctx.fillStyle = c < n ? pal.flowers[c]! : pal.goldShade;
      ctx.beginPath();
      each((x, y, size, kind, key, k) => {
        if (kind >= 0.45) return;
        const which = Math.floor(noise(key + 4) * n);
        if (c < n && which !== c) return;
        const s = lean + (t ? Math.sin(t * (lean ? 2.6 : 1.5) + k * 0.9) * 0.13 : 0);
        const hx = x + s * size; const hy = y - size * 1.05; const r = Math.max(1.2, cell * 0.05);
        if (c === n) dot(ctx, hx, hy, r); else for (let i = 0; i < 5; i++) dot(ctx, hx + Math.cos((i / 5) * TAU + which) * r * 1.4, hy + Math.sin((i / 5) * TAU + which) * r * 1.4, r);
      });
      ctx.fill();
    }
  }
}
