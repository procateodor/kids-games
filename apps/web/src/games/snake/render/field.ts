import type { Place } from '../../kit/place';
import type { GameConfig } from '../engine/types';
import type { Palette } from './palette';

/**
 * What does not move on Snake's board: the meadow round it, the hedge or the arrows along its edge, the lawn and the
 * stone walls. The renderer paints it once into a layer of its own (render/renderer.ts). Each chapter is a place of its
 * own (kit/place.ts): the garden, a violet glade of crystals, a rocky pass; what grows and what lies there changes, the
 * field does not.
 */

const TAU = Math.PI * 2;

/** Where the field is in its box, and what the layer covers, in CSS px. */
export interface FieldBox {
  cell: number;
  ox: number;
  oy: number;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/**
 * Full screen (D-177): the meadow round the board is laid out on a lattice of this many CSS pixels, from the screen's
 * top left corner (so a board that moves or grows never rearranges it).
 */
const MEADOW_CELL = 92;
/** A tuft's three blades: how far each leans and how tall it is, in CSS pixels. */
const TUFT = [[-7, 11], [0, 16], [7, 12]] as const;

/** A whole number scrambled into [0, 1): what grows in a cell of the meadow comes from the cell's own place. */
function noise(n: number): number {
  let h = Math.imul(n | 0, 0x9e3779b1);
  h ^= h >>> 15; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

const dot = (g: CanvasRenderingContext2D, x: number, y: number, r: number) => { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); };

/** How far the field's edge (the hedge, or the arrows) reaches out from the field, in CSS px. */
export const edgeOf = (cfg: Pick<GameConfig, 'wrap'>, cell: number): number => (cfg.wrap ? Math.max(9, cell * 0.36) : Math.max(9, Math.min(26, cell * 0.56)));

/** A crystal of three facets standing on (x, y), `h` tall, leaning by `lean`. */
function crystal(g: CanvasRenderingContext2D, x: number, y: number, h: number, lean: number, face: string, light: string) {
  const w = h * 0.3;
  const tx = x + lean * h;
  g.fillStyle = face;
  g.beginPath(); g.moveTo(x - w, y); g.lineTo(x - w * 0.8 + lean * h * 0.7, y - h * 0.68); g.lineTo(tx, y - h); g.lineTo(x + w * 0.8 + lean * h * 0.7, y - h * 0.62); g.lineTo(x + w, y); g.closePath(); g.fill();
  g.fillStyle = light;
  g.beginPath(); g.moveTo(x - w, y); g.lineTo(x - w * 0.8 + lean * h * 0.7, y - h * 0.68); g.lineTo(tx, y - h); g.lineTo(x - w * 0.1, y); g.closePath(); g.fill();
}

/** Three blades from one foot at (x, y). */
function tuft(g: CanvasRenderingContext2D, x: number, y: number, k: number) {
  for (const [lean, tall] of TUFT) {
    g.moveTo(x + (lean * 0.5 - 3) * k, y);
    g.quadraticCurveTo(x + (lean * 0.7 - 2) * k, y - tall * 0.6 * k, x + lean * k, y - tall * k);
    g.quadraticCurveTo(x + (lean * 0.7 + 2.4) * k, y - tall * 0.5 * k, x + (lean * 0.5 + 3) * k, y);
    g.closePath();
  }
}

/** The meadow round the board (D-177): a ground to every edge, with what the place grows. Nothing close to the field, nothing moves. */
export function paintMeadow(g: CanvasRenderingContext2D, b: FieldBox, cfg: GameConfig, pal: Palette, place: Place, seats: ReadonlyArray<{ x: number; y: number; u: number }> = []) {
  const { x0, y0 } = b;
  g.fillStyle = pal.meadow;
  g.fillRect(x0, y0, b.x1 - x0, b.y1 - y0);
  // the field's keep-clear: the field, its edge (the hedge or the arrows), and a little air round them
  const clear = 14 + edgeOf(cfg, b.cell);
  const bx0 = b.ox - clear;
  const bx1 = b.ox + cfg.w * b.cell + clear;
  const by0 = b.oy - clear;
  const by1 = b.oy + cfg.h * b.cell + clear;
  // the lattice starts at the screen's top left corner, whatever the box's place
  const cols = Math.ceil((b.x1 - x0) / MEADOW_CELL) + 1;
  const rows = Math.ceil((b.y1 - y0) / MEADOW_CELL) + 1;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const id = r * 7919 + c * 104729;
    const what = noise(id);
    if (what >= 0.86) continue;
    const x = x0 + (c + 0.2 + noise(id + 1) * 0.6) * MEADOW_CELL;
    const y = y0 + (r + 0.2 + noise(id + 2) * 0.6) * MEADOW_CELL;
    const n = noise(id + 3);
    const big = what < 0.2 ? 1.5 * (22 + n * 18) : what < 0.44 ? 30 : 16;
    if (x + big > bx0 && x - big < bx1 && y + big > by0 && y - big < by1) continue;
    // (nothing grows where a friend stands, or behind it)
    if (seats.some((s) => Math.abs(x - s.x) < s.u + big && Math.abs(y - 8 - s.y) < s.u * 1.2 + big)) continue;
    if (what < 0.2) {
      // a darker round of grass
      const rr = 22 + n * 18;
      g.fillStyle = pal.meadowPatch;
      g.beginPath(); g.ellipse(x, y, rr * 1.5, rr * 0.62, 0, 0, TAU); g.fill();
    } else if (what < 0.44) {
      // the place's own: a round bush, a cluster of crystals, a boulder
      const k = 0.75 + n * 0.45;
      g.fillStyle = pal.meadowPatch;
      g.beginPath(); g.ellipse(x + 2 * k, y + 1 * k, 25 * k, 7 * k, 0, 0, TAU); g.fill();
      if (place === 1) {
        g.fillStyle = pal.tuft;
        g.beginPath(); dot(g, x - 11 * k, y - 9 * k, 10 * k); dot(g, x + 10 * k, y - 8 * k, 9 * k); dot(g, x - 1 * k, y - 17 * k, 13 * k); g.rect(x - 12 * k, y - 8 * k, 23 * k, 8 * k); g.fill();
        g.fillStyle = pal.meadowPatch;
        g.beginPath(); dot(g, x - 5 * k, y - 21 * k, 5 * k); g.fill();
        g.fillStyle = pal.flowers[1]!;
        g.beginPath(); dot(g, x + 6 * k, y - 13 * k, 1.8 * k); dot(g, x - 10 * k, y - 8 * k, 1.8 * k); dot(g, x + 1 * k, y - 6 * k, 1.8 * k); g.fill();
      } else if (place === 2) {
        crystal(g, x - 8 * k, y, 20 * k, -0.28, pal.tuft, pal.flowers[0]!);
        crystal(g, x + 9 * k, y + 1, 16 * k, 0.3, pal.tuft, pal.flowers[0]!);
        crystal(g, x, y + 2, 32 * k, 0.03, pal.tuft, pal.flowers[0]!);
      } else {
        g.fillStyle = pal.tuft;
        g.beginPath(); g.moveTo(x - 20 * k, y); g.lineTo(x - 17 * k, y - 13 * k); g.lineTo(x - 5 * k, y - 22 * k); g.lineTo(x + 9 * k, y - 18 * k); g.lineTo(x + 20 * k, y - 6 * k); g.lineTo(x + 19 * k, y); g.closePath(); g.fill();
        g.fillStyle = pal.meadowPatch;
        g.beginPath(); g.moveTo(x - 17 * k, y - 13 * k); g.lineTo(x - 5 * k, y - 22 * k); g.lineTo(x + 9 * k, y - 18 * k); g.lineTo(x - 2 * k, y - 11 * k); g.closePath(); g.fill();
      }
    } else if (what < 0.7) {
      g.fillStyle = pal.tuft;
      g.beginPath(); tuft(g, x, y, 0.8 + n * 0.5); g.fill();
    } else {
      // a small flower: five round petals about a middle
      const k = 0.7 + noise(id + 4) * 0.3;
      g.fillStyle = pal.flowers[Math.floor(n * pal.flowers.length)]!;
      g.beginPath();
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * TAU - Math.PI / 2;
        dot(g, x + Math.cos(a) * 5.2 * k, y + Math.sin(a) * 5.2 * k, 3.9 * k);
      }
      g.fill();
      g.fillStyle = pal.flowerHeart;
      g.beginPath(); g.arc(x, y, 2.9 * k, 0, TAU); g.fill();
    }
  }
}

/**
 * A low hedge round the field where its edge is a wall (D-178): a row of round bushes just outside the cells, each with
 * a lighter crown, standing on a darker foot as the walls do, flat, and kept off the field itself. It says where the
 * field ends and that the edge stops the snake, without a card's outline. The bushes' sizes vary a little by their
 * place, so the row reads as grown; blossoms in the garden, small lights in the glade, thorns and berries in the pass.
 */
export function paintHedge(g: CanvasRenderingContext2D, b: FieldBox, cfg: GameConfig, pal: Palette, place: Place) {
  const { ox, oy } = b;
  const W = cfg.w * b.cell;
  const H = cfg.h * b.cell;
  const t = edgeOf(cfg, b.cell);
  const foot = Math.max(2, t * 0.24);
  const d = t * 0.5;
  const x0 = ox - d; const y0 = oy - d; const x1 = ox + W + d; const y1 = oy + H + d;
  const each = (put: (x: number, y: number, r: number, id: number, nx: number, ny: number) => void) => {
    let id = 0;
    const along = (ax: number, ay: number, bx: number, by: number, nx: number, ny: number) => {
      const n = Math.max(2, Math.round(Math.hypot(bx - ax, by - ay) / (t * 0.92)));
      for (let k = 0; k < n; k++, id++) put(ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n, t * (0.5 + noise(id * 31 + 7) * 0.2), id, nx, ny);
    };
    along(x0, y0, x1, y0, 0, -1); along(x1, y0, x1, y1, 1, 0); along(x1, y1, x0, y1, 0, 1); along(x0, y1, x0, y0, -1, 0);
  };
  const bushes = (dy: number) => {
    g.beginPath();
    g.rect(ox - t * 0.5, oy - t * 0.5 + dy, W + t, H + t);
    each((x, y, r, id, nx, ny) => {
      dot(g, x, y + dy, r);
      if (place !== 3) return;
      // thorns, pointing out of the field
      for (let i = -1; i <= 1; i++) {
        const a = Math.atan2(ny, nx) + i * 0.62 + (noise(id * 5 + i) - 0.5) * 0.3;
        const c = Math.cos(a); const s = Math.sin(a);
        // (wound the way the rounds are: the other way round, the two undo each other and leave holes)
        g.moveTo(x + c * r * 0.8 + s * r * 0.24, y + dy + s * r * 0.8 - c * r * 0.24);
        g.lineTo(x + c * r * 1.42, y + dy + s * r * 1.42);
        g.lineTo(x + c * r * 0.8 - s * r * 0.24, y + dy + s * r * 0.8 + c * r * 0.24);
        g.closePath();
      }
    });
    g.fill('nonzero');
  };
  g.save();
  // nothing of the hedge (its foot included) is drawn on the field
  g.beginPath();
  g.rect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0);
  g.rect(ox, oy, W, H);
  g.clip('evenodd');
  g.fillStyle = pal.hedgeFoot; bushes(foot);
  g.fillStyle = pal.hedge; bushes(0);
  g.fillStyle = pal.hedgeLight;
  g.beginPath(); each((x, y, r) => dot(g, x - r * 0.26, y - r * 0.3, r * 0.44)); g.fill();
  // one bush in three carries something
  for (let c = 0; c < 2; c++) {
    g.fillStyle = pal.bloom[c]!;
    g.beginPath();
    each((x, y, r, id) => {
      const n = noise(id * 17 + 3);
      if (n > 0.36 || (n > 0.18 ? 1 : 0) !== c) return;
      const q = r * 0.2;
      const bx = x + r * 0.24; const by = y + r * 0.12;
      if (place === 1) for (let i = 0; i < 5; i++) dot(g, bx + Math.cos((i / 5) * TAU + n * 9) * q, by + Math.sin((i / 5) * TAU + n * 9) * q, q * 0.68);
      else { dot(g, bx, by, q * 1.15); dot(g, bx + r * 0.3, by - r * 0.36, q * 0.75); }
    });
    g.fill();
  }
  if (place === 1) {
    g.fillStyle = pal.flowerHeart;
    g.beginPath(); each((x, y, r, id) => { if (noise(id * 17 + 3) <= 0.36) dot(g, x + r * 0.24, y + r * 0.12, r * 0.12); }); g.fill();
  }
  g.restore();
}

/**
 * Where the field's edge wraps round (D-178): small arrows just outside it, one by every other cell of the edge,
 * pointing out: the way goes on, and comes back on the far side. No line round the field.
 */
export function paintWrapMarks(g: CanvasRenderingContext2D, b: FieldBox, cfg: GameConfig, pal: Palette) {
  const { ox, oy, cell } = b;
  const W = cfg.w * cell;
  const H = cfg.h * cell;
  const out = edgeOf(cfg, cell) * 0.6;
  const r = Math.max(2.5, Math.min(7, cell * 0.13));
  g.fillStyle = pal.wrapMark;
  g.beginPath();
  // a fat chevron at (x, y) pointing along (dx, dy)
  const chevron = (x: number, y: number, dx: number, dy: number) => {
    const p = (along: number, across: number) => [x + (dx * along - dy * across) * r, y + (dy * along + dx * across) * r] as const;
    g.moveTo(...p(-0.75, -1.25)); g.lineTo(...p(0.1, -1.25)); g.lineTo(...p(1, 0)); g.lineTo(...p(0.1, 1.25)); g.lineTo(...p(-0.75, 1.25)); g.lineTo(...p(0.15, 0)); g.closePath();
  };
  for (let x = 0; x < cfg.w; x += 2) { const cx = ox + (x + 0.5) * cell; chevron(cx, oy - out, 0, -1); chevron(cx, oy + H + out, 0, 1); }
  for (let y = 0; y < cfg.h; y += 2) { const cy = oy + (y + 0.5) * cell; chevron(ox - out, cy, -1, 0); chevron(ox + W + out, cy, 1, 0); }
  g.fill();
}

/** A glint of four points. */
const glint = (g: CanvasRenderingContext2D, x: number, y: number, r: number) => { g.moveTo(x, y - r); g.quadraticCurveTo(x, y, x + r, y); g.quadraticCurveTo(x, y, x, y + r); g.quadraticCurveTo(x, y, x - r, y); g.quadraticCurveTo(x, y, x, y - r); };
/**
 * What makes the floor this place's own, in tones between the two of the chequer, so nothing on it is ever taken for a
 * thing: spots of sun that come through leaves and clover in the garden, pools of moonlight, constellations and ferns in the glade, slabs with
 * cracks in the pass; and along the upper and the left edge the shade of the hedge.
 */
function paintFloor(g: CanvasRenderingContext2D, b: FieldBox, cfg: GameConfig, pal: Palette, place: Place) {
  const { ox, oy, cell } = b;
  const many = Math.max(3, Math.round((cfg.w * cfg.h) / 34));
  for (let i = 0; i < many; i++) {
    // one in each piece of the field, so they lie spread out
    const cols = Math.max(1, Math.round(Math.sqrt((many * cfg.w) / cfg.h))); const rows = Math.ceil(many / cols);
    const x = ox + (((i % cols) + 0.2 + noise(i * 5 + 41) * 0.6) / cols) * cfg.w * cell;
    const y = oy + ((Math.floor(i / cols) + 0.2 + noise(i * 5 + 42) * 0.6) / rows) * cfg.h * cell;
    const n = noise(i * 5 + 43);
    g.beginPath();
    if (place === 1) {
      if (i & 1) {
        g.fillStyle = pal.floor;
        for (let k = 0; k < 7; k++) { const r = cell * (0.1 + noise(i * 9 + k) * 0.16); const px = x + Math.cos(k * 2.4 + n * 6) * cell * 0.36 * Math.sqrt(k); const py = y + Math.sin(k * 2.4 + n * 6) * cell * 0.3 * Math.sqrt(k); g.moveTo(px + r * 1.2, py); g.ellipse(px, py, r * 1.2, r, 0, 0, TAU); }
      } else {
        // clover: three round leaves on each of four stalks
        g.fillStyle = pal.speck;
        for (let k = 0; k < 4; k++) { const a = k * 2.4 + n * 6; const px = x + Math.cos(a) * cell * 0.24 * k; const py = y + Math.sin(a) * cell * 0.19 * k; for (let q = 0; q < 3; q++) dot(g, px + Math.cos(q * 2.1 + a) * cell * 0.085, py + Math.sin(q * 2.1 + a) * cell * 0.085, cell * 0.068); }
      }
      g.fill();
    } else if (place === 2) {
      g.strokeStyle = pal.speck; g.lineWidth = cell * 0.06; g.lineCap = g.lineJoin = 'round';
      if (i % 3 === 0) {
        // a pool of moonlight in a ring of small stars
        const R = cell * (0.75 + n * 0.55);
        g.fillStyle = pal.floor; g.globalAlpha = 0.75;
        g.arc(x, y, R * 0.8, 0, TAU); g.fill();
        g.globalAlpha = 1;
        g.fillStyle = pal.speck;
        g.beginPath(); for (let k = 0; k < 9; k++) { const a = (k / 9) * TAU + n * 6; if (k % 3) dot(g, x + Math.cos(a) * R, y + Math.sin(a) * R, cell * 0.06); else glint(g, x + Math.cos(a) * R, y + Math.sin(a) * R, cell * 0.24); } g.fill();
      } else if (i % 3 === 1) {
        // a constellation: stars joined by a thread
        const at = (k: number) => [x + (k - 2) * cell * 0.62, y + (noise(i * 9 + k) - 0.5) * cell * 1.5] as const;
        for (let k = 0; k < 5; k++) { const [px, py] = at(k); if (k) g.lineTo(px, py); else g.moveTo(px, py); }
        g.stroke();
        g.fillStyle = pal.speck;
        g.beginPath(); for (let k = 0; k < 5; k++) glint(g, ...at(k), cell * (k % 2 ? 0.2 : 0.32)); g.fill();
      } else {
        // a fern's leaf that unrolls
        const a = n * TAU;
        for (let k = 0; k < 6; k++) {
          const px = x + Math.cos(a) * cell * 0.24 * (k - 2.5); const py = y + Math.sin(a) * cell * 0.24 * (k - 2.5); const l = cell * (0.44 - k * 0.055);
          for (const turn of [-0.95, 0.95]) { g.moveTo(px, py); g.lineTo(px + Math.cos(a + turn) * l, py + Math.sin(a + turn) * l); }
        }
        g.stroke();
      }
    } else {
      // a crack that runs through a slab and forks once
      g.strokeStyle = pal.floor; g.lineWidth = Math.max(1.5, cell * 0.06); g.lineCap = g.lineJoin = 'round';
      const a = n * TAU; const l = cell * 0.42;
      let px = x; let py = y; g.moveTo(px, py);
      for (let k = 0; k < 5; k++) { const d = a + (noise(i * 9 + k) - 0.5) * 1.5; px += Math.cos(d) * l; py += Math.sin(d) * l; g.lineTo(px, py); if (k === 2) { g.lineTo(px + Math.cos(d + 1) * l, py + Math.sin(d + 1) * l); g.moveTo(px, py); } }
      g.stroke();
    }
  }
  if (cfg.wrap) return;
  g.fillStyle = pal.shade;
  const s = cell * 0.2;
  g.beginPath(); g.rect(ox, oy, cfg.w * cell, s); g.rect(ox, oy + s, s * 0.6, cfg.h * cell); g.fill();
}

/** The field: a mown lawn in a chequer of two tones, straight on the meadow (D-178), with a few quiet marks of the place. The walls stand on it. */
export function paintLawn(g: CanvasRenderingContext2D, b: FieldBox, cfg: GameConfig, pal: Palette, place: Place) {
  const { ox, oy, cell } = b;
  g.beginPath();
  g.rect(ox, oy, cfg.w * cell, cfg.h * cell);
  g.fillStyle = pal.lawn;
  g.fill();
  g.clip();
  g.fillStyle = pal.lawnAlt;
  for (let y = 0; y < cfg.h; y++) for (let x = (y & 1); x < cfg.w; x += 2) g.fillRect(ox + x * cell, oy + y * cell, cell, cell);
  paintFloor(g, b, cfg, pal, place);
  g.fillStyle = pal.speck;
  g.beginPath();
  for (let i = 0; i < cfg.w * cfg.h; i++) {
    const n = noise(i * 13 + 5);
    if (n > 0.13 || cfg.walls[i] || cfg.portal[i]! >= 0) continue;
    const x = ox + ((i % cfg.w) + 0.25 + noise(i * 7) * 0.5) * cell;
    const y = oy + (Math.floor(i / cfg.w) + 0.35 + noise(i * 11) * 0.4) * cell;
    const u = cell * 0.018;
    if (place === 1) tuft(g, x, y, u * 0.72);
    else if (place === 2) {
      // a glint of four points
      glint(g, x, y, cell * (0.07 + n * 0.4));
    } else {
      // two pebbles
      g.moveTo(x + 5 * u, y); g.ellipse(x, y, 5 * u, 3.4 * u, 0, 0, TAU); g.moveTo(x + 10.5 * u, y + 3 * u); g.ellipse(x + 8 * u, y + 3 * u, 2.6 * u, 1.9 * u, 0, 0, TAU);
    }
  }
  g.fill();
}

/**
 * The walls: laid stones with a darker foot under their lower edges, joined to their neighbours. The outline of a wall
 * is one path, filled once (D-142): blocks filled one by one met on a fraction of a pixel and showed hairlines. The
 * stones' tones and joints are drawn inside that outline.
 */
export function paintWalls(g: CanvasRenderingContext2D, b: FieldBox, cfg: GameConfig, pal: Palette, place: Place) {
  const { ox, oy, cell } = b;
  const wall = (x: number, y: number) => x >= 0 && y >= 0 && x < cfg.w && y < cfg.h && cfg.walls[y * cfg.w + x] === 1;
  if (!cfg.walls.includes(1)) return;
  const lift = cell * 0.16;
  const inset = cell * 0.05;
  const rad = cell * 0.22;
  // A block is a bar across and, with a neighbour above or below, a bar down; both are held in by `inset` on their
  // free sides and reach into a neighbour as far as that one's own bar (and `lap` further), so joined blocks keep
  // one even outline: before, a block with neighbours filled its whole cell and stood out from its arms as small
  // notches where two walls crossed.
  const lap = 0.75;
  const side = cell - inset * 2;
  const trace = (dy: number) => {
    g.beginPath();
    for (let y = 0; y < cfg.h; y++) for (let x = 0; x < cfg.w; x++) {
      if (!wall(x, y)) continue;
      const above = wall(x, y - 1);
      const below = wall(x, y + 1);
      const left = wall(x - 1, y);
      const right = wall(x + 1, y);
      const cx = ox + x * cell;
      const cy = oy + y * cell + dy;
      // a corner is round only where both of its sides are free
      const corners = [!left && !above, !right && !above, !right && !below, !left && !below].map((free) => (free ? rad : 0));
      const hx0 = cx + (left ? -inset - lap : inset);
      const hx1 = cx + cell + (right ? inset + lap : -inset);
      g.roundRect(hx0, cy + inset, hx1 - hx0, side, corners);
      if (above || below) {
        const vy0 = cy + (above ? -inset - lap : inset);
        const vy1 = cy + cell + (below ? inset + lap : -inset);
        g.roundRect(cx + inset, vy0, side, vy1 - vy0, corners);
      }
      // four blocks in a square: the small square their bars leave open in the middle
      if (right && below && wall(x + 1, y + 1)) g.rect(cx + cell - inset - lap, cy + cell - inset - lap, (inset + lap) * 2, (inset + lap) * 2);
    }
  };
  // the shade on the lawn, the foot, then the top face: the same shape `lift` higher, so the foot shows under every lower edge
  g.fillStyle = pal.shade; trace(lift * 0.6); g.fill();
  g.fillStyle = pal.wallEdge; trace(0); g.fill();
  g.fillStyle = pal.wallTop; trace(-lift); g.fill();
  g.save();
  g.clip();
  // the stones: each cell's, up to joints that stand a little off the grid; a joint belongs to the edge it lies on, so
  // two neighbours agree about it
  const vj = (x: number, y: number) => ox + (x + 1) * cell + (wall(x, y) && wall(x + 1, y) ? (noise(x * 131 + y * 977 + 11) - 0.5) * cell * 0.34 : 0);
  const hj = (x: number, y: number) => oy + (y + 1) * cell - lift + (wall(x, y) && wall(x, y + 1) ? (noise(x * 613 + y * 97 + 23) - 0.5) * cell * 0.34 : 0);
  const j = Math.max(0.8, cell * 0.032);
  g.fillStyle = pal.wallJoint;
  for (let y = 0; y < cfg.h; y++) for (let x = 0; x < cfg.w; x++) if (wall(x, y) && (wall(x + 1, y) || wall(x, y + 1) || wall(x - 1, y) || wall(x, y - 1))) g.fillRect(vj(x - 1, y) - 1, hj(x, y - 1) - 1, vj(x, y) - vj(x - 1, y) + 2, hj(x, y) - hj(x, y - 1) + 2);
  for (let y = 0; y < cfg.h; y++) for (let x = 0; x < cfg.w; x++) {
    if (!wall(x, y)) continue;
    const id = y * cfg.w + x;
    const l = wall(x - 1, y); const r = wall(x + 1, y); const a = wall(x, y - 1); const u = wall(x, y + 1);
    const sx0 = vj(x - 1, y) + (l ? j : -cell * 0.2); const sx1 = vj(x, y) - (r ? j : -cell * 0.2);
    const sy0 = hj(x, y - 1) + (a ? j : -cell * 0.2); const sy1 = hj(x, y) - (u ? j : -cell * 0.2);
    const tone = noise(id * 19 + 1);
    g.fillStyle = tone < 0.3 ? pal.wallTones[0] : tone < 0.55 ? pal.wallTones[1] : pal.wallTop;
    g.beginPath(); g.roundRect(sx0, sy0, sx1 - sx0, sy1 - sy0, cell * 0.12); g.fill();
    // its light: a short rim along the top left, and a chip or a crack now and then
    const lx0 = l ? sx0 + cell * 0.1 : ox + x * cell + inset + cell * 0.2;
    const ly = a ? sy0 + cell * 0.1 : oy + y * cell + inset - lift + cell * 0.1;
    const len = (0.28 + noise(id + 77) * 0.22) * cell;
    g.fillStyle = pal.wallLight;
    g.beginPath(); g.roundRect(lx0, ly - cell * 0.03, len, cell * 0.065, cell * 0.033); g.fill();
    if (noise(id * 7 + 9) < 0.4) {
      const px = ox + (x + 0.35 + noise(id * 3) * 0.35) * cell; const py = oy + (y + 0.5 + noise(id * 5) * 0.2) * cell - lift;
      g.fillStyle = pal.wallJoint;
      g.beginPath();
      if (place === 3) { g.moveTo(px - cell * 0.12, py - cell * 0.1); g.lineTo(px + cell * 0.02, py - cell * 0.02); g.lineTo(px, py + cell * 0.12); g.lineTo(px + cell * 0.05, py - cell * 0.04); g.closePath(); }
      else { dot(g, px, py, cell * 0.035); dot(g, px + cell * 0.14, py + cell * 0.05, cell * 0.025); }
      g.fill();
    }
  }
  g.restore();
  // what grows on a stone whose upper side is free: moss, crystals, a dry tuft (never wider than the stone)
  for (let y = 0; y < cfg.h; y++) for (let x = 0; x < cfg.w; x++) {
    const id = y * cfg.w + x;
    if (!wall(x, y) || wall(x, y - 1) || noise(id * 23 + 2) > 0.42) continue;
    const gx = ox + (x + 0.5 + (noise(id * 29) - 0.5) * 0.3) * cell;
    const gy = oy + y * cell + inset - lift;
    const k = cell * 0.01;
    if (place === 1) {
      g.fillStyle = pal.growth;
      g.beginPath(); dot(g, gx - 14 * k, gy + 7 * k, 10 * k); dot(g, gx + 2 * k, gy + 8 * k, 14 * k); dot(g, gx + 17 * k, gy + 7 * k, 9 * k); g.fill();
      g.fillStyle = pal.growthLight;
      g.beginPath(); dot(g, gx - 1 * k, gy + 3 * k, 6 * k); dot(g, gx - 15 * k, gy + 4 * k, 4 * k); g.fill();
    } else if (place === 2) {
      crystal(g, gx - 9 * k, gy + 16 * k, 26 * k, -0.25, pal.growth, pal.growthLight);
      crystal(g, gx + 8 * k, gy + 17 * k, 34 * k, 0.12, pal.growth, pal.growthLight);
    } else {
      g.fillStyle = pal.growth;
      g.beginPath(); tuft(g, gx, gy + 10 * k, k * 1.7); g.fill();
    }
  }
}
