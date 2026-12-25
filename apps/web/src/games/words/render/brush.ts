import { TAU } from '../../kit/canvas';

export type G = CanvasRenderingContext2D;

/**
 * What a picture is drawn with, in a box a hundred units wide and tall about (0, 0): ovals (four numbers each), a round
 * box, a shape and a line written as SVG paths; `m` and `q` are ovals and a shape with their mirror image, `e` a pair of
 * eyes, `c` a line and its mirror image.
 */
export interface Brush {
  o(ink: string, ...ovals: number[]): void;
  m(ink: string, ...ovals: number[]): void;
  b(ink: string, x: number, y: number, w: number, h: number, r?: number): void;
  p(ink: string, d: string): void;
  q(ink: string, d: string): void;
  l(ink: string, width: number, d: string): void;
  c(ink: string, width: number, d: string): void;
  e(x: number, y: number, r?: number): void;
  eye(x: number, y: number, r?: number): void;
}
export type Pics = Record<string, (b: Brush) => void>;
export const INK = '#2a1c14';

const paths = new Map<string, Path2D>();
const path = (d: string): Path2D => { let p = paths.get(d); if (!p) { p = new Path2D(d); paths.set(d, p); } return p; };
export function brush(g: G): Brush {
  const both = (f: () => void) => { f(); g.save(); g.scale(-1, 1); f(); g.restore(); };
  const b: Brush = {
    o(ink, ...n) { g.fillStyle = ink; g.beginPath(); for (let i = 0; i + 3 < n.length; i += 4) { g.moveTo(n[i]! + n[i + 2]!, n[i + 1]!); g.ellipse(n[i]!, n[i + 1]!, n[i + 2]!, n[i + 3]!, 0, 0, TAU); } g.fill(); },
    m(ink, ...n) { both(() => b.o(ink, ...n)); },
    b(ink, x, y, w, h, r = 0) { g.fillStyle = ink; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); },
    p(ink, d) { g.fillStyle = ink; g.fill(path(d)); },
    q(ink, d) { both(() => b.p(ink, d)); },
    l(ink, width, d) { g.strokeStyle = ink; g.lineWidth = width; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(path(d)); },
    c(ink, width, d) { both(() => b.l(ink, width, d)); },
    eye(x, y, r = 3.4) { b.o(INK, x, y, r, r * 1.15); b.o('#fff', x + r * 0.3, y - r * 0.4, r * 0.36, r * 0.36); },
    e(x, y, r = 4) { b.eye(-x, y, r); b.eye(x, y, r); },
  };
  return b;
}
