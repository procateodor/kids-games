import { TAU, noise } from '../../kit/canvas';
import type { Place } from '../../kit/place';
import type { Palette } from './palette';

/**
 * The road and what is on it, seen from above in the road's own frame: x runs forward (up the screen) and y across (to
 * the screen's right). The light comes from the screen's top left, so shadows fall to −x, +y. All flat shapes.
 */

type G = CanvasRenderingContext2D;
const dot = (g: G, x: number, y: number, r: number) => { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); };

/** Where the road lies: from `u0` to `u1` along it on the canvas, from `top` and `high` across; `zero` is the road's own start. */
export interface Road { u0: number; u1: number; top: number; high: number; zero: number; cell: number }

/** The road's surface by place: painted arrows and mended patches, cracks with sand blown over the sides, or rubber laid by many wheels and the grid's boxes. */
export function drawSurface(ctx: G, pal: Palette, r: Road, place: Place) {
  const { u0, u1, top, high, zero, cell } = r;
  const first = (step: number) => Math.floor((u0 - zero) / (step * cell)) - 1;
  const at = (k: number, step: number, more = 0) => zero + (k * step + more) * cell;
  // bands painted along both sides, in two colours by turns (the stony road has none: its sides are sand)
  if (place !== 2) {
    const wide = cell * 0.3;
    for (let c = 0; c < 2; c++) {
      ctx.fillStyle = pal.lane[place][c]!;
      ctx.beginPath();
      for (let k = first(9); at(k, 9) < u1 + cell; k++) if ((k & 1) === c) { const x = at(k, 9); const w = 9 * cell + 0.5; ctx.rect(x, top, w, wide); ctx.rect(x, top + high - wide, w, wide); }
      ctx.fill();
    }
  }
  // the start: a white line before the car's nose, and the box it waits in
  if (at(0, 1, 2) > u0) {
    ctx.fillStyle = pal.mark;
    ctx.beginPath();
    ctx.rect(at(0, 1, 0.95), top + cell * 0.3, cell * 0.16, high - cell * 0.6);
    const mid = top + high / 2; const half = cell * 0.62; const line = Math.max(2, cell * 0.06);
    ctx.rect(at(0, 1, -0.8), mid - half, cell * 1.75, line); ctx.rect(at(0, 1, -0.8), mid + half - line, cell * 1.75, line); ctx.rect(at(0, 1, -0.8), mid - half, line, half * 2);
    ctx.fill();
  }
  if (place === 3) {
    // two darker lines where everyone drives, wandering a little
    ctx.strokeStyle = pal.roadWorn;
    ctx.lineWidth = cell * 0.5;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let side = -1; side <= 1; side += 2) for (let k = first(1.2); ; k++) {
      const x = at(k, 1.2);
      const y = top + high * 0.5 + side * cell * 0.62 + Math.sin(k * 0.33) * high * 0.13;
      if (k === first(1.2)) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      if (x > u1 + cell) break;
    }
    ctx.stroke();
    // the grid's boxes, a pair every so often
    ctx.strokeStyle = pal.mark;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = Math.max(1.5, cell * 0.05);
    ctx.beginPath();
    for (let k = first(9); at(k, 9) < u1 + cell; k++) for (let i = 0; i < 2; i++) {
      const x = at(k, 9, i * 1.6); const y = top + high * (i ? 0.66 : 0.18); const w = high * 0.16;
      ctx.moveTo(x - cell * 0.5, y); ctx.lineTo(x, y); ctx.lineTo(x, y + w); ctx.lineTo(x - cell * 0.5, y + w);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
    return;
  }
  if (place === 1) {
    // the lines two wheels left swinging from side to side, trying the engines out
    ctx.strokeStyle = pal.roadWorn;
    ctx.lineWidth = cell * 0.17;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let side = -1; side <= 1; side += 2) for (let k = first(0.8); ; k++) {
      const x = at(k, 0.8);
      const y = top + high * (0.5 + Math.sin(k * 0.29) * 0.2 + Math.sin(k * 0.11 + 1) * 0.08) + side * cell * 0.24;
      if (k === first(0.8)) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      if (x > u1 + cell) break;
    }
    ctx.stroke();
    // arrows that show the way, in each half by turns
    ctx.fillStyle = pal.mark;
    ctx.globalAlpha = 0.6;
    ctx.beginPath();
    for (let k = first(6.4); at(k, 6.4) < u1 + cell; k++) {
      const x = at(k, 6.4, 1.1); const y = top + high * (k & 1 ? 0.25 : 0.75); const u = cell * 0.2;
      ctx.moveTo(x + u * 2.4, y); ctx.lineTo(x + u * 0.7, y - u); ctx.lineTo(x + u * 0.7, y - u * 0.36); ctx.lineTo(x - u * 1.8, y - u * 0.36); ctx.lineTo(x - u * 1.8, y + u * 0.36); ctx.lineTo(x + u * 0.7, y + u * 0.36); ctx.lineTo(x + u * 0.7, y + u); ctx.closePath();
    }
    ctx.fill();
    ctx.globalAlpha = 1;
    return;
  }
  // cracks
  ctx.strokeStyle = pal.roadCrack;
  ctx.lineWidth = Math.max(1.2, cell * 0.035);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let k = first(3.1); at(k, 3.1) < u1 + cell * 2; k++) {
    if (noise(k * 9 + 60) < 0.3) continue;
    let x = at(k, 3.1, noise(k * 9 + 61)); let y = top + high * (0.12 + noise(k * 9 + 62) * 0.66);
    ctx.moveTo(x, y);
    for (let i = 0; i < 4; i++) { x += cell * (0.16 + noise(k * 9 + 63 + i) * 0.16); y += cell * (noise(k * 9 + 67 + i) - 0.45) * 0.42; ctx.lineTo(x, y); if (i === 1) { ctx.lineTo(x - cell * 0.05, y + cell * 0.2); ctx.moveTo(x, y); } }
  }
  ctx.stroke();
  // sand blown over the edges
  ctx.fillStyle = pal.ground[2];
  ctx.beginPath();
  for (let side = 0; side < 2; side++) for (let k = first(2.3); at(k, 2.3) < u1 + cell * 3; k++) {
    const x = at(k, 2.3, noise(k * 5 + side + 30) * 1.4); const deep = cell * (0.08 + noise(k * 5 + side + 31) * 0.22); const long = cell * (0.7 + noise(k * 5 + side + 32) * 0.8);
    const y = side ? top + high : top; const s = side ? -1 : 1;
    ctx.moveTo(x - long, y); ctx.bezierCurveTo(x - long * 0.5, y, x - long * 0.4, y + s * deep, x, y + s * deep); ctx.bezierCurveTo(x + long * 0.5, y + s * deep, x + long * 0.6, y, x + long, y); ctx.closePath();
  }
  ctx.fill();
}

/** A barrier across the road from `y0`, `len` long: its shadow, its two-coloured plank with a lit edge, a foot under each end and a lamp in its middle. */
export function drawBar(ctx: G, pal: Palette, x: number, y0: number, len: number, thick: number, from: number, glow: number, lamp = pal.lampWarn) {
  ctx.fillStyle = pal.roadShade;
  ctx.beginPath(); ctx.roundRect(x - thick * 0.5 - thick * 0.42, y0 + thick * 0.1, thick, len, thick * 0.3); ctx.fill();
  ctx.fillStyle = pal.wheel;
  ctx.beginPath();
  for (let y = y0 + Math.min(len * 0.5, thick * 0.9); y < y0 + len; y += thick * 3.4) ctx.roundRect(x - thick * 0.85, y - thick * 0.16, thick * 1.7, thick * 0.32, thick * 0.14);
  ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x - thick / 2, y0, thick, len, thick * 0.3); ctx.clip();
  ctx.fillStyle = pal.barrier; ctx.fillRect(x - thick / 2, y0, thick, len);
  // slanted white stripes, the same in both halves
  ctx.fillStyle = pal.barrierLight;
  const step = thick * 1.5;
  ctx.beginPath();
  for (let s = from - thick; s < y0 + len + thick; s += step) {
    if (s + step < y0) continue;
    ctx.moveTo(x - thick / 2, s); ctx.lineTo(x + thick / 2, s + thick * 0.75); ctx.lineTo(x + thick / 2, s + thick * 0.75 + step / 2); ctx.lineTo(x - thick / 2, s + step / 2);
    ctx.closePath();
  }
  ctx.fill();
  // its near side in shade, its far edge lit
  ctx.fillStyle = pal.barShade; ctx.fillRect(x - thick / 2, y0, thick * 0.24, len);
  ctx.fillStyle = pal.barLight; ctx.fillRect(x + thick * 0.36, y0, thick * 0.14, len);
  ctx.restore();
  if (len < thick * 2.6) return;
  const ly = y0 + len / 2;
  ctx.fillStyle = pal.wheel;
  ctx.beginPath(); ctx.arc(x, ly, thick * 0.46, 0, TAU); ctx.fill();
  ctx.fillStyle = lamp;
  if (glow > 0) { ctx.globalAlpha = 0.28 * glow; ctx.beginPath(); ctx.arc(x, ly, thick * 0.95, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
  ctx.beginPath(); ctx.arc(x, ly, thick * 0.32, 0, TAU); ctx.fill();
  ctx.fillStyle = pal.barrierLight;
  ctx.beginPath(); ctx.arc(x + thick * 0.1, ly - thick * 0.1, thick * 0.1, 0, TAU); ctx.fill();
}

/** A traffic cone from above: its shadow, its square foot, and the rings of its body up to the tip, which leans to the light. */
export function drawCone(ctx: G, pal: Palette, x: number, y: number, r: number) {
  ctx.fillStyle = pal.roadShade;
  ctx.beginPath(); ctx.roundRect(x - r * 1.3, y - r * 0.75, r * 2, r * 2, r * 0.35); ctx.fill();
  ctx.fillStyle = pal.coneFoot;
  ctx.beginPath(); ctx.roundRect(x - r, y - r, r * 2, r * 2, r * 0.38); ctx.fill();
  const ring = (k: number, c: string) => { const off = (1 - k) * r * 0.22; ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x + off, y - off, r * k * 0.86, 0, TAU); ctx.fill(); };
  ring(1, pal.cone); ring(0.78, pal.barrierLight); ring(0.52, pal.cone); ring(0.24, pal.coneFoot);
}

/** A rock on the road, `R` large: a cut stone in three greys on its shadow, a chip beside it and a little moss. */
export function drawRock(ctx: G, pal: Palette, x: number, y: number, R: number, key: number) {
  const turn = noise(key * 3 + 1) * TAU;
  const N = 8;
  const at = (j: number, k: number, dx: number, dy: number) => { const a = turn + (j / N) * TAU; const d = R * k * (0.9 + noise(key * 11 + j) * 0.16); return [x + dx + Math.cos(a) * d, y + dy + Math.sin(a) * d] as const; };
  const shape = (k: number, dx: number, dy: number) => { ctx.beginPath(); for (let j = 0; j < N; j++) ctx.lineTo(...at(j, k, dx, dy)); ctx.closePath(); ctx.fill(); };
  ctx.fillStyle = pal.roadShade; shape(1.04, -R * 0.26, R * 0.24);
  ctx.fillStyle = pal.rockDark; shape(1, 0, 0);
  ctx.fillStyle = pal.rock; shape(0.84, R * 0.1, -R * 0.1);
  ctx.fillStyle = pal.rockLight; shape(0.5, R * 0.2, -R * 0.2);
  // edges from the top to the corners
  ctx.strokeStyle = pal.rockDark; ctx.lineWidth = Math.max(1, R * 0.07); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let j = 0; j < N; j += 3) { const a = at(j, 0.5, R * 0.2, -R * 0.2); const b = at(j, 0.8, R * 0.1, -R * 0.1); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); }
  ctx.stroke();
  ctx.fillStyle = pal.rock;
  ctx.beginPath(); dot(ctx, x - R * 0.72, y + R * 0.78, R * 0.18); dot(ctx, x - R * 0.98, y + R * 0.52, R * 0.1); ctx.fill();
  ctx.fillStyle = pal.bush;
  ctx.beginPath(); dot(ctx, x - R * 0.5, y - R * 0.5, R * 0.17); dot(ctx, x - R * 0.3, y - R * 0.66, R * 0.13); dot(ctx, x - R * 0.62, y - R * 0.28, R * 0.1); ctx.fill();
}

export interface CarLook { left: boolean; right: boolean; /** The flames' length (about 1). */ flick: number; /** The front wheels' turn (radians). */ steer: number; dizzy: boolean; glad: boolean; /** How far the bear leans across. */ lean: number; /** The front wheel it has lost in a crash: its left one (−1), its right (1), or none. */ lost: -1 | 0 | 1 }

/**
 * The player's car, its nose along +x, centred on the origin, `L` long and `W` wide with its thrusters: the shadow, two
 * pods with their flames, a round-nosed body with a stripe, lamps and a wing, and Martinel at the wheel (it is his
 * game), his head through the open roof, in goggles.
 */
export function drawPlayerCar(ctx: G, L: number, W: number, pal: Palette, body: string, look: Readonly<CarLook>, stripe?: string) {
  const wid = W * 0.86;
  // flames: orange, gold and a white heart; the left one is on the car's left and pushes it the other way
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i === 0 ? pal.flame : i === 1 ? pal.flameCore : pal.barrierLight;
    ctx.beginPath();
    for (let side = -1; side <= 1; side += 2) {
      if (!(side < 0 ? look.left : look.right)) continue;
      const y = side * W * 0.5; const len = L * look.flick * (i === 0 ? 0.62 : i === 1 ? 0.4 : 0.19); const w = W * (i === 0 ? 0.17 : i === 1 ? 0.11 : 0.055); const x = -L * 0.54;
      ctx.moveTo(x, y - w); ctx.bezierCurveTo(x - len * 0.4, y - w * 1.5, x - len * 0.7, y - w * 0.3, x - len, y + side * W * 0.12); ctx.bezierCurveTo(x - len * 0.6, y + w * 0.9, x - len * 0.35, y + w * 1.5, x, y + w); ctx.closePath();
    }
    ctx.fill();
  }
  // nozzles, the struts to the pods, the wheels
  ctx.fillStyle = pal.wheel;
  ctx.beginPath();
  for (let side = -1; side <= 1; side += 2) {
    ctx.roundRect(-L * 0.57, side * W * 0.5 - W * 0.13, L * 0.14, W * 0.26, W * 0.05);
    ctx.roundRect(-L * 0.36, side * wid * 0.5 - wid * 0.1, L * 0.22, wid * 0.2, wid * 0.07);
  }
  ctx.fill();
  for (let side = -1; side <= 1; side += 2) {
    if (side === look.lost) continue;
    ctx.save();
    ctx.translate(L * 0.27, side * wid * 0.5); ctx.rotate(look.steer);
    ctx.fillStyle = pal.wheel;
    ctx.beginPath(); ctx.roundRect(-L * 0.11, -wid * 0.1, L * 0.22, wid * 0.2, wid * 0.07); ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = pal.pod;
  ctx.beginPath();
  for (let side = -1; side <= 1; side += 2) ctx.roundRect(-L * 0.47, side * W * 0.5 - W * 0.19, L * 0.42, W * 0.38, [W * 0.1, W * 0.19, W * 0.19, W * 0.1]);
  ctx.fill();
  ctx.fillStyle = pal.podLight;
  ctx.beginPath();
  for (let side = -1; side <= 1; side += 2) { ctx.roundRect(-L * 0.36, side * W * 0.5 - W * 0.11, L * 0.2, W * 0.06, W * 0.03); ctx.rect(-L * 0.41, side * W * 0.5 - W * 0.19, L * 0.025, W * 0.38); }
  ctx.fill();

  // the body: narrower at its nose, square at its tail
  const shape = (k: number) => {
    const h = (wid / 2) * k; const a = -L / 2 - (k - 1) * L * 0.3; const b = L / 2 + (k - 1) * L * 0.3;
    ctx.moveTo(a + h * 0.5, -h); ctx.lineTo(L * 0.2, -h); ctx.bezierCurveTo(L * 0.38, -h, b, -h * 0.75, b, 0); ctx.bezierCurveTo(b, h * 0.75, L * 0.38, h, L * 0.2, h); ctx.lineTo(a + h * 0.5, h); ctx.quadraticCurveTo(a, h, a, h * 0.5); ctx.lineTo(a, -h * 0.5); ctx.quadraticCurveTo(a, -h, a + h * 0.5, -h); ctx.closePath();
  };
  ctx.fillStyle = pal.playerShade;
  ctx.beginPath(); shape(1); ctx.fill();
  ctx.save();
  ctx.translate(L * 0.012, -wid * 0.025);
  ctx.fillStyle = body;
  ctx.beginPath(); shape(0.93); ctx.fill();
  ctx.restore();
  // two pale stripes along it, or one broad band of the child's own colour where two play; and light on the near wing
  const band = (y: number, h: number, more = 0) => { ctx.roundRect(L * 0.24 - more, wid * y, L * 0.2 + more * 2, wid * h, wid * 0.03); ctx.roundRect(-L * 0.45 - more, wid * y, L * 0.13 + more * 2, wid * h, wid * 0.03); };
  ctx.fillStyle = pal.barrierLight;
  ctx.beginPath(); if (stripe) band(-0.25, 0.5, L * 0.015); else { band(-0.115, 0.08); band(0.035, 0.08); } ctx.fill();
  if (stripe) { ctx.fillStyle = stripe; ctx.beginPath(); band(-0.17, 0.34); ctx.fill(); }
  ctx.strokeStyle = pal.playerLight; ctx.lineCap = 'round'; ctx.lineWidth = wid * 0.06;
  ctx.beginPath(); ctx.moveTo(-L * 0.3, -wid * 0.41); ctx.lineTo(L * 0.16, -wid * 0.41); ctx.stroke();
  // lamps at the nose, lights at the tail
  ctx.fillStyle = pal.lamp;
  ctx.beginPath(); for (let side = -1; side <= 1; side += 2) { ctx.moveTo(L * 0.41 + L * 0.045, side * wid * 0.27); ctx.ellipse(L * 0.41, side * wid * 0.27, L * 0.045, wid * 0.095, side * 0.5, 0, TAU); } ctx.fill();
  // the wing across the tail
  ctx.fillStyle = pal.pod;
  ctx.beginPath(); ctx.roundRect(-L * 0.52, -wid * 0.5, L * 0.09, wid, wid * 0.05); ctx.fill();
  ctx.fillStyle = pal.tail;
  ctx.beginPath(); for (let side = -1; side <= 1; side += 2) ctx.roundRect(-L * 0.5, side * wid * 0.34 - wid * 0.1, L * 0.045, wid * 0.2, wid * 0.04); ctx.fill();
  // the open cabin: the glass before him, a seat behind
  ctx.fillStyle = pal.glass;
  ctx.beginPath(); ctx.roundRect(-L * 0.27, -wid * 0.35, L * 0.49, wid * 0.7, [wid * 0.2, wid * 0.32, wid * 0.32, wid * 0.2]); ctx.fill();
  ctx.fillStyle = pal.glassLight;
  ctx.beginPath(); ctx.moveTo(L * 0.17, -wid * 0.24); ctx.quadraticCurveTo(L * 0.21, -wid * 0.1, L * 0.205, wid * 0.02); ctx.lineTo(L * 0.165, wid * 0.02); ctx.quadraticCurveTo(L * 0.17, -wid * 0.1, L * 0.135, -wid * 0.22); ctx.closePath(); ctx.fill();
  ctx.fillStyle = pal.pod;
  ctx.beginPath(); ctx.roundRect(-L * 0.24, -wid * 0.26, L * 0.13, wid * 0.52, wid * 0.1); ctx.fill();

  // Martinel
  const h = W * 0.215;
  ctx.save();
  ctx.translate(-L * 0.02, look.lean * wid * 0.06);
  if (look.dizzy) ctx.rotate(0.35);
  ctx.fillStyle = pal.furShade;
  ctx.beginPath(); for (let side = -1; side <= 1; side += 2) dot(ctx, -h * 0.4, side * h * 0.86, h * 0.48); ctx.fill();
  ctx.fillStyle = pal.muzzle;
  ctx.beginPath(); for (let side = -1; side <= 1; side += 2) dot(ctx, -h * 0.36, side * h * 0.88, h * 0.24); ctx.fill();
  ctx.fillStyle = pal.fur;
  ctx.beginPath(); ctx.ellipse(0, 0, h * 1.02, h * 0.96, 0, 0, TAU); ctx.fill();
  // the strap and the two glasses of his goggles, up on his brow; his muzzle and nose ahead
  ctx.fillStyle = pal.goggle;
  ctx.beginPath(); ctx.rect(-h * 0.02, -h * 0.95, h * 0.2, h * 1.9); ctx.fill();
  ctx.fillStyle = pal.muzzle;
  ctx.beginPath(); ctx.ellipse(h * 0.72, 0, h * 0.42, h * 0.5, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = pal.wheel;
  ctx.beginPath(); ctx.ellipse(h * 0.98, 0, h * 0.13, h * 0.19, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = pal.goggle;
  ctx.beginPath(); for (let side = -1; side <= 1; side += 2) dot(ctx, h * 0.24, side * h * 0.4, h * 0.34); ctx.fill();
  ctx.fillStyle = pal.goggleGlass;
  ctx.beginPath(); for (let side = -1; side <= 1; side += 2) dot(ctx, h * 0.26, side * h * 0.4, h * 0.23); ctx.fill();
  ctx.fillStyle = pal.barrierLight;
  ctx.beginPath(); for (let side = -1; side <= 1; side += 2) dot(ctx, h * 0.34, side * h * 0.4 - h * 0.08, h * 0.07); ctx.fill();
  // glad: both paws up beside his head
  if (look.glad) { ctx.fillStyle = pal.fur; ctx.beginPath(); for (let side = -1; side <= 1; side += 2) dot(ctx, h * 0.55, side * h * 1.35, h * 0.34); ctx.fill(); }
  ctx.restore();
}

/**
 * Another child's car as it is seen faintly: its body, pods and front wheels, with Martinel in the open cabin; no flames,
 * lamps or glass, so it is a drawing on the road.
 */
export function drawOtherCar(ctx: G, L: number, W: number) {
  const wid = W * 0.86; const h = W * 0.25;
  ctx.beginPath();
  for (let side = -1; side <= 1; side += 2) {
    ctx.roundRect(-L * 0.47, side * W * 0.52 - W * 0.17, L * 0.42, W * 0.34, [W * 0.08, W * 0.17, W * 0.17, W * 0.08]);
    ctx.roundRect(L * 0.16, side * wid * 0.5 - wid * 0.09, L * 0.21, wid * 0.18, wid * 0.07);
  }
  ctx.fill();
  // (a clear line between those and the body, so each is seen for itself)
  const shape = (m: number) => { const a = -L / 2 - m; const b = L / 2 + m; const k = wid * 0.4 + m; ctx.moveTo(a, -k); ctx.lineTo(L * 0.18, -k); ctx.bezierCurveTo(L * 0.4, -k, b, -k * 0.7, b, 0); ctx.bezierCurveTo(b, k * 0.7, L * 0.4, k, L * 0.18, k); ctx.lineTo(a, k); ctx.closePath(); };
  ctx.save(); ctx.globalCompositeOperation = 'destination-out'; ctx.beginPath(); shape(W * 0.05); ctx.fill(); ctx.restore();
  ctx.beginPath(); shape(0); ctx.roundRect(-L * 0.3, -wid * 0.31, L * 0.5, wid * 0.62, [wid * 0.14, wid * 0.28, wid * 0.28, wid * 0.14]); ctx.fill('evenodd');
  ctx.beginPath(); dot(ctx, -L * 0.03, 0, h * 0.86); for (let side = -1; side <= 1; side += 2) dot(ctx, -L * 0.03 - h * 0.45, side * h * 0.74, h * 0.42); ctx.fill();
}

/** A wheel by itself, its middle at the origin: upright it is a narrow strip of tread, fallen over (`flat` 1) a ring with its hub. */
export function drawWheel(ctx: G, pal: Palette, r: number, flat: number) {
  ctx.fillStyle = pal.wheel;
  ctx.beginPath(); ctx.ellipse(0, 0, r, r * (0.42 + 0.58 * flat), 0, 0, TAU); ctx.fill();
  if (flat < 0.2) return;
  ctx.fillStyle = pal.pod;
  ctx.beginPath(); ctx.ellipse(0, 0, r * 0.52, r * 0.52 * flat, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = pal.podLight;
  ctx.beginPath(); ctx.ellipse(0, 0, r * 0.2, r * 0.2 * flat, 0, 0, TAU); ctx.fill();
}

/** A five-pointed star about (x, y), `r` to its points, on the current path. */
export function star(ctx: G, x: number, y: number, r: number) {
  for (let k = 0; k < 10; k++) {
    const a = -Math.PI / 2 + (k / 10) * TAU; const rr = k % 2 ? r * 0.48 : r;
    if (k) ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); else ctx.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
}
