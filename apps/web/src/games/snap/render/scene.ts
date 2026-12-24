import { TAU, clamp01 } from '../../kit/canvas';
import { paintScenery, type SceneSpec } from '../../kit/scenery';
import type { FriendId } from '../../kit/cast';
import { linesOf } from '../engine/game';
import type { ThingKind, ThingSpec } from '../engine/types';
import { artOf, drawThing, outline, type Body, type G, type Strain } from './brush';
import { Curve } from './curve';
import { homeOf, type Hold } from './homes';
import { drawChip } from './signs';
import type { GoodsId, Layout, Spot } from './layout';
import type { Cloth, ClothHue, Palette } from './palette';

/** What a cover's pattern is woven on: from `y0` down to `y1` between `x0` and `x1`, the lines running together a little towards the far edge. */
export interface Weave { x0: number; x1: number; y0: number; y1: number; rows: number; cell: number; many: number; /** The far part of the table lies flatter than the fall. */ flat: boolean; c: Cloth; at(i: number, y: number): number; edge(r: number): number; strips(step: number, wide: number): void }
export type Cover = (g: G, w: Weave) => void;
/** Squares: bands across bands, darker where they cross. */
export const check: Cover = (g, { rows, many, c, x0, x1, at, edge, strips }) => {
  g.fillStyle = c.check; strips(2, 1);
  g.beginPath(); for (let r = 0; r < rows; r += 2) g.rect(x0, edge(r), x1 - x0, edge(r + 1) - edge(r)); g.fill();
  g.fillStyle = c.deep;
  g.beginPath();
  for (let r = 0; r < rows; r += 2) for (let i = -many * 2; i < many * 2; i += 2) { const a = edge(r); const b = edge(r + 1); g.moveTo(at(i, a), a); g.lineTo(at(i + 1, a), a); g.lineTo(at(i + 1, b), b); g.lineTo(at(i, b), b); g.closePath(); }
  g.fill();
};

/**
 * A unit's place: what is behind (kit/scenery.ts) in its first half and in its second (the hour goes on), the table's
 * cover, and what lives in the air there. The meadow is always here; the others come with their packs (packs.ts).
 */
export interface Place {
  scenes: readonly [SceneSpec, SceneSpec];
  cover: Cover;
  hue: ClothHue;
  /** No table: the ground itself, painted by the place. */
  ground?(g: G, l: Layout, p: Palette, x0: number, x1: number, bottom: number): void;
  /** Never a cloth here (there is a fire). */
  bare?: boolean;
  /** Where pieces go here, when not to their own place (`all`: whatever is not named). */
  homes?: Partial<Record<ThingKind | 'all', GoodsId>>;
  /** Over the scenery and behind the friends, each frame: a butterfly, snow, the northern lights at the end. */
  air?(g: G, l: Layout, p: Palette, now: number, still: boolean, won: number, who: readonly FriendId[]): void;
}
export const PLACES: Partial<Record<number, Place>> = {};
/** A meadow and a plain checked cloth, for a place whose art cannot be had. */
const PLAIN: Place = { cover: check, hue: 'red', scenes: [{ seed: 11, season: 'summer', hour: 'day', props: [] }, { seed: 14, season: 'summer', hour: 'warm', props: [] }] };
/** The cloths a child has won (covers.ts), by look: they lie on every table, but not by the fire. */
export const LOOKS: Partial<Record<string, Pick<Place, 'cover' | 'hue'>>> = {};
export const placeOf = (unit: number): Place => PLACES[unit] ?? PLAIN;
/** Where a thing's pieces go: at some tables elsewhere than by themselves. */
export const homeFor = (kind: ThingKind, place: Place): GoodsId => place.homes?.[kind] ?? place.homes?.all ?? artOf(kind).home;

/** Everything that stands still, painted once for a size, a theme and a place (`StillPicture`); the board's frame is the origin. */
export function paintPlace(g: G, l: Layout, p: Palette, place: Place, look: string, late: boolean, left: number, top: number, fullW: number, fullH: number): void {
  g.save();
  g.translate(left, top);
  const ground = (l.upright ? l.friends[0].y - l.friends[0].u * 0.1 : l.back - l.friends[0].u * 1.5) - top;
  paintScenery(g, fullW, fullH, place.scenes[late ? 1 : 0], p.scenery, { horizon: ground, taken: (x0, y0, x1, y1) => y1 > l.back - top - 6 && y0 < fullH && x1 > 0 && x0 < fullW });
  g.restore();
  table(g, l, p, place, look, left, left + fullW, top + fullH);
}

function table(g: G, l: Layout, p: Palette, place: Place, look: string, x0: number, x1: number, bottom: number): void {
  if (place.ground && (place.bare || !LOOKS[look])) { place.ground(g, l, p, x0, x1, bottom); return; }
  const { cover, hue } = LOOKS[look] ?? place;
  const { back, front, cx } = l;
  const deep = front - back;
  const c = p.cloths[hue];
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
    cover(g, { x0, x1, y0, y1, rows, cell, many, flat: narrow > 0, c, at, edge, strips });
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

/* ---------------- the goods: what is ready so far ---------------- */

/** A piece: what it is of, its part of the whole (`a` to `b`), and how thick its kind is here (a giant's is thicker). */
export interface Stored { kind: ThingKind; right: boolean; seed: number; lines: readonly number[]; a: number; b: number; fat: number; /** A bundle of its kind. */ pile?: boolean }

/** A friend's snack: what it eats now, since when, how many bites it has had, and what came meanwhile. */
export interface Meal { what: Stored | null; at: number; bites: number; next: Stored[] }
/** What friends do with their paws (mates.ts): `meal` eats on, says at each new bite that crumbs fall, and takes the next piece; `cheer` waves both. `end`: which friend, -1 the left one. */
export const MATES: {
  meal(g: G, m: Meal, x: number, y: number, u: number, paw: string, now: number, still: boolean): boolean;
  cheer(g: G, x: number, y: number, u: number, end: -1 | 1, paw: string, joy: number, now: number, still: boolean): void;
} = { meal: (_g, m) => { m.what = m.next.shift() ?? null; return false; }, cheer: () => {} };

/** What the ways to play that change a level need drawn: a bundle (`gone`: its sticks that gave), the piece a friend asks for, a friend's paws at the other end. Plain, or nothing, until its pack is here (ideas.ts). */
export const IDEAS: {
  bundle(g: G, o: Body, strain: Readonly<Strain> | null, sway: number, gone: number, many: number): void;
  /** (`foot`: how low it may reach.) Returns its upper corner, where the rule's sign may sit. */
  want(g: G, w: Readonly<Stored>, x: number, foot: number, A: number, H: number, p: Palette): readonly [number, number];
  paws(g: G, o: Body, end: -1 | 1, wind: number, color: string): void;
} = { bundle: (g, o, strain, sway) => { drawThing(g, o, strain, sway); }, want: (g, w, x, foot, A, H) => { drawPiece(g, w, x, foot - H, A, 0); return [x + A * 0.5, foot - H * 2]; }, paws: () => {} };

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
  if (w.pile) IDEAS.bundle(g, piece, null, 0, 0, 3); else drawThing(g, piece, null, 0);
  g.restore();
}

/** Where a piece will lie one day: its shape, pale, with a dashed edge. */
function drawSlot(g: G, w: Readonly<Stored>, x: number, y: number, A: number, turn: number, p: Palette): void {
  wear(piece, w, A);
  const mid = (w.a + w.b) / 2;
  curve.bend(A, 0, mid, 0, w.a, w.b).at(mid, 0);
  g.save();
  g.translate(x, y); g.rotate(turn); g.translate(-curve.x, -curve.y);
  piece.brokenA = piece.brokenB = false;
  outline(g, piece, -piece.H * 0.08);
  g.fillStyle = p.slot; g.fill();
  g.strokeStyle = p.slotEdge; g.lineWidth = Math.max(1.5, A * 0.022); g.lineCap = 'round'; g.setLineDash([A * 0.05, A * 0.07]); g.stroke();
  g.restore();
}
/** A thing whole and straight, its middle at (x, y) and half as long as `half`. */
export function drawWholeThing(g: G, spec: Pick<ThingSpec, 'kind' | 'rule' | 'lines' | 'big'>, lines: readonly number[], x: number, y: number, half: number, turn = 0): void {
  const art = artOf(spec.kind); const [pl, pr] = art.past ?? [0, 0]; const from = art.from ?? -1;
  const A = half / (1 + (art.thick * (pl + pr)) / 2);
  drawPiece(g, { kind: spec.kind, right: false, seed: 5 + (spec.lines?.length ?? 0) * 3, lines, a: from, b: 1, fat: spec.big ? 1.25 : 1, pile: spec.rule === 'pile' }, x + ((pl - pr) * art.thick * A) / 2, y, A, turn);
}

/** One of several that lie there to choose from: where, and how it is drawn. */
export interface Offer { spec: ThingSpec; lines: readonly number[]; x: number; y: number; half: number }
/** How a choice is laid out: the bare things, each under its first sign, with a bar under the marked one, until its cards are here (choice.ts). */
export const CHOICE: { card(g: G, o: Readonly<Offer>, mark: boolean, bob: number, p: Palette): void; wish(g: G, l: Layout, who: 0 | 1, o: Readonly<Offer>, p: Palette): void } = {
  card(g, o, mark, bob, p) {
    drawWholeThing(g, o.spec, o.lines, o.x, o.y + bob, o.half); drawChip(g, linesOf(o.spec).find((q) => q.order === 1)!.rule, o.x, o.y - o.half * 0.7, 20, -1, 0, p);
    if (mark) { g.fillStyle = p.chipLip; g.fillRect(o.x - o.half, o.y + o.half * 0.8, o.half * 2, 6); } },
  wish() { /* it is said in words */ },
};

/** Where the `i`th piece of a place comes to rest: its middle in sizes from the foot, its turn and its length. */
export function restOf(id: GoodsId, i: number, right: boolean): { x: number; y: number; turn: number; long: number } {
  const home = homeOf(id);
  const [x, y, turn, long] = home.rest(i);
  return { x, y, turn: turn + (home.stand && !right ? Math.PI : 0), long };
}

/** How high a place with `n` pieces stands, in its sizes: over that a friend's face is seen. */
export function tallOf(id: GoodsId, n: number): number {
  const home = homeOf(id); let most = home.tall ?? 0.7;
  for (let i = 0; i < Math.min(6, n); i++) { const [, y, turn, long] = home.rest(i); most = Math.max(most, Math.abs(Math.sin(turn)) * long / 2 - y); }
  return most;
}

/** One place with what it holds. */
export function drawGoods(g: G, id: GoodsId, at: Spot, held: readonly Stored[], due: readonly Stored[], p: Palette, h: Hold): void {
  const u = at.u; const home = homeOf(id);
  g.save();
  g.translate(at.x, at.y);
  g.fillStyle = p.shadow;
  g.beginPath(); g.ellipse(u * 0.06, 0.02 * u, u * home.shadow, u * 0.17, 0, 0, TAU); g.fill();
  if (h.bounce > 0) { const k = Math.sin(h.bounce * Math.PI * 2) * h.bounce * 0.09; g.scale(1 + k, 1 - k); }
  // (six places and no more are shown waiting: after that they lie over one another)
  home.draw(g, u, p, () => { for (let i = Math.min(5, due.length - 1); i >= held.length; i--) { const w = due[i]!; const r = restOf(id, i, w.right); drawSlot(g, w, r.x * u, r.y * u, lengthOf(w, r.long * u), r.turn, p); } held.forEach((s, i) => { const r = restOf(id, i, s.right); drawPiece(g, s, r.x * u, r.y * u, lengthOf(s, r.long * u), r.turn); }); }, h);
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
