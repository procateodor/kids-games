import { BLACK, WHITE, mixRGB, parseColor, rgb } from './palette';

/**
 * A power-up as every board draws it (D-146: one drawing for the Highway, the Rocket and the Hills): a round token in
 * the power's colour with a plain white sign, at the origin, `r` pixels in radius. In the library's sticker recipe
 * (D-179), as the collectibles are: a border in `white` (lifted towards white), the token again in a darker edge as its lip, its face, a light
 * sheen along its upper left, and the sign with a lip of its own so it reads on the light faces (the gold ×2).
 * `ghost` and `shrink` are Snake's signs, there for when its board uses these tokens too.
 */
export type TokenSign = 'shield' | 'magnet' | 'slow' | 'double' | 'ghost' | 'shrink' | OwnSign;
/**
 * A power that one game alone has (D-253) draws its own sign, in `ink`, with `face` for its holes; its token has a
 * scalloped edge, so it is told from the ones every game shares by its shape. Its colour must be its own in the game.
 */
export type OwnSign = (ctx: CanvasRenderingContext2D, r: number, ink: string, face: string) => void;

const TAU = Math.PI * 2;

/** The edge and light tones of each token colour, worked out once per colour (no allocation in a frame after that). */
const tones = new Map<string, { edge: string; light: string }>();
function tonesOf(color: string) {
  let t = tones.get(color);
  if (!t) {
    const c = parseColor(color) ?? [128, 128, 128];
    t = { edge: rgb(mixRGB(c, BLACK, 0.3)), light: rgb(mixRGB(c, WHITE, 0.38)) };
    if (tones.size > 64) tones.clear();
    tones.set(color, t);
  }
  return t;
}

export function drawPowerToken(ctx: CanvasRenderingContext2D, r: number, sign: TokenSign, color: string, white: string, font: string) {
  const { edge, light } = tonesOf(color);
  const lip = Math.max(1, r * 0.14);
  // (no white border round it: the owner did not like it on the collectibles, D-179; the lip carries the sticker look)
  for (const y of [lip, 0]) {
    ctx.fillStyle = y ? edge : color;
    ctx.beginPath();
    if (typeof sign === 'function') for (let i = 0; i < 8; i++) { const a = (i + 0.5) * TAU / 8; ctx.moveTo(0, y); ctx.arc(Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8, r * 0.34, 0, TAU); }
    ctx.moveTo(r, y);
    ctx.arc(0, y, typeof sign === 'function' ? r * 0.9 : r, 0, TAU);
    ctx.fill();
  }
  ctx.strokeStyle = light;
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(1, r * 0.12);
  ctx.beginPath(); ctx.arc(0, 0, r * 0.78, Math.PI * 1.08, Math.PI * 1.42); ctx.stroke();
  // the sign: once in the edge colour a little lower, then in white
  const drop = Math.max(0.75, r * 0.07);
  ctx.save();
  ctx.translate(0, drop);
  drawSign(ctx, r, sign, edge, color, font);
  ctx.restore();
  drawSign(ctx, r, sign, white, color, font);
}

/** A token's sign in `ink` (`face` is the token's own colour, for the holes in the ghost's face). */
function drawSign(ctx: CanvasRenderingContext2D, r: number, sign: TokenSign, ink: string, face: string, font: string) {
  ctx.fillStyle = ink;
  ctx.strokeStyle = ink;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(2, r * 0.2);
  if (typeof sign === 'function') { sign(ctx, r, ink, face); return; }
  switch (sign) {
    case 'shield':
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.56);
      ctx.quadraticCurveTo(r * 0.3, -r * 0.4, r * 0.48, -r * 0.4);
      ctx.quadraticCurveTo(r * 0.5, r * 0.3, 0, r * 0.6);
      ctx.quadraticCurveTo(-r * 0.5, r * 0.3, -r * 0.48, -r * 0.4);
      ctx.quadraticCurveTo(-r * 0.3, -r * 0.4, 0, -r * 0.56);
      ctx.fill();
      break;
    case 'magnet':
      // a horseshoe, its two ends up
      ctx.lineCap = 'butt';
      ctx.lineWidth = r * 0.3;
      ctx.beginPath();
      ctx.moveTo(-r * 0.34, -r * 0.42); ctx.lineTo(-r * 0.34, r * 0.06);
      ctx.arc(0, r * 0.06, r * 0.34, Math.PI, 0, true);
      ctx.lineTo(r * 0.34, -r * 0.42);
      ctx.stroke();
      break;
    case 'slow':
      // a snail, as the game's bar and the shop show it (a clock is the time)
      ctx.lineWidth = Math.max(1.5, r * 0.17);
      ctx.beginPath(); ctx.arc(-r * 0.12, -r * 0.07, r * 0.36, 0, TAU);
      ctx.moveTo(-r * 0.62, r * 0.46); ctx.lineTo(r * 0.3, r * 0.46); ctx.quadraticCurveTo(r * 0.6, r * 0.46, r * 0.6, r * 0.16); ctx.lineTo(r * 0.6, -r * 0.18);
      ctx.moveTo(r * 0.44, -r * 0.42); ctx.lineTo(r * 0.6, -r * 0.18); ctx.lineTo(r * 0.74, -r * 0.42);
      ctx.stroke();
      ctx.beginPath(); ctx.arc(-r * 0.12, -r * 0.07, r * 0.13, 0, TAU); ctx.fill();
      break;
    case 'double':
      ctx.font = `900 ${r * 1.02}px ${font}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('×2', 0, r * 0.06);
      break;
    case 'ghost': {
      const u = r * 0.24;
      ctx.beginPath();
      ctx.moveTo(-u * 1.7, u * 2);
      ctx.lineTo(-u * 1.7, -u * 0.2);
      ctx.arc(0, -u * 0.2, u * 1.7, Math.PI, 0);
      ctx.lineTo(u * 1.7, u * 2);
      ctx.lineTo(u * 0.85, u * 1.3); ctx.lineTo(0, u * 2); ctx.lineTo(-u * 0.85, u * 1.3);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = face;
      ctx.beginPath(); ctx.arc(-u * 0.65, -u * 0.3, u * 0.38, 0, TAU); ctx.moveTo(u * 1.03, -u * 0.3); ctx.arc(u * 0.65, -u * 0.3, u * 0.38, 0, TAU); ctx.fill();
      break;
    }
    case 'shrink': {
      // scissors
      const u = r * 0.24;
      ctx.lineWidth = Math.max(1.5, u * 0.7);
      ctx.beginPath(); ctx.arc(-u * 1.3, -u, u * 0.7, 0, TAU); ctx.moveTo(-u * 0.6, u); ctx.arc(-u * 1.3, u, u * 0.7, 0, TAU); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-u * 0.7, -u * 0.6); ctx.lineTo(u * 2, u * 1); ctx.moveTo(-u * 0.7, u * 0.6); ctx.lineTo(u * 2, -u * 1); ctx.stroke();
      break;
    }
  }
}
