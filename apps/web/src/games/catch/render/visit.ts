import type { OwnSign } from '../../kit/token';
import type { Palette } from './palette';

type G = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

/** The trampoline's sign: a ball over a sagging cloth on its two legs, and the arc it has flown. */
export const bounceSign: OwnSign = (ctx, r, ink) => {
  ctx.lineWidth = r * 0.17;
  ctx.beginPath();
  ctx.moveTo(-r * 0.52, r * 0.5); ctx.lineTo(-r * 0.52, r * 0.16); ctx.quadraticCurveTo(0, r * 0.52, r * 0.52, r * 0.16); ctx.lineTo(r * 0.52, r * 0.5);
  ctx.moveTo(-r * 0.2, -r * 0.1); ctx.lineTo(0, -r * 0.0); ctx.lineTo(r * 0.2, -r * 0.1);
  ctx.stroke();
  ctx.fillStyle = ink;
  ctx.beginPath(); ctx.arc(0, -r * 0.4, r * 0.2, 0, TAU); ctx.fill();
};

/** A place on the cloth that was just struck: where, and how deep it is now (below 0 it stands up). */
export interface Dent { x: number; d: number }

/** The trampoline along the grass, from `x0` to `x1` with its cloth at `y`: a striped cloth on short legs that gives where something lands. */
export function drawTrampoline(ctx: G, pal: Palette, x0: number, x1: number, y: number, u: number, dents: readonly Dent[]): void {
  const t = pal.power.bounce;
  const n = Math.max(12, Math.round((x1 - x0) / (u * 0.3)));
  const at = (i: number): [number, number] => {
    const x = x0 + ((x1 - x0) * i) / n;
    let dy = 0;
    if (i > 0 && i < n) for (const d of dents) dy += d.d * Math.exp(-(((x - d.x) / (u * 0.75)) ** 2));
    return [x, y + dy];
  };
  // legs
  ctx.strokeStyle = pal.guest.ink;
  ctx.lineCap = 'round';
  ctx.lineWidth = u * 0.12;
  const legs = Math.max(2, Math.round((x1 - x0) / (u * 2.6)));
  ctx.beginPath();
  for (let i = 0; i <= legs; i++) { const x = x0 + ((x1 - x0) * i) / legs; ctx.moveTo(x, y + u * 0.05); ctx.lineTo(x + (i ? (i === legs ? u * 0.12 : 0) : -u * 0.12), y + u * 0.5); }
  ctx.stroke();
  // the cloth, and its lighter stripes
  ctx.lineCap = 'butt';
  ctx.lineJoin = 'round';
  for (const [color, w, dy] of [[t.edge, 0.3, 0.05], [t.face, 0.24, 0]] as const) {
    ctx.strokeStyle = color;
    ctx.lineWidth = u * w;
    ctx.beginPath();
    for (let i = 0; i <= n; i++) { const [x, cy] = at(i); if (i) ctx.lineTo(x, cy + u * dy); else ctx.moveTo(x, cy + u * dy); }
    ctx.stroke();
  }
  ctx.strokeStyle = pal.white;
  ctx.beginPath();
  for (let i = 1; i + 1 < n; i += 3) { const [a, b] = at(i); const [c, d] = at(i + 1); ctx.moveTo(a, b); ctx.lineTo(c, d); }
  ctx.stroke();
}

/** A stork flying to the right at (0, 0), `u` the drawing unit; with its melon still in its beak. `beat` is its wings' stroke, 0 to 1. */
export function drawStork(ctx: G, pal: Palette, u: number, beat: number, carries: boolean): void {
  const g = pal.guest;
  const line = (w: number, color: string, ...p: number[]) => { ctx.strokeStyle = color; ctx.lineWidth = u * w; ctx.beginPath(); ctx.moveTo(p[0]! * u, p[1]! * u); for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i]! * u, p[i + 1]! * u); ctx.stroke(); };
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const up = 1 - 2 * beat;
  const wing = (k: number, tone: string, tip: string) => {
    const y = -up * 1.35 * k;
    ctx.fillStyle = tone;
    ctx.beginPath(); ctx.moveTo(0.42 * u, -0.1 * u); ctx.quadraticCurveTo(0.3 * u, y * u * 0.7, -0.15 * u, y * u); ctx.lineTo(-0.75 * u, y * u * 0.86); ctx.quadraticCurveTo(-0.62 * u, y * u * 0.3, -0.5 * u, 0.05 * u); ctx.closePath(); ctx.fill();
    // the dark flight feathers
    ctx.fillStyle = tip;
    ctx.beginPath(); ctx.moveTo(-0.15 * u, y * u); ctx.lineTo(-0.86 * u, y * u * 0.98); ctx.lineTo(-0.98 * u, y * u * 0.72); ctx.quadraticCurveTo(-0.8 * u, y * u * 0.3, -0.62 * u, 0.02 * u); ctx.quadraticCurveTo(-0.52 * u, y * u * 0.45, -0.32 * u, y * u * 0.72); ctx.closePath(); ctx.fill();
  };
  const beak = pal.fruit.carrot;
  line(0.07, beak, -0.6, 0.12, -1.55, 0.3);
  line(0.07, beak, -0.6, 0.06, -1.5, 0.18);
  wing(0.82, g.wing === pal.white ? pal.wind : g.wing, g.ink);
  // the body and the long neck, with a darker underside
  ctx.fillStyle = pal.cloud === pal.white ? pal.sky : g.wing;
  ctx.beginPath(); ctx.ellipse(-0.05 * u, 0.09 * u, 0.74 * u, 0.33 * u, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = pal.white;
  ctx.beginPath(); ctx.ellipse(-0.05 * u, 0.03 * u, 0.74 * u, 0.29 * u, 0, 0, TAU); ctx.fill();
  line(0.19, pal.white, 0.5, -0.04, 0.88, -0.2, 1.12, -0.24);
  ctx.fillStyle = pal.white;
  ctx.beginPath(); ctx.arc(1.2 * u, -0.27 * u, 0.19 * u, 0, TAU); ctx.fill();
  ctx.fillStyle = beak;
  ctx.beginPath(); ctx.moveTo(1.34 * u, -0.36 * u); ctx.lineTo(1.98 * u, -0.16 * u); ctx.lineTo(1.34 * u, -0.18 * u); ctx.closePath(); ctx.fill();
  ctx.fillStyle = g.ink;
  ctx.beginPath(); ctx.arc(1.25 * u, -0.3 * u, 0.045 * u, 0, TAU); ctx.fill();
  wing(1, pal.white, g.ink);
  if (carries) { line(0.05, pal.leaf.edge, 1.75, -0.2, 1.75, 0.35); ctx.save(); ctx.translate(1.75 * u, 0.85 * u); drawMelon(ctx, pal, u * 0.58, 0, false); ctx.restore(); }
}

/** The melon, `r` its radius, about its middle: striped, on a big leaf that lets it down softly. */
export function drawMelon(ctx: G, pal: Palette, r: number, tilt: number, leaf: boolean): void {
  const deep = pal.leaf.edge;
  ctx.save();
  ctx.rotate(tilt);
  ctx.lineCap = 'round';
  if (leaf) {
    ctx.strokeStyle = deep;
    ctx.lineWidth = r * 0.09;
    ctx.beginPath(); for (const x of [-1.25, -0.45, 0.45, 1.25]) { ctx.moveTo(0, -r * 0.8); ctx.lineTo(x * r, -r * (Math.abs(x) > 1 ? 2 : 2.3)); } ctx.stroke();
    ctx.fillStyle = pal.umbrella.edge;
    ctx.beginPath(); ctx.moveTo(-1.75 * r, -1.75 * r); ctx.quadraticCurveTo(-1.1 * r, -3.6 * r, 0.3 * r, -3.35 * r); ctx.quadraticCurveTo(1.5 * r, -3.2 * r, 1.85 * r, -1.75 * r); ctx.quadraticCurveTo(0, -2.55 * r, -1.75 * r, -1.75 * r); ctx.fill();
    ctx.fillStyle = pal.umbrella.face;
    ctx.beginPath(); ctx.moveTo(-1.75 * r, -1.82 * r); ctx.quadraticCurveTo(-1.1 * r, -3.6 * r, 0.3 * r, -3.35 * r); ctx.quadraticCurveTo(1.5 * r, -3.2 * r, 1.85 * r, -1.82 * r); ctx.quadraticCurveTo(0, -2.8 * r, -1.75 * r, -1.82 * r); ctx.fill();
    ctx.strokeStyle = pal.umbrella.light;
    ctx.lineWidth = r * 0.08;
    ctx.beginPath(); ctx.moveTo(-1.3 * r, -2.15 * r); ctx.quadraticCurveTo(0, -3.15 * r, 1.4 * r, -2.2 * r); ctx.stroke();
  }
  const rx = r * 1.12;
  ctx.fillStyle = deep;
  ctx.beginPath(); ctx.ellipse(0, r * 0.06, rx, r, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = pal.power.wide.face;
  ctx.beginPath(); ctx.ellipse(0, 0, rx, r * 0.95, 0, 0, TAU); ctx.fill();
  // its stripes, each a little wavy, bending round it
  ctx.strokeStyle = deep;
  ctx.lineWidth = r * 0.2;
  ctx.beginPath();
  for (const k of [-0.66, -0.24, 0.2, 0.62]) { ctx.moveTo(k * rx * 0.45, -r * 0.82); ctx.quadraticCurveTo(k * rx * 1.62, -r * 0.1, k * rx * 0.5, r * 0.8); }
  ctx.stroke();
  ctx.strokeStyle = pal.stick;
  ctx.lineWidth = r * 0.14;
  ctx.beginPath(); ctx.moveTo(0, -r * 0.9); ctx.quadraticCurveTo(r * 0.02, -r * 1.12, r * 0.18, -r * 1.16); ctx.stroke();
  ctx.fillStyle = pal.white;
  ctx.globalAlpha *= 0.6;
  ctx.beginPath(); ctx.ellipse(-rx * 0.45, -r * 0.45, r * 0.2, r * 0.12, -0.7, 0, TAU); ctx.fill();
  ctx.restore();
}
