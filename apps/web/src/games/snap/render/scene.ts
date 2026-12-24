import { TAU, clamp01, noise } from '../../kit/canvas';
import { paintScenery, type SceneSpec } from '../../kit/scenery';
import type { ThingKind } from '../engine/types';
import { artOf, drawThing, type Body, type G } from './brush';
import { Curve } from './curve';
import { homeOf, type Hold } from './homes';
import type { GoodsId, Layout, Spot } from './layout';
import type { ClothHue, Palette } from './palette';

/**
 * A unit's place: what is behind (kit/scenery.ts) in its first half and in its second (the hour goes on), the table's
 * cover, and what lives in the air there. The meadow is always here; the others come with their packs (packs.ts).
 */
export interface Place {
  scenes: readonly [SceneSpec, SceneSpec];
  cover: 'check' | 'stripe' | 'flake' | 'earth';
  hue: ClothHue;
  /** Over the scenery and behind the friends, each frame: a butterfly, snow, the northern lights at the end. */
  air?(g: G, l: Layout, p: Palette, now: number, still: boolean, won: number): void;
}
export const PLACES: Record<number, Place> = {
  1: {
    cover: 'check', hue: 'red',
    scenes: [
      { seed: 11, season: 'summer', hour: 'day', mountains: true, props: [{ what: 'tree', side: -1, at: 0.5, tall: 1.5, back: true }, { what: 'house', side: 1, at: 0.72, tall: 1.05, back: true }, { what: 'birch', side: 1, at: 1.75, tall: 1.3, back: true, wide: true }, { what: 'bush', side: -1, at: 1.5, tall: 0.55, back: true, wide: true }] },
      { seed: 14, season: 'summer', hour: 'warm', lake: true, props: [{ what: 'apple', side: 1, at: 0.55, tall: 1.4, back: true }, { what: 'windmill', side: -1, at: 0.7, tall: 1.5, back: true }, { what: 'sunflowers', side: 1, at: 1.7, tall: 0.75, back: true, wide: true }, { what: 'hay', side: -1, at: 1.7, tall: 0.6, back: true, wide: true }] },
    ],
    air: (g, l, p, now, still) => { butterfly(g, l, now, still, p.party[0]!, 0); butterfly(g, l, now, still, p.party[1]!, 1); },
  },
};
export const placeOf = (unit: number): Place => PLACES[unit] ?? PLACES[1]!;

/** A butterfly on its slow way across, between the friends and the sky. */
export function butterfly(g: G, l: Layout, now: number, still: boolean, color: string, key: number): void {
  const t = still ? key * 0.37 + 0.2 : (now / 21000 + key * 0.47) % 1;
  const top = l.friends[0].y - l.friends[0].u * 1.6; const s = l.half * 0.05;
  const x = l.cx + (key ? 1 - t * 2 : t * 2 - 1) * l.half * 1.5; const y = top + (still ? 0 : Math.sin(now / 700 + key * 3) * s * 1.6 + Math.sin(now / 260 + key) * s * 0.4) + key * s * 2;
  const flap = still ? 0.8 : 0.35 + 0.65 * Math.abs(Math.sin(now / 85 + key));
  g.save(); g.translate(x, y); g.rotate(key ? 0.3 : -0.3);
  g.fillStyle = color; g.beginPath();
  for (const k of [-1, 1]) { g.moveTo(0, 0); g.ellipse(k * s * 0.62 * flap, -s * 0.42, s * 0.66 * flap, s * 0.62, k * 0.5, 0, TAU); g.moveTo(0, 0); g.ellipse(k * s * 0.46 * flap, s * 0.4, s * 0.46 * flap, s * 0.44, k * -0.5, 0, TAU); }
  g.fill();
  g.fillStyle = 'rgb(255 255 255 / 0.7)'; g.beginPath(); for (const k of [-1, 1]) { g.moveTo(k * s * 0.7 * flap, -s * 0.5); g.ellipse(k * s * 0.68 * flap, -s * 0.46, s * 0.22 * flap, s * 0.24, 0, 0, TAU); } g.fill();
  g.fillStyle = '#4a3320'; g.beginPath(); g.ellipse(0, 0, s * 0.12, s * 0.62, 0, 0, TAU); g.fill();
  g.restore();
}

/** Everything that stands still, painted once for a size, a theme and a place (`StillPicture`); the board's frame is the origin. */
export function paintPlace(g: G, l: Layout, p: Palette, place: Place, late: boolean, left: number, top: number, fullW: number, fullH: number): void {
  g.save();
  g.translate(left, top);
  const ground = (l.upright ? l.friends[0].y - l.friends[0].u * 0.1 : l.back - l.friends[0].u * 1.5) - top;
  paintScenery(g, fullW, fullH, place.scenes[late ? 1 : 0], p.scenery, { horizon: ground, taken: (x0, y0, x1, y1) => y1 > l.back - top - 6 && y0 < fullH && x1 > 0 && x0 < fullW });
  g.restore();
  table(g, l, p, place, left, left + fullW, top + fullH);
}

function table(g: G, l: Layout, p: Palette, place: Place, x0: number, x1: number, bottom: number): void {
  if (place.cover === 'earth') { earth(g, l, p, x0, x1, bottom); return; }
  const { back, front, cx } = l;
  const deep = front - back;
  const c = p.cloths[place.hue];
  const cell = Math.max(26, Math.min(60, l.half * 0.19));
  // the shade under it, the cover's fall, then its top
  const fall = Math.min(bottom - front + 8, cell * 1.9);
  if (front + fall < bottom) { g.fillStyle = p.shadow; g.fillRect(x0, front, x1 - x0, bottom - front); g.fillRect(x0, front, x1 - x0, fall + 14); }
  const hem = (drop: number) => {
    g.beginPath(); g.moveTo(x0, front - 2); g.lineTo(x1, front - 2);
    const n = Math.ceil((x1 - cx) / cell) + 1;
    g.lineTo(x1, front + fall - cell * 0.3 + drop);
    for (let i = n; i > -n; i--) { const x = cx + i * cell; g.quadraticCurveTo(x - cell / 2, front + fall + cell * 0.34 + drop, x - cell, front + fall - cell * 0.3 + drop); }
    g.closePath();
  };
  const many = Math.ceil(((x1 - x0) / cell) / 2) + 2;
  /** The cover's pattern between two heights: the near edge is the wide one, the lines run together a little towards the far one. */
  const pattern = (y0: number, y1: number, rows: number, narrow: number) => {
    const at = (i: number, y: number) => cx + i * cell * (1 - narrow * (1 - (y - y0) / (y1 - y0)));
    const edge = (r: number) => y0 + (y1 - y0) * (r / rows) ** (narrow ? 1.25 : 1);
    const strips = (step: number, wide: number) => { g.beginPath(); for (let i = -many * 2; i < many * 2; i += step) { g.moveTo(at(i, y0), y0); g.lineTo(at(i + wide, y0), y0); g.lineTo(at(i + wide, y1), y1); g.lineTo(at(i, y1), y1); g.closePath(); } g.fill(); };
    g.fillStyle = c.check;
    if (place.cover === 'stripe') { strips(3, 1.4); g.fillStyle = c.deep; strips(3, 0.36); return; }
    if (place.cover === 'flake') {
      // white flakes strewn on a plain cloth, smaller towards the far edge
      g.fillRect(x0, y0, x1 - x0, y1 - y0);
      g.strokeStyle = c.cloth; g.lineCap = 'round'; g.lineWidth = Math.max(1.4, cell * 0.06); g.beginPath();
      for (let r = 0; r < rows; r++) for (let i = -many; i < many; i++) { const y = (edge(r) + edge(r + 1)) / 2; const x = at(i * 2 + (r % 2), y); const q = cell * ((i + r) % 2 ? 0.34 : 0.2); const flat = narrow ? 0.5 : 0.9; for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI + 0.3; g.moveTo(x - Math.cos(a) * q, y - Math.sin(a) * q * flat); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q * flat); } }
      g.stroke();
      return;
    }
    strips(2, 1);
    g.beginPath(); for (let r = 0; r < rows; r += 2) g.rect(x0, edge(r), x1 - x0, edge(r + 1) - edge(r)); g.fill();
    g.fillStyle = c.deep;
    g.beginPath();
    for (let r = 0; r < rows; r += 2) for (let i = -many * 2; i < many * 2; i += 2) { const a = edge(r); const b = edge(r + 1); g.moveTo(at(i, a), a); g.lineTo(at(i + 1, a), a); g.lineTo(at(i + 1, b), b); g.lineTo(at(i, b), b); g.closePath(); }
    g.fill();
  };
  hem(5); g.fillStyle = c.hem; g.fill();
  g.save();
  hem(0); g.fillStyle = c.cloth; g.fill(); g.clip();
  pattern(front, front + cell * 4, 4, 0);
  // the fall is in its own shade, with folds
  g.fillStyle = c.shade; g.fillRect(x0, front, x1 - x0, fall + cell);
  g.globalAlpha = 0.6;
  g.beginPath();
  for (let i = -many; i < many; i++) { const x = cx + (i + 0.5) * cell * 2; g.moveTo(x, front); g.lineTo(x + cell * 0.36, front + fall + cell); g.lineTo(x - cell * 0.36, front + fall + cell); g.closePath(); }
  g.fill();
  g.restore();
  g.save();
  g.beginPath(); g.rect(x0, back, x1 - x0, deep); g.clip();
  g.fillStyle = c.cloth; g.fillRect(x0, back, x1 - x0, deep);
  pattern(back, front, Math.max(3, Math.min(9, Math.round(deep / cell / 0.62) | 1)), 0.12);
  g.restore();
  // the far edge's thickness and the near edge's light
  g.fillStyle = c.hem; g.fillRect(x0, back - 3, x1 - x0, 4);
  g.fillStyle = p.shine; g.globalAlpha = p.dark ? 0.18 : 0.5; g.fillRect(x0, front - 3, x1 - x0, 3); g.globalAlpha = 1;
}

/** No table: a clearing of trodden earth, where a fire may burn, with pebbles, fallen leaves and grass at its edges. */
function earth(g: G, l: Layout, p: Palette, x0: number, x1: number, bottom: number): void {
  const { back, cx, half } = l; const s = Math.max(6, half * 0.045);
  const { light, face, shade, deep } = p.earth;
  const n = Math.ceil((x1 - x0) / (s * 2.4)) + 2;
  const edge = (y: number, up: number, color: string, key: number) => { g.fillStyle = color; g.beginPath(); for (let i = 0; i < n; i++) { const x = x0 + (i + noise(i + key) * 0.8) * s * 2.4; const h = s * (1 + noise(i * 3 + key) * 1.1) * up; for (const k of [-0.5, 0, 0.5]) { g.moveTo(x + (k - 0.2) * s, y); g.quadraticCurveTo(x + k * s, y - h * 0.6, x + k * s * 2.2, y - h * (k ? 0.8 : 1.1)); g.quadraticCurveTo(x + (k + 0.1) * s, y - h * 0.5, x + (k + 0.22) * s, y); } } g.fill(); };
  edge(back + 1, 1, p.party[4]!, 5);
  g.fillStyle = face; g.fillRect(x0, back, x1 - x0, bottom - back);
  // lit where the fire will be
  for (const [k, color] of [[1, light], [0.7, p.earth.light]] as const) { g.globalAlpha = 0.5; g.fillStyle = color; g.beginPath(); g.ellipse(cx, back + (l.front - back) * 0.6, half * 1.7 * k, (l.front - back) * 0.6 * k, 0, 0, TAU); g.fill(); }
  g.globalAlpha = 1; g.fillStyle = deep; g.fillRect(x0, back, x1 - x0, 3);
  for (let i = 0; i < n * 3; i++) {
    const x = x0 + noise(i * 3 + 1) * (x1 - x0); const y = back + 8 + noise(i * 3 + 2) ** 0.8 * (bottom - back - 8); const near = (y - back) / (bottom - back); const r = s * (0.14 + 0.3 * noise(i * 3)) * (0.6 + near);
    g.fillStyle = shade; g.beginPath(); g.ellipse(x, y + r * 0.3, r * 1.15, r * 0.7, 0, 0, TAU); g.fill();
    if (i % 4 === 0) { g.fillStyle = p.party[i % 8 ? 1 : 4]!; g.globalAlpha = 0.75; g.beginPath(); g.ellipse(x, y, r * 1.7, r * 0.8, i, 0, TAU); g.fill(); g.globalAlpha = 1; } else { g.fillStyle = i % 3 ? p.stone.light : light; g.beginPath(); g.ellipse(x, y, r, r * 0.62, 0, 0, TAU); g.fill(); }
  }
}

/* ---------------- the goods: what is ready so far ---------------- */

/** A piece: what it is of, its part of the whole (`a` to `b`), and how thick its kind is here (a giant's is thicker). */
export interface Stored { kind: ThingKind; right: boolean; seed: number; lines: readonly number[]; a: number; b: number; fat: number }

/** Makes `o` this piece at half the whole's length `A`. */
export function wear(o: Body, w: Readonly<Stored>, A: number): Body {
  const art = artOf(w.kind);
  o.kind = w.kind; o.A = A; o.H = A * art.thick * w.fat; o.a = w.a; o.b = w.b; o.brokenA = w.a > (art.from ?? -1); o.brokenB = w.b < 1; o.seed = w.seed; o.lines = w.lines;
  return o;
}
/** Half the whole's length, for a piece that is to be `long` pixels: a small part of a giant stays small. */
export const lengthOf = (w: Readonly<Stored>, long: number): number => long / Math.max(w.b - w.a, 0.72);

const curve = new Curve();
const piece: Body = { kind: 'grisina', curve, A: 1, H: 1, a: -1, b: 0, brokenA: false, brokenB: true, seed: 1, lines: [0] };
/** A piece laid down on the table or stood in a jar: its middle at (x, y). `to` cuts its far end short (a bite). */
export function drawPiece(g: G, w: Readonly<Stored>, x: number, y: number, A: number, turn: number): void {
  wear(piece, w, A);
  const mid = (w.a + w.b) / 2;
  curve.bend(A, 0, mid, 0, w.a, w.b).at(mid, 0);
  g.save();
  g.translate(x, y); g.rotate(turn); g.translate(-curve.x, -curve.y);
  drawThing(g, piece, null, 0);
  g.restore();
}

/** Where the `i`th piece of a place comes to rest: its middle in sizes from the foot, its turn and its length. */
export function restOf(id: GoodsId, i: number, right: boolean): { x: number; y: number; turn: number; long: number } {
  const home = homeOf(id);
  const [x, y, turn, long] = home.rest(i);
  return { x, y, turn: turn + (home.stand && !right ? Math.PI : 0), long };
}

/** One place with what it holds. */
export function drawGoods(g: G, id: GoodsId, at: Spot, held: readonly Stored[], p: Palette, h: Hold): void {
  const u = at.u; const home = homeOf(id);
  g.save();
  g.translate(at.x, at.y);
  g.fillStyle = p.shadow;
  g.beginPath(); g.ellipse(u * 0.06, 0.02 * u, u * home.shadow, u * 0.17, 0, 0, TAU); g.fill();
  if (h.bounce > 0) { const k = Math.sin(h.bounce * Math.PI * 2) * h.bounce * 0.09; g.scale(1 + k, 1 - k); }
  h.n = held.length;
  home.draw(g, u, p, () => held.forEach((s, i) => { const r = restOf(id, i, s.right); drawPiece(g, s, r.x * u, r.y * u, lengthOf(s, r.long * u), r.turn); }), h);
  g.restore();
}

/** A soft shadow on the table under the thing that is held over it: wider and fainter the higher it is. */
export function thingShadow(g: G, l: Layout, p: Palette, wide: number, lift: number): void {
  g.fillStyle = p.shadow;
  g.globalAlpha = clamp01(0.85 - lift * 0.4);
  g.beginPath(); g.ellipse(l.cx, l.back + Math.min(26, (l.front - l.back) * 0.16), wide, clamp(l.half * 0.05), 0, 0, TAU); g.fill();
  g.globalAlpha = 1;
}
const clamp = (n: number): number => Math.max(5, Math.min(14, n));
