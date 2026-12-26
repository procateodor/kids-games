import { TAU, noise } from '../../kit/canvas';
import type { Place } from '../../kit/place';
import type { VehicleKind } from '../engine/types';
import type { Paint, Palette } from './palette';

/**
 * The road and what drives on it, seen from above in the road's own frame: x runs forward (up the screen) and y across
 * (to the screen's right). The light comes from the screen's top left, so shadows fall to −x, +y. All flat shapes. Every
 * car fills the same box and every truck the same longer one, whatever it carries: what is seen is what is hit.
 */

type G = CanvasRenderingContext2D;
const dot = (g: G, x: number, y: number, r: number) => { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); };
/** A box from (x, y), `r` round: on the current path. */
const rr = (g: G, x: number, y: number, w: number, h: number, r: number) => g.roundRect(x, y, w, h, r);

/** Where the road lies: from `u0` to `u1` along it on the canvas, from `top` across, its lanes `lane` wide; `zero` is the road's own start. */
export interface Road { u0: number; u1: number; top: number; lane: number; lanes: number; zero: number; cell: number }

/** The road's surface by place: mended patches in the country, drain covers and arrows in the town, the wheels' two darker tracks and joints on the motorway. */
export function drawSurface(ctx: G, pal: Palette, r: Road, place: Place) {
  const { u0, u1, top, lane, lanes, zero, cell } = r;
  const first = (step: number) => Math.floor((u0 - zero) / (step * cell)) - 1;
  const at = (k: number, step: number, more = 0) => zero + (k * step + more) * cell;
  ctx.fillStyle = pal.roadWorn;
  ctx.beginPath();
  if (place === 3) {
    for (let l = 0; l < lanes; l++) for (let side = -1; side <= 1; side += 2) ctx.rect(u0 - cell, top + (l + 0.5 + side * 0.2) * lane - cell * 0.09, u1 - u0 + cell * 2, cell * 0.18);
    for (let k = first(7); at(k, 7) < u1 + cell; k++) ctx.rect(at(k, 7), top, Math.max(1.5, cell * 0.07), lane * lanes);
    ctx.fill();
    return;
  }
  for (let k = first(4.7); at(k, 4.7) < u1 + cell * 2; k++) {
    if (noise(k * 7 + 90) < (place === 2 ? 0.55 : 0.3)) continue;
    const l = Math.floor(noise(k * 7 + 92) * lanes);
    rr(ctx, at(k, 4.7, noise(k * 7 + 91) * 2), top + (l + 0.1 + noise(k * 7 + 95) * 0.2) * lane, cell * (0.7 + noise(k * 7 + 93) * 0.8), lane * (0.4 + noise(k * 7 + 94) * 0.28), cell * 0.08);
  }
  ctx.fill();
  if (place === 1) return;
  // drain covers, each a round with its bars
  for (let k = first(8.3); at(k, 8.3) < u1 + cell; k++) {
    const x = at(k, 8.3, 2); const y = top + (Math.floor(noise(k * 5 + 40) * lanes) + 0.74) * lane; const d = cell * 0.17;
    ctx.fillStyle = pal.cover;
    ctx.beginPath(); ctx.arc(x, y, d, 0, TAU); ctx.fill();
    ctx.fillStyle = pal.roads[2];
    ctx.beginPath(); for (let i = -1; i <= 1; i++) rr(ctx, x + i * d * 0.5 - d * 0.1, y - d * 0.55, d * 0.2, d * 1.1, d * 0.1); ctx.fill();
  }
  // arrows that show the way, a row of them now and then
  ctx.fillStyle = pal.mark;
  ctx.globalAlpha = 0.6;
  ctx.beginPath();
  for (let k = first(13); at(k, 13) < u1 + cell; k++) for (let l = 0; l < lanes; l++) {
    const x = at(k, 13, 6); const y = top + (l + 0.5) * lane; const u = cell * 0.15;
    ctx.moveTo(x + u * 2.6, y); ctx.lineTo(x + u * 0.7, y - u); ctx.lineTo(x + u * 0.7, y - u * 0.34); ctx.lineTo(x - u * 2.2, y - u * 0.34); ctx.lineTo(x - u * 2.2, y + u * 0.34); ctx.lineTo(x + u * 0.7, y + u * 0.34); ctx.lineTo(x + u * 0.7, y + u); ctx.closePath();
  }
  ctx.fill();
  ctx.globalAlpha = 1;
}

/* ---------- the traffic ---------- */

/** The flat shadow of a thing `L` long and `W` wide, and its wheels showing at the sides, at each of `at` along it. */
function under(ctx: G, L: number, W: number, pal: Palette, at: readonly number[], len: number) {
  ctx.fillStyle = pal.roadShade;
  ctx.beginPath(); rr(ctx, -L / 2 - W * 0.12, -W / 2 + W * 0.14, L, W, W * 0.3); ctx.fill();
  ctx.fillStyle = pal.wheel;
  ctx.beginPath();
  for (const fx of at) for (let side = -1; side <= 1; side += 2) rr(ctx, fx * L - len / 2, side * W * 0.5 - W * 0.09, len, W * 0.18, W * 0.06);
  ctx.fill();
}
/** Lamps at the nose (`x`), lights at the tail (`tail`). */
function lamps(ctx: G, L: number, W: number, pal: Palette, x = L * 0.5, tail = -L * 0.5) {
  ctx.fillStyle = pal.lamp;
  ctx.beginPath(); for (let side = -1; side <= 1; side += 2) rr(ctx, x - W * 0.17, side * W * 0.32 - W * 0.1, W * 0.12, W * 0.2, W * 0.05); ctx.fill();
  ctx.fillStyle = pal.tail;
  ctx.beginPath(); for (let side = -1; side <= 1; side += 2) rr(ctx, tail + W * 0.04, side * W * 0.33 - W * 0.09, W * 0.08, W * 0.18, W * 0.035); ctx.fill();
}
/** A body in its paint, a darker step showing along its far side and tail. */
function body(ctx: G, L: number, W: number, paint: Paint, nose: number, tail: number) {
  ctx.fillStyle = paint.shade;
  ctx.beginPath(); ctx.roundRect(-L / 2, -W / 2, L, W, [W * tail, W * nose, W * nose, W * tail]); ctx.fill();
  ctx.fillStyle = paint.body;
  ctx.beginPath(); ctx.roundRect(-L / 2 + W * 0.06, -W / 2, L - W * 0.06, W * 0.92, [W * tail, W * nose, W * nose, W * tail]); ctx.fill();
}
/** The windscreen (wider at the bonnet) from `x` forward, and the pale streak of light on it. */
function screen(ctx: G, x: number, len: number, W: number, pal: Palette) {
  ctx.fillStyle = pal.glass;
  ctx.beginPath(); ctx.moveTo(x, -W * 0.33); ctx.quadraticCurveTo(x + len * 0.7, -W * 0.42, x + len, -W * 0.36); ctx.quadraticCurveTo(x + len * 1.25, 0, x + len, W * 0.36); ctx.quadraticCurveTo(x + len * 0.7, W * 0.42, x, W * 0.33); ctx.closePath(); ctx.fill();
  ctx.fillStyle = pal.glassLight;
  ctx.beginPath(); ctx.moveTo(x + len * 0.25, -W * 0.27); ctx.lineTo(x + len * 0.95, -W * 0.27); ctx.lineTo(x + len * 1.05, -W * 0.13); ctx.lineTo(x + len * 0.25, -W * 0.15); ctx.closePath(); ctx.fill();
}
/** Which of the four of its kind a vehicle is: the same as long as it is on the road. */
const which = (id: number) => Math.floor(noise(id * 13 + 5) * 4);

function drawCar(ctx: G, L: number, W: number, paint: Paint, pal: Palette, kind: number) {
  under(ctx, L, W, pal, [-0.28, 0.28], L * 0.19);
  if (kind === 3) {
    // a delivery van: one long ribbed roof, a short bonnet
    body(ctx, L, W, paint, 0.3, 0.12);
    screen(ctx, L * 0.2, L * 0.12, W, pal);
    ctx.fillStyle = paint.roof;
    ctx.beginPath(); rr(ctx, -L * 0.44, -W * 0.4, L * 0.64, W * 0.8, W * 0.1); ctx.fill();
    ctx.fillStyle = paint.pale;
    ctx.beginPath(); for (let i = 0; i < 4; i++) rr(ctx, -L * (0.38 - i * 0.15), -W * 0.32, L * 0.03, W * 0.64, L * 0.015); ctx.fill();
    lamps(ctx, L, W, pal);
    return;
  }
  body(ctx, L, W, paint, 0.36, 0.3);
  // two creases on the bonnet
  ctx.strokeStyle = paint.shade; ctx.lineWidth = Math.max(1, W * 0.035); ctx.lineCap = 'round';
  ctx.beginPath(); for (let side = -1; side <= 1; side += 2) { ctx.moveTo(L * 0.27, side * W * 0.24); ctx.lineTo(L * 0.41, side * W * 0.18); } ctx.stroke();
  if (kind === 2) {
    // a pickup: its cab, and an open bed with crates of apples, oranges and greens
    screen(ctx, L * 0.06, L * 0.13, W, pal);
    ctx.fillStyle = paint.roof;
    ctx.beginPath(); rr(ctx, -L * 0.12, -W * 0.36, L * 0.2, W * 0.72, W * 0.12); ctx.fill();
    ctx.fillStyle = pal.glass;
    ctx.beginPath(); rr(ctx, -L * 0.155, -W * 0.32, L * 0.04, W * 0.64, W * 0.04); ctx.fill();
    ctx.fillStyle = paint.shade;
    ctx.beginPath(); rr(ctx, -L * 0.45, -W * 0.4, L * 0.27, W * 0.8, W * 0.08); ctx.fill();
    for (let i = 0; i < 2; i++) {
      const y = -W * 0.35 + i * W * 0.365;
      ctx.fillStyle = pal.wood; ctx.beginPath(); rr(ctx, -L * 0.42, y, L * 0.21, W * 0.335, W * 0.04); ctx.fill();
      ctx.fillStyle = i ? pal.leaf : pal.fruit; ctx.beginPath(); for (let k = 0; k < 6; k++) dot(ctx, -L * (0.375 - Math.floor(k / 2) * 0.055), y + W * (0.1 + (k % 2) * 0.135), W * 0.066); ctx.fill();
    }
    lamps(ctx, L, W, pal);
    return;
  }
  // a car: the glass all round the cabin and the roof on it
  screen(ctx, L * 0.05, L * 0.14, W, pal);
  ctx.fillStyle = pal.glass;
  ctx.beginPath(); rr(ctx, -L * 0.33, -W * 0.38, L * 0.42, W * 0.76, W * 0.2); ctx.fill();
  ctx.fillStyle = paint.body;
  ctx.beginPath(); for (let side = -1; side <= 1; side += 2) rr(ctx, -L * 0.12, side * W * 0.35 - W * 0.05, L * 0.035, W * 0.1, 0); ctx.fill();
  ctx.fillStyle = paint.roof;
  ctx.beginPath(); rr(ctx, -L * 0.23, -W * 0.31, L * 0.3, W * 0.62, W * 0.15); ctx.fill();
  if (kind === 1) {
    // off on holiday: a rack with two cases on the roof
    ctx.fillStyle = pal.wheel;
    ctx.beginPath(); for (let i = 0; i < 2; i++) rr(ctx, -L * (0.19 - i * 0.17), -W * 0.35, L * 0.03, W * 0.7, L * 0.015); ctx.fill();
    ctx.fillStyle = pal.wood; ctx.beginPath(); rr(ctx, -L * 0.2, -W * 0.25, L * 0.23, W * 0.26, W * 0.06); ctx.fill();
    ctx.fillStyle = pal.caseTwo; ctx.beginPath(); rr(ctx, -L * 0.18, W * 0.05, L * 0.19, W * 0.19, W * 0.05); ctx.fill();
    ctx.fillStyle = pal.lamp; ctx.beginPath(); rr(ctx, -L * 0.14, -W * 0.25, L * 0.022, W * 0.26, 0); rr(ctx, -L * 0.05, -W * 0.25, L * 0.022, W * 0.26, 0); ctx.fill();
  } else {
    ctx.fillStyle = paint.pale;
    ctx.beginPath(); rr(ctx, -L * 0.15, -W * 0.18, L * 0.12, W * 0.36, W * 0.07); ctx.fill();
  }
  lamps(ctx, L, W, pal);
}

function drawTruck(ctx: G, L: number, W: number, paint: Paint, pal: Palette, kind: number) {
  const cab = W * 0.92;
  const a = -L / 2; const len = L - cab - W * 0.08;
  under(ctx, L, W, pal, [-0.37, -0.25, 0.34], W * 0.28);
  // the frame that joins the load to the cab
  ctx.fillStyle = pal.wheel;
  ctx.beginPath(); rr(ctx, a + W * 0.1, -W * 0.2, len + W * 0.3, W * 0.4, W * 0.04); ctx.fill();
  if (kind === 1) {
    // a tanker: a long round tank, light along it, three bands and two lids
    ctx.fillStyle = pal.steelDark; ctx.beginPath(); rr(ctx, a, -W * 0.5, len, W, W * 0.42); ctx.fill();
    ctx.fillStyle = pal.steel; ctx.beginPath(); rr(ctx, a + W * 0.04, -W * 0.48, len - W * 0.08, W * 0.78, W * 0.38); ctx.fill();
    ctx.fillStyle = pal.steelLight; ctx.beginPath(); rr(ctx, a + W * 0.25, -W * 0.33, len - W * 0.5, W * 0.18, W * 0.09); ctx.fill();
    ctx.fillStyle = paint.body; ctx.beginPath(); for (let i = 0; i < 3; i++) ctx.rect(a + len * (0.24 + i * 0.24), -W * 0.5, W * 0.09, W); ctx.fill();
    ctx.fillStyle = pal.steelDark; ctx.beginPath(); dot(ctx, a + len * 0.41, 0, W * 0.13); dot(ctx, a + len * 0.65, 0, W * 0.13); ctx.fill();
    ctx.fillStyle = pal.steelLight; ctx.beginPath(); dot(ctx, a + len * 0.415, -W * 0.02, W * 0.08); dot(ctx, a + len * 0.655, -W * 0.02, W * 0.08); ctx.fill();
  } else if (kind === 2) {
    // logs, with the stakes and the straps that hold them
    ctx.fillStyle = pal.wheel; ctx.beginPath(); rr(ctx, a, -W / 2, len, W, W * 0.06); ctx.fill();
    for (let i = 0; i < 4; i++) {
      const y = -W * 0.45 + i * W * 0.228; const x = a + W * (0.05 + noise(i + 3) * 0.12); const l = len - W * 0.24;
      ctx.fillStyle = pal.bark; ctx.beginPath(); rr(ctx, x, y, l, W * 0.215, W * 0.1); ctx.fill();
      ctx.fillStyle = pal.barkLight; ctx.beginPath(); rr(ctx, x + W * 0.18, y + W * 0.04, l - W * 0.32, W * 0.05, W * 0.025); ctx.fill();
      ctx.beginPath(); ctx.ellipse(x + W * 0.05, y + W * 0.107, W * 0.05, W * 0.1, 0, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = paint.body; ctx.beginPath(); for (let i = 0; i < 2; i++) ctx.rect(a + len * (0.28 + i * 0.4), -W * 0.5, W * 0.1, W); ctx.fill();
  } else if (kind === 3) {
    // an open tipper full of cabbages (nothing it carries is the colour of a carrot, which is what is gathered)
    ctx.fillStyle = paint.shade; ctx.beginPath(); rr(ctx, a, -W / 2, len, W, W * 0.1); ctx.fill();
    ctx.fillStyle = paint.body; ctx.beginPath(); rr(ctx, a + W * 0.03, -W / 2, len - W * 0.03, W * 0.94, W * 0.1); ctx.fill();
    ctx.fillStyle = pal.bark; ctx.beginPath(); rr(ctx, a + W * 0.12, -W * 0.39, len - W * 0.22, W * 0.76, W * 0.06); ctx.fill();
    const n = 5; const step = (len - W * 0.52) / (n - 1);
    for (let pass = 0; pass < 3; pass++) {
      ctx.fillStyle = pass === 0 ? pal.town.tree : pass === 1 ? pal.town.treeLight : pal.steelLight;
      ctx.beginPath();
      for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) {
        if (j === 2 && i % 2) continue;
        const x = a + W * 0.27 + i * step; const y = i % 2 ? (j - 0.5) * W * 0.32 : (j - 1) * W * 0.245; const q = W * 0.15;
        if (pass === 2) dot(ctx, x, y, q * 0.24); else dot(ctx, x + pass * q * 0.1, y - pass * q * 0.12, q * (pass ? 0.8 : 1));
      }
      ctx.fill();
    }
  } else {
    // a box: its roof in the paint's palest step, ribs across it, two bands along it
    ctx.fillStyle = paint.roof; ctx.beginPath(); rr(ctx, a, -W / 2, len, W, W * 0.12); ctx.fill();
    ctx.fillStyle = paint.pale; ctx.beginPath(); rr(ctx, a + W * 0.05, -W * 0.5, len - W * 0.05, W * 0.93, W * 0.12); ctx.fill();
    ctx.fillStyle = paint.roof; ctx.beginPath(); for (let i = 1; i < 6; i++) ctx.rect(a + (len * i) / 6, -W * 0.44, Math.max(1, W * 0.03), W * 0.82); ctx.fill();
    ctx.fillStyle = paint.body; ctx.beginPath(); rr(ctx, a + W * 0.16, -W * 0.31, len - W * 0.32, W * 0.1, W * 0.05); rr(ctx, a + W * 0.16, W * 0.17, len - W * 0.32, W * 0.1, W * 0.05); ctx.fill();
    ctx.fillStyle = pal.tail; ctx.beginPath(); for (let side = -1; side <= 1; side += 2) rr(ctx, a + W * 0.03, side * W * 0.36 - W * 0.07, W * 0.07, W * 0.14, W * 0.03); ctx.fill();
  }
  // the cab: its paint, its big windscreen, the roof with a wind shield and two warning lamps
  const cx = L / 2 - cab;
  ctx.fillStyle = paint.shade; ctx.beginPath(); rr(ctx, cx, -W * 0.48, cab, W * 0.96, W * 0.2); ctx.fill();
  ctx.fillStyle = paint.body; ctx.beginPath(); rr(ctx, cx, -W * 0.48, cab, W * 0.89, W * 0.2); ctx.fill();
  screen(ctx, cx + cab * 0.55, cab * 0.22, W * 1.02, pal);
  ctx.fillStyle = paint.roof; ctx.beginPath(); rr(ctx, cx + cab * 0.1, -W * 0.38, cab * 0.46, W * 0.76, W * 0.12); ctx.fill();
  ctx.fillStyle = paint.pale; ctx.beginPath(); rr(ctx, cx + cab * 0.18, -W * 0.24, cab * 0.16, W * 0.48, W * 0.07); ctx.fill();
  ctx.fillStyle = pal.blink; ctx.beginPath(); for (let side = -1; side <= 1; side += 2) dot(ctx, cx + cab * 0.45, side * W * 0.24, W * 0.055); ctx.fill();
  // its mirrors
  ctx.fillStyle = pal.wheel; ctx.beginPath(); for (let side = -1; side <= 1; side += 2) rr(ctx, L / 2 - cab * 0.28, side * W * 0.5 - W * 0.06, W * 0.08, W * 0.12, W * 0.03); ctx.fill();
  ctx.fillStyle = pal.lamp; ctx.beginPath(); for (let side = -1; side <= 1; side += 2) rr(ctx, L / 2 - W * 0.13, side * W * 0.3 - W * 0.09, W * 0.09, W * 0.18, W * 0.04); ctx.fill();
}

/** One of the traffic, its nose along +x, centred on the origin, `L` long and `W` wide. */
export function drawVehicle(ctx: G, L: number, W: number, paint: Paint, pal: Palette, kind: VehicleKind, id: number) {
  if (kind === 'truck') drawTruck(ctx, L, W * 1.06, paint, pal, which(id)); else drawCar(ctx, L, W, paint, pal, which(id));
}

/** The carrot truck that comes by in a long run: gold and white, its open back heaped with carrots, a string of small flags round it. */
export function drawCarrotTruck(ctx: G, L: number, W: number, pal: Palette, now: number) {
  const cab = W * 0.92;
  const a = -L / 2; const len = L - cab - W * 0.08;
  under(ctx, L, W, pal, [-0.37, -0.25, 0.34], W * 0.28);
  ctx.fillStyle = pal.wheel;
  ctx.beginPath(); rr(ctx, a + W * 0.1, -W * 0.2, len + W * 0.3, W * 0.4, W * 0.04); ctx.fill();
  ctx.fillStyle = pal.goldShade; ctx.beginPath(); rr(ctx, a, -W / 2, len, W, W * 0.1); ctx.fill();
  ctx.fillStyle = pal.gold; ctx.beginPath(); rr(ctx, a + W * 0.03, -W / 2, len - W * 0.03, W * 0.94, W * 0.1); ctx.fill();
  ctx.fillStyle = pal.bark; ctx.beginPath(); rr(ctx, a + W * 0.1, -W * 0.39, len - W * 0.2, W * 0.76, W * 0.06); ctx.fill();
  // the heap: carrots this way and that, each jolting a little
  for (let i = 0; i < 11; i++) {
    const x = a + W * 0.3 + (i % 6) * (len - W * 0.6) / 5.2 + (i > 5 ? W * 0.12 : 0);
    const y = (i > 5 ? 0.17 : -0.17) * W + (noise(i + 9) - 0.5) * W * 0.12;
    ctx.save();
    ctx.translate(x, y + (now ? Math.sin(now / 90 + i * 2) * W * 0.012 : 0)); ctx.rotate((noise(i + 2) - 0.5) * 1.6 + (i % 2) * Math.PI);
    ctx.fillStyle = pal.leaf; ctx.beginPath(); ctx.ellipse(-W * 0.2, 0, W * 0.1, W * 0.07, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = pal.carrotShade; ctx.beginPath(); ctx.moveTo(-W * 0.13, -W * 0.1); ctx.quadraticCurveTo(W * 0.1, -W * 0.1, W * 0.24, W * 0.02); ctx.quadraticCurveTo(W * 0.08, W * 0.14, -W * 0.13, W * 0.11); ctx.closePath(); ctx.fill();
    ctx.fillStyle = pal.carrot; ctx.beginPath(); ctx.moveTo(-W * 0.13, -W * 0.1); ctx.quadraticCurveTo(W * 0.1, -W * 0.1, W * 0.24, W * 0.01); ctx.quadraticCurveTo(W * 0.08, W * 0.08, -W * 0.13, W * 0.06); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  // flags along both sides
  for (let i = 0; i < 6; i++) for (let side = -1; side <= 1; side += 2) {
    const x = a + W * 0.2 + i * (len - W * 0.4) / 5;
    ctx.fillStyle = i % 2 ? pal.white : pal.fruit;
    ctx.beginPath(); ctx.moveTo(x - W * 0.08, side * W * 0.46); ctx.lineTo(x + W * 0.08, side * W * 0.46); ctx.lineTo(x, side * W * 0.62); ctx.closePath(); ctx.fill();
  }
  // the cab, with a carrot on its roof
  const c = L / 2 - cab;
  ctx.fillStyle = pal.goldShade; ctx.beginPath(); ctx.roundRect(c, -W / 2, cab, W, [W * 0.12, W * 0.26, W * 0.26, W * 0.12]); ctx.fill();
  ctx.fillStyle = pal.gold; ctx.beginPath(); ctx.roundRect(c + W * 0.04, -W / 2, cab - W * 0.04, W * 0.93, [W * 0.12, W * 0.26, W * 0.26, W * 0.12]); ctx.fill();
  ctx.fillStyle = pal.glass; ctx.beginPath(); rr(ctx, c + cab * 0.6, -W * 0.38, cab * 0.2, W * 0.76, W * 0.08); ctx.fill();
  ctx.fillStyle = pal.white; ctx.beginPath(); rr(ctx, c + cab * 0.1, -W * 0.34, cab * 0.42, W * 0.68, W * 0.1); ctx.fill();
  lamps(ctx, L, W, pal);
}

/* ---------- the player ---------- */

export interface CarLook { /** The front wheels' turn (radians). */ steer: number; /** The ears' own swing. */ flap: number; dizzy: boolean; glad: boolean }

/** The player's car, `L` long and `W` wide: an open round-nosed car in the player's lime with Țup at the wheel, his ears streaming back. */
export function drawPlayerCar(ctx: G, L: number, W: number, pal: Palette, paint: string, look: Readonly<CarLook>, stripe?: string) {
  ctx.fillStyle = pal.wheel;
  ctx.beginPath(); for (let side = -1; side <= 1; side += 2) rr(ctx, -L * 0.38, side * W * 0.5 - W * 0.1, L * 0.21, W * 0.2, W * 0.07); ctx.fill();
  for (let side = -1; side <= 1; side += 2) {
    ctx.save(); ctx.translate(L * 0.28, side * W * 0.48); ctx.rotate(look.steer);
    ctx.fillStyle = pal.wheel; ctx.beginPath(); rr(ctx, -L * 0.1, -W * 0.1, L * 0.2, W * 0.2, W * 0.07); ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = pal.playerShade;
  ctx.beginPath(); ctx.roundRect(-L / 2, -W / 2, L, W, [W * 0.28, W * 0.42, W * 0.42, W * 0.28]); ctx.fill();
  ctx.fillStyle = paint;
  ctx.beginPath(); ctx.roundRect(-L / 2 + W * 0.06, -W / 2, L - W * 0.06, W * 0.92, [W * 0.26, W * 0.42, W * 0.4, W * 0.26]); ctx.fill();
  // two white stripes over the bonnet and the boot, or one broad band of the child's own colour; light on the near wing
  const band = (w: number, y = 0) => { rr(ctx, L * 0.24 - (stripe ? W * 0.05 : 0), y - (W * w) / 2, L * 0.22, W * w, W * 0.03); rr(ctx, -L * 0.47, y - (W * w) / 2, L * 0.14, W * w, W * 0.03); };
  for (const [ink, w] of stripe ? [[pal.white, 0.42], [stripe, 0.28]] as const : []) { ctx.fillStyle = ink; ctx.beginPath(); band(w); ctx.fill(); }
  if (!stripe) { ctx.fillStyle = pal.white; ctx.beginPath(); for (let side = -1; side <= 1; side += 2) band(0.08, side * W * 0.085); ctx.fill(); }
  ctx.strokeStyle = pal.playerLight; ctx.lineCap = 'round'; ctx.lineWidth = W * 0.06;
  ctx.beginPath(); ctx.moveTo(-L * 0.32, -W * 0.43); ctx.lineTo(L * 0.24, -W * 0.43); ctx.stroke();
  lamps(ctx, L, W, pal);
  // the open cabin: the windscreen's frame before it, a seat behind
  ctx.fillStyle = pal.glass;
  ctx.beginPath(); ctx.roundRect(-L * 0.31, -W * 0.36, L * 0.52, W * 0.72, [W * 0.18, W * 0.3, W * 0.3, W * 0.18]); ctx.fill();
  ctx.fillStyle = pal.glassLight;
  ctx.beginPath(); ctx.moveTo(L * 0.155, -W * 0.25); ctx.quadraticCurveTo(L * 0.195, -W * 0.1, L * 0.19, W * 0.04); ctx.lineTo(L * 0.15, W * 0.04); ctx.quadraticCurveTo(L * 0.155, -W * 0.1, L * 0.12, -W * 0.24); ctx.closePath(); ctx.fill();
  ctx.fillStyle = pal.playerShade;
  ctx.beginPath(); rr(ctx, -L * 0.28, -W * 0.27, L * 0.13, W * 0.54, W * 0.1); ctx.fill();

  // Țup: his head, his nose ahead, his ears back over the boot (up beside his head when he is glad)
  const h = W * 0.215;
  ctx.save();
  if (look.dizzy) ctx.rotate(0.3);
  for (let side = -1; side <= 1; side += 2) {
    ctx.save();
    ctx.translate(-h * 0.35, side * h * 0.6);
    ctx.rotate(Math.PI - side * (look.glad ? 0.95 : 0.26) - look.flap - look.steer * 0.7);
    ctx.fillStyle = pal.earShade; ctx.beginPath(); ctx.ellipse(L * 0.185, side * h * 0.08, L * 0.2, h * 0.47, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = pal.ear; ctx.beginPath(); ctx.ellipse(L * 0.19, 0, L * 0.19, h * 0.42, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = pal.earInner; ctx.beginPath(); ctx.ellipse(L * 0.2, 0, L * 0.13, h * 0.2, 0, 0, TAU); ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = pal.earShade; ctx.beginPath(); ctx.arc(-h * 0.06, h * 0.06, h * 1.03, 0, TAU); ctx.fill();
  ctx.fillStyle = pal.ear; ctx.beginPath(); ctx.arc(0, 0, h, 0, TAU); ctx.fill();
  // his cheeks, his nose, his eyes
  ctx.fillStyle = pal.white; ctx.beginPath(); dot(ctx, h * 0.72, -h * 0.24, h * 0.3); dot(ctx, h * 0.72, h * 0.24, h * 0.3); ctx.fill();
  ctx.fillStyle = pal.nose; ctx.beginPath(); ctx.ellipse(h * 1, 0, h * 0.13, h * 0.17, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = ctx.fillStyle = pal.glass; ctx.lineWidth = h * 0.13; ctx.lineCap = 'round';
  ctx.beginPath();
  for (let side = -1; side <= 1; side += 2) {
    const ex = h * 0.36; const ey = side * h * 0.56; const q = h * 0.13;
    if (look.dizzy) { ctx.moveTo(ex - q, ey - q); ctx.lineTo(ex + q, ey + q); ctx.moveTo(ex + q, ey - q); ctx.lineTo(ex - q, ey + q); }
    else dot(ctx, ex, ey, h * 0.13);
  }
  if (look.dizzy) ctx.stroke(); else ctx.fill();
  ctx.restore();
}

/** Another child's car as it is seen faintly: only its round body, with Țup in the open cabin, ears back; no wheels, lamps or glass, so it is a drawing on the road and none of the traffic. */
export function drawOtherCar(ctx: G, L: number, W: number) {
  const h = W * 0.215;
  ctx.beginPath(); ctx.roundRect(-L / 2, -W / 2, L, W, [W * 0.28, W * 0.42, W * 0.42, W * 0.28]);
  ctx.roundRect(-L * 0.36, -W * 0.36, L * 0.56, W * 0.72, [W * 0.18, W * 0.3, W * 0.3, W * 0.18]);
  ctx.fill('evenodd');
  ctx.beginPath(); dot(ctx, 0, 0, h);
  for (let side = -1; side <= 1; side += 2) { ctx.moveTo(0, side * h * 0.6); ctx.ellipse(-L * 0.17, side * h * 0.85, L * 0.15, h * 0.4, side * 0.1, 0, TAU); }
  ctx.fill();
}

/** A five-pointed star about (x, y), `r` to its points, on the current path. */
export function star(ctx: G, x: number, y: number, r: number) {
  for (let k = 0; k < 10; k++) {
    const a = -Math.PI / 2 + (k / 10) * TAU; const d = k % 2 ? r * 0.48 : r;
    if (k) ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); else ctx.moveTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  ctx.closePath();
}

/* ---------- the country road's plants, the right way up at their own place ---------- */

/** One plant of the meadow beside the road, `size` large, by its `kind` in [0, 1) and its own `key`. */
export function drawPlant(ctx: G, pal: Palette, kind: number, size: number, key: number, cell: number) {
  const crown = (dx: number, dy: number, r: number, n: number) => { ctx.beginPath(); dot(ctx, dx, dy, r * 0.74); for (let i = 0; i < n; i++) { const a = (i / n) * TAU + key; dot(ctx, dx + Math.cos(a) * r * 0.6, dy + Math.sin(a) * r * 0.6, r * 0.42); } ctx.fill(); };
  if (kind < 0.42) {
    // a tree or a bush from above, a few red apples on some
    const r = size * (kind < 0.24 ? 1.6 : 1.1);
    ctx.fillStyle = pal.town.shade; crown(r * 0.2, r * 0.2, r, 6);
    ctx.fillStyle = pal.bush; crown(0, 0, r, 6);
    ctx.fillStyle = pal.bushLight;
    ctx.beginPath(); dot(ctx, -r * 0.24, -r * 0.27, r * 0.42); dot(ctx, r * 0.36, -r * 0.14, r * 0.16); dot(ctx, -r * 0.2, r * 0.42, r * 0.14); ctx.fill();
    if (noise(key + 6) < 0.3) { ctx.fillStyle = pal.apple; ctx.beginPath(); for (let i = 0; i < 4; i++) { const a = i * 1.7 + key; dot(ctx, Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55, r * 0.09); } ctx.fill(); }
  } else if (kind < 0.78) {
    // a patch of flowers, each of five petals
    const color = pal.flowers[Math.floor(noise(key + 4) * pal.flowers.length)]!;
    const q = Math.max(1.2, cell * 0.035);
    for (let i = 0; i < 4; i++) {
      const x = (noise(key + 7 + i) - 0.5) * cell * 0.55; const y = (noise(key + 11 + i) - 0.5) * cell * 0.5;
      ctx.fillStyle = color; ctx.beginPath(); for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU + i; dot(ctx, x + Math.cos(a) * q * 1.25, y + Math.sin(a) * q * 1.25, q); } ctx.fill();
      ctx.fillStyle = color === pal.flowers[1] ? pal.carrot : pal.flowers[1]!; ctx.beginPath(); ctx.arc(x, y, q * 0.8, 0, TAU); ctx.fill();
    }
  } else if (kind < 0.86) {
    // two stones in the grass
    ctx.fillStyle = pal.town.shade; ctx.beginPath(); ctx.ellipse(size * 0.12, size * 0.14, size * 0.72, size * 0.54, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = pal.stone; ctx.beginPath(); ctx.ellipse(0, 0, size * 0.7, size * 0.52, 0, 0, TAU); ctx.moveTo(size * 1.15, size * 0.35); ctx.ellipse(size * 0.85, size * 0.35, size * 0.3, size * 0.24, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = pal.stoneLight; ctx.beginPath(); ctx.ellipse(-size * 0.14, -size * 0.14, size * 0.4, size * 0.24, -0.2, 0, TAU); ctx.fill();
  } else {
    // a tuft of grass
    ctx.strokeStyle = pal.bush;
    ctx.lineWidth = Math.max(1.5, cell * 0.05);
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = -2; i <= 2; i++) { ctx.moveTo(i * size * 0.09, 0); ctx.quadraticCurveTo(i * size * 0.14, -size * 0.35, i * size * 0.3, -size * (0.72 - Math.abs(i) * 0.12)); }
    ctx.stroke();
  }
}
