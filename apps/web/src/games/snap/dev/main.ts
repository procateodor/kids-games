/** Every thing on one sheet, bent step by step and broken: development only, part of no build. */
import { KINDS, type ThingKind } from '../engine/types';
import { Curve } from '../render/curve';
import { artOf, drawThing, type Body } from '../render/brush';
import '../render/goods/meadow';
import '../render/goods/wood';
import '../render/goods/garden';
import '../render/goods/winter';
import '../render/goods/night';
import '../render/goods/craft';
import '../render/goods/feast';

const q = new URLSearchParams(location.search);
const night = q.get('theme') === 'night';
const A = Number(q.get('half') ?? 150);
const only = q.get('only')?.split(',') as ThingKind[] | undefined;
const kinds = only ?? KINDS;
const bends = [0, 0.45, 0.8, 0.99, -0.8];
const cell = { w: A * 2.35, h: A * 1.25 };
const cv = document.createElement('canvas');
const dpr = 2;
const W = cell.w * (bends.length + 1); const H = cell.h * kinds.length;
cv.width = W * dpr; cv.height = H * dpr; cv.style.width = `${W}px`; cv.style.height = `${H}px`;
document.body.append(cv);
const g = cv.getContext('2d')!;
g.scale(dpr, dpr);
g.fillStyle = night ? '#1d3a2a' : '#a4dc7a'; g.fillRect(0, 0, W, H);
kinds.forEach((kind, row) => {
  const shape = artOf(kind);
  const from = shape.from ?? -1;
  const lines = kind === 'ciocolata' || q.has('lines') ? [-1 / 3, 1 / 3] : [0];
  const crease = lines.length > 1 ? 1 / 3 : 0;
  const body = (a: number, b: number): Body => ({ kind, curve: new Curve(), A, H: A * shape.thick, a, b, brokenA: a > from, brokenB: b < 1, seed: 5, lines });
  bends.forEach((bend, col) => {
    const o = body(from, 1);
    const n = Math.abs(bend);
    const crack = Math.max(0, (n - 0.3) / 0.7);
    o.curve.bend(A, bend * shape.turn, crease, shape.hinge[0] + (shape.hinge[1] - shape.hinge[0]) * crack, from, 1);
    g.save(); g.translate(cell.w * (col + 0.5), cell.h * (row + 0.5));
    drawThing(g, o, { crease, crack, bend, dir: bend < 0 ? -1 : 1, fray: 0, stress: 0, wear: 0 }, 0);
    g.restore();
  });
  for (const [a, b, x, y, r] of [[from, crease, -0.13, 0, -0.25], [crease, 1, 0.13, 0.05, 0.35]] as const) {
    const o = body(a, b);
    const mid = (a + b) / 2;
    o.curve.bend(A, 0, mid, 0, a, b);
    g.save(); g.translate(cell.w * (bends.length + 0.5) + (mid + x) * A * 0.95, cell.h * (row + 0.5) + y * A); g.rotate(r); o.curve.at(mid, 0); g.translate(-o.curve.x, -o.curve.y);
    drawThing(g, o, null, 0);
    g.restore();
  }
});
document.body.dataset.ready = '1';
