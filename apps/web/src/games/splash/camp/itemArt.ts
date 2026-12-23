import { TAU } from '../../kit/canvas';
import { ITEMS, type ItemId } from '../engine/save';
import { bubbleShape, drawHat, dropShape } from '../render/art';
import type { Palette } from '../render/palette';

/** A piece of gear's small picture in a square of `size` pixels about the origin (the camp's lists). */
export function drawItem(ctx: CanvasRenderingContext2D, id: ItemId, size: number, pal: Palette): void {
  const s = size / 2;
  const slot = ITEMS[id].slot;
  if (slot === 'hat') { ctx.translate(0, s * 0.3); drawHat(ctx, id, s * 0.72, pal); return; }
  if (slot === 'sprayer') {
    // the nozzle, pointing up and to the right, and what comes out of it
    ctx.save();
    ctx.rotate(-Math.PI / 4);
    const wide = id === 'fan' ? 0.5 : id === 'bubbler' ? 0.46 : 0.3;
    const long = id === 'long' ? 1.3 : id === 'quick' ? 0.7 : 0.95;
    ctx.fillStyle = pal.gold.edge;
    ctx.fillRect(-s * 0.75, -s * wide * 0.5 + s * 0.06, s * long, s * wide);
    ctx.fillStyle = pal.gold.face;
    ctx.fillRect(-s * 0.75, -s * wide * 0.5, s * long, s * wide);
    ctx.fillRect(-s * 0.75 + s * long * 0.82, -s * wide * 0.75, s * long * 0.22, s * wide * 1.5);
    const x = -s * 0.75 + s * long + s * 0.2;
    if (id === 'bubbler') bubbleShape(ctx, x + s * 0.1, 0, s * 0.24, pal);
    else if (id === 'fan') for (const dy of [-0.4, 0, 0.4]) { ctx.fillStyle = pal.water.face; ctx.beginPath(); ctx.arc(x, dy * s, s * 0.1, 0, TAU); ctx.fill(); }
    else if (id === 'quick') for (const dx of [0, 0.3, 0.6]) { ctx.fillStyle = pal.water.face; ctx.beginPath(); ctx.arc(x + dx * s, 0, s * 0.08, 0, TAU); ctx.fill(); }
    else { ctx.fillStyle = pal.water.face; ctx.beginPath(); ctx.arc(x, 0, s * 0.12, 0, TAU); ctx.fill(); }
    ctx.restore();
    return;
  }
  if (slot === 'boots') {
    const tone = id === 'wellies' ? pal.hat.rain : id === 'sneakers' ? pal.heart : id === 'springs' ? pal.tank : pal.wood;
    for (const [dy, color] of [[s * 0.08, tone.edge], [0, tone.face]] as const) {
      ctx.fillStyle = color;
      ctx.beginPath();
      // a boot from the side: the leg (tall for the wellies) and the foot
      const top = id === 'wellies' ? -0.75 : id === 'sandals' ? -0.05 : -0.4;
      ctx.roundRect(-s * 0.5, s * top + dy, s * 0.5, s * (0.45 - top), s * 0.12);
      ctx.roundRect(-s * 0.5, s * 0.1 + dy, s * 1.1, s * 0.38, s * 0.16);
      ctx.fill();
    }
    if (id === 'springs') { ctx.strokeStyle = pal.stone.face; ctx.lineWidth = s * 0.08; ctx.beginPath(); for (let i = 0; i <= 8; i++) { const x = -s * 0.4 + (i / 8) * s * 0.9; const y = s * (0.62 + (i % 2) * 0.2); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); } ctx.stroke(); }
    if (id === 'sneakers') { ctx.fillStyle = pal.white; ctx.fillRect(-s * 0.5, s * 0.38, s * 1.1, s * 0.1); }
    if (id === 'sandals') { ctx.fillStyle = tone.light; ctx.fillRect(-s * 0.1, s * 0.1, s * 0.14, s * 0.38); }
    return;
  }
  // a backpack, with what makes it this one
  const tone = id === 'magnet' ? pal.heart : id === 'soap' ? pal.sprite : id === 'barrel' ? pal.wood : pal.leaf;
  ctx.fillStyle = tone.edge;
  ctx.beginPath(); ctx.roundRect(-s * 0.58, -s * 0.5, s * 1.16, s * 1.25, s * 0.3); ctx.fill();
  ctx.fillStyle = tone.face;
  ctx.beginPath(); ctx.roundRect(-s * 0.58, -s * 0.6, s * 1.16, s * 1.25, s * 0.3); ctx.fill();
  ctx.fillStyle = tone.light;
  ctx.beginPath(); ctx.roundRect(-s * 0.36, s * 0.02, s * 0.72, s * 0.4, s * 0.12); ctx.fill();
  if (id === 'soap') bubbleShape(ctx, s * 0.45, -s * 0.5, s * 0.26, pal);
  else if (id === 'barrel') { ctx.fillStyle = pal.stone.face; ctx.fillRect(-s * 0.58, -s * 0.3, s * 1.16, s * 0.1); dropShape(ctx, s * 0.5, -s * 0.5, s * 0.2, pal.water); }
  else if (id === 'magnet') dropShape(ctx, s * 0.5, -s * 0.5, s * 0.2, pal.water);
}
