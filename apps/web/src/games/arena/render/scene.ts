import { TAU, noise, slab } from '../../kit/canvas';
import { FRIENDS, blinkAt, drawFriend, newFace } from '../../kit/cast';
import { LOG_SPOTS } from '../engine/data';
import type { Palette, Scene } from './palette';

/**
 * The Tournament's twelve places (D-199), one a league, drawn flat from the side: the sky, the far bank with what the
 * place is known for (a mill and its wheel, reeds, pines, a beaver's dam, a hill tarn's rocks, an orchard, a ford's
 * stones, mountains, clouds and a rainbow, the moon, the final's bunting), the friends watching from the bank, the
 * pond to the screen's edges and the long padded log across it. Nothing is made while drawing.
 */
type Ctx = CanvasRenderingContext2D;

/** Where things stand: the screen's edges, the lines of the picture and the size of one spot of the log. */
export interface Frame { l: number; t: number; r: number; b: number; cx: number; horizon: number; bankY: number; logY: number; waterY: number; S: number }
export const newFrame = (): Frame => ({ l: 0, t: 0, r: 1, b: 1, cx: 0, horizon: 0, bankY: 0, logY: 0, waterY: 0, S: 10 });
/** The middle of a spot of the log (it may lie past either end), in pixels. */
export const spotX = (f: Frame, spot: number): number => f.cx + (spot - (LOG_SPOTS - 1) / 2) * f.S;

function ell(ctx: Ctx, x: number, y: number, rx: number, ry: number): void {
  ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, TAU); ctx.fill();
}
function tri(ctx: Ctx, ax: number, ay: number, bx: number, by: number, cx: number, cy: number): void {
  ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.lineTo(cx, cy); ctx.closePath(); ctx.fill();
}
function tree(ctx: Ctx, x: number, y: number, r: number, leaf: string, trunk: string): void {
  ctx.fillStyle = trunk; ctx.fillRect(x - r * 0.12, y - r * 0.9, r * 0.24, r * 0.9);
  ctx.fillStyle = leaf; ell(ctx, x, y - r * 1.5, r, r * 0.95);
}
function pine(ctx: Ctx, x: number, y: number, h: number, leaf: string, trunk: string): void {
  ctx.fillStyle = trunk; ctx.fillRect(x - h * 0.05, y - h * 0.2, h * 0.1, h * 0.2);
  ctx.fillStyle = leaf; tri(ctx, x - h * 0.3, y - h * 0.15, x, y - h * 0.75, x + h * 0.3, y - h * 0.15); tri(ctx, x - h * 0.22, y - h * 0.5, x, y - h, x + h * 0.22, y - h * 0.5);
}

/** What each place is known for, on the far bank. */
function feature(ctx: Ctx, league: number, f: Frame, sc: Scene, pal: Palette, now: number, still: boolean): void {
  const { S, horizon: hz, bankY } = f;
  const w = f.r - f.l;
  const at = (k: number): number => f.l + w * k;
  switch (league) {
    case 0:
      tree(ctx, at(0.12), hz + S * 0.5, S * 0.9, sc.bank, pal.bark); tree(ctx, at(0.9), hz + S * 0.4, S * 0.7, sc.bank, pal.bark);
      for (let i = 0; i < 14; i++) { ctx.fillStyle = i % 2 ? sc.accent : sc.accent2; ell(ctx, at(noise(i * 3.1 + 1)), hz + (bankY - hz) * (0.25 + 0.6 * noise(i * 7.7)), S * 0.07, S * 0.07); }
      break;
    case 1: {
      const x = at(0.84);
      const y = bankY - S * 0.1;
      ctx.fillStyle = pal.ring; ctx.fillRect(x - S * 0.9, y - S * 1.6, S * 1.6, S * 1.6);
      ctx.fillStyle = sc.accent2; tri(ctx, x - S * 1.1, y - S * 1.6, x - S * 0.1, y - S * 2.5, x + S * 0.9, y - S * 1.6);
      ctx.fillStyle = sc.accent; ctx.fillRect(x - S * 0.3, y - S * 0.7, S * 0.4, S * 0.7);
      // the wheel, turning
      const turn = still ? 0.3 : now / 2600;
      const wx = x - S * 1.2;
      const wy = y - S * 0.7;
      ctx.strokeStyle = sc.accent; ctx.lineWidth = S * 0.12; ctx.beginPath(); ctx.arc(wx, wy, S * 0.72, 0, TAU); ctx.stroke();
      ctx.lineWidth = S * 0.08;
      for (let i = 0; i < 4; i++) { const a = turn + (i * Math.PI) / 4; ctx.beginPath(); ctx.moveTo(wx - Math.cos(a) * S * 0.72, wy - Math.sin(a) * S * 0.72); ctx.lineTo(wx + Math.cos(a) * S * 0.72, wy + Math.sin(a) * S * 0.72); ctx.stroke(); }
      tree(ctx, at(0.1), hz + S * 0.5, S * 0.8, sc.bank, pal.bark);
      break;
    }
    case 2:
      for (let i = 0; i < 22; i++) {
        const x = at(noise(i * 5.3 + 2));
        const h = S * (0.9 + noise(i * 9.1) * 0.9);
        const sway = still ? 0 : Math.sin(now / 900 + i) * S * 0.06;
        ctx.strokeStyle = sc.bankEdge; ctx.lineWidth = S * 0.06; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, bankY); ctx.lineTo(x + sway, bankY - h); ctx.stroke();
        ctx.fillStyle = sc.accent2; ctx.beginPath(); ctx.ellipse(x + sway, bankY - h, S * 0.07, S * 0.2, 0, 0, TAU); ctx.fill();
      }
      break;
    case 3:
      for (let i = 0; i < 12; i++) pine(ctx, at((i + 0.5) / 12 + (noise(i * 4.4) - 0.5) * 0.04), hz + S * (0.3 + noise(i * 8.8) * 0.5), S * (1.7 + noise(i * 2.2) * 1.1), i % 2 ? sc.accent : sc.bankEdge, pal.bark);
      break;
    case 4: {
      const x = at(0.14);
      ctx.fillStyle = sc.accent; ctx.beginPath(); ctx.arc(x, bankY, S * 1.3, Math.PI, 0); ctx.fill();
      ctx.strokeStyle = sc.accent2; ctx.lineWidth = S * 0.1; ctx.lineCap = 'round';
      for (let i = 0; i < 9; i++) { const a = Math.PI + 0.3 + i * 0.3; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * S * 0.3, bankY - S * 0.1); ctx.lineTo(x + Math.cos(a) * S * 1.4, bankY + Math.sin(a) * S * 1.4); ctx.stroke(); }
      for (let i = 0; i < 7; i++) { const sx = at(0.62 + i * 0.05); ctx.beginPath(); ctx.moveTo(sx - S * 0.5, bankY - S * 0.05 - (i % 3) * S * 0.14); ctx.lineTo(sx + S * 0.5, bankY - S * 0.2 - ((i + 1) % 3) * S * 0.12); ctx.stroke(); }
      break;
    }
    case 5:
      ctx.fillStyle = sc.far; ell(ctx, at(0.25), hz + S * 0.3, w * 0.3, S * 1.6); ell(ctx, at(0.78), hz + S * 0.3, w * 0.34, S * 2.1);
      ctx.fillStyle = sc.mid; ctx.fillRect(f.l, hz, w, S * 0.4);
      for (let i = 0; i < 7; i++) { ctx.fillStyle = i % 2 ? sc.accent : sc.accent2; ell(ctx, at(noise(i * 6.1 + 4)), bankY - S * 0.1, S * (0.3 + noise(i * 3.3) * 0.4), S * (0.2 + noise(i * 1.7) * 0.2)); }
      break;
    case 6:
      for (let i = 0; i < 6; i++) {
        const x = at((i + 0.5) / 6);
        const y = hz + S * (0.5 + (i % 2) * 0.3);
        tree(ctx, x, y, S * 0.8, sc.bank, pal.bark);
        ctx.fillStyle = i % 3 === 2 ? sc.accent2 : sc.accent;
        for (let k = 0; k < 5; k++) ell(ctx, x + (noise(i * 10 + k) - 0.5) * S * 1.3, y - S * 1.2 - (noise(i * 20 + k) - 0.5) * S * 1.1, S * 0.1, S * 0.1);
      }
      break;
    case 7:
      tree(ctx, at(0.9), hz + S * 0.5, S, sc.bank, pal.bark);
      for (let i = 0; i < 9; i++) { ctx.fillStyle = i % 2 ? sc.accent : sc.accent2; ell(ctx, at(0.06 + i * 0.11), bankY + S * (0.5 + (i % 3) * 0.3), S * 0.34, S * 0.12); }
      break;
    case 8:
      for (let i = 0; i < 4; i++) {
        const x = at(0.12 + i * 0.26);
        const h = S * (3 + (i % 2) * 1.2);
        ctx.fillStyle = sc.far; tri(ctx, x - h * 0.8, hz + S * 0.3, x, hz + S * 0.3 - h, x + h * 0.8, hz + S * 0.3);
        ctx.fillStyle = sc.accent; tri(ctx, x - h * 0.2, hz + S * 0.3 - h * 0.75, x, hz + S * 0.3 - h, x + h * 0.2, hz + S * 0.3 - h * 0.75);
      }
      ctx.fillStyle = sc.mid; ctx.fillRect(f.l, hz + S * 0.28, w, S * 0.3);
      for (let i = 0; i < 6; i++) pine(ctx, at(noise(i * 3.7 + 9)), hz + S * 0.7, S * 1.3, sc.bankEdge, pal.bark);
      break;
    case 9: {
      // a rainbow, and a bank made of clouds
      const bands = pal.confetti;
      ctx.lineWidth = S * 0.16;
      for (let i = 0; i < 5; i++) { ctx.strokeStyle = bands[i]!; ctx.beginPath(); ctx.arc(f.cx, bankY + S, w * 0.34 - i * S * 0.16, Math.PI, 0); ctx.stroke(); }
      ctx.fillStyle = sc.accent;
      for (let i = 0; i < 16; i++) ell(ctx, at((i + 0.5) / 16), bankY - S * 0.1 - noise(i * 2.9) * S * 0.3, w / 16 * 0.9, S * (0.45 + noise(i * 5.1) * 0.3));
      break;
    }
    case 10:
      for (let i = 0; i < 26; i++) { ctx.fillStyle = sc.accent2; const tw = still ? 1 : 0.6 + 0.4 * Math.sin(now / 500 + i * 2.1); ell(ctx, at(noise(i * 4.9 + 3)), f.t + (hz - f.t) * noise(i * 8.3), S * 0.045 * tw, S * 0.045 * tw); }
      for (let i = 0; i < 8; i++) pine(ctx, at(noise(i * 6.6 + 5)), hz + S * 0.5, S * (1.5 + noise(i) * 0.9), sc.bankEdge, pal.bark);
      for (let i = 0; i < 9; i++) { const on = still ? 1 : Math.max(0, Math.sin(now / 700 + i * 1.9)); ctx.globalAlpha = on; ctx.fillStyle = sc.accent; ell(ctx, at(noise(i * 7.3 + 1)) + (still ? 0 : Math.sin(now / 1300 + i) * S * 0.3), hz + S * (0.2 + noise(i * 3.9) * 1.6), S * 0.06, S * 0.06); }
      ctx.globalAlpha = 1;
      break;
    default: {
      // the final: bunting from side to side, two tall banners and balloons
      const y0 = f.t + (hz - f.t) * 0.5;
      ctx.strokeStyle = pal.bark; ctx.lineWidth = Math.max(1, S * 0.04); ctx.beginPath(); ctx.moveTo(f.l, y0 - S * 0.3); ctx.quadraticCurveTo(f.cx, y0 + S * 0.7, f.r, y0 - S * 0.3); ctx.stroke();
      for (let i = 0; i < 17; i++) {
        const k = (i + 0.5) / 17;
        const x = at(k);
        const y = y0 - S * 0.3 + S * 2 * k * (1 - k);
        ctx.fillStyle = pal.confetti[i % 6]!; tri(ctx, x - S * 0.22, y, x + S * 0.22, y, x, y + S * 0.5);
      }
      for (let i = 0; i < 2; i++) {
        const x = at(i ? 0.93 : 0.07);
        ctx.fillStyle = pal.bark; ctx.fillRect(x - S * 0.05, hz - S * 1.9, S * 0.1, bankY - hz + S * 1.9);
        ctx.fillStyle = i ? sc.accent : sc.accent2; ctx.beginPath(); ctx.roundRect(x - S * 0.5, hz - S * 1.9, S, S * 1.5, S * 0.12); ctx.fill();
        ctx.fillStyle = pal.white; ell(ctx, x, hz - S * 1.2, S * 0.24, S * 0.24);
      }
      for (let i = 0; i < 6; i++) {
        const x = at(0.18 + i * 0.13);
        const y = hz - S * (0.2 + noise(i * 3.3) * 0.9) + (still ? 0 : Math.sin(now / 800 + i) * S * 0.06);
        ctx.strokeStyle = pal.bark; ctx.lineWidth = Math.max(1, S * 0.025); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + S * 0.9); ctx.stroke();
        ctx.fillStyle = pal.confetti[(i * 2 + 1) % 6]!; ell(ctx, x, y, S * 0.22, S * 0.27);
      }
    }
  }
}

/** The place behind the log: sky, far bank, what the league is known for, and the pond to the screen's edges. */
export function drawBackdrop(ctx: Ctx, league: number, f: Frame, pal: Palette, now: number, still: boolean): void {
  const sc = pal.scenes[Math.max(0, Math.min(11, league))]!;
  const { S, horizon: hz, bankY } = f;
  const w = f.r - f.l;
  ctx.fillStyle = sc.sky; ctx.fillRect(f.l, f.t, w, hz - f.t + 2);
  // the sun (the moon at night), and a few clouds drifting
  ctx.fillStyle = sc.glow; ell(ctx, f.l + w * 0.82, f.t + (hz - f.t) * 0.34, S * 0.8, S * 0.8);
  if (league !== 10) {
    for (let i = 0; i < 3; i++) {
      const drift = still ? 0 : (now / 90000) % 1;
      const x = f.l + w * ((noise(i * 5.5 + league) + drift) % 1.2) - w * 0.1;
      const y = f.t + (hz - f.t) * (0.2 + i * 0.22);
      ctx.fillStyle = sc.glow; ell(ctx, x, y, S * 1.1, S * 0.3); ell(ctx, x + S * 0.5, y - S * 0.2, S * 0.6, S * 0.34); ell(ctx, x - S * 0.5, y - S * 0.12, S * 0.5, S * 0.26);
    }
  }
  ctx.fillStyle = sc.far; ell(ctx, f.l + w * 0.2, hz + S * 0.4, w * 0.36, S * 1.3); ell(ctx, f.l + w * 0.72, hz + S * 0.5, w * 0.42, S * 1.7);
  ctx.fillStyle = sc.mid; ctx.fillRect(f.l, hz, w, bankY - hz);
  feature(ctx, league, f, sc, pal, now, still);
  ctx.fillStyle = sc.bank; ctx.fillRect(f.l, bankY - S * 0.5, w, S * 0.5);
  ctx.fillStyle = sc.bankEdge; ctx.fillRect(f.l, bankY - S * 0.07, w, S * 0.14);
  // the pond
  ctx.fillStyle = sc.water; ctx.fillRect(f.l, bankY + S * 0.07, w, f.b - bankY);
  ctx.fillStyle = sc.deep; ctx.fillRect(f.l, f.waterY + S * 0.9, w, Math.max(0, f.b - f.waterY - S * 0.9));
  ctx.fillStyle = sc.line;
  const slide = still ? 0 : now / 4000;
  for (let i = 0; i < 16; i++) {
    const y = bankY + S * 0.3 + noise(i * 3.3 + 7) * (f.b - bankY - S * 0.4);
    const x = f.l + ((noise(i * 9.7 + league) + slide * (0.3 + noise(i) * 0.4)) % 1) * (w + S * 2) - S;
    ctx.beginPath(); ctx.roundRect(x, y, S * (0.4 + noise(i * 2.3) * 0.5), Math.max(1.5, S * 0.05), S * 0.03); ctx.fill();
  }
}

const CROWD_FACE = newFace();

/**
 * The crowd on the bank: Poiana's friends in a row with small onlookers between them. `cheer` (0 to 1) is how glad
 * they are just now: they hop and smile; `gasp` rounds their mouths for a moment; `ola` (over 0) is how far a wave has gone
 * along them from left to right, each leaping up as it comes by.
 */
export function drawCrowd(ctx: Ctx, league: number, f: Frame, pal: Palette, now: number, glad: number, gasp: number, still: boolean, ola = 0): void {
  const { S, bankY } = f;
  const leap = (at: number): number => (ola > 0 && !still ? Math.max(0, 1 - Math.abs(ola * 1.5 - 0.25 - at) * 4) : 0);
  const cheer = ola > 0 ? Math.max(glad, 0.6) : glad;
  const w = Math.min(f.r - f.l, S * 13);
  const left = f.cx - w / 2;
  // the small onlookers behind: a head and two ears each
  for (let i = 0; i < 7; i++) {
    // (between the friends, and one at each end)
    const x = left + w * (i === 0 ? 0.02 : i === 6 ? 0.98 : i / 6) + (i % 2 ? 0 : S * 0.08);
    const hop = still ? 0 : Math.abs(Math.sin(now / 150 + i * 1.7)) * cheer * S * 0.14 + leap(i / 6) * S * 0.42;
    const c = pal.natural[(i * 5 + league) % 12]!;
    const y = bankY - S * 0.62 - hop;
    // (its body, a paw up when it is glad, and a little flag for some)
    ctx.fillStyle = c.fur; ell(ctx, x, y + S * 0.34, S * 0.17, S * 0.24);
    ctx.fillStyle = c.belly; ell(ctx, x, y + S * 0.38, S * 0.1, S * 0.16);
    if (cheer > 0.2) { ctx.strokeStyle = c.fur; ctx.lineWidth = S * 0.07; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x - S * 0.12, y + S * 0.26); ctx.lineTo(x - S * 0.27, y + S * 0.02); ctx.moveTo(x + S * 0.12, y + S * 0.26); ctx.lineTo(x + S * 0.27, y + S * 0.02); ctx.stroke(); }
    if (i % 3 === 1) { const wave = still ? 0 : Math.sin(now / 260 + i) * S * (0.03 + cheer * 0.07); const px = x + S * 0.27; const py = y + S * (cheer > 0.2 ? 0.02 : 0.2); ctx.strokeStyle = pal.pole; ctx.lineWidth = Math.max(1, S * 0.035); ctx.beginPath(); ctx.moveTo(px, py + S * 0.08); ctx.lineTo(px, py - S * 0.42); ctx.stroke(); ctx.fillStyle = pal.confetti[(i + league) % 6]!; tri(ctx, px, py - S * 0.42, px + S * 0.24 + wave, py - S * 0.33, px, py - S * 0.22); }
    ctx.fillStyle = c.fur; ell(ctx, x - S * 0.13, y - S * 0.2, S * 0.08, S * 0.1); ell(ctx, x + S * 0.13, y - S * 0.2, S * 0.08, S * 0.1); ell(ctx, x, y, S * 0.2, S * 0.19);
    ctx.fillStyle = c.belly; ell(ctx, x, y + S * 0.07, S * 0.09, S * 0.07);
    ctx.fillStyle = pal.eye; ell(ctx, x - S * 0.07, y - S * 0.02, S * 0.025, S * 0.032); ell(ctx, x + S * 0.07, y - S * 0.02, S * 0.025, S * 0.032);
  }
  const fu = S * 0.33;
  const face = CROWD_FACE;
  for (let i = 0; i < 6; i++) {
    const who = FRIENDS[(i + league) % FRIENDS.length]!;
    const x = left + w * ((i + 0.5) / 6) + (i % 2 ? S * 0.2 : -S * 0.2);
    const hop = still ? 0 : Math.abs(Math.sin(now / 130 + i * 2.3)) * cheer;
    const up = leap((i + 0.5) / 6);
    face.blink = blinkAt(now, i * 0.7);
    face.mood = gasp > 0.5 ? 2 : cheer > 0.2 ? 1 : 0;
    face.lookX = 0; face.lookY = 0.3;
    face.stretch = 1 + hop * 0.12 + up * 0.14;
    drawFriend(ctx, who, x, bankY - S * 0.16 - fu - hop * S * 0.22 - up * S * 0.5, fu, face, still ? 0 : now);
  }
}

/**
 * The referee at the final whistle: Țup up on a striped box on the bank, at spot `spot` of the log (one clear of the
 * two contestants), holding a pennant in the winner's colour that points to the winner's side. `rise` (0 to 1) brings
 * it up from behind the bank.
 */
export function drawReferee(ctx: Ctx, f: Frame, pal: Palette, spot: number, toward: number, mine: boolean, rise: number, now: number, still: boolean): void {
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
  ctx.fillStyle = mine ? pal.padMine : pal.padTheirs;
  ctx.beginPath(); ctx.moveTo(px, top); ctx.lineTo(px + toward * S * 0.75, top + S * 0.22 + wave); ctx.lineTo(px, top + S * 0.44); ctx.closePath(); ctx.fill();
  // Țup himself, glad, looking the winner's way
  const face = CROWD_FACE;
  face.blink = blinkAt(now, 3.1);
  face.mood = 1;
  face.lookX = toward * 0.5; face.lookY = 0;
  face.stretch = still ? 1 : 1 + Math.abs(Math.sin(now / 170)) * 0.06 * up;
  drawFriend(ctx, 'tup', x, base - S * 0.56 - fu * 2, fu, face, still ? 0 : now);
}

/** The log across the pond on its two padded posts, with its nine spots; the spots the two stand on wear their colours. */
export function drawLog(ctx: Ctx, f: Frame, pal: Palette, mine: number, theirs: number, wet = false): void {
  const { S, logY } = f;
  const x0 = spotX(f, 0) - S * 0.62;
  const x1 = spotX(f, LOG_SPOTS - 1) + S * 0.62;
  // the posts, wrapped in padding
  for (let i = 0; i < 2; i++) {
    const x = spotX(f, i ? 6.5 : 1.5);
    slab(ctx, x - S * 0.26, logY + S * 0.3, S * 0.52, f.b - logY, S * 0.1, pal.post.face, pal.post.edge, 0);
    ctx.fillStyle = pal.white; ctx.fillRect(x - S * 0.26, logY + S * 0.75, S * 0.52, S * 0.16); ctx.fillRect(x - S * 0.26, logY + S * 1.2, S * 0.52, S * 0.16);
  }
  slab(ctx, x0, logY, x1 - x0, S * 0.5, S * 0.25, pal.log.face, pal.log.edge, S * 0.1);
  ctx.fillStyle = pal.bark;
  for (let i = 0; i < 8; i++) { const x = x0 + (x1 - x0) * ((i + 0.6) / 8.4); ctx.beginPath(); ctx.roundRect(x, logY + S * (0.24 + (i % 2) * 0.1), S * (0.3 + (i % 3) * 0.12), Math.max(1.5, S * 0.05), S * 0.03); ctx.fill(); }
  // the cut ends
  ctx.fillStyle = pal.ring; ell(ctx, x0 + S * 0.16, logY + S * 0.27, S * 0.16, S * 0.25); ell(ctx, x1 - S * 0.16, logY + S * 0.27, S * 0.16, S * 0.25);
  ctx.fillStyle = pal.log.face; ell(ctx, x0 + S * 0.16, logY + S * 0.27, S * 0.07, S * 0.12); ell(ctx, x1 - S * 0.16, logY + S * 0.27, S * 0.07, S * 0.12);
  // the spots: soft pads along the top
  for (let i = 0; i < LOG_SPOTS; i++) {
    const end = i === 0 || i === LOG_SPOTS - 1;
    ctx.fillStyle = i === mine ? pal.padMine : i === theirs ? pal.padTheirs : end ? pal.padEnd.face : pal.pad.face;
    // (the two that are stood on are thicker, so they show beside the feet)
    const tall = i === mine || i === theirs ? 0.3 : 0.17;
    ctx.beginPath(); ctx.roundRect(spotX(f, i) - S * 0.42, logY - S * 0.07, S * 0.84, S * tall, S * 0.08); ctx.fill();
  }
  // a wet log: a drop hanging under it by every other spot, and a shine of water along its side
  if (wet) {
    for (let i = 0; i < LOG_SPOTS; i++) {
      const x = spotX(f, i) + S * 0.1;
      ctx.fillStyle = pal.bar.breath;
      ctx.beginPath(); ctx.roundRect(x - S * 0.3, logY + S * 0.1, S * 0.5, S * 0.1, S * 0.05); ctx.fill();
      if (i % 2) continue;
      const y = logY + S * (0.62 + (i % 4) * 0.05);
      ctx.beginPath(); ctx.moveTo(x, y - S * 0.24); ctx.quadraticCurveTo(x + S * 0.2, y + S * 0.12, x, y + S * 0.12); ctx.quadraticCurveTo(x - S * 0.2, y + S * 0.12, x, y - S * 0.24); ctx.fill();
      ctx.fillStyle = pal.white; ell(ctx, x - S * 0.03, y + S * 0.02, S * 0.025, S * 0.04);
    }
  }
}
