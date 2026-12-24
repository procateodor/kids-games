import { TAU, starPath } from '../../kit/canvas';
import { leafShape, type MudPose } from './art';
import type { Palette, Tone } from './palette';

/**
 * The ten big ones, one at the end of each place (D-198): each a great blob of its place's own mud with the one thing
 * that names it: a pumpkin's ribs, a stump's rings, a crown. A file apart from the other pictures: it is fetched when
 * a trail with a big one is opened, so the first trails do not carry it.
 */
type Ctx = CanvasRenderingContext2D;

const oval = (ctx: Ctx, x: number, y: number, rx: number, ry: number, color: string, turn = 0): void => {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), turn, 0, TAU);
  ctx.fill();
};
const bar = (ctx: Ctx, x0: number, y0: number, x1: number, y1: number, w: number, color: string): void => {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
};

function body(ctx: Ctx, rx: number, ry: number, tone: Tone, wet: boolean): void {
  oval(ctx, 0, ry * 0.12, rx, ry, tone.edge);
  oval(ctx, 0, 0, rx, ry, wet ? tone.light : tone.face);
}

/**
 * Two arms of mud behind the body: they sway at ease, go up over the head as a move winds up (a ball of mud between
 * them), come down with it, and hang while it rests. What it is about to do is read from far off, with no colour.
 */
function arms(ctx: Ctx, r: number, p: Readonly<MudPose>, tone: Tone, pal: Palette, x = 0.92, y = 0.1): void {
  const up = p.wind ? Math.min(1, p.wind * 1.6) : 0;
  const act = p.act ?? 0;
  const sway = p.rest && !act ? 0.1 : Math.sin(p.now / 420) * 0.07;
  if (up > 0.25) { oval(ctx, 0, -r * (0.92 + up * 0.56), r * 0.3 * up, r * 0.28 * up, pal.mudBall.edge); oval(ctx, -r * 0.03, -r * (0.96 + up * 0.56), r * 0.26 * up, r * 0.24 * up, pal.mudBall.face); }
  for (const side of [-1, 1]) {
    const hx = side * r * (x + 0.42 - up * 0.94 + act * 0.12);
    const hy = r * (y + 0.36 + sway * side - up * 1.7 + act * 0.2);
    const ex = side * r * (x + 0.34 + up * 0.06);
    const ey = r * (y + 0.02 - up * 0.62);
    ctx.strokeStyle = tone.edge; ctx.lineWidth = r * 0.24; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(side * r * (x - 0.2), r * y); ctx.quadraticCurveTo(ex, ey, hx, hy); ctx.stroke();
    oval(ctx, hx, hy, r * 0.2, r * 0.19, tone.edge);
    oval(ctx, hx, hy - r * 0.04, r * 0.18, r * 0.16, p.wet ? tone.light : tone.face);
  }
}
/** It is out of breath: three stars turn over its head. */
function dizzy(ctx: Ctx, r: number, p: Readonly<MudPose>, pal: Palette, top: number): void {
  if (!p.rest || p.act) return;
  ctx.fillStyle = pal.gold.face;
  ctx.beginPath();
  for (let i = 0; i < 3; i++) { const a = p.now / 420 + (i / 3) * TAU; starPath(ctx, Math.cos(a) * r * 0.6, top * r + Math.sin(a) * r * 0.14, r * 0.13, a); }
  ctx.fill();
}

function face(ctx: Ctx, r: number, p: Readonly<MudPose>, pal: Palette, y = -0.15, gap = 0.36, size = 0.17): void {
  for (const side of [-1, 1]) {
    const ex = side * gap * r;
    const ey = y * r;
    if (p.rest) { bar(ctx, ex - size * r, ey, ex + size * r, ey, r * 0.06, pal.mudDeep); continue; }
    oval(ctx, ex, ey, size * r * (1 + p.wind * 0.2), size * r * (1 + p.wind * 0.2), pal.white);
    oval(ctx, ex + p.lx * size * r * 0.4, ey + p.ly * size * r * 0.4, size * r * 0.5, size * r * 0.5, pal.pupil);
    bar(ctx, ex - side * size * r * 0.3, ey - size * r * 1.15, ex + side * size * r * 1.15, ey - size * r * 1.6, r * 0.07, pal.mudDeep);
  }
  ctx.strokeStyle = pal.mudDeep;
  ctx.lineWidth = r * 0.06;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (p.wind > 0.3) ctx.ellipse(0, (y + 0.46) * r, r * 0.13, r * 0.15, 0, 0, TAU);
  else ctx.arc(0, (y + 0.22) * r, r * 0.3, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
}

export function drawBoss(ctx: Ctx, id: number, r: number, p: Readonly<MudPose>, pal: Palette): void {
  const tone = pal.bigMud[id % pal.bigMud.length]!;
  const sq = 1 + p.wind * 0.1 * Math.sin(p.now / 50);
  const sway = Math.sin(p.now / 400);
  ctx.save();
  ctx.scale(1 / sq, sq);
  if (id !== 2) arms(ctx, r, p, tone, pal, id === 6 ? 0.84 : 0.9, id === 3 ? 0.2 : 0.1);
  switch (id) {
    case 0:
      // Old Puddle: a lily leaf for a hat and a dripping beard
      body(ctx, r, r * 0.9, tone, p.wet);
      for (const dx of [-0.4, -0.13, 0.13, 0.4]) oval(ctx, dx * r, r * (0.62 + (Math.abs(dx) < 0.2 ? 0.14 : 0)), r * 0.14, r * 0.3, tone.edge);
      face(ctx, r, p, pal, -0.2);
      leafShape(ctx, 0, -r * 0.88, r * 0.7, r * 0.3, sway * 0.08, pal.leaf);
      break;
    case 1:
      // Pumpkin Roll: ribs and a curly stem
      body(ctx, r * 1.05, r * 0.9, tone, p.wet);
      for (const dx of [-0.55, 0.55]) { ctx.strokeStyle = tone.edge; ctx.lineWidth = r * 0.08; ctx.beginPath(); ctx.ellipse(dx * r * 0.5, 0, r * 0.42, r * 0.86, 0, dx < 0 ? Math.PI * 0.6 : -Math.PI * 0.4, dx < 0 ? Math.PI * 1.4 : Math.PI * 0.4); ctx.stroke(); }
      bar(ctx, 0, -r * 0.88, r * 0.12, -r * 1.2, r * 0.18, pal.leaf.edge);
      leafShape(ctx, r * 0.4, -r * 1.1, r * 0.3, r * 0.16, -0.4, pal.leaf);
      face(ctx, r, p, pal, -0.1);
      break;
    case 2:
      // The Great Burrowbud: a mound, paws and a miner's lamp
      body(ctx, r * 0.95, r * 0.92, tone, p.wet);
      oval(ctx, 0, r * 0.82, r * 1.3, r * 0.34, pal.mudDeep);
      for (const side of [-1, 1]) for (const k of [0, 1, 2]) oval(ctx, side * r * (0.6 + k * 0.16), r * 0.58, r * 0.1, r * 0.2, tone.light, side * 0.3);
      face(ctx, r, p, pal, -0.2);
      oval(ctx, 0, -r * 0.78, r * 0.2, r * 0.2, pal.gold.face);
      oval(ctx, 0, -r * 0.78, r * 0.1, r * 0.1, pal.white);
      break;
    case 3:
      // Lilypad Lump: wide as a toad, a water lily on its head
      oval(ctx, -r * 0.85, r * 0.7, r * 0.4, r * 0.2, tone.edge, -0.3);
      oval(ctx, r * 0.85, r * 0.7, r * 0.4, r * 0.2, tone.edge, 0.3);
      body(ctx, r * 1.1, r * 0.8, tone, p.wet);
      face(ctx, r, p, pal, -0.42, 0.46, 0.2);
      for (let i = 0; i < 5; i++) leafShape(ctx, Math.cos(-Math.PI / 2 + (i - 2) * 0.5) * r * 0.2, -r * 0.92 + Math.abs(i - 2) * r * 0.06, r * 0.26, r * 0.11, -Math.PI / 2 + (i - 2) * 0.5, pal.sprite);
      oval(ctx, 0, -r * 0.8, r * 0.1, r * 0.1, pal.gold.face);
      break;
    case 4:
      // Reedbeard: cattails for hair and a beard of reeds
      for (const dx of [-0.45, -0.1, 0.3]) { bar(ctx, dx * r, -r * 0.7, dx * r + sway * r * 0.06, -r * 1.45, r * 0.06, pal.leaf.edge); oval(ctx, dx * r + sway * r * 0.06, -r * 1.42, r * 0.09, r * 0.22, pal.wood.edge); }
      body(ctx, r * 0.95, r * 0.95, tone, p.wet);
      for (const dx of [-0.3, -0.1, 0.1, 0.3]) bar(ctx, dx * r, r * 0.5, dx * r * 1.4, r * 1.05, r * 0.08, pal.leaf.face);
      face(ctx, r, p, pal, -0.2);
      break;
    case 5:
      // Oinker: two ears and a round snout
      for (const side of [-1, 1]) { ctx.fillStyle = tone.edge; ctx.beginPath(); ctx.moveTo(side * r * 0.3, -r * 0.8); ctx.lineTo(side * r * 0.85, -r * 1.15); ctx.lineTo(side * r * 0.8, -r * 0.45); ctx.fill(); }
      body(ctx, r * 1.05, r * 0.9, tone, p.wet);
      face(ctx, r, p, pal, -0.3, 0.4);
      oval(ctx, 0, r * 0.22, r * 0.36, r * 0.26, tone.edge);
      oval(ctx, 0, r * 0.18, r * 0.34, r * 0.24, p.wet ? tone.face : tone.light);
      oval(ctx, -r * 0.13, r * 0.2, r * 0.07, r * 0.1, pal.mudDeep);
      oval(ctx, r * 0.13, r * 0.2, r * 0.07, r * 0.1, pal.mudDeep);
      break;
    case 6:
      // Stumpy: a tree stump with its rings and a twig
      ctx.fillStyle = tone.edge;
      ctx.beginPath();
      ctx.roundRect(-r * 0.9, -r * 0.6, r * 1.8, r * 1.5, r * 0.25);
      ctx.fill();
      ctx.fillStyle = p.wet ? tone.light : tone.face;
      ctx.beginPath();
      ctx.roundRect(-r * 0.9, -r * 0.7, r * 1.8, r * 1.45, r * 0.25);
      ctx.fill();
      oval(ctx, 0, -r * 0.7, r * 0.9, r * 0.3, tone.light);
      ctx.strokeStyle = tone.edge;
      ctx.lineWidth = r * 0.04;
      for (const k of [0.6, 0.3]) { ctx.beginPath(); ctx.ellipse(0, -r * 0.7, r * 0.9 * k, r * 0.3 * k, 0, 0, TAU); ctx.stroke(); }
      bar(ctx, r * 0.7, -r * 0.5, r * 1.15, -r * 0.95, r * 0.09, tone.edge);
      leafShape(ctx, r * 1.25, -r * 1.05, r * 0.2, r * 0.1, -0.8, pal.leaf);
      face(ctx, r, p, pal, 0);
      break;
    case 7:
      // Boulder: a rock with flat sides
      for (const [dy, color] of [[r * 0.12, tone.edge], [0, p.wet ? tone.light : tone.face]] as const) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(-r, r * 0.3 + dy);
        ctx.lineTo(-r * 0.75, -r * 0.6 + dy);
        ctx.lineTo(-r * 0.1, -r * 0.95 + dy);
        ctx.lineTo(r * 0.7, -r * 0.7 + dy);
        ctx.lineTo(r, r * 0.2 + dy);
        ctx.lineTo(r * 0.6, r * 0.85 + dy);
        ctx.lineTo(-r * 0.65, r * 0.85 + dy);
        ctx.fill();
      }
      ctx.fillStyle = tone.light;
      ctx.beginPath();
      ctx.moveTo(-r * 0.7, -r * 0.55);
      ctx.lineTo(-r * 0.1, -r * 0.88);
      ctx.lineTo(-r * 0.2, -r * 0.5);
      ctx.fill();
      face(ctx, r, p, pal, -0.1);
      break;
    case 8:
      // Whirl: a swirl of mud that turns
      body(ctx, r, r * 0.95, tone, p.wet);
      ctx.strokeStyle = tone.edge;
      ctx.lineWidth = r * 0.1;
      ctx.beginPath();
      for (let i = 0; i <= 40; i++) { const a = p.now / 500 + (i / 40) * TAU * 1.35; const d = r * (0.62 + (i / 40) * 0.3); if (i) ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d * 0.95); else ctx.moveTo(Math.cos(a) * d, Math.sin(a) * d * 0.95); }
      ctx.stroke();
      face(ctx, r, p, pal, -0.15);
      break;
    default:
      // The Great Mud: the biggest, with a crown of twigs and three drips
      for (const dx of [-0.6, 0, 0.6]) oval(ctx, dx * r, r * 0.8, r * 0.22, r * 0.34, tone.edge);
      body(ctx, r * 1.05, r * 0.95, tone, p.wet);
      ctx.fillStyle = pal.gold.face;
      ctx.beginPath();
      ctx.moveTo(-r * 0.5, -r * 0.74);
      ctx.lineTo(-r * 0.6, -r * 1.22); ctx.lineTo(-r * 0.3, -r * 0.98); ctx.lineTo(0, -r * 1.36); ctx.lineTo(r * 0.3, -r * 0.98); ctx.lineTo(r * 0.6, -r * 1.22); ctx.lineTo(r * 0.5, -r * 0.74);
      ctx.quadraticCurveTo(0, -r * 0.92, -r * 0.5, -r * 0.74);
      ctx.fill();
      for (const [dx, dy, c] of [[-0.6, -1.22, pal.heart.face], [0, -1.36, pal.water.face], [0.6, -1.22, pal.heart.face]] as const) oval(ctx, dx * r, dy * r, r * 0.07, r * 0.07, c);
      face(ctx, r, p, pal, -0.2, 0.38, 0.19);
  }
  dizzy(ctx, r, p, pal, id === 4 ? -1.2 : id === 9 ? -1.4 : -1.15);
  ctx.restore();
}
