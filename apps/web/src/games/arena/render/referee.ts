import { blinkAt, drawFriend, newFace } from '../../kit/cast';
import { LOG_SPOTS } from '../engine/data';
import type { Palette } from './palette';
import { spotX, type Frame } from './scene';

type Ctx = CanvasRenderingContext2D;
const FACE = newFace();

/**
 * The referee at the final whistle: Țup up on a striped box on the bank, at the spot of the log that is clearest of the
 * two contestants (they stand at `at`), holding a pennant in the winner's colour that points to the winner's side. `rise` (0 to 1) brings
 * it up from behind the bank.
 */
export function drawReferee(ctx: Ctx, f: Frame, pal: Palette, at: readonly [number, number], winner: 0 | 1, rise: number, now: number, still: boolean): void {
  let spot = 4;
  let room = -1;
  for (let k = 0; k < LOG_SPOTS; k++) {
    const d = Math.min(Math.abs(k - at[0]), Math.abs(k - at[1])) - Math.abs(k - 4) * 0.01;
    if (d > room) { room = d; spot = k; }
  }
  const toward = at[winner] >= spot ? 1 : -1;
  const { S, bankY } = f;
  const x = spotX(f, spot);
  const up = Math.min(1, Math.max(0, rise));
  const base = bankY + S * 0.1 + (1 - up) * S * 1.1;
  // the box
  ctx.fillStyle = pal.post.edge; ctx.beginPath(); ctx.roundRect(x - S * 0.42, base - S * 0.5, S * 0.84, S * 0.56, S * 0.08); ctx.fill();
  ctx.fillStyle = pal.post.face; ctx.beginPath(); ctx.roundRect(x - S * 0.42, base - S * 0.56, S * 0.84, S * 0.5, S * 0.08); ctx.fill();
  ctx.fillStyle = pal.white; ctx.fillRect(x - S * 0.42, base - S * 0.4, S * 0.84, S * 0.14);
  // the pennant on its pole, on the winner's side
  const fu = S * 0.5;
  const px = x + toward * fu * 0.95;
  const top = base - S * 0.56 - fu * 3.1;
  const wave = still ? 0 : Math.sin(now / 160) * S * 0.05;
  ctx.strokeStyle = pal.pole; ctx.lineWidth = Math.max(2, S * 0.06); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(px, base - S * 0.56 - fu * 0.7); ctx.lineTo(px, top); ctx.stroke();
  ctx.fillStyle = winner === 0 ? pal.padMine : pal.padTheirs;
  ctx.beginPath(); ctx.moveTo(px, top); ctx.lineTo(px + toward * S * 0.75, top + S * 0.22 + wave); ctx.lineTo(px, top + S * 0.44); ctx.closePath(); ctx.fill();
  // Țup himself, glad, looking the winner's way
  const face = FACE;
  face.blink = blinkAt(now, 3.1);
  face.mood = 1;
  face.lookX = toward * 0.5; face.lookY = 0;
  face.stretch = still ? 1 : 1 + Math.abs(Math.sin(now / 170)) * 0.06 * up;
  drawFriend(ctx, 'tup', x, base - S * 0.56 - fu * 2, fu, face, still ? 0 : now);
}
