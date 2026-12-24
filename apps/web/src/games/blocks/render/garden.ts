import { TAU, noise } from '../../kit/canvas';
import type { Place } from '../../kit/place';
import type { Palette } from './palette';

/**
 * What stands on the lawn round the garden: a fence along its back with the chapter's own flowers, and in the free
 * corners bushes, clumps and stones. All of it is painted into the lawn's picture once (renderer.ts), quieter than the
 * patches: nothing here is played with, and nothing here costs a frame anything.
 */
type G = CanvasRenderingContext2D;
/** [left, top, right, bottom] in the screen's own pixels: what is kept clear. */
export type Keep = readonly [number, number, number, number];

const dot = (g: G, x: number, y: number, r: number) => { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); };
const oval = (g: G, x: number, y: number, rx: number, ry: number, turn = 0) => { g.moveTo(x + rx * Math.cos(turn), y + rx * Math.sin(turn)); g.ellipse(x, y, rx, ry, turn, 0, TAU); };

function shade(g: G, pal: Palette, x: number, y: number, r: number) {
  g.fillStyle = pal.lawnPatch;
  g.beginPath(); g.ellipse(x, y, r, r * 0.26, 0, 0, TAU); g.fill();
}

/** One flower on its stem, its foot at (x, y), `h` tall: the chapter's own kind. */
function flower(g: G, pal: Palette, place: Place, x: number, y: number, h: number, id: number) {
  const lean = (noise(id) - 0.5) * h * 0.22;
  const top = y - h;
  g.strokeStyle = pal.leaf[0];
  g.lineCap = 'round';
  g.lineWidth = Math.max(1.6, h * 0.07);
  g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x, y - h * 0.5, x + lean, top); g.stroke();
  g.fillStyle = pal.leaf[1];
  g.beginPath(); oval(g, x - h * 0.13, y - h * 0.24, h * 0.17, h * 0.07, 0.6); oval(g, x + h * 0.13, y - h * 0.34, h * 0.17, h * 0.07, -0.6); g.fill();
  const c = pal.flowers[Math.floor(noise(id + 7) * pal.flowers.length)]!;
  const cx = x + lean;
  if (place === 1) {
    // a tulip: a cup with three points
    const r = h * 0.17;
    g.fillStyle = c;
    g.beginPath();
    g.moveTo(cx - r, top - r * 0.9); g.lineTo(cx - r * 0.45, top - r * 0.3); g.lineTo(cx, top - r * 1.1); g.lineTo(cx + r * 0.45, top - r * 0.3); g.lineTo(cx + r, top - r * 0.9);
    g.quadraticCurveTo(cx + r * 1.25, top + r, cx, top + r); g.quadraticCurveTo(cx - r * 1.25, top + r, cx - r, top - r * 0.9);
    g.fill();
  } else if (place === 2 && noise(id + 3) < 0.4) {
    // a dandelion gone to down: a pale ball with a darker heart
    g.fillStyle = pal.down;
    g.beginPath(); dot(g, cx, top, h * 0.2); g.fill();
    g.fillStyle = pal.leaf[0];
    g.beginPath(); dot(g, cx, top, h * 0.05); g.fill();
  } else {
    const n = place === 2 ? 9 : noise(id + 5) < 0.45 ? 10 : 5;
    const r = h * (n === 5 ? 0.13 : 0.19);
    g.fillStyle = n === 10 ? pal.flowerHeart : c;
    g.beginPath();
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU; oval(g, cx + Math.cos(a) * r * 0.8, top + Math.sin(a) * r * 0.8, n === 5 ? r * 0.9 : r * 0.62, n === 5 ? r * 0.8 : r * 0.3, a); }
    g.fill();
    g.fillStyle = n === 5 ? pal.leaf[0] : n === 10 ? pal.wicker[1] : pal.flowerHeart;
    g.beginPath(); dot(g, cx, top, r * (n === 10 ? 0.62 : 0.42)); g.fill();
  }
}

/** Three to five of the chapter's flowers from one foot. */
function clump(g: G, pal: Palette, place: Place, x: number, y: number, r: number, id: number) {
  shade(g, pal, x, y, r * 0.95);
  const many = 3 + Math.floor(noise(id + 1) * 3);
  for (let i = 0; i < many; i++) flower(g, pal, place, x + ((i + 0.5) / many - 0.5) * r * 1.5, y + (i % 2 ? 0 : r * 0.08), r * (0.95 + noise(id + i * 3) * 0.6), id + i * 17);
}

/** A round bush of three lobes with its light side, and blossoms or berries on it. */
function bush(g: G, pal: Palette, x: number, y: number, r: number, id: number) {
  shade(g, pal, x, y, r * 1.2);
  const lobes = (d: number, k: number) => { dot(g, x - r * 0.58 + d, y - r * 0.42 + d, r * 0.46 * k); dot(g, x + r * 0.58 + d, y - r * 0.4 + d, r * 0.44 * k); dot(g, x + d, y - r * 0.72 + d, r * 0.62 * k); };
  g.fillStyle = pal.leaf[0];
  g.beginPath(); lobes(0, 1); g.roundRect(x - r * 0.96, y - r * 0.46, r * 1.92, r * 0.46, r * 0.22); g.fill();
  g.fillStyle = pal.leaf[1];
  g.beginPath(); lobes(-r * 0.07, 0.8); g.fill();
  g.fillStyle = pal.flowers[Math.floor(noise(id + 2) * pal.flowers.length)]!;
  g.beginPath();
  for (let i = 0; i < 6; i++) dot(g, x + (noise(id + i * 5) - 0.5) * r * 1.6, y - r * (0.3 + noise(id + i * 5 + 1) * 0.75), r * 0.09);
  g.fill();
}

/** A stone or two; in the wild garden a stump with its rings and two mushrooms by it. */
function stone(g: G, pal: Palette, place: Place, x: number, y: number, r: number, id: number) {
  shade(g, pal, x, y, r);
  if (place === 2) {
    g.fillStyle = pal.wicker[1];
    g.beginPath(); g.roundRect(x - r * 0.52, y - r * 0.62, r * 1.04, r * 0.66, r * 0.16); g.fill();
    g.fillStyle = pal.wicker[0];
    g.beginPath(); g.ellipse(x, y - r * 0.6, r * 0.52, r * 0.2, 0, 0, TAU); g.fill();
    g.strokeStyle = pal.wicker[1]; g.lineWidth = Math.max(1.2, r * 0.05);
    g.beginPath(); g.ellipse(x, y - r * 0.6, r * 0.27, r * 0.1, 0, 0, TAU); g.stroke();
    for (const [dx, k] of [[0.74, 0.3], [0.98, 0.2]] as const) {
      g.fillStyle = pal.down; g.beginPath(); g.roundRect(x + r * dx - r * k * 0.22, y - r * k * 0.7, r * k * 0.44, r * k * 0.8, r * k * 0.16); g.fill();
      g.fillStyle = pal.flowers[0]!; g.beginPath(); g.ellipse(x + r * dx, y - r * k * 0.7, r * k * 0.8, r * k * 0.62, 0, Math.PI, TAU); g.fill();
    }
    return;
  }
  const flip = noise(id + 4) < 0.5 ? -1 : 1;
  g.fillStyle = pal.rock[0];
  g.beginPath(); g.ellipse(x, y - r * 0.24, r * 0.6, r * 0.36, 0, 0, TAU); g.fill();
  g.beginPath(); g.ellipse(x + r * 0.66 * flip, y - r * 0.12, r * 0.3, r * 0.19, 0, 0, TAU); g.fill();
  g.fillStyle = pal.rock[1];
  g.beginPath(); g.ellipse(x - r * 0.08, y - r * 0.32, r * 0.44, r * 0.2, 0, 0, TAU); g.fill();
}

/** A low fence of two rails along the garden's back, its foot at `y`, `h` tall, with the chapter's flowers before and behind it. */
export function fence(g: G, pal: Palette, place: Place, w: number, y: number, h: number) {
  const step = h * 1.5;
  const n = Math.ceil(w / step) + 1;
  for (let i = 0; i < n * 2; i++) if (noise(i * 31 + 3) < 0.62) flower(g, pal, place, (i + 0.15 + noise(i * 31) * 0.5) * step * 0.5, y - h * 0.1, h * (0.95 + noise(i * 31 + 1) * 0.42), i * 53);
  g.fillStyle = pal.rail[1];
  g.beginPath();
  g.rect(0, y - h * 0.68, w, h * 0.17); g.rect(0, y - h * 0.34, w, h * 0.17);
  g.fill();
  g.fillStyle = pal.rail[0];
  g.beginPath();
  g.rect(0, y - h * 0.68, w, h * 0.09); g.rect(0, y - h * 0.34, w, h * 0.09);
  for (let i = 0; i < n; i++) g.roundRect((i + 0.4) * step - h * 0.1, y - h * (0.92 + noise(i + 5) * 0.08), h * 0.2, h * 0.96, h * 0.09);
  g.fill();
  g.fillStyle = pal.leaf[1];
  g.beginPath();
  for (let i = 0; i < n * 3; i++) { const x = (i + noise(i * 7)) * step / 3; g.moveTo(x - h * 0.1, y + h * 0.05); g.lineTo(x - h * 0.03, y - h * (0.12 + noise(i * 7 + 2) * 0.16)); g.lineTo(x + h * 0.06, y + h * 0.05); }
  g.fill();
}

/** The bushes, clumps and stones of the free corners, on a wide lattice; each takes its place out of what the small things of the lawn may use. */
export function planting(g: G, pal: Palette, place: Place, w: number, h: number, from: number, keep: Keep[]) {
  const gap = Math.max(84, Math.min(136, Math.min(w, h) * 0.17));
  const rows = Math.ceil((h - from) / gap) + 1;
  const cols = Math.ceil(w / gap) + 1;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const id = r * 1543 + c * 6151 + place * 97;
    const what = noise(id);
    if (what > 0.86) continue;
    const size = gap * (0.2 + noise(id + 3) * 0.1);
    const x = (c + 0.1 + noise(id + 1) * 0.6) * gap;
    const y = from + (r + 0.35 + noise(id + 2) * 0.5) * gap;
    const box: Keep = [x - size * 1.3, y - size * 1.7, x + size * 1.3, y + size * 0.35];
    if (keep.some((k) => box[2] > k[0] && box[0] < k[2] && box[3] > k[1] && box[1] < k[3])) continue;
    if (what < 0.34) bush(g, pal, x, y, size, id);
    else if (what < 0.7) clump(g, pal, place, x, y, size * 0.9, id);
    else stone(g, pal, place, x, y, size * 0.9, id);
    keep.push(box);
  }
}
