import { paintScenery, type SceneSpec, type SceneryPalette } from './scenery';

/* What a game indoors changes from chapter to chapter: a file of its own, so that the games played outdoors do not take it along. */

const TAU = Math.PI * 2;

/** The small sign a chapter's room wears, on its wall and its string of paper cut-outs. None is a shape the games sort or count. */
export type Sign = 'sprig' | 'leaf' | 'flake' | 'drop' | 'daisy' | 'moon' | 'cloud' | 'clover' | 'shell' | 'tulip' | 'mushroom';
/** A chapter's room: what is seen from its window, the sign it wears and the colour that washes its walls. */
export interface RoomSpec { view: SceneSpec; sign: Sign; wash: 'leaf' | 'orange' | 'blue' | 'water' | 'pink' | 'purple' | 'green' | 'gold' }

/** Adds a sign about (x, y), `r` to its edge, to the path being made. */
export function signPath(ctx: CanvasRenderingContext2D, sign: Sign, x: number, y: number, r: number): void {
  const oval = (dx: number, dy: number, rx: number, ry: number, turn = 0) => {
    ctx.moveTo(x + dx * r + Math.cos(turn) * rx * r, y + dy * r + Math.sin(turn) * rx * r);
    ctx.ellipse(x + dx * r, y + dy * r, rx * r, ry * r, turn, 0, TAU);
  };
  if (sign === 'sprig') { oval(0, -0.55, 0.22, 0.45); oval(-0.38, 0.05, 0.2, 0.42, -0.8); oval(0.38, 0.05, 0.2, 0.42, 0.8); oval(0, 0.5, 0.08, 0.5); }
  else if (sign === 'leaf') { ctx.moveTo(x, y - r); ctx.bezierCurveTo(x + r, y - r * 0.4, x + r * 0.7, y + r * 0.6, x, y + r * 0.7); ctx.bezierCurveTo(x - r * 0.7, y + r * 0.6, x - r, y - r * 0.4, x, y - r); oval(0, 0.8, 0.07, 0.3); }
  else if (sign === 'flake') for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; oval(Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0.5, 0.1, a); oval(Math.cos(a) * 0.8, Math.sin(a) * 0.8, 0.22, 0.1, a + Math.PI / 2); }
  else if (sign === 'drop') { ctx.moveTo(x, y - r); ctx.bezierCurveTo(x + r * 0.3, y - r * 0.4, x + r * 0.65, y, x + r * 0.65, y + r * 0.35); ctx.arc(x, y + r * 0.35, r * 0.65, 0, Math.PI); ctx.bezierCurveTo(x - r * 0.65, y, x - r * 0.3, y - r * 0.4, x, y - r); }
  else if (sign === 'daisy') for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; oval(Math.cos(a) * 0.62, Math.sin(a) * 0.62, 0.38, 0.22, a); }
  else if (sign === 'moon') { ctx.moveTo(x + r * 0.35, y - r * 0.94); ctx.arc(x, y, r, -1.21, 1.21, true); ctx.quadraticCurveTo(x - r * 0.75, y, x + r * 0.35, y - r * 0.94); }
  else if (sign === 'cloud') { oval(-0.5, 0.15, 0.42, 0.34); oval(0.5, 0.15, 0.42, 0.34); oval(-0.05, -0.15, 0.46, 0.46); oval(0, 0.25, 0.7, 0.26); }
  else if (sign === 'shell') {
    // a scallop: a fan with five bumps along its rim, on a little foot
    ctx.moveTo(x, y + r * 0.7);
    for (let i = 0; i <= 5; i++) {
      const a = Math.PI + (i / 5) * Math.PI, px = x + Math.cos(a) * r * 0.9, py = y + 0.1 * r + Math.sin(a) * r * 0.75;
      if (i === 0) ctx.lineTo(px, py);
      else { const m = a - Math.PI / 10; ctx.quadraticCurveTo(x + Math.cos(m) * r * 1.2, y + 0.1 * r + Math.sin(m) * r * 1.05, px, py); }
    }
    ctx.lineTo(x, y + r * 0.7);
    oval(0, 0.72, 0.3, 0.14);
  }
  else if (sign === 'tulip') { ctx.moveTo(x - r * 0.5, y - r * 0.85); ctx.lineTo(x - r * 0.18, y - r * 0.5); ctx.lineTo(x, y - r * 0.95); ctx.lineTo(x + r * 0.18, y - r * 0.5); ctx.lineTo(x + r * 0.5, y - r * 0.85); ctx.bezierCurveTo(x + r * 0.7, y + r * 0.15, x + r * 0.3, y + r * 0.2, x, y + r * 0.2); ctx.bezierCurveTo(x - r * 0.3, y + r * 0.2, x - r * 0.7, y + r * 0.15, x - r * 0.5, y - r * 0.85); oval(0, 0.6, 0.07, 0.42); oval(0.24, 0.7, 0.28, 0.1, -0.7); }
  else if (sign === 'mushroom') { ctx.moveTo(x + r * 0.9, y); ctx.ellipse(x, y, r * 0.9, r * 0.8, 0, 0, Math.PI, true); ctx.lineTo(x - r * 0.9, y); oval(0, 0.45, 0.24, 0.42); }
  else { for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU - Math.PI / 2; oval(Math.cos(a) * 0.5, Math.sin(a) * 0.5 - 0.1, 0.37, 0.37); } oval(0.1, 0.7, 0.07, 0.4, -0.2); }
}

/** A wall's wash and its paper: the chapter's colour laid thinly over the wall already painted, and its sign in quiet rows. */
export function paintWallpaper(ctx: CanvasRenderingContext2D, room: RoomSpec, palette: SceneryPalette, left: number, top: number, right: number, bottom: number, step: number, strong = 1): void {
  const inks = palette.inks.summer;
  ctx.save();
  ctx.beginPath(); ctx.rect(left, top, right - left, bottom - top); ctx.clip();
  ctx.fillStyle = inks[room.wash];
  ctx.globalAlpha = 0.16 * strong;
  ctx.fillRect(left, top, right - left, bottom - top);
  ctx.globalAlpha = 0.3 * strong;
  ctx.beginPath();
  for (let row = 0, y = bottom - step * 0.6; y > top - step; y -= step, row++) for (let x = left + (row % 2 ? step * 0.5 : step); x < right + step; x += step) signPath(ctx, room.sign, x, y, step * 0.13);
  ctx.fill();
  ctx.restore();
}

/** A string of paper cut-outs across a wall, in the chapter's colour and two that go with it. */
export function paintGarland(ctx: CanvasRenderingContext2D, room: RoomSpec, palette: SceneryPalette, left: number, right: number, y: number, r: number): void {
  const inks = palette.inks.summer;
  const colors = [inks[room.wash], inks.white, inks.gold] as const;
  // swags between nails, each with the same number of cut-outs
  const swags = Math.max(1, Math.round((right - left) / (r * 13)));
  const w = (right - left) / swags;
  const sag = r * 1.6;
  ctx.strokeStyle = inks.woodDeep;
  ctx.lineWidth = Math.max(1.5, r * 0.12);
  ctx.beginPath();
  for (let i = 0; i < swags; i++) { ctx.moveTo(left + i * w, y); ctx.quadraticCurveTo(left + (i + 0.5) * w, y + sag * 2, left + (i + 1) * w, y); }
  ctx.stroke();
  colors.forEach((color, c) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < swags; i++) for (let k = 0; k < 5; k++) {
      if ((i * 5 + k) % 3 !== c) continue;
      const t = (k + 0.5) / 5;
      signPath(ctx, room.sign, left + (i + t) * w, y + sag * 4 * t * (1 - t) + r * 0.85, r * 0.8);
    }
    ctx.fill();
  });
}

/** What is seen from a window, in the box (x, y, w, h) of a context: the place, small, as a picture 300 wide. By night it is the night's. */
export function paintView(ctx: CanvasRenderingContext2D, room: RoomSpec, palette: SceneryPalette, x: number, y: number, w: number, h: number, night: boolean): void {
  const k = w / 300;
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.translate(x, y);
  ctx.scale(k, k);
  paintScenery(ctx, 300, h / k, room.view, (night && palette.night) || palette);
  ctx.restore();
}
