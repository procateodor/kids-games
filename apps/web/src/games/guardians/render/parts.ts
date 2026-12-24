import { TAU } from '../../kit/canvas';
import type { PartId } from '../engine/data';
import { dot, line, poly, registerParts, star, type Hull } from './art';
import type { Palette, Tone } from './palette';

/**
 * What the hangar's parts look like on a rocket (D-200): each of the five parts has a place of its own on it and grows
 * there tier by tier, so what the raindrops paid for is seen in flight. A file apart, fetched just after the game (and
 * with the camp): a rocket is whole without it. Everything stays inside the rocket's own outline and a little round it.
 */
type Ctx = CanvasRenderingContext2D;

/** What lies behind the hull (`back`): the wings' tips and second fins, the side engines. Over it: the nose, the plates, the lamps. */
function parts(ctx: Ctx, g: Hull, t: Record<PartId, number>, u: number, trim: Tone, pal: Palette, back: boolean): void {
  const { gold } = pal;
  const w = g.w * u;
  const top = g.top * u;
  const bot = g.bot * u;
  if (back) {
    // the engine: two side engines from the first tier on, longer and ringed with gold as it grows
    if (t.engine > 0) for (const d of [-1, 1]) {
      const h = u * (0.2 + t.engine * 0.045);
      const x = d * (w + u * 0.05);
      const hw = u * (0.055 + t.engine * 0.007);
      ctx.fillStyle = pal.sulk.storm.edge; ctx.beginPath(); ctx.roundRect(x - hw * 0.8, bot - u * 0.02, hw * 1.6, u * 0.13, u * 0.03); ctx.fill();
      ctx.fillStyle = trim.edge; ctx.beginPath(); ctx.roundRect(x - hw, bot - h, hw * 2, h + u * 0.04, hw); ctx.fill();
      ctx.fillStyle = pal.white; ctx.beginPath(); ctx.roundRect(x - hw, bot - h, hw * 2, h, hw); ctx.fill();
      ctx.fillStyle = t.engine > 2 ? gold.face : trim.face; ctx.fillRect(x - hw, bot - u * 0.1, hw * 2, u * 0.05);
      if (t.engine > 4) ctx.fillRect(x - hw, bot - u * 0.2, hw * 2, u * 0.05);
    }
    // the wings: small fins higher up from the second tier on
    if (t.wings > 1) for (const d of [-1, 1]) { const k = 0.1 + t.wings * 0.025; poly(ctx, trim.edge, d * w * 0.8, -u * 0.16, d * (w + k * u), u * 0.02 + u * 0.04, d * w * 0.8, u * 0.08); poly(ctx, trim.face, d * w * 0.8, -u * 0.2, d * (w + k * u), u * 0.02, d * w * 0.8, u * 0.03); }
    return;
  }
  // the wings' tips: little magnets that draw the raindrops in, red, then with golden ends
  if (t.wings > 0) for (const d of [-1, 1]) {
    const x = d * (g.wing - 0.05) * u;
    const y = (g.wing > 0.6 ? 0.5 : g.wing > 0.45 && g.w > 0.3 ? 0.16 : g.w > 0.24 ? 0.3 : 0.4) * u;
    const s = u * (0.042 + t.wings * 0.004);
    ctx.lineCap = 'butt'; ctx.lineWidth = s * 0.9; ctx.strokeStyle = pal.warn;
    ctx.beginPath(); ctx.moveTo(x - s, y - s); ctx.lineTo(x - s, y); ctx.arc(x, y, s, Math.PI, 0, true); ctx.lineTo(x + s, y - s); ctx.stroke();
    ctx.fillStyle = t.wings > 3 ? gold.face : pal.white; ctx.fillRect(x - s * 1.45, y - s * 1.6, s * 0.9, s * 0.8); ctx.fillRect(x + s * 0.55, y - s * 1.6, s * 0.9, s * 0.8);
  }
  // the hull: a row of rivets, then plates at its sides, then a golden belt
  if (t.hull > 0) {
    const y = bot - u * 0.05;
    if (t.hull > 2) for (const d of [-1, 1]) { ctx.fillStyle = trim.edge; ctx.beginPath(); ctx.roundRect(d > 0 ? w * 0.52 : -w * 1.12, u * 0.02, w * 0.6, u * 0.2, u * 0.05); ctx.fill(); ctx.fillStyle = pal.white; ctx.beginPath(); ctx.roundRect(d > 0 ? w * 0.52 : -w * 1.12, 0, w * 0.6, u * 0.19, u * 0.05); ctx.fill(); dot(ctx, d * w * 0.82, u * 0.1, u * 0.028, trim.edge); }
    if (t.hull > 4) { ctx.fillStyle = gold.face; ctx.fillRect(-w, u * 0.225, w * 2, u * 0.055); }
    const n = Math.min(5, t.hull + 1);
    for (let i = 0; i < n; i++) dot(ctx, (n === 1 ? 0 : i / (n - 1) - 0.5) * w * 1.5, y, u * 0.028, pal.white);
  }
  // the lamp: under the window, then one at each side of it, then with rays
  if (t.lamp > 0) {
    const y = (g.winY + g.win * 1.24 + 0.075) * u;
    const lamps = t.lamp > 2 ? [-1, 1] : [0];
    for (const d of lamps) {
      const x = d * (w + u * 0.045);
      const ly = d ? (g.winY - g.win * 0.2) * u : y;
      const s = u * 0.044 * (1 + t.lamp * 0.06);
      if (t.lamp > 3) for (let i = 0; i < 8; i++) { const a = (i * TAU) / 8; line(ctx, gold.light, u * 0.02, x + Math.cos(a) * s * 1.5, ly + Math.sin(a) * s * 1.5, x + Math.cos(a) * s * 2.1, ly + Math.sin(a) * s * 2.1); }
      dot(ctx, x, ly, s * 1.35, gold.edge); dot(ctx, x, ly, s, pal.flameHot); dot(ctx, x - s * 0.25, ly - s * 0.3, s * 0.36, pal.white);
    }
  }
  // the nose: a golden cap, a needle, a ball, a star, and at the last a ring
  if (t.nose > 0) {
    const tall = u * (0.05 + t.nose * 0.02);
    ctx.fillStyle = gold.face; ctx.beginPath(); ctx.ellipse(0, top + u * 0.07, w * 0.42, u * 0.09, 0, Math.PI, TAU); ctx.fill();
    // (and at the last a ring round the needle)
    if (t.nose > 3) { ctx.strokeStyle = t.nose > 4 ? pal.warn : gold.edge; ctx.lineWidth = u * 0.035; ctx.beginPath(); ctx.ellipse(0, top - tall * 0.35, u * (t.nose > 4 ? 0.11 : 0.08), u * 0.03, 0, 0, TAU); ctx.stroke(); }
    line(ctx, gold.edge, u * 0.04, 0, top, 0, top - tall);
    if (t.nose > 2) { star(ctx, 0, top - tall, u * (0.07 + t.nose * 0.009), gold.edge); star(ctx, 0, top - tall - u * 0.01, u * (0.055 + t.nose * 0.009), pal.flameHot); } else dot(ctx, 0, top - tall, u * 0.04, t.nose > 1 ? pal.warn : gold.face);
  }
}

registerParts(parts);
