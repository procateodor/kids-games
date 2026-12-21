/**
 * The collectibles as the games drew them before the shared kit (D-179), copied here unchanged from each renderer so the
 * preview sheet and the bench can show the old next to the new. Development only: nothing in the app imports this.
 */

const TAU = Math.PI * 2;

/* Snake (snake/render/renderer.ts) */

export function snakeApple(ctx: CanvasRenderingContext2D, cell: number, body: string, shade: string, leaf: string, stem: string) {
  const r = cell * 0.34;
  ctx.fillStyle = shade;
  ctx.beginPath(); ctx.ellipse(0, r * 0.12, r * 1.02, r * 0.98, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(-r * 0.36, 0, r * 0.66, r * 0.86, 0, 0, TAU);
  ctx.ellipse(r * 0.36, 0, r * 0.66, r * 0.86, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = stem;
  ctx.lineWidth = Math.max(1.5, cell * 0.06);
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, -r * 0.7); ctx.quadraticCurveTo(r * 0.05, -r * 1.05, r * 0.2, -r * 1.2); ctx.stroke();
  ctx.fillStyle = leaf;
  ctx.beginPath(); ctx.ellipse(r * 0.42, -r * 1.02, r * 0.34, r * 0.16, -0.5, 0, TAU); ctx.fill();
}

/** The golden apple's rays, then the apple in gold (the renderer's `drawItem`, at time `now`). */
export function snakeGolden(ctx: CanvasRenderingContext2D, cell: number, gold: string, goldDark: string, leaf: string, stem: string, now: number) {
  ctx.save();
  ctx.rotate(now / 900);
  ctx.fillStyle = gold;
  ctx.globalAlpha *= 0.35;
  for (let k = 0; k < 8; k++) {
    ctx.rotate(TAU / 8);
    ctx.beginPath(); ctx.moveTo(-cell * 0.06, 0); ctx.lineTo(0, -cell * 0.62); ctx.lineTo(cell * 0.06, 0); ctx.fill();
  }
  ctx.restore();
  snakeApple(ctx, cell, gold, goldDark, leaf, stem);
}

export function snakePoison(ctx: CanvasRenderingContext2D, cell: number, poison: string, poisonDark: string, stem: string) {
  snakeApple(ctx, cell, poison, poisonDark, poisonDark, stem);
  ctx.fillStyle = poisonDark;
  for (const [dx, dy, rr] of [[-0.12, 0.08, 0.06], [0.1, 0.12, 0.045], [0.02, -0.06, 0.04]] as const) {
    ctx.beginPath(); ctx.arc(dx * cell, dy * cell, rr * cell, 0, TAU); ctx.fill();
  }
}

export function snakeGem(ctx: CanvasRenderingContext2D, cell: number, pal: { gem: string; gemLight: string; gemDark: string }, seq: number, font: string, now: number) {
  const r = cell * 0.38;
  ctx.fillStyle = pal.gemDark;
  ctx.beginPath();
  ctx.moveTo(-r, -r * 0.25); ctx.lineTo(-r * 0.5, -r * 0.8); ctx.lineTo(r * 0.5, -r * 0.8); ctx.lineTo(r, -r * 0.25); ctx.lineTo(0, r * 0.95);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = pal.gem;
  ctx.beginPath();
  ctx.moveTo(-r * 0.82, -r * 0.25); ctx.lineTo(-r * 0.42, -r * 0.66); ctx.lineTo(r * 0.42, -r * 0.66); ctx.lineTo(r * 0.82, -r * 0.25); ctx.lineTo(0, r * 0.75);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = pal.gemLight;
  ctx.beginPath();
  ctx.moveTo(-r * 0.82, -r * 0.25); ctx.lineTo(-r * 0.42, -r * 0.66); ctx.lineTo(r * 0.42, -r * 0.66); ctx.lineTo(r * 0.82, -r * 0.25);
  ctx.closePath(); ctx.fill();
  if (seq) {
    ctx.fillStyle = '#fff';
    ctx.font = `900 ${Math.max(9, cell * 0.36)}px ${font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(seq), 0, r * 0.05);
  }
  const tw = (Math.sin(now / 300) + 1) / 2;
  ctx.fillStyle = `rgb(255 255 255 / ${0.4 + tw * 0.6})`;
  const x = r * 0.55; const y = -r * 0.7; const s = cell * 0.1 * (0.6 + tw * 0.6);
  ctx.beginPath();
  ctx.moveTo(x, y - s); ctx.quadraticCurveTo(x, y, x + s, y); ctx.quadraticCurveTo(x, y, x, y + s); ctx.quadraticCurveTo(x, y, x - s, y); ctx.quadraticCurveTo(x, y, x, y - s);
  ctx.fill();
}

export type SnakePower = 'slow' | 'ghost' | 'magnet' | 'shield' | 'shrink' | 'double';

export function snakePower(ctx: CanvasRenderingContext2D, cell: number, kind: SnakePower, color: string, font: string) {
  const r = cell * 0.42;
  ctx.fillStyle = 'rgb(0 0 0 / 0.18)';
  ctx.beginPath(); ctx.roundRect(-r, -r + cell * 0.06, r * 2, r * 2, r * 0.45); ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.roundRect(-r, -r, r * 2, r * 2, r * 0.45); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.strokeStyle = '#fff';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const u = cell * 0.1;
  ctx.lineWidth = Math.max(1.5, u * 0.7);
  switch (kind) {
    case 'slow':
      ctx.beginPath(); ctx.arc(u * 0.4, -u * 0.3, u * 1.5, 0, TAU); ctx.stroke();
      ctx.beginPath(); ctx.arc(u * 0.4, -u * 0.3, u * 0.6, 0, TAU); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-u * 2.2, u * 1.5); ctx.lineTo(u * 2.2, u * 1.5); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-u * 1.8, u * 1.5); ctx.lineTo(-u * 2.3, -u * 0.6); ctx.stroke();
      break;
    case 'ghost':
      ctx.beginPath();
      ctx.moveTo(-u * 1.7, u * 2); ctx.lineTo(-u * 1.7, -u * 0.2); ctx.arc(0, -u * 0.2, u * 1.7, Math.PI, 0); ctx.lineTo(u * 1.7, u * 2);
      ctx.lineTo(u * 0.85, u * 1.3); ctx.lineTo(0, u * 2); ctx.lineTo(-u * 0.85, u * 1.3);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = color;
      for (const sx of [-1, 1]) { ctx.beginPath(); ctx.arc(sx * u * 0.65, -u * 0.3, u * 0.38, 0, TAU); ctx.fill(); }
      break;
    case 'magnet':
      ctx.lineWidth = u * 1.1;
      ctx.lineCap = 'butt';
      ctx.beginPath(); ctx.moveTo(-u * 1.3, -u * 1.8); ctx.lineTo(-u * 1.3, u * 0.1); ctx.arc(0, u * 0.1, u * 1.3, Math.PI, 0, true); ctx.lineTo(u * 1.3, -u * 1.8); ctx.stroke();
      ctx.strokeStyle = color;
      ctx.lineWidth = u * 0.35;
      ctx.beginPath(); ctx.moveTo(-u * 1.9, -u * 1.1); ctx.lineTo(-u * 0.7, -u * 1.1); ctx.moveTo(u * 0.7, -u * 1.1); ctx.lineTo(u * 1.9, -u * 1.1); ctx.stroke();
      break;
    case 'shield':
      ctx.beginPath();
      ctx.moveTo(0, -u * 2.1);
      ctx.quadraticCurveTo(u * 1.2, -u * 1.3, u * 1.9, -u * 1.5);
      ctx.quadraticCurveTo(u * 2, u * 1, 0, u * 2.2);
      ctx.quadraticCurveTo(-u * 2, u * 1, -u * 1.9, -u * 1.5);
      ctx.quadraticCurveTo(-u * 1.2, -u * 1.3, 0, -u * 2.1);
      ctx.fill();
      break;
    case 'shrink':
      for (const sy of [-1, 1]) { ctx.beginPath(); ctx.arc(-u * 1.3, sy * u * 1, u * 0.7, 0, TAU); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(-u * 0.7, -u * 0.6); ctx.lineTo(u * 2, u * 1); ctx.moveTo(-u * 0.7, u * 0.6); ctx.lineTo(u * 2, -u * 1); ctx.stroke();
      break;
    case 'double':
      ctx.font = `900 ${cell * 0.42}px ${font}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('x2', 0, cell * 0.02);
      break;
  }
}

/* The Highway and the Runner (highway/render/renderer.ts, runner/render/renderer.ts: the same carrot) */

export function carrot(ctx: CanvasRenderingContext2D, r: number, body: string, shade: string, leaf: string) {
  ctx.save();
  ctx.rotate(-0.6);
  ctx.fillStyle = leaf;
  ctx.beginPath();
  ctx.ellipse(-r * 0.3, -r * 0.82, r * 0.16, r * 0.36, -0.5, 0, TAU);
  ctx.ellipse(0, -r * 0.95, r * 0.16, r * 0.4, 0, 0, TAU);
  ctx.ellipse(r * 0.3, -r * 0.82, r * 0.16, r * 0.36, 0.5, 0, TAU);
  ctx.fill();
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-r * 0.46, -r * 0.42);
  ctx.quadraticCurveTo(0, -r * 0.78, r * 0.46, -r * 0.42);
  ctx.quadraticCurveTo(r * 0.36, r * 0.45, r * 0.1, r * 0.98);
  ctx.quadraticCurveTo(0, r * 1.1, -r * 0.1, r * 0.98);
  ctx.quadraticCurveTo(-r * 0.36, r * 0.45, -r * 0.46, -r * 0.42);
  ctx.fill();
  ctx.strokeStyle = shade;
  ctx.lineWidth = Math.max(1.2, r * 0.11);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-r * 0.3, -r * 0.1); ctx.lineTo(-r * 0.04, -r * 0.1);
  ctx.moveTo(r * 0.02, r * 0.32); ctx.lineTo(r * 0.24, r * 0.32);
  ctx.stroke();
  ctx.restore();
}

/** The golden one's glint that turns (the same in the Highway, the Jet and the Runner), at time `now`. */
export function turningGlint(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, now: number) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.rotate(now / 500);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    const d = i % 2 ? r * 0.38 : r;
    ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/* The Jet and the Runner (jet/render/renderer.ts, runner/render/renderer.ts: the same strawberry) */

export function berry(ctx: CanvasRenderingContext2D, r: number, body: string, seed: string, leaf: string) {
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, r * 1.05);
  ctx.bezierCurveTo(-r * 0.5, r * 0.75, -r * 1.05, r * 0.1, -r * 0.92, -r * 0.42);
  ctx.bezierCurveTo(-r * 0.8, -r * 0.9, -r * 0.2, -r * 0.9, 0, -r * 0.62);
  ctx.bezierCurveTo(r * 0.2, -r * 0.9, r * 0.8, -r * 0.9, r * 0.92, -r * 0.42);
  ctx.bezierCurveTo(r * 1.05, r * 0.1, r * 0.5, r * 0.75, 0, r * 1.05);
  ctx.fill();
  ctx.fillStyle = seed;
  ctx.beginPath();
  for (const [sx, sy] of [[-0.42, -0.12], [0.42, -0.12], [0, 0.2], [-0.24, 0.5], [0.24, 0.5]] as const) { ctx.moveTo(sx * r + r * 0.09, sy * r); ctx.ellipse(sx * r, sy * r, r * 0.07, r * 0.11, 0, 0, TAU); }
  ctx.fill();
  ctx.fillStyle = leaf;
  ctx.beginPath();
  ctx.ellipse(-r * 0.4, -r * 0.72, r * 0.42, r * 0.17, 0.35, 0, TAU);
  ctx.ellipse(r * 0.4, -r * 0.72, r * 0.42, r * 0.17, -0.35, 0, TAU);
  ctx.ellipse(0, -r * 0.9, r * 0.14, r * 0.3, 0, 0, TAU);
  ctx.fill();
}

/* The Runner's acorn (runner/render/renderer.ts) */

export function runnerAcorn(ctx: CanvasRenderingContext2D, r: number, body: string, shade: string, cap: string) {
  ctx.fillStyle = shade;
  ctx.beginPath(); ctx.ellipse(r * 0.08, r * 0.2, r * 0.66, r * 0.8, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.ellipse(-r * 0.04, r * 0.14, r * 0.6, r * 0.76, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = cap;
  ctx.beginPath(); ctx.ellipse(0, -r * 0.42, r * 0.8, r * 0.42, 0, Math.PI, TAU); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.roundRect(-r * 0.08, -r * 1.06, r * 0.16, r * 0.34, r * 0.08); ctx.fill();
}

/* The Rocket's firefly (rocket/render/renderer.ts `drawItem`), with its beat and flap at rest */

export function firefly(ctx: CanvasRenderingContext2D, cell: number, glow: string, wing: string, body: string) {
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(0, 0, cell * 0.34, 0, TAU); ctx.fill();
  ctx.fillStyle = wing;
  ctx.beginPath();
  ctx.ellipse(-cell * 0.1, -cell * 0.11, cell * 0.11, cell * 0.07, -0.5, 0, TAU);
  ctx.ellipse(cell * 0.1, -cell * 0.11, cell * 0.11, cell * 0.07, 0.5, 0, TAU);
  ctx.fill();
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.arc(0, 0, cell * 0.14, 0, TAU); ctx.fill();
}

/** The Rocket's ring half (`drawRing`). */
export function ringHalf(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, near: boolean, color: string, width: number) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, near ? -Math.PI / 2 : Math.PI / 2, near ? Math.PI / 2 : Math.PI * 1.5);
  ctx.stroke();
}

/* The Cloud's raindrop (cloud/render/renderer.ts) */

export function drop(ctx: CanvasRenderingContext2D, r: number, body: string, glint: string) {
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -r * 1.15);
  ctx.bezierCurveTo(r * 0.3, -r * 0.5, r * 0.85, -r * 0.1, r * 0.85, r * 0.35);
  ctx.arc(0, r * 0.35, r * 0.85, 0, Math.PI);
  ctx.bezierCurveTo(-r * 0.85, -r * 0.1, -r * 0.3, -r * 0.5, 0, -r * 1.15);
  ctx.fill();
  ctx.fillStyle = glint;
  ctx.beginPath(); ctx.ellipse(-r * 0.32, r * 0.3, r * 0.16, r * 0.28, 0.4, 0, TAU); ctx.fill();
}

/* The shared power token as it was (kit/token.ts before D-179) */

export function powerToken(ctx: CanvasRenderingContext2D, r: number, sign: 'shield' | 'magnet' | 'slow' | 'double', color: string, white: string, font: string) {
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
      ctx.lineCap = 'butt';
      ctx.lineWidth = r * 0.3;
      ctx.beginPath();
      ctx.moveTo(-r * 0.34, -r * 0.42); ctx.lineTo(-r * 0.34, r * 0.06);
      ctx.arc(0, r * 0.06, r * 0.34, Math.PI, 0, true);
      ctx.lineTo(r * 0.34, -r * 0.42);
      ctx.stroke();
      break;
    case 'slow':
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

/* The Hills' acorn (hills/render/renderer.ts) */

/** An acorn about the origin, `r` pixels to its half height: the nut, its cap and a short stem. */
export function hillsAcorn(ctx: CanvasRenderingContext2D, r: number, nut: string, cap: string) {
  ctx.fillStyle = nut;
  ctx.beginPath();
  ctx.moveTo(-r * 0.62, -r * 0.15);
  ctx.bezierCurveTo(-r * 0.62, r * 0.55, -r * 0.2, r * 0.95, 0, r * 1.02);
  ctx.bezierCurveTo(r * 0.2, r * 0.95, r * 0.62, r * 0.55, r * 0.62, -r * 0.15);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = cap;
  ctx.beginPath();
  ctx.moveTo(-r * 0.78, -r * 0.08);
  ctx.bezierCurveTo(-r * 0.78, -r * 0.75, -r * 0.35, -r * 0.95, 0, -r * 0.95);
  ctx.bezierCurveTo(r * 0.35, -r * 0.95, r * 0.78, -r * 0.75, r * 0.78, -r * 0.08);
  ctx.quadraticCurveTo(r * 0.78, r * 0.06, r * 0.64, r * 0.06);
  ctx.lineTo(-r * 0.64, r * 0.06);
  ctx.quadraticCurveTo(-r * 0.78, r * 0.06, -r * 0.78, -r * 0.08);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath(); ctx.roundRect(-r * 0.09, -r * 1.22, r * 0.18, r * 0.36, r * 0.08); ctx.fill();
}
