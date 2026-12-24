import { TAU, noise, starPath } from '../../kit/canvas';
import type { Fine } from './art';
import type { Palette, Scene, Tone } from './palette';
import type { Frame } from './scene';

/**
 * The Tournament's finer drawing, in a file of its own that comes just after the game (the plain drawing of scene.ts
 * and art.ts stands in until it does, and is all a test sees): the twelve leagues' places painted once into a kept
 * picture (`place`), what moves in them drawn over it each frame (`live`), and what each tier adds to the gear, so a
 * dearer thing is told from a cheaper one by its shape and its sign, not by its colour alone.
 */
type Ctx = CanvasRenderingContext2D;

const sin = Math.sin;
const cos = Math.cos;
function ell(ctx: Ctx, x: number, y: number, rx: number, ry: number, rot = 0): void {
  ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, TAU); ctx.fill();
}
function poly(ctx: Ctx, ...p: number[]): void {
  ctx.beginPath(); ctx.moveTo(p[0]!, p[1]!);
  for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i]!, p[i + 1]!);
  ctx.closePath(); ctx.fill();
}
function rr(ctx: Ctx, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill();
}
function line(ctx: Ctx, ax: number, ay: number, bx: number, by: number, w: number): void {
  ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
}
/** A light or a shade laid over what is there. */
function veil(ctx: Ctx, color: string, k: number, paint: () => void): void {
  const a = ctx.globalAlpha; ctx.globalAlpha = a * k; ctx.fillStyle = color; ctx.strokeStyle = color; paint(); ctx.globalAlpha = a;
}

/* ------------------------------ the places ------------------------------ */

/** A leafy tree standing at (x, y): a trunk, a crown of three rounds, its light and its shade, and maybe fruit. */
function tree(ctx: Ctx, x: number, y: number, r: number, leaf: string, pal: Palette, fruit?: string): void {
  veil(ctx, pal.eye, 0.1, () => ell(ctx, x, y, r * 0.8, r * 0.12));
  ctx.fillStyle = pal.bark; poly(ctx, x - r * 0.15, y, x - r * 0.09, y - r * 0.9, x + r * 0.09, y - r * 0.9, x + r * 0.15, y);
  ctx.strokeStyle = pal.bark; line(ctx, x, y - r * 0.6, x + r * 0.3, y - r * 0.95, r * 0.08);
  const crown = (): void => { ell(ctx, x - r * 0.5, y - r * 1.15, r * 0.56, r * 0.5); ell(ctx, x + r * 0.5, y - r * 1.2, r * 0.56, r * 0.52); ell(ctx, x, y - r * 1.65, r * 0.72, r * 0.66); };
  ctx.fillStyle = leaf; crown();
  veil(ctx, pal.eye, 0.12, () => { ell(ctx, x - r * 0.42, y - r * 0.92, r * 0.46, r * 0.24); ell(ctx, x + r * 0.5, y - r * 0.96, r * 0.46, r * 0.24); });
  veil(ctx, pal.white, 0.2, () => { ell(ctx, x - r * 0.18, y - r * 1.92, r * 0.34, r * 0.22, -0.4); ell(ctx, x + r * 0.62, y - r * 1.42, r * 0.2, r * 0.13, 0.3); });
  if (fruit) { ctx.fillStyle = fruit; for (let i = 0; i < 7; i++) ell(ctx, x + r * (-0.72 + ((i * 0.41) % 1.5)), y - r * (0.95 + ((i * 0.37) % 1)), r * 0.09, r * 0.09); }
}
function pine(ctx: Ctx, x: number, y: number, h: number, leaf: string, pal: Palette, snow = false): void {
  veil(ctx, pal.eye, 0.1, () => ell(ctx, x, y, h * 0.24, h * 0.03));
  ctx.fillStyle = pal.bark; ctx.fillRect(x - h * 0.04, y - h * 0.18, h * 0.08, h * 0.18);
  for (let i = 0; i < 3; i++) {
    const w = h * (0.3 - i * 0.065);
    const b = y - h * (0.13 + i * 0.25);
    const t = b - h * 0.4;
    ctx.fillStyle = leaf; ctx.beginPath(); ctx.moveTo(x - w, b); ctx.quadraticCurveTo(x, b + h * 0.06, x + w, b); ctx.lineTo(x, t); ctx.closePath(); ctx.fill();
    veil(ctx, pal.eye, 0.13, () => { ctx.beginPath(); ctx.moveTo(x + w, b); ctx.quadraticCurveTo(x + w * 0.4, b + h * 0.03, x + w * 0.1, b + h * 0.03); ctx.lineTo(x, t); ctx.closePath(); ctx.fill(); });
    if (snow) veil(ctx, pal.white, 0.75, () => poly(ctx, x - w * 0.36, t + h * 0.145, x, t, x + w * 0.36, t + h * 0.145, x + w * 0.12, t + h * 0.11, x - w * 0.1, t + h * 0.16));
  }
}
/** A round bush, or a boulder in another colour: a dome with a light. */
function dome(ctx: Ctx, x: number, y: number, w: number, h: number, color: string, pal: Palette): void {
  ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(x, y, w, h, 0, Math.PI, 0); ctx.closePath(); ctx.fill();
  veil(ctx, pal.eye, 0.12, () => { ctx.beginPath(); ctx.moveTo(x - w, y); ctx.quadraticCurveTo(x, y - h * 0.5, x + w, y); ctx.closePath(); ctx.fill(); });
  veil(ctx, pal.white, 0.22, () => ell(ctx, x - w * 0.3, y - h * 0.66, w * 0.28, h * 0.14, -0.3));
}
function tuft(ctx: Ctx, x: number, y: number, s: number): void {
  poly(ctx, x - s * 0.5, y, x - s * 0.75, y - s * 0.8, x - s * 0.2, y); poly(ctx, x - s * 0.24, y, x, y - s * 1.15, x + s * 0.24, y); poly(ctx, x + s * 0.2, y, x + s * 0.75, y - s * 0.8, x + s * 0.5, y);
}
function flower(ctx: Ctx, x: number, y: number, s: number, color: string, stem: string, pal: Palette): void {
  ctx.strokeStyle = stem; line(ctx, x, y, x, y - s * 1.6, s * 0.22);
  ctx.fillStyle = color; for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU - Math.PI / 2; ell(ctx, x + cos(a) * s * 0.44, y - s * 1.6 + sin(a) * s * 0.44, s * 0.32, s * 0.32); }
  ctx.fillStyle = pal.star; ell(ctx, x, y - s * 1.6, s * 0.26, s * 0.26);
}
/** A reed mace: its stem, two leaves and the brown head. */
function mace(ctx: Ctx, x: number, y: number, h: number, w: number, stem: string, head: string, lean = 0): void {
  ctx.strokeStyle = stem; line(ctx, x, y, x + lean, y - h, w * 0.6);
  ctx.fillStyle = stem; poly(ctx, x - w * 0.4, y, x - w * 2.6, y - h * 0.62, x + w * 0.4, y); poly(ctx, x - w * 0.4, y, x + w * 2.8, y - h * 0.5, x + w * 0.4, y);
  ctx.strokeStyle = head; line(ctx, x + lean * 0.86, y - h * 0.84, x + lean, y - h, w * 1.7);
}
function hill(ctx: Ctx, x: number, y: number, w: number, h: number, color: string, pal: Palette): void {
  ctx.fillStyle = color; ell(ctx, x, y, w, h);
  veil(ctx, pal.white, 0.12, () => { ctx.beginPath(); ctx.ellipse(x - w * 0.14, y - h * 0.05, w * 0.74, h * 0.84, 0, Math.PI, 0); ctx.closePath(); ctx.fill(); });
}
function mountain(ctx: Ctx, x: number, y: number, h: number, color: string, cap: string, pal: Palette): void {
  ctx.fillStyle = color; poly(ctx, x - h * 0.8, y, x - h * 0.3, y - h * 0.62, x - h * 0.16, y - h * 0.7, x, y - h, x + h * 0.2, y - h * 0.68, x + h * 0.36, y - h * 0.6, x + h * 0.84, y);
  veil(ctx, pal.eye, 0.12, () => poly(ctx, x, y - h, x + h * 0.2, y - h * 0.68, x + h * 0.36, y - h * 0.6, x + h * 0.84, y, x + h * 0.2, y, x + h * 0.06, y - h * 0.5));
  ctx.fillStyle = cap; poly(ctx, x - h * 0.2, y - h * 0.68, x - h * 0.16, y - h * 0.7, x, y - h, x + h * 0.19, y - h * 0.7, x + h * 0.11, y - h * 0.63, x + h * 0.03, y - h * 0.72, x - h * 0.06, y - h * 0.6, x - h * 0.13, y - h * 0.68);
}
function house(ctx: Ctx, x: number, y: number, S: number, wall: string, roof: string, wood: string, pal: Palette): void {
  ctx.fillStyle = wall; ctx.fillRect(x - S * 0.85, y - S * 1.4, S * 1.7, S * 1.4);
  ctx.strokeStyle = wood; line(ctx, x - S * 0.85, y - S * 0.7, x + S * 0.85, y - S * 0.7, S * 0.08);
  ctx.fillStyle = roof; poly(ctx, x - S * 1.1, y - S * 1.34, x - S * 0.1, y - S * 2.2, x + S * 0.1, y - S * 2.2, x + S * 1.1, y - S * 1.34);
  veil(ctx, pal.eye, 0.14, () => { for (let i = 0; i < 3; i++) line(ctx, x - S * (0.88 - i * 0.26), y - S * (1.52 + i * 0.22), x + S * (0.88 - i * 0.26), y - S * (1.52 + i * 0.22), S * 0.045); });
  ctx.fillStyle = wood; rr(ctx, x + S * 0.2, y - S * 0.62, S * 0.4, S * 0.62, S * 0.16);
  ctx.fillStyle = pal.star; rr(ctx, x - S * 0.5, y - S * 1.2, S * 0.38, S * 0.36, S * 0.06);
  ctx.strokeStyle = wood; ctx.lineWidth = S * 0.06; ctx.strokeRect(x - S * 0.5, y - S * 1.2, S * 0.38, S * 0.36); line(ctx, x - S * 0.31, y - S * 1.2, x - S * 0.31, y - S * 0.84, S * 0.05);
}
/** Where the mill's wheel is (its middle), for the still part and the turning one alike. */
const wheelAt = (f: Frame): [number, number] => [f.l + (f.r - f.l) * 0.84 - f.S * 1.35, f.bankY - f.S * 0.72];

/** All that stands still in a league's place, from side to side: painted once for a size and a theme. */
function place(ctx: Ctx, league: number, f: Frame, pal: Palette): void {
  const sc = pal.scenes[league]!;
  const { S, horizon: hz, bankY, l, t, r, b } = f;
  const w = r - l;
  const at = (k: number): number => l + w * k;
  // (what is counted by the width: a wide screen has more of it, not the same few things spread thin)
  const wide = Math.max(1, Math.round(w / (S * 9)));
  ctx.fillStyle = sc.sky; ctx.fillRect(l, t, w, hz - t + 2);
  veil(ctx, sc.glow, 0.34, () => { ctx.beginPath(); ctx.ellipse(l + w * 0.5, hz + S * 0.4, w * 0.78, (hz - t) * 0.62 + S, 0, 0, TAU); ctx.fill(); });
  veil(ctx, sc.glow, 0.4, () => { ctx.beginPath(); ctx.ellipse(l + w * 0.5, hz + S * 0.4, w * 0.7, (hz - t) * 0.3 + S, 0, 0, TAU); ctx.fill(); });
  // the sun in its ring of light (the moon at night, with its seas)
  const sx = l + w * 0.82;
  const sy = t + (hz - t) * 0.34;
  veil(ctx, league === 10 ? sc.accent2 : pal.star, 0.16, () => ell(ctx, sx, sy, S * 1.25, S * 1.25));
  ctx.fillStyle = league === 10 ? sc.accent : sc.glow; ell(ctx, sx, sy, S * 0.82, S * 0.82);
  if (league === 10) veil(ctx, pal.eye, 0.12, () => { ell(ctx, sx - S * 0.3, sy - S * 0.2, S * 0.2, S * 0.17); ell(ctx, sx + S * 0.24, sy + S * 0.2, S * 0.26, S * 0.2); ell(ctx, sx + S * 0.28, sy - S * 0.38, S * 0.12, S * 0.1); });
  else veil(ctx, pal.star, 0.34, () => ell(ctx, sx, sy, S * 0.7, S * 0.7));

  // far off
  if (league === 8) for (let i = 0; i < 3 + wide; i++) mountain(ctx, at((i + 0.4) / (3 + wide)), hz + S * 0.4, S * (3.1 + (i % 2) * 1.2), i % 2 ? sc.far : sc.accent2, sc.accent, pal);
  else if (league === 5) { for (let i = 0; i < 2 + wide; i++) mountain(ctx, at((i + 0.3) / (2 + wide)), hz + S * 0.5, S * (2 + (i % 2) * 0.9), sc.far, sc.glow, pal); }
  else { hill(ctx, l + w * 0.86, hz + S * 0.6, w * 0.4, S * 1.9, sc.far, pal); hill(ctx, l + w * 0.16, hz + S * 0.5, w * 0.36, S * 1.5, sc.far, pal); }
  if (league === 0 || league === 6 || league === 7 || league === 11) veil(ctx, sc.bankEdge, 0.5, () => { for (let i = 0; i < 6 * wide; i++) { const k = noise(i * 3.3 + league); const x = at(0.62 + k * 0.4); ell(ctx, x, hz - S * (0.1 + 0.9 * sin(clampTo((x - at(0.46)) / (w * 0.8)) * Math.PI)), S * 0.13, S * 0.16); } });
  ctx.fillStyle = sc.mid; ctx.fillRect(l, hz, w, bankY - hz);
  veil(ctx, pal.white, 0.1, () => { ctx.beginPath(); ctx.ellipse(l + w * 0.3, hz + S * 0.62, w * 0.5, S * 0.34, 0, 0, TAU); ctx.fill(); });

  scenery(ctx, league, f, sc, pal, at, wide);

  // the near bank: its grass, its tufts and flowers, the earth of its edge
  ctx.fillStyle = sc.bank; ctx.beginPath(); ctx.moveTo(l, bankY);
  const waves = 7 * wide;
  ctx.lineTo(l, bankY - S * 0.5);
  for (let i = 0; i < waves; i++) ctx.quadraticCurveTo(at((i + 0.5) / waves), bankY - S * (0.5 + (i % 2 ? 0.14 : -0.04)), at((i + 1) / waves), bankY - S * 0.5);
  ctx.lineTo(r, bankY); ctx.closePath(); ctx.fill();
  if (league !== 9) {
    ctx.fillStyle = sc.bankEdge;
    for (let i = 0; i < 10 * wide; i++) tuft(ctx, at(noise(i * 6.7 + league * 1.3)), bankY - S * (0.06 + noise(i * 2.1) * 0.3), S * 0.12);
    for (let i = 0; i < 5 * wide; i++) flower(ctx, at(noise(i * 8.9 + league * 2.7 + 4)), bankY - S * (0.04 + noise(i * 5.1) * 0.2), S * 0.1, league === 10 ? sc.accent2 : pal.confetti[(i * 2 + league) % 6]!, sc.bankEdge, pal);
  }
  // the pond: the bank's foot, its likeness in the water, the deep with a soft edge
  ctx.fillStyle = sc.water; ctx.fillRect(l, bankY, w, b - bankY);
  veil(ctx, sc.bank, 0.34, () => { ctx.beginPath(); ctx.moveTo(l, bankY); ctx.lineTo(l, bankY + S * 0.34); for (let i = 0; i < waves; i++) ctx.quadraticCurveTo(at((i + 0.5) / waves), bankY + S * (0.34 + (i % 2 ? 0.2 : -0.06)), at((i + 1) / waves), bankY + S * 0.34); ctx.lineTo(r, bankY); ctx.closePath(); ctx.fill(); });
  ctx.fillStyle = sc.bankEdge; ctx.fillRect(l, bankY - S * 0.07, w, S * 0.15);
  veil(ctx, sc.line, 0.7, () => ctx.fillRect(l, bankY + S * 0.08, w, S * 0.045));
  const deep = f.waterY + S * 0.75;
  if (b > deep) {
    ctx.fillStyle = sc.deep; ctx.beginPath(); ctx.moveTo(l, b); ctx.lineTo(l, deep);
    for (let i = 0; i < 4; i++) ctx.quadraticCurveTo(at((i + 0.5) / 4), deep + S * (i % 2 ? 0.3 : -0.3), at((i + 1) / 4), deep);
    ctx.lineTo(r, b); ctx.closePath(); ctx.fill();
    veil(ctx, pal.eye, 0.07, () => { ctx.beginPath(); ctx.moveTo(l, b); ctx.lineTo(l, deep + S * 1.5); for (let i = 0; i < 4; i++) ctx.quadraticCurveTo(at((i + 0.5) / 4), deep + S * (1.5 + (i % 2 ? -0.35 : 0.35)), at((i + 1) / 4), deep + S * 1.5); ctx.lineTo(r, b); ctx.closePath(); ctx.fill(); });
    // stones and weed on the bottom, a shell here and there
    for (let i = 0; i < 4 * wide; i++) {
      const x = at(noise(i * 7.7 + league + 0.4)); const y = deep + S * (0.6 + noise(i * 3.9 + 2) * 2.6);
      if (y > b) continue;
      veil(ctx, i % 2 ? pal.white : pal.eye, 0.09, () => { ell(ctx, x, y, S * 0.3, S * 0.15); ell(ctx, x + S * 0.34, y + S * 0.05, S * 0.16, S * 0.09); });
    }
  }
  // reeds in the near corners frame it
  if (league !== 9) for (const side of [0, 1]) for (let i = 0; i < 4; i++) {
    const x = side ? r - S * (0.08 + i * 0.24) : l + S * (0.08 + i * 0.24);
    mace(ctx, x, f.waterY + S * (0.55 + (i % 2) * 0.16), S * (1.1 - i * 0.17), S * 0.075, sc.bankEdge, pal.bark, (side ? -1 : 1) * S * 0.08);
  }
}
const clampTo = (k: number): number => Math.max(0, Math.min(1, k));

/** What each place is known for, the part of it that stands still. */
function scenery(ctx: Ctx, league: number, f: Frame, sc: Scene, pal: Palette, at: (k: number) => number, wide: number): void {
  const { S, horizon: hz, bankY } = f;
  switch (league) {
    case 0: // the meadow: two trees, a fence and flowers up to the knee
      tree(ctx, at(0.1), hz + S * 0.7, S * 0.95, sc.bank, pal); tree(ctx, at(0.92), hz + S * 0.6, S * 0.75, sc.bank, pal);
      ctx.strokeStyle = pal.ring;
      for (let i = 0; i < 12 * wide; i++) { const x = at((i + 0.5) / (12 * wide)); if (x > at(0.22) && x < at(0.82)) line(ctx, x, hz + S * 0.62, x, hz + S * 0.1, S * 0.09); }
      line(ctx, at(0.22), hz + S * 0.24, at(0.82), hz + S * 0.24, S * 0.06); line(ctx, at(0.22), hz + S * 0.46, at(0.82), hz + S * 0.46, S * 0.06);
      for (let i = 0; i < 9 * wide; i++) flower(ctx, at(noise(i * 3.1 + 1)), hz + S * (0.7 + 0.45 * noise(i * 7.7)), S * 0.09, i % 2 ? sc.accent : sc.accent2, sc.bankEdge, pal);
      break;
    case 1: // the mill, its race and sacks at the door
      house(ctx, at(0.84), bankY - S * 0.1, S, pal.ring, sc.accent2, sc.accent, pal);
      tree(ctx, at(0.1), hz + S * 0.7, S * 0.85, sc.bank, pal); dome(ctx, at(0.24), hz + S * 0.9, S * 0.5, S * 0.42, sc.bank, pal);
      for (let i = 0; i < 2; i++) { ctx.fillStyle = pal.plain.face; rr(ctx, at(0.84) - S * (0.7 - i * 0.36), bankY - S * 0.62, S * 0.32, S * 0.46, S * 0.12); ctx.strokeStyle = pal.plain.edge; line(ctx, at(0.84) - S * (0.64 - i * 0.36), bankY - S * 0.54, at(0.84) - S * (0.44 - i * 0.36), bankY - S * 0.54, S * 0.05); }
      break;
    case 2: { // the reed lake: water behind, and a fisher's hut on legs
      ctx.fillStyle = sc.water; ctx.beginPath(); ctx.ellipse(at(0.55), hz + S * 0.42, (f.r - f.l) * 0.36, S * 0.2, 0, 0, TAU); ctx.fill();
      const x = at(0.82);
      ctx.strokeStyle = sc.accent2; for (let i = 0; i < 3; i++) line(ctx, x + S * (i - 1) * 0.55, bankY - S * 0.2, x + S * (i - 1) * 0.5, bankY - S * 0.9, S * 0.09);
      ctx.fillStyle = sc.accent; rr(ctx, x - S * 0.75, bankY - S * 1.7, S * 1.5, S * 0.86, S * 0.06);
      ctx.fillStyle = sc.accent2; poly(ctx, x - S * 1, bankY - S * 1.62, x, bankY - S * 2.5, x + S * 1, bankY - S * 1.62); rr(ctx, x - S * 0.2, bankY - S * 1.42, S * 0.4, S * 0.58, S * 0.08);
      break;
    }
    case 3: // the creek in the forest: two rows of pines, a log and mushrooms
      for (let i = 0; i < 7 * wide; i++) pine(ctx, at((i + 0.2) / (7 * wide)), hz + S * 0.35, S * (1.9 + noise(i * 2.2) * 0.8), sc.accent, pal);
      for (let i = 0; i < 6 * wide; i++) pine(ctx, at((i + 0.6 + (noise(i * 4.4) - 0.5) * 0.4) / (6 * wide)), hz + S * 0.95, S * (2 + noise(i * 5.2) * 1), i % 2 ? sc.bankEdge : sc.bank, pal);
      for (let i = 0; i < 4 * wide; i++) { const x = at(noise(i * 9.3 + 3)); ctx.fillStyle = pal.white; ctx.fillRect(x - S * 0.04, bankY - S * 0.52, S * 0.08, S * 0.2); ctx.fillStyle = pal.confetti[0]!; ctx.beginPath(); ctx.ellipse(x, bankY - S * 0.48, S * 0.15, S * 0.15, 0, Math.PI, 0); ctx.fill(); }
      break;
    case 4: { // the beavers' dam: the lodge of sticks with its door, and the wall of logs
      const x = at(0.15);
      ctx.fillStyle = sc.accent; ctx.beginPath(); ctx.ellipse(x, bankY, S * 1.45, S * 1.5, 0, Math.PI, 0); ctx.fill();
      ctx.lineCap = 'round';
      for (let i = 0; i < 22; i++) { const a = Math.PI * (1.06 + 0.88 * noise(i * 4.7)); const d = S * (0.35 + noise(i * 2.9) * 0.95); const q = a + (noise(i * 8.1) - 0.5) * 2; ctx.strokeStyle = i % 3 ? sc.accent2 : pal.bark; line(ctx, x + cos(a) * d - cos(q) * S * 0.34, bankY + sin(a) * d - sin(q) * S * 0.2, x + cos(a) * d + cos(q) * S * 0.34, bankY + sin(a) * d + sin(q) * S * 0.2, S * 0.1); }
      ctx.fillStyle = pal.eye; ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.ellipse(x + S * 0.3, bankY - S * 0.1, S * 0.32, S * 0.42, 0, Math.PI, 0); ctx.fill(); ctx.globalAlpha = 1;
      for (let i = 0; i < 9; i++) { const lx = at(0.62) + S * ((i % 3) * 1.3 + (Math.floor(i / 3) % 2) * 0.5); const ly = bankY - S * (0.24 + Math.floor(i / 3) * 0.26); ctx.strokeStyle = i % 2 ? sc.accent : sc.accent2; line(ctx, lx, ly, lx + S * 1.1, ly, S * 0.24); ctx.fillStyle = pal.ring; ell(ctx, lx, ly, S * 0.08, S * 0.1); }
      tree(ctx, at(0.5), hz + S * 0.6, S * 0.7, sc.bank, pal);
      break;
    }
    case 5: // the hill tarn: boulders, a cairn, a few low pines
      for (let i = 0; i < 4 * wide; i++) pine(ctx, at(noise(i * 5.9 + 2)), hz + S * 0.6, S * (0.9 + noise(i) * 0.5), sc.bankEdge, pal);
      for (let i = 0; i < 6 * wide; i++) dome(ctx, at(noise(i * 6.1 + 4)), bankY - S * 0.3, S * (0.34 + noise(i * 3.3) * 0.4), S * (0.36 + noise(i * 1.7) * 0.35), i % 2 ? sc.accent : sc.accent2, pal);
      for (let i = 0; i < 4; i++) dome(ctx, at(0.86), bankY - S * (0.5 + i * 0.3), S * (0.42 - i * 0.08), S * 0.32, i % 2 ? sc.accent2 : sc.accent, pal);
      break;
    case 6: // the orchard: rows of apple and plum trees, a ladder and full baskets
      for (let i = 0; i < 5 * wide; i++) tree(ctx, at((i + 0.9) / (5 * wide)), hz + S * 0.4, S * 0.62, sc.bankEdge, pal);
      for (let i = 0; i < 4 * wide; i++) tree(ctx, at((i + 0.45) / (4 * wide)), hz + S * 1, S * 0.95, sc.bank, pal, i % 3 === 2 ? sc.accent2 : sc.accent);
      for (let i = 0; i < 2 * wide; i++) { const x = at((i + 0.72) / (2 * wide)); ctx.fillStyle = sc.accent; for (let k = 0; k < 4; k++) ell(ctx, x + S * (k * 0.16 - 0.24), bankY - S * (0.62 + (k % 2) * 0.05), S * 0.12, S * 0.12); ctx.fillStyle = pal.log.face; rr(ctx, x - S * 0.36, bankY - S * 0.6, S * 0.72, S * 0.34, S * 0.08); ctx.strokeStyle = pal.log.edge; line(ctx, x - S * 0.32, bankY - S * 0.42, x + S * 0.32, bankY - S * 0.42, S * 0.04); }
      break;
    case 7: { // the ford: a signpost, willows and the stepping stones
      tree(ctx, at(0.92), hz + S * 0.7, S * 1.05, sc.bankEdge, pal);
      ctx.strokeStyle = sc.bankEdge; for (let i = 0; i < 9; i++) line(ctx, at(0.92) + S * (i - 4) * 0.24, hz - S * 0.6 + Math.abs(i - 4) * S * 0.08, at(0.92) + S * (i - 4) * 0.27, hz + S * (0.2 - (i % 2) * 0.2), S * 0.07);
      const x = at(0.12);
      ctx.strokeStyle = pal.log.edge; line(ctx, x, bankY - S * 0.2, x, bankY - S * 1.75, S * 0.13);
      ctx.fillStyle = pal.log.face; poly(ctx, x - S * 0.55, bankY - S * 1.65, x + S * 0.45, bankY - S * 1.65, x + S * 0.68, bankY - S * 1.45, x + S * 0.45, bankY - S * 1.25, x - S * 0.55, bankY - S * 1.25);
      ctx.strokeStyle = pal.bark; line(ctx, x - S * 0.36, bankY - S * 1.45, x + S * 0.32, bankY - S * 1.45, S * 0.05);
      for (let i = 0; i < 9 * wide; i++) { const px = at((i + 0.5) / (9 * wide)); const py = bankY + S * (0.42 + (i % 3) * 0.16); ctx.fillStyle = sc.accent2; ell(ctx, px, py + S * 0.05, S * 0.34, S * 0.13); ctx.fillStyle = sc.accent; ell(ctx, px, py, S * 0.34, S * 0.12); }
      break;
    }
    case 8: // the mountain lake: snowy pines and a cabin
      for (let i = 0; i < 6 * wide; i++) pine(ctx, at(noise(i * 3.7 + 9)), hz + S * 0.8, S * (1.3 + noise(i * 1.9) * 0.6), sc.bankEdge, pal, true);
      house(ctx, at(0.16), bankY - S * 0.4, S * 0.72, pal.log.face, sc.accent2, pal.bark, pal);
      veil(ctx, pal.white, 0.8, () => poly(ctx, at(0.16) - S * 0.7, bankY - S * 1.46, at(0.16) - S * 0.07, bankY - S * 1.98, at(0.16) + S * 0.07, bankY - S * 1.98, at(0.16) + S * 0.7, bankY - S * 1.46, at(0.16) + S * 0.3, bankY - S * 1.58, at(0.16), bankY - S * 1.46, at(0.16) - S * 0.34, bankY - S * 1.6));
      break;
    case 9: { // the pool in the clouds: a rainbow and puffy banks
      const bands = pal.confetti;
      const R = Math.min((f.r - f.l) * 0.36, (bankY - f.t) * 0.62);
      ctx.lineWidth = S * 0.19; ctx.lineCap = 'butt'; ctx.globalAlpha = 0.85;
      for (let i = 0; i < 6; i++) { ctx.strokeStyle = bands[[0, 5, 1, 2, 3, 4][i]!]!; ctx.beginPath(); ctx.arc(f.cx, bankY, R - i * S * 0.18, Math.PI, 0); ctx.stroke(); }
      ctx.globalAlpha = 1;
      for (let row = 0; row < 2; row++) for (let i = 0; i < 9 * wide; i++) { const x = at((i + row * 0.5) / (9 * wide)); const y = bankY - S * (0.62 - row * 0.4) - noise(i * 2.9 + row) * S * 0.2; const q = S * (0.5 + noise(i * 5.1 + row) * 0.3); ctx.fillStyle = row ? sc.accent : sc.mid; ell(ctx, x, y, q * 1.25, q); veil(ctx, pal.white, 0.5, () => ell(ctx, x - q * 0.3, y - q * 0.4, q * 0.5, q * 0.3)); }
      break;
    }
    case 10: // the moonlit pond: pines, an owl's tree with its hollow, lanterns
      for (let i = 0; i < 7 * wide; i++) pine(ctx, at(noise(i * 6.6 + 5)), hz + S * 0.7, S * (1.6 + noise(i) * 0.9), i % 2 ? sc.bankEdge : sc.bank, pal);
      tree(ctx, at(0.1), hz + S * 0.9, S * 1.15, sc.bankEdge, pal);
      for (let i = 0; i < 4 * wide; i++) { const x = at((i + 0.5) / (4 * wide)); ctx.strokeStyle = pal.log.edge; line(ctx, x, bankY - S * 0.3, x, bankY - S * 1.15, S * 0.06); veil(ctx, sc.accent, 0.2, () => ell(ctx, x, bankY - S * 1.2, S * 0.42, S * 0.42)); ctx.fillStyle = sc.accent; rr(ctx, x - S * 0.13, bankY - S * 1.36, S * 0.26, S * 0.32, S * 0.08); ctx.fillStyle = pal.log.edge; ctx.fillRect(x - S * 0.16, bankY - S * 1.4, S * 0.32, S * 0.06); }
      break;
    default: { // the grand final: two stands of seats under striped roofs, and tall banners
      for (const side of [0, 1]) {
        const x = at(side ? 0.88 : 0.12);
        const q = Math.min(S * 1.9, (f.r - f.l) * 0.18);
        for (let i = 0; i < 3; i++) { ctx.fillStyle = i % 2 ? pal.log.face : pal.log.edge; ctx.fillRect(x - q, bankY - S * (0.5 + i * 0.34), q * 2, S * 0.34); }
        ctx.strokeStyle = pal.log.edge; line(ctx, x - q * 0.92, bankY - S * 0.5, x - q * 0.92, hz - S * 0.75, S * 0.09); line(ctx, x + q * 0.92, bankY - S * 0.5, x + q * 0.92, hz - S * 0.75, S * 0.09);
        for (let i = 0; i < 6; i++) { ctx.fillStyle = i % 2 ? pal.white : side ? sc.accent : pal.confetti[3]!; const a = x - q * 1.1 + (q * 2.2 * i) / 6; ctx.beginPath(); ctx.moveTo(a + q * 0.18 * (1 - i / 3), hz - S * 1.3); ctx.lineTo(a + q * 0.367 + q * 0.18 * (1 - (i + 1) / 3), hz - S * 1.3); ctx.lineTo(a + q * 0.367, hz - S * 0.7); ctx.arc(a + q * 0.183, hz - S * 0.7, q * 0.183, 0, Math.PI); ctx.closePath(); ctx.fill(); }
      }
    }
  }
}

/** What moves in a place, over its still picture: clouds, light on the water, the mill's wheel, reeds, lanterns' moths, bunting. */
function live(ctx: Ctx, league: number, f: Frame, pal: Palette, now: number, still: boolean): void {
  const sc = pal.scenes[league]!;
  const { S, horizon: hz, bankY, l, t } = f;
  const w = f.r - l;
  const at = (k: number): number => l + w * k;
  const wide = Math.max(1, Math.round(w / (S * 9)));
  const sway = (i: number, ms: number): number => (still ? 0 : sin(now / ms + i));
  if (league !== 10) for (let i = 0; i < 2 + wide; i++) {
    const k = 0.7 + noise(i * 2.3 + league) * 0.5;
    const x = l - S * 2 + (w + S * 4) * ((noise(i * 5.5 + league) + (still ? 0 : now / (80000 + i * 21000))) % 1);
    const y = t + (hz - t) * (0.16 + ((i * 0.29) % 0.62));
    ctx.fillStyle = sc.glow; ell(ctx, x - S * 0.7 * k, y, S * 0.5 * k, S * 0.3 * k); ell(ctx, x + S * 0.75 * k, y, S * 0.55 * k, S * 0.3 * k); ell(ctx, x, y - S * 0.2 * k, S * 0.7 * k, S * 0.5 * k); rr(ctx, x - S * 1.1 * k, y - S * 0.06 * k, S * 2.3 * k, S * 0.36 * k, S * 0.18 * k);
    ctx.globalAlpha = pal.dark ? 0.08 : 0.45; ctx.fillStyle = pal.white; ell(ctx, x - S * 0.12 * k, y - S * 0.34 * k, S * 0.5 * k, S * 0.26 * k); ell(ctx, x + S * 0.7 * k, y - S * 0.06 * k, S * 0.3 * k, S * 0.13 * k); ctx.globalAlpha = 1;
  }
  switch (league) {
    case 1: {
      const [wx, wy] = wheelAt(f);
      const turn = still ? 0.3 : now / 2600;
      ctx.strokeStyle = sc.accent; ctx.lineWidth = S * 0.1; ctx.beginPath(); ctx.arc(wx, wy, S * 0.66, 0, TAU); ctx.stroke(); ctx.lineWidth = S * 0.06; ctx.beginPath(); ctx.arc(wx, wy, S * 0.4, 0, TAU); ctx.stroke();
      for (let i = 0; i < 8; i++) { const a = turn + (i * TAU) / 8; line(ctx, wx, wy, wx + cos(a) * S * 0.7, wy + sin(a) * S * 0.7, S * 0.06); const px = wx + cos(a) * S * 0.72; const py = wy + sin(a) * S * 0.72; line(ctx, px + sin(a) * S * 0.14, py - cos(a) * S * 0.14, px - sin(a) * S * 0.14, py + cos(a) * S * 0.14, S * 0.09); }
      ctx.fillStyle = pal.bark; ell(ctx, wx, wy, S * 0.12, S * 0.12);
      ctx.fillStyle = sc.line; for (let i = 0; i < 3; i++) { const k = still ? 0.5 : (now / 700 + i / 3) % 1; ell(ctx, wx - S * (0.66 - i * 0.06), wy + S * (0.1 + k * 0.7), S * 0.05, S * 0.09); }
      break;
    }
    case 2:
      for (let i = 0; i < 11 * wide; i++) { const x = at(noise(i * 5.3 + 2)); mace(ctx, x, bankY - S * 0.05, S * (0.95 + noise(i * 9.1) * 0.8), S * 0.08, i % 2 ? sc.bankEdge : sc.bank, sc.accent2, sway(i, 900) * S * 0.09); }
      break;
    case 10:
      ctx.fillStyle = sc.accent2;
      for (let i = 0; i < 16 * wide; i++) { const q = S * (0.03 + 0.03 * noise(i * 1.7)) * (still ? 1 : 0.7 + 0.3 * sin(now / 500 + i * 2.1)); ell(ctx, at(noise(i * 4.9 + 3)), t + (hz - t) * noise(i * 8.3), q, q); }
      ctx.fillStyle = sc.accent;
      for (let i = 0; i < 6 * wide; i++) { ctx.globalAlpha = still ? 1 : Math.max(0, sin(now / 700 + i * 1.9)); ell(ctx, at(noise(i * 7.3 + 1)) + sway(i, 1300) * S * 0.3, hz + S * (0.1 + noise(i * 3.9) * 1.2), S * 0.06, S * 0.06); }
      ctx.globalAlpha = 1;
      break;
    case 11: {
      const y0 = t + (hz - t) * 0.42;
      const n = 13 * wide;
      ctx.strokeStyle = pal.bark; ctx.lineWidth = Math.max(1, S * 0.04); ctx.beginPath(); ctx.moveTo(l, y0 - S * 0.3); ctx.quadraticCurveTo(f.cx, y0 + S * 0.7, f.r, y0 - S * 0.3); ctx.stroke();
      for (let i = 0; i < n; i++) { const k = (i + 0.5) / n; const x = at(k); const y = y0 - S * 0.3 + S * 2 * k * (1 - k); ctx.fillStyle = pal.confetti[i % 6]!; poly(ctx, x - S * 0.22, y, x + S * 0.22, y, x + sway(i * 0.7, 500) * S * 0.06, y + S * 0.5); }
      for (let i = 0; i < 6; i++) { const x = at(0.24 + i * 0.104); const y = hz - S * (0.4 + noise(i * 3.3) * 1) + sway(i, 800) * S * 0.08; ctx.strokeStyle = pal.bark; line(ctx, x, y, x - sway(i, 800) * S * 0.1, y + S * 0.95, Math.max(1, S * 0.025)); const c = pal.confetti[(i * 2 + 1) % 6]!; ctx.fillStyle = c; ell(ctx, x, y, S * 0.24, S * 0.3); poly(ctx, x - S * 0.06, y + S * 0.36, x + S * 0.06, y + S * 0.36, x, y + S * 0.26); ctx.globalAlpha = 0.45; ctx.fillStyle = pal.white; ell(ctx, x - S * 0.08, y - S * 0.12, S * 0.06, S * 0.09, 0.4); ctx.globalAlpha = 1; }
      break;
    }
    default: { // two butterflies over the bank by day
      if (league === 9) break;
      for (let i = 0; i < 2; i++) {
        const x = at(0.3 + i * 0.36) + sway(i * 3, 2100) * S * 1.4; const y = hz + S * (0.3 + i * 0.2) + sway(i, 900) * S * 0.24; const flap = still ? 0.8 : 0.35 + 0.65 * Math.abs(sin(now / 110 + i));
        ctx.fillStyle = pal.confetti[i ? 5 : 1]!; ell(ctx, x - S * 0.09 * flap, y, S * 0.1 * flap, S * 0.12, -0.4); ell(ctx, x + S * 0.09 * flap, y, S * 0.1 * flap, S * 0.12, 0.4);
        ctx.fillStyle = pal.eye; ell(ctx, x, y, S * 0.02, S * 0.1);
      }
    }
  }
  // light on the water, sliding slowly; now and then a fish's ring
  ctx.fillStyle = sc.line;
  const slide = still ? 0 : now / 14000;
  for (let i = 0; i < 9 * wide; i++) { const y = bankY + S * 0.34 + noise(i * 3.3 + 7) * Math.max(0, f.b - bankY - S * 0.5); const x = l + ((noise(i * 9.7 + league) + slide * (0.4 + noise(i) * 0.6)) % 1) * (w + S * 2) - S; const q = S * (0.3 + noise(i * 2.3) * 0.5); const h = Math.max(1.5, S * 0.05); rr(ctx, x, y, q, h, h); if (i % 3 === 0) rr(ctx, x + q * 0.4, y + h * 2.4, q * 0.7, h, h); }
}

/* ------------------------------ the gear ------------------------------ */

/** A tier's sign, `s` its half height, about (x, y): reeds, a leaf, a wave, a plum, a flame, berries, a star, a moon. */
function sign(ctx: Ctx, tier: number, x: number, y: number, s: number, color: string): void {
  ctx.fillStyle = color; ctx.strokeStyle = color; ctx.lineCap = 'round';
  switch (tier) {
    case 0: for (let i = -1; i <= 1; i++) line(ctx, x + i * s * 0.55, y + s * 0.8, x + i * s * 0.55, y - s * (0.8 - Math.abs(i) * 0.4), s * 0.26); break;
    case 1: ctx.beginPath(); ctx.moveTo(x - s * 0.8, y + s * 0.8); ctx.quadraticCurveTo(x - s * 0.9, y - s * 0.7, x + s * 0.9, y - s * 0.9); ctx.quadraticCurveTo(x + s * 0.8, y + s * 0.8, x - s * 0.8, y + s * 0.8); ctx.fill(); break;
    case 2: ctx.lineWidth = s * 0.34; for (let i = 0; i < 2; i++) { const yy = y + (i - 0.5) * s * 0.95; ctx.beginPath(); ctx.moveTo(x - s, yy); ctx.quadraticCurveTo(x - s * 0.5, yy - s * 0.7, x, yy); ctx.quadraticCurveTo(x + s * 0.5, yy + s * 0.7, x + s, yy); ctx.stroke(); } break;
    case 3: ell(ctx, x, y + s * 0.2, s * 0.72, s * 0.76); ell(ctx, x + s * 0.4, y - s * 0.74, s * 0.42, s * 0.2, -0.5); break;
    case 4: ctx.beginPath(); ctx.moveTo(x + s * 0.1, y - s * 1.05); ctx.quadraticCurveTo(x + s * 1.05, y - s * 0.1, x + s * 0.66, y + s * 0.6); ctx.quadraticCurveTo(x, y + s * 1.25, x - s * 0.66, y + s * 0.6); ctx.quadraticCurveTo(x - s * 0.95, y, x - s * 0.45, y - s * 0.4); ctx.quadraticCurveTo(x - s * 0.2, y - s * 0.1, x + s * 0.1, y - s * 1.05); ctx.fill(); break;
    case 5: ell(ctx, x - s * 0.46, y - s * 0.3, s * 0.46, s * 0.46); ell(ctx, x + s * 0.46, y - s * 0.3, s * 0.46, s * 0.46); ell(ctx, x, y + s * 0.5, s * 0.46, s * 0.46); break;
    case 6: ctx.beginPath(); starPath(ctx, x, y, s * 1.1); ctx.fill(); break;
    default: ctx.beginPath(); ctx.arc(x, y, s, 0.7, TAU - 0.7); ctx.quadraticCurveTo(x - s * 0.5, y, x + cos(0.7) * s, y + sin(0.7) * s); ctx.fill();
  }
}

/** What a tier adds to a worn thing, over the plain drawing (lengths in the contestant's units). */
function worn(ctx: Ctx, slot: number, tier: number, x: number, y: number, u: number, t: Tone, pal: Palette): void {
  switch (slot) {
    case 1: { // the helmet (x, y: the head's middle): a ridge, then a plume, then wings; its sign at the side
      if (tier >= 6) { ctx.fillStyle = tier === 7 ? pal.white : t.light; for (let i = 0; i < 3; i++) ell(ctx, x - u * (0.52 + i * 0.1), y - u * (0.42 + i * 0.13), u * 0.3, u * 0.09, 0.5 + i * 0.22); }
      if (tier >= 4) { ctx.fillStyle = tier >= 6 ? pal.star : pal.confetti[tier === 4 ? 0 : 5]!; ctx.beginPath(); ctx.moveTo(x - u * 0.08, y - u * 0.6); ctx.quadraticCurveTo(x - u * 0.1, y - u * 1.16, x - u * 0.62, y - u * 0.9); ctx.quadraticCurveTo(x - u * 0.34, y - u * 0.86, x - u * 0.36, y - u * 0.52); ctx.closePath(); ctx.fill(); }
      if (tier >= 2) { ctx.strokeStyle = t.edge; ctx.lineWidth = u * 0.1; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(x - u * 0.02, y - u * 0.06, u * 0.6, Math.PI * 1.22, Math.PI * 1.72); ctx.stroke(); }
      sign(ctx, tier, x - u * 0.24, y - u * 0.36, u * 0.12, pal.white);
      break;
    }
    case 2: // the pad (its middle): straps, a sign, a trim
      if (tier >= 3) { ctx.strokeStyle = t.edge; line(ctx, x - u * 0.42, y - u * 0.18, x - u * 0.24, y - u * 0.5, u * 0.12); }
      if (tier >= 5) { ctx.fillStyle = pal.star; rr(ctx, x - u * 0.56, y + u * 0.12, u * 1.1, u * 0.08, u * 0.04); }
      sign(ctx, tier, x - u * 0.1, y - u * 0.03, u * 0.13, pal.white);
      break;
    case 4: // a boot (the foot's middle): a cuff, a buckle, a wing
      ctx.fillStyle = t.light; rr(ctx, x - u * 0.22, y - u * 0.18, u * 0.34, u * 0.1, u * 0.05);
      if (tier >= 3) { ctx.fillStyle = pal.star; ell(ctx, x + u * 0.06, y - u * 0.03, u * 0.05, u * 0.05); }
      if (tier >= 6) { ctx.fillStyle = pal.white; ell(ctx, x - u * 0.26, y - u * 0.16, u * 0.16, u * 0.07, 0.6); ell(ctx, x - u * 0.22, y - u * 0.08, u * 0.12, u * 0.05, 0.4); }
      break;
    default:
  }
}

/** The noodle from hand to tip, along (cx, cy): bands by tier, then a cap at its end, then a star or a moon on it. */
function noodle(ctx: Ctx, tier: number, tx: number, ty: number, cx: number, cy: number, u: number, t: Tone, pal: Palette): void {
  const band = (k: number, w: number, color: string): void => { ctx.strokeStyle = color; ctx.lineCap = 'butt'; ctx.lineWidth = w * u; ctx.beginPath(); ctx.moveTo(tx - cx * k * u + cy * 0.12 * u, ty - cy * k * u - cx * 0.12 * u); ctx.lineTo(tx - cx * k * u - cy * 0.12 * u, ty - cy * k * u + cx * 0.12 * u); ctx.stroke(); };
  if (tier === 2 || tier === 5) { ctx.fillStyle = pal.white; for (let i = 0; i < 4; i++) ell(ctx, tx - cx * (0.2 + i * 0.2) * u, ty - cy * (0.2 + i * 0.2) * u, 0.045 * u, 0.045 * u); }
  if (tier >= 3) { band(0.62, 0.1, t.light); band(0.78, 0.06, t.edge); }
  if (tier >= 4) { ctx.fillStyle = tier >= 6 ? pal.star : t.edge; ell(ctx, tx, ty, 0.19 * u, 0.19 * u); ctx.fillStyle = pal.white; if (tier < 6) ell(ctx, tx - 0.05 * u, ty - 0.06 * u, 0.05 * u, 0.05 * u); else sign(ctx, tier, tx, ty, 0.12 * u, tier === 6 ? pal.white : pal.tier[3]!.edge); }
}

/** A thing of the shelf, over its plain shape: the same additions, seen large, with the tier's sign on it. */
function shelf(ctx: Ctx, slot: number, tier: number, u: number, t: Tone, pal: Palette): void {
  const gold = pal.star;
  switch (slot) {
    case 0: {
      const cx = 0.753; const cy = -0.658;
      noodle(ctx, tier, 0.8 * u, -0.7 * u, cx, cy, u * 1.35, t, pal);
      break;
    }
    case 1:
      if (tier >= 6) { ctx.fillStyle = tier === 7 ? pal.white : t.light; for (const side of [-1, 1]) for (let i = 0; i < 3; i++) ell(ctx, side * u * (0.96 + i * 0.05), -u * (0.05 + i * 0.2), u * 0.34, u * 0.1, side * (-0.5 - i * 0.24)); }
      if (tier >= 4) { ctx.fillStyle = tier >= 6 ? gold : pal.confetti[tier === 4 ? 0 : 5]!; ctx.beginPath(); ctx.moveTo(-u * 0.16, -u * 0.62); ctx.quadraticCurveTo(-u * 0.3, -u * 1.25, u * 0.44, -u * 1.12); ctx.quadraticCurveTo(u * 0.12, -u * 0.96, u * 0.16, -u * 0.62); ctx.closePath(); ctx.fill(); }
      if (tier >= 2) { ctx.fillStyle = t.edge; rr(ctx, -u * 0.09, -u * 0.72, u * 0.18, u * 0.88, u * 0.08); }
      if (tier >= 5) { ctx.fillStyle = gold; rr(ctx, -u, u * 0.16, u * 2, u * 0.1, u * 0.05); }
      ctx.fillStyle = t.edge; ell(ctx, 0, -u * 0.14, u * 0.34, u * 0.34); sign(ctx, tier, 0, -u * 0.14, u * 0.2, pal.white);
      break;
    case 2:
      if (tier >= 3) { ctx.fillStyle = t.edge; for (const side of [-1, 1]) rr(ctx, side * u * 0.52 - u * 0.17, -u * 0.96, u * 0.34, u * 0.42, u * 0.12); }
      ctx.fillStyle = t.face; rr(ctx, -u * 0.56, -u * 0.42, u * 1.12, u * 0.9, u * 0.2);
      ctx.fillStyle = tier >= 5 ? gold : t.light; rr(ctx, -u * 0.62, u * 0.5, u * 1.24, u * 0.12, u * 0.06); if (tier >= 1) rr(ctx, -u * 0.62, -u * 0.56, u * 1.24, u * 0.12, u * 0.06);
      sign(ctx, tier, 0, u * 0.03, u * 0.34, pal.white);
      break;
    case 3:
      if (tier >= 3) { ctx.strokeStyle = t.edge; for (let i = 0; i < 3; i++) line(ctx, u * (-0.28 + i * 0.28), -u * 0.66, u * (-0.24 + i * 0.24), -u * 0.4, u * 0.07); }
      if (tier >= 5) { ctx.fillStyle = gold; rr(ctx, -u * 0.5, u * 0.72, u, u * 0.1, u * 0.05); }
      if (tier >= 6) { ctx.fillStyle = pal.white; for (let i = 0; i < 2; i++) ell(ctx, u * 0.6, u * (0.62 + i * 0.16), u * 0.24, u * 0.08, -0.4); }
      sign(ctx, tier, u * 0.04, u * 0.04, u * 0.27, pal.white);
      break;
    case 4:
      if (tier >= 6) { ctx.fillStyle = tier === 7 ? pal.white : t.light; for (let i = 0; i < 3; i++) ell(ctx, -u * (0.66 + i * 0.06), -u * (0.02 + i * 0.2), u * 0.34, u * 0.1, 0.3 + i * 0.22); }
      if (tier >= 3) { ctx.fillStyle = gold; rr(ctx, -u * 0.14, u * 0.2, u * 0.26, u * 0.22, u * 0.05); ctx.fillStyle = t.face; ctx.fillRect(-u * 0.07, u * 0.27, u * 0.12, u * 0.08); }
      if (tier >= 2) { ctx.fillStyle = t.edge; rr(ctx, -u * 0.6, u * 0.62, u * 1.5, u * 0.14, u * 0.06); }
      sign(ctx, tier, -u * 0.2, -u * 0.2, u * 0.2, pal.white);
      break;
    default: // the charm: the tier's own sign in a medal, with rays from the fifth on
      if (tier >= 4) { ctx.fillStyle = tier >= 6 ? gold : t.edge; for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.39; poly(ctx, cos(a - 0.2) * u * 0.7, u * 0.2 + sin(a - 0.2) * u * 0.7, cos(a) * u * 1.04, u * 0.2 + sin(a) * u * 1.04, cos(a + 0.2) * u * 0.7, u * 0.2 + sin(a + 0.2) * u * 0.7); } }
      ctx.fillStyle = t.edge; ell(ctx, 0, u * 0.26, u * 0.76, u * 0.76); ctx.fillStyle = t.face; ell(ctx, 0, u * 0.18, u * 0.76, u * 0.76);
      ctx.fillStyle = tier >= 2 ? t.edge : t.light; ell(ctx, 0, u * 0.18, u * 0.54, u * 0.54);
      sign(ctx, tier, 0, u * 0.18, u * 0.33, pal.white);
  }
}

export const FINE: Fine = { place, live, worn, noodle, shelf };
