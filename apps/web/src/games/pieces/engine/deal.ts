import { rand, randInt, type HasRng } from '../../kit/rng';
import { FREE_HUES, HUE_OF, PICTURES, SHAPE_OF, type Row } from './pictures';
import { PERIOD } from './shapes';
import type { Alive, Hue, Outline, Picture, Piece, Shape, Slip, Slot } from './types';

/**
 * Dealing a picture (D-203). The picture a level names is fixed; the run's seed chooses the rest: whether it is
 * drawn as written or as in a mirror, the colours of its free pieces, the order the pieces lie in the tray, and
 * which of them lie turned and by how much. The same seed deals the same picture every time.
 */

/** Shuffles in place (Fisher and Yates), from the run's seed. */
export function shuffle<T>(s: HasRng, list: T[]): T[] {
  for (let i = list.length - 1; i > 0; i--) {
    const j = randInt(s, i + 1);
    const t = list[i]!; list[i] = list[j]!; list[j] = t;
  }
  return list;
}

/** A turn as seen in a mirror: what points right points left; a right angle changes its side. */
function mirrored(shape: Shape, rot: number): number {
  if (shape === 'right') return 3 - rot;
  return PERIOD[shape] === 4 && rot % 2 ? 4 - rot : rot;
}

/**
 * A picture from its rows: the outlines round their centres, the picture's box starting at 0, 0. `free` gives the
 * free colours (A, B, C) their hues. A rectangle and an oval are kept lying (wider than tall): one written standing
 * stands a quarter turn.
 */
export function pictureFrom(key: string, rows: readonly Row[], alive: Alive, free: readonly Hue[], mirror = false): Picture {
  const x0 = Math.min(...rows.map((r) => r[2]));
  const y0 = Math.min(...rows.map((r) => r[3]));
  const w = Math.max(...rows.map((r) => r[2] + r[4])) - x0;
  const h = Math.max(...rows.map((r) => r[3] + r[5])) - y0;
  const slots = rows.map(([code, hue, x, y, bw, bh, turn = 0]): Slot => {
    const shape = SHAPE_OF[code];
    // (a parallelogram is written with its turn, like the shapes that point somewhere)
    const lying = shape === 'rect' || shape === 'oval';
    let rot = lying ? (bw < bh ? 1 : 0) : turn;
    const own = rot % 2 ? { w: bh, h: bw } : { w: bw, h: bh };
    if (mirror) rot = mirrored(shape, rot);
    const left = mirror ? w - (x - x0) - bw : x - x0;
    return {
      shape, w: own.w, h: own.h, rot, x: left + bw / 2, y: y - y0 + bh / 2,
      hue: hue === 'A' ? free[0]! : hue === 'B' ? free[1]! : hue === 'C' ? free[2]! : HUE_OF[hue],
    };
  });
  return { key, w, h, slots, alive };
}

/** A level's picture for a seed: mirrored or not (never where a parallelogram would become its own mirror image), its free colours chosen. */
export function dealPicture(s: HasRng, key: string): Picture {
  const def = PICTURES[key]!;
  const fixed = new Set(def.rows.map((r) => r[1]).filter((c): c is keyof typeof HUE_OF => c in HUE_OF).map((c) => HUE_OF[c]));
  const free = shuffle(s, FREE_HUES.filter((hue) => !fixed.has(hue)));
  const mirror = rand(s) < 0.5 && !def.rows.some((r) => r[0] === 'pa');
  return pictureFrom(key, def.rows, def.alive, free, mirror);
}

/**
 * The pieces of a picture as they lie in the tray: in an order of the seed's, `turned` of them a quarter turn or
 * more away from how their outlines stand (at most `turns` taps away). A circle and a square are never among the
 * turned: they look the same whichever way they lie. `lead` puts a turned piece first (the one a hand shows).
 */
export function dealPieces(s: HasRng, picture: Picture, turned: number, turns: number, lead = false): Piece[] {
  const pieces = picture.slots.map((slot, i): Piece => ({ id: i, home: i, shape: slot.shape, w: slot.w, h: slot.h, hue: slot.hue, rot: slot.rot, at: -1, cell: 0, wrongs: 0 }));
  const able = shuffle(s, pieces.filter((p) => PERIOD[p.shape] > 1)).slice(0, turned);
  for (const p of able) {
    // taps still needed: one for a shape that looks the same upside down, one to `turns` for the rest
    const need = PERIOD[p.shape] === 2 ? 1 : 1 + randInt(s, Math.max(1, Math.min(3, turns)));
    p.rot = (p.rot + 4 - need) % 4;
  }
  const order = shuffle(s, pieces.slice());
  if (lead && able.length) {
    const at = order.indexOf(able[0]!);
    order[at] = order[0]!;
    order[0] = able[0]!;
  }
  order.forEach((p, cell) => { p.cell = cell; });
  return pieces;
}

/** What a practice picture is like: how it is drawn, what turns, and whether its inner edges show from the start. */
export interface Easy { picture: Picture; outline: Outline; turned: number; turns: number; reveal: boolean }

const PLAIN: ReadonlyArray<Row[0]> = ['ci', 'sq', 'tr', 'st', 'he'];

/**
 * One more picture, made up for practice after a kind of slip happened twice: the same kind of match in an easier
 * form. Shapes mixed up: three plain shapes, each outline in its piece's colour. Sizes mixed up: one shape in
 * three sizes far apart, each in a colour of its own. A turn forgotten: two pieces, one tap away each, with the
 * hand on the first. A place missed in a shadow: a small house whose inner edges show faintly from the start.
 */
export function easier(s: HasRng, slip: Slip): Easy {
  const hues = shuffle(s, FREE_HUES.slice());
  const hue = (i: number): 'A' | 'B' | 'C' => (['A', 'B', 'C'] as const)[i]!;
  if (slip === 'size') {
    const shape = (['ci', 'sq', 'st', 'he'] as const)[randInt(s, 4)]!;
    const rows: Row[] = [[shape, hue(0), 0, 2.4, 2, 2], [shape, hue(1), 2.3, 1.4, 3, 3], [shape, hue(2), 5.6, 0, 4.4, 4.4]];
    return { picture: pictureFrom('easy', rows, 'grow', hues), outline: 'colour', turned: 0, turns: 0, reveal: false };
  }
  if (slip === 'turn') {
    const second = (['he', 'ha', 'st'] as const)[randInt(s, 3)]!;
    const rows: Row[] = [['tr', 'A', 0.5, 0, 4, 4], second === 'ha' ? ['ha', 'B', 5, 1, 4.5, 3] : [second, 'B', 5.5, 0, 4, 4]];
    return { picture: pictureFrom('easy', rows, 'grow', hues), outline: 'colour', turned: 2, turns: 1, reveal: false };
  }
  if (slip === 'place') {
    const rows: Row[] = [['tr', 'A', 0, 0, 5.5, 3], ['sq', 'B', 0.75, 3, 4, 4], ['re', 'C', 4.75, 4.6, 4.5, 2.4]];
    return { picture: pictureFrom('easy', rows, 'grow', hues, rand(s) < 0.5), outline: 'shadow', turned: 0, turns: 0, reveal: true };
  }
  const shapes = shuffle(s, PLAIN.slice()).slice(0, 3);
  const rows = shapes.map((code, i): Row => [code, hue(i), i * 3.5, 0, 3, 3]);
  return { picture: pictureFrom('easy', rows, 'grow', hues), outline: 'colour', turned: 0, turns: 0, reveal: false };
}
