/**
 * A power-up as every board draws it (D-146: one drawing for the Highway, the Rocket and the Hills): a round token in
 * the power's colour with a plain white sign, at the origin, `r` pixels in radius.
 */
export type TokenSign = 'shield' | 'magnet' | 'slow' | 'double';

export function drawPowerToken(ctx: CanvasRenderingContext2D, r: number, sign: TokenSign, color: string, white: string, font: string) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = white;
  ctx.strokeStyle = white;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(2, r * 0.2);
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
      // a clock
      ctx.beginPath(); ctx.arc(0, 0, r * 0.5, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -r * 0.26); ctx.lineTo(0, 0); ctx.lineTo(r * 0.2, r * 0.1); ctx.stroke();
      break;
    case 'double':
      ctx.font = `900 ${r * 1.02}px ${font}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('×2', 0, r * 0.06);
      break;
  }
}
