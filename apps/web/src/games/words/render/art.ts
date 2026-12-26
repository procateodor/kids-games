import { TAU, easeOutBack, noise } from '../../kit/canvas';
import { JOKER } from '../engine/types';
import type { Material, Palette, Tone } from './palette';

export type G = CanvasRenderingContext2D;

/** A river stone's outline about (0, 0): nearly round (it rolls as a disc), a little its own (`seed`). `flat` draws it squarer, as it sits in its place on the board. */
export function pebble(g: G, r: number, seed: number, flat = 0): void {
  const N = 10;
  const at = (i: number) => {
    const a = (i / N) * TAU + 0.2;
    const square = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
    const k = (1 + (noise(seed * 31 + ((i % N) + N) % N) - 0.5) * 0.085 * (1 - flat * 0.6)) * (1 + (Math.min(square, 1.24) - 1.08) * flat * 0.9);
    return [Math.cos(a) * r * k, Math.sin(a) * r * k] as const;
  };
  g.beginPath();
  for (let i = 0; i < N; i++) {
    const [ax, ay] = at(i); const [bx, by] = at(i + 1);
    if (!i) { const [zx, zy] = at(-1); g.moveTo((zx + ax) / 2, (zy + ay) / 2); }
    g.quadraticCurveTo(ax, ay, (ax + bx) / 2, (ay + by) / 2);
  }
  g.closePath();
}

/** What a stone is made of, told by a mark round its letter: rings, ribs, crumbs, holes, facets… */
function mark(g: G, r: number, seed: number, t: Tone, m: Material): void {
  const ring = (q: number, w: number) => { g.lineWidth = r * w; g.beginPath(); g.arc(0, 0, r * q, 0, TAU); g.stroke(); };
  g.strokeStyle = t.deep; g.fillStyle = t.deep; g.lineCap = 'round';
  switch (m) {
    case 'shell': g.lineWidth = r * 0.05; g.beginPath(); for (let i = -3; i <= 3; i++) { const a = -Math.PI / 2 + i * 0.36; g.moveTo(Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.72); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.stroke(); break;
    case 'wood': ring(0.9, 0.045); ring(0.78, 0.03); g.lineWidth = r * 0.05; g.beginPath(); g.moveTo(Math.cos(seed) * r * 0.7, Math.sin(seed) * r * 0.7); g.lineTo(Math.cos(seed) * r, Math.sin(seed) * r); g.stroke(); break;
    case 'button': ring(0.8, 0.06); g.beginPath(); for (const x of [-0.13, 0.13]) { g.moveTo(r * (x + 0.06), r * 0.68); g.arc(r * x, r * 0.68, r * 0.06, 0, TAU); } g.fill(); break;
    case 'cookie': g.globalAlpha *= 1.8; g.beginPath(); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + seed; const d = r * (0.8 + noise(seed + i) * 0.08); g.moveTo(Math.cos(a) * d + r * 0.075, Math.sin(a) * d); g.arc(Math.cos(a) * d, Math.sin(a) * d, r * 0.075, 0, TAU); } g.fill(); break;
    case 'jewel': g.lineWidth = r * 0.045; g.beginPath(); for (let i = 0; i <= 8; i++) { const a = (i / 8) * TAU + 0.39; const X = Math.cos(a) * r * 0.76; const Y = Math.sin(a) * r * 0.76; if (i) g.lineTo(X, Y); else g.moveTo(X, Y); } for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.39; g.moveTo(Math.cos(a) * r * 0.76, Math.sin(a) * r * 0.76); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.stroke(); break;
    case 'snow': g.lineWidth = r * 0.045; g.beginPath(); for (const [x, y] of [[-0.62, 0.55], [0.7, 0.42], [0.55, -0.68]] as const) for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI; const q = r * 0.11; g.moveTo(r * x - Math.cos(a) * q, r * y - Math.sin(a) * q); g.lineTo(r * x + Math.cos(a) * q, r * y + Math.sin(a) * q); } g.stroke(); break;
    case 'moon': g.beginPath(); for (const [x, y, q] of [[-0.66, 0.5, 0.13], [0.74, 0.3, 0.1], [0.42, -0.76, 0.09], [0.2, 0.84, 0.08]] as const) { g.moveTo(r * (x + q), r * y); g.arc(r * x, r * y, r * q, 0, TAU); } g.fill(); break;
    default: g.beginPath(); for (let i = 0; i < 5; i++) { const a = noise(seed * 17 + i) * TAU; const d = (0.66 + noise(seed * 13 + i) * 0.22) * r; const q = r * (0.022 + noise(seed + i * 5) * 0.03); g.moveTo(Math.cos(a) * d + q, Math.sin(a) * d); g.arc(Math.cos(a) * d, Math.sin(a) * d, q, 0, TAU); } g.fill();
  }
}

/** A stone's body, without its letter: its lip, its face, the shade under its belly, a sheen and a few specks. */
export function drawStone(g: G, r: number, seed: number, t: Tone, o: { flat?: number; rim?: Tone; ring?: string; of?: Material } = {}): void {
  const flat = o.flat ?? 0; const lip = r * 0.13;
  const own = o.rim ?? t;
  g.save(); g.translate(0, lip); pebble(g, r * 0.985, seed, flat); g.fillStyle = own.deep; g.fill(); g.restore();
  pebble(g, r * 0.985, seed, flat); g.fillStyle = own.face; g.fill();
  g.save();
  if (o.rim) {
    // a golden rim, scalloped, so that it is told by its shape too
    g.fillStyle = own.shade;
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; g.beginPath(); g.arc(Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9, r * 0.05, 0, TAU); g.fill(); }
    pebble(g, r * 0.78, seed, flat); g.fillStyle = t.face; g.fill();
  }
  pebble(g, r * (o.rim ? 0.78 : 0.985), seed, flat); g.clip();
  const k = o.rim ? 0.8 : 1;
  g.fillStyle = t.shade;
  g.beginPath(); g.rect(-r * 1.2, -r * 1.2, r * 2.4, r * 2.4); g.ellipse(-r * 0.06 * k, -r * 0.13 * k, r * 0.96 * k, r * 0.92 * k, 0, 0, TAU); g.fill('evenodd');
  g.fillStyle = t.light;
  g.beginPath(); g.ellipse(-r * 0.36 * k, -r * 0.62 * k, r * 0.34 * k, r * 0.13 * k, -0.42, 0, TAU); g.fill();
  g.beginPath(); g.arc(-r * 0.7 * k, -r * 0.34 * k, r * 0.07, 0, TAU); g.fill();
  g.globalAlpha *= 0.3; g.scale(k, k); mark(g, r, seed, t, o.of ?? 'stone');
  g.restore();
  if (o.ring) { pebble(g, r * 0.95, seed, flat); g.strokeStyle = o.ring; g.lineWidth = r * 0.13; g.stroke(); }
}

/** The size of a stone's letter: a letter with a mark over it or under it needs the room, and so do a syllable's. */
const LONG = [0, 0, 0.98, 0.76, 0.62, 0.52, 0.45];
export const letterSize = (ch: string, r: number): number => r * (ch.length > 1 ? LONG[ch.length] ?? 0.4 : /[ăâîșț]/.test(ch) ? 1.16 : 1.3);
const shown = new Map<string, string>();
export const big = (ch: string): string => { let c = shown.get(ch); if (!c) { c = ch.toLocaleUpperCase('ro'); shown.set(ch, c); } return c; };
/** The ladybird that stands for any letter, `r` from her middle to her edge: told by her shape, not by her red alone. */
export function drawLadybird(g: G, r: number): void {
  const ink = '#33201a';
  g.save(); g.lineCap = 'round'; g.strokeStyle = ink; g.lineWidth = r * 0.12;
  g.beginPath();
  for (const s of [-1, 1]) {
    g.moveTo(s * r * 0.16, -r * 0.8); g.quadraticCurveTo(s * r * 0.24, -r * 1.12, s * r * 0.5, -r * 1.12);
    for (const y of [-0.2, 0.2, 0.55]) { g.moveTo(s * r * 0.6, r * y); g.lineTo(s * r * 1.02, r * (y * 1.35)); }
  }
  g.stroke();
  // (a pale edge, so that red on green is no riddle for an eye that sees them alike)
  g.fillStyle = '#fff6e6'; g.beginPath(); g.ellipse(0, r * 0.14, r * 0.9, r * 0.88, 0, 0, TAU); g.arc(0, -r * 0.6, r * 0.5, 0, TAU); g.fill();
  g.fillStyle = ink; g.beginPath(); g.arc(0, -r * 0.6, r * 0.42, 0, TAU); g.fill();
  g.fillStyle = '#fff'; g.beginPath(); g.arc(-r * 0.17, -r * 0.7, r * 0.11, 0, TAU); g.arc(r * 0.17, -r * 0.7, r * 0.11, 0, TAU); g.fill();
  g.fillStyle = '#e8402c'; g.beginPath(); g.ellipse(0, r * 0.14, r * 0.8, r * 0.78, 0, 0, TAU); g.fill();
  g.fillStyle = 'rgb(255 255 255 / 0.4)'; g.beginPath(); g.ellipse(-r * 0.4, -r * 0.2, r * 0.17, r * 0.1, -0.7, 0, TAU); g.fill();
  g.strokeStyle = ink; g.lineWidth = r * 0.09; g.beginPath(); g.moveTo(0, -r * 0.6); g.lineTo(0, r * 0.9); g.stroke();
  g.fillStyle = ink; g.beginPath();
  for (const s of [-1, 1]) for (const [x, y, q] of [[0.4, 0.02, 0.15], [0.34, 0.5, 0.14]] as const) { g.moveTo(s * r * x + r * q, r * y); g.arc(s * r * x, r * y, r * q, 0, TAU); }
  g.fill(); g.restore();
}
export function drawLetter(g: G, ch: string, r: number, font: string, ink: string): void {
  if (ch === JOKER) { drawLadybird(g, r * 0.58); return; }
  g.font = `900 ${Math.round(letterSize(ch, r))}px ${font}`;
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.fillStyle = ink;
  // (by the capital's own height, not by the box a browser gives the line: every letter sits in the middle)
  const cap = letterSize(ch, r) * 0.7;
  g.fillText(big(ch), 0, cap / 2 + (ch.length > 1 ? 0 : /[ăâî]/.test(ch) ? r * 0.12 : /[șț]/.test(ch) ? -r * 0.08 : 0));
}

const box = (g: G, x: number, y: number, w: number, h: number, r: number) => { g.beginPath(); g.roundRect(x, y, w, h, r); };

/** The board's tray: one piece of pale wood under all its places, on posts that stand in the grass at `ground`. `at` lists the middles of its cells, letters and pictures. */
export function drawTray(g: G, at: readonly { x: number; y: number }[], cell: number, p: Palette, ground: number): void {
  const m = cell * 0.15 + 3; const s = cell + m * 2; const r = cell * 0.34;
  // cells side by side are one plank: no notch between them
  const planks = at.flatMap((c) => [c, ...at.filter((d) => (d.x > c.x && d.y === c.y) || (d.y > c.y && d.x === c.x)).filter((d) => Math.hypot(d.x - c.x, d.y - c.y) < cell * 1.1)].map((d) => [c.x, c.y, d.x - c.x, d.y - c.y] as const));
  const all = (dy: number, grow: number, ink: string) => { g.fillStyle = ink; g.beginPath(); for (const [x, y, w, h] of planks) g.roundRect(x - s / 2 - grow, y - s / 2 - grow + dy, w + s + grow * 2, h + s + grow * 2, r + grow); g.fill(); };
  const xs = at.map((c) => c.x); const left = Math.min(...xs); const right = Math.max(...xs); const post = cell * 0.3;
  for (const x of right - left < cell * 2.5 ? [(left + right) / 2] : [left + cell * 0.35, right - cell * 0.35]) {
    const y = Math.min(...at.filter((c) => Math.abs(c.x - x) < cell * 0.8).map((c) => c.y)); const foot = ground + cell * 0.12;
    if (foot < y + cell * 0.4) continue;
    g.fillStyle = p.shadow; g.beginPath(); g.ellipse(x, foot, post * 1.3, post * 0.4, 0, 0, TAU); g.fill();
    g.fillStyle = p.wood.deep; g.fillRect(x - post / 2, y, post, foot - y); g.fillStyle = p.wood.face; g.fillRect(x - post / 2, y, post * 0.68, foot - y); g.fillStyle = p.wood.light; g.fillRect(x - post / 2 + post * 0.12, y, post * 0.14, foot - y);
  }
  all(cell * 0.2 + 3, 1, p.shadow);
  all(cell * 0.11 + 1, 0, p.tray.deep);
  all(0, 0, p.tray.light);
  all(1.6, -1.6, p.tray.face);
}
/** A place in it, waiting for its letter: a hollow with the shade of its upper edge. */
export function drawHole(g: G, x: number, y: number, cell: number, p: Palette): void {
  const s = cell * 0.88; const r = cell * 0.27;
  g.save();
  box(g, x - s / 2, y - s / 2, s, s, r); g.fillStyle = p.hole; g.fill(); g.clip();
  g.fillStyle = p.holeShade; g.beginPath(); g.rect(x - s, y - s, s * 2, s * 2); g.roundRect(x - s / 2, y - s / 2 + cell * 0.09, s, s, r); g.fill('evenodd');
  g.restore();
}
/** A picture's card, with a nib towards the word it is of. */
export function drawCard(g: G, x: number, y: number, cell: number, down: boolean, p: Palette, done: number): void {
  const s = cell * 0.94; const r = cell * 0.24; const nib = cell * 0.13;
  const face = (dy: number, ink: string) => {
    g.fillStyle = ink; box(g, x - s / 2, y - s / 2 + dy, s, s, r); g.fill();
    g.beginPath();
    if (down) { g.moveTo(x - nib, y + s / 2 - 1 + dy); g.lineTo(x + nib, y + s / 2 - 1 + dy); g.lineTo(x, y + s / 2 + nib * 0.9 + dy); } else { g.moveTo(x + s / 2 - 1, y - nib + dy); g.lineTo(x + s / 2 - 1, y + nib + dy); g.lineTo(x + s / 2 + nib * 0.9, y + dy); }
    g.closePath(); g.fill();
  };
  face(cell * 0.05, done > 0 ? p.tick : p.paper.deep);
  face(0, p.paper.face);
  if (done > 0) { g.strokeStyle = p.tick; g.lineWidth = cell * 0.05; box(g, x - s / 2 + g.lineWidth / 2, y - s / 2 + g.lineWidth / 2, s - g.lineWidth, s - g.lineWidth, r * 0.9); g.stroke(); }
}
/** What a card shows in place of a picture: a mirror between a word and what it says backwards. */
export function drawMirror(g: G, x: number, y: number, cell: number, p: Palette): void {
  const u = cell * 0.4;
  g.save(); g.translate(x, y); g.strokeStyle = p.lineInk; g.fillStyle = p.lineInk; g.lineCap = 'round'; g.lineJoin = 'round';
  g.lineWidth = u * 0.16; g.setLineDash([u * 0.2, u * 0.36]); g.beginPath(); g.moveTo(0, -u * 0.86); g.lineTo(0, u * 0.86); g.stroke(); g.setLineDash([]);
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * u * 0.9, 0); g.lineTo(s * u * 0.3, -u * 0.5); g.lineTo(s * u * 0.3, u * 0.5); g.closePath(); if (s < 0) g.fill(); else { g.lineWidth = u * 0.15; g.stroke(); } }
  g.restore();
}
/** A wooden tag for a word of the child's own: empty, or with the word cut into it; `star` when it counted twice. */
export function drawTag(g: G, x: number, y: number, w: number, h: number, p: Palette, on: boolean): void {
  const r = h * 0.34;
  g.fillStyle = p.shadow; box(g, x, y + h * 0.16, w, h, r); g.fill();
  g.fillStyle = p.tray.deep; box(g, x, y + h * 0.08, w, h, r); g.fill();
  g.fillStyle = p.tray.light; box(g, x, y, w, h, r); g.fill();
  g.fillStyle = on ? p.tray.face : p.hole; box(g, x + 2.5, y + 2.5, w - 5, h - 5, r * 0.86); g.fill();
}
/** The small sign that a word is found. */
export function drawTick(g: G, x: number, y: number, r: number, p: Palette, k: number): void {
  if (k <= 0) return;
  g.save(); g.translate(x, y); g.scale(easeOutBack(Math.min(1, k)), easeOutBack(Math.min(1, k)));
  g.fillStyle = p.paper.light; g.beginPath(); g.arc(0, 0, r * 1.2, 0, TAU); g.fill();
  g.fillStyle = p.tick; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill();
  g.strokeStyle = '#fff'; g.lineWidth = r * 0.36; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(-r * 0.42, 0); g.lineTo(-r * 0.1, r * 0.34); g.lineTo(r * 0.44, -r * 0.32); g.stroke();
  g.restore();
}

/** The clearing: a patch of river sand with pebbles and tufts round it. */
export function drawClearing(g: G, x: number, y: number, rx: number, ry: number, p: Palette): void {
  const blob = (dx: number, dy: number, k: number, ink: string) => {
    g.fillStyle = ink; g.beginPath();
    for (let i = 0; i <= 72; i++) { const a = (i / 72) * TAU; const q = k * (1 + Math.sin(a * 5 + 1) * 0.018 + Math.sin(a * 3) * 0.022); const X = x + dx + Math.cos(a) * rx * q; const Y = y + dy + Math.sin(a) * ry * q; if (i) g.lineTo(X, Y); else g.moveTo(X, Y); }
    g.lineJoin = 'round'; g.strokeStyle = ink; g.lineWidth = 8; g.stroke(); g.fill();
  };
  blob(0, 3, 1.02, p.shadow);
  blob(0, 0, 1, p.sand.shade);
  blob(0, 5, 0.965, p.sand.face);
  g.fillStyle = p.sand.light; g.globalAlpha = 0.7;
  g.beginPath();
  for (let i = 0; i < 26; i++) { const a = noise(i + 3) * TAU; const d = Math.sqrt(noise(i + 40)) * 0.9; const X = x + Math.cos(a) * rx * d; const Y = y + 4 + Math.sin(a) * ry * d; const r = 1.2 + noise(i + 80) * 1.8; g.moveTo(X + r * 2, Y); g.ellipse(X, Y, r * 2, r, 0, 0, TAU); }
  g.fill(); g.globalAlpha = 1;
  // small stones and tufts along its edge
  for (let i = 0; i < 17; i++) {
    const a = ((i + noise(i + 9) * 0.6) / 17) * TAU; const X = x + Math.cos(a) * rx * 1.01; const Y = y + Math.sin(a) * ry * 1.01; const r = 3.5 + noise(i + 60) * 4.5;
    if (i % 3) { const t = p.stones.stone.other[i % 5]!; g.fillStyle = t.deep; g.beginPath(); g.ellipse(X, Y + r * 0.35, r * 1.15, r * 0.85, 0, 0, TAU); g.fill(); g.fillStyle = t.shade; g.beginPath(); g.ellipse(X, Y, r * 1.15, r * 0.8, 0, 0, TAU); g.fill(); } else { g.strokeStyle = p.leaf.shade; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); for (const [dx, dy] of [[-6, -9], [0, -13], [6, -9]] as const) { g.moveTo(X, Y + 3); g.quadraticCurveTo(X + dx * 0.3, Y + dy * 0.6, X + dx, Y + dy); } g.stroke(); }
  }
}

/** The crate the stones fall into: its back boards, its two posts and its floor. */
export function drawCrate(g: G, x: number, top: number, w: number, floor: number, unit: number, p: Palette): void {
  const wall = Math.max(9, unit * 0.17); const h = floor - top;
  g.fillStyle = p.shadow; g.beginPath(); g.ellipse(x + w / 2, floor + wall * 1.5, w / 2 + wall * 2.2, wall * 1.15, 0, 0, TAU); g.fill();
  const n = Math.max(3, Math.round(h / (unit * 0.95)));
  box(g, x - wall * 0.5, top + wall * 0.4, w + wall, h, 8); g.fillStyle = p.wood.deep; g.fill();
  for (let i = 0; i < n; i++) {
    const y = top + wall * 0.4 + (i * h) / n;
    box(g, x - 1, y + 2, w + 2, h / n - 4, 5); g.fillStyle = p.dark ? p.wood.deep : p.wood.shade; g.fill();
    g.fillStyle = p.holeShade; g.globalAlpha = 0.55; g.fillRect(x, y + 2, w, h / n - 4); g.globalAlpha = 1;
    g.strokeStyle = p.wood.deep; g.lineWidth = 1.6; g.globalAlpha = 0.45; g.beginPath(); g.moveTo(x + w * (0.1 + noise(i) * 0.3), y + (h / n) * 0.4); g.quadraticCurveTo(x + w * 0.5, y + (h / n) * (0.2 + noise(i + 4) * 0.4), x + w * (0.7 + noise(i + 7) * 0.2), y + (h / n) * 0.5); g.stroke(); g.globalAlpha = 1;
  }
}
/** What of the crate stands before the stones: the posts and the sill. */
export function drawCrateFront(g: G, x: number, top: number, w: number, floor: number, unit: number, p: Palette): void {
  const wall = Math.max(9, unit * 0.17);
  for (const [px, s] of [[x - wall, 1], [x + w, -1]] as const) {
    box(g, px, top - wall * 0.2, wall, floor - top + wall * 1.5, wall * 0.4); g.fillStyle = p.wood.deep; g.fill();
    box(g, px, top - wall * 0.5, wall, floor - top + wall * 1.4, wall * 0.4); g.fillStyle = p.wood.face; g.fill();
    g.fillStyle = p.wood.light; g.beginPath(); g.roundRect(px + (s > 0 ? wall * 0.16 : wall * 0.6), top, wall * 0.22, floor - top, wall * 0.1); g.fill();
  }
  box(g, x - wall * 1.35, floor + wall * 0.25, w + wall * 2.7, wall * 1.1, wall * 0.4); g.fillStyle = p.wood.deep; g.fill();
  box(g, x - wall * 1.35, floor, w + wall * 2.7, wall * 1.05, wall * 0.4); g.fillStyle = p.wood.face; g.fill();
  g.fillStyle = p.wood.light; g.beginPath(); g.roundRect(x - wall, floor + wall * 0.14, w + wall * 2, wall * 0.2, wall * 0.1); g.fill();
}

/** The jar of words nobody asked for: `n` stones in it, `of` places to fill for the star (0: none). (x, y) is its middle. */
export function drawJar(g: G, x: number, y: number, u: number, n: number, of: number, p: Palette, wobble: number): void {
  g.save(); g.translate(x, y + u); g.rotate(wobble); g.translate(0, -u);
  g.fillStyle = p.shadow; g.beginPath(); g.ellipse(0, u * 1.02, u * 0.95, u * 0.2, 0, 0, TAU); g.fill();
  g.fillStyle = p.glass; box(g, -u * 0.8, -u * 0.78, u * 1.6, u * 1.8, u * 0.42); g.fill();
  const q = u * 0.27;
  for (let i = 0; i < Math.min(n, 12); i++) {
    const row = Math.floor(i / 4); const t = [p.gold, ...p.stones.stone.vowel, ...p.stones.stone.other][(i * 3) % 7]!;
    const X = (-1.5 + (i % 4)) * q * 1.32 + (row % 2 ? q * 0.3 : -q * 0.1); const Y = u * 0.74 - row * q * 1.22;
    g.fillStyle = t.deep; g.beginPath(); g.arc(X, Y + q * 0.2, q * 0.72, 0, TAU); g.fill(); g.fillStyle = t.face; g.beginPath(); g.arc(X, Y, q * 0.72, 0, TAU); g.fill();
  }
  g.strokeStyle = p.glassEdge; g.lineWidth = Math.max(1.6, u * 0.08); box(g, -u * 0.8, -u * 0.78, u * 1.6, u * 1.8, u * 0.42); g.stroke();
  g.strokeStyle = p.shine; g.lineCap = 'round'; g.lineWidth = u * 0.12; g.beginPath(); g.moveTo(-u * 0.54, -u * 0.36); g.lineTo(-u * 0.54, u * 0.34); g.stroke();
  g.fillStyle = p.wood.deep; box(g, -u * 0.72, -u * 1.0, u * 1.44, u * 0.34, u * 0.12); g.fill(); g.fillStyle = p.wood.light; box(g, -u * 0.72, -u * 1.06, u * 1.44, u * 0.32, u * 0.12); g.fill();
  g.restore();
  // what the star asks for, as places under the jar
  for (let i = 0; i < of; i++) {
    const X = x + (i - (of - 1) / 2) * u * 0.62; const Y = y + u * 1.5; const full = i < n;
    g.fillStyle = full ? p.gold.deep : p.shadow; g.beginPath(); g.arc(X, Y + 1.5, u * 0.22, 0, TAU); g.fill();
    g.fillStyle = full ? p.gold.face : p.paper.face; g.beginPath(); g.arc(X, Y, u * 0.22, 0, TAU); g.fill();
  }
}

/** The hand that shows: a paw in a cuff, its finger's tip at (0, 0). */
export function drawPaw(g: G, u: number, p: Palette): void {
  g.save(); g.rotate(-0.42);
  const shape = () => { g.beginPath(); g.roundRect(-u * 0.26, 0, u * 0.52, u * 1.3, u * 0.26); g.roundRect(-u * 0.72, u * 0.74, u * 1.44, u * 1.14, u * 0.5); };
  g.strokeStyle = p.paw.deep; g.lineWidth = u * 0.22; g.lineJoin = 'round'; shape(); g.stroke();
  g.fillStyle = p.paw.face; shape(); g.fill();
  g.strokeStyle = p.paw.shade; g.lineWidth = u * 0.1; g.lineCap = 'round'; g.beginPath(); g.moveTo(u * 0.3, u * 0.92); g.lineTo(u * 0.3, u * 1.22); g.moveTo(u * 0.55, u * 1.0); g.lineTo(u * 0.55, u * 1.26); g.stroke();
  g.fillStyle = p.line; g.strokeStyle = p.paw.deep; g.lineWidth = u * 0.11; box(g, -u * 0.66, u * 1.72, u * 1.32, u * 0.5, u * 0.2); g.fill(); g.stroke();
  g.restore();
}

export function drawLeaf(g: G, r: number, p: Palette): void {
  g.fillStyle = p.leaf.deep; g.beginPath(); g.moveTo(0, -r); g.bezierCurveTo(r * 0.9, -r * 0.5, r * 0.7, r * 0.6, 0, r); g.bezierCurveTo(-r * 0.7, r * 0.6, -r * 0.9, -r * 0.5, 0, -r); g.fill();
  g.fillStyle = p.leaf.face; g.beginPath(); g.moveTo(0, -r); g.bezierCurveTo(-r * 0.9, -r * 0.5, -r * 0.7, r * 0.6, 0, r); g.closePath(); g.fill();
  g.strokeStyle = p.leaf.deep; g.lineWidth = r * 0.14; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, -r * 0.7); g.lineTo(0, r * 1.35); g.stroke();
}
