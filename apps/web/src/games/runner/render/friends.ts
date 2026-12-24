import type { RunnerId } from '../who';
import type { Palette } from './palette';

/**
 * The five friends who run (D-167), drawn flat on the board's canvas in their own colours, seen from above and a
 * little behind as they run up the path: a few round shapes each, no outlines, no shading, the way the cast is drawn
 * everywhere in Poiana (packages/ui/src/characters/cast.tsx). Before the start a friend turns to face the child (its
 * eyes and cheeks show); once the run begins its back is to the child. Each is drawn at the origin, its middle there,
 * `u` pixels to a unit (about half its width); the board places, lifts and stretches it (render/renderer.ts).
 */

/** How a friend stands at one moment of the picture: written in place every frame (nothing is made while drawing). */
export interface FriendPose {
  /** The run's cycle in radians (it follows the distance run, so the legs slow when the run does). */
  phase: number;
  /** 0 standing still, 1 running. */
  run: number;
  /** 0 on the ground, 1 high in the air. */
  air: number;
  /**
   * 0 upright, 1 low in a slide (eased by the board, D-170): from behind a friend in a slide is pressed low and wide
   * under the bough, its head tucked down into its shoulders and its feet set wide, Țup's ears laid back along it.
   */
  duck: number;
  /** Facing the child (before the start), and the moment of its wave (radians; 0 none). */
  face: boolean;
  wave: number;
  /** After a run ends: dazed (crosses for eyes), or glad (both arms up, a smile). */
  dizzy: boolean;
  glad: boolean;
  /** The eyes are shut for a moment. */
  blink: boolean;
}

const TAU = Math.PI * 2;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

function oval(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, turn = 0) {
  ctx.moveTo(x + rx * Math.cos(turn), y + rx * Math.sin(turn));
  ctx.ellipse(x, y, rx, ry, turn, 0, TAU);
}
function dot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.moveTo(x + r, y);
  ctx.arc(x, y, r, 0, TAU);
}

/**
 * The feet and arms the three friends on two legs share: from behind, the feet step in turn under the body and the
 * arms swing at its sides; in the air the arms go up and the feet tuck in; in a slide the arms go out for balance.
 */
function limbs(ctx: CanvasRenderingContext2D, u: number, p: FriendPose, color: string, o: Limbs) {
  const swing = Math.sin(p.phase) * p.run * (1 - p.air) * (1 - p.duck);
  const [fx, fy, frx, fry] = o.foot;
  const [ax, ay, arx, ary] = o.arm;
  ctx.fillStyle = color;
  ctx.beginPath();
  // in the air the feet tuck in; in a slide they are set wide, the knees bent
  const tuck = p.air * 0.12 + p.duck * 0.08;
  const wide = fx * (1 + 0.3 * p.duck);
  oval(ctx, -wide * u, (fy - tuck + swing * 0.22) * u, frx * u, fry * u * (1 - 0.25 * Math.max(0, swing)));
  oval(ctx, wide * u, (fy - tuck - swing * 0.22) * u, frx * u, fry * u * (1 - 0.25 * Math.max(0, -swing)));
  for (const side of SIDES) {
    // the right arm waves before the start, both at the finish
    if ((side > 0 || p.glad) && p.wave) {
      oval(ctx, side * (ax + 0.12) * u, (ay - 0.95) * u, arx * u, ary * u * 1.1, side * (0.35 + Math.sin(p.wave) * 0.35));
      continue;
    }
    // up in the air; out to the sides for balance in a slide, held low and level
    const up = p.air;
    const out = p.duck;
    const x = side * (ax + 0.18 * up + 0.2 * out) * u;
    const y = (ay - 0.85 * up + 0.12 * out - side * swing * 0.2) * u;
    oval(ctx, x, y, arx * u, ary * u, side * (0.5 * up + 1.3 * out));
  }
  ctx.fill();
}
const SIDES = [-1, 1] as const;

/** Where a friend's feet and arms are and how big (across, down, and the two radii, in units): made once, not per frame. */
interface Limbs { foot: readonly [number, number, number, number]; arm: readonly [number, number, number, number] }
const TUP_LIMBS: Limbs = { foot: [0.4, 0.93, 0.26, 0.17], arm: [0.92, 0.18, 0.18, 0.26] };
const BEAR_LIMBS: Limbs = { foot: [0.42, 0.93, 0.27, 0.17], arm: [0.98, 0.2, 0.2, 0.28] };
const FROG_LIMBS: Limbs = { foot: [0.58, 0.88, 0.34, 0.17], arm: [1.06, 0.3, 0.18, 0.24] };

/** The eyes: two rounds; shut for a blink or in gladness; crosses when dazed. */
function eyes(ctx: CanvasRenderingContext2D, u: number, x: number, y: number, r: number, ink: string, p: FriendPose) {
  ctx.fillStyle = ctx.strokeStyle = ink;
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(1, r * u * 0.6);
  ctx.beginPath();
  for (const side of SIDES) {
    const ex = side * x * u; const ey = y * u; const q = r * u;
    if (p.dizzy) { ctx.moveTo(ex - q, ey - q); ctx.lineTo(ex + q, ey + q); ctx.moveTo(ex + q, ey - q); ctx.lineTo(ex - q, ey + q); }
    else if (p.glad) { ctx.moveTo(ex - q * 1.2, ey + q * 0.4); ctx.quadraticCurveTo(ex, ey - q * 1.3, ex + q * 1.2, ey + q * 0.4); }
    else if (p.blink) { ctx.moveTo(ex - q, ey); ctx.lineTo(ex + q, ey); }
    else dot(ctx, ex, ey, q);
  }
  if (p.dizzy || p.glad || p.blink) ctx.stroke(); else ctx.fill();
}
/** A smile under the nose at (0, y), wide open when glad. */
function smile(ctx: CanvasRenderingContext2D, u: number, y: number, p: FriendPose, pal: Palette) {
  if (p.dizzy) return;
  const w = 0.17 * u;
  if (p.glad) {
    ctx.fillStyle = pal.cast.ink;
    ctx.beginPath(); ctx.moveTo(-w, y * u); ctx.quadraticCurveTo(0, (y + 0.42) * u, w, y * u); ctx.closePath(); ctx.fill();
    return;
  }
  ctx.strokeStyle = pal.cast.ink; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(1, 0.055 * u);
  ctx.beginPath(); ctx.moveTo(-w * 0.8, y * u); ctx.quadraticCurveTo(0, (y + 0.17) * u, w * 0.8, y * u); ctx.stroke();
}
function cheeks(ctx: CanvasRenderingContext2D, u: number, x: number, y: number, r: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath(); oval(ctx, -x * u, y * u, r * u, r * u * 0.7); oval(ctx, x * u, y * u, r * u, r * u * 0.7); ctx.fill();
}

/**
 * Țup's long ears: up and swaying in a run, thrown back in the air; in a slide they fold down and lie back along him,
 * their tips towards the child (drawn over his back from half way down, D-170).
 */
function tupEars(ctx: CanvasRenderingContext2D, u: number, p: FriendPose, color: string) {
  const d = p.duck;
  const sway = Math.sin(p.phase) * p.run * 0.08 * (1 - d);
  const spread = 0.14 + 0.25 * p.air;
  const x = mix(0.36, 0.24, d);
  const y = mix(-1.42, -0.5, d);
  const rx = mix(0.21, 0.17, d);
  const ry = mix(0.6, 0.46, d);
  ctx.fillStyle = color;
  ctx.beginPath();
  oval(ctx, -x * u, y * u, rx * u, ry * u, mix(-spread + sway, 0.26, d));
  oval(ctx, x * u, y * u, rx * u, ry * u, mix(spread + sway, -0.26, d));
  ctx.fill();
}

function tup(ctx: CanvasRenderingContext2D, u: number, p: FriendPose, pal: Palette) {
  const c = pal.cast;
  limbs(ctx, u, p, c.furShade, TUP_LIMBS);
  const laid = p.duck >= 0.5;
  if (!laid) tupEars(ctx, u, p, c.furShade);
  if (p.face) {
    const spread = 0.14 + 0.25 * p.air;
    ctx.fillStyle = c.earPink;
    ctx.beginPath();
    oval(ctx, -0.36 * u, -1.38 * u, 0.09 * u, 0.6 * 0.72 * u, -spread);
    oval(ctx, 0.36 * u, -1.38 * u, 0.09 * u, 0.6 * 0.72 * u, spread);
    ctx.fill();
  }
  // in a slide his head tucks down: the top of him comes lower and rounder
  const top = -1.02 + 0.24 * p.duck;
  // (his far side a step darker, so his round back reads against the pale sand)
  ctx.fillStyle = c.furShade;
  ctx.beginPath(); ctx.roundRect(-0.87 * u, top * u, 1.76 * u, (0.97 - top) * u, 0.86 * u); ctx.fill();
  ctx.fillStyle = c.fur;
  ctx.beginPath(); ctx.roundRect(-0.85 * u, top * u, 1.64 * u, (0.87 - top) * u, 0.82 * u); ctx.fill();
  if (laid) tupEars(ctx, u, p, c.furShade);
  if (p.face) {
    ctx.fillStyle = c.furLight;
    ctx.beginPath(); oval(ctx, 0, 0.5 * u, 0.48 * u, 0.36 * u); ctx.fill();
    eyes(ctx, u, 0.3, -0.25, 0.1, c.ink, p);
    cheeks(ctx, u, 0.56, 0.05, 0.13, c.earPink);
    ctx.fillStyle = c.nose;
    ctx.beginPath(); ctx.moveTo(-0.09 * u, -0.06 * u); ctx.lineTo(0.09 * u, -0.06 * u); ctx.lineTo(0, 0.04 * u); ctx.closePath(); ctx.fill();
    smile(ctx, u, 0.1, p, pal);
  } else {
    // the white tail
    ctx.fillStyle = c.furLight;
    ctx.beginPath(); dot(ctx, 0, 0.5 * u, 0.25 * u); ctx.fill();
  }
}

function martinel(ctx: CanvasRenderingContext2D, u: number, p: FriendPose, pal: Palette) {
  const c = pal.cast;
  limbs(ctx, u, p, c.bearShade, BEAR_LIMBS);
  // the round ears; in a slide his head tucks down between his shoulders and the ears go with it
  const d = p.duck;
  const ex = 0.66 + 0.08 * d;
  const ey = -0.84 + 0.26 * d;
  ctx.fillStyle = c.bearShade;
  ctx.beginPath(); dot(ctx, -ex * u, ey * u, 0.33 * u); dot(ctx, ex * u, ey * u, 0.33 * u); ctx.fill();
  const top = -1.0 + 0.24 * d;
  ctx.fillStyle = c.bear;
  ctx.beginPath(); ctx.roundRect(-0.95 * u, top * u, 1.9 * u, (0.95 - top) * u, 0.92 * u); ctx.fill();
  // his beads, strung all the way round, so they show from behind too
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = c.beads[i]!;
    ctx.beginPath(); dot(ctx, (i - 2) * 0.3 * u, (0.3 + Math.abs(i - 2) * -0.05) * u, 0.12 * u); ctx.fill();
  }
  if (p.face) {
    ctx.fillStyle = c.bearLight;
    ctx.beginPath(); oval(ctx, 0, -0.08 * u, 0.36 * u, 0.27 * u); ctx.fill();
    ctx.fillStyle = c.ink;
    ctx.beginPath(); oval(ctx, 0, -0.2 * u, 0.13 * u, 0.09 * u); ctx.fill();
    smile(ctx, u, -0.05, p, pal);
    eyes(ctx, u, 0.4, -0.42, 0.1, c.ink, p);
  } else {
    ctx.fillStyle = c.bearShade;
    ctx.beginPath(); dot(ctx, 0, 0.66 * u, 0.17 * u); ctx.fill();
  }
}

function oac(ctx: CanvasRenderingContext2D, u: number, p: FriendPose, pal: Palette) {
  const c = pal.cast;
  limbs(ctx, u, p, c.frogShade, FROG_LIMBS);
  // in a slide he crouches flat as a frog does: his eyes sink into his head and go a little apart
  const d = p.duck;
  const ex = 0.55 + 0.08 * d;
  const ey = -0.78 + 0.22 * d;
  const top = -0.72 + 0.14 * d;
  ctx.fillStyle = c.frog;
  ctx.beginPath();
  ctx.roundRect(-1.05 * u, top * u, 2.1 * u, (0.9 - top) * u, 0.78 * u);
  // the big eyes stand up on top of the head, and show from behind as well
  dot(ctx, -ex * u, ey * u, 0.38 * u);
  dot(ctx, ex * u, ey * u, 0.38 * u);
  ctx.fill();
  ctx.fillStyle = c.white;
  ctx.beginPath(); dot(ctx, -ex * u, (ey - 0.04) * u, 0.25 * u); dot(ctx, ex * u, (ey - 0.04) * u, 0.25 * u); ctx.fill();
  // the pupils look up the path while running, at the child before the start
  const look = ey + (p.face ? 0.02 : -0.12);
  eyes(ctx, u, ex, look, 0.12, c.ink, p);
  if (p.face) {
    ctx.fillStyle = c.frogLight;
    ctx.beginPath(); oval(ctx, 0, 0.45 * u, 0.6 * u, 0.3 * u); ctx.fill();
    cheeks(ctx, u, 0.72, 0.05, 0.14, c.cat);
    ctx.strokeStyle = c.ink;
    ctx.lineWidth = Math.max(1, 0.07 * u);
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-0.28 * u, -0.02 * u); ctx.quadraticCurveTo(0, 0.18 * u, 0.28 * u, -0.02 * u); ctx.stroke();
  } else {
    ctx.fillStyle = c.frogShade;
    ctx.beginPath(); oval(ctx, 0, 0.35 * u, 0.4 * u, 0.1 * u); ctx.fill();
  }
}

/** Ilinca's segments behind her head, nearest the child last: [y, r, light]. */
const SEGMENTS = [[-0.28, 0.52, true], [0.3, 0.44, false], [0.78, 0.35, true], [1.13, 0.26, false]] as const;
const PETALS = [0, 1, 2, 3, 4].map((i) => [Math.sin((i / 5) * TAU), -Math.cos((i / 5) * TAU)] as const);

function ilinca(ctx: CanvasRenderingContext2D, u: number, p: FriendPose, pal: Palette) {
  const c = pal.cast;
  // a ripple runs from side to side down her body as she goes; in the air she arches; in a slide she lies flat, her
  // head tucked down to her body and her antennae laid back
  const head = -1.0 + 0.3 * p.duck;
  // the antennae with their yellow tips
  ctx.strokeStyle = c.catShade;
  ctx.lineWidth = Math.max(1.2, 0.08 * u);
  ctx.lineCap = 'round';
  const lean = 0.25 + 0.4 * p.duck;
  ctx.beginPath();
  ctx.moveTo(-0.2 * u, (head - 0.45) * u); ctx.lineTo((-0.42 - lean) * u, (head - 1.0 + 0.3 * p.duck) * u);
  ctx.moveTo(0.2 * u, (head - 0.45) * u); ctx.lineTo((0.42 + lean) * u, (head - 1.0 + 0.3 * p.duck) * u);
  ctx.stroke();
  ctx.fillStyle = c.yellow;
  ctx.beginPath(); dot(ctx, (-0.42 - lean) * u, (head - 1.0 + 0.3 * p.duck) * u, 0.13 * u); dot(ctx, (0.42 + lean) * u, (head - 1.0 + 0.3 * p.duck) * u, 0.13 * u); ctx.fill();
  ctx.fillStyle = c.cat;
  ctx.beginPath(); dot(ctx, 0, head * u, 0.62 * u); ctx.fill();
  // her flower on the side of her head
  ctx.fillStyle = c.pink;
  ctx.beginPath();
  for (const [px, py] of PETALS) dot(ctx, (-0.5 + px * 0.13) * u, (head - 0.38 + py * 0.13) * u, 0.1 * u);
  ctx.fill();
  ctx.fillStyle = c.yellow;
  ctx.beginPath(); dot(ctx, -0.5 * u, (head - 0.38) * u, 0.08 * u); ctx.fill();
  if (p.face) {
    eyes(ctx, u, 0.24, head - 0.05, 0.1, c.ink, p);
    cheeks(ctx, u, 0.44, head + 0.2, 0.12, c.yellow);
    smile(ctx, u, head + 0.16, p, pal);
  }
  for (let i = 0; i < SEGMENTS.length; i++) {
    const [y0, r, light] = SEGMENTS[i]!;
    const x = Math.sin(p.phase - (i + 1) * 0.9) * 0.14 * p.run * (1 - p.duck) * u;
    // (in a slide her segments draw together towards her tail, which stays where it is)
    const y = (y0 + (1.13 - y0) * 0.22 * p.duck) * u;
    // her little feet show at her sides
    ctx.fillStyle = c.catShade;
    ctx.beginPath(); oval(ctx, x - r * 0.95 * u, y, 0.1 * u, 0.13 * u); oval(ctx, x + r * 0.95 * u, y, 0.1 * u, 0.13 * u); ctx.fill();
    ctx.fillStyle = light ? c.catLight : c.cat;
    ctx.beginPath(); dot(ctx, x, y, r * u); ctx.fill();
  }
}

function nori(ctx: CanvasRenderingContext2D, u: number, p: FriendPose, pal: Palette) {
  const c = pal.cast;
  // a cloud does not run: he floats, his puffs a darker blue underneath (the slab's lip)
  for (let k = 0; k < 2; k++) {
    const dy = k ? 0 : 0.12 * u;
    ctx.fillStyle = k ? c.nori : c.noriShade;
    ctx.beginPath();
    ctx.roundRect(-1.0 * u, -0.2 * u + dy, 2.0 * u, 0.95 * u, 0.47 * u);
    dot(ctx, -0.52 * u, -0.12 * u + dy, 0.45 * u);
    dot(ctx, 0.06 * u, -0.42 * u + dy, 0.6 * u);
    dot(ctx, 0.6 * u, -0.08 * u + dy, 0.42 * u);
    ctx.fill();
  }
  if (p.face) {
    eyes(ctx, u, 0.3, 0.12, 0.1, c.ink, p);
    cheeks(ctx, u, 0.56, 0.36, 0.13, c.pink);
    smile(ctx, u, 0.28, p, pal);
  }
  // his beanie: a dome, a band and a pompom
  ctx.save();
  // in a slide he squashes down and his beanie is pressed on, tipped back
  ctx.translate(0.08 * u, (-0.86 + 0.16 * p.duck) * u);
  ctx.rotate(-0.12 + 0.22 * p.duck);
  ctx.fillStyle = c.pom;
  ctx.beginPath(); dot(ctx, 0, -0.48 * u, 0.15 * u); ctx.fill();
  ctx.fillStyle = c.hat;
  ctx.beginPath(); ctx.arc(0, 0.08 * u, 0.46 * u, Math.PI, 0); ctx.fill();
  ctx.fillStyle = c.hatBand;
  ctx.beginPath(); ctx.roundRect(-0.52 * u, -0.02 * u, 1.04 * u, 0.2 * u, 0.1 * u); ctx.fill();
  ctx.restore();
}

const DRAW: Record<RunnerId, (ctx: CanvasRenderingContext2D, u: number, p: FriendPose, pal: Palette) => void> = { tup, martinel, oac, ilinca, nori };

/** Draws a friend at the origin. */
export const drawFriend = (ctx: CanvasRenderingContext2D, who: RunnerId, u: number, p: FriendPose, pal: Palette) => DRAW[who](ctx, u, p, pal);

/** How far below its middle a friend's feet are, in units (where its shadow lies), and whether it floats. */
export const FEET: Record<RunnerId, number> = { tup: 0.95, martinel: 0.95, oac: 0.92, ilinca: 1.3, nori: 0.8 };
