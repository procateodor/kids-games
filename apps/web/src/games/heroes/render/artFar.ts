import { TAU, noise } from '../../kit/canvas';
import type { GrumpId } from '../engine/types';
import { blob, cloudBody, dot, grumpFace, oval, registerFarArt, shapeBody, type Ctx, type Look, type Mood, type Shape } from './art';
import { hills, registerMotifs, type Box, type Motif } from './backdrop';
import type { LandTones, Palette, Tint, Tone } from './palette';

/**
 * What the road brings after its first land (D-197): the thirteen later kinds of Grump, each told apart by its own
 * outline (a dart, a tear, a funnel, a star…) and one thing it wears, the twelve bosses, and the eleven lands past the meadow. A file
 * apart, fetched with the second land (or the tower).
 */
const stroke = (ctx: Ctx, color: string, w: number): void => { ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); };
const bolt = (ctx: Ctx, x: number, y: number, s: number, color: string): void => {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x + 0.1 * s, y - s); ctx.lineTo(x - 0.5 * s, y + 0.1 * s); ctx.lineTo(x - 0.05 * s, y + 0.1 * s); ctx.lineTo(x - 0.25 * s, y + s); ctx.lineTo(x + 0.5 * s, y - 0.2 * s); ctx.lineTo(x + 0.05 * s, y - 0.2 * s);
  ctx.closePath();
  ctx.fill();
};

/* ---------------- outlines: each kind has its own, so it is told apart with no colour and small ---------------- */

/** A closed outline through points with rounded corners, in units of `r`. */
function rounded(ctx: Ctx, r: number, pts: ReadonlyArray<readonly [number, number]>, bend: number): void {
  const n = pts.length;
  ctx.moveTo(((pts[n - 1]![0] + pts[0]![0]) / 2) * r, ((pts[n - 1]![1] + pts[0]![1]) / 2) * r);
  for (let i = 0; i < n; i++) { const a = pts[i]!; const b = pts[(i + 1) % n]!; ctx.arcTo(a[0] * r, a[1] * r, ((a[0] + b[0]) / 2) * r, ((a[1] + b[1]) / 2) * r, bend * r); }
  ctx.closePath();
}
/** A sprinter: a round nose forward (it runs to the left), its back blown out into three tails. */
const DART: Shape = (ctx, r) => {
  ctx.beginPath();
  dot(ctx, -0.22 * r, 0.06 * r, 0.76 * r);
  ctx.moveTo(-0.3 * r, -0.69 * r); ctx.quadraticCurveTo(0.7 * r, -0.86 * r, 1.4 * r, -0.62 * r); ctx.quadraticCurveTo(0.95 * r, -0.42 * r, 0.72 * r, -0.24 * r);
  ctx.quadraticCurveTo(1.2 * r, -0.16 * r, 1.56 * r, 0.04 * r); ctx.quadraticCurveTo(1 * r, 0.16 * r, 0.7 * r, 0.3 * r);
  ctx.quadraticCurveTo(1 * r, 0.4 * r, 1.24 * r, 0.66 * r); ctx.quadraticCurveTo(0.4 * r, 0.86 * r, -0.3 * r, 0.8 * r); ctx.closePath();
};
/** A rain cloud: broad and low, humped in three. */
const SHELF: Shape = (ctx, r) => {
  ctx.beginPath();
  dot(ctx, -0.78 * r, 0.12 * r, 0.4 * r); dot(ctx, 0.8 * r, 0.12 * r, 0.38 * r); dot(ctx, -0.3 * r, -0.16 * r, 0.44 * r); dot(ctx, 0.34 * r, -0.12 * r, 0.42 * r);
  ctx.roundRect(-1.18 * r, 0.06 * r, 2.36 * r, 0.56 * r, 0.28 * r);
};
/** A lump: a big block, flat on top, a knob at each side. */
const LUMP: Shape = (ctx, r) => { ctx.beginPath(); ctx.roundRect(-0.98 * r, -0.92 * r, 1.96 * r, 1.74 * r, 0.42 * r); dot(ctx, -1.02 * r, 0.3 * r, 0.24 * r); dot(ctx, 1.02 * r, 0.3 * r, 0.24 * r); };
/** A hand mirror: a disc on a handle and a foot. */
const MIRROR: Shape = (ctx, r) => { ctx.beginPath(); dot(ctx, 0, -0.12 * r, 0.9 * r); ctx.roundRect(-0.15 * r, 0.6 * r, 0.3 * r, 0.42 * r, 0.1 * r); ctx.roundRect(-0.52 * r, 0.88 * r, 1.04 * r, 0.2 * r, 0.1 * r); };
/** Thunder: a cloud with a zigzag for a tail. */
const THUNDER: Shape = (ctx, r) => {
  ctx.beginPath();
  dot(ctx, -0.56 * r, -0.02 * r, 0.44 * r); dot(ctx, 0.56 * r, 0 * r, 0.42 * r); dot(ctx, -0.16 * r, -0.42 * r, 0.5 * r); dot(ctx, 0.32 * r, -0.3 * r, 0.42 * r);
  ctx.roundRect(-0.98 * r, 0 * r, 1.94 * r, 0.56 * r, 0.28 * r);
  ctx.moveTo(-0.1 * r, 0.4 * r); ctx.lineTo(0.62 * r, 0.4 * r); ctx.lineTo(0.3 * r, 0.76 * r); ctx.lineTo(0.56 * r, 0.76 * r); ctx.lineTo(-0.1 * r, 1.3 * r); ctx.lineTo(0.08 * r, 0.9 * r); ctx.lineTo(-0.24 * r, 0.9 * r); ctx.closePath();
};
/** Mist: four long wisps, one over the other, each a little to its own side. */
const MIST: Shape = (ctx, r, t) => {
  const k = Math.sin(t / 700) * 0.07;
  ctx.beginPath();
  for (const [x, y, w] of [[-0.42 + k, -0.72, 1.1], [-1.24 - k, -0.34, 2.2], [-0.96 + k, 0.06, 2.3], [-1.3 - k, 0.46, 1.9]] as const) ctx.roundRect(x * r, y * r, w * r, 0.44 * r, 0.22 * r);
  ctx.rect(-0.7 * r, -0.4 * r, 1.4 * r, 1.0 * r);
};
/** A whiner: one great tear. */
const TEAR: Shape = (ctx, r) => { ctx.beginPath(); ctx.moveTo(0.16 * r, -1.36 * r); ctx.bezierCurveTo(0.24 * r, -0.8 * r, 0.94 * r, -0.44 * r, 0.9 * r, 0.16 * r); ctx.bezierCurveTo(0.88 * r, 1.04 * r, -0.88 * r, 1.04 * r, -0.9 * r, 0.16 * r); ctx.bezierCurveTo(-0.94 * r, -0.4 * r, -0.06 * r, -0.7 * r, 0.16 * r, -1.36 * r); ctx.closePath(); };
/** Frost: a block of ice, corners cut, three spikes on its head. */
const ICE: Shape = (ctx, r) => { ctx.beginPath(); ctx.moveTo(-0.9 * r, 0.5 * r); for (const [x, y] of [[-0.9, -0.36], [-0.72, -0.62], [-0.62, -1.04], [-0.32, -0.7], [0, -1.32], [0.32, -0.7], [0.62, -1.04], [0.72, -0.62], [0.9, -0.36], [0.9, 0.5], [0.6, 0.8], [-0.6, 0.8]] as const) ctx.lineTo(x * r, y * r); ctx.closePath(); };
/** A whirl: a funnel, wide above and a wandering point below. */
const FUNNEL: Shape = (ctx, r, t) => {
  const k = Math.sin(t / 250) * 0.12 * r;
  ctx.beginPath();
  ctx.moveTo(-1.16 * r, -0.72 * r); ctx.quadraticCurveTo(-1.16 * r, -1.02 * r, 0, -1.02 * r); ctx.quadraticCurveTo(1.16 * r, -1.02 * r, 1.16 * r, -0.72 * r);
  ctx.quadraticCurveTo(1.1 * r, -0.44 * r, 0.86 * r, -0.3 * r); ctx.quadraticCurveTo(1 * r, 0.1 * r, 0.6 * r, 0.34 * r); ctx.quadraticCurveTo(0.62 * r, 0.72 * r, 0.2 * r + k, 0.86 * r); ctx.lineTo(k * 1.6, 1.3 * r);
  ctx.lineTo(-0.24 * r + k, 0.82 * r); ctx.quadraticCurveTo(-0.62 * r, 0.66 * r, -0.6 * r, 0.34 * r); ctx.quadraticCurveTo(-1 * r, 0.1 * r, -0.86 * r, -0.3 * r); ctx.quadraticCurveTo(-1.1 * r, -0.44 * r, -1.16 * r, -0.72 * r); ctx.closePath();
};
/** A shade: a tall hooded sheet with a wavy hem. */
const SHEET: Shape = (ctx, r, t) => {
  const k = Math.sin(t / 420) * 0.05;
  ctx.beginPath(); ctx.moveTo(-0.76 * r, 1.0 * r);
  ctx.bezierCurveTo(-0.72 * r, 0.2 * r, -0.9 * r, -1.0 * r, -0.1 * r, -1.14 * r); ctx.quadraticCurveTo(0.24 * r, -1.2 * r, 0.56 * r, -1.44 * r); ctx.bezierCurveTo(0.5 * r, -1.1 * r, 0.74 * r, -0.6 * r, 0.72 * r, 0 * r); ctx.lineTo(0.8 * r, 1.0 * r);
  for (let i = 0; i < 3; i++) { const a = 0.8 - i * 0.52; ctx.quadraticCurveTo((a - 0.13) * r, (0.98 + k) * r, (a - 0.26) * r, 0.74 * r); ctx.quadraticCurveTo((a - 0.39) * r, (0.98 - k) * r, (a - 0.52) * r, 1.0 * r); }
  ctx.closePath();
};
/** Twins: two round heads on one body. */
const TWINS: Shape = (ctx, r) => { ctx.beginPath(); dot(ctx, -0.58 * r, -0.3 * r, 0.62 * r); dot(ctx, 0.66 * r, -0.42 * r, 0.54 * r); ctx.roundRect(-1.2 * r, -0.1 * r, 2.4 * r, 0.88 * r, 0.42 * r); };
/** An echo: a round head with two enormous ears. */
const EARS: Shape = (ctx, r) => {
  ctx.beginPath(); dot(ctx, 0, 0.1 * r, 0.72 * r);
  // (both wind the same way round as the head, so where they lie over it nothing is left out)
  ctx.moveTo(0.3 * r, -0.4 * r); ctx.quadraticCurveTo(0.7 * r, -1.36 * r, 1.42 * r, -1.1 * r); ctx.quadraticCurveTo(1.62 * r, -0.2 * r, 0.6 * r, 0.3 * r); ctx.closePath();
  ctx.moveTo(-0.6 * r, 0.3 * r); ctx.quadraticCurveTo(-1.62 * r, -0.2 * r, -1.42 * r, -1.1 * r); ctx.quadraticCurveTo(-0.7 * r, -1.36 * r, -0.3 * r, -0.4 * r); ctx.closePath();
};
/** A star: five round points. */
const STAR: Shape = (ctx, r) => { const pts: Array<readonly [number, number]> = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i / 10) * TAU; const k = i % 2 ? 0.74 : 1.44; pts.push([Math.cos(a) * k, Math.sin(a) * k]); } ctx.beginPath(); rounded(ctx, r, pts, 0.14); };

const LOOKS: Partial<Record<GrumpId, Look>> = {
  iute: {
    tint: 'moss', shape: DART,
    under: (ctx, r, _m, _p, t, tone) => {
      // it leaves streaks behind as it runs
      stroke(ctx, tone.edge, Math.max(2, 0.08 * r));
      for (let i = 0; i < 2; i++) { const k = ((t / 300 + i * 0.37) % 1) * 0.3 * r; ctx.moveTo(1.5 * r + k, (-0.3 + i * 0.66) * r); ctx.lineTo(1.8 * r + k, (-0.3 + i * 0.66) * r); }
      ctx.stroke();
    },
  },
  ploaie: {
    tint: 'rain', shape: SHELF,
    under: (ctx, r, mood, pal, t) => {
      if (mood === 1) return;
      stroke(ctx, pal.fam[1]!.face, Math.max(1.5, 0.09 * r));
      for (let i = 0; i < 5; i++) { const k = (t / 500 + i * 0.23) % 1; const x = (-0.9 + i * 0.45) * r; ctx.moveTo(x, (0.72 + k * 0.3) * r); ctx.lineTo(x - 0.1 * r, (0.98 + k * 0.3) * r); }
      ctx.stroke();
    },
  },
  oglinda: {
    tint: 'plum', shape: MIRROR, y: -0.24,
    over: (ctx, r, mood, pal) => {
      // its gold rim and a gleam on the glass
      stroke(ctx, pal.gold.face, Math.max(2, 0.13 * r)); ctx.arc(0, -0.12 * r, 0.86 * r, 0, TAU); ctx.stroke();
      if (mood !== 1) { stroke(ctx, pal.sulk.plum.light, Math.max(1.5, 0.08 * r)); ctx.moveTo(0.34 * r, -0.64 * r); ctx.lineTo(0.56 * r, -0.4 * r); ctx.stroke(); }
    },
  },
  ghem: {
    tint: 'sand', shape: LUMP,
    over: (ctx, r, _m, _p, _t, tone) => { ctx.fillStyle = tone.edge; ctx.beginPath(); for (const [x, y] of [[-0.62, -0.5], [0.6, -0.56], [0.7, 0.44], [-0.02, -0.62]] as const) dot(ctx, x * r, y * r, 0.09 * r); ctx.fill(); },
  },
  tuna: {
    tint: 'storm', shape: THUNDER, y: -0.12,
    // (the tail of the zigzag is lit while it sulks)
    over: (ctx, r, mood, pal) => { if (mood !== 1) bolt(ctx, 0.2 * r, 0.92 * r, 0.32 * r, pal.gold.face); },
  },
  ceata: { tint: 'grey', shape: MIST },
  bocet: {
    tint: 'rain', shape: TEAR, y: 0.04,
    over: (ctx, r, mood, pal, t) => {
      if (mood === 1) return;
      // two tears of its own
      const k = (t / 900) % 1;
      ctx.fillStyle = pal.white;
      ctx.beginPath(); oval(ctx, -0.42 * r, (0.4 + k * 0.3) * r, 0.08 * r, 0.12 * r); oval(ctx, 0.42 * r, (0.4 + ((k + 0.5) % 1) * 0.3) * r, 0.08 * r, 0.12 * r); ctx.fill();
    },
  },
  gheata: {
    tint: 'ice', shape: ICE,
    over: (ctx, r, mood, pal) => { if (mood !== 1) { stroke(ctx, pal.white, Math.max(1.5, 0.08 * r)); ctx.moveTo(-0.68 * r, -0.3 * r); ctx.lineTo(-0.68 * r, 0.12 * r); ctx.moveTo(0.5 * r, 0.62 * r); ctx.lineTo(0.7 * r, 0.42 * r); ctx.stroke(); } },
  },
  vartej: {
    tint: 'moss', shape: FUNNEL, y: -0.26,
    over: (ctx, r, _m, _p, _t, tone) => {
      // the bands that wind round it
      stroke(ctx, tone.edge, Math.max(1.5, 0.08 * r));
      ctx.moveTo(-0.8 * r, -0.74 * r); ctx.quadraticCurveTo(0.1 * r, -0.56 * r, 0.9 * r, -0.76 * r); ctx.moveTo(-0.44 * r, 0.44 * r); ctx.quadraticCurveTo(0.1 * r, 0.56 * r, 0.5 * r, 0.42 * r); ctx.moveTo(-0.16 * r, 0.82 * r); ctx.lineTo(0.18 * r, 0.8 * r);
      ctx.stroke();
    },
  },
  umbra: { tint: 'plum', shape: SHEET, y: -0.3 },
  geaman: {
    tint: 'warm', shape: TWINS,
    over: (ctx, r, mood, pal) => { ctx.save(); ctx.translate(0.7 * r, -0.48 * r); grumpFace(ctx, r * 0.56, mood, pal); ctx.restore(); },
  },
  ecou: {
    tint: 'storm', shape: EARS,
    over: (ctx, r, _m, _p, _t, tone) => { for (const k of [-1, 1]) blob(ctx, tone.light, k * 1.02 * r, -0.62 * r, 0.2 * r, 0.4 * r, k * 0.7); },
    under: (ctx, r, _m, _p, t, tone) => {
      stroke(ctx, tone.light, Math.max(1.5, 0.06 * r));
      for (let i = 0; i < 2; i++) { const k = (1.1 + i * 0.22 + ((t / 900) % 1) * 0.22) * r; ctx.moveTo(-k * Math.cos(0.5), k * Math.sin(0.5)); ctx.arc(0, 0, k, Math.PI - 0.5, Math.PI - 0.1, false); ctx.moveTo(k * Math.cos(0.1), k * Math.sin(0.1)); ctx.arc(0, 0, k, 0.1, 0.5); }
      ctx.stroke();
    },
  },
  stea: { tint: 'sand', shape: STAR, y: -0.02 },
};

/** The bosses' own outlines, where a cloud would not say what they are: a heap of leaves, a boulder, an apple, a funnel, a cone, ears, an anvil of a thunderhead, a moon. */
const HEAP: Shape = (ctx, r) => { ctx.beginPath(); for (let i = 0; i < 9; i++) { const a = Math.PI * (0.98 + (i / 8) * 1.04); oval(ctx, Math.cos(a) * 0.92 * r, 0.5 * r + Math.sin(a) * 1.12 * r, 0.46 * r, 0.26 * r, a); } dot(ctx, 0, 0.02 * r, 0.92 * r); ctx.roundRect(-1.3 * r, 0.3 * r, 2.6 * r, 0.52 * r, 0.24 * r); };
const BOULDER: Shape = (ctx, r) => { ctx.beginPath(); rounded(ctx, r, [[-1.3, 0.8], [-1.24, -0.2], [-0.72, -0.96], [0.3, -1.12], [1.1, -0.6], [1.34, 0.24], [1.16, 0.8]], 0.16); };
const APPLE: Shape = (ctx, r) => { ctx.beginPath(); ctx.moveTo(0, -0.8 * r); ctx.bezierCurveTo(0.5 * r, -1.24 * r, 1.36 * r, -0.86 * r, 1.22 * r, 0 * r); ctx.bezierCurveTo(1.12 * r, 0.7 * r, 0.6 * r, 1.0 * r, 0.24 * r, 0.8 * r); ctx.quadraticCurveTo(0, 0.7 * r, -0.24 * r, 0.8 * r); ctx.bezierCurveTo(-0.6 * r, 1.0 * r, -1.12 * r, 0.7 * r, -1.22 * r, 0); ctx.bezierCurveTo(-1.36 * r, -0.86 * r, -0.5 * r, -1.24 * r, 0, -0.8 * r); ctx.closePath(); };
const CONE: Shape = (ctx, r) => { ctx.beginPath(); ctx.moveTo(0, -1.3 * r); for (const k of [1, -1]) { const at = k > 0 ? [0, 1, 2, 3] : [3, 2, 1, 0]; for (const i of at) { const y = -0.9 + i * 0.5; const w = [0.72, 1.06, 1.16, 0.8][i]!; if (k > 0) { ctx.lineTo(w * r, (y + 0.24) * r); ctx.lineTo((w - 0.22) * r, (y + 0.26) * r); } else { ctx.lineTo(-(w - 0.22) * r, (y + 0.26) * r); ctx.lineTo(-w * r, (y + 0.24) * r); } } } ctx.closePath(); };
const ANVIL: Shape = (ctx, r) => { ctx.beginPath(); ctx.roundRect(-1.5 * r, -0.96 * r, 3 * r, 0.56 * r, 0.28 * r); dot(ctx, -0.5 * r, -0.9 * r, 0.36 * r); dot(ctx, 0.36 * r, -0.94 * r, 0.44 * r); ctx.moveTo(-1.1 * r, -0.6 * r); ctx.lineTo(1.1 * r, -0.6 * r); ctx.quadraticCurveTo(0.7 * r, 0, 0.96 * r, 0.8 * r); ctx.lineTo(-0.96 * r, 0.8 * r); ctx.quadraticCurveTo(-0.7 * r, 0, -1.1 * r, -0.6 * r); ctx.closePath(); };
const MOON: Shape = (ctx, r) => { ctx.beginPath(); ctx.moveTo(0.72 * r, -1.14 * r); ctx.bezierCurveTo(-0.5 * r, -1.5 * r, -1.3 * r, -0.7 * r, -1.26 * r, 0.02 * r); ctx.bezierCurveTo(-1.2 * r, 0.86 * r, -0.2 * r, 1.24 * r, 0.98 * r, 0.72 * r); ctx.bezierCurveTo(0.5 * r, 0.5 * r, 0.5 * r, -0.7 * r, 0.72 * r, -1.14 * r); ctx.closePath(); };
const BOSS_SHAPE: Readonly<Record<number, { shape: Shape; k?: number; x?: number; y?: number }>> = {
  2: { shape: HEAP, y: 0.1 }, 4: { shape: BOULDER }, 5: { shape: APPLE }, 6: { shape: FUNNEL, k: 1.12, y: -0.36 }, 7: { shape: CONE }, 8: { shape: EARS, k: 1.12 }, 9: { shape: ANVIL }, 10: { shape: MOON, x: -0.36 },
};

const CROWN: Readonly<Record<number, readonly [x: number, up: number]>> = { 0: [0, 0.14], 2: [0, 0.14], 3: [0, 0.3], 5: [-0.52, 0], 7: [0, 0.3], 9: [0.36, 0.28], 11: [0, -0.04] };
const BOSS_TINT: readonly Tint[] = ['warm', 'rain', 'moss', 'sand', 'grey', 'moss', 'rain', 'moss', 'ice', 'storm', 'plum', 'storm'];

function crown(ctx: Ctx, x: number, y: number, w: number, pal: Palette): void {
  ctx.fillStyle = pal.gold.face;
  ctx.beginPath();
  ctx.moveTo(x - w, y); ctx.lineTo(x - w, y - w * 0.9); ctx.lineTo(x - w * 0.45, y - w * 0.4); ctx.lineTo(x, y - w * 1.05); ctx.lineTo(x + w * 0.45, y - w * 0.4); ctx.lineTo(x + w, y - w * 0.9); ctx.lineTo(x + w, y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = pal.gold.edge;
  ctx.fillRect(x - w, y - w * 0.16, w * 2, w * 0.2);
}

/** How far out a boss's hands are, for those wider or narrower than a cloud. */
const REACH: Readonly<Record<number, number>> = { 2: 1.42, 4: 1.4, 5: 1.36, 6: 1.16, 7: 1.28, 8: 1.14, 9: 1.24, 10: 1.3 };
/** The hands' height, 0 at its sides and 1 up: it goes there smoothly from one frame to the next. */
let lift = 0;
let liftAt = 0;

/** Its two soft hands: they sway at its sides, go up while it tells a move, and wave when it is glad. */
function hands(ctx: Ctx, id: number, r: number, mood: Mood, tone: Tone, t: number): void {
  const to = mood === 0 ? 0 : 1;
  // (a small picture that stands still has them where they belong)
  const k = t === 0 ? to : (lift += (to - lift) * Math.min(1, Math.max(0, t - liftAt) / 90));
  if (t !== 0) liftAt = t;
  const x = (REACH[id] ?? 1.22) * r;
  for (const d of [-1, 1]) {
    const y = (0.42 - 1.05 * k + Math.sin(t / (mood === 1 ? 110 : 420) + d) * (mood === 1 ? 0.12 : 0.04)) * r;
    for (const [c, q] of [[tone.edge, 0.05], [tone.face, 0]] as const) { ctx.fillStyle = c; ctx.beginPath(); dot(ctx, d * x, y, (0.24 + q) * r); dot(ctx, d * (x - 0.16 * r), y - 0.14 * r, (0.12 + q) * r); dot(ctx, d * x, y - 0.22 * r, (0.12 + q) * r); dot(ctx, d * (x + 0.18 * r), y - 0.12 * r, (0.12 + q) * r); ctx.fill(); }
    blob(ctx, tone.light, d * x - 0.05 * r, y - 0.06 * r, 0.07 * r, 0.06 * r);
  }
}

/** A boss: a big cloud of its land's tint with a bigger face, a crown, and the thing its land gave it. */
function boss(ctx: Ctx, id: number, r: number, mood: Mood, pal: Palette, t: number): void {
  const tone = mood === 1 ? pal.happy : pal.sulk[BOSS_TINT[id] ?? 'grey'];
  const sulky = mood !== 1;
  if (id === 6) { stroke(ctx, pal.fam[1]!.face, Math.max(3, 0.1 * r)); const a = t / 500; for (let i = 0; i < 2; i++) { ctx.moveTo(Math.cos(a + i * Math.PI) * 1.25 * r, 0.9 * r + Math.sin(a + i * Math.PI) * 0.16 * r); ctx.ellipse(0, 0.9 * r, 1.25 * r, 0.16 * r, 0, a + i * Math.PI, a + i * Math.PI + 2); } ctx.stroke(); }
  if (id === 8) { stroke(ctx, tone.light, Math.max(2, 0.05 * r)); for (let i = 0; i < 2; i++) { const k = (1.2 + i * 0.2 + ((t / 900) % 1) * 0.2) * r; ctx.moveTo(-k * Math.cos(0.6), -k * Math.sin(0.6)); ctx.arc(0, 0, k, Math.PI + 0.6, Math.PI - 0.6, true); ctx.moveTo(k * Math.cos(0.6), -k * Math.sin(0.6)); ctx.arc(0, 0, k, -0.6, 0.6); } ctx.stroke(); }
  if (id === 11) { stroke(ctx, tone.light, Math.max(3, 0.09 * r)); const k = Math.sin(t / 400) * 0.1 * r; ctx.moveTo(-1.7 * r + k, -0.2 * r); ctx.quadraticCurveTo(-1.2 * r, -0.5 * r, -0.9 * r + k, -0.1 * r); ctx.moveTo(1.7 * r - k, 0.3 * r); ctx.quadraticCurveTo(1.2 * r, 0, 0.9 * r - k, 0.4 * r); ctx.stroke(); }
  const own = BOSS_SHAPE[id];
  if (own) shapeBody(ctx, r * (own.k ?? 1), t, own.shape, tone); else cloudBody(ctx, r, 1.12, 1.14, tone);
  hands(ctx, id, r, mood, tone, t);
  ctx.save(); ctx.translate((own?.x ?? 0) * r, 0); grumpFace(ctx, r * (own?.x ? 0.95 : 1.15), mood, pal, (0.14 + (own?.y ?? 0)) * r); ctx.restore();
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
      if (sulky) { bolt(ctx, -0.98 * r, top - 0.22 * r, 0.42 * r, pal.gold.face); bolt(ctx, 1.06 * r, top - 0.22 * r, 0.42 * r, pal.gold.face); }
      break;
    case 10: { // a nightcap with a little moon
      ctx.fillStyle = pal.fam[3]!.edge; ctx.beginPath(); ctx.moveTo(-0.56 * r, top + 0.14 * r); ctx.quadraticCurveTo(0.1 * r, top - 0.9 * r, 0.9 * r, top - 0.3 * r); ctx.quadraticCurveTo(0.3 * r, top - 0.3 * r, 0.56 * r, top + 0.14 * r); ctx.closePath(); ctx.fill();
      blob(ctx, pal.gold.light, 0.92 * r, top - 0.28 * r, 0.14 * r, 0.14 * r);
      break;
    }
    default:
  }
  // (each one's crown sits on the top of its own outline; the last boss wears the great one)
  if (id !== 10 && id !== 1) crown(ctx, (CROWN[id]?.[0] ?? 0) * r, top - (CROWN[id]?.[1] ?? 0.02) * r, (id === 11 ? 0.46 : 0.32) * r, pal);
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
const birchFar: Motif = (ctx, land, box, horizon, u) => {
  hills(ctx, land.far, box, horizon, u * 1.2, 4, 43);
  row(box, 8, 47, (x, k) => {
    const h = u * 3.4 * k;
    ctx.fillStyle = land.accent; ctx.fillRect(x, horizon - h, u * 0.22, h);
    ctx.fillStyle = '#3b3b45'; for (let j = 0; j < 4; j++) ctx.fillRect(x + (j % 2) * u * 0.1, horizon - h * (0.2 + j * 0.2), u * 0.12, Math.max(1.5, u * 0.04));
    blob(ctx, land.mid, x + u * 0.1, horizon - h, u * 0.7 * k, u * 0.5 * k);
  });
};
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
const riverFar: Motif = (ctx, land, box, horizon, u) => {
  hills(ctx, land.far, box, horizon - u * 0.3, u * 1.3, 3, 91);
  // the river bends across
  ctx.fillStyle = land.mid; ctx.beginPath(); ctx.moveTo(box.l, horizon - u * 0.7);
  ctx.bezierCurveTo(box.l + W(box) * 0.3, horizon - u * 1.1, box.l + W(box) * 0.6, horizon - u * 0.2, box.r, horizon - u * 0.6);
  ctx.lineTo(box.r, horizon + 1); ctx.lineTo(box.l, horizon + 1); ctx.closePath(); ctx.fill();
  // willows
  row(box, 4, 93, (x, k) => { tree(ctx, x, horizon - u * 0.1, u * 1.9 * k, land.far, '#8a5f40'); stroke(ctx, land.far, Math.max(2, u * 0.06)); for (let j = -2; j <= 2; j++) { ctx.moveTo(x + j * u * 0.2 * k, horizon - u * 1.3 * k); ctx.lineTo(x + j * u * 0.26 * k, horizon - u * 0.5 * k); } ctx.stroke(); });
};
const pinesFar: Motif = (ctx, land, box, horizon, u) => {
  hills(ctx, land.far, box, horizon, u * 0.8, 3, 99);
  row(box, 7, 101, (x, k) => tree(ctx, x, horizon, u * 1.1 * k, land.far, '#5d4037', false));
  row(box, 5, 103, (x, k) => tree(ctx, x, horizon + u * 0.1, u * 1.6 * k, land.mid, '#5d4037', false));
};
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
    [pondFar, null], [birchFar, null], [wheatFar, null], [hillsFar, null], [orchardFar, null], [riverFar, null],
    [pinesFar, null], [peaksFar, null], [cloudsFar, cloudsNear], [nightFar, null], [castleFar, tiles],
  ]);
  registerFarArt(LOOKS, boss);
}
