import { TAU, noise } from '../../kit/canvas';
import type { Ground, Palette, Tone } from './palette';

/**
 * The ten places' own things (D-198): what the walls of each are made of (planters, crates, apple boxes, boulders,
 * reeds, barn boxes, logs, rocks, sandstone, mud), what grows round the room, what its bushes bear and what lies on
 * its floor. A file apart from the renderer: it comes just after the game, which draws plain blocks and tufts until
 * then. Everything is painted in tiles (the context is scaled so that a tile is 1) and kept by the renderer in small
 * pictures, so nothing here runs every frame.
 */
type Ctx = CanvasRenderingContext2D;

const oval = (ctx: Ctx, x: number, y: number, rx: number, ry: number, color: string, turn = 0): void => { ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, turn, 0, TAU); ctx.fill(); };
const box = (ctx: Ctx, x: number, y: number, w: number, h: number, r: number, color: string): void => { ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); };
const line = (ctx: Ctx, w: number, color: string, ...p: number[]): void => {
  ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath();
  for (let i = 0; i < p.length; i += 2) { if (i) ctx.lineTo(p[i]!, p[i + 1]!); else ctx.moveTo(p[i]!, p[i + 1]!); }
  ctx.stroke();
};
const poly = (ctx: Ctx, color: string, ...p: number[]): void => { ctx.fillStyle = color; ctx.beginPath(); for (let i = 0; i < p.length; i += 2) { if (i) ctx.lineTo(p[i]!, p[i + 1]!); else ctx.moveTo(p[i]!, p[i + 1]!); } ctx.closePath(); ctx.fill(); };
/** A flower from above: petals and a heart. */
const flower = (ctx: Ctx, x: number, y: number, r: number, petal: string, heart: string): void => {
  ctx.fillStyle = petal; ctx.beginPath();
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + x * 9; ctx.moveTo(x + Math.cos(a) * r + r * 0.6, y + Math.sin(a) * r); ctx.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.6, 0, TAU); }
  ctx.fill(); oval(ctx, x, y, r * 0.6, r * 0.6, heart);
};
/** A few blades of grass from one root. */
const tuft = (ctx: Ctx, x: number, y: number, s: number, color: string): void => { for (const [dx, dy] of [[-0.6, -0.7], [0, -1], [0.6, -0.7]] as const) line(ctx, s * 0.26, color, x, y, x + dx * s, y + dy * s); };

/** The block every wall is built on: a tile wide, its front lip below, its top a fifth of a tile up. */
const block = (ctx: Ctx, t: Tone, r = 0.14): void => { box(ctx, 0.02, 0, 0.96, 1, r, t.edge); box(ctx, 0.02, -0.2, 0.96, 1, r, t.face); };
/** A rock: its outline by three shapes, a lit side and a crack. */
function rock(ctx: Ctx, t: Tone, v: number): void {
  const s = [[0.1, 0.62, 0.02, 0.12, 0.26, -0.16, 0.7, -0.2, 0.97, 0.1, 0.96, 0.62, 0.8, 0.8, 0.2, 0.8], [0.06, 0.6, 0.06, 0, 0.4, -0.2, 0.84, -0.1, 0.98, 0.3, 0.9, 0.74, 0.5, 0.82, 0.14, 0.76], [0.03, 0.4, 0.14, -0.08, 0.56, -0.21, 0.92, 0, 0.98, 0.52, 0.78, 0.8, 0.28, 0.81, 0.06, 0.7]][v % 3]!;
  // (a rounded bed under it: the whole tile is solid, so the whole tile is seen to be)
  box(ctx, 0.03, 0.1, 0.94, 0.9, 0.26, t.edge);
  ctx.lineJoin = 'round'; ctx.lineWidth = 0.1; ctx.strokeStyle = t.face; poly(ctx, t.face, ...s); ctx.stroke();
  ctx.globalAlpha = 0.5; poly(ctx, t.light, s[2]! + 0.1, s[3]! + 0.04, s[4]! + 0.02, s[5]! + 0.04, s[6]! - 0.12, s[7]! + 0.06, s[4]! + 0.06, s[5]! + 0.22); ctx.globalAlpha = 1;
  line(ctx, 0.035, t.edge, 0.62, 0.2, 0.7, 0.38, 0.6, 0.54);
}

type Wall = (ctx: Ctx, g: Ground, pal: Palette, v: number) => void;
const WALLS: readonly Wall[] = [
  // the garden: a stone planter with flowers in it
  (ctx, g, pal, v) => {
    block(ctx, g.wall);
    box(ctx, 0.13, -0.09, 0.74, 0.46, 0.1, pal.mudDeep);
    for (const [x, y] of [[0.24, 0.2], [0.5, 0.26], [0.76, 0.2], [0.37, 0.04], [0.64, 0.04]] as const) oval(ctx, x, y, 0.15, 0.13, pal.leaf.face);
    const c = [pal.heart.face, pal.gold.face, pal.hat.crown.face][v % 3]!;
    flower(ctx, 0.28, 0.1, 0.075, c, pal.white); flower(ctx, 0.56, 0.2, 0.075, c, pal.white); flower(ctx, 0.74, 0.03, 0.065, c, pal.white);
    line(ctx, 0.035, g.wall.edge, 0.04, 0.6, 0.96, 0.6); line(ctx, 0.035, g.wall.edge, 0.34, 0.44, 0.34, 0.6); line(ctx, 0.035, g.wall.edge, 0.66, 0.6, 0.66, 0.79);
  },
  // the vegetable beds: a wooden bed with cabbages, carrots or lettuces
  (ctx, g, pal, v) => {
    block(ctx, g.wall, 0.08);
    box(ctx, 0.12, -0.1, 0.76, 0.5, 0.06, pal.mudDeep);
    line(ctx, 0.035, g.wall.edge, 0.04, 0.62, 0.96, 0.62);
    if (v % 3 === 1) for (const x of [0.26, 0.5, 0.74]) { oval(ctx, x, 0.24, 0.08, 0.09, pal.hat.rain.edge); tuft(ctx, x, 0.18, 0.2, pal.leaf.face); }
    else for (const [x, y] of [[0.3, 0.12], [0.7, 0.14]] as const) { oval(ctx, x, y, 0.2, 0.18, pal.leaf.edge); oval(ctx, x, y - 0.02, 0.15, 0.14, v % 3 ? pal.leaf.light : pal.leaf.face); line(ctx, 0.03, pal.leaf.light, x, y + 0.1, x, y - 0.1); line(ctx, 0.03, pal.leaf.light, x - 0.1, y - 0.04, x, y + 0.04, x + 0.1, y - 0.04); }
  },
  // the orchard: a box of apples
  (ctx, g, pal, v) => {
    block(ctx, g.wall, 0.06);
    box(ctx, 0.1, -0.12, 0.8, 0.52, 0.05, g.wall.edge);
    for (let i = 0; i < 7; i++) { const x = 0.21 + (i % 4) * 0.195 + (i > 3 ? 0.1 : 0); const y = i > 3 ? 0.24 : 0.05; const gold = noise(i * 3 + v * 17) > 0.7; oval(ctx, x, y, 0.105, 0.1, gold ? pal.gold.face : pal.heart.face); oval(ctx, x - 0.03, y - 0.04, 0.025, 0.025, pal.white); }
    line(ctx, 0.035, g.wall.edge, 0.04, 0.5, 0.96, 0.5); line(ctx, 0.035, g.wall.edge, 0.04, 0.66, 0.96, 0.66);
  },
  // the pond's shore: a boulder with moss
  (ctx, g, pal, v) => { rock(ctx, g.wall, v); oval(ctx, 0.36, -0.08, 0.22, 0.08, pal.leaf.face, -0.25); oval(ctx, 0.5, -0.05, 0.13, 0.06, pal.leaf.face, 0.1); },
  // the reed maze: reeds standing close together
  (ctx, g, pal, v) => {
    box(ctx, 0.02, 0.3, 0.96, 0.7, 0.16, g.wall.edge);
    for (let i = 0; i < 7; i++) { const x = 0.1 + i * 0.133; const top = -0.32 + noise(i + v * 7) * 0.22; line(ctx, 0.12, i % 2 ? g.wall.face : g.bush.face, x, 0.82, x + (noise(i * 5 + v) - 0.5) * 0.08, top + 0.14); }
    for (const i of [1, 3, 5]) { const x = 0.1 + i * 0.133; const y = -0.34 + noise(i * 3 + v * 7) * 0.2; line(ctx, 0.09, pal.wood.edge, x, y, x, y + 0.16); }
    line(ctx, 0.06, pal.hat.straw.face, 0.05, 0.5, 0.95, 0.5);
  },
  // the barnyard: a red box with white braces
  (ctx, g, pal, v) => {
    block(ctx, g.wall, 0.07);
    ctx.globalAlpha = 0.85;
    ctx.strokeStyle = pal.white; ctx.lineWidth = 0.06; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.roundRect(0.11, -0.11, 0.78, 0.82, 0.03); ctx.stroke();
    if (v % 3) line(ctx, 0.06, pal.white, 0.13, v % 3 === 1 ? -0.09 : 0.69, 0.87, v % 3 === 1 ? 0.69 : -0.09); else line(ctx, 0.06, pal.white, 0.13, 0.3, 0.87, 0.3);
    ctx.globalAlpha = 1;
  },
  // the forest: two logs, their rings to the front
  (ctx, g, pal, v) => {
    box(ctx, 0.02, 0.12, 0.96, 0.88, 0.2, g.wall.edge);
    for (const [x, y, r] of [[0.27, 0.62, 0.25], [0.74, 0.64, 0.24], [0.5, 0.16, 0.3]] as const) {
      oval(ctx, x, y - 0.03, r + 0.03, r + 0.03, g.wall.face); oval(ctx, x, y, r * 0.8, r * 0.8, pal.hat.straw.edge);
      ctx.strokeStyle = g.wall.face; ctx.lineWidth = 0.025; for (const k of [0.52, 0.24]) { ctx.beginPath(); ctx.arc(x, y, r * k, v, v + 5.4); ctx.stroke(); }
    }
    if (v % 3) { box(ctx, 0.2, -0.12, 0.07, 0.14, 0.03, pal.white); poly(ctx, pal.heart.face, 0.1, -0.1, 0.16, -0.24, 0.31, -0.24, 0.37, -0.1); oval(ctx, 0.23, -0.17, 0.03, 0.025, pal.white); } else { oval(ctx, 0.58, -0.12, 0.2, 0.07, pal.leaf.face); }
  },
  // the stony brook: grey rocks, wet at the foot
  (ctx, g, pal, v) => { rock(ctx, g.wall, v + 1); ctx.globalAlpha = 0.7; line(ctx, 0.05, pal.pond.light, 0.16, 0.9, 0.36, 0.94, 0.6, 0.9, 0.84, 0.94); ctx.globalAlpha = 1; },
  // the hill road: sandstone in layers
  (ctx, g, _pal, v) => {
    block(ctx, g.wall, 0.18);
    ctx.globalAlpha = 0.55;
    for (const [i, y] of [0.02, 0.26, 0.5].entries()) line(ctx, 0.07, i % 2 ? g.wall.edge : g.wall.light, 0.12, y + 0.03 * ((v + i) % 3), 0.42, y - 0.03, 0.88, y + 0.04);
    ctx.globalAlpha = 1;
    tuft(ctx, 0.2 + (v % 3) * 0.28, -0.14, 0.14, g.bush.face);
  },
  // the mud pit: a heap that drips
  (ctx, g, pal, v) => {
    box(ctx, 0.02, 0.1, 0.96, 0.9, 0.24, g.wall.edge);
    box(ctx, 0.04, -0.2, 0.92, 0.86, 0.34, g.wall.face);
    for (const [i, x] of [0.18, 0.42, 0.7, 0.86].entries()) box(ctx, x - 0.07, 0.4, 0.14, 0.3 + noise(i + v * 5) * 0.22, 0.07, g.wall.face);
    ctx.globalAlpha = 0.4; oval(ctx, 0.32, 0, 0.14, 0.07, g.wall.light, -0.3); ctx.globalAlpha = 1;
    ctx.strokeStyle = pal.mud.light; ctx.lineWidth = 0.03; ctx.globalAlpha = 0.6; ctx.beginPath(); ctx.arc(0.64 - (v % 3) * 0.08, 0.14, 0.08, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1;
  },
];

type Prop = (ctx: Ctx, g: Ground, pal: Palette, v: number) => void;
/** A round tree from above and a little from the front, about its foot. */
const tree = (ctx: Ctx, g: Ground, pal: Palette, fruit: string | null): void => {
  oval(ctx, 0, 0.1, 0.62, 0.2, pal.shade); box(ctx, -0.09, -0.3, 0.18, 0.42, 0.06, pal.wood.edge);
  for (const [c, dy] of [[g.bush.edge, 0.07], [g.bush.face, 0]] as const) { oval(ctx, -0.34, -0.5 + dy, 0.34, 0.3, c); oval(ctx, 0.34, -0.5 + dy, 0.34, 0.3, c); oval(ctx, 0, -0.8 + dy, 0.42, 0.38, c); oval(ctx, 0, -0.45 + dy, 0.4, 0.28, c); }
  ctx.globalAlpha *= 0.4; oval(ctx, -0.12, -0.94, 0.16, 0.09, g.bush.light, -0.4); ctx.globalAlpha /= 0.4;
  if (fruit) for (const [x, y] of [[-0.36, -0.46], [0.3, -0.6], [0.04, -0.36], [-0.06, -0.78], [0.44, -0.36]] as const) oval(ctx, x, y, 0.075, 0.075, fruit);
};
const pine = (ctx: Ctx, g: Ground, pal: Palette): void => {
  oval(ctx, 0, 0.1, 0.5, 0.16, pal.shade); box(ctx, -0.08, -0.12, 0.16, 0.24, 0.04, pal.wood.edge);
  for (let i = 0; i < 3; i++) { const y = -0.1 - i * 0.34; const w = 0.52 - i * 0.12; poly(ctx, g.bush.edge, -w, y + 0.05, 0, y - 0.55, w, y + 0.05); poly(ctx, g.bush.face, -w, y, 0, y - 0.6, w, y); }
};
const lily = (ctx: Ctx, pal: Palette, v: number, c = pal.leaf.face): void => {
  ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(0, 0, 0.36, 0.24, 0, 0.5 + v, 6 + v); ctx.lineTo(0, 0); ctx.fill();
  if (v % 2) { oval(ctx, 0.04, -0.06, 0.12, 0.09, pal.white); oval(ctx, 0.04, -0.07, 0.05, 0.04, pal.gold.face); }
};
const wave = (ctx: Ctx, pal: Palette): void => { ctx.globalAlpha *= 0.6; line(ctx, 0.05, pal.white, -0.3, 0, -0.12, -0.05, 0.1, 0, 0.3, -0.05); ctx.globalAlpha /= 0.6; };
const reeds = (ctx: Ctx, g: Ground, pal: Palette, v: number): void => { for (const [i, x] of [-0.24, 0, 0.22].entries()) { const h = 0.7 + ((v + i) % 3) * 0.14; line(ctx, 0.06, g.bush.face, x, 0.1, x + 0.04, -h); line(ctx, 0.12, pal.wood.edge, x + 0.04, -h, x + 0.04, -h + 0.18); } tuft(ctx, 0.1, 0.1, 0.36, g.bush.edge); };
const bumps = (ctx: Ctx, g: Ground, r = 0.24): void => { oval(ctx, -0.1, 0, r, r * 0.9, g.bush.edge); oval(ctx, -0.1, -0.05, r, r * 0.9, g.bush.face); oval(ctx, 0.18, 0.02, r * 0.7, r * 0.62, g.bush.face); };
const patch = (c: (p: Palette) => string, heart: (p: Palette) => string): Prop => (ctx, g, pal) => { tuft(ctx, -0.12, 0.12, 0.2, g.bush.face); flower(ctx, -0.16, -0.08, 0.09, c(pal), heart(pal)); flower(ctx, 0.16, 0.04, 0.1, c(pal), heart(pal)); flower(ctx, 0.04, -0.24, 0.07, c(pal), heart(pal)); };
const daisies = patch((p) => p.white, (p) => p.gold.face);
const stoneBit: Prop = (ctx, _g, pal) => { oval(ctx, 0, 0.05, 0.3, 0.2, pal.stone.edge); oval(ctx, 0, 0, 0.3, 0.2, pal.stone.face); oval(ctx, 0.28, 0.08, 0.14, 0.1, pal.stone.face); };

/** What is strewn round the room of each place, by turns. */
const ROUND: ReadonlyArray<readonly Prop[]> = [
  [(c, g) => bumps(c, g), daisies, patch((p) => p.hat.crown.face, (p) => p.gold.face), (c, g, p) => tree(c, g, p, null)],
  [(c, g, p) => { oval(c, 0, 0.04, 0.34, 0.26, p.leaf.edge); oval(c, 0, 0, 0.3, 0.24, p.leaf.face); oval(c, 0, -0.02, 0.16, 0.13, p.leaf.light); }, (c, g) => tuft(c, 0, 0.1, 0.36, g.bush.face), (c, _g, p) => { oval(c, 0, 0.02, 0.3, 0.24, p.hat.rain.edge); for (const x of [-0.15, 0, 0.15]) oval(c, x, 0, 0.13, 0.22, p.bigMud[1]!.face); line(c, 0.07, p.leaf.edge, 0, -0.2, 0.05, -0.34); }],
  [(c, g, p) => tree(c, g, p, p.heart.face), (c, g) => bumps(c, g), (c, g, p) => tree(c, g, p, p.gold.face), daisies],
  [(c, _g, p, v) => lily(c, p, v), (c, _g, p) => wave(c, p), (c, g, p, v) => reeds(c, g, p, v), (c, _g, p) => wave(c, p)],
  [(c, g, p, v) => reeds(c, g, p, v), (c, g) => tuft(c, 0, 0.1, 0.44, g.bush.face), (c, _g, p, v) => lily(c, p, v)],
  [(c, _g, p) => { oval(c, 0, 0.16, 0.5, 0.14, p.shade); box(c, -0.46, -0.44, 0.92, 0.62, 0.16, p.hat.straw.edge); box(c, -0.46, -0.5, 0.92, 0.6, 0.16, p.hat.straw.face); line(c, 0.05, p.hat.rain.edge, -0.16, -0.48, -0.16, 0.08); line(c, 0.05, p.hat.rain.edge, 0.16, -0.48, 0.16, 0.08); }, (c, g) => tuft(c, 0, 0.1, 0.3, g.fence.light), (c, g, p) => { line(c, 0.07, g.bush.face, 0, 0.2, 0, -0.4); oval(c, -0.12, -0.02, 0.13, 0.06, g.bush.face, 0.4); flower(c, 0, -0.48, 0.17, p.gold.face, p.wood.edge); }],
  [(c, g, p) => pine(c, g, p), (c, g, p) => pine(c, g, p), (c, _g, p) => { for (const [x, s] of [[-0.12, 1], [0.18, 0.7]] as const) { box(c, x - 0.06 * s, -0.12 * s, 0.12 * s, 0.24 * s, 0.05, p.white); c.fillStyle = p.heart.face; c.beginPath(); c.arc(x, -0.1 * s, 0.2 * s, Math.PI, 0); c.fill(); oval(c, x - 0.07 * s, -0.18 * s, 0.035 * s, 0.03 * s, p.white); oval(c, x + 0.08 * s, -0.2 * s, 0.03 * s, 0.03 * s, p.white); } }, (c, g) => bumps(c, g)],
  [stoneBit, (c, _g, p) => wave(c, p), (c, _g, p) => wave(c, p), (c, g, p, v) => (v % 2 ? stoneBit(c, g, p, v) : reeds(c, g, p, v))],
  [(c, g) => tuft(c, 0, 0.1, 0.4, g.bush.face), patch((p) => p.heart.face, (p) => p.inkText), (c, g) => bumps(c, g), (c, g, p) => tree(c, g, p, null)],
  [(c, _g, p) => { oval(c, 0, 0.03, 0.36, 0.2, p.mud.edge); oval(c, 0, 0, 0.34, 0.18, p.mud.face); c.strokeStyle = p.mud.light; c.lineWidth = 0.035; c.beginPath(); c.arc(-0.06, -0.06, 0.12, 0, TAU); c.stroke(); }, (c, _g, p) => { line(c, 0.08, p.wood.edge, -0.3, 0.1, 0.24, -0.18); line(c, 0.06, p.wood.edge, 0, -0.06, 0.06, -0.3); }, (c, g) => bumps(c, g, 0.2)],
];

/** What lies on the floor of each place besides its specks: seldom, small and quiet. */
const FLOORS: ReadonlyArray<Prop> = [
  (c, g) => tuft(c, 0, 0.06, 0.16, g.bush.face), (c, g) => { for (const y of [-0.2, 0, 0.2]) line(c, 0.035, g.speck, -0.3, y, 0.3, y); }, (c, g, p) => { oval(c, 0, 0, 0.13, 0.06, g.bush.face, 0.6); oval(c, 0.16, 0.08, 0.1, 0.05, p.gold.face, -0.5); },
  (c, _g, p) => { c.fillStyle = p.hat.crown.light; c.beginPath(); c.arc(0, 0, 0.13, Math.PI * 1.05, Math.PI * 1.95); c.lineTo(0, 0.07); c.fill(); for (const x of [-0.05, 0.05]) line(c, 0.018, p.hat.crown.edge, 0, 0.04, x, -0.09); }, (c, g) => { line(c, 0.03, g.speck, -0.44, -0.16, 0.44, -0.16); line(c, 0.03, g.speck, -0.44, 0.2, 0.44, 0.2); }, (c, g) => { for (const [x, y, a] of [[-0.14, 0, 0.3], [0.06, -0.08, -0.5], [0.14, 0.1, 0.1]] as const) line(c, 0.035, g.speck, x - 0.12, y - a * 0.1, x + 0.12, y + a * 0.1); },
  (c, _g, p) => { oval(c, 0, 0.02, 0.09, 0.07, p.wood.edge); oval(c, 0, -0.05, 0.1, 0.05, p.wood.light); }, (c, _g, p) => { oval(c, -0.08, 0, 0.12, 0.08, p.white); oval(c, 0.12, 0.05, 0.08, 0.055, p.stone.light); }, (c, g) => tuft(c, 0, 0.06, 0.18, g.wall.face), (c, _g, p) => { c.strokeStyle = p.mud.edge; c.lineWidth = 0.03; c.beginPath(); c.arc(0, 0, 0.1, 0, TAU); c.stroke(); },
];
/** What the bushes of each place bear. */
const BEARS: ReadonlyArray<((p: Palette) => string) | null> = [(p) => p.hat.crown.face, (p) => p.gold.face, (p) => p.heart.face, (p) => p.white, null, (p) => p.gold.face, (p) => p.heart.face, (p) => p.sprite.face, (p) => p.hat.crown.face, null];

export { Garden } from './garden';

export interface PlaceArt {
  /** How many different walls a place has. */
  walls: number;
  wall(ctx: Ctx, place: number, g: Ground, pal: Palette, v: number): void;
  bears(ctx: Ctx, place: number, pal: Palette): void;
  floor(ctx: Ctx, place: number, g: Ground, pal: Palette): void;
  round(ctx: Ctx, place: number, g: Ground, pal: Palette, v: number): void;
}
export const PLACE_ART: PlaceArt = {
  walls: 3,
  wall: (ctx, place, g, pal, v) => WALLS[place % WALLS.length]!(ctx, g, pal, v),
  bears(ctx, place, pal) {
    const c = BEARS[place % BEARS.length];
    if (!c) return;
    for (const [x, y, r] of [[0.24, 0.42, 0.06], [0.62, 0.24, 0.07], [0.78, 0.52, 0.06], [0.44, 0.56, 0.06]] as const) { oval(ctx, x, y, r, r, c(pal)); oval(ctx, x - r * 0.25, y - r * 0.3, r * 0.3, r * 0.3, pal.white); }
  },
  floor: (ctx, place, g, pal) => FLOORS[place % FLOORS.length]!(ctx, g, pal, 0),
  round(ctx, place, g, pal, v) { const list = ROUND[place % ROUND.length]!; list[v % list.length]!(ctx, g, pal, v); },
};
