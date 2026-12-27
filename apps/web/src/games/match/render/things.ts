import { slab } from '../../kit/canvas';
import type { Palette } from './palette';

/** A leaf lying aslant about (x, y), `r` to its tips. */
export function drawLeaf(ctx: CanvasRenderingContext2D, pal: Palette, x: number, y: number, r: number): void {
  ctx.fillStyle = pal.leaf.face;
  ctx.beginPath();
  ctx.moveTo(x - r, y + r);
  ctx.quadraticCurveTo(x - r * 0.9, y - r * 0.9, x + r, y - r);
  ctx.quadraticCurveTo(x + r * 0.9, y + r * 0.9, x - r, y + r);
  ctx.fill();
  ctx.strokeStyle = pal.leaf.light;
  ctx.lineWidth = Math.max(1, r * 0.1);
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - r * 0.7, y + r * 0.7); ctx.lineTo(x + r * 0.6, y - r * 0.6); ctx.stroke();
}

/** A little crate that does not move: planks and two straps, `side` wide from its top left corner. */
export function drawBox(ctx: CanvasRenderingContext2D, pal: Palette, x: number, y: number, side: number): void {
  const lip = side * 0.12;
  slab(ctx, x, y, side, side - lip, side * 0.16, pal.box.face, pal.box.edge, lip);
  ctx.fillStyle = pal.box.edge;
  ctx.fillRect(x + side * 0.08, y + (side - lip) * 0.31, side * 0.84, Math.max(1, side * 0.04));
  ctx.fillRect(x + side * 0.08, y + (side - lip) * 0.65, side * 0.84, Math.max(1, side * 0.04));
  ctx.fillStyle = pal.boxBand;
  ctx.fillRect(x + side * 0.2, y, side * 0.12, side - lip);
  ctx.fillRect(x + side * 0.68, y, side * 0.12, side - lip);
}
