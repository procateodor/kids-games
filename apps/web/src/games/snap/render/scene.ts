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
/**
 * A unit's place: what is behind (kit/scenery.ts) in its first half and in its second (the hour goes on), the table's
 * cover, and what lives in the air there. The meadow is always here; the others come with their packs (packs.ts).
 */
export interface Place {
  scenes: readonly [SceneSpec, SceneSpec];
  /** Checked, when it does not say. */
  cover?: Cover;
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
const PLAIN: Place = { hue: 'red', scenes: [{ seed: 11, season: 'summer', hour: 'day', props: [] }, { seed: 14, season: 'summer', hour: 'warm', props: [] }] };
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
  if (place.ground && (place.bare || !LOOKS[look])) place.ground(g, l, p, left, left + fullW, top + fullH); else CLOTH.lay(g, l, p, LOOKS[look] ?? place, left, left + fullW, top + fullH);
}

/** The cloth on the table: one plain colour until its weave is here (cloth.ts). */
export const CLOTH: { lay(g: G, l: Layout, p: Palette, { cover, hue }: Pick<Place, 'cover' | 'hue'>, x0: number, x1: number, bottom: number): void } = {
  lay(g, l, p, { hue }, x0, x1, bottom) { g.fillStyle = p.cloths[hue].cloth; g.fillRect(x0, l.back - 3, x1 - x0, bottom); },
};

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

/**
 * What lies in a place, as one picture: a piece is hundreds of strokes, and drawn anew each frame they were half of the
 * board's work. It is painted when `key` is new, on the screen's own pixels (`fx`, `fy`: how far into one the foot is),
 * so it is as sharp as drawn in place, which it is where there is no second canvas.
 */
export class Lying {
  /** How many times it was painted (the tests hold it to once per change). */
  paints = 0;
  private readonly canvas = document.createElement('canvas');
  private key = '';
  private ox = 0;
  private oy = 0;
  draw(g: G, key: string, dpr: number, fx: number, fy: number, paint: (g: G | null, room: (x: number, y: number, r: number) => void) => void): void {
    const { canvas } = this;
    const c = canvas.getContext('2d');
    if (!c) { paint(g, () => {}); return; }
    if (key !== this.key) {
      this.key = key; this.paints++;
      let l = 0; let t = 0; let r = 0; let b = 0;
      paint(null, (x, y, a) => { l = Math.max(l, a - x); r = Math.max(r, a + x); t = Math.max(t, a - y); b = Math.max(b, a + y); });
      this.ox = Math.ceil(l * dpr) + fx; this.oy = Math.ceil(t * dpr) + fy;
      // (setting the size clears it)
      canvas.width = Math.ceil(this.ox + r * dpr); canvas.height = Math.ceil(this.oy + b * dpr);
      c.setTransform(dpr, 0, 0, dpr, this.ox, this.oy);
      paint(c, () => {});
    }
    g.drawImage(canvas, -this.ox / dpr, -this.oy / dpr, canvas.width / dpr, canvas.height / dpr);
  }
}
const part = (n: number): number => n - Math.floor(n);

/** One place with what it holds. `pic` keeps its pieces' picture for a `key` that says which they are; (`left`, `top`): the screen's corner. */
export function drawGoods(g: G, id: GoodsId, at: Spot, held: readonly Stored[], due: readonly Stored[], p: Palette, h: Hold, pic: Lying, key: string, dpr: number, left: number, top: number): void {
  const u = at.u; const home = homeOf(id);
  g.save();
  g.translate(at.x, at.y);
  g.fillStyle = p.shadow;
  g.beginPath(); g.ellipse(u * 0.06, 0.02 * u, u * home.shadow, u * 0.17, 0, 0, TAU); g.fill();
  if (h.bounce > 0) { const k = Math.sin(h.bounce * Math.PI * 2) * h.bounce * 0.09; g.scale(1 + k, 1 - k); }
  home.draw(g, u, p, () => pic.draw(g, key, dpr, part((at.x - left) * dpr), part((at.y - top) * dpr), (c, room) => {
    const one = (w: Stored, i: number, slot: boolean) => {
      const r = restOf(id, i, w.right); const x = r.x * u; const y = r.y * u; const A = lengthOf(w, r.long * u);
      room(x, y, A * (1 + 3 * artOf(w.kind).thick * w.fat));
      if (c) { if (slot) drawSlot(c, w, x, y, A, r.turn, p); else drawPiece(c, w, x, y, A, r.turn); }
    };
    // (six places and no more are shown waiting: after that they lie over one another)
    for (let i = Math.min(5, due.length - 1); i >= held.length; i--) one(due[i]!, i, true);
    held.forEach((w, i) => one(w, i, false));
  }), h);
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
