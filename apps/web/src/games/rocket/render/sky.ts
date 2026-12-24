import { TAU, noise } from '../../kit/canvas';
import type { Place } from '../../kit/place';
import type { Palette } from './palette';

/** The places' far scenery and the ground, by place along the course (no state). `b`: what is seen, in the box's coordinates. */

type G = CanvasRenderingContext2D;
export interface Seen { x0: number; x1: number; y0: number; y1: number; cell: number; cam: number; now: number; still: boolean }

const dot = (g: G, x: number, y: number, r: number) => { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); };

/** Stars at night: a few, some of them twinkling slowly. */
export function drawStars(ctx: G, pal: Palette, b: Seen, foot: number) {
  ctx.fillStyle = pal.white;
  for (let k = 0; k < 28; k++) {
    ctx.globalAlpha = 0.32 + (b.still ? 0 : 0.22 * Math.sin(b.now / 1200 + k * 2.1));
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

/** Trees on the far hills, two sizes of round crowns and slim firs; `on` gives the hill's top at `x` (pixels), or NaN. */
export function drawFarTrees(ctx: G, pal: Palette, b: Seen, pace: number, on: (x: number) => number) {
  const { cell } = b;
  const by = b.cam * pace;
  const gap = 1.15;
  for (let pass = 0; pass < 3; pass++) {
    ctx.fillStyle = pass === 0 ? pal.trunk : pass === 1 ? pal.tree : pal.treeLight;
    ctx.beginPath();
    for (let k = Math.floor((by + b.x0 / cell) / gap) - 1; ; k++) {
      const x = (k * gap + noise(k * 21) * 0.7 - by) * cell;
      if (x > b.x1 + cell) break;
      if (noise(k * 21 + 1) > 0.52) continue;
      const y = on(x) + cell * 0.06;
      const u = cell * (0.24 + noise(k * 21 + 2) * 0.16);
      const fir = noise(k * 21 + 3) < 0.35;
      if (pass === 0) ctx.rect(x - u * 0.13, y - u * 1.2, u * 0.26, u * 1.2);
      else if (fir) {
        if (pass === 1) for (let i = 0; i < 2; i++) { const f = y - u * (0.6 + i * 0.95); const w = u * (0.85 - i * 0.22); ctx.moveTo(x - w, f); ctx.lineTo(x, f - u * 1.6); ctx.lineTo(x + w, f); ctx.closePath(); }
        else { ctx.moveTo(x - u * 0.1, y - u * 2.5); ctx.lineTo(x - u * 0.42, y - u * 1.65); ctx.lineTo(x - u * 0.12, y - u * 1.65); ctx.closePath(); }
      } else if (pass === 1) { dot(ctx, x, y - u * 1.75, u * 0.95); dot(ctx, x - u * 0.6, y - u * 1.4, u * 0.6); dot(ctx, x + u * 0.6, y - u * 1.4, u * 0.6); }
      else dot(ctx, x - u * 0.3, y - u * 2.05, u * 0.34);
    }
    ctx.fill();
  }
}

/** The ground: folds of land one in front of the other, and what grows on each. (Rows at set depths, so none moves as the picture follows the rocket up and down, D-158.) */
export function drawGround(ctx: G, pal: Palette, b: Seen, place: Place, ground: number, slack: number) {
  const { cell, x0, x1 } = b;
  const deep = cell * 1.5;
  const rows = Math.max(1, Math.ceil((b.y1 - ground) / deep) + 1);
  const wave = (row: number, x: number) => {
    if (!row) return ground;
    const w = x / cell + b.cam;
    return ground + deep * row + cell * (Math.sin(w * 0.55 + row * 2.1) * 0.24 + Math.sin(w * 0.23 + row * 4.7) * 0.3 - 0.35);
  };
  for (let row = 0; row < rows; row++) {
    ctx.fillStyle = pal.folds[row % pal.folds.length]!;
    ctx.beginPath();
    if (!row) ctx.rect(x0 - slack, ground, x1 - x0 + slack * 2, b.y1 + slack - ground);
    else {
      const step = cell * 0.5;
      ctx.moveTo(x0 - slack, b.y1 + slack);
      for (let x = x0 - slack; x < x1 + slack + step; x += step) ctx.lineTo(x, wave(row, x));
      ctx.lineTo(x1 + slack + step, b.y1 + slack);
      ctx.closePath();
    }
    ctx.fill();
    // (how deep the fold is at `x`: what grows there stands above the next one's edge)
    const room = (x: number) => wave(row + 1, x) - wave(row, x) - cell * 0.12;
    // the light along the fold's edge
    ctx.fillStyle = pal.tuft;
    if (!row) ctx.fillRect(x0 - slack, ground, x1 - x0 + slack * 2, Math.max(1.5, cell * 0.07));
    if (place === 2) growCave(ctx, pal, b, row, (x) => wave(row, x), room); else growMeadow(ctx, pal, b, row, (x) => wave(row, x), room, row === 2 && b.y1 - ground > cell * 3.6);
  }
}

const STEP = 1.45;
function growMeadow(ctx: G, pal: Palette, b: Seen, row: number, top: (x: number) => number, deep: (x: number) => number, lane: boolean) {
  const { cell } = b;
  const first = Math.floor((b.cam + b.x0 / cell) / STEP) - 1;
  const sway = (k: number) => (b.still ? 0 : Math.sin(b.now / 640 + k * 0.9) * 0.14);
  const each = (f: (x: number, y: number, size: number, kind: number, key: number, k: number) => void) => {
    for (let k = first; ; k++) {
      const key = k * 7 + row * 101;
      const x = (k * STEP + noise(key) * STEP * 0.8 - b.cam) * cell;
      if (x > b.x1 + cell) return;
      f(x, top(x) + deep(x) * (0.32 + noise(key + 2) * 0.62), cell * (0.22 + noise(key + 3) * 0.16), noise(key + 1), key, k);
    }
  };
  // bushes on the fold's edge (none where the village's lane goes, render/village.ts)
  for (let pass = lane ? 2 : 0; pass < 2; pass++) {
    ctx.fillStyle = pass ? pal.bushLight : pal.bush;
    ctx.beginPath();
    for (let k = Math.floor(first / 2); ; k++) {
      const key = k * 19 + row * 53 + 7;
      const x = (k * STEP * 2 + noise(key) * 2 - b.cam) * cell;
      if (x > b.x1 + cell) break;
      if (noise(key + 1) > (row ? 0.42 : 0.2)) continue;
      const u = cell * (0.2 + noise(key + 2) * 0.1); const y = top(x) + cell * 0.03;
      if (pass) { dot(ctx, x - u * 0.15, y - u * 0.75, u * 0.34); dot(ctx, x - u * 1.1, y - u * 0.35, u * 0.22); } else { dot(ctx, x, y - u * 0.45, u); dot(ctx, x - u, y - u * 0.1, u * 0.7); dot(ctx, x + u, y - u * 0.1, u * 0.7); ctx.rect(x - u * 1.7, y - u * 0.1, u * 3.4, u * 0.7); }
    }
    ctx.fill();
  }
  // blades and stems, then the flowers' heads by colour
  ctx.strokeStyle = pal.tuft; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(1.5, cell * 0.05);
  ctx.beginPath();
  each((x, y, size, kind, _key, k) => {
    const s = sway(k);
    if (kind < 0.45) { ctx.moveTo(x, y); ctx.lineTo(x + s * size, y - size); } else for (let a = -1; a <= 1; a++) { const t = a * 0.5 + s; ctx.moveTo(x + a * size * 0.12, y); ctx.lineTo(x + Math.sin(t) * size * 0.8, y - Math.cos(t) * size * 0.8); }
  });
  ctx.stroke();
  const n = pal.flowers.length;
  for (let c = 0; c <= n; c++) {
    ctx.fillStyle = c < n ? pal.flowers[c]! : pal.firefly;
    ctx.beginPath();
    each((x, y, size, kind, key, k) => {
      if (kind >= 0.45) return;
      const which = Math.floor(noise(key + 4) * n);
      if (c < n && which !== c) return;
      const hx = x + sway(k) * size; const hy = y - size * 1.05; const r = Math.max(1.2, cell * 0.048);
      if (c === n) dot(ctx, hx, hy, r); else for (let i = 0; i < 5; i++) dot(ctx, hx + Math.cos((i / 5) * TAU + which) * r * 1.4, hy + Math.sin((i / 5) * TAU + which) * r * 1.4, r);
    });
    ctx.fill();
  }
}

function growCave(ctx: G, pal: Palette, b: Seen, row: number, top: (x: number) => number, deep: (x: number) => number) {
  const { cell } = b;
  const first = Math.floor((b.cam + b.x0 / cell) / STEP) - 1;
  // still pools with a line of light, mushrooms in twos that glow, crystals, and pebbles
  for (let k = first; ; k++) {
    const key = k * 7 + row * 101;
    const x = (k * STEP + noise(key) * STEP * 0.8 - b.cam) * cell;
    if (x > b.x1 + cell) break;
    const y = top(x) + deep(x) * (0.38 + noise(key + 2) * 0.55);
    const u = cell * (0.2 + noise(key + 3) * 0.14);
    const kind = noise(key + 1);
    if (kind < 0.34) {
      const cap = pal.flowers[Math.floor(noise(key + 4) * pal.flowers.length)]!;
      ctx.fillStyle = cap;
      ctx.globalAlpha = 0.07 + (b.still ? 0 : 0.03 * Math.sin(b.now / 900 + key));
      ctx.beginPath(); ctx.arc(x, y - u * 0.7, u * 1.7, 0, TAU); ctx.fill();
      ctx.globalAlpha = 1;
      for (let i = 0; i < 2; i++) {
        const mx = x + (i ? u * 0.75 : -u * 0.2); const s = u * (i ? 0.6 : 1);
        ctx.fillStyle = pal.stem;
        ctx.beginPath(); ctx.roundRect(mx - s * 0.16, y - s * 0.8, s * 0.32, s * 0.85, s * 0.12); ctx.fill();
        ctx.fillStyle = cap;
        ctx.beginPath(); ctx.moveTo(mx - s * 0.7, y - s * 0.7); ctx.bezierCurveTo(mx - s * 0.62, y - s * 1.6, mx + s * 0.62, y - s * 1.6, mx + s * 0.7, y - s * 0.7); ctx.quadraticCurveTo(mx, y - s * 0.45, mx - s * 0.7, y - s * 0.7); ctx.fill();
        ctx.fillStyle = pal.stem;
        ctx.beginPath(); dot(ctx, mx - s * 0.24, y - s * 1.02, s * 0.1); dot(ctx, mx + s * 0.2, y - s * 0.95, s * 0.08); ctx.fill();
      }
    } else if (kind < 0.5) {
      ctx.fillStyle = pal.pool;
      ctx.beginPath(); ctx.ellipse(x, y, u * 2, u * 0.55, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = pal.crystal;
      ctx.beginPath(); ctx.roundRect(x - u * 1.1, y - u * 0.2, u * 1.1, u * 0.12, u * 0.06); ctx.roundRect(x + u * 0.1, y + u * 0.08, u * 0.7, u * 0.1, u * 0.05); ctx.fill();
    } else if (kind < 0.64) {
      for (let i = -1; i < 2; i++) {
        const tall = u * (i ? 0.75 : 1.25); const w = u * 0.24; const f = x + i * u * 0.36; const t = f + i * u * 0.3;
        ctx.fillStyle = pal.crystal;
        ctx.beginPath(); ctx.moveTo(f - w, y); ctx.lineTo(t - w, y - tall * 0.7); ctx.lineTo(t, y - tall); ctx.lineTo(t + w, y - tall * 0.7); ctx.lineTo(f + w, y); ctx.closePath(); ctx.fill();
        ctx.fillStyle = pal.crystalLight;
        ctx.beginPath(); ctx.moveTo(f, y); ctx.lineTo(t, y - tall); ctx.lineTo(t + w, y - tall * 0.7); ctx.lineTo(f + w, y); ctx.closePath(); ctx.fill();
      }
    } else {
      ctx.fillStyle = pal.tuft;
      ctx.beginPath(); ctx.ellipse(x, y, u * 0.7, u * 0.34, 0, 0, TAU); ctx.ellipse(x + u, y + u * 0.2, u * 0.34, u * 0.18, 0, 0, TAU); ctx.fill();
    }
  }
}
