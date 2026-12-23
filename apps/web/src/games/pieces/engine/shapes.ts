import type { Shape } from './types';

/**
 * The geometry of a piece (D-203), as plain numbers and strings: how often a shape looks the same in a full turn,
 * which pieces are alike, its outline as points (for the rules and the tests) and as an SVG path (for the picture).
 * A shape is drawn in its own box, `w` by `h`, round its centre, y downwards, before any turn.
 */

export interface Point { x: number; y: number }

/**
 * After how many quarter turns a shape looks the same again: a circle and a square after one (they never need
 * turning), a rectangle, an oval and a parallelogram after two, the rest only after all four.
 */
export const PERIOD: Record<Shape, 1 | 2 | 4> = { circle: 1, square: 1, rect: 2, oval: 2, para: 2, triangle: 4, half: 4, star: 4, heart: 4, right: 4 };

/** Two pieces with the same key are the same piece to the eye: either fits the other's outline. */
export const keyOf = (p: { shape: Shape; w: number; h: number }): string => `${p.shape}:${p.w}x${p.h}`;

/** Whether a piece turned `rot` stands as an outline turned `want` does. */
export const standsAs = (shape: Shape, rot: number, want: number): boolean => (((rot - want) % PERIOD[shape]) + PERIOD[shape]) % PERIOD[shape] === 0;

/** The quarter turns a piece still needs (a tap turns it once, clockwise) to stand as an outline does. */
export function turnsNeeded(shape: Shape, rot: number, want: number): number {
  const period = PERIOD[shape];
  return (((want - rot) % period) + period) % period;
}

/** The box a shape takes once turned: its own, or that on its side. */
export const boxOf = (p: { w: number; h: number; rot: number }): { w: number; h: number } => (p.rot % 2 ? { w: p.h, h: p.w } : { w: p.w, h: p.h });

/** A heart in a box one by one, as six curves from its dip, clockwise (each: two handles and where it ends). */
const HEART: ReadonlyArray<readonly [number, number, number, number, number, number]> = [
  [0.5, 0.1, 0.65, 0, 0.78, 0], [0.92, 0, 1, 0.12, 1, 0.28], [1, 0.55, 0.7, 0.75, 0.5, 1],
  [0.3, 0.75, 0, 0.55, 0, 0.28], [0, 0.12, 0.08, 0, 0.22, 0], [0.35, 0, 0.5, 0.1, 0.5, 0.28],
];
const HEART_START: readonly [number, number] = [0.5, 0.28];

/** A five-pointed star's ten corners, fitted to a box one by one (a chunky star: its dips lie half-way in). */
const STAR: readonly Point[] = (() => {
  const raw: Point[] = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 ? 0.5 : 1;
    raw.push({ x: Math.cos(a) * r, y: Math.sin(a) * r });
  }
  const xs = raw.map((p) => p.x);
  const ys = raw.map((p) => p.y);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  return raw.map((p) => ({ x: (p.x - x0) / (x1 - x0), y: (p.y - y0) / (y1 - y0) }));
})();

const round = (n: number): number => Math.round(n * 1000) / 1000;

/** The corners of a shape with straight sides, in its own box round its centre (none for a shape with curves). */
function corners(shape: Shape, w: number, h: number): Point[] {
  const a = w / 2;
  const b = h / 2;
  switch (shape) {
    case 'square': case 'rect': return [{ x: -a, y: -b }, { x: a, y: -b }, { x: a, y: b }, { x: -a, y: b }];
    case 'triangle': return [{ x: 0, y: -b }, { x: a, y: b }, { x: -a, y: b }];
    // the right angle at the lower left
    case 'right': return [{ x: -a, y: -b }, { x: a, y: b }, { x: -a, y: b }];
    // leaning to the right: its slanted sides rise at half a right angle
    case 'para': return [{ x: -a + h, y: -b }, { x: a, y: -b }, { x: a - h, y: b }, { x: -a, y: b }];
    case 'star': return STAR.map((p) => ({ x: (p.x - 0.5) * w, y: (p.y - 0.5) * h }));
    default: return [];
  }
}

/**
 * A shape's outline as points round its centre, turned `rot` quarter turns clockwise. Curves are followed closely
 * enough for the rules (whether two outlines overlap) and are never drawn from these.
 */
export function outlineOf(shape: Shape, w: number, h: number, rot = 0): Point[] {
  let pts = corners(shape, w, h);
  if (!pts.length) {
    const a = w / 2;
    const b = h / 2;
    if (shape === 'circle' || shape === 'oval') {
      for (let i = 0; i < 40; i++) pts.push({ x: Math.cos((i / 40) * Math.PI * 2) * a, y: Math.sin((i / 40) * Math.PI * 2) * b });
    } else if (shape === 'half') {
      // the dome up, the flat side down
      for (let i = 0; i <= 24; i++) pts.push({ x: -Math.cos((i / 24) * Math.PI) * a, y: b - Math.sin((i / 24) * Math.PI) * h });
    } else {
      let [x0, y0] = HEART_START;
      for (const [ax, ay, bx, by, x1, y1] of HEART) {
        for (let k = 1; k <= 6; k++) {
          const t = k / 6;
          const u = 1 - t;
          pts.push({
            x: (u * u * u * x0 + 3 * u * u * t * ax + 3 * u * t * t * bx + t * t * t * x1 - 0.5) * w,
            y: (u * u * u * y0 + 3 * u * u * t * ay + 3 * u * t * t * by + t * t * t * y1 - 0.5) * h,
          });
        }
        x0 = x1;
        y0 = y1;
      }
    }
  }
  for (let r = ((rot % 4) + 4) % 4; r > 0; r--) pts = pts.map((p) => ({ x: -p.y, y: p.x }));
  return pts;
}

/** A shape as an SVG path round its centre, in its own box, before any turn: curves as curves. */
export function pathOf(shape: Shape, w: number, h: number): string {
  const a = round(w / 2);
  const b = round(h / 2);
  if (shape === 'circle' || shape === 'oval') return `M${-a} 0A${a} ${b} 0 1 1 ${a} 0A${a} ${b} 0 1 1 ${-a} 0Z`;
  if (shape === 'half') return `M${-a} ${b}A${a} ${round(h)} 0 0 1 ${a} ${b}Z`;
  if (shape === 'heart') {
    const at = (x: number, y: number): string => `${round((x - 0.5) * w)} ${round((y - 0.5) * h)}`;
    return `M${at(...HEART_START)}${HEART.map(([ax, ay, bx, by, x, y]) => `C${at(ax, ay)} ${at(bx, by)} ${at(x, y)}`).join('')}Z`;
  }
  return `M${corners(shape, w, h).map((p) => `${round(p.x)} ${round(p.y)}`).join('L')}Z`;
}

/** Whether a point lies inside an outline given as points (an even-odd count of the sides a ray crosses). */
export function inside(p: Point, outline: readonly Point[]): boolean {
  let hit = false;
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
    const a = outline[i]!;
    const b = outline[j]!;
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) hit = !hit;
  }
  return hit;
}
