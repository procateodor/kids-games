import { TAU, noise, starPath } from '../../kit/canvas';
import type { GrumpId } from '../engine/types';
import { blob, cloudBody, crown, dot, grumpFace, oval, registerFarArt, type Ctx, type Look, type Mood } from './art';
import { hills, registerMotifs, scatter, type Box, type Motif } from './backdrop';
import type { LandTones, Palette, Tint } from './palette';

/**
 * What the road brings after its first land (D-197): the thirteen later kinds of Grump, each told apart by one thing,
 * the twelve bosses, and the eleven lands past the meadow. A file apart, fetched with the second land (or the tower).
 */
const stroke = (ctx: Ctx, color: string, w: number): void => { ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); };
const bolt = (ctx: Ctx, x: number, y: number, s: number, color: string): void => {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x + 0.1 * s, y - s); ctx.lineTo(x - 0.5 * s, y + 0.1 * s); ctx.lineTo(x - 0.05 * s, y + 0.1 * s); ctx.lineTo(x - 0.25 * s, y + s); ctx.lineTo(x + 0.5 * s, y - 0.2 * s); ctx.lineTo(x + 0.05 * s, y - 0.2 * s);
  ctx.closePath();
  ctx.fill();
};

const LOOKS: Partial<Record<GrumpId, Look>> = {
  iute: {
    tint: 'moss', wide: 0.84, tall: 1.08,
    under: (ctx, r, _m, _p, t, tone) => {
      // it leaves streaks behind as it runs
      stroke(ctx, tone.edge, Math.max(2, 0.08 * r));
      for (let i = 0; i < 3; i++) { const k = ((t / 300 + i * 0.37) % 1) * 0.3 * r; ctx.moveTo(0.95 * r + k, (-0.3 + i * 0.36) * r); ctx.lineTo(1.4 * r + k, (-0.3 + i * 0.36) * r); }
      ctx.stroke();
    },
  },
  ploaie: {
    tint: 'rain', wide: 1.22, tall: 0.82,
    under: (ctx, r, mood, pal, t) => {
      if (mood === 1) return;
      stroke(ctx, pal.fam[1]!.face, Math.max(1.5, 0.06 * r));
      for (let i = 0; i < 5; i++) { const k = (t / 500 + i * 0.23) % 1; const x = (-0.9 + i * 0.45) * r; ctx.moveTo(x, (0.84 + k * 0.4) * r); ctx.lineTo(x - 0.08 * r, (1.04 + k * 0.4) * r); }
      ctx.stroke();
    },
  },
  oglinda: {
    tint: 'plum',
    over: (ctx, r, _m, pal) => {
      // the round mirror it holds before it
      blob(ctx, pal.gold.edge, -0.86 * r, 0.42 * r, 0.42 * r, 0.42 * r);
      blob(ctx, '#dff4ff', -0.86 * r, 0.42 * r, 0.33 * r, 0.33 * r);
      stroke(ctx, pal.white, Math.max(1.5, 0.07 * r)); ctx.moveTo(-1 * r, 0.3 * r); ctx.lineTo(-0.82 * r, 0.22 * r); ctx.stroke();
    },
  },
  ghem: {
    tint: 'sand', wide: 1.2, tall: 1.2,
    over: (ctx, r, _m, _p, _t, tone) => { ctx.fillStyle = tone.edge; ctx.beginPath(); for (const [x, y] of [[-0.7, -0.3], [0.62, -0.42], [0.86, 0.3], [-0.1, -0.76]] as const) dot(ctx, x * r, y * r, 0.09 * r); ctx.fill(); },
  },
  tuna: { tint: 'storm', over: (ctx, r, mood, pal) => { if (mood !== 1) bolt(ctx, 0.05 * r, -1.05 * r, 0.34 * r, pal.gold.face); } },
  ceata: {
    tint: 'grey', wide: 1.1,
    under: (ctx, r, _m, pal, t) => {
      // wisps drift off to both sides
      ctx.globalAlpha *= 0.55;
      stroke(ctx, pal.sulk.grey.light, Math.max(3, 0.16 * r));
      const k = Math.sin(t / 700) * 0.1 * r;
      ctx.moveTo(-1.5 * r + k, -0.3 * r); ctx.lineTo(-0.8 * r + k, -0.3 * r);
      ctx.moveTo(0.8 * r - k, 0.1 * r); ctx.lineTo(1.5 * r - k, 0.1 * r);
      ctx.moveTo(-1.4 * r - k, 0.5 * r); ctx.lineTo(-0.7 * r - k, 0.5 * r);
      ctx.stroke();
      ctx.globalAlpha /= 0.55;
    },
  },
  bocet: {
    tint: 'rain', tall: 1.06,
    over: (ctx, r, mood, pal, t) => {
      if (mood === 1) return;
      // one big tear
      const k = (t / 900) % 1;
      ctx.fillStyle = pal.fam[1]!.light;
      ctx.beginPath(); oval(ctx, -0.34 * r, (0.34 + k * 0.4) * r, 0.09 * r, 0.14 * r); ctx.fill();
    },
  },
  gheata: {
    tint: 'ice',
    under: (ctx, r, _m, pal) => {
      ctx.fillStyle = pal.sulk.ice.light;
      ctx.beginPath();
      for (let i = 0; i < 4; i++) { const x = (-0.66 + i * 0.44) * r; ctx.moveTo(x - 0.14 * r, 0.7 * r); ctx.lineTo(x, (1.06 + (i % 2) * 0.14) * r); ctx.lineTo(x + 0.14 * r, 0.7 * r); }
      ctx.fill();
    },
  },
  vartej: {
    tint: 'moss', tall: 1.1,
    over: (ctx, r, _m, _p, t, tone) => {
      stroke(ctx, tone.edge, Math.max(2, 0.08 * r));
      const a = t / 400;
      ctx.arc(0, -0.86 * r, 0.22 * r, a, a + TAU * 0.75);
      ctx.stroke();
    },
    under: (ctx, r, _m, _p, t, tone) => {
      stroke(ctx, tone.edge, Math.max(2, 0.1 * r));
      const k = Math.sin(t / 250) * 0.14 * r;
      ctx.moveTo(-0.3 * r, 0.8 * r); ctx.quadraticCurveTo(k, 1.05 * r, 0.1 * r, 1.25 * r);
      ctx.stroke();
    },
  },
  umbra: {
    tint: 'plum', wide: 0.95,
    over: (ctx, r, _m, pal) => {
      // its hood
      ctx.fillStyle = pal.sulk.plum.edge;
      ctx.beginPath(); ctx.moveTo(-0.86 * r, -0.2 * r); ctx.quadraticCurveTo(-0.6 * r, -1.2 * r, 0.1 * r, -1.02 * r); ctx.quadraticCurveTo(0.84 * r, -1 * r, 0.86 * r, -0.2 * r); ctx.quadraticCurveTo(0, -0.74 * r, -0.86 * r, -0.2 * r); ctx.fill();
    },
  },
  geaman: {
    tint: 'warm', wide: 0.92,
    under: (ctx, r, mood, pal, _t, tone) => {
      // its other half, just behind
      ctx.save(); ctx.translate(0.74 * r, -0.34 * r);
      cloudBody(ctx, r * 0.7, 1, 1, tone);
      grumpFace(ctx, r * 0.7, mood, pal);
      ctx.restore();
    },
  },
  ecou: {
    tint: 'storm', wide: 0.9,
    under: (ctx, r, _m, _p, t, tone) => {
      stroke(ctx, tone.light, Math.max(1.5, 0.06 * r));
      for (let i = 0; i < 3; i++) { const k = (1.1 + i * 0.22 + ((t / 900) % 1) * 0.22) * r; ctx.moveTo(-k * Math.cos(0.5), -k * Math.sin(0.5)); ctx.arc(0, 0, k, Math.PI + 0.5, Math.PI - 0.5, true); ctx.moveTo(k * Math.cos(0.5), -k * Math.sin(0.5)); ctx.arc(0, 0, k, -0.5, 0.5); }
      ctx.stroke();
    },
  },
  stea: {
    tint: 'sand', wide: 0.86, tall: 0.95,
    under: (ctx, r, mood, pal) => {
      // the points of a star stand out behind it: dim while it sulks
      ctx.fillStyle = mood === 1 ? pal.gold.face : pal.sulk.sand.edge;
      ctx.beginPath(); starPath(ctx, 0, 0.02 * r, 1.42 * r, 0); ctx.fill();
    },
  },
};

const BOSS_TINT: readonly Tint[] = ['warm', 'rain', 'moss', 'sand', 'grey', 'moss', 'rain', 'moss', 'ice', 'storm', 'plum', 'storm'];

/** A boss: a big cloud of its land's tint with a bigger face, a crown, and the thing its land gave it. */
function boss(ctx: Ctx, id: number, r: number, mood: Mood, pal: Palette, t: number): void {
  const tone = mood === 1 ? pal.happy : pal.sulk[BOSS_TINT[id] ?? 'grey'];
  const sulky = mood !== 1;
  if (id === 6) { stroke(ctx, pal.fam[1]!.face, Math.max(3, 0.1 * r)); const a = t / 500; for (let i = 0; i < 2; i++) { ctx.moveTo(Math.cos(a + i * Math.PI) * 1.25 * r, 0.9 * r + Math.sin(a + i * Math.PI) * 0.16 * r); ctx.ellipse(0, 0.9 * r, 1.25 * r, 0.16 * r, 0, a + i * Math.PI, a + i * Math.PI + 2); } ctx.stroke(); }
  if (id === 8) { stroke(ctx, tone.light, Math.max(2, 0.05 * r)); for (let i = 0; i < 2; i++) { const k = (1.2 + i * 0.2 + ((t / 900) % 1) * 0.2) * r; ctx.moveTo(-k * Math.cos(0.6), -k * Math.sin(0.6)); ctx.arc(0, 0, k, Math.PI + 0.6, Math.PI - 0.6, true); ctx.moveTo(k * Math.cos(0.6), -k * Math.sin(0.6)); ctx.arc(0, 0, k, -0.6, 0.6); } ctx.stroke(); }
  if (id === 11) { stroke(ctx, tone.light, Math.max(3, 0.09 * r)); const k = Math.sin(t / 400) * 0.1 * r; ctx.moveTo(-1.7 * r + k, -0.2 * r); ctx.quadraticCurveTo(-1.2 * r, -0.5 * r, -0.9 * r + k, -0.1 * r); ctx.moveTo(1.7 * r - k, 0.3 * r); ctx.quadraticCurveTo(1.2 * r, 0, 0.9 * r - k, 0.4 * r); ctx.stroke(); }
  cloudBody(ctx, r, 1.12, 1.14, tone);
  grumpFace(ctx, r * 1.15, mood, pal, 0.14 * r);
  const top = -1.0 * r;
  switch (id) {
    case 0: // a wreath of meadow flowers
      for (let i = 0; i < 5; i++) { const x = (-0.56 + i * 0.28) * r; const y = top + Math.abs(i - 2) * 0.1 * r; blob(ctx, i % 2 ? pal.lands[0]!.accent : pal.white, x, y, 0.15 * r, 0.15 * r); blob(ctx, pal.gold.face, x, y, 0.06 * r, 0.06 * r); }
      break;
    case 1: // a lily pad for a hat
      blob(ctx, pal.fam[0]!.edge, 0, top + 0.06 * r, 0.6 * r, 0.16 * r); blob(ctx, pal.white, 0.14 * r, top - 0.08 * r, 0.16 * r, 0.14 * r); blob(ctx, pal.gold.face, 0.14 * r, top - 0.08 * r, 0.06 * r, 0.06 * r);
      break;
    case 2: // leaves heaped on its head
      for (let i = 0; i < 4; i++) blob(ctx, i % 2 ? pal.fam[2]!.face : pal.fam[0]!.face, (-0.42 + i * 0.28) * r, top + (i % 2) * 0.08 * r, 0.24 * r, 0.12 * r, -0.6 + i * 0.4);
      break;
    case 3: // ears of wheat
      stroke(ctx, pal.gold.edge, Math.max(2, 0.06 * r)); for (let i = -1; i <= 1; i++) { ctx.moveTo(i * 0.2 * r, top + 0.1 * r); ctx.lineTo(i * 0.42 * r, top - 0.5 * r); } ctx.stroke();
      for (let i = -1; i <= 1; i++) blob(ctx, pal.gold.face, i * 0.42 * r, top - 0.5 * r, 0.1 * r, 0.2 * r, i * 0.3);
      break;
    case 4: // a boulder's moss and cracks
      blob(ctx, pal.fam[0]!.edge, -0.3 * r, top + 0.1 * r, 0.4 * r, 0.14 * r); stroke(ctx, tone.edge, Math.max(2, 0.05 * r)); ctx.moveTo(0.5 * r, -0.7 * r); ctx.lineTo(0.66 * r, -0.4 * r); ctx.lineTo(0.56 * r, -0.2 * r); ctx.stroke();
      break;
    case 5: // a sour apple's stalk and leaf
      stroke(ctx, pal.wood.face, Math.max(3, 0.08 * r)); ctx.moveTo(0, top + 0.1 * r); ctx.quadraticCurveTo(0.06 * r, top - 0.2 * r, 0.16 * r, top - 0.3 * r); ctx.stroke();
      blob(ctx, pal.fam[0]!.face, 0.36 * r, top - 0.2 * r, 0.24 * r, 0.11 * r, -0.4);
      break;
    case 7: // a pine cone's scales
      ctx.fillStyle = pal.wood.face; ctx.beginPath(); for (let j = 0; j < 2; j++) for (let i = 0; i < 3 - j; i++) { const x = (-0.3 + i * 0.3 + j * 0.15) * r; const y = top - j * 0.2 * r; ctx.moveTo(x - 0.17 * r, y + 0.1 * r); ctx.lineTo(x, y - 0.2 * r); ctx.lineTo(x + 0.17 * r, y + 0.1 * r); } ctx.fill();
      break;
    case 9: // two bolts for horns
      if (sulky) { bolt(ctx, -0.4 * r, top - 0.1 * r, 0.32 * r, pal.gold.face); bolt(ctx, 0.46 * r, top - 0.06 * r, 0.32 * r, pal.gold.face); }
      break;
    case 10: { // a nightcap with a little moon
      ctx.fillStyle = pal.fam[3]!.edge; ctx.beginPath(); ctx.moveTo(-0.56 * r, top + 0.14 * r); ctx.quadraticCurveTo(0.1 * r, top - 0.9 * r, 0.9 * r, top - 0.3 * r); ctx.quadraticCurveTo(0.3 * r, top - 0.3 * r, 0.56 * r, top + 0.14 * r); ctx.closePath(); ctx.fill();
      blob(ctx, pal.gold.light, 0.92 * r, top - 0.28 * r, 0.14 * r, 0.14 * r);
      break;
    }
    default:
  }
  if (id !== 10 && id !== 1) crown(ctx, 0, top - (id === 0 || id === 2 ? 0.14 : id === 3 || id === 7 ? 0.46 : 0.02) * r, 0.3 * r, pal);
}

/* ---------------- the lands past the meadow ---------------- */

const W = (box: Box): number => box.r - box.l;
const tree = (ctx: Ctx, x: number, y: number, s: number, crownColor: string, trunk: string, round = true): void => {
  ctx.fillStyle = trunk; ctx.fillRect(x - s * 0.08, y - s * 0.5, s * 0.16, s * 0.5);
  ctx.fillStyle = crownColor; ctx.beginPath();
  if (round) { dot(ctx, x, y - s * 0.8, s * 0.42); dot(ctx, x - s * 0.26, y - s * 0.58, s * 0.3); dot(ctx, x + s * 0.26, y - s * 0.58, s * 0.3); }
  else { ctx.moveTo(x, y - s * 1.5); ctx.lineTo(x + s * 0.42, y - s * 0.3); ctx.lineTo(x - s * 0.42, y - s * 0.3); ctx.closePath(); ctx.moveTo(x, y - s * 1.1); ctx.lineTo(x + s * 0.5, y - s * 0.1); ctx.lineTo(x - s * 0.5, y - s * 0.1); ctx.closePath(); }
  ctx.fill();
};
const row = (box: Box, n: number, seed: number, f: (x: number, k: number, i: number) => void): void => { for (let i = 0; i < n; i++) f(box.l + ((i + 0.2 + noise(seed + i) * 0.6) / n) * W(box), 0.7 + noise(seed + 50 + i) * 0.6, i); };
const puffs = (ctx: Ctx, color: string, box: Box, y: number, u: number, n: number, seed: number): void => {
  ctx.fillStyle = color; ctx.beginPath();
  row(box, n, seed, (x, k) => { dot(ctx, x, y, u * 0.5 * k); dot(ctx, x + u * 0.5 * k, y + u * 0.1, u * 0.36 * k); dot(ctx, x - u * 0.5 * k, y + u * 0.12, u * 0.32 * k); });
  ctx.fill();
};
const stars = (ctx: Ctx, color: string, box: Box, horizon: number, u: number, n: number): void => {
  ctx.fillStyle = color; ctx.beginPath();
  for (let i = 0; i < n; i++) dot(ctx, box.l + noise(900 + i) * W(box), box.t + noise(950 + i) * (horizon - box.t) * 0.9, u * (0.02 + noise(990 + i) * 0.04));
  ctx.fill();
};

const pondFar: Motif = (ctx, land, box, horizon, u) => {
  hills(ctx, land.far, box, horizon - u * 0.5, u * 1.1, 4, 31);
  // the water, with a line of light on it
  ctx.fillStyle = land.mid; ctx.fillRect(box.l, horizon - u * 0.6, W(box), u * 0.62);
  ctx.fillStyle = land.accent; ctx.globalAlpha = 0.4;
  row(box, 6, 33, (x, k) => ctx.fillRect(x, horizon - u * (0.5 - k * 0.2), u * 0.8 * k, Math.max(1.5, u * 0.04)));
  ctx.globalAlpha = 1;
  // reeds
  row(box, 9, 37, (x, k) => { ctx.fillStyle = land.far; ctx.fillRect(x, horizon - u * 0.9 * k, Math.max(2, u * 0.05), u * 0.9 * k); blob(ctx, '#8a5f40', x + u * 0.025, horizon - u * 0.9 * k, u * 0.07, u * 0.17); });
};
const pondNear: Motif = (ctx, _l, box, horizon, u, pal) => { scatter(ctx, pal.fam[0]!.edge, box, horizon + u * 0.3, 7, u * 0.16, 41); scatter(ctx, pal.white, box, horizon + u * 0.3, 7, u * 0.06, 41); };
const birchFar: Motif = (ctx, land, box, horizon, u) => {
  hills(ctx, land.far, box, horizon, u * 1.2, 4, 43);
  row(box, 8, 47, (x, k) => {
    const h = u * 3.4 * k;
    ctx.fillStyle = land.accent; ctx.fillRect(x, horizon - h, u * 0.22, h);
    ctx.fillStyle = '#3b3b45'; for (let j = 0; j < 4; j++) ctx.fillRect(x + (j % 2) * u * 0.1, horizon - h * (0.2 + j * 0.2), u * 0.12, Math.max(1.5, u * 0.04));
    blob(ctx, land.mid, x + u * 0.1, horizon - h, u * 0.7 * k, u * 0.5 * k);
  });
};
const leavesNear: Motif = (ctx, land, box, horizon, u, pal) => { scatter(ctx, pal.gold.face, box, horizon + u * 0.2, 12, u * 0.06, 51); scatter(ctx, land.mid, box, horizon + u * 0.2, 8, u * 0.07, 53); };
const wheatFar: Motif = (ctx, land, box, horizon, u, pal) => {
  hills(ctx, land.far, box, horizon, u * 0.8, 3, 57);
  // the mill on the hill
  const x = box.l + W(box) * 0.74; const y = horizon - u * 0.5;
  ctx.fillStyle = pal.wood.face; ctx.beginPath(); ctx.moveTo(x - u * 0.3, y); ctx.lineTo(x - u * 0.2, y - u * 1.1); ctx.lineTo(x + u * 0.2, y - u * 1.1); ctx.lineTo(x + u * 0.3, y); ctx.closePath(); ctx.fill();
  stroke(ctx, pal.white, Math.max(2, u * 0.08)); for (let i = 0; i < 4; i++) { const a = 0.5 + (i / 4) * TAU; ctx.moveTo(x, y - u * 1.1); ctx.lineTo(x + Math.cos(a) * u * 0.8, y - u * 1.1 + Math.sin(a) * u * 0.8); } ctx.stroke();
  // the standing wheat
  ctx.fillStyle = land.mid; ctx.beginPath();
  const n = Math.ceil(W(box) / (u * 0.22));
  for (let i = 0; i < n; i++) { const sx = box.l + i * u * 0.22; const h = u * (0.5 + noise(60 + i) * 0.3); ctx.rect(sx, horizon - h, u * 0.1, h); oval(ctx, sx + u * 0.05, horizon - h, u * 0.07, u * 0.16); }
  ctx.fill();
};
const poppies: Motif = (ctx, land, box, horizon, u) => scatter(ctx, land.accent, box, horizon + u * 0.2, 12, u * 0.08, 61);
const hillsFar: Motif = (ctx, land, box, horizon, u, pal) => {
  hills(ctx, land.far, box, horizon, u * 2.6, 2, 67); hills(ctx, land.mid, box, horizon, u * 1.5, 3, 71); hills(ctx, land.ground2, box, horizon, u * 0.6, 4, 73);
  // sheep on the far slope
  row(box, 5, 75, (x, k) => { blob(ctx, pal.white, x, horizon - u * (0.5 + k * 0.4), u * 0.16, u * 0.12); blob(ctx, '#3b3b45', x - u * 0.14, horizon - u * (0.52 + k * 0.4), u * 0.06, u * 0.06); });
};
const orchardFar: Motif = (ctx, land, box, horizon, u) => {
  hills(ctx, land.far, box, horizon, u * 0.9, 4, 79);
  row(box, 7, 81, (x, k) => {
    tree(ctx, x, horizon, u * 1.7 * k, land.mid, '#8a5f40');
    ctx.fillStyle = land.accent; ctx.beginPath(); for (let j = 0; j < 4; j++) dot(ctx, x + (noise(83 + j + x) - 0.5) * u * k, horizon - u * (1.0 + noise(87 + j + x) * 0.7) * k, u * 0.08); ctx.fill();
  });
};
const apples: Motif = (ctx, land, box, horizon, u) => scatter(ctx, land.accent, box, horizon + u * 0.2, 8, u * 0.09, 89);
const riverFar: Motif = (ctx, land, box, horizon, u) => {
  hills(ctx, land.far, box, horizon - u * 0.3, u * 1.3, 3, 91);
  // the river bends across
  ctx.fillStyle = land.mid; ctx.beginPath(); ctx.moveTo(box.l, horizon - u * 0.7);
  ctx.bezierCurveTo(box.l + W(box) * 0.3, horizon - u * 1.1, box.l + W(box) * 0.6, horizon - u * 0.2, box.r, horizon - u * 0.6);
  ctx.lineTo(box.r, horizon + 1); ctx.lineTo(box.l, horizon + 1); ctx.closePath(); ctx.fill();
  // willows
  row(box, 4, 93, (x, k) => { tree(ctx, x, horizon - u * 0.1, u * 1.9 * k, land.far, '#8a5f40'); stroke(ctx, land.far, Math.max(2, u * 0.06)); for (let j = -2; j <= 2; j++) { ctx.moveTo(x + j * u * 0.2 * k, horizon - u * 1.3 * k); ctx.lineTo(x + j * u * 0.26 * k, horizon - u * 0.5 * k); } ctx.stroke(); });
};
const pebbles: Motif = (ctx, land, box, horizon, u, pal) => { scatter(ctx, pal.sulk.grey.light, box, horizon + u * 0.2, 10, u * 0.09, 95); scatter(ctx, land.accent, box, horizon + u * 0.2, 5, u * 0.05, 97); };
const pinesFar: Motif = (ctx, land, box, horizon, u) => {
  hills(ctx, land.far, box, horizon, u * 0.8, 3, 99);
  row(box, 7, 101, (x, k) => tree(ctx, x, horizon, u * 1.1 * k, land.far, '#5d4037', false));
  row(box, 5, 103, (x, k) => tree(ctx, x, horizon + u * 0.1, u * 1.6 * k, land.mid, '#5d4037', false));
};
const cones: Motif = (ctx, land, box, horizon, u, pal) => { scatter(ctx, pal.wood.face, box, horizon + u * 0.2, 9, u * 0.08, 105); scatter(ctx, land.accent, box, horizon + u * 0.2, 5, u * 0.06, 107); };
const peaksFar: Motif = (ctx, land, box, horizon, u, pal) => {
  row(box, 4, 109, (x, k) => {
    const h = u * 2.3 * k; const w = u * 2 * k;
    ctx.fillStyle = land.far; ctx.beginPath(); ctx.moveTo(x - w, horizon); ctx.lineTo(x, horizon - h); ctx.lineTo(x + w, horizon); ctx.closePath(); ctx.fill();
    ctx.fillStyle = pal.white; ctx.beginPath(); ctx.moveTo(x - w * 0.26, horizon - h * 0.74); ctx.lineTo(x, horizon - h); ctx.lineTo(x + w * 0.26, horizon - h * 0.74); ctx.lineTo(x + w * 0.1, horizon - h * 0.66); ctx.lineTo(x, horizon - h * 0.76); ctx.lineTo(x - w * 0.12, horizon - h * 0.66); ctx.closePath(); ctx.fill();
  });
  hills(ctx, land.mid, box, horizon, u * 0.8, 4, 111);
};
const cloudsFar: Motif = (ctx, land, box, horizon, u, pal) => {
  // a rainbow, and clouds all the way down
  const cx = box.l + W(box) * 0.3;
  pal.rainbow.forEach((c, i) => { stroke(ctx, c, Math.max(2, u * 0.12)); ctx.globalAlpha = 0.55; ctx.arc(cx, horizon, u * (3.6 - i * 0.13), Math.PI, TAU); ctx.stroke(); ctx.globalAlpha = 1; });
  puffs(ctx, land.mid, box, horizon - u * 0.3, u * 2, 4, 113);
  puffs(ctx, land.far, box, horizon, u * 1.6, 6, 117);
};
const cloudsNear: Motif = (ctx, land, box, horizon, u) => { ctx.globalAlpha = 0.6; puffs(ctx, land.far, box, horizon + (box.b - horizon) * 0.5, u * 0.7, 5, 119); ctx.globalAlpha = 1; };
const nightFar: Motif = (ctx, land, box, horizon, u, pal) => {
  stars(ctx, pal.white, box, horizon, u, 60);
  // the moon
  const x = box.l + W(box) * 0.78; const y = box.t + (horizon - box.t) * 0.4;
  blob(ctx, land.accent, x, y, u * 0.6, u * 0.6); blob(ctx, land.top, x + u * 0.24, y - u * 0.12, u * 0.5, u * 0.5);
  puffs(ctx, land.far, box, horizon, u * 1.5, 5, 123);
};
const glow: Motif = (ctx, land, box, horizon, u) => scatter(ctx, land.accent, box, horizon + u * 0.2, 10, u * 0.04, 127);
const castleFar: Motif = (ctx, land, box, horizon, u, pal) => {
  stars(ctx, pal.white, box, horizon, u, 30);
  // towers, the tallest with the wind's flag
  ctx.fillStyle = land.far;
  row(box, 6, 131, (x, k, i) => {
    const h = u * (0.9 + k * 1.1); const w = u * (0.6 + k * 0.3);
    ctx.fillRect(x - w / 2, horizon - h, w, h);
    ctx.beginPath(); ctx.moveTo(x - w * 0.7, horizon - h); ctx.lineTo(x, horizon - h - w * 1.1); ctx.lineTo(x + w * 0.7, horizon - h); ctx.closePath(); ctx.fill();
    if (i % 2 === 0) { ctx.fillStyle = land.accent; ctx.fillRect(x - w * 0.12, horizon - h * 0.7, w * 0.24, w * 0.4); ctx.fillStyle = land.far; }
  });
  hills(ctx, land.mid, box, horizon, u * 0.7, 5, 133);
  // curls of wind
  stroke(ctx, pal.white, Math.max(2, u * 0.06)); ctx.globalAlpha = 0.5;
  row(box, 3, 137, (x, k) => { const y = box.t + (horizon - box.t) * (0.3 + k * 0.2); ctx.moveTo(x - u, y); ctx.quadraticCurveTo(x, y - u * 0.3, x + u * 0.5, y); ctx.arc(x + u * 0.5, y - u * 0.16, u * 0.16, Math.PI / 2, -Math.PI * 0.8, true); });
  ctx.stroke(); ctx.globalAlpha = 1;
};
const tiles: Motif = (ctx, land: LandTones, box, horizon, u) => {
  ctx.strokeStyle = land.ground2; ctx.lineWidth = Math.max(1, u * 0.03); ctx.globalAlpha = 0.6; ctx.beginPath();
  for (let i = 1; i < 5; i++) { const y = horizon + ((box.b - horizon) * i) / 5; ctx.moveTo(box.l, y); ctx.lineTo(box.r, y); }
  ctx.stroke(); ctx.globalAlpha = 1;
};

export function register(): void {
  registerMotifs([
    [pondFar, pondNear], [birchFar, leavesNear], [wheatFar, poppies], [hillsFar, null], [orchardFar, apples], [riverFar, pebbles],
    [pinesFar, cones], [peaksFar, null], [cloudsFar, cloudsNear], [nightFar, glow], [castleFar, tiles],
  ]);
  registerFarArt(LOOKS, boss);
}
