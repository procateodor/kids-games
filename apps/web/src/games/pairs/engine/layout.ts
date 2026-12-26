/**
 * Where the cards lie (D-163). Pure arithmetic, no DOM: the play screen hands in the board's size and gets back rows,
 * columns and a card's size; the engine itself never asks.
 *
 * A board of so many pairs has one shape, `long` × `short` cells. On a wide board the long side lies across; on a tall
 * one (a phone held upright) the same shape is turned on its side, so a 4 × 3 board becomes 3 × 4 and every card keeps
 * its neighbours. Seven pairs are fourteen cards on a 5 × 3 shape whose middle cell is left empty.
 */

/** The shape for each number of pairs a board may have: [long, short]. */
export const SHAPES: Readonly<Record<number, readonly [number, number]>> = {
  2: [2, 2], 3: [3, 2], 4: [4, 2], 5: [5, 2], 6: [4, 3], 7: [5, 3], 8: [4, 4], 10: [5, 4], 12: [6, 4],
};

export const shapeOf = (pairs: number): readonly [number, number] => {
  const shape = SHAPES[pairs];
  if (!shape) throw new Error(`Pairs: no board shape for ${pairs} pairs`);
  return shape;
};

/** The cell left empty (the middle one) on a shape with one cell more than cards; −1 where every cell holds a card. */
export function holeOf(pairs: number): number {
  const [long, short] = shapeOf(pairs);
  return long * short > pairs * 2 ? Math.floor((long * short) / 2) : -1;
}

/**
 * The two halves of a board, cut between two lines of cells: across the long side where it can be, else along it (a
 * shape with an odd long side has an even short one; seven pairs have no two halves).
 */
export const cutsLong = (pairs: number): boolean => shapeOf(pairs)[0] % 2 === 0;
/** A slot's half (0 or 1), and the slots of the other half that match it: folded over the middle, or moved across as it lies. */
export function halfOf(slot: number, pairs: number): { half: number; mirror: number; copy: number } {
  const [long, short] = shapeOf(pairs);
  const c = slot % long;
  const r = Math.floor(slot / long);
  if (cutsLong(pairs)) return { half: c < long / 2 ? 0 : 1, mirror: r * long + long - 1 - c, copy: r * long + ((c + long / 2) % long) };
  return { half: r < short / 2 ? 0 : 1, mirror: (short - 1 - r) * long + c, copy: ((r + short / 2) % short) * long + c };
}
/** The slots that lie round a slot, corners too: where a lantern's light falls. */
export function roundOf(slot: number, pairs: number): number[] {
  const [long, short] = shapeOf(pairs);
  const hole = holeOf(pairs);
  const cell = hole >= 0 && slot >= hole ? slot + 1 : slot;
  const [c, r] = [cell % long, Math.floor(cell / long)];
  const out: number[] = [];
  for (let y = Math.max(0, r - 1); y <= Math.min(short - 1, r + 1); y++) {
    for (let x = Math.max(0, c - 1); x <= Math.min(long - 1, c + 1); x++) {
      const at = y * long + x;
      if (at !== cell && at !== hole) out.push(hole >= 0 && at > hole ? at - 1 : at);
    }
  }
  return out;
}
/** Which line along the long side a slot is in: the order in which a peek goes over the table. */
export function lineOf(slot: number, pairs: number): number {
  const hole = holeOf(pairs);
  return (hole >= 0 && slot >= hole ? slot + 1 : slot) % shapeOf(pairs)[0];
}

/** A card can be this small and no smaller where the board allows it (a child's finger), and never larger than `CARD_MAX`. */
export const CARD_MIN = 56;
// (a small board on a tablet or a desktop has room for large friends: the youngest players get the biggest cards; on
// a screen of television size this grows with it, `boardScale`)
export const CARD_MAX = 232;
/**
 * The board's scale past a desktop's (D-176): 1 up to a board 1300 px on its short side (a 2560 × 1440 screen), then
 * in step with it, so on a screen of television size (3840 × 2160 and up, at one device pixel per CSS pixel) the cards,
 * their margins and gaps grow with the screen instead of standing in its middle at a desktop's size.
 */
export const boardScale = (least: number): number => Math.max(1, least / 1300);
/** A card is as wide as tall, or taller by up to this much when the board has the height for it. */
const TALL = 1.16;

export interface Grid {
  cols: number;
  rows: number;
  /** The long side lies across (a wide board); otherwise the shape is turned on its side. */
  across: boolean;
  cardW: number;
  cardH: number;
  gap: number;
  /** The top left corner of the first cell. */
  x0: number;
  y0: number;
}

function fit(cols: number, rows: number, width: number, height: number, pad: number, gap: number, max: number): { w: number; h: number } {
  const w = Math.min(max, Math.floor((width - 2 * pad - (cols - 1) * gap) / cols));
  const room = Math.floor((height - 2 * pad - (rows - 1) * gap) / rows);
  const side = Math.min(w, room);
  return { w: side, h: Math.min(room, Math.round(side * TALL)) };
}

/**
 * The grid for a board of `pairs` on a `width` × `height` box: whichever way round gives the larger cards, the cards
 * as large as the box allows, the whole grid in the middle. Where the cards would come out under `CARD_MIN` the
 * margins and the gaps give way first.
 */
export function fitGrid(pairs: number, width: number, height: number): Grid {
  const [long, short] = shapeOf(pairs);
  const least = Math.min(width, height);
  const k = boardScale(least);
  const max = Math.round(CARD_MAX * k);
  let pad = Math.max(8, Math.min(Math.round(28 * k), Math.round(least * 0.04)));
  // (the gap holds the lip under each card)
  let gap = Math.max(8, Math.min(Math.round(16 * k), Math.round(least * 0.022)));
  let wide = fit(long, short, width, height, pad, gap, max);
  let tall = fit(short, long, width, height, pad, gap, max);
  if (Math.max(wide.w, tall.w) < CARD_MIN) {
    pad = 4; gap = 6;
    wide = fit(long, short, width, height, pad, gap, max);
    tall = fit(short, long, width, height, pad, gap, max);
  }
  const across = wide.w > tall.w || (wide.w === tall.w && (wide.h > tall.h || (wide.h === tall.h && width >= height)));
  const cols = across ? long : short;
  const rows = across ? short : long;
  const { w, h } = across ? wide : tall;
  const cardW = Math.max(1, w);
  const cardH = Math.max(1, h);
  return {
    cols, rows, across, cardW, cardH, gap,
    x0: Math.round((width - cols * cardW - (cols - 1) * gap) / 2),
    // the lip under the last row is part of the picture: the grid sits a little above the middle for it
    y0: Math.max(pad, Math.round((height - rows * cardH - (rows - 1) * gap) / 2) - 2),
  };
}

/** The row and column (from 0) of the card in `slot`. */
export function cellOf(slot: number, pairs: number, grid: Pick<Grid, 'across'>): { col: number; row: number } {
  const [long] = shapeOf(pairs);
  const hole = holeOf(pairs);
  const cell = hole >= 0 && slot >= hole ? slot + 1 : slot;
  const u = cell % long;
  const v = Math.floor(cell / long);
  return grid.across ? { col: u, row: v } : { col: v, row: u };
}

/** The slot at a row and column, or −1 for the empty cell and for anything off the board. */
export function slotAt(col: number, row: number, pairs: number, grid: Pick<Grid, 'across' | 'cols' | 'rows'>): number {
  if (col < 0 || row < 0 || col >= grid.cols || row >= grid.rows) return -1;
  const [long] = shapeOf(pairs);
  const hole = holeOf(pairs);
  const cell = grid.across ? row * long + col : col * long + row;
  if (cell === hole) return -1;
  return hole >= 0 && cell > hole ? cell - 1 : cell;
}

/** The slot a step of (`dx`, `dy`) from `slot` leads to: the next card that way, over the empty cell; `slot` itself at the board's edge. */
export function stepFrom(slot: number, dx: number, dy: number, pairs: number, grid: Pick<Grid, 'across' | 'cols' | 'rows'>): number {
  let { col, row } = cellOf(slot, pairs, grid);
  for (let i = 0; i < 2; i++) {
    col += dx; row += dy;
    if (col < 0 || row < 0 || col >= grid.cols || row >= grid.rows) return slot;
    const next = slotAt(col, row, pairs, grid);
    if (next >= 0) return next;
  }
  return slot;
}
