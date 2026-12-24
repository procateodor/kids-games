import type { Palette } from './palette';
import { drawFriend, newFace, blinkAt, type FriendId } from '../../kit/cast';

/**
 * The places beside the road (D-205), one per unit: the test track, the stony road and the big race. Flat shapes seen
 * from above, in the box's own frame (x to the right, y down), each from its place along the road by `noise`, so nothing
 * is kept between frames and nothing is made while drawing. Nothing stands on the road, and nothing beside it is drawn
 * like a gate, a rock of the road or a strawberry.
 */

const TAU = Math.PI * 2;
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
const clamp01 = (n: number) => clamp(n, 0, 1);

/** What is on screen, and where the road lies in it; `zero` is the height on the screen of the road's own start. */
export interface View { x0: number; x1: number; y0: number; y1: number; left: number; right: number; zero: number; cell: number }
/** What those who watch have to feel about: `car` is its height on the screen, `cheer` runs 1 to 0 after a gate, `gasp` after a hit. */
export interface Mood { now: number; still: boolean; car: number; cheer: number; gasp: boolean; won: boolean }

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
/** The first height on the screen, from its bottom up, of a thing that comes every `step` pixels. */
const from = (v: View, step: number) => v.zero - (Math.floor((v.zero - v.y1) / step) - 1) * step;

/** A tree from above: its shadow, a crown of rounds about a middle, and the light on its near side. */
function tree(ctx: Ctx, pal: Palette, x: number, y: number, r: number) {
  const crown = (dx: number, dy: number, k: number) => {
    ctx.beginPath();
    dot(ctx, x + dx, y + dy, r * 0.74 * k);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + r; dot(ctx, x + dx + Math.cos(a) * r * 0.6, y + dy + Math.sin(a) * r * 0.6, r * 0.42 * k); }
    ctx.fill();
  };
  ctx.fillStyle = pal.shade; crown(r * 0.2, r * 0.2, 1);
  ctx.fillStyle = pal.bush; crown(0, 0, 1);
  ctx.fillStyle = pal.bushLight;
  ctx.beginPath(); dot(ctx, x - r * 0.24, y - r * 0.27, r * 0.42); dot(ctx, x + r * 0.36, y - r * 0.14, r * 0.16); dot(ctx, x - r * 0.2, y + r * 0.42, r * 0.14); ctx.fill();
}

/** A kerb along the road's side, in blocks of two colours by turns. */
function drawKerb(ctx: Ctx, v: View, edge: number, s: number, w: number, a: string, b: string) {
  const { cell } = v;
  box(ctx, a, edge, v.y0 - cell, w, v.y1 - v.y0 + cell * 2, s);
  ctx.fillStyle = b;
  ctx.beginPath();
  for (let y = from(v, cell); y > v.y0 - cell; y -= cell) ctx.rect(s > 0 ? edge : edge - w, y, w, cell * 0.5);
  ctx.fill();
}

/** Draws what stands still beside the road (`Roadside` keeps it); those who watch come over it (`drawLife`). */
export function drawPlace(ctx: Ctx, pal: Palette, v: View, place: 1 | 2 | 3) {
  const draw = place === 1 ? drawTrack : place === 2 ? drawStones : drawRace;
  for (let side = 0; side < 2; side++) {
    const edge = side ? v.right : v.left;
    draw(ctx, pal, v, edge, side ? 1 : -1, side ? v.x1 - edge : edge - v.x0, side);
  }
}

/** The device pixels a stretch shares with the next at each end, so no seam shows where they meet between two pixels. */
const SHARED = 2;

/**
 * The place as it is copied into each frame: a stretch of it at a time (a third of the screen's height), painted once
 * and kept for as long as it is on the screen. It is some three hundred shapes, half of the whole picture's work, and
 * all that changes from frame to frame is how far it has gone by. The ground is in it: where two stretches share pixels
 * a see-through shade would else lie twice.
 */
export class Roadside {
  private readonly tiles: Array<{ canvas: HTMLCanvasElement; n: number }> = [];
  private pal: Palette | null = null;
  private place: 1 | 2 | 3 = 1;
  private dpr = 0;
  private readonly was: View = { x0: 0, x1: 0, y0: 0, y1: 0, left: 0, right: 0, zero: 0, cell: 0 };
  private readonly part: View = { x0: 0, x1: 0, y0: 0, y1: 0, left: 0, right: 0, zero: 0, cell: 0 };

  draw(ctx: Ctx, pal: Palette, v: View, place: 1 | 2 | 3, dpr: number) {
    const w = this.was;
    if (pal !== this.pal || place !== this.place || dpr !== this.dpr || v.cell !== w.cell || v.left !== w.left || v.right !== w.right || v.x0 !== w.x0 || v.x1 !== w.x1 || v.y0 !== w.y0 || v.y1 !== w.y1) {
      this.pal = pal; this.place = place; this.dpr = dpr;
      Object.assign(w, v);
      this.tiles.length = 0;
    }
    // (whole device pixels, so nothing is stretched)
    const high = Math.max(1, Math.ceil(((v.y1 - v.y0) / 3) * dpr)) / dpr;
    const last = Math.floor((v.zero - v.y0) / high);
    const first = Math.floor((v.zero - v.y1) / high);
    for (let n = first; n <= last; n++) {
      const c = this.stretch(n, high, first, last);
      if (!c) { drawPlace(ctx, pal, v, place); return; }
      const y = v.zero - (n + 1) * high - SHARED / dpr;
      const h = c.height / dpr;
      const left = Math.min(c.width, Math.ceil((v.left - v.x0) * dpr));
      const right = Math.max(0, Math.floor((v.right - v.x0) * dpr));
      if (left > 0) ctx.drawImage(c, 0, 0, left, c.height, v.x0, y, left / dpr, h);
      if (right < c.width) ctx.drawImage(c, right, 0, c.width - right, c.height, v.x0 + right / dpr, y, (c.width - right) / dpr, h);
    }
  }

  /** The place's `n`th stretch from the road's start, painted if it is not kept; null where there is no second canvas. */
  private stretch(n: number, high: number, first: number, last: number): HTMLCanvasElement | null {
    const { tiles, was: v, dpr, part } = this;
    let t = tiles.find((o) => o.n === n);
    if (t) return t.canvas;
    // (one that has gone by gives its canvas to the one that comes)
    t = tiles.find((o) => o.n < first || o.n > last);
    if (!t) tiles.push(t = { canvas: document.createElement('canvas'), n });
    const { canvas } = t;
    const g = canvas.getContext('2d');
    if (!g) { tiles.length = 0; return null; }
    canvas.width = Math.max(1, Math.round((v.x1 - v.x0) * dpr));
    canvas.height = Math.round(high * dpr) + SHARED * 2;
    t.n = n;
    g.setTransform(dpr, 0, 0, dpr, -v.x0 * dpr, SHARED);
    Object.assign(part, v);
    part.y0 = -SHARED / dpr; part.y1 = high + SHARED / dpr; part.zero = (n + 1) * high;
    g.fillStyle = this.pal!.ground[this.place];
    g.fillRect(v.x0, part.y0, v.x1 - v.x0, part.y1 - part.y0);
    drawPlace(g, this.pal!, part, this.place);
    return canvas;
  }
}

/** The friends who came to watch, by turns; not Martinel, who drives. */
const FANS: readonly FriendId[] = ['tup', 'oac', 'ilinca', 'mimi', 'nori', 'sori'];
const fan = newFace();
/** One friend behind the kerb with a small flag: the eyes go with the car, and there is a hop as it passes, or for a gate. */
function drawFan(ctx: Ctx, pal: Palette, v: View, m: Mood, x: number, y: number, u: number, key: number) {
  const near = clamp01(1 - Math.abs(m.car - y) / (v.cell * 2.4));
  const joy = m.gasp ? 0 : m.won ? 1 : Math.max(near, m.cheer);
  const beat = m.now / 165 + key * 1.3;
  const hop = m.still ? 0 : Math.abs(Math.sin(beat)) * joy;
  fan.blink = blinkAt(m.now, key * 0.7);
  fan.mood = m.gasp ? 2 : joy > 0.1 ? 1 : 0.4;
  fan.lookX = clamp((v.left + v.right) / 2 - x, -1, 1) * 0.7;
  fan.lookY = clamp((m.car - y) / (v.cell * 3), -1, 1);
  fan.stretch = m.still ? 1 : 1 + (hop - 0.45 * joy) * 0.16;
  ctx.fillStyle = pal.shade;
  ctx.beginPath(); ctx.ellipse(x, y + u, u * (0.95 - hop * 0.2), u * 0.26, 0, 0, TAU); ctx.fill();
  const top = y - hop * u * 0.6;
  // the flag, on the side of the road, waved from the wrist
  const s = v.left > x ? 1 : -1;
  ctx.save();
  ctx.translate(x + s * u * 0.8, top + u * 0.5);
  ctx.rotate(s * (0.25 + (m.still ? 0 : Math.sin(beat * 0.9) * (0.1 + joy * 0.35))));
  ctx.fillStyle = pal.race.pole; ctx.fillRect(-u * 0.05, -u * 1.7, u * 0.1, u * 1.8);
  ctx.fillStyle = pal.race.flags[key & 3]!;
  ctx.beginPath(); ctx.moveTo(0, -u * 1.7); ctx.lineTo(-s * u * 0.95, -u * 1.35); ctx.lineTo(0, -u); ctx.fill();
  ctx.restore();
  drawFriend(ctx, FANS[key % FANS.length]!, x, top, u, fan, m.still ? 0 : m.now);
}
/** Friends along a side, one every `gap` cells; on a narrow verge they stand at the screen's edge. */
function drawFans(ctx: Ctx, pal: Palette, v: View, m: Mood, edge: number, s: number, room: number, side: number, gap: number, off: number) {
  const { cell } = v;
  const u = Math.min(cell * 0.36, room * 0.4);
  if (u < 6) return;
  const x = edge + s * Math.max(Math.min(room * 0.56, cell * 0.72), u + cell * 0.12);
  for (let k = Math.max(0, Math.floor((v.zero - v.y1) / (gap * cell)) - 1); ; k++) {
    const y = v.zero - (k * gap + off + side * gap * 0.25) * cell;
    if (y < v.y0 - cell) break;
    drawFan(ctx, pal, v, m, x, y, u, k * 2 + side);
  }
}

/** Those who watch, drawn anew every frame over the place that stands still: friends with flags, or the crowd in the stands. */
export function drawLife(ctx: Ctx, pal: Palette, v: View, place: 1 | 2 | 3, m: Mood) {
  for (let side = 0; side < 2; side++) {
    const edge = side ? v.right : v.left;
    const s = side ? 1 : -1;
    const room = side ? v.x1 - edge : edge - v.x0;
    if (place === 1) drawFans(ctx, pal, v, m, edge, s, room, side, 6.8, -0.6);
    else if (place === 2) drawFans(ctx, pal, v, m, edge, s, room, side, 11, 1.2);
    else {
      const near = v.cell * (room < v.cell ? 0.06 : 0.95);
      if (room > near) eachStand(v, side, (y, k) => drawCrowd(ctx, pal, edge + s * near, y, s, v.cell, k * 5 + side, m));
    }
  }
}

/* ---------------- the test track ---------------- */

/** The test track: a kerb and a ruler painted along a paved strip, stacks of tyres, then pads with skid marks, workshops and trees. */
function drawTrack(ctx: Ctx, pal: Palette, v: View, edge: number, s: number, room: number, side: number) {
  const { cell, y0, y1 } = v;
  const c = pal.track;
  const strip = Math.min(cell * 1.5, room * 0.75);
  const LEN = 5.2;
  const DEEP = 3.8;
  const rows = Math.ceil((room - strip) / (DEEP * cell));
  for (let row = 0; row < rows; row++) for (let k = Math.floor((v.zero - y1) / (LEN * cell)) - 1; ; k++) {
    const y = v.zero - (k + 0.5 + side * 0.5 + row * 0.4) * LEN * cell;
    if (y < y0 - cell * 3) break;
    const x = edge + s * (strip + (row + 0.5) * DEEP * cell);
    const key = k * 7 + side * 3 + row * 101;
    if ((k + row + side) & 1) drawPad(ctx, pal, x, y, cell, key);
    else drawWorkshop(ctx, pal, x, y, cell, noise(key + 1) < 0.5);
    tree(ctx, pal, x + s * cell * 1.2, y - cell * 2.3, cell * (0.3 + noise(key + 2) * 0.2));
    tree(ctx, pal, x - s * cell * (0.4 + noise(key + 3)), y - cell * 2.6, cell * (0.24 + noise(key + 4) * 0.12));
  }
  box(ctx, c.apron, edge, y0 - cell, strip, y1 - y0 + cell * 2, s);
  // the ruler: a short line every cell, a long one every fifth
  ctx.fillStyle = c.paint;
  ctx.beginPath();
  const thin = Math.max(1.5, cell * 0.05);
  for (let k = Math.floor((v.zero - y1) / cell) - 1; ; k++) {
    const y = v.zero - k * cell;
    if (y < y0 - cell) break;
    const w = cell * (k % 5 ? 0.16 : 0.34);
    ctx.rect(s > 0 ? edge + cell * 0.18 : edge - cell * 0.18 - w, y, w, thin);
  }
  ctx.fill();
  drawKerb(ctx, v, edge, s, cell * 0.14, c.kerb[0], c.kerb[1]);
  // the tyres, four by four along the strip's far side
  const step = cell * 3.4;
  const r = cell * 0.19;
  const tx = edge + s * Math.max(strip - r * 1.6, cell * 0.36);
  for (let k = Math.floor((v.zero - y1) / step) - 1; ; k++) {
    const y = v.zero - (k + side * 0.5) * step;
    if (y < y0 - step) break;
    // (every other place is a friend's)
    if (k >= 0 && !(k & 1)) continue;
    ctx.fillStyle = c.tyre;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) dot(ctx, tx, y + i * r * 2.02, r);
    ctx.fill();
    ctx.fillStyle = c.apron;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) dot(ctx, tx, y + i * r * 2.02, r * 0.42);
    ctx.fill();
  }
}

/** A round paved pad to turn on, with the rings the tyres left. */
function drawPad(ctx: Ctx, pal: Palette, x: number, y: number, cell: number, key: number) {
  const c = pal.track;
  ctx.fillStyle = c.apron;
  ctx.beginPath(); ctx.arc(x, y, cell * 1.45, 0, TAU); ctx.fill();
  ctx.lineCap = 'round';
  ctx.strokeStyle = c.paint;
  ctx.lineWidth = cell * 0.06;
  ctx.beginPath(); ctx.arc(x, y, cell * 1.25, 0, TAU); ctx.stroke();
  ctx.strokeStyle = c.skid;
  ctx.lineWidth = cell * 0.09;
  // two loops that cross, one from each pair of wheels
  const a = noise(key + 5) * TAU;
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const r = cell * (0.4 + (i & 1) * 0.2);
    const cx = x + Math.cos(a) * cell * (i < 2 ? 0.42 : -0.42);
    const cy = y + Math.sin(a) * cell * (i < 2 ? 0.42 : -0.42);
    ctx.moveTo(cx + r, cy); ctx.arc(cx, cy, r, 0, TAU);
  }
  ctx.stroke();
}

/** A workshop's roof, ribbed, with its skylights and the paved yard before it. */
function drawWorkshop(ctx: Ctx, pal: Palette, x: number, y: number, cell: number, blue: boolean) {
  const c = pal.track;
  const w = cell * 2.5;
  const h = cell * 2.7;
  box(ctx, c.apron, x - w * 0.62, y - h * 0.6, w * 1.24, h * 1.2, 1, cell * 0.12);
  box(ctx, pal.shade, x - w * 0.42, y - h * 0.42, w * 0.95, h * 0.95, 1, cell * 0.08);
  box(ctx, blue ? c.roof[0] : c.roof[1], x - w * 0.47, y - h * 0.47, w * 0.94, h * 0.94, 1, cell * 0.08);
  ctx.fillStyle = c.rib;
  ctx.beginPath();
  for (let i = 1; i < 7; i++) ctx.rect(x - w * 0.47 + (w * 0.94 * i) / 7, y - h * 0.47, cell * 0.045, h * 0.94);
  ctx.fill();
  ctx.fillStyle = c.sky;
  ctx.beginPath();
  for (let i = 0; i < 4; i++) ctx.roundRect(x + (i & 1 ? 0.12 : -0.34) * w, y + (i & 2 ? 0.1 : -0.3) * h, w * 0.22, h * 0.18, cell * 0.05);
  ctx.fill();
}

/* ---------------- the stony road ---------------- */

/** The stony road: gravel along its sides, then sand with flat stone ledges, sandstone boulders and dry tufts. */
function drawStones(ctx: Ctx, pal: Palette, v: View, edge: number, s: number, room: number, side: number) {
  const { cell, y0, y1 } = v;
  const c = pal.stones;
  const STEP = 1.9;
  const rows = Math.max(1, Math.round(room / (cell * 1.5)));
  // the ledges lie under everything: two flat steps of darker sand, their outline from the place itself
  for (let k = Math.floor((v.zero - y1) / (cell * 6)) - 1; ; k++) {
    const y = v.zero - (k + side * 0.5) * cell * 6;
    if (y < y0 - cell * 3) break;
    const x = edge + s * room * (0.45 + noise(k * 5 + side) * 0.5);
    for (let i = 0; i < 2; i++) { ctx.fillStyle = c.ledge[i]!; blob(ctx, x, y, cell * (2.3 - i * 0.6), k * 17 + side); }
  }
  for (let row = 0; row < rows; row++) for (let k = Math.floor((v.zero - y1) / (cell * STEP)) - 2; ; k++) {
    const key = k * 7 + side * 3 + row * 101;
    const y = v.zero - (k + noise(key) * 0.8) * STEP * cell;
    if (y < y0 - cell) break;
    const x = edge + s * (cell * 0.12 + room * ((row + 0.3 + noise(key + 2) * 0.5) / rows));
    const kind = noise(key + 1);
    const size = cell * (0.3 + noise(key + 3) * 0.28);
    if (kind < 0.36) drawBoulder(ctx, pal, x + s * size * 0.8, y, size, key);
    else if (kind < 0.68) {
      // a dry tuft: five thin blades, fanned
      ctx.strokeStyle = kind < 0.56 ? c.straw : c.sage;
      ctx.lineWidth = Math.max(1.5, cell * 0.055);
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = -2; i <= 2; i++) { ctx.moveTo(x + i * size * 0.08, y); ctx.lineTo(x + Math.sin(i * 0.42) * size * 0.9, y - Math.cos(i * 0.42) * size * 0.9); }
      ctx.stroke();
    } else {
      // small stones in the sand
      ctx.fillStyle = c.gravel;
      ctx.beginPath();
      for (let i = 0; i < 4; i++) dot(ctx, x + (noise(key + 5 + i) - 0.5) * cell * 0.9, y + (noise(key + 9 + i) - 0.5) * cell * 0.7, cell * (0.035 + i * 0.012));
      ctx.fill();
    }
  }
  // the road's side is not straight here: gravel heaped along it
  ctx.fillStyle = c.gravel;
  ctx.beginPath();
  for (let k = Math.floor((v.zero - y1) / (cell * 0.34)) - 1; ; k++) {
    const y = v.zero - k * cell * 0.34;
    if (y < y0 - cell) break;
    const r = cell * (0.06 + noise(k * 3 + side) * 0.08);
    dot(ctx, edge + s * (r + noise(k * 3 + side + 1) * cell * 0.1), y, r);
  }
  ctx.fill();
}

/** A flat shape with a soft, uneven outline about a place. */
function blob(ctx: Ctx, x: number, y: number, r: number, key: number) {
  const N = 7;
  ctx.beginPath();
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * TAU;
    const b = ((i + 0.5) / N) * TAU;
    const ra = r * (0.8 + noise(key + (i % N)) * 0.35);
    const px = x + Math.cos(a) * ra;
    const py = y + Math.sin(a) * ra * 0.9;
    if (i) ctx.quadraticCurveTo(x + Math.cos(b - TAU / N) * r * 1.22, y + Math.sin(b - TAU / N) * r * 1.1, px, py); else ctx.moveTo(px, py);
  }
  ctx.fill();
}

/** A sandstone boulder: many-sided and in warm tones, so it is not taken for the round grey rocks on the road. */
function drawBoulder(ctx: Ctx, pal: Palette, x: number, y: number, r: number, key: number) {
  const c = pal.stones;
  const turn = noise(key + 4) * 0.7;
  for (let i = 0; i < 3; i++) {
    // its shadow, its sides, then the top the light falls on
    const k = i === 2 ? 0.62 : 1;
    const dx = i === 0 ? r * 0.16 : i === 2 ? -r * 0.12 : 0;
    ctx.fillStyle = i ? c.boulder[i - 1]! : pal.shade;
    ctx.beginPath();
    for (let j = 0; j < 7; j++) {
      const a = turn + (j / 7) * TAU;
      const d = r * k * (0.86 + noise(key + 20 + j) * 0.3);
      ctx.lineTo(x + dx + Math.cos(a) * d * 1.12, y + dx + Math.sin(a) * d * 0.9);
    }
    ctx.closePath();
    ctx.fill();
  }
}

/* ---------------- the big race ---------------- */

/** How many cells from one stand to the next along a side. */
const LEN = 7.4;
/** The stands of a side's first row that are on the screen: the height of each one's top, and its number. */
function eachStand(v: View, side: number, at: (y: number, k: number) => void) {
  for (let k = Math.floor((v.zero - v.y1) / (LEN * v.cell)) - 1; ; k++) {
    const y = v.zero - (k + side * 0.5) * LEN * v.cell;
    if (y < v.y0 - LEN * v.cell) break;
    at(y, k);
  }
}

/** The big race: red and white kerbs, grass mown in bands, strings of small flags, and stands full of people. */
function drawRace(ctx: Ctx, pal: Palette, v: View, edge: number, s: number, room: number, side: number) {
  const { cell, y0, y1 } = v;
  const c = pal.race;
  // the mown bands
  ctx.fillStyle = c.band;
  ctx.beginPath();
  for (let y = from(v, cell * 2.4); y > y0 - cell * 2.4; y -= cell * 2.4) ctx.rect(s > 0 ? edge : edge - room, y, room, cell * 1.2);
  ctx.fill();
  // a narrow verge (a phone held upright) has the first row of people right behind the kerb, and no flags
  const narrow = room < cell;
  const near = cell * (narrow ? 0.06 : 0.95);
  const first = Math.floor((v.zero - y1) / (LEN * cell)) - 1;
  const rows = Math.ceil((room - near) / (cell * 4.4));
  for (let row = 0; row < rows; row++) for (let k = first; ; k++) {
    const y = v.zero - (k + side * 0.5 + row * 0.5) * LEN * cell;
    if (y < y0 - LEN * cell) break;
    const x = edge + s * (near + row * cell * 4.4);
    if (row === 0) drawStand(ctx, pal, x, y, s, cell);
    else {
      // behind the stands: tents and trees
      for (let i = 0; i < 2; i++) drawTent(ctx, pal, x + s * cell * 1.3, y + cell * (0.6 + i * 2.2), cell * 0.8, c.flags[(k + i + side) & 3]!);
      for (let i = 0; i < 3; i++) tree(ctx, pal, x + s * cell * (0.7 + i * 1.1), y - cell * (1 + noise(k * 9 + i + side) * 0.7), cell * (0.34 + noise(k * 9 + i + 4) * 0.2));
    }
    // two trees in the gap between two stands
    if (row === 0 && room > cell * 2) for (let i = 0; i < 2; i++) tree(ctx, pal, x + s * cell * (0.7 + i * 1.3), y + cell * 6.1, cell * (0.42 - i * 0.08));
  }
  drawKerb(ctx, v, edge, s, cell * 0.2, c.kerb[0], c.kerb[1]);
  if (narrow) return;
  // a string of small flags between the kerb and the stands
  const line = edge + s * cell * 0.42;
  const gap = cell * 0.42;
  ctx.fillStyle = c.pole;
  ctx.fillRect(line - cell * 0.015, y0 - cell, Math.max(1, cell * 0.03), y1 - y0 + cell * 2);
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = c.flags[i]!;
    ctx.beginPath();
    for (let y = from(v, gap * 4) - i * gap; y > y0 - cell; y -= gap * 4) { ctx.moveTo(line, y); ctx.lineTo(line + s * cell * 0.26, y + gap * 0.4); ctx.lineTo(line, y + gap * 0.8); }
    ctx.fill();
  }
}

/** A stand's length and the depth of a step, in cells, and its steps. */
const STAND = 5.2;
const DEEP = 0.46;
const STEPS = 5;
/** A stand: steps of seats along the road (`drawCrowd` seats the people) and a striped roof over the back of it. */
function drawStand(ctx: Ctx, pal: Palette, x: number, y: number, s: number, cell: number) {
  const c = pal.race;
  const h = cell * STAND;
  const w = cell * 3.5;
  const deep = cell * DEEP;
  box(ctx, pal.shade, x + s * cell * 0.05 + cell * 0.1, y + cell * 0.1, w, h, s, cell * 0.12);
  box(ctx, c.step[0], x, y, w, h, s, cell * 0.12);
  ctx.fillStyle = c.step[1];
  ctx.beginPath();
  for (let i = 0; i < STEPS; i++) ctx.rect(x + s * deep * (i + 0.22) - (s > 0 ? 0 : deep * 0.72), y + cell * 0.1, deep * 0.72, h - cell * 0.2);
  ctx.fill();
  // the roof, in wide stripes
  const rx = x + s * deep * (STEPS + 0.1);
  const rw = w - deep * STEPS;
  box(ctx, c.roof[0], rx, y - cell * 0.1, rw, h + cell * 0.2, s, cell * 0.1);
  ctx.fillStyle = c.roof[1];
  ctx.beginPath();
  for (let i = 0; i < 4; i++) ctx.rect(s > 0 ? rx : rx - rw, y + h * (0.08 + i * 0.25), rw, h * 0.12);
  ctx.fill();
}

/** The people in a stand. */
function drawCrowd(ctx: Ctx, pal: Palette, x: number, y: number, s: number, cell: number, key: number, m: Mood) {
  const c = pal.race;
  const h = cell * STAND;
  const deep = cell * DEEP;
  // the people: a round for each one's shoulders and a smaller for the head, all of one colour in one stroke (a line
  // of dashes with no length and round ends); no two steps have their colours in the same order
  ctx.lineCap = 'round';
  const seat = cell * 0.36;
  const row = (j: number, first: number) => {
    // the steps rise one after the other: a little always, high for a gate
    const px = x + s * (deep * (j + 0.6) + (m.still || m.gasp ? 0 : Math.max(0, Math.sin(m.now / 190 - j * 1.1 + key)) * cell * (0.025 + 0.1 * (m.won ? 1 : m.cheer))));
    ctx.moveTo(px, y + cell * 0.3 + first * seat + (j & 1) * seat * 0.35);
    ctx.lineTo(px, y + h - cell * 0.2);
  };
  ctx.setLineDash([0.01, seat * 5]);
  ctx.lineWidth = cell * 0.3;
  for (let i = 0; i < 5; i++) {
    ctx.strokeStyle = c.crowd[i]!;
    ctx.beginPath();
    for (let j = 0; j < STEPS; j++) row(j, (i * (1 + ((j + key) & 3)) + Math.floor(noise(key + j) * 5)) % 5);
    ctx.stroke();
  }
  ctx.setLineDash([0.01, seat * 2]);
  ctx.lineWidth = cell * 0.17;
  for (let i = 0; i < 2; i++) {
    ctx.strokeStyle = c.heads[i]!;
    ctx.beginPath();
    for (let j = 0; j < STEPS; j++) row(j, (i + (j >> 1)) & 1);
    ctx.stroke();
  }
  ctx.setLineDash([]);
}

/** A square tent from above: four slopes to its point, two of them light. */
function drawTent(ctx: Ctx, pal: Palette, x: number, y: number, r: number, color: string) {
  box(ctx, pal.shade, x - r + r * 0.14, y - r + r * 0.14, r * 2, r * 2, 1, r * 0.12);
  box(ctx, color, x - r, y - r, r * 2, r * 2, 1, r * 0.12);
  ctx.fillStyle = pal.race.step[1];
  ctx.beginPath();
  ctx.moveTo(x, y); ctx.lineTo(x - r, y - r); ctx.lineTo(x + r, y - r); ctx.closePath();
  ctx.moveTo(x, y); ctx.lineTo(x - r, y + r); ctx.lineTo(x + r, y + r); ctx.closePath();
  ctx.fill();
}
