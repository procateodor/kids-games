import type { Palette } from './palette';

/**
 * The places beside the road (D-205), one per unit: the country road's meadow stays in the renderer; here are the town
 * and the motorway. Flat shapes seen from above, in the box's own frame (x to the right, y down), each from its place
 * along the road by `noise`, so nothing is kept between frames and nothing is made while drawing. Nothing stands on the
 * road, and what stands beside it is larger and paler than what is driven round or gathered.
 */

const TAU = Math.PI * 2;

/** What is on screen, and where the road lies in it; `zero` is the height on the screen of the road's own start. */
export interface View { x0: number; x1: number; y0: number; y1: number; left: number; right: number; zero: number; cell: number }

/** A whole number scrambled into [0, 1): what stands beside the road comes from its place along it. */
export function noise(n: number): number {
  let h = Math.imul(n | 0, 0x9e3779b1);
  h ^= h >>> 15; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

type Ctx = CanvasRenderingContext2D;
const dot = (ctx: Ctx, x: number, y: number, r: number) => { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); };
/** One round-cornered box, `w` wide, whose near side (to the road) is at `x`; `s` is which way is away from the road. */
function box(ctx: Ctx, color: string, x: number, y: number, w: number, h: number, s: number, r = 0) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.roundRect(s > 0 ? x : x - w, y, w, h, r); ctx.fill();
}
/** A tree from above: its flat shadow, a crown of rounds and the light on its near side. */
function tree(ctx: Ctx, x: number, y: number, r: number, dark: string, light: string, shade: string, far = 0.25) {
  ctx.fillStyle = shade;
  ctx.beginPath(); ctx.ellipse(x + r * far, y + r * far * 0.7, r * (1 + far * 0.5), r, 0.5, 0, TAU); ctx.fill();
  ctx.fillStyle = dark;
  ctx.beginPath(); dot(ctx, x, y, r * 0.74);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + r; dot(ctx, x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6, r * 0.42); }
  ctx.fill();
  ctx.fillStyle = light;
  ctx.beginPath(); dot(ctx, x - r * 0.24, y - r * 0.27, r * 0.42); dot(ctx, x + r * 0.38, y - r * 0.12, r * 0.15); dot(ctx, x - r * 0.18, y + r * 0.42, r * 0.13); ctx.fill();
}

/* ---------------- the town ---------------- */

/** A plot of the town, in cells: its length along the road and its depth away from it. */
const PLOT = { len: 3.6, deep: 3.7 } as const;

/** The town: a pavement with its lamps, trees and benches, then houses, shops and small parks behind their hedges. */
export function drawTown(ctx: Ctx, pal: Palette, v: View) {
  const { cell, y0, y1 } = v;
  const c = pal.town;
  const len = PLOT.len * cell;
  const first = Math.floor((v.zero - y1) / len) - 1;
  for (let side = 0; side < 2; side++) {
    const s = side ? 1 : -1;
    const edge = side ? v.right : v.left;
    const room = side ? v.x1 - edge : edge - v.x0;
    // a narrow verge (a phone held upright) keeps a strip of roofs at the screen's edge
    const pave = Math.min(cell * 0.95, room * 0.5);
    const rows = Math.ceil((room - pave) / (PLOT.deep * cell));
    for (let row = 0; row < rows; row++) {
      const x = edge + s * (pave + row * PLOT.deep * cell);
      for (let k = first; ; k++) {
        const y = v.zero - (k + 1) * len;
        if (y + len < y0 - cell) break;
        drawPlot(ctx, pal, x, y, s, cell, k * 7 + side * 3 + row * 101, k + side * 2 + row, row === 0, room < cell * 1.5);
      }
    }
    // the pavement: its slabs, and the kerb along the road
    box(ctx, c.pave, edge, y0 - cell, pave, y1 - y0 + cell * 2, s);
    ctx.fillStyle = c.joint;
    ctx.beginPath();
    const thin = Math.max(1, cell * 0.025);
    for (let y = v.zero - Math.floor((v.zero - y1) / (cell * 0.9)) * cell * 0.9; y > y0 - cell; y -= cell * 0.9) ctx.rect(s > 0 ? edge : edge - pave, y, pave, thin);
    ctx.rect(edge + s * pave * 0.56, y0 - cell, thin, y1 - y0 + cell * 2);
    ctx.fill();
    box(ctx, c.kerb, edge, y0 - cell, cell * 0.09, y1 - y0 + cell * 2, s);
    // what stands on it: a lamp and a tree by turns, with a bench between them now and then
    for (let k = first; ; k++) {
      const y = v.zero - (k + (side ? 0.5 : 0)) * len;
      if (y + len < y0 - cell) break;
      const x = edge + s * Math.max(pave * 0.6, cell * 0.4);
      drawLamp(ctx, pal, edge + s * pave * 0.3, y, s, cell);
      box(ctx, c.pit, x - s * cell * 0.2, y - len * 0.5 - cell * 0.2, cell * 0.4, cell * 0.4, s, cell * 0.05);
      tree(ctx, x, y - len * 0.5, cell * 0.3, c.tree, c.treeLight, c.shade);
      if (pave > cell * 0.8 && noise(k * 13 + side) < 0.6) drawBench(ctx, pal, edge + s * pave * 0.72, y - len * 0.25, s, cell);
    }
  }
}

function drawLamp(ctx: Ctx, pal: Palette, x: number, y: number, s: number, cell: number) {
  const c = pal.town;
  // by night a round of light about it, on the pavement's side
  if (c.glow) { ctx.fillStyle = c.glow; ctx.beginPath(); ctx.arc(x + s * cell * 0.3, y, cell * 0.62, 0, TAU); ctx.fill(); }
  box(ctx, c.post, x, y - cell * 0.025, cell * 0.3, cell * 0.05, s);
  ctx.fillStyle = c.post;
  ctx.beginPath(); dot(ctx, x + s * cell * 0.3, y, cell * 0.06); dot(ctx, x, y, cell * 0.1); ctx.fill();
  ctx.fillStyle = c.bulb;
  ctx.beginPath(); ctx.arc(x, y, cell * 0.065, 0, TAU); ctx.fill();
}

function drawBench(ctx: Ctx, pal: Palette, x: number, y: number, s: number, cell: number) {
  ctx.fillStyle = pal.town.wood;
  ctx.beginPath();
  for (let i = 0; i < 3; i++) ctx.rect(x + s * i * cell * 0.075, y - cell * 0.3, cell * 0.055, cell * 0.6);
  ctx.fill();
}

/** One plot: a house (a roof of two slopes or of four), a shop with its awning on the pavement's side, or a small park. */
function drawPlot(ctx: Ctx, pal: Palette, x: number, y: number, s: number, cell: number, key: number, turn: number, front: boolean, narrow: boolean) {
  const c = pal.town;
  const len = PLOT.len * cell;
  const deep = PLOT.deep * cell;
  const kind = noise(key + 1);
  const mx = x + s * (deep / 2 - cell * 0.25);
  const my = y + len / 2;
  // the hedge towards the next plot, and the lane behind them all
  box(ctx, c.hedge, x + s * cell * 0.15, y - cell * 0.08, deep - cell * 0.75, cell * 0.16, s, cell * 0.08);
  box(ctx, c.pave, x + s * (deep - cell * 0.45), y - 0.5, cell * 0.45, len + 1, s);
  if (kind < 0.2) {
    // a park: a round path about a pond or a bed of flowers, with trees at its corners
    ctx.strokeStyle = c.path;
    ctx.lineWidth = cell * 0.3;
    ctx.beginPath(); ctx.arc(mx, my, cell * 0.95, 0, TAU); ctx.stroke();
    box(ctx, c.path, x, my - cell * 0.15, cell * 0.72, cell * 0.3, s);
    ctx.fillStyle = noise(key + 2) < 0.6 ? c.pond : c.treeLight;
    ctx.beginPath(); ctx.arc(mx, my, cell * 0.55, 0, TAU); ctx.fill();
    for (let i = 0; i < 4; i++) tree(ctx, mx + (i % 2 ? 1 : -1) * cell * 1.12, my + (i < 2 ? -1 : 1) * cell * 1.22, cell * (0.32 + noise(key + 3 + i) * 0.14), c.tree, c.treeLight, c.shade);
    return;
  }
  // neighbours never have the same roof
  const roof = c.roofs[turn & 3]!;
  const shop = kind > 0.72 && front;
  const w = cell * (shop ? 2.3 : 1.9 + noise(key + 3) * 0.5);
  const h = cell * (shop ? 2.7 : 1.9 + noise(key + 4) * 0.6);
  // a shop stands at the pavement, a house a little back behind its garden path
  const near = x + s * cell * (shop || narrow ? 0.12 : 0.42);
  const ty = my - h / 2;
  const lx = s > 0 ? near : near - w;
  const r = cell * 0.08;
  if (!shop) box(ctx, c.path, x, my - cell * 0.14, cell * 0.6, cell * 0.28, s);
  ctx.fillStyle = c.shade;
  ctx.beginPath(); ctx.roundRect(lx + cell * 0.12, ty + cell * 0.12, w, h, r); ctx.fill();
  if (shop) {
    // a flat roof with a pale rim and two skylights
    box(ctx, c.rim, near, ty, w, h, s, r);
    box(ctx, c.flat, near + s * cell * 0.14, ty + cell * 0.14, w - cell * 0.28, h - cell * 0.28, s, r);
    ctx.fillStyle = c.pond;
    ctx.beginPath();
    for (let i = 0; i < 2; i++) ctx.roundRect(lx + w / 2 - cell * 0.25, ty + h * (0.28 + i * 0.3), cell * 0.5, cell * 0.36, r / 2);
    ctx.fill();
    // the awning over the shop's window, in stripes
    const bar = (h - cell * 0.3) / 9;
    ctx.fillStyle = roof[1];
    ctx.beginPath();
    for (let i = 0; i < 9; i += 2) ctx.rect(s > 0 ? near : near - cell * 0.36, ty + cell * 0.15 + i * bar, cell * 0.36, bar);
    ctx.fill();
    return;
  }
  ctx.fillStyle = roof[0];
  ctx.beginPath(); ctx.roundRect(lx, ty, w, h, r); ctx.fill();
  // the slopes the light falls on: the left or upper half, or two of a four-sided roof's
  ctx.fillStyle = roof[1];
  ctx.beginPath();
  if (kind < 0.4) {
    const d = Math.min(w, h) / 2;
    ctx.moveTo(lx, ty + h); ctx.lineTo(lx, ty); ctx.lineTo(lx + w, ty); ctx.lineTo(lx + w - d, ty + d); ctx.lineTo(lx + d, ty + h - d);
  } else if (kind < 0.58) ctx.roundRect(lx, ty, w / 2, h, r);
  else ctx.roundRect(lx, ty, w, h / 2, r);
  ctx.fill();
  // the ridge, and a four-sided roof's corners down from it
  ctx.strokeStyle = roof[2];
  ctx.lineWidth = Math.max(1, cell * 0.045);
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.beginPath();
  if (kind < 0.4) {
    const d = Math.min(w, h) / 2;
    ctx.moveTo(lx, ty); ctx.lineTo(lx + d, ty + d); ctx.lineTo(lx + w - d, ty + h - d); ctx.lineTo(lx + w, ty + h);
    ctx.moveTo(lx + w, ty); ctx.lineTo(lx + w - d, ty + d); ctx.moveTo(lx, ty + h); ctx.lineTo(lx + d, ty + h - d);
  } else if (kind < 0.58) { ctx.moveTo(lx + w / 2, ty); ctx.lineTo(lx + w / 2, ty + h); }
  else { ctx.moveTo(lx, ty + h / 2); ctx.lineTo(lx + w, ty + h / 2); }
  ctx.stroke();
  // a chimney
  box(ctx, c.rim, lx + w * 0.68, ty + h * 0.2, cell * 0.26, cell * 0.26, 1, r / 2);
  box(ctx, c.post, lx + w * 0.68 + cell * 0.07, ty + h * 0.2 + cell * 0.07, cell * 0.12, cell * 0.12, 1, r / 3);
  // a tree in the garden behind
  tree(ctx, x + s * (deep - cell * 0.9), y + (noise(key + 5) < 0.5 ? cell * 0.6 : len - cell * 0.6), cell * 0.34, c.tree, c.treeLight, c.shade);
}

/* ---------------- the motorway ---------------- */

/** A field beside the motorway, in cells: its length along the road, its depth, and how far its sides slant. */
const FIELD = { len: 6.4, deep: 4.4, slant: 0.22 } as const;

/** The motorway: guard rails and a mown verge, then fields in patches under a low sun, the trees' shadows long. */
export function drawMotorway(ctx: Ctx, pal: Palette, v: View) {
  const { cell, y0, y1 } = v;
  const c = pal.motorway;
  const len = FIELD.len * cell;
  for (let side = 0; side < 2; side++) {
    const s = side ? 1 : -1;
    const edge = side ? v.right : v.left;
    const room = side ? v.x1 - edge : edge - v.x0;
    const verge = Math.min(cell * 1.35, room * 0.62);
    const rows = Math.ceil((room - verge) / (FIELD.deep * cell));
    const first = Math.floor((v.zero - y1) / len) - 2;
    // the fields first, then what stands along their edges, so no field covers a tree
    for (let pass = 0; pass < 2; pass++) for (let row = 0; row < rows; row++) for (let k = first; ; k++) {
      const x = edge + s * (verge + row * FIELD.deep * cell);
      const y = v.zero - (k + 1 + row * 0.37 + side * 0.5) * len;
      if (y + len < y0 - cell * 2) break;
      const key = k * 7 + side * 3 + row * 101;
      if (pass) drawFieldEdge(ctx, pal, x, y, s, cell, key); else drawField(ctx, pal, x, y, s, cell, key, (k + row * 2 + side) & 3);
    }
    // the rail: its posts, then the rail along them
    const rail = edge + s * Math.min(cell * 0.32, room * 0.4);
    ctx.fillStyle = c.shade;
    ctx.fillRect(rail - cell * 0.02, y0 - cell, cell * 0.16, y1 - y0 + cell * 2);
    ctx.fillStyle = c.post;
    ctx.beginPath();
    for (let y = v.zero - Math.floor((v.zero - y1) / (cell * 1.2)) * cell * 1.2; y > y0 - cell; y -= cell * 1.2) ctx.rect(rail - cell * 0.12, y, cell * 0.24, cell * 0.14);
    ctx.fill();
    ctx.fillStyle = c.rail[0];
    ctx.fillRect(rail - cell * 0.075, y0 - cell, cell * 0.15, y1 - y0 + cell * 2);
    ctx.fillStyle = c.rail[1];
    ctx.fillRect(rail - cell * 0.03, y0 - cell, cell * 0.06, y1 - y0 + cell * 2);
    // a blue board now and then, where the verge is wide enough for it
    if (verge < cell * 1.3) continue;
    for (let k = Math.floor((v.zero - y1) / (cell * 17)) - 1; ; k++) {
      const y = v.zero - (k + 0.3 + side * 0.5) * cell * 17;
      if (y < y0 - cell) break;
      drawBoard(ctx, pal, edge + s * cell * 0.88, y, cell);
    }
  }
}

/** One field: its colour, its furrows along the road or across it, and bales of hay where it has been cut. */
function drawField(ctx: Ctx, pal: Palette, x: number, y: number, s: number, cell: number, key: number, kind: number) {
  const c = pal.motorway;
  const w = FIELD.deep * cell * s;
  const h = FIELD.len * cell;
  const slant = FIELD.slant * Math.abs(w);
  ctx.fillStyle = c.fields[kind]![0];
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y - slant); ctx.lineTo(x + w, y + h - slant); ctx.lineTo(x, y + h); ctx.fill();
  ctx.strokeStyle = c.fields[kind]![1];
  ctx.lineWidth = Math.max(1.5, cell * 0.07);
  ctx.lineCap = 'butt';
  ctx.beginPath();
  if (noise(key + 2) < 0.5) for (let t = 0.06; t < 1; t += 0.11) { ctx.moveTo(x + w * t, y - slant * t); ctx.lineTo(x + w * t, y + h - slant * t); }
  else for (let t = 0.05; t < 1; t += 0.075) { ctx.moveTo(x, y + h * t); ctx.lineTo(x + w, y + h * t - slant); }
  ctx.stroke();
  if (kind) return;
  for (let i = 0; i < 4; i++) {
    const bx = x + w * (0.2 + 0.2 * i);
    const by = y + h * (0.2 + noise(key + 5 + i) * 0.6) - slant * 0.5;
    ctx.fillStyle = c.shade;
    ctx.beginPath(); ctx.roundRect(bx - cell * 0.1, by - cell * 0.08, cell * 0.72, cell * 0.44, cell * 0.12); ctx.fill();
    ctx.fillStyle = c.bale[0];
    ctx.beginPath(); ctx.roundRect(bx - cell * 0.24, by - cell * 0.2, cell * 0.56, cell * 0.44, cell * 0.1); ctx.fill();
    ctx.fillStyle = c.bale[1];
    ctx.beginPath(); ctx.roundRect(bx - cell * 0.24, by - cell * 0.2, cell * 0.56, cell * 0.16, cell * 0.08); ctx.fill();
    // its two strings
    ctx.fillStyle = c.bale[2];
    ctx.fillRect(bx - cell * 0.08, by - cell * 0.2, cell * 0.04, cell * 0.44); ctx.fillRect(bx + cell * 0.12, by - cell * 0.2, cell * 0.04, cell * 0.44);
  }
}

/** The hedge between two fields, with a few trees in it. */
function drawFieldEdge(ctx: Ctx, pal: Palette, x: number, y: number, s: number, cell: number, key: number) {
  const c = pal.motorway;
  const w = FIELD.deep * cell;
  ctx.strokeStyle = c.hedge;
  ctx.lineWidth = cell * 0.17;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + s * w, y - w * FIELD.slant); ctx.stroke();
  for (let i = 0; i < 3; i++) {
    if (noise(key + 11 + i) < 0.35) continue;
    const t = 0.16 + i * 0.3 + noise(key + 15 + i) * 0.12;
    tree(ctx, x + s * w * t, y - w * t * FIELD.slant, cell * (0.3 + noise(key + 19 + i) * 0.2), c.tree, c.treeLight, c.shade, 0.75);
  }
}

/** A motorway's blue board on its two posts, a white arrow and two lines on it. */
function drawBoard(ctx: Ctx, pal: Palette, x: number, y: number, cell: number) {
  const c = pal.motorway;
  const w = cell * 0.92;
  const h = cell * 0.66;
  ctx.fillStyle = c.post;
  ctx.beginPath(); ctx.rect(x - w * 0.3, y, cell * 0.07, cell * 0.62); ctx.rect(x + w * 0.24, y, cell * 0.07, cell * 0.62); ctx.fill();
  box(ctx, c.signLine, x - w / 2, y - h / 2, w, h, 1, cell * 0.1);
  box(ctx, c.sign, x - w / 2 + cell * 0.045, y - h / 2 + cell * 0.045, w - cell * 0.09, h - cell * 0.09, 1, cell * 0.07);
  ctx.strokeStyle = c.signLine;
  ctx.lineWidth = cell * 0.07;
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x - w * 0.24, y + h * 0.24); ctx.lineTo(x - w * 0.24, y - h * 0.22);
  ctx.moveTo(x - w * 0.36, y - h * 0.06); ctx.lineTo(x - w * 0.24, y - h * 0.24); ctx.lineTo(x - w * 0.12, y - h * 0.06);
  ctx.moveTo(x + w * 0.06, y - h * 0.14); ctx.lineTo(x + w * 0.34, y - h * 0.14);
  ctx.moveTo(x + w * 0.06, y + h * 0.14); ctx.lineTo(x + w * 0.24, y + h * 0.14);
  ctx.stroke();
}
