import { TAU } from '../../kit/canvas';
import { tone as fruitTone, type CollectibleSprites } from '../../kit/collectibles';
import { BEE, BIG, COL, HIVE, JAR, KINDS, ROW } from '../engine/types';
import { BLACK, WHITE, mixRGB, rgb } from '../../kit/palette';
import type { Palette, Tone } from './palette';

/**
 * The orchard's helpers as they are drawn (D-282): a hedgehog low and long with the fruit on its spines (it runs along the
 * row), a squirrel tall and upright with its tail up (it climbs the column), a jar of jam with the fruit in it, a big jar
 * under a cloth cap, a beehive and a bee. Each is told by its outline alone. Flat shapes on a lip, as the fruit are.
 * Everything here is in cells, about the cell's middle. A helper is two pictures, a body and the part that moves, each
 * painted once for a size and then copied (`HelperArt`).
 */
type Ctx = CanvasRenderingContext2D;
type Path = (g: Ctx) => void;

/** The helpers' own colours: spines and skin, a squirrel's fur, glass, lids and a cloth cap, straw and honey, a bee's coat and wings. */
interface Help {
  spine: Tone; skin: Tone; fur: Tone; lid: Tone; cloth: Tone; honey: Tone; wing: Tone;
  glass: string; glassEdge: string; string: string; bee: string; blush: string; ink: string; rim: string;
}
// (things, not surfaces: the same by day and at night, as the fruit are)
const mix = ({ hue }: Palette): Help => ({
  spine: fruitTone(mixRGB(mixRGB(hue.orange[700], hue.red[700], 0.35), BLACK, 0.42), mixRGB(hue.orange[700], BLACK, 0.68), mixRGB(mixRGB(hue.orange[700], hue.red[700], 0.35), BLACK, 0.18)),
  skin: fruitTone(mixRGB(hue.orange[500], WHITE, 0.72), mixRGB(hue.orange[700], WHITE, 0.25), WHITE),
  fur: fruitTone(mixRGB(mixRGB(hue.orange[700], hue.orange[500], 0.45), hue.red[500], 0.3), mixRGB(mixRGB(hue.orange[700], hue.red[700], 0.4), BLACK, 0.2), mixRGB(hue.orange[500], WHITE, 0.45)),
  lid: fruitTone(mixRGB(hue.orange[700], WHITE, 0.12), mixRGB(hue.orange[700], BLACK, 0.4), mixRGB(hue.orange[500], WHITE, 0.4)),
  cloth: fruitTone(mixRGB(hue.red[500], hue.pink[500], 0.15), hue.red[700], WHITE),
  honey: fruitTone(mixRGB(hue.gold[500], hue.orange[500], 0.4), mixRGB(hue.orange[700], BLACK, 0.12), mixRGB(hue.gold[500], WHITE, 0.55)),
  wing: fruitTone(mixRGB(hue.blue[300], WHITE, 0.72), hue.blue[500], WHITE),
  glass: rgb(mixRGB(hue.blue[300], WHITE, 0.68)), glassEdge: rgb(mixRGB(hue.blue[700], WHITE, 0.15)),
  string: rgb(mixRGB(hue.gold[500], WHITE, 0.45)), bee: rgb(hue.gold[500]), blush: '#ff9f9f', ink: rgb(mixRGB(hue.orange[700], BLACK, 0.8)), rim: rgb(mixRGB(hue.gold[500], WHITE, 0.86)),
});
const mixed = new WeakMap<Palette, Help>();
/** Mixed once for each palette. */
function helpOf(p: Palette): Help {
  let h = mixed.get(p);
  if (!h) mixed.set(p, h = mix(p));
  return h;
}

const LIP = 0.035;
/** A shape on its lip. */
function put(g: Ctx, face: string, edge: string | null, path: Path): void {
  if (edge) { g.save(); g.translate(0, LIP); g.fillStyle = edge; g.beginPath(); path(g); g.fill(); g.restore(); }
  g.fillStyle = face; g.beginPath(); path(g); g.fill();
}
const oval = (x: number, y: number, rx: number, ry: number, turn = 0): Path => (g) => { g.moveTo(x + rx * Math.cos(turn), y + rx * Math.sin(turn)); g.ellipse(x, y, rx, ry, turn, 0, TAU); };
const dot = (x: number, y: number, r: number): Path => oval(x, y, r, r);
function line(g: Ctx, color: string, width: number, path: Path): void {
  g.strokeStyle = color; g.lineWidth = width; g.lineCap = g.lineJoin = 'round';
  g.beginPath(); path(g); g.stroke();
}
/** An open eye with its light, or one shut in a smile. */
function eye(g: Ctx, ink: string, x: number, y: number, r: number, shut: boolean): void {
  if (shut) { line(g, ink, r * 0.75, (c) => c.arc(x, y + r * 0.5, r, Math.PI * 1.1, Math.PI * 1.9)); return; }
  put(g, ink, null, oval(x, y, r, r * 1.15));
  put(g, '#fff', null, dot(x + r * 0.3, y - r * 0.42, r * 0.4));
}

/** The hedgehog's spines: a dome with a jagged rim, its middle at (x, y). */
const spines = (x: number, y: number, r: number, n: number, from: number, to: number, deep = 0.17): Path => (g) => {
  for (let i = 0; i <= n * 2; i++) {
    const a = from + ((to - from) * i) / (n * 2);
    const d = i % 2 ? r : r * (1 - deep);
    const px = x + Math.cos(a) * d;
    const py = y + Math.sin(a) * d;
    if (i) g.lineTo(px, py); else g.moveTo(px, py);
  }
  g.closePath();
};

function hedgehog(g: Ctx, p: Palette, shut: boolean): void {
  const h = helpOf(p);
  // its feet, the spines behind, then the face that looks out at the right
  put(g, h.skin.edge, null, (c) => { oval(-0.2, 0.395, 0.075, 0.045)(c); oval(0.16, 0.395, 0.075, 0.045)(c); });
  put(g, h.spine.face, h.spine.edge, spines(-0.07, 0.18, 0.41, 11, Math.PI * 0.86, Math.PI * 1.98));
  put(g, h.spine.light, null, spines(-0.09, 0.2, 0.29, 8, Math.PI * 0.9, Math.PI * 1.95, 0.26));
  put(g, h.skin.face, h.skin.edge, (c) => {
    c.moveTo(-0.3, 0.38);
    c.quadraticCurveTo(-0.34, 0.24, -0.12, 0.23); c.quadraticCurveTo(0, 0.02, 0.18, 0.04); c.quadraticCurveTo(0.3, 0.06, 0.35, 0.2);
    c.quadraticCurveTo(0.47, 0.24, 0.47, 0.29); c.quadraticCurveTo(0.46, 0.38, 0.3, 0.385); c.closePath();
  });
  put(g, h.skin.edge, null, dot(0.1, 0.1, 0.058));
  put(g, h.blush, null, dot(0.105, 0.105, 0.034));
  put(g, h.blush, null, oval(0.2, 0.3, 0.05, 0.032));
  put(g, h.ink, null, dot(0.46, 0.245, 0.048));
  eye(g, h.ink, 0.27, 0.185, 0.046, shut);
  line(g, h.ink, 0.024, (c) => c.arc(0.32, 0.275, 0.055, 0.35, 1.7));
}
/** The spines that hold the fruit on its back, drawn over it. */
function hedgehogFront(g: Ctx, p: Palette): void {
  put(g, helpOf(p).spine.face, null, (c) => { for (let i = 0; i < 4; i++) { const x = -0.29 + i * 0.1; const y = 0.15 - Math.sin((i / 3) * Math.PI) * 0.05; c.moveTo(x - 0.055, y + 0.09); c.lineTo(x + 0.005, y - 0.05); c.lineTo(x + 0.06, y + 0.09); c.closePath(); } });
}

function squirrelTail(g: Ctx, p: Palette): void {
  const h = helpOf(p);
  // a plume that rises behind it and curls over at the top; its foot is at (0, 0.38)
  const plume = (k: number): Path => (c) => {
    c.moveTo(0.02, 0.4);
    c.bezierCurveTo(-0.34 * k, 0.42, -0.42 * k, 0.12, -0.31 * k, -0.08);
    c.bezierCurveTo(-0.24 * k, -0.2, -0.37 * k, -0.24, -0.3 * k, -0.36);
    c.bezierCurveTo(-0.22 * k, -0.47, -0.02, -0.44, -0.02, -0.29);
    c.bezierCurveTo(-0.02, -0.14, -0.06, -0.06, 0.02, 0.1);
    c.closePath();
  };
  put(g, h.fur.edge, null, (c) => { c.save(); c.translate(-0.02, 0.02); plume(1.08)(c); c.restore(); });
  put(g, h.fur.face, null, plume(1));
  line(g, h.fur.light, 0.07, (c) => { c.moveTo(-0.12, 0.26); c.bezierCurveTo(-0.27, 0.1, -0.15, -0.08, -0.19, -0.29); });
}
function squirrel(g: Ctx, p: Palette, shut: boolean): void {
  const h = helpOf(p);
  put(g, h.fur.edge, null, (c) => { oval(0.03, 0.42, 0.1, 0.045)(c); oval(0.25, 0.42, 0.1, 0.045)(c); });
  put(g, h.fur.face, h.fur.edge, (c) => { oval(0.14, 0.19, 0.21, 0.225)(c); });
  // tufted ears, then the head
  put(g, h.fur.face, h.fur.edge, (c) => {
    c.moveTo(-0.045, -0.2); c.quadraticCurveTo(-0.09, -0.4, -0.02, -0.47); c.quadraticCurveTo(0.09, -0.4, 0.1, -0.3); c.closePath();
    c.moveTo(0.18, -0.3); c.quadraticCurveTo(0.2, -0.42, 0.31, -0.47); c.quadraticCurveTo(0.37, -0.38, 0.325, -0.2); c.closePath();
  });
  put(g, h.fur.face, h.fur.edge, oval(0.14, -0.155, 0.225, 0.19));
  put(g, h.skin.face, null, (c) => { oval(0.055, -0.09, 0.1, 0.09)(c); oval(0.225, -0.09, 0.1, 0.09)(c); oval(0.14, 0.22, 0.13, 0.17)(c); });
  put(g, h.blush, null, (c) => { oval(-0.015, -0.085, 0.035, 0.025)(c); oval(0.295, -0.085, 0.035, 0.025)(c); });
  eye(g, h.ink, 0.045, -0.175, 0.044, shut);
  eye(g, h.ink, 0.235, -0.175, 0.044, shut);
  put(g, h.ink, null, oval(0.14, -0.115, 0.035, 0.026));
  line(g, h.ink, 0.022, (c) => { c.moveTo(0.09, -0.07); c.quadraticCurveTo(0.115, -0.045, 0.14, -0.07); c.quadraticCurveTo(0.165, -0.045, 0.19, -0.07); });
}
/** Its paws, over the fruit it hugs. */
function squirrelFront(g: Ctx, p: Palette): void {
  const h = helpOf(p);
  for (const s of [-1, 1]) line(g, h.fur.edge, 0.085, (c) => { c.moveTo(0.14 + s * 0.2, 0.08); c.quadraticCurveTo(0.14 + s * 0.25, 0.2, 0.14 + s * 0.14, 0.21); });
  for (const s of [-1, 1]) line(g, h.fur.face, 0.062, (c) => { c.moveTo(0.14 + s * 0.2, 0.07); c.quadraticCurveTo(0.14 + s * 0.25, 0.19, 0.14 + s * 0.14, 0.2); });
}

/** The glass and the jam in it, in the fruit's own colour. */
function jar(g: Ctx, p: Palette, kind: number, big: boolean): void {
  const h = helpOf(p);
  const jam = p.kinds[kind]!;
  const w = big ? 0.84 : 0.7;
  const top = big ? -0.27 : -0.25;
  const body = (d: number): Path => (c) => c.roundRect(-w / 2 + d, top + d, w - d * 2, 0.67 - d * 2 + (big ? 0.03 : 0), 0.17 - d * 0.7);
  put(g, h.glass, h.glassEdge, body(0));
  put(g, jam.face, null, (c) => { c.save(); body(0.055)(c); c.restore(); });
  // the glass over the jam's top, with the light on it
  put(g, h.glass, null, (c) => c.roundRect(-w / 2 + 0.055, top + 0.05, w - 0.11, 0.075, 0.03));
  // a paper label that the fruit is drawn on
  put(g, h.skin.light, jam.edge, oval(0, big ? 0.15 : 0.13, big ? 0.285 : 0.25, 0.225));
  put(g, jam.light, null, (c) => { oval(-w / 2 + 0.12, 0.31, 0.035, 0.03)(c); oval(w / 2 - 0.11, 0.32, 0.026, 0.024)(c); oval(w / 2 - 0.12, -0.05, 0.03, 0.028)(c); });
}
function jarFront(g: Ctx, _p: Palette, big: boolean): void {
  const w = big ? 0.84 : 0.7;
  g.globalAlpha = 0.75;
  line(g, '#fff', 0.045, (c) => { c.moveTo(-w / 2 + 0.1, -0.08); c.lineTo(-w / 2 + 0.1, 0.06); });
  g.globalAlpha = 1;
}
function jarLid(g: Ctx, p: Palette, big: boolean): void {
  const h = helpOf(p);
  if (!big) {
    put(g, h.lid.face, h.lid.edge, (c) => c.roundRect(-0.31, -0.41, 0.62, 0.17, 0.055));
    put(g, h.lid.light, null, (c) => c.roundRect(-0.25, -0.375, 0.5, 0.04, 0.02));
    return;
  }
  // a cloth cap tied with a string: it flares over the glass in three folds
  put(g, h.cloth.face, h.cloth.edge, (c) => {
    c.moveTo(-0.33, -0.37); c.quadraticCurveTo(-0.3, -0.485, 0, -0.485); c.quadraticCurveTo(0.3, -0.485, 0.33, -0.37);
    c.lineTo(0.31, -0.29); c.lineTo(0.485, -0.11);
    c.quadraticCurveTo(0.36, -0.04, 0.24, -0.13); c.quadraticCurveTo(0.12, -0.03, 0, -0.13); c.quadraticCurveTo(-0.12, -0.03, -0.24, -0.13); c.quadraticCurveTo(-0.36, -0.04, -0.485, -0.11);
    c.lineTo(-0.31, -0.29); c.closePath();
  });
  put(g, h.cloth.light, null, (c) => { for (const [x, y] of [[-0.2, -0.39], [0, -0.42], [0.2, -0.39], [-0.34, -0.145], [-0.12, -0.15], [0.12, -0.15], [0.34, -0.145]] as const) dot(x, y, 0.036)(c); });
  line(g, h.string, 0.05, (c) => { c.moveTo(-0.3, -0.285); c.quadraticCurveTo(0, -0.235, 0.3, -0.285); });
  line(g, h.string, 0.04, (c) => { oval(-0.075, -0.24, 0.06, 0.035, -0.5)(c); oval(0.075, -0.24, 0.06, 0.035, 0.5)(c); });
}

function hive(g: Ctx, p: Palette): void {
  const h = helpOf(p);
  // five coils of straw, narrower to the top, on a board; a round door
  put(g, h.lid.face, h.lid.edge, (c) => c.roundRect(-0.43, 0.32, 0.86, 0.085, 0.035));
  const coil = [[0.4, 0.24], [0.405, 0.095], [0.35, -0.05], [0.26, -0.19], [0.14, -0.315]] as const;
  for (const [half, y] of coil) {
    put(g, h.honey.edge, null, (c) => c.roundRect(-half, y - 0.075, half * 2, 0.17, 0.08));
    put(g, h.honey.face, null, (c) => c.roundRect(-half, y - 0.085, half * 2, 0.145, 0.072));
    put(g, h.honey.light, null, (c) => c.roundRect(-half + 0.06, y - 0.06, half * 0.75, 0.035, 0.018));
  }
  put(g, h.honey.edge, null, dot(0, 0.17, 0.155));
  put(g, h.ink, null, (c) => { c.arc(0, 0.17, 0.12, 0, TAU); });
}

/** A bee in flight, looking right, `k` its size (1 fills the cell). */
function bee(g: Ctx, p: Palette, shut: boolean): void {
  const h = helpOf(p);
  put(g, h.ink, null, (c) => { c.moveTo(-0.3, 0.07); c.lineTo(-0.44, 0.13); c.lineTo(-0.29, 0.17); c.closePath(); });
  const body = oval(-0.04, 0.09, 0.3, 0.235, 0);
  put(g, h.honey.edge, null, (c) => { c.save(); c.translate(0, LIP); body(c); c.restore(); });
  put(g, h.bee, null, body);
  g.save();
  g.beginPath(); body(g); g.clip();
  put(g, h.ink, null, (c) => { c.rect(-0.215, -0.3, 0.105, 0.8); c.rect(-0.01, -0.3, 0.105, 0.8); });
  g.restore();
  put(g, h.bee, h.honey.edge, dot(0.24, 0.055, 0.185));
  line(g, h.ink, 0.032, (c) => { c.moveTo(0.2, -0.11); c.quadraticCurveTo(0.17, -0.25, 0.09, -0.27); c.moveTo(0.3, -0.11); c.quadraticCurveTo(0.33, -0.25, 0.42, -0.26); });
  put(g, h.ink, null, (c) => { dot(0.085, -0.275, 0.034)(c); dot(0.425, -0.265, 0.034)(c); });
  eye(g, h.ink, 0.19, 0.03, 0.044, shut);
  eye(g, h.ink, 0.33, 0.03, 0.044, shut);
  put(g, h.blush, null, (c) => { oval(0.13, 0.11, 0.035, 0.024)(c); oval(0.385, 0.11, 0.03, 0.024)(c); });
  line(g, h.ink, 0.024, (c) => c.arc(0.26, 0.095, 0.045, 0.3, Math.PI - 0.3));
}
/** Its two wings, up from where they join its back at (-0.04, -0.1). */
function wings(g: Ctx, p: Palette): void {
  const h = helpOf(p);
  for (const [x, y, turn, r] of [[-0.19, -0.23, 0.75, 0.2], [0.03, -0.29, -0.2 + Math.PI / 2 + 0.35, 0.215]] as const) {
    put(g, h.wing.edge, null, oval(x, y + 0.02, r, 0.125, turn));
    put(g, h.wing.face, null, oval(x, y, r * 0.93, 0.108, turn));
  }
}

/** A ball of spines, rolling: its nose tucked in. */
function ball(g: Ctx, p: Palette): void {
  const h = helpOf(p);
  put(g, h.spine.edge, null, spines(0, 0.02, 0.46, 13, 0, TAU, 0.2));
  put(g, h.spine.face, null, spines(0, 0, 0.45, 13, 0, TAU, 0.2));
  put(g, h.spine.light, null, spines(0, 0, 0.31, 9, 0.2, TAU + 0.2, 0.26));
  put(g, h.skin.face, null, oval(0.1, 0.06, 0.16, 0.13, 0.4));
  put(g, h.ink, null, dot(0.21, 0.13, 0.042));
  line(g, h.ink, 0.03, (c) => c.arc(0.08, 0.03, 0.04, Math.PI * 1.1, Math.PI * 1.9));
}
/** The squirrel at full stretch, leaping up: paws and nose first, its tail streaming after it. */
function climber(g: Ctx, p: Palette): void {
  const h = helpOf(p);
  const tail: Path = (c) => { c.moveTo(-0.07, 0.12); c.bezierCurveTo(-0.34, 0.26, -0.3, 0.6, -0.02, 0.68); c.bezierCurveTo(0.03, 0.62, 0.02, 0.58, 0.02, 0.54); c.bezierCurveTo(0.3, 0.52, 0.28, 0.24, 0.07, 0.12); c.closePath(); };
  put(g, h.fur.edge, null, (c) => { c.save(); c.translate(0.02, 0.025); tail(c); c.restore(); });
  put(g, h.fur.face, null, tail);
  line(g, h.fur.light, 0.065, (c) => { c.moveTo(-0.02, 0.24); c.bezierCurveTo(-0.13, 0.34, -0.1, 0.48, -0.04, 0.55); });
  // hind legs tucked, front paws reaching
  line(g, h.fur.edge, 0.1, (c) => { c.moveTo(-0.11, 0.1); c.quadraticCurveTo(-0.25, 0.12, -0.23, 0.25); c.moveTo(0.11, 0.1); c.quadraticCurveTo(0.25, 0.12, 0.23, 0.25); });
  line(g, h.fur.edge, 0.1, (c) => { c.moveTo(-0.13, -0.08); c.quadraticCurveTo(-0.3, -0.16, -0.27, -0.42); c.moveTo(0.13, -0.08); c.quadraticCurveTo(0.3, -0.16, 0.27, -0.42); });
  line(g, h.fur.face, 0.075, (c) => { c.moveTo(-0.13, -0.09); c.quadraticCurveTo(-0.3, -0.17, -0.27, -0.43); c.moveTo(0.13, -0.09); c.quadraticCurveTo(0.3, -0.17, 0.27, -0.43); });
  put(g, h.fur.face, h.fur.edge, oval(0, 0.03, 0.17, 0.2));
  put(g, h.skin.face, null, oval(0, 0.06, 0.1, 0.14));
  put(g, h.fur.face, h.fur.edge, (c) => { oval(-0.135, -0.36, 0.055, 0.11, -0.4)(c); oval(0.135, -0.36, 0.055, 0.11, 0.4)(c); });
  put(g, h.fur.face, h.fur.edge, oval(0, -0.23, 0.2, 0.17));
  put(g, h.skin.face, null, (c) => { oval(-0.07, -0.18, 0.09, 0.08)(c); oval(0.07, -0.18, 0.09, 0.08)(c); });
  eye(g, h.ink, -0.085, -0.265, 0.042, false);
  eye(g, h.ink, 0.085, -0.265, 0.042, false);
  put(g, h.ink, null, (c) => { oval(0, -0.21, 0.033, 0.025)(c); oval(0, -0.15, 0.035, 0.028)(c); });
}

/** The parts by number: a helper's body (eyes open, eyes shut), what moves on it, what lies over its fruit; and the two at a run. */
export const BODY = 0;
export const SHUT = 1;
export const LIMB = 2;
export const FRONT = 3;
export const RUN = 4;
/** A pale rim about the fruit a runner carries, in the fruit's own outline: brown on brown would be one clump on a small phone. */
const RIM = 5;
/** Where the fruit sits on (or in) a helper: x, y, radius. */
const FRUIT: Record<number, readonly [number, number, number]> = {
  [ROW]: [-0.095, -0.17, 0.275], [COL]: [0.14, 0.215, 0.215], [JAR]: [0, 0.13, 0.18], [BIG]: [0, 0.155, 0.185],
};

function paint(g: Ctx, p: Palette, h: number, part: number, kind: number): void {
  if (h === ROW) { if (part === RUN) ball(g, p); else if (part === FRONT) hedgehogFront(g, p); else if (part < LIMB) hedgehog(g, p, part === SHUT); }
  else if (h === COL) { if (part === RUN) climber(g, p); else if (part === LIMB) squirrelTail(g, p); else if (part === FRONT) squirrelFront(g, p); else squirrel(g, p, part === SHUT); }
  else if (h === JAR || h === BIG) { if (part === LIMB) jarLid(g, p, h === BIG); else if (part === FRONT) jarFront(g, p, h === BIG); else jar(g, p, kind, h === BIG); }
  else if (h === HIVE) { if (part < LIMB) hive(g, p); }
  else if (h === BEE) { if (part === LIMB) wings(g, p); else bee(g, p, part === SHUT); }
}

/** How a helper stands at one moment: plain numbers, written each frame. */
export interface Pose {
  shut: boolean;
  /** What moves on it: the fruit's rock, the tail's sway, the lid's lift, the wings' beat; -1 to 1. */
  sway: number;
  /** The lid's (or the fruit's) hop, 0 to 1. */
  hop: number;
  now: number;
  still: boolean;
}
interface Picture { canvas: HTMLCanvasElement; half: number }

/** Paints the helpers once for a size, and copies them from then on. */
export class HelperArt {
  private readonly kept = new Map<number, Picture>();
  private scale = 1;
  private u = 48;
  constructor(private readonly sprites: CollectibleSprites, private pal: Palette) {}

  setPalette(pal: Palette): void { if (pal !== this.pal) { this.pal = pal; this.kept.clear(); } }
  setScale(dpr: number, unit: number): void {
    if (dpr === this.scale && unit === this.u) return;
    this.scale = dpr; this.u = unit;
    this.kept.clear();
  }

  /** One part, copied (painted the first time): about (x, y), `k` times a cell's size. */
  part(ctx: Ctx, h: number, part: number, kind: number, x: number, y: number, k = 1): void {
    // (only the jam shows the kind)
    // (a giant is painted at its own size)
    const big = k > 1.3 ? Math.round(k * 2) / 2 : 1;
    const key = (big * 2) * 1000 + h * 100 + part * 10 + (part === RIM || (part < LIMB && (h === JAR || h === BIG)) ? kind : 0);
    let q = this.kept.get(key);
    if (!q) {
      const half = 0.72 * this.u;
      const side = Math.max(2, Math.ceil(half * 2 * this.scale * big));
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = side;
      const g = canvas.getContext('2d');
      if (g) {
        g.setTransform(this.scale * this.u * big, 0, 0, this.scale * this.u * big, side / 2, side / 2);
        if (part === RIM) this.rim(g, h, kind); else paint(g, this.pal, h, part, kind);
      }
      q = { canvas, half: side / (2 * this.scale * big) };
      this.kept.set(key, q);
    }
    const r = q.half * k;
    ctx.drawImage(q.canvas, x - r, y - r, r * 2, r * 2);
  }

  private rim(g: Ctx, h: number, kind: number): void {
    const f = FRUIT[h]!;
    const u = this.u;
    // (the fruit's picture is made for its size in pixels, so here the pixels are the measure)
    g.scale(1 / u, 1 / u);
    for (let k = 0; k < 12; k++) this.sprites.draw(g, KINDS[kind]!, 'plain', (f[0] + Math.cos((k / 12) * TAU) * 0.022) * u, (f[1] + Math.sin((k / 12) * TAU) * 0.022) * u, f[2] * u);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = helpOf(this.pal).rim;
    g.fillRect(-u, -u, u * 2, u * 2);
  }

  /** A whole helper with its fruit, about (x, y), `k` times a cell's size. */
  draw(ctx: Ctx, h: number, kind: number, x: number, y: number, pose: Pose, k = 1): void {
    const u = this.u * k;
    const body = pose.shut ? SHUT : BODY;
    const f = FRUIT[h];
    const fruit = (dx = 0, dy = 0) => { if (h < JAR) this.part(ctx, h, RIM, kind, x + dx * u, y + dy * u, k); if (f) this.sprites.draw(ctx, KINDS[kind]!, 'plain', x + (f[0] + dx) * u, y + (f[1] + dy) * u, f[2] * u); };
    if (h === ROW) {
      this.part(ctx, h, body, kind, x, y, k);
      fruit(pose.sway * 0.015, -pose.hop * 0.09);
      this.part(ctx, h, FRONT, kind, x, y, k);
    } else if (h === COL) {
      this.turned(ctx, x, y + u * 0.38, pose.sway * 0.09, () => this.part(ctx, h, LIMB, kind, 0, -u * 0.38, k));
      this.part(ctx, h, body, kind, x, y, k);
      fruit(0, -pose.hop * 0.05);
      this.part(ctx, h, FRONT, kind, x, y, k);
    } else if (h === JAR || h === BIG) {
      this.part(ctx, h, body, kind, x, y, k);
      fruit(pose.sway * 0.02, -pose.hop * 0.03);
      this.part(ctx, h, FRONT, kind, x, y, k);
      this.turned(ctx, x, y - pose.hop * u * 0.09, pose.hop * pose.sway * 0.16, () => this.part(ctx, h, LIMB, kind, 0, 0, k));
    } else if (h === HIVE) {
      this.part(ctx, h, BODY, kind, x, y, k);
      // one of its bees goes round it
      const a = pose.still ? 5.1 : pose.now / 900;
      const bx = x + Math.cos(a) * u * 0.3;
      const by = y + Math.sin(a) * u * 0.1 - u * 0.14;
      this.bee(ctx, bx, by, 0.36 * k, Math.sin(a) > 0 ? -1 : 1, 0, pose.now, pose.still);
    } else {
      const fly = pose.still ? 0 : Math.sin(pose.now / 330) * 0.03;
      this.bee(ctx, x, y + fly * u, k, 1, 0, pose.now, pose.still, pose.shut);
    }
  }

  /** A bee flying, looking to the side `to` (1 right, -1 left), leaning by `lean`. */
  bee(ctx: Ctx, x: number, y: number, k: number, to: number, lean: number, now: number, still: boolean, shut = false): void {
    ctx.save();
    ctx.translate(x, y); ctx.rotate(lean); ctx.scale(to, 1);
    ctx.save();
    ctx.translate(-this.u * 0.04 * k, -this.u * 0.1 * k);
    ctx.scale(1, still ? 1 : 0.62 + 0.38 * Math.sin(now / 21));
    this.part(ctx, BEE, LIMB, 0, this.u * 0.04 * k, this.u * 0.1 * k, k);
    ctx.restore();
    this.part(ctx, BEE, shut ? SHUT : BODY, 0, 0, 0, k);
    ctx.restore();
  }

  private turned(ctx: Ctx, x: number, y: number, a: number, draw: () => void): void {
    ctx.save(); ctx.translate(x, y); if (a) ctx.rotate(a); draw(); ctx.restore();
  }
}
