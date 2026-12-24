import { TAU } from './canvas';

/**
 * The seven friends of Poiana, drawn flat on a game's canvas facing the child (D-183): a few round shapes each in
 * their own colours, no outlines and no shading, the way the cast is drawn everywhere (packages/ui/src/characters).
 * The colours are the cast's own and do not follow the theme, as in the design library. A friend is drawn about the
 * point given, its body `u` pixels to a unit (the body is about two units wide and two tall; ears, rays and a hat
 * rise up to another unit above). Nothing is made while drawing: a pose is plain numbers the board writes each frame.
 */
export type FriendId = 'tup' | 'martinel' | 'ilinca' | 'oac' | 'mimi' | 'nori' | 'sori';
export const FRIENDS: readonly FriendId[] = ['tup', 'martinel', 'ilinca', 'oac', 'mimi', 'nori', 'sori'];

/** How a friend looks at one moment. */
export interface FriendFace {
  /** 0 eyes open, 1 shut (a blink). */
  blink: number;
  /** -1 sad, 0 calm, 1 glad (the mouth), and 2 for a round "oh". */
  mood: number;
  /** Where the eyes look, -1 to 1 across and down. */
  lookX: number;
  lookY: number;
  /** Squash and stretch: 1 at rest, above 1 taller and thinner. */
  stretch: number;
}
export const CALM_FACE: Readonly<FriendFace> = { blink: 0, mood: 0, lookX: 0, lookY: 0, stretch: 1 };
export const newFace = (): FriendFace => ({ ...CALM_FACE });

/** A blink now and then from a clock in ms: 0 open, 1 shut. Each friend may pass its own offset so they don't blink together. */
export function blinkAt(now: number, offset = 0): number {
  const t = (now + offset * 1000) % 3600;
  return t < 140 ? Math.sin((t / 140) * Math.PI) : 0;
}

export const CAST_INK = '#1d1a22';
const WHITE = '#ffffff';
const BLUSH = '#ff9fc4';

function oval(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, turn = 0) {
  ctx.moveTo(x + rx * Math.cos(turn), y + rx * Math.sin(turn));
  ctx.ellipse(x, y, rx, ry, turn, 0, TAU);
}
function dot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.moveTo(x + r, y);
  ctx.arc(x, y, r, 0, TAU);
}
function pair(ctx: CanvasRenderingContext2D, color: string, x: number, y: number, rx: number, ry: number, turn = 0) {
  ctx.fillStyle = color;
  ctx.beginPath();
  oval(ctx, -x, y, rx, ry, -turn);
  oval(ctx, x, y, rx, ry, turn);
  ctx.fill();
}
function blob(ctx: CanvasRenderingContext2D, color: string, x: number, y: number, rx: number, ry: number) {
  ctx.fillStyle = color;
  ctx.beginPath();
  oval(ctx, x, y, rx, ry);
  ctx.fill();
}

/** The eyes, the cheeks and the mouth every friend shares: `x` half the gap between the eyes, `y` their height, `r` their size. */
function face(ctx: CanvasRenderingContext2D, u: number, f: Readonly<FriendFace>, x: number, y: number, r: number, mouthY: number, cheeks = true) {
  const ex = f.lookX * r * 0.35 * u;
  const ey = f.lookY * r * 0.35 * u;
  const open = Math.max(0.12, 1 - f.blink);
  ctx.fillStyle = CAST_INK;
  ctx.beginPath();
  oval(ctx, -x * u + ex, y * u + ey, r * u, r * u * open);
  oval(ctx, x * u + ex, y * u + ey, r * u, r * u * open);
  ctx.fill();
  if (open > 0.6) {
    ctx.fillStyle = WHITE;
    ctx.beginPath();
    dot(ctx, -x * u + ex + r * 0.3 * u, y * u + ey - r * 0.3 * u, r * 0.34 * u);
    dot(ctx, x * u + ex + r * 0.3 * u, y * u + ey - r * 0.3 * u, r * 0.34 * u);
    ctx.fill();
  }
  if (cheeks) pair(ctx, BLUSH, (x + r * 1.7) * u, (y + r * 1.9) * u, r * 1.05 * u, r * 0.7 * u);
  // the mouth: a line that bends up when glad and down when sad, a small round "oh" when surprised
  const w = r * 1.5 * u;
  ctx.strokeStyle = CAST_INK;
  ctx.fillStyle = CAST_INK;
  ctx.lineWidth = Math.max(1.5, r * 0.42 * u);
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (f.mood >= 1.5) {
    oval(ctx, 0, mouthY * u, w * 0.42, w * 0.5);
    ctx.fill();
    return;
  }
  const bend = (0.35 + 0.65 * Math.max(-1, Math.min(1, f.mood))) * w * 0.8;
  ctx.moveTo(-w, mouthY * u);
  ctx.quadraticCurveTo(0, mouthY * u + bend, w, mouthY * u);
  ctx.stroke();
}

function tup(ctx: CanvasRenderingContext2D, u: number, f: Readonly<FriendFace>) {
  pair(ctx, '#d9b88e', 0.4 * u, 0.98 * u, 0.3 * u, 0.16 * u);
  pair(ctx, '#d9b88e', 0.36 * u, -1.4 * u, 0.22 * u, 0.62 * u, 0.14);
  pair(ctx, BLUSH, 0.36 * u, -1.36 * u, 0.1 * u, 0.44 * u, 0.14);
  ctx.fillStyle = '#f0d9b8';
  ctx.beginPath(); ctx.roundRect(-0.88 * u, -1 * u, 1.76 * u, 1.95 * u, 0.86 * u); ctx.fill();
  blob(ctx, '#fff6e8', 0, 0.5 * u, 0.5 * u, 0.36 * u);
  face(ctx, u, f, 0.32, -0.28, 0.11, 0.12);
  ctx.fillStyle = '#e8739a';
  ctx.beginPath(); ctx.moveTo(-0.09 * u, -0.1 * u); ctx.lineTo(0.09 * u, -0.1 * u); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
}

function martinel(ctx: CanvasRenderingContext2D, u: number, f: Readonly<FriendFace>) {
  pair(ctx, '#aa572a', 0.44 * u, 0.98 * u, 0.32 * u, 0.17 * u);
  pair(ctx, '#aa572a', 0.66 * u, -0.9 * u, 0.3 * u, 0.3 * u);
  pair(ctx, '#e5ae7c', 0.66 * u, -0.9 * u, 0.15 * u, 0.15 * u);
  ctx.fillStyle = '#c07f41';
  ctx.beginPath(); ctx.roundRect(-0.94 * u, -1 * u, 1.88 * u, 1.95 * u, 0.88 * u); ctx.fill();
  blob(ctx, '#e5ae7c', 0, 0.02 * u, 0.4 * u, 0.3 * u);
  face(ctx, u, f, 0.36, -0.36, 0.11, 0.08, false);
  blob(ctx, CAST_INK, 0, -0.1 * u, 0.12 * u, 0.085 * u);
  // the beads he wears
  ctx.beginPath();
  ctx.fillStyle = '#ff4b4b'; dot(ctx, -0.3 * u, 0.52 * u, 0.09 * u); ctx.fill();
  ctx.beginPath();
  ctx.fillStyle = '#ffd900'; dot(ctx, 0, 0.6 * u, 0.09 * u); ctx.fill();
  ctx.beginPath();
  ctx.fillStyle = '#1cb0f6'; dot(ctx, 0.3 * u, 0.52 * u, 0.09 * u); ctx.fill();
}

function ilinca(ctx: CanvasRenderingContext2D, u: number, f: Readonly<FriendFace>) {
  // the caterpillar's body trails behind her head, each ring a little smaller
  blob(ctx, '#478700', 0.98 * u, 0.62 * u, 0.4 * u, 0.4 * u);
  blob(ctx, '#58cc02', 0.52 * u, 0.5 * u, 0.5 * u, 0.5 * u);
  ctx.strokeStyle = '#478700';
  ctx.lineWidth = Math.max(1.5, 0.08 * u);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-0.5 * u, -0.85 * u); ctx.quadraticCurveTo(-0.62 * u, -1.3 * u, -0.78 * u, -1.36 * u);
  ctx.moveTo(0.1 * u, -0.95 * u); ctx.quadraticCurveTo(0.2 * u, -1.36 * u, 0.4 * u, -1.42 * u);
  ctx.stroke();
  ctx.fillStyle = '#ffd900';
  ctx.beginPath(); dot(ctx, -0.8 * u, -1.38 * u, 0.12 * u); dot(ctx, 0.42 * u, -1.44 * u, 0.12 * u); ctx.fill();
  blob(ctx, '#79d634', -0.2 * u, -0.08 * u, 0.9 * u, 0.9 * u);
  ctx.save();
  ctx.translate(-0.2 * u, 0);
  face(ctx, u, f, 0.32, -0.2, 0.11, 0.22);
  ctx.restore();
}

function oac(ctx: CanvasRenderingContext2D, u: number, f: Readonly<FriendFace>) {
  pair(ctx, '#3f7d00', 0.6 * u, 0.95 * u, 0.36 * u, 0.16 * u);
  // a darker rim under the body and the eyes: the frog's green is the meadow's own
  const body = (color: string, grow: number) => {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.roundRect((-0.98 - grow) * u, (-0.72 - grow) * u, (1.96 + 2 * grow) * u, (1.66 + 2 * grow) * u, (0.8 + grow) * u); ctx.fill();
  };
  pair(ctx, '#478700', 0.46 * u, -0.78 * u, 0.46 * u, 0.46 * u);
  body('#478700', 0.06);
  body('#79d634', 0);
  blob(ctx, '#d7f5b4', 0, 0.48 * u, 0.56 * u, 0.36 * u);
  // goggle eyes on top of the head
  pair(ctx, '#79d634', 0.46 * u, -0.78 * u, 0.4 * u, 0.4 * u);
  pair(ctx, WHITE, 0.46 * u, -0.8 * u, 0.29 * u, 0.29 * u);
  const open = Math.max(0.12, 1 - f.blink);
  ctx.fillStyle = CAST_INK;
  ctx.beginPath();
  oval(ctx, (-0.46 + f.lookX * 0.07) * u, (-0.8 + f.lookY * 0.07) * u, 0.15 * u, 0.15 * u * open);
  oval(ctx, (0.46 + f.lookX * 0.07) * u, (-0.8 + f.lookY * 0.07) * u, 0.15 * u, 0.15 * u * open);
  ctx.fill();
  pair(ctx, BLUSH, 0.66 * u, -0.06 * u, 0.13 * u, 0.09 * u);
  const w = 0.42 * u;
  ctx.strokeStyle = CAST_INK;
  ctx.lineWidth = Math.max(1.5, 0.06 * u);
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (f.mood >= 1.5) { ctx.fillStyle = CAST_INK; oval(ctx, 0, -0.06 * u, 0.14 * u, 0.17 * u); ctx.fill(); return; }
  ctx.moveTo(-w, -0.14 * u);
  ctx.quadraticCurveTo(0, -0.14 * u + (0.35 + 0.65 * Math.max(-1, Math.min(1, f.mood))) * w * 0.7, w, -0.14 * u);
  ctx.stroke();
}

function mimi(ctx: CanvasRenderingContext2D, u: number, f: Readonly<FriendFace>) {
  pair(ctx, '#e0559a', 0.34 * u, 0.98 * u, 0.24 * u, 0.14 * u);
  // a heart: two round lobes and a point
  ctx.fillStyle = '#ff6fb5';
  ctx.beginPath();
  ctx.moveTo(0, 0.96 * u);
  ctx.bezierCurveTo(-1.5 * u, 0.1 * u, -1.1 * u, -1.1 * u, -0.48 * u, -0.96 * u);
  ctx.bezierCurveTo(-0.2 * u, -0.92 * u, 0, -0.66 * u, 0, -0.5 * u);
  ctx.bezierCurveTo(0, -0.66 * u, 0.2 * u, -0.92 * u, 0.48 * u, -0.96 * u);
  ctx.bezierCurveTo(1.1 * u, -1.1 * u, 1.5 * u, 0.1 * u, 0, 0.96 * u);
  ctx.fill();
  face(ctx, u, f, 0.34, -0.2, 0.11, 0.24);
  // her red bow
  ctx.fillStyle = '#ea2b2b';
  ctx.beginPath();
  ctx.moveTo(0.5 * u, -0.98 * u); ctx.lineTo(0.16 * u, -1.24 * u); ctx.lineTo(0.2 * u, -0.74 * u); ctx.closePath();
  ctx.moveTo(0.5 * u, -0.98 * u); ctx.lineTo(0.86 * u, -1.2 * u); ctx.lineTo(0.8 * u, -0.7 * u); ctx.closePath();
  ctx.fill();
  blob(ctx, '#ff4b4b', 0.5 * u, -0.98 * u, 0.12 * u, 0.12 * u);
}

function nori(ctx: CanvasRenderingContext2D, u: number, f: Readonly<FriendFace>) {
  ctx.fillStyle = '#63c9f9';
  ctx.beginPath();
  dot(ctx, -0.62 * u, 0.2 * u, 0.56 * u);
  dot(ctx, 0.62 * u, 0.2 * u, 0.56 * u);
  dot(ctx, -0.3 * u, -0.36 * u, 0.56 * u);
  dot(ctx, 0.34 * u, -0.3 * u, 0.6 * u);
  ctx.roundRect(-0.9 * u, 0.1 * u, 1.8 * u, 0.74 * u, 0.36 * u);
  ctx.fill();
  // the orange beanie
  ctx.fillStyle = '#ff9600';
  ctx.beginPath();
  ctx.moveTo(-0.66 * u, -0.6 * u);
  ctx.quadraticCurveTo(0, -1.5 * u, 0.7 * u, -0.56 * u);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e07800';
  ctx.beginPath(); ctx.roundRect(-0.72 * u, -0.72 * u, 1.48 * u, 0.2 * u, 0.1 * u); ctx.fill();
  blob(ctx, WHITE, 0.02 * u, -1.12 * u, 0.15 * u, 0.15 * u);
  face(ctx, u, f, 0.32, -0.1, 0.11, 0.32);
}

function sori(ctx: CanvasRenderingContext2D, u: number, f: Readonly<FriendFace>, now: number) {
  // rays that turn slowly about the sun
  ctx.fillStyle = '#ff9600';
  ctx.beginPath();
  const turn = now / 4000;
  for (let i = 0; i < 10; i++) {
    const a = turn + (i / 10) * TAU;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const half = 0.2;
    ctx.moveTo((c * 0.84 - s * half) * u, (s * 0.84 + c * half) * u);
    ctx.lineTo(c * 1.28 * u, s * 1.28 * u);
    ctx.lineTo((c * 0.84 + s * half) * u, (s * 0.84 - c * half) * u);
    ctx.closePath();
  }
  ctx.fill();
  blob(ctx, '#ffd900', 0, 0, 0.95 * u, 0.95 * u);
  face(ctx, u, f, 0.32, -0.16, 0.11, 0.26);
}

/**
 * Draw one friend about (x, y), `u` pixels to a unit. `now` (ms) turns Sori's rays; pass 0 to keep them still.
 * The stretch in the face squashes about the friend's feet, so a hop lands where it stood.
 */
export function drawFriend(ctx: CanvasRenderingContext2D, who: FriendId, x: number, y: number, u: number, f: Readonly<FriendFace> = CALM_FACE, now = 0): void {
  ctx.save();
  ctx.translate(x, y + u);
  if (f.stretch !== 1) ctx.scale(1 / Math.sqrt(f.stretch), f.stretch);
  ctx.translate(0, -u);
  if (who === 'tup') tup(ctx, u, f);
  else if (who === 'martinel') martinel(ctx, u, f);
  else if (who === 'ilinca') ilinca(ctx, u, f);
  else if (who === 'oac') oac(ctx, u, f);
  else if (who === 'mimi') mimi(ctx, u, f);
  else if (who === 'nori') nori(ctx, u, f);
  else sori(ctx, u, f, now);
  ctx.restore();
}
