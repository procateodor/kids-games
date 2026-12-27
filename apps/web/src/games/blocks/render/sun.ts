import type { Palette } from './palette';

/**
 * The sunflower (D-283): it stands higher than anything else on the plot, looks at the patch in hand as if that were the
 * sun, and when its bed is picked it goes once round, fills its cheeks and spits its seeds along the bed that crosses
 * there. Drawn live (there are seldom more than three), about its own middle, `u` a cell's side.
 */
const TAU = Math.PI * 2;
const PETALS = 11;

export interface SunFace {
  /** Which way it looks, from -1 to 1 each. */
  x: number;
  y: number;
  /** 0 a smile, 1 a wide open mouth (its bed is about to be done), 2 cheeks full and lips round (it sows). */
  mouth: 0 | 1 | 2;
  /** Its eyes, 0 open to 1 shut. */
  blink: number;
  /** How far round its petals are. */
  turn: number;
}

export function drawSun(g: CanvasRenderingContext2D, pal: Palette, u: number, f: SunFace) {
  const { sunPetal, sunDisc } = pal;
  // two rings of petals over their own lip
  for (let pass = 0; pass < 3; pass++) {
    const off = pass === 0 ? u * 0.04 : 0;
    const [far, long, wide] = pass === 2 ? [0.29, 0.13, 0.075] : [0.375, 0.18, 0.115];
    g.fillStyle = sunPetal[pass === 0 ? 1 : pass === 1 ? 0 : 2]!;
    g.beginPath();
    for (let i = 0; i < PETALS; i++) {
      const a = f.turn + ((i + (pass === 2 ? 0.5 : 0)) / PETALS) * TAU - Math.PI / 2;
      const x = Math.cos(a) * far * u;
      const y = Math.sin(a) * far * u + off;
      g.moveTo(x + Math.cos(a) * long * u, y + Math.sin(a) * long * u);
      g.ellipse(x, y, long * u, wide * u, a, 0, TAU);
    }
    g.fill();
  }
  const r = u * 0.285;
  g.fillStyle = sunDisc[1];
  g.beginPath(); g.arc(0, u * 0.02, r, 0, TAU); g.fill();
  g.fillStyle = sunDisc[0];
  g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill();
  // the face looks where the patch is
  const fx = f.x * r * 0.2;
  const fy = f.y * r * 0.16;
  const wide = f.mouth === 1 ? 1.14 : 1;
  g.fillStyle = pal.eye;
  g.beginPath();
  for (const s of [-1, 1]) { const ex = fx + s * r * 0.36; g.moveTo(ex + r * 0.25 * wide, fy - r * 0.2); g.ellipse(ex, fy - r * 0.2, r * 0.25 * wide, r * 0.31 * wide * (1 - 0.92 * f.blink), 0, 0, TAU); }
  g.fill();
  if (f.blink < 0.6) {
    g.fillStyle = pal.pupil;
    g.beginPath();
    for (const s of [-1, 1]) { const ex = fx + s * r * 0.36 + f.x * r * 0.1; const ey = fy - r * 0.18 + f.y * r * 0.13; g.moveTo(ex + r * 0.145, ey); g.arc(ex, ey, r * 0.145, 0, TAU); }
    g.fill();
  }
  g.fillStyle = pal.blush;
  g.beginPath();
  const full = f.mouth === 2 ? 1.75 : 1;
  for (const s of [-1, 1]) { const cx = fx + s * r * (f.mouth === 2 ? 0.56 : 0.6); g.moveTo(cx + r * 0.15 * full, fy + r * 0.28); g.ellipse(cx, fy + r * 0.28, r * 0.15 * full, r * 0.1 * full, 0, 0, TAU); }
  g.fill();
  g.fillStyle = g.strokeStyle = pal.eye;
  g.lineWidth = Math.max(1, r * 0.13);
  g.lineCap = 'round';
  g.beginPath();
  if (f.mouth === 0) { g.arc(fx, fy + r * 0.22, r * 0.22, 0.25, Math.PI - 0.25); g.stroke(); }
  else if (f.mouth === 1) { g.moveTo(fx - r * 0.26, fy + r * 0.24); g.quadraticCurveTo(fx, fy + r * 0.2, fx + r * 0.26, fy + r * 0.24); g.quadraticCurveTo(fx + r * 0.2, fy + r * 0.7, fx, fy + r * 0.7); g.quadraticCurveTo(fx - r * 0.2, fy + r * 0.7, fx - r * 0.26, fy + r * 0.24); g.fill(); }
  else { g.ellipse(fx + f.x * r * 0.1, fy + r * 0.4, r * 0.13, r * 0.15, 0, 0, TAU); g.fill(); }
}

/** A sunflower's seed about (x, y), its point up at turn 0. */
export function drawSeed(g: CanvasRenderingContext2D, pal: Palette, x: number, y: number, r: number, turn: number) {
  g.save();
  g.translate(x, y); g.rotate(turn);
  g.fillStyle = pal.sunDisc[1];
  g.beginPath(); g.moveTo(0, -r * 1.25); g.bezierCurveTo(r * 0.95, -r * 0.4, r * 0.85, r, 0, r); g.bezierCurveTo(-r * 0.85, r, -r * 0.95, -r * 0.4, 0, -r * 1.25); g.fill();
  g.strokeStyle = pal.eye; g.lineWidth = Math.max(0.8, r * 0.22); g.lineCap = 'round';
  g.beginPath(); g.moveTo(-r * 0.24, -r * 0.3); g.lineTo(-r * 0.22, r * 0.5); g.moveTo(r * 0.24, -r * 0.3); g.lineTo(r * 0.22, r * 0.5); g.stroke();
  g.restore();
}

/** What comes up where a seed fell: a small sunflower on two leaves, `u` a cell's side, about its foot. */
export function drawSprout(g: CanvasRenderingContext2D, pal: Palette, u: number) {
  g.fillStyle = pal.sunLeaf[1];
  g.beginPath(); g.roundRect(-u * 0.035, -u * 0.42, u * 0.07, u * 0.42, u * 0.03);
  for (const s of [-1, 1]) { g.moveTo(s * u * 0.16 + u * 0.15, -u * 0.12); g.ellipse(s * u * 0.16, -u * 0.12, u * 0.16, u * 0.075, s * -0.5, 0, TAU); }
  g.fill();
  g.fillStyle = pal.sunPetal[0];
  g.beginPath();
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; const x = Math.cos(a) * u * 0.15; const y = -u * 0.5 + Math.sin(a) * u * 0.15; g.moveTo(x + u * 0.09, y); g.arc(x, y, u * 0.09, 0, TAU); }
  g.fill();
  g.fillStyle = pal.sunDisc[0];
  g.beginPath(); g.arc(0, -u * 0.5, u * 0.115, 0, TAU); g.fill();
}
