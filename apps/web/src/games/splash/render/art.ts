import { TAU, starPath } from '../../kit/canvas';
import { CALM_FACE, drawFriend, type FriendFace } from '../../kit/cast';
import type { HeroId, KindId, PickKind, SkillId } from '../engine/types';
import type { Palette, Tone } from './palette';

/**
 * What Splash Trail is drawn with (D-198): the Mudlings („Noroieții”, small mischievous blobs of mud, this game's own),
 * the clean puddle sprite each becomes, the hero with its sprayer and hat, what lies on the ground and the skills'
 * small pictures. Flat shapes in the theme's tones, a darker lip under each, no outlines. Everything is drawn about
 * the origin: the caller moves there first. Nothing is made while drawing.
 */
type Ctx = CanvasRenderingContext2D;

/** How a Mudling stands at one moment. */
export interface MudPose {
  /** Where its eyes look, each part -1 to 1. */
  lx: number;
  ly: number;
  /** 0 at ease; up to 1 as a move winds up. */
  wind: number;
  /** Resting after a move: eyes half shut. */
  rest: boolean;
  /** Just sprayed: a lighter face for a moment. */
  wet: boolean;
  /** A clock in ms, for what sways. */
  now: number;
  /** 1 as its move goes, falling to 0 as it settles again. */
  act?: number;
}
export const EASY_POSE: Readonly<MudPose> = { lx: 0, ly: 0, wind: 0, rest: false, wet: false, now: 0 };

const oval = (ctx: Ctx, x: number, y: number, rx: number, ry: number, color: string, turn = 0): void => {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), turn, 0, TAU);
  ctx.fill();
};
const dot = (ctx: Ctx, x: number, y: number, r: number, color: string): void => oval(ctx, x, y, r, r, color);
const bar = (ctx: Ctx, x0: number, y0: number, x1: number, y1: number, w: number, color: string): void => {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
};

/** A blob of mud sitting on the ground: flat under, round over, with its lip. */
function blob(ctx: Ctx, rx: number, ry: number, tone: Tone, wet: boolean): void {
  const body = (color: string, dy: number): void => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-rx, ry * 0.45 + dy);
    ctx.bezierCurveTo(-rx * 1.08, -ry * 0.75 + dy, -rx * 0.5, -ry * 1.05 + dy, 0, -ry + dy);
    ctx.bezierCurveTo(rx * 0.5, -ry * 1.05 + dy, rx * 1.08, -ry * 0.75 + dy, rx, ry * 0.45 + dy);
    ctx.bezierCurveTo(rx * 0.95, ry * 0.95 + dy, -rx * 0.95, ry * 0.95 + dy, -rx, ry * 0.45 + dy);
    ctx.fill();
  };
  body(tone.edge, ry * 0.14);
  body(wet ? tone.light : tone.face, 0);
}

/** Two round eyes and a grin: the face every Mudling has. */
function face(ctx: Ctx, r: number, p: Readonly<MudPose>, pal: Palette, y = -0.18, gap = 0.34, size = 0.2): void {
  const wide = 1 + p.wind * 0.25;
  for (const side of [-1, 1]) {
    const ex = side * gap * r;
    const ey = y * r;
    if (p.rest) { bar(ctx, ex - size * r * 0.8, ey, ex + size * r * 0.8, ey, r * 0.07, pal.mudDeep); continue; }
    dot(ctx, ex, ey, size * r * wide, pal.white);
    dot(ctx, ex + p.lx * size * r * 0.4, ey + p.ly * size * r * 0.4, size * r * 0.52, pal.pupil);
    // a cheeky brow, lower towards the middle
    bar(ctx, ex - side * size * r * 0.2, ey - size * r * (1.05 + p.wind * 0.3), ex + side * size * r * 1.1, ey - size * r * (1.45 + p.wind * 0.3), r * 0.07, pal.mudDeep);
  }
  ctx.strokeStyle = pal.mudDeep;
  ctx.lineWidth = r * 0.07;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (p.wind > 0.3) ctx.ellipse(0, (y + 0.42) * r, r * 0.1, r * 0.12, 0, 0, TAU);
  else ctx.arc(0, (y + 0.26) * r, r * 0.2, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
}

/** A leaf: a pointed oval with its vein, lying along `turn`. */
export function leafShape(ctx: Ctx, x: number, y: number, len: number, wide: number, turn: number, tone: Tone): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  for (const [dy, color] of [[wide * 0.14, tone.edge], [0, tone.face]] as const) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-len, dy);
    ctx.quadraticCurveTo(0, -wide + dy, len, dy);
    ctx.quadraticCurveTo(0, wide + dy, -len, dy);
    ctx.fill();
  }
  bar(ctx, -len * 0.7, 0, len * 0.7, 0, wide * 0.12, tone.light);
  ctx.restore();
}

/**
 * A Mudling of radius `r` pixels. Each kind is the same blob with one thing of its own that says what it does: a
 * spout, a ball held up, a leaf, springy feet. The leaf-holder's leaf is drawn apart (`drawLeaf`), as it turns.
 */
export function drawMudling(ctx: Ctx, kind: KindId, r: number, p: Readonly<MudPose>, pal: Palette): void {
  const { mud, mudBall, mudDeep } = pal;
  const sq = 1 + p.wind * 0.16 * Math.sin(p.now / 45);
  const sway = Math.sin(p.now / 300);
  ctx.save();
  ctx.scale(1 / sq, sq);
  switch (kind) {
    case 'mini':
      // a little one: all eyes, with a sprout on its head
      blob(ctx, r * 0.94, r * 0.86, mud, p.wet);
      bar(ctx, 0, -r * 0.8, 0, -r * 1.12, r * 0.1, pal.leaf.edge);
      for (const side of [-1, 1]) oval(ctx, side * r * 0.24, -r * (1.18 + sway * side * 0.05), r * 0.24, r * 0.12, pal.leaf.face, side * -0.4);
      face(ctx, r, p, pal, -0.12, 0.37, 0.28);
      break;
    case 'pic':
      blob(ctx, r, r * 0.92, mud, p.wet);
      // a drip of mud on top
      oval(ctx, r * 0.1, -r * 1.02, r * 0.14, r * 0.22, p.wet ? mud.light : mud.face, 0.3);
      face(ctx, r, p, pal);
      break;
    case 'squirt':
      blob(ctx, r, r * 0.92, mud, p.wet);
      face(ctx, r, p, pal, -0.3);
      // a round spout where the mouth is
      dot(ctx, 0, r * 0.28, r * (0.3 + p.wind * 0.08), mud.edge);
      dot(ctx, 0, r * 0.28, r * 0.16, mudDeep);
      break;
    case 'clump':
      // a ball of mud held up over its head
      dot(ctx, 0, -r * (1.25 + p.wind * 0.2), r * 0.42, mudBall.edge);
      dot(ctx, -r * 0.04, -r * (1.3 + p.wind * 0.2), r * 0.38, mudBall.face);
      dot(ctx, -r * 0.17, -r * (1.42 + p.wind * 0.2), r * 0.1, mudBall.light);
      for (const side of [-1, 1]) { bar(ctx, side * r * 0.76, -r * 0.4, side * r * 0.62, -r * (0.98 + p.wind * 0.2), r * 0.17, mud.edge); dot(ctx, side * r * 0.5, -r * (1.12 + p.wind * 0.2), r * 0.16, mud.light); }
      blob(ctx, r, r * 0.9, mud, p.wet);
      face(ctx, r, p, pal);
      break;
    case 'rolly':
      // round as a ball, with a stripe that shows it turn
      dot(ctx, 0, r * 0.1, r, mud.edge);
      dot(ctx, 0, 0, r, p.wet ? mud.light : mud.face);
      ctx.strokeStyle = mud.edge;
      ctx.lineWidth = r * 0.16;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.72, p.now / 260, p.now / 260 + 1.9);
      ctx.stroke();
      face(ctx, r, p, pal, -0.1);
      break;
    case 'twosie':
      // two heads' worth: a blob with two bumps
      oval(ctx, -r * 0.42, -r * 0.62, r * 0.5, r * 0.5, p.wet ? mud.light : mud.face);
      oval(ctx, r * 0.42, -r * 0.62, r * 0.5, r * 0.5, p.wet ? mud.light : mud.face);
      blob(ctx, r, r * 0.85, mud, p.wet);
      face(ctx, r, p, pal, -0.42, 0.42, 0.19);
      break;
    case 'burrow':
      blob(ctx, r, r * 0.92, mud, p.wet);
      face(ctx, r, p, pal, -0.25);
      // a mound of earth it sits in, and two digging paws
      oval(ctx, 0, r * 0.78, r * 1.25, r * 0.36, mudDeep);
      dot(ctx, -r * 0.7, r * 0.55, r * 0.2, mud.light);
      dot(ctx, r * 0.7, r * 0.55, r * 0.2, mud.light);
      break;
    case 'triplet':
      // three tufts, one for each ball it throws
      for (const dx of [-0.5, 0, 0.5]) oval(ctx, dx * r, -r * (0.95 + (dx ? 0 : 0.12)), r * 0.17, r * 0.3, p.wet ? mud.light : mud.face, dx * 0.6);
      blob(ctx, r, r * 0.92, mud, p.wet);
      face(ctx, r, p, pal);
      break;
    case 'shieldy':
      blob(ctx, r, r * 0.92, mud, p.wet);
      face(ctx, r, p, pal);
      break;
    case 'leapy':
      // springy feet, bent to jump
      oval(ctx, -r * 0.72, r * 0.72, r * 0.42, r * 0.2, mud.edge, -0.3);
      oval(ctx, r * 0.72, r * 0.72, r * 0.42, r * 0.2, mud.edge, 0.3);
      blob(ctx, r * 0.92, r * (0.95 - p.wind * 0.2), mud, p.wet);
      face(ctx, r, p, pal, -0.3, 0.4, 0.23);
      break;
    case 'drizzle':
      blob(ctx, r, r * 0.92, mud, p.wet);
      face(ctx, r, p, pal);
      // its own small dark cloud
      for (const [dx, dy, k] of [[-0.4, -1.5, 0.3], [0, -1.62, 0.38], [0.42, -1.5, 0.3]] as const) dot(ctx, dx * r, dy * r + sway * r * 0.05, k * r, mudDeep);
      bar(ctx, -r * 0.25, -r * 1.18, -r * 0.3, -r * 1.02, r * 0.08, mud.edge);
      bar(ctx, r * 0.2, -r * 1.18, r * 0.15, -r * 1.02, r * 0.08, mud.edge);
      break;
    case 'dashy':
      // swept back, with a tail of speed
      ctx.fillStyle = mud.edge;
      ctx.beginPath();
      ctx.moveTo(-r * 0.6, -r * 0.7);
      ctx.lineTo(-r * 1.5, -r * 0.2);
      ctx.lineTo(-r * 0.9, r * 0.1);
      ctx.lineTo(-r * 1.4, r * 0.5);
      ctx.lineTo(-r * 0.5, r * 0.6);
      ctx.fill();
      blob(ctx, r * 0.95, r * 0.85, mud, p.wet);
      face(ctx, r, p, pal, -0.15, 0.32, 0.18);
      break;
    case 'puffer':
      // puffed up, with bumps all round
      for (let i = 0; i < 8; i++) dot(ctx, Math.cos((i / 8) * TAU) * r * 0.95, Math.sin((i / 8) * TAU) * r * 0.9, r * (0.2 + p.wind * 0.08), mud.edge);
      dot(ctx, 0, 0, r * (0.95 + p.wind * 0.08), p.wet ? mud.light : mud.face);
      face(ctx, r, p, pal, -0.12);
      dot(ctx, -r * 0.55, r * 0.2, r * 0.14, pal.cheek);
      dot(ctx, r * 0.55, r * 0.2, r * 0.14, pal.cheek);
      break;
    case 'smudge':
      // flat as a pancake, dripping
      oval(ctx, 0, r * 0.5, r * 1.25, r * 0.5, mud.edge);
      oval(ctx, 0, r * 0.36, r * 1.2, r * 0.5, p.wet ? mud.light : mud.face);
      dot(ctx, -r * 1.1, r * 0.85, r * 0.14, mud.edge);
      dot(ctx, r * 0.9, r * 0.95, r * 0.11, mud.edge);
      face(ctx, r, p, pal, 0.1, 0.4, 0.18);
      break;
    case 'hen':
      // a comb, a beak and a tail: a hen made of mud
      for (const dx of [-0.2, 0.05, 0.3]) dot(ctx, dx * r, -r * 0.98, r * 0.18, pal.heart.face);
      oval(ctx, -r * 1.02, -r * 0.1, r * 0.3, r * 0.5, mud.edge, -0.5);
      blob(ctx, r, r * 0.92, mud, p.wet);
      face(ctx, r, p, pal, -0.3, 0.3, 0.17);
      ctx.fillStyle = pal.gold.face;
      ctx.beginPath();
      ctx.moveTo(-r * 0.16, r * 0.02);
      ctx.lineTo(r * 0.16, r * 0.02);
      ctx.lineTo(0, r * 0.3);
      ctx.fill();
      break;
    case 'patcher':
      blob(ctx, r, r * 0.92, mud, p.wet);
      face(ctx, r, p, pal);
      // a trowel held up, with a dab of mud on it
      bar(ctx, r * 0.75, r * 0.1, r * 1.05, -r * 0.7, r * 0.12, pal.wood.edge);
      ctx.fillStyle = pal.stone.face;
      ctx.beginPath();
      ctx.moveTo(r * 0.8, -r * 0.7);
      ctx.lineTo(r * 1.35, -r * 0.75);
      ctx.lineTo(r * 1.1, -r * 1.3);
      ctx.fill();
      dot(ctx, r * 1.1, -r * 0.95, r * 0.13, mud.face);
      break;
    case 'mortar':
      // three balls stacked on its back, ready
      for (const [dx, dy] of [[-0.36, -0.98], [0.36, -0.98], [0, -1.42]] as const) { dot(ctx, dx * r, dy * r + r * 0.05, r * 0.33, mudBall.edge); dot(ctx, dx * r, dy * r, r * 0.3, mudBall.face); dot(ctx, dx * r - r * 0.1, dy * r - r * 0.1, r * 0.08, mudBall.light); }
      blob(ctx, r, r * 0.9, mud, p.wet);
      face(ctx, r, p, pal);
      break;
    case 'ricochet':
      // a spring on its head
      ctx.strokeStyle = pal.stone.face;
      ctx.lineWidth = r * 0.1;
      ctx.beginPath();
      for (let i = 0; i <= 12; i++) { const y = -r * 0.9 - (i / 12) * r * (0.6 + p.wind * 0.3); const x = Math.sin((i / 12) * TAU * 2.5) * r * 0.22; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
      ctx.stroke();
      dot(ctx, 0, -r * (1.55 + p.wind * 0.3), r * 0.16, pal.heart.face);
      blob(ctx, r, r * 0.92, mud, p.wet);
      face(ctx, r, p, pal);
      break;
    case 'longshot':
      // tall and thin, one eye at a spyglass
      blob(ctx, r * 0.78, r * 1.25, mud, p.wet);
      face(ctx, r, p, pal, -0.62, 0.26, 0.17);
      ctx.fillStyle = pal.stone.edge;
      ctx.fillRect(r * 0.1, -r * 0.76, r * (0.7 + p.wind * 0.25), r * 0.3);
      dot(ctx, r * (0.8 + p.wind * 0.25), -r * 0.61, r * 0.19, pal.stone.light);
      break;
    case 'biggie':
      // the biggest: heavy feet and a heavy brow
      oval(ctx, -r * 0.6, r * 0.82, r * 0.42, r * 0.22, mud.edge);
      oval(ctx, r * 0.6, r * 0.82, r * 0.42, r * 0.22, mud.edge);
      blob(ctx, r, r * (0.95 + p.wind * 0.12), mud, p.wet);
      face(ctx, r, p, pal, -0.25, 0.32, 0.16);
      bar(ctx, -r * 0.6, -r * 0.55, r * 0.6, -r * 0.55, r * 0.14, mudDeep);
      break;
  }
  ctx.restore();
}

/** The leaf a leaf-holder keeps in front of it, turned to where it faces. `up` 1 held up, 0 lowered. */
export function drawLeaf(ctx: Ctx, r: number, turn: number, up: number, pal: Palette): void {
  const d = r * (0.95 - (1 - up) * 0.35);
  leafShape(ctx, Math.cos(turn) * d, Math.sin(turn) * d * 0.85 + (1 - up) * r * 0.5, r * (0.95 - (1 - up) * 0.3), r * 0.5, turn + Math.PI / 2, pal.leaf);
}

/** What a washed Mudling becomes: a clean, smiling drop of a sprite. `joy` 0 to 1 opens its smile. */
export function drawSprite(ctx: Ctx, r: number, joy: number, pal: Palette): void {
  const { sprite } = pal;
  for (const [dy, color] of [[r * 0.1, sprite.edge], [0, sprite.face]] as const) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.25 + dy);
    ctx.bezierCurveTo(r * 0.3, -r * 0.7 + dy, r, -r * 0.3 + dy, r, r * 0.25 + dy);
    ctx.arc(0, r * 0.25 + dy, r, 0, Math.PI);
    ctx.bezierCurveTo(-r, -r * 0.3 + dy, -r * 0.3, -r * 0.7 + dy, 0, -r * 1.25 + dy);
    ctx.fill();
  }
  oval(ctx, -r * 0.42, -r * 0.2, r * 0.16, r * 0.3, sprite.light, 0.5);
  dot(ctx, -r * 0.3, r * 0.2, r * 0.13, pal.pupil);
  dot(ctx, r * 0.3, r * 0.2, r * 0.13, pal.pupil);
  dot(ctx, -r * 0.58, r * 0.45, r * 0.13, pal.cheek);
  dot(ctx, r * 0.58, r * 0.45, r * 0.13, pal.cheek);
  ctx.strokeStyle = pal.pupil;
  ctx.lineWidth = r * 0.09;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, r * 0.42, r * (0.2 + joy * 0.1), 0.1 * Math.PI, 0.9 * Math.PI);
  ctx.stroke();
}

/** A drop of water, point up. */
export function dropShape(ctx: Ctx, x: number, y: number, r: number, tone: Tone): void {
  for (const [dy, color] of [[r * 0.14, tone.edge], [0, tone.face]] as const) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y - r * 1.35 + dy);
    ctx.quadraticCurveTo(x + r, y - r * 0.2 + dy, x + r * 0.82, y + r * 0.3 + dy);
    ctx.arc(x, y + r * 0.3 + dy, r * 0.82, 0, Math.PI);
    ctx.quadraticCurveTo(x - r, y - r * 0.2 + dy, x, y - r * 1.35 + dy);
    ctx.fill();
  }
  oval(ctx, x - r * 0.3, y + r * 0.1, r * 0.14, r * 0.28, tone.light, 0.4);
}

export function heartShape(ctx: Ctx, x: number, y: number, r: number, tone: Tone): void {
  for (const [dy, color] of [[r * 0.14, tone.edge], [0, tone.face]] as const) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y + r * 0.9 + dy);
    ctx.bezierCurveTo(x - r * 1.5, y - r * 0.1 + dy, x - r * 0.75, y - r * 1.2 + dy, x, y - r * 0.4 + dy);
    ctx.bezierCurveTo(x + r * 0.75, y - r * 1.2 + dy, x + r * 1.5, y - r * 0.1 + dy, x, y + r * 0.9 + dy);
    ctx.fill();
  }
  dot(ctx, x - r * 0.42, y - r * 0.32, r * 0.16, tone.light);
}

/** A can of water with its cap: the big tank. */
function canShape(ctx: Ctx, x: number, y: number, r: number, pal: Palette): void {
  const { tank, stone } = pal;
  ctx.fillStyle = tank.edge;
  ctx.beginPath();
  ctx.roundRect(x - r * 0.7, y - r * 0.75, r * 1.4, r * 1.8, r * 0.35);
  ctx.fill();
  ctx.fillStyle = tank.face;
  ctx.beginPath();
  ctx.roundRect(x - r * 0.7, y - r * 0.9, r * 1.4, r * 1.75, r * 0.35);
  ctx.fill();
  ctx.fillStyle = stone.face;
  ctx.fillRect(x - r * 0.28, y - r * 1.2, r * 0.56, r * 0.36);
  ctx.fillStyle = tank.light;
  ctx.fillRect(x - r * 0.42, y - r * 0.5, r * 0.22, r * 0.9);
}

/** What lies on the ground, at radius `r`. */
export function drawPick(ctx: Ctx, kind: PickKind, r: number, pal: Palette): void {
  if (kind === 'coin') dropShape(ctx, 0, 0, r, pal.water);
  else if (kind === 'heart') heartShape(ctx, 0, 0, r, pal.heart);
  else if (kind === 'tank') canShape(ctx, 0, 0, r, pal);
  else bubbleShape(ctx, 0, 0, r, pal);
}

export function bubbleShape(ctx: Ctx, x: number, y: number, r: number, pal: Palette): void {
  ctx.strokeStyle = pal.sprite.face;
  ctx.lineWidth = Math.max(1.5, r * 0.14);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = pal.white;
  ctx.lineWidth = Math.max(1, r * 0.1);
  ctx.beginPath();
  ctx.arc(x, y, r * 0.68, 1.1 * Math.PI, 1.45 * Math.PI);
  ctx.stroke();
}

/** A friend's hat, on a head whose top is at the origin, for a body `u` to a unit. */
export function drawHat(ctx: Ctx, hat: string, u: number, pal: Palette): void {
  const h = pal.hat;
  if (hat === 'straw') {
    oval(ctx, 0, u * 0.1, u * 1.15, u * 0.3, h.straw.edge);
    oval(ctx, 0, u * 0.02, u * 1.15, u * 0.3, h.straw.face);
    oval(ctx, 0, -u * 0.18, u * 0.6, u * 0.42, h.straw.face);
    ctx.fillStyle = pal.heart.face;
    ctx.fillRect(-u * 0.58, -u * 0.12, u * 1.16, u * 0.14);
  } else if (hat === 'rain') {
    // a rain hood: a yellow dome with a long back brim
    ctx.fillStyle = h.rain.edge;
    ctx.beginPath();
    ctx.ellipse(0, u * 0.12, u * 1.0, u * 0.3, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = h.rain.face;
    ctx.beginPath();
    ctx.arc(0, u * 0.05, u * 0.72, Math.PI, 0);
    ctx.fill();
    oval(ctx, 0, u * 0.05, u * 0.98, u * 0.24, h.rain.face);
    dot(ctx, -u * 0.3, -u * 0.35, u * 0.1, h.rain.light);
  } else if (hat === 'crown') {
    // a crown of flowers
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * u * 0.36;
      const y = -Math.cos((i - 2) * 0.5) * u * 0.14 + u * 0.08;
      dot(ctx, x, y, u * 0.2, i % 2 ? pal.white : h.crown.face);
      dot(ctx, x, y, u * 0.08, pal.gold.face);
    }
  } else {
    // the cap: a dome and a peak
    oval(ctx, u * 0.5, u * 0.08, u * 0.62, u * 0.16, h.cap.edge);
    ctx.fillStyle = h.cap.face;
    ctx.beginPath();
    ctx.arc(0, u * 0.1, u * 0.62, Math.PI, 0);
    ctx.fill();
    dot(ctx, 0, -u * 0.5, u * 0.09, h.cap.light);
  }
}

/** How the hero stands at one moment. */
export interface HeroPose {
  aim: number; spraying: boolean; hat: string; sprayer: string; face: Readonly<FriendFace>; now: number; big: boolean;
  /** What it wears on its feet and carries on its back, and how far each slot has been raised (0 to 5): shown in gold. */
  boots?: string; pack?: string; trim?: Readonly<Record<'sprayer' | 'hat' | 'boots' | 'pack', number>>;
}
export const HERO_AT_EASE: Readonly<HeroPose> = { aim: -Math.PI / 2, spraying: false, hat: 'cap', sprayer: 'can', face: CALM_FACE, now: 0, big: false };

/** Where a friend's head ends, in units above its middle (ears and rays reach higher: a hat sits at the head). */
const HEAD: Record<HeroId, number> = { oac: 1.34, tup: 0.95, mimi: 0.95, nori: 0.85 };
/** The boots' two tones by their kind, and how high their legs reach in units. */
const bootTone = (id: string, pal: Palette): Tone => (id === 'wellies' ? pal.hat.rain : id === 'sneakers' ? pal.heart : id === 'springs' ? pal.tank : pal.wood);
const packTone = (id: string, pal: Palette): Tone => (id === 'magnet' ? pal.heart : id === 'soap' ? pal.sprite : id === 'barrel' ? pal.wood : pal.tank);

/**
 * The hero: one of the friends with the sprayer's two cans on its back, the nozzle held towards where it sprays, and
 * its hat. `u`: the friend's unit in pixels (its body is about two units wide and two tall).
 */
export function drawHero(ctx: Ctx, who: HeroId, u: number, p: Readonly<HeroPose>, pal: Palette): void {
  const { stone, gold } = pal;
  const { trim } = p;
  const tank = packTone(p.pack ?? '', pal);
  // the cans on its back show at both shoulders (close in: the picture is hardly wider than what mud can touch)
  for (const side of [-1, 1]) {
    ctx.fillStyle = tank.edge;
    ctx.beginPath();
    ctx.roundRect(side * u * 0.8 - u * 0.22, -u * 0.5, u * 0.44, u * 1.1, u * 0.18);
    ctx.fill();
    ctx.fillStyle = p.big ? pal.gold.face : tank.face;
    ctx.beginPath();
    ctx.roundRect(side * u * 0.8 - u * 0.22, -u * 0.62, u * 0.44, u * 1.1, u * 0.18);
    ctx.fill();
    // (a band on them for every second tier, and what makes the pack this one)
    ctx.fillStyle = p.big ? tank.edge : p.pack === 'barrel' ? stone.face : gold.face;
    for (let i = 0; i < (p.pack === 'barrel' ? 2 : 0) + ((trim?.pack ?? 0) + 1 >> 1); i++) ctx.fillRect(side * u * 0.8 - u * 0.22, u * (0.28 - i * 0.24), u * 0.44, u * 0.09);
    ctx.fillStyle = p.pack === 'magnet' ? stone.light : stone.face;
    ctx.fillRect(side * u * 0.86 - u * 0.09, -u * 0.8, u * 0.18, u * 0.2);
    if (p.pack === 'soap') bubbleShape(ctx, side * u * 0.96, -u * 0.95, u * 0.17, pal);
  }
  const up = Math.sin(p.aim) < -0.3;
  const nozzle = (): void => {
    // the hose and its nozzle, towards the aim
    const nx = Math.cos(p.aim) * u * 1.15;
    const ny = Math.sin(p.aim) * u * 0.8 + u * 0.25;
    ctx.strokeStyle = stone.edge;
    ctx.lineWidth = u * 0.14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(u * 0.8, u * 0.4);
    ctx.quadraticCurveTo(u * 0.8, u * 0.95, nx * 0.6, ny * 0.6 + u * 0.3);
    ctx.lineTo(nx * 0.8, ny * 0.8);
    ctx.stroke();
    const wide = p.sprayer === 'fan' ? 0.3 : p.sprayer === 'bubbler' ? 0.26 : 0.18;
    const long = p.sprayer === 'long' ? 0.55 : p.sprayer === 'quick' ? 0.25 : 0.38;
    ctx.save();
    ctx.translate(nx * 0.8, ny * 0.8);
    ctx.rotate(p.aim);
    ctx.fillStyle = pal.gold.edge;
    ctx.fillRect(0, -u * wide * 0.5, u * long, u * wide);
    ctx.fillStyle = pal.gold.face;
    ctx.fillRect(u * long * 0.75, -u * wide * 0.7, u * long * 0.3, u * wide * 1.4);
    // (a ring on the nozzle for each tier)
    ctx.fillStyle = pal.heart.face;
    for (let i = 0; i < (trim?.sprayer ?? 0); i++) ctx.fillRect(u * long * (0.06 + i * 0.13), -u * wide * 0.62, u * long * 0.07, u * wide * 1.24);
    if (p.spraying) dot(ctx, u * (long + 0.2), 0, u * 0.14, pal.water.light);
    ctx.restore();
  };
  if (up) nozzle();
  drawFriend(ctx, who, 0, 0, u, p.face, p.now);
  if (p.boots) {
    const tone = bootTone(p.boots, pal);
    const leg = p.boots === 'wellies' ? 0.36 : p.boots === 'sandals' ? 0.12 : 0.22;
    for (const side of [-1, 1]) {
      const x = side * u * 0.42;
      if (p.boots === 'springs') { ctx.strokeStyle = stone.face; ctx.lineWidth = u * 0.07; ctx.beginPath(); ctx.moveTo(x - u * 0.16, u * 1.06); ctx.lineTo(x + u * 0.16, u * 1.12); ctx.lineTo(x - u * 0.16, u * 1.18); ctx.stroke(); }
      ctx.fillStyle = tone.edge; ctx.beginPath(); ctx.roundRect(x - u * 0.27, u * (1.06 - leg), u * 0.54, u * leg, u * 0.1); ctx.fill();
      ctx.fillStyle = tone.face; ctx.beginPath(); ctx.roundRect(x - u * 0.27, u * (1 - leg), u * 0.54, u * leg, u * 0.1); ctx.fill();
      ctx.fillStyle = (trim?.boots ?? 0) > 2 ? gold.face : tone.light;
      ctx.fillRect(x - u * 0.22, u * (1.02 - leg), u * 0.44, u * 0.05 * (1 + (trim?.boots ?? 0) * 0.16));
    }
  }
  ctx.save();
  ctx.translate(0, -u * HEAD[who]);
  drawHat(ctx, p.hat, u * 0.8, pal);
  if ((trim?.hat ?? 0) > 0) {
    // (a star pinned on the hat, larger with each tier)
    ctx.fillStyle = gold.edge; ctx.beginPath(); starPath(ctx, u * 0.02, -u * 0.1, u * (0.17 + trim!.hat * 0.03)); ctx.fill();
    ctx.fillStyle = gold.light; ctx.beginPath(); starPath(ctx, 0, -u * 0.13, u * (0.12 + trim!.hat * 0.024)); ctx.fill();
  }
  ctx.restore();
  if (!up) nozzle();
}

/* ---------------- the skills' small pictures ---------------- */

const arrow = (ctx: Ctx, x0: number, y0: number, x1: number, y1: number, w: number, color: string): void => {
  bar(ctx, x0, y0, x1, y1, w, color);
  const a = Math.atan2(y1 - y0, x1 - x0);
  bar(ctx, x1, y1, x1 - Math.cos(a - 0.6) * w * 2.4, y1 - Math.sin(a - 0.6) * w * 2.4, w, color);
  bar(ctx, x1, y1, x1 - Math.cos(a + 0.6) * w * 2.4, y1 - Math.sin(a + 0.6) * w * 2.4, w, color);
};

/** A skill's picture in a square of `size` pixels about the origin: drops, and what the skill does to them. */
export function drawSkill(ctx: Ctx, id: SkillId, size: number, pal: Palette): void {
  const s = size / 2;
  const { water, mud, gold, stone } = pal;
  const w = Math.max(1.5, s * 0.1);
  switch (id) {
    case 'twin': dropShape(ctx, -s * 0.32, 0, s * 0.36, water); dropShape(ctx, s * 0.32, 0, s * 0.36, water); break;
    case 'side': dropShape(ctx, 0, s * 0.05, s * 0.3, water); arrow(ctx, -s * 0.4, 0, -s * 0.85, 0, w, water.edge); arrow(ctx, s * 0.4, 0, s * 0.85, 0, w, water.edge); break;
    case 'back': dropShape(ctx, 0, -s * 0.3, s * 0.28, water); arrow(ctx, 0, s * 0.25, 0, s * 0.82, w, water.edge); break;
    case 'diag': dropShape(ctx, 0, s * 0.3, s * 0.3, water); arrow(ctx, -s * 0.25, -s * 0.2, -s * 0.7, -s * 0.72, w, water.edge); arrow(ctx, s * 0.25, -s * 0.2, s * 0.7, -s * 0.72, w, water.edge); break;
    case 'bounce':
      ctx.fillStyle = stone.face;
      ctx.fillRect(-s * 0.85, -s * 0.85, s * 1.7, s * 0.26);
      bar(ctx, -s * 0.7, s * 0.6, -s * 0.05, -s * 0.5, w, water.edge);
      arrow(ctx, -s * 0.05, -s * 0.5, s * 0.6, s * 0.5, w, water.edge);
      dropShape(ctx, -s * 0.7, s * 0.55, s * 0.2, water);
      break;
    case 'pierce': dot(ctx, 0, 0, s * 0.42, mud.face); arrow(ctx, -s * 0.85, 0, s * 0.85, 0, w * 1.2, water.face); break;
    case 'big': dropShape(ctx, 0, s * 0.1, s * 0.62, water); break;
    case 'pump': dropShape(ctx, s * 0.25, 0, s * 0.4, water); for (const dy of [-0.35, 0, 0.35]) bar(ctx, -s * 0.8, dy * s + s * 0.1, -s * 0.35, dy * s + s * 0.1, w, water.edge); break;
    case 'reach': dropShape(ctx, 0, -s * 0.4, s * 0.3, water); bar(ctx, 0, s * 0.1, 0, s * 0.85, w * 1.3, water.light); bar(ctx, -s * 0.3, s * 0.3, -s * 0.3, s * 0.8, w, water.light); bar(ctx, s * 0.3, s * 0.3, s * 0.3, s * 0.8, w, water.light); break;
    case 'bubble': bubbleShape(ctx, 0, 0, s * 0.68, pal); break;
    case 'rainbow':
      pal.rainbow.forEach((c, i) => { ctx.strokeStyle = c; ctx.lineWidth = s * 0.12; ctx.beginPath(); ctx.arc(0, 0, s * (0.82 - i * 0.11), 0, TAU); ctx.stroke(); });
      break;
    case 'puddle': oval(ctx, 0, s * 0.25, s * 0.85, s * 0.4, water.edge); oval(ctx, 0, s * 0.18, s * 0.82, s * 0.38, water.face); oval(ctx, -s * 0.3, s * 0.1, s * 0.22, s * 0.08, water.light); break;
    case 'magnet':
      ctx.strokeStyle = pal.heart.face;
      ctx.lineWidth = s * 0.3;
      ctx.lineCap = 'butt';
      ctx.beginPath();
      ctx.arc(0, -s * 0.1, s * 0.45, Math.PI, 0);
      ctx.lineTo(s * 0.45, s * 0.4);
      ctx.moveTo(-s * 0.45, -s * 0.1);
      ctx.lineTo(-s * 0.45, s * 0.4);
      ctx.stroke();
      ctx.fillStyle = stone.light;
      ctx.fillRect(-s * 0.6, s * 0.4, s * 0.3, s * 0.2);
      ctx.fillRect(s * 0.3, s * 0.4, s * 0.3, s * 0.2);
      dropShape(ctx, 0, s * 0.45, s * 0.16, water);
      break;
    case 'heart': heartShape(ctx, 0, 0, s * 0.62, pal.heart); break;
    case 'shine': ctx.fillStyle = gold.edge; ctx.beginPath(); starPath(ctx, 0, s * 0.08, s * 0.8); ctx.fill(); ctx.fillStyle = gold.face; ctx.beginPath(); starPath(ctx, 0, 0, s * 0.8); ctx.fill(); break;
    case 'sprinkler':
      ctx.fillStyle = stone.face;
      ctx.fillRect(-s * 0.12, s * 0.2, s * 0.24, s * 0.65);
      for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * 0.5; dropShape(ctx, Math.cos(a) * s * 0.6, Math.sin(a) * s * 0.6 + s * 0.15, s * 0.14, water); }
      break;
    case 'cold': for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI; bar(ctx, -Math.cos(a) * s * 0.75, -Math.sin(a) * s * 0.75, Math.cos(a) * s * 0.75, Math.sin(a) * s * 0.75, w * 1.2, water.face); } dot(ctx, 0, 0, s * 0.16, water.light); break;
    case 'foam': for (const [x, y, r] of [[-0.3, 0.2, 0.42], [0.35, 0.25, 0.34], [0.05, -0.35, 0.36]] as const) { dot(ctx, x * s, y * s, r * s, pal.white); bubbleShape(ctx, x * s, y * s, r * s, pal); } break;
    case 'chain':
      dropShape(ctx, -s * 0.55, s * 0.3, s * 0.24, water);
      dropShape(ctx, s * 0.55, s * 0.3, s * 0.24, water);
      ctx.strokeStyle = water.edge;
      ctx.lineWidth = w;
      ctx.setLineDash([w * 1.5, w * 1.5]);
      ctx.beginPath();
      ctx.arc(0, s * 0.2, s * 0.55, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
      ctx.setLineDash([]);
      break;
    case 'step': oval(ctx, -s * 0.3, s * 0.25, s * 0.22, s * 0.4, pal.wood.face, -0.2); oval(ctx, s * 0.3, -s * 0.25, s * 0.22, s * 0.4, pal.wood.face, 0.2); dot(ctx, -s * 0.36, -s * 0.3, s * 0.12, pal.wood.face); dot(ctx, s * 0.36, -s * 0.8, s * 0.12, pal.wood.face); break;
    case 'calm':
      dot(ctx, 0, 0, s * 0.75, stone.face);
      dot(ctx, 0, 0, s * 0.6, pal.white);
      bar(ctx, 0, 0, 0, -s * 0.42, w, pal.inkText);
      bar(ctx, 0, 0, s * 0.3, s * 0.1, w, pal.inkText);
      break;
    case 'tank': canShape(ctx, 0, s * 0.05, s * 0.5, pal); break;
    case 'geyser':
      oval(ctx, 0, s * 0.7, s * 0.6, s * 0.18, water.edge);
      ctx.fillStyle = water.face;
      ctx.beginPath();
      ctx.moveTo(-s * 0.22, s * 0.7);
      ctx.quadraticCurveTo(-s * 0.3, -s * 0.3, -s * 0.55, -s * 0.5);
      ctx.quadraticCurveTo(0, -s * 1.1, s * 0.55, -s * 0.5);
      ctx.quadraticCurveTo(s * 0.3, -s * 0.3, s * 0.22, s * 0.7);
      ctx.fill();
      bar(ctx, 0, s * 0.5, 0, -s * 0.4, w, water.light);
      break;
    case 'cloud':
      for (const [x, y, r] of [[-0.4, -0.25, 0.3], [0, -0.4, 0.4], [0.42, -0.25, 0.3]] as const) dot(ctx, x * s, y * s, r * s, stone.light);
      for (const dx of [-0.35, 0.05, 0.4]) dropShape(ctx, dx * s, s * 0.5, s * 0.14, water);
      break;
    case 'lucky': dropShape(ctx, -s * 0.1, s * 0.15, s * 0.5, water); ctx.fillStyle = gold.face; ctx.beginPath(); starPath(ctx, s * 0.5, -s * 0.45, s * 0.36); ctx.fill(); break;
    case 'towel':
      ctx.fillStyle = pal.white;
      ctx.beginPath();
      ctx.roundRect(-s * 0.6, -s * 0.7, s * 1.2, s * 1.4, s * 0.12);
      ctx.fill();
      ctx.fillStyle = water.face;
      ctx.fillRect(-s * 0.6, -s * 0.4, s * 1.2, s * 0.2);
      ctx.fillRect(-s * 0.6, s * 0.25, s * 1.2, s * 0.2);
      // (white on a white card: its edge says where it ends)
      ctx.strokeStyle = water.edge;
      ctx.lineWidth = s * 0.09;
      ctx.beginPath();
      ctx.roundRect(-s * 0.6, -s * 0.7, s * 1.2, s * 1.4, s * 0.12);
      ctx.stroke();
      break;
    case 'burst': dropShape(ctx, 0, -s * 0.38, s * 0.3, water); dropShape(ctx, 0, s * 0.42, s * 0.3, water); break;
    case 'focus':
      for (const [r, c] of [[0.8, pal.heart.face], [0.56, pal.white], [0.32, pal.heart.face]] as const) dot(ctx, 0, 0, r * s, c);
      dropShape(ctx, 0, 0, s * 0.14, water);
      break;
  }
}
