/**
 * The things a child gathers on a board, drawn once for every game (D-179): the apple, the carrot, the strawberry, the
 * acorn, the raindrop, the firefly and the gem, with their golden and poison variants, in the library's sticker recipe
 * (packages/ui art.tsx: a white border round it all, the shape again in a darker edge nudged straight down as its lip,
 * the face in its colour with its corners rounded by a stroke of the same colour, then one or two lighter facets). No
 * gradients, no black outlines and no shading, so a carrot on the road looks like the app's gem and heart icons.
 *
 * Each item at a given size, palette and pixel ratio is drawn once to a small canvas (`CollectibleSprites`) and copied
 * on to the board each frame: one `drawImage` instead of a dozen paths. What moves (the bob, the sway, a golden item's
 * glints and rays, a firefly's wings and glow) is drawn live, from pure functions of the time and the item's id, and
 * stands still under reduced motion. `CollectEffects` is the shared pop when an item is gathered.
 */
import { BLACK, WHITE, mixRGB, rgb, type RGB, type ThemePalette } from './palette';
import { drawPowerToken, type OwnSign, type TokenSign } from './token';

const TAU = Math.PI * 2;

export type CollectibleKind = 'apple' | 'carrot' | 'berry' | 'acorn' | 'drop' | 'firefly' | 'gem';
export type CollectibleVariant = 'plain' | 'golden' | 'poison';
export const COLLECTIBLE_KINDS: readonly CollectibleKind[] = ['apple', 'carrot', 'berry', 'acorn', 'drop', 'firefly', 'gem'];
export const COLLECTIBLE_VARIANTS: readonly CollectibleVariant[] = ['plain', 'golden', 'poison'];

/** A sticker's three tones: its face, the darker edge its lip is drawn in, and the lighter facet. */
export interface Tone {
  face: string;
  edge: string;
  light: string;
}

/** The colours every collectible is drawn in; build it with `collectiblePalette` from the board's theme. */
export interface CollectiblePalette {
  /** The sticker's border round the whole item (null: none). */
  border: string | null;
  /** A golden item's glints and the pop's brightest sparks. */
  glint: string;
  /** The soft shadow under a floating item (D-179: the owner, so they look like they float on the game), with its alpha. */
  shadow: string;
  /** The display font, for the gem's number. */
  font: string;
  leaf: Tone;
  stem: Tone;
  apple: Tone;
  carrot: Tone;
  berry: Tone;
  seed: string;
  acorn: Tone;
  acornCap: Tone;
  drop: Tone;
  firefly: Tone;
  fireflyHead: Tone;
  wing: Tone;
  /** The firefly's glow (a flat disc, more of it at night). */
  glow: string;
  glowAlpha: number;
  gem: Tone;
  /** The gem's deeper lower facet and its small gloss. */
  gemDeep: string;
  gemGloss: string;
  golden: Tone;
  goldenSeed: string;
  goldenCap: Tone;
  /** A poison item: dark purple with a frown, a wilted leaf; never scary. */
  poison: Tone;
  poisonLeaf: Tone;
  poisonInk: string;
  /** The eyes and the other small dark marks (the firefly's face). */
  ink: string;
}

/** A tone from a face and an edge colour; the light facet is the face lifted towards white. */
export function tone(face: RGB, edge: RGB, light: RGB = mixRGB(face, WHITE, 0.45)): Tone {
  return { face: rgb(face), edge: rgb(edge), light: rgb(light) };
}

/**
 * The collectibles' colours for a board's theme. The items keep their colours by day and at night, as the library's art
 * does (an item is an object, not a surface); the night changes only the border (a softer white on the dark boards) and
 * the firefly's glow (stronger in the dark). The hues are the ones each game already used for its items (D-179).
 */
export function collectiblePalette(t: ThemePalette, font = 'system-ui, sans-serif'): CollectiblePalette {
  const { red, green, gold, purple, blue, orange } = t.hue;
  const acorn = mixRGB(orange[500], gold[500], 0.35);
  const cap = mixRGB(orange[700], BLACK, 0.2);
  const poison = mixRGB(purple[500], purple[700], 0.55);
  const goldEdge = mixRGB(gold[600], BLACK, 0.05);
  return {
    // no white border round the collectibles (D-179, owner: did not like it); the lip, facets and gloss carry the sticker look
    border: null,
    glint: '#ffffff',
    // a little stronger at night, where it lies on dark ground
    shadow: t.dark ? 'rgba(0, 0, 0, 0.36)' : 'rgba(24, 40, 16, 0.2)',
    font,
    leaf: tone(green[500], green[700], mixRGB(green[500], WHITE, 0.4)),
    stem: tone(mixRGB(gold[600], BLACK, 0.35), mixRGB(gold[600], BLACK, 0.6)),
    apple: tone(red[500], red[700], mixRGB(red[500], WHITE, 0.5)),
    carrot: tone(orange[500], orange[700], mixRGB(orange[500], WHITE, 0.45)),
    berry: tone(red[500], red[700], mixRGB(red[500], WHITE, 0.5)),
    seed: rgb(mixRGB(gold[500], WHITE, 0.5)),
    acorn: tone(acorn, orange[700], mixRGB(acorn, WHITE, 0.5)),
    acornCap: tone(cap, mixRGB(cap, BLACK, 0.35), mixRGB(cap, WHITE, 0.28)),
    drop: tone(blue[500], blue[700], mixRGB(blue[500], WHITE, 0.6)),
    firefly: tone(gold[500], goldEdge, mixRGB(gold[500], WHITE, 0.6)),
    fireflyHead: tone(mixRGB(blue[700], BLACK, 0.15), mixRGB(blue[700], BLACK, 0.5), blue[500]),
    wing: tone(mixRGB(blue[300], WHITE, 0.7), mixRGB(blue[300], WHITE, 0.15)),
    glow: rgb(gold[500]),
    glowAlpha: t.dark ? 0.34 : 0.22,
    gem: tone(blue[500], blue[700], blue[300]),
    gemDeep: rgb(mixRGB(blue[500], blue[700], 0.45)),
    gemGloss: rgb(mixRGB(blue[300], WHITE, 0.65)),
    golden: tone(gold[500], goldEdge, mixRGB(gold[500], WHITE, 0.6)),
    goldenSeed: rgb(mixRGB(gold[500], WHITE, 0.75)),
    goldenCap: tone(gold[600], mixRGB(gold[600], BLACK, 0.3), mixRGB(gold[600], WHITE, 0.35)),
    poison: tone(poison, mixRGB(purple[700], BLACK, 0.25), mixRGB(purple[500], WHITE, 0.35)),
    poisonLeaf: tone(mixRGB(purple[700], green[700], 0.35), mixRGB(purple[700], BLACK, 0.35)),
    poisonInk: rgb(mixRGB(purple[700], BLACK, 0.55)),
    ink: rgb(mixRGB(blue[700], BLACK, 0.7)),
  };
}

/* ---------------- the sticker recipe ---------------- */

type PathFn = (g: CanvasRenderingContext2D, r: number) => void;

/** The lip below the face, the rounding stroke and the border, in pixels for an item of radius `r`. */
const lipOf = (r: number) => Math.max(1, r * 0.12);
const softOf = (r: number) => Math.max(1, r * 0.1);
const borderOf = (r: number) => Math.max(1.25, r * 0.15);

/** One piece of a sticker: its lip (straight down, whatever the piece's turn), then its face. */
function piece(g: CanvasRenderingContext2D, path: PathFn, r: number, t: Tone, turn = 0) {
  const lip = lipOf(r);
  g.lineWidth = softOf(r);
  g.fillStyle = t.edge; g.strokeStyle = t.edge;
  g.save(); g.translate(0, lip); if (turn) g.rotate(turn);
  g.beginPath(); path(g, r); g.fill(); g.stroke();
  g.restore();
  g.fillStyle = t.face; g.strokeStyle = t.face;
  g.save(); if (turn) g.rotate(turn);
  g.beginPath(); path(g, r); g.fill(); g.stroke();
  g.restore();
}

/** The white border round all a sticker's pieces and their lips, drawn first. */
function border(g: CanvasRenderingContext2D, paths: readonly PathFn[], r: number, color: string | null, turn = 0) {
  if (!color) return;
  const lip = lipOf(r);
  g.fillStyle = color; g.strokeStyle = color;
  g.lineWidth = softOf(r) + borderOf(r) * 2;
  for (let k = 0; k < 2; k++) {
    g.save(); g.translate(0, k * lip); if (turn) g.rotate(turn);
    g.beginPath();
    for (const p of paths) p(g, r);
    g.fill(); g.stroke();
    g.restore();
  }
}

/** A light facet as a rotated oval (the heart icon's gloss), at (x, y) in units of `r`. */
function oval(g: CanvasRenderingContext2D, r: number, x: number, y: number, rx: number, ry: number, turn: number, color: string) {
  g.fillStyle = color;
  g.beginPath(); g.ellipse(x * r, y * r, rx * r, ry * r, turn, 0, TAU); g.fill();
}

/* ---------------- the shapes (about the origin; `r` is about the half-height) ---------------- */

const applePath: PathFn = (g, r) => {
  g.moveTo(0, -r * 0.52);
  g.bezierCurveTo(r * 0.3, -r * 0.8, r * 0.95, -r * 0.74, r * 0.95, -r * 0.06);
  g.bezierCurveTo(r * 0.95, r * 0.55, r * 0.56, r * 0.92, r * 0.28, r * 0.9);
  g.bezierCurveTo(r * 0.14, r * 0.89, r * 0.08, r * 0.83, 0, r * 0.83);
  g.bezierCurveTo(-r * 0.08, r * 0.83, -r * 0.14, r * 0.89, -r * 0.28, r * 0.9);
  g.bezierCurveTo(-r * 0.56, r * 0.92, -r * 0.95, r * 0.55, -r * 0.95, -r * 0.06);
  g.bezierCurveTo(-r * 0.95, -r * 0.74, -r * 0.3, -r * 0.8, 0, -r * 0.52);
  g.closePath();
};
const stemPath: PathFn = (g, r) => {
  g.roundRect(-r * 0.07, -r * 1.0, r * 0.14, r * 0.52, r * 0.07);
};
const leafPath: PathFn = (g, r) => {
  g.moveTo(r * 0.06, -r * 0.74);
  g.quadraticCurveTo(r * 0.26, -r * 1.12, r * 0.72, -r * 0.98);
  g.quadraticCurveTo(r * 0.48, -r * 0.6, r * 0.06, -r * 0.74);
  g.closePath();
};
/** The poison apple's leaf hangs down, wilted. */
const wiltedLeafPath: PathFn = (g, r) => {
  g.moveTo(r * 0.06, -r * 0.7);
  g.quadraticCurveTo(r * 0.56, -r * 0.88, r * 0.66, -r * 0.36);
  g.quadraticCurveTo(r * 0.3, -r * 0.44, r * 0.06, -r * 0.7);
  g.closePath();
};
const APPLE: readonly PathFn[] = [stemPath, leafPath, applePath];
const POISON_APPLE: readonly PathFn[] = [stemPath, wiltedLeafPath, applePath];

const CARROT_TURN = -0.6;
const carrotPath: PathFn = (g, r) => {
  g.moveTo(-r * 0.44, -r * 0.46);
  g.bezierCurveTo(-r * 0.44, -r * 0.74, r * 0.44, -r * 0.74, r * 0.44, -r * 0.46);
  g.bezierCurveTo(r * 0.44, r * 0.1, r * 0.16, r * 0.72, r * 0.06, r * 0.94);
  g.quadraticCurveTo(0, r * 1.04, -r * 0.06, r * 0.94);
  g.bezierCurveTo(-r * 0.16, r * 0.72, -r * 0.44, r * 0.1, -r * 0.44, -r * 0.46);
  g.closePath();
};
const carrotTopPath: PathFn = (g, r) => {
  g.moveTo(-r * 0.28 + r * 0.15, -r * 0.84);
  g.ellipse(-r * 0.28, -r * 0.84, r * 0.15, r * 0.34, -0.5, 0, TAU);
  g.moveTo(r * 0.16, -r * 0.98);
  g.ellipse(0, -r * 0.98, r * 0.16, r * 0.4, 0, 0, TAU);
  g.moveTo(r * 0.28 + r * 0.15, -r * 0.84);
  g.ellipse(r * 0.28, -r * 0.84, r * 0.15, r * 0.34, 0.5, 0, TAU);
};
const CARROT: readonly PathFn[] = [carrotTopPath, carrotPath];

const berryPath: PathFn = (g, r) => {
  g.moveTo(0, r * 1.02);
  g.bezierCurveTo(-r * 0.5, r * 0.74, -r * 1.02, r * 0.1, -r * 0.9, -r * 0.4);
  g.bezierCurveTo(-r * 0.8, -r * 0.86, -r * 0.2, -r * 0.88, 0, -r * 0.62);
  g.bezierCurveTo(r * 0.2, -r * 0.88, r * 0.8, -r * 0.86, r * 0.9, -r * 0.4);
  g.bezierCurveTo(r * 1.02, r * 0.1, r * 0.5, r * 0.74, 0, r * 1.02);
  g.closePath();
};
const berryTopPath: PathFn = (g, r) => {
  g.moveTo(-r * 0.38 + r * 0.38, -r * 0.7);
  g.ellipse(-r * 0.38, -r * 0.7, r * 0.38, r * 0.15, 0.35, 0, TAU);
  g.moveTo(r * 0.38 + r * 0.38, -r * 0.7);
  g.ellipse(r * 0.38, -r * 0.7, r * 0.38, r * 0.15, -0.35, 0, TAU);
  g.moveTo(r * 0.2, -r * 0.7);
  g.ellipse(0, -r * 0.7, r * 0.2, r * 0.15, 0, 0, TAU);
  g.roundRect(-r * 0.07, -r * 1.06, r * 0.14, r * 0.38, r * 0.07);
};
const BERRY: readonly PathFn[] = [berryPath, berryTopPath];
const SEEDS = [[-0.36, -0.18], [0.36, -0.2], [0.04, 0.12], [-0.22, 0.48], [0.3, 0.38]] as const;

const nutPath: PathFn = (g, r) => {
  g.moveTo(-r * 0.62, -r * 0.15);
  g.bezierCurveTo(-r * 0.62, r * 0.55, -r * 0.2, r * 0.95, 0, r * 1.0);
  g.bezierCurveTo(r * 0.2, r * 0.95, r * 0.62, r * 0.55, r * 0.62, -r * 0.15);
  g.closePath();
};
const capPath: PathFn = (g, r) => {
  g.moveTo(-r * 0.78, -r * 0.1);
  g.bezierCurveTo(-r * 0.78, -r * 0.74, -r * 0.35, -r * 0.92, 0, -r * 0.92);
  g.bezierCurveTo(r * 0.35, -r * 0.92, r * 0.78, -r * 0.74, r * 0.78, -r * 0.1);
  g.quadraticCurveTo(r * 0.78, r * 0.04, r * 0.64, r * 0.04);
  g.lineTo(-r * 0.64, r * 0.04);
  g.quadraticCurveTo(-r * 0.78, r * 0.04, -r * 0.78, -r * 0.1);
  g.closePath();
  g.roundRect(-r * 0.08, -r * 1.16, r * 0.16, r * 0.34, r * 0.08);
};
const ACORN: readonly PathFn[] = [nutPath, capPath];

const dropPath: PathFn = (g, r) => {
  g.moveTo(0, -r * 1.08);
  g.bezierCurveTo(r * 0.3, -r * 0.5, r * 0.82, -r * 0.08, r * 0.82, r * 0.3);
  g.arc(0, r * 0.3, r * 0.82, 0, Math.PI);
  g.bezierCurveTo(-r * 0.82, -r * 0.08, -r * 0.3, -r * 0.5, 0, -r * 1.08);
  g.closePath();
};
const DROP: readonly PathFn[] = [dropPath];

const abdomenPath: PathFn = (g, r) => { g.moveTo(r * 0.58, r * 0.2); g.ellipse(0, r * 0.2, r * 0.58, r * 0.62, 0, 0, TAU); };
const headPath: PathFn = (g, r) => { g.moveTo(r * 0.3, -r * 0.52); g.arc(0, -r * 0.52, r * 0.3, 0, TAU); };
const antennaePath: PathFn = (g, r) => {
  g.moveTo(-r * 0.14, -r * 0.8); g.quadraticCurveTo(-r * 0.2, -r * 1.02, -r * 0.38, -r * 1.06);
  g.moveTo(r * 0.14, -r * 0.8); g.quadraticCurveTo(r * 0.2, -r * 1.02, r * 0.38, -r * 1.06);
};
const FIREFLY: readonly PathFn[] = [abdomenPath, headPath];
const wingPath: PathFn = (g, r) => {
  g.moveTo(-r * 0.08, -r * 0.18);
  g.ellipse(-r * 0.5, -r * 0.42, r * 0.46, r * 0.28, -0.5, 0, TAU);
  g.moveTo(r * 0.92, -r * 0.42);
  g.ellipse(r * 0.5, -r * 0.42, r * 0.46, r * 0.28, 0.5, 0, TAU);
};
const WINGS: readonly PathFn[] = [wingPath];

/** The library's gem (art.tsx GEM on its 24 grid), centred and scaled to a half-height of 1. */
const gemPath: PathFn = (g, r) => {
  g.moveTo(-r * 0.595, -r); g.lineTo(r * 0.595, -r); g.lineTo(r * 1.119, -r * 0.345); g.lineTo(0, r); g.lineTo(-r * 1.119, -r * 0.345);
  g.closePath();
};
const GEM: readonly PathFn[] = [gemPath];

/* ---------------- one item, drawn straight on a context ---------------- */

/** A tone for a kind's body in a variant. */
function bodyTone(pal: CollectiblePalette, kind: CollectibleKind, variant: CollectibleVariant): Tone {
  if (variant === 'golden') return pal.golden;
  if (variant === 'poison') return pal.poison;
  switch (kind) {
    case 'apple': return pal.apple;
    case 'carrot': return pal.carrot;
    case 'berry': return pal.berry;
    case 'acorn': return pal.acorn;
    case 'drop': return pal.drop;
    case 'firefly': return pal.firefly;
    case 'gem': return pal.gem;
  }
}

/** The colours of an item's pop when it is gathered: its face and its light facet. */
export function collectibleColor(pal: CollectiblePalette, kind: CollectibleKind, variant: CollectibleVariant): Tone {
  return bodyTone(pal, kind, variant);
}

/** A poison item's frown: two dots and a downturned mouth, low on its face (grumpy, never scary). */
function frown(g: CanvasRenderingContext2D, r: number, y: number, ink: string) {
  g.fillStyle = ink; g.strokeStyle = ink;
  g.beginPath();
  g.moveTo(-r * 0.26 + r * 0.09, y * r); g.arc(-r * 0.26, y * r, r * 0.09, 0, TAU);
  g.moveTo(r * 0.26 + r * 0.09, y * r); g.arc(r * 0.26, y * r, r * 0.09, 0, TAU);
  g.fill();
  g.lineWidth = Math.max(1, r * 0.09);
  g.lineCap = 'round';
  g.beginPath(); g.arc(0, (y + 0.42) * r, r * 0.2, Math.PI * 1.22, Math.PI * 1.78); g.stroke();
}

/**
 * Draws one item about the origin, `r` pixels to about its half-height (the same `r` each game passed to its own drawing,
 * so sizes and hit areas stay). `seq` is the number a gem of a sequence carries (0: none). The sprite cache calls this
 * once per size; a board should use `CollectibleSprites` rather than call it every frame.
 */
export function drawCollectible(g: CanvasRenderingContext2D, kind: CollectibleKind, variant: CollectibleVariant, r: number, pal: CollectiblePalette, seq = 0) {
  const body = bodyTone(pal, kind, variant);
  const golden = variant === 'golden';
  const poison = variant === 'poison';
  g.lineJoin = 'round';
  g.lineCap = 'round';
  switch (kind) {
    case 'apple': {
      // the apple's body is rounder than the others: drawn a little larger, so it covers what the old apple did
      r *= 1.07;
      border(g, poison ? POISON_APPLE : APPLE, r, pal.border);
      piece(g, stemPath, r, pal.stem);
      piece(g, poison ? wiltedLeafPath : leafPath, r, poison ? pal.poisonLeaf : pal.leaf);
      if (!poison) {
        g.strokeStyle = pal.leaf.light; g.lineWidth = Math.max(0.75, r * 0.05);
        g.beginPath(); g.moveTo(r * 0.16, -r * 0.78); g.quadraticCurveTo(r * 0.4, -r * 0.9, r * 0.6, -r * 0.92); g.stroke();
      }
      piece(g, applePath, r, body);
      oval(g, r, -0.5, -0.22, 0.14, 0.27, 0.55, body.light);
      if (poison) frown(g, r, 0.06, pal.poisonInk);
      break;
    }
    case 'carrot': {
      border(g, CARROT, r, pal.border, CARROT_TURN);
      piece(g, carrotTopPath, r, poison ? pal.poisonLeaf : pal.leaf, CARROT_TURN);
      piece(g, carrotPath, r, body, CARROT_TURN);
      g.save(); g.rotate(CARROT_TURN);
      g.strokeStyle = body.light; g.lineWidth = Math.max(1, r * 0.13);
      g.beginPath(); g.moveTo(-r * 0.24, -r * 0.42); g.quadraticCurveTo(-r * 0.24, -r * 0.05, -r * 0.12, r * 0.3); g.stroke();
      g.strokeStyle = body.edge; g.lineWidth = Math.max(1, r * 0.1);
      g.beginPath();
      g.moveTo(r * 0.12, -r * 0.16); g.lineTo(r * 0.34, -r * 0.16);
      g.moveTo(r * 0.06, r * 0.3); g.lineTo(r * 0.22, r * 0.3);
      g.stroke();
      g.restore();
      if (poison) frown(g, r, -0.05, pal.poisonInk);
      break;
    }
    case 'berry': {
      border(g, BERRY, r, pal.border);
      piece(g, berryPath, r, body);
      oval(g, r, -0.6, -0.12, 0.1, 0.22, 0.35, body.light);
      if (!poison) {
        g.fillStyle = golden ? pal.goldenSeed : pal.seed;
        g.beginPath();
        for (const [sx, sy] of SEEDS) { g.moveTo(sx * r + r * 0.07, sy * r); g.ellipse(sx * r, sy * r, r * 0.07, r * 0.1, 0, 0, TAU); }
        g.fill();
      }
      piece(g, berryTopPath, r, poison ? pal.poisonLeaf : pal.leaf);
      if (poison) frown(g, r, 0.02, pal.poisonInk);
      break;
    }
    case 'acorn': {
      const cap = golden ? pal.goldenCap : poison ? pal.poisonLeaf : pal.acornCap;
      border(g, ACORN, r, pal.border);
      piece(g, nutPath, r, body);
      oval(g, r, -0.3, 0.36, 0.11, 0.26, 0.2, body.light);
      piece(g, capPath, r, cap);
      g.strokeStyle = cap.light; g.lineWidth = Math.max(1, r * 0.09);
      g.beginPath(); g.moveTo(-r * 0.5, -r * 0.42); g.quadraticCurveTo(0, -r * 0.6, r * 0.5, -r * 0.42); g.stroke();
      if (poison) frown(g, r, 0.36, pal.poisonInk);
      break;
    }
    case 'drop': {
      border(g, DROP, r, pal.border);
      piece(g, dropPath, r, body);
      oval(g, r, -0.34, 0.26, 0.15, 0.28, 0.4, body.light);
      oval(g, r, -0.12, -0.28, 0.07, 0.1, 0.4, body.light);
      if (poison) frown(g, r, 0.2, pal.poisonInk);
      break;
    }
    case 'firefly': {
      border(g, FIREFLY, r, pal.border);
      piece(g, abdomenPath, r, body);
      // the glowing tail's band and its light
      g.strokeStyle = body.edge; g.lineWidth = Math.max(1, r * 0.09);
      g.beginPath(); g.moveTo(-r * 0.5, -r * 0.08); g.quadraticCurveTo(0, r * 0.04, r * 0.5, -r * 0.08); g.stroke();
      oval(g, r, -0.24, 0.34, 0.12, 0.2, 0.3, body.light);
      g.strokeStyle = pal.fireflyHead.face; g.lineWidth = Math.max(1, r * 0.08);
      g.beginPath(); antennaePath(g, r); g.stroke();
      g.fillStyle = pal.fireflyHead.face;
      g.beginPath(); g.arc(-r * 0.38, -r * 1.06, r * 0.07, 0, TAU); g.moveTo(r * 0.45, -r * 1.06); g.arc(r * 0.38, -r * 1.06, r * 0.07, 0, TAU); g.fill();
      piece(g, headPath, r, pal.fireflyHead);
      g.fillStyle = '#ffffff';
      g.beginPath(); g.arc(-r * 0.13, -r * 0.52, r * 0.1, 0, TAU); g.moveTo(r * 0.23, -r * 0.52); g.arc(r * 0.13, -r * 0.52, r * 0.1, 0, TAU); g.fill();
      g.fillStyle = pal.ink;
      g.beginPath(); g.arc(-r * 0.12, -r * 0.5, r * 0.05, 0, TAU); g.moveTo(r * 0.19, -r * 0.5); g.arc(r * 0.14, -r * 0.5, r * 0.05, 0, TAU); g.fill();
      break;
    }
    case 'gem': {
      border(g, GEM, r, pal.border);
      piece(g, gemPath, r, body);
      const deep = golden ? body.edge : poison ? pal.poisonInk : pal.gemDeep;
      g.fillStyle = body.light;
      g.beginPath(); g.moveTo(-r * 0.595, -r); g.lineTo(r * 0.595, -r); g.lineTo(r * 1.119, -r * 0.345); g.lineTo(-r * 1.119, -r * 0.345); g.closePath(); g.fill();
      g.fillStyle = deep;
      g.beginPath(); g.moveTo(-r * 0.452, -r * 0.345); g.lineTo(r * 0.452, -r * 0.345); g.lineTo(0, r); g.closePath(); g.fill();
      g.fillStyle = golden || poison ? body.light : pal.gemGloss;
      g.beginPath(); g.moveTo(-r * 0.44, -r * 0.833); g.lineTo(-r * 0.167, -r * 0.833); g.lineTo(-r * 0.31, -r * 0.548); g.lineTo(-r * 0.619, -r * 0.548); g.closePath(); g.fill();
      if (seq > 0) {
        // the number, white over a rim in the gem's edge colour so it reads on the light crown and the deep facet alike
        g.font = `900 ${Math.max(8, r * 1.05)}px ${pal.font}`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.lineWidth = Math.max(2, r * 0.26);
        g.strokeStyle = body.edge;
        g.strokeText(String(seq), 0, -r * 0.06);
        g.fillStyle = '#ffffff';
        g.fillText(String(seq), 0, -r * 0.06);
      }
      if (poison) frown(g, r, -0.12, pal.poisonInk);
      break;
    }
  }
}

/** A firefly's wings, about the origin (drawn behind its body, live, so they can beat). */
export function drawWings(g: CanvasRenderingContext2D, r: number, pal: CollectiblePalette) {
  g.lineJoin = 'round';
  border(g, WINGS, r, pal.border);
  piece(g, wingPath, r, pal.wing);
}

/* ---------------- the sprite cache ---------------- */

interface Sprite {
  canvas: CanvasImageSource;
  /** Half the sprite's side, in CSS pixels. */
  half: number;
}

export type CanvasFactory = (w: number, h: number) => HTMLCanvasElement | OffscreenCanvas;

const makeCanvas: CanvasFactory = (w, h) => {
  if (typeof OffscreenCanvas !== 'undefined') {
    // (Safari before 16.4 has offscreen canvases with no 2D context: a page canvas there; the context asked for here
    // is the one the sprite is then drawn with)
    const o = new OffscreenCanvas(w, h);
    if (o.getContext('2d')) return o;
  }
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
};

/**
 * A finished sprite as the fastest thing to copy: an offscreen canvas becomes an image bitmap (handed to the GPU once);
 * anything else is kept as it is.
 */
function finish(canvas: HTMLCanvasElement | OffscreenCanvas): CanvasImageSource {
  const t = (canvas as OffscreenCanvas).transferToImageBitmap;
  return typeof t === 'function' ? t.call(canvas) : canvas;
}

/** How far an item reaches from its centre, in units of `r` (the carrot's leaves and the firefly's antennae reach furthest). */
const REACH = 1.42;
const KIND_INDEX: Record<CollectibleKind | 'wings', number> = { apple: 0, carrot: 1, berry: 2, acorn: 3, drop: 4, firefly: 5, gem: 6, wings: 7 };
const VARIANT_INDEX: Record<CollectibleVariant, number> = { plain: 0, golden: 1, poison: 2 };
const SIGN_INDEX: Record<Exclude<TokenSign, OwnSign>, number> = { shield: 0, magnet: 1, slow: 2, double: 3, ghost: 4, shrink: 5 };
/** More sprites than this and the cache starts again (a board uses a handful: a few kinds at one or two sizes). */
const MAX_SPRITES = 160;

/**
 * The items as small pictures, drawn once per kind, variant, size (to a quarter of a pixel) and gem number, at the
 * board's pixel ratio, then copied on to the board each frame. Looking one up builds no string and allocates nothing.
 * A new palette or pixel ratio empties the cache.
 */
export class CollectibleSprites {
  private readonly cache = new Map<number, Sprite>();
  /** The power tokens (kit/token.ts) as sprites too: by colour, then by sign and size; for one sign colour. */
  private readonly tokens = new Map<string, Map<number, Sprite>>();
  private tokenWhite = '';
  private dpr = 1;
  /** Sprites drawn since the cache was made (for tests and the bench). */
  drawn = 0;

  constructor(private pal: CollectiblePalette, dpr = 1, private readonly make: CanvasFactory = makeCanvas) {
    this.dpr = dpr;
  }

  get palette(): CollectiblePalette { return this.pal; }
  get size(): number { return this.cache.size; }

  setPalette(pal: CollectiblePalette) {
    if (pal === this.pal) return;
    this.pal = pal;
    this.cache.clear();
    this.tokens.clear();
  }

  setScale(dpr: number) {
    if (dpr === this.dpr) return;
    this.dpr = dpr;
    this.cache.clear();
    this.tokens.clear();
  }

  private key(kind: number, variant: number, r: number, seq: number) {
    return ((Math.round(r * 4) * 64 + (seq & 63)) * 8 + kind) * 4 + variant;
  }

  private sprite(kind: CollectibleKind | 'wings', variant: CollectibleVariant, r: number, seq: number): Sprite {
    const key = this.key(KIND_INDEX[kind], VARIANT_INDEX[variant], r, seq);
    const hit = this.cache.get(key);
    if (hit) return hit;
    if (this.cache.size >= MAX_SPRITES) this.cache.clear();
    const rq = Math.round(r * 4) / 4;
    const half = rq * REACH + borderOf(rq) + lipOf(rq) + 1;
    const side = Math.max(2, Math.ceil(half * 2 * this.dpr));
    const canvas = this.make(side, side);
    const g = canvas.getContext('2d') as CanvasRenderingContext2D | null;
    if (g) {
      g.setTransform(this.dpr, 0, 0, this.dpr, side / 2, side / 2);
      if (kind === 'wings') drawWings(g, rq, this.pal);
      else drawCollectible(g, kind, variant, rq, this.pal, seq);
    }
    const s: Sprite = { canvas: finish(canvas), half: side / (2 * this.dpr) };
    this.cache.set(key, s);
    this.drawn++;
    return s;
  }

  /** Copies an item on to `ctx`, centred at (x, y) in the context's current units (CSS pixels on the boards). */
  draw(ctx: CanvasRenderingContext2D, kind: CollectibleKind, variant: CollectibleVariant, x: number, y: number, r: number, seq = 0) {
    const s = this.sprite(kind, variant, r, seq);
    ctx.drawImage(s.canvas, x - s.half, y - s.half, s.half * 2, s.half * 2);
  }

  /**
   * A power token (`drawPowerToken`'s drawing, kit/token.ts) copied from a sprite, centred at (x, y): the boards draw
   * theirs this way, so a token costs one copy a frame rather than its eight shapes. The font is the palette's.
   */
  drawToken(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, sign: TokenSign, color: string, white: string) {
    if (white !== this.tokenWhite) { this.tokens.clear(); this.tokenWhite = white; }
    let byColor = this.tokens.get(color);
    if (!byColor) {
      if (this.tokens.size >= 16) this.tokens.clear();
      byColor = new Map();
      this.tokens.set(color, byColor);
    }
    const key = Math.round(r * 4) * 8 + (typeof sign === 'function' ? 6 : SIGN_INDEX[sign]);
    let s = byColor.get(key);
    if (!s) {
      if (byColor.size >= 32) byColor.clear();
      const rq = Math.round(r * 4) / 4;
      const half = rq * 1.3 + 3;
      const side = Math.max(2, Math.ceil(half * 2 * this.dpr));
      const canvas = this.make(side, side);
      const g = canvas.getContext('2d') as CanvasRenderingContext2D | null;
      if (g) {
        g.setTransform(this.dpr, 0, 0, this.dpr, side / 2, side / 2);
        drawPowerToken(g, rq, sign, color, white, this.pal.font);
      }
      s = { canvas: finish(canvas), half: side / (2 * this.dpr) };
      byColor.set(key, s);
      this.drawn++;
    }
    drawFloatShadow(ctx, x, y, r, 0, this.pal.shadow);
    ctx.drawImage(s.canvas, x - s.half, y - s.half, s.half * 2, s.half * 2);
  }

  /**
   * A firefly: its glow (a flat disc, pulsing with `glow` from 0 to 1), its wings (`flap` from 0, shut, to 1, open:
   * see `flap`) and its body, centred at (x, y).
   */
  drawFirefly(ctx: CanvasRenderingContext2D, variant: CollectibleVariant, x: number, y: number, r: number, flap: number, glow: number) {
    const a = ctx.globalAlpha;
    ctx.globalAlpha = a * this.pal.glowAlpha * (0.8 + glow * 0.2);
    ctx.fillStyle = variant === 'golden' ? this.pal.golden.face : this.pal.glow;
    ctx.beginPath(); ctx.arc(x, y + r * 0.15, r * (1.25 + glow * 0.1), 0, TAU); ctx.fill();
    ctx.globalAlpha = a;
    const w = this.sprite('wings', 'plain', r, 0);
    const k = 0.35 + 0.65 * flap;
    // the wings fold towards the body's middle line, so they shut about where they join it
    const pivot = y - r * 0.3;
    ctx.drawImage(w.canvas, x - w.half, pivot + (y - w.half - pivot) * k, w.half * 2, w.half * 2 * k);
    this.draw(ctx, 'firefly', variant, x, y, r);
  }
}

/* ---------------- idle motion (pure: the time in ms and the item's id) ---------------- */

/** A gentle bob, from -1 to 1 (multiply by the lift wanted, about a tenth of the item); 0 under reduced motion. */
export const bob = (now: number, id: number, still: boolean): number => (still ? 0 : Math.sin(now / 420 + id * 1.7));
/** A small sway, as an angle in radians (about 5 degrees each way); 0 under reduced motion. */
export const sway = (now: number, id: number, still: boolean): number => (still ? 0 : Math.sin(now / 610 + id * 2.3) * 0.09);
/** A golden item's twinkle, from 0 to 1; held at 1 (glints shown, standing still) under reduced motion. */
export const twinkle = (now: number, id: number, still: boolean): number => {
  if (still) return 1;
  const s = Math.sin(now / 240 + id * 1.3);
  return s > 0 ? s * s : 0;
};
/** A firefly's wings, from 0 (shut) to 1 (open); open and still under reduced motion. */
export const flap = (now: number, id: number, still: boolean): number => (still ? 1 : 0.5 + 0.5 * Math.abs(Math.sin(now / 70 + id)));

/** A four-point glint (the library's spark): curved points, at (x, y), `s` to a point. */
export function glint(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.beginPath();
  glintPath(ctx, x, y, s);
  ctx.fill();
}

/** A glint's outline added to the current path (so several of one colour are filled at once). */
function glintPath(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.moveTo(x, y - s);
  ctx.quadraticCurveTo(x + s * 0.18, y - s * 0.18, x + s, y);
  ctx.quadraticCurveTo(x + s * 0.18, y + s * 0.18, x, y + s);
  ctx.quadraticCurveTo(x - s * 0.18, y + s * 0.18, x - s, y);
  ctx.quadraticCurveTo(x - s * 0.18, y - s * 0.18, x, y - s);
  ctx.closePath();
}

/**
 * A golden item's two glints, at its upper right and lower left, taking turns to twinkle (both shown, still, under
 * reduced motion). Draw after the item, about its centre.
 */
export function drawGlints(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, now: number, id: number, still: boolean, color: string) {
  const a = twinkle(now, id, still);
  const b = twinkle(now + 620, id, still);
  ctx.fillStyle = color;
  if (a > 0.02) glint(ctx, x + r * 0.7, y - r * 0.66, r * 0.38 * (0.45 + 0.55 * a));
  if (b > 0.02) glint(ctx, x - r * 0.74, y + r * 0.42, r * 0.24 * (0.45 + 0.55 * b));
}

/** Soft rays behind a golden item, turning slowly (standing still under reduced motion). Draw before the item. */
export function drawRays(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, now: number, still: boolean, color: string) {
  const a = ctx.globalAlpha;
  ctx.globalAlpha = a * 0.5;
  ctx.fillStyle = color;
  const turn = still ? 0 : now / 1400;
  ctx.beginPath();
  for (let k = 0; k < 8; k++) {
    const t = turn + (k / 8) * TAU;
    const c = Math.cos(t); const s = Math.sin(t);
    const w = r * 0.2;
    const len = r * (k % 2 ? 1.5 : 1.75);
    ctx.moveTo(x - s * w, y + c * w);
    ctx.lineTo(x + c * len, y + s * len);
    ctx.lineTo(x + s * w, y - c * w);
  }
  ctx.fill();
  ctx.globalAlpha = a;
}

/**
 * One item as a board draws it each frame (D-179), centred at (x, y): a golden one's rays behind it, the item from its
 * sprite (a firefly with its glow and beating wings), then a golden one's glints. The caller moves and sways it first.
 */
/**
 * The soft shadow under a floating item (D-179, owner's note: so they look like they float on the game): an oval a
 * little under it, on the ground. The games lift an item by `bob` (a few hundredths of a cell); the shadow is moved
 * back by about as much so it stays put, and it answers the bob, smaller and fainter as the item rises, larger and
 * darker as it sinks. `lift` is the bob (−1 up to 1 down); 0 stands still (tokens, reduced motion).
 */
export function drawFloatShadow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, lift: number, color: string) {
  const k = 1 + 0.14 * lift;
  ctx.save();
  ctx.globalAlpha *= Math.max(0, Math.min(1, 0.8 + 0.25 * lift));
  ctx.fillStyle = color;
  ctx.beginPath();
  // (a clear gap under the item and its lip, so it reads as floating, not standing)
  ctx.ellipse(x, y + r * 1.42 - lift * r * 0.12, r * 0.62 * k, r * 0.17 * k, 0, 0, TAU);
  ctx.fill();
  ctx.restore();
}

export function drawGatherable(
  ctx: CanvasRenderingContext2D, sprites: CollectibleSprites, kind: CollectibleKind, variant: CollectibleVariant,
  x: number, y: number, r: number, now: number, id: number, still: boolean, seq = 0,
) {
  const pal = sprites.palette;
  // under everything of it, the rays included: the ground it floats over
  drawFloatShadow(ctx, x, y, r, bob(now, id, still), pal.shadow);
  if (variant === 'golden') drawRays(ctx, x, y, r, now, still, pal.golden.face);
  if (kind === 'firefly') sprites.drawFirefly(ctx, variant, x, y, r, flap(now, id, still), still ? 0.5 : 0.5 + 0.5 * Math.sin(now / 260 + id * 1.7));
  else sprites.draw(ctx, kind, variant, x, y, r, seq);
  if (variant === 'golden') drawGlints(ctx, x, y, r, now, id, still, pal.glint);
}

/**
 * Half of a ring flown through (the Rocket's), as a thick band in the sticker recipe: its edge colour below, its face,
 * a light sheen along its top. `near` is the half drawn over the player.
 */
export function drawRingHalf(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, near: boolean, t: Tone, width: number) {
  const a0 = near ? -Math.PI / 2 : Math.PI / 2;
  const a1 = near ? Math.PI / 2 : Math.PI * 1.5;
  const lip = Math.max(1, width * 0.28);
  ctx.lineCap = 'round';
  ctx.strokeStyle = t.edge; ctx.lineWidth = width;
  ctx.beginPath(); ctx.ellipse(x, y + lip, rx, ry, 0, a0, a1); ctx.stroke();
  ctx.strokeStyle = t.face;
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, a0, a1); ctx.stroke();
  ctx.strokeStyle = t.light; ctx.lineWidth = width * 0.3;
  ctx.beginPath(); ctx.ellipse(x - width * 0.12, y - width * 0.18, rx, ry, 0, near ? -Math.PI / 2 : Math.PI * 0.8, near ? -Math.PI * 0.2 : Math.PI * 1.5); ctx.stroke();
}

/* ---------------- the pop when an item is gathered ---------------- */

interface Pop {
  on: boolean;
  x: number;
  y: number;
  r: number;
  kind: CollectibleKind;
  variant: CollectibleVariant;
  seq: number;
  born: number;
  still: boolean;
  spin: number;
}

/** How long a pop lasts: the item swells and fades, its sparks fly and a soft ring spreads. */
export const POP_MS = 360;
/** Under reduced motion the item only fades where it was. */
export const POP_STILL_MS = 220;
const SPARKS = 6;

const easeOut = (t: number) => 1 - (1 - t) * (1 - t) * (1 - t);

/**
 * The shared "gathered" effect (D-179): the item pops (swells a little and fades, rising), a few sparks in its colours
 * fly out and a soft ring spreads, in about a third of a second. Under reduced motion it only fades. A fixed pool: a new
 * pop takes a free slot or the oldest; nothing is allocated after the pool is made.
 */
export class CollectEffects {
  private readonly pops: Pop[];
  /** How many pops are running, kept as they start and end (so a board can skip the pass when there are none). */
  private live = 0;

  constructor(private readonly sprites: CollectibleSprites, size = 12) {
    this.pops = Array.from({ length: size }, () => ({ on: false, x: 0, y: 0, r: 0, kind: 'apple', variant: 'plain', seq: 0, born: 0, still: false, spin: 0 }));
  }

  /** How many pops are running. */
  get active(): number { return this.live; }

  spawn(x: number, y: number, r: number, kind: CollectibleKind, variant: CollectibleVariant, now: number, still: boolean, seq = 0) {
    let slot: Pop | null = null;
    for (const p of this.pops) {
      if (!p.on) { slot = p; break; }
      if (!slot || p.born < slot.born) slot = p;
    }
    const p = slot!;
    if (!p.on) this.live++;
    p.on = true; p.x = x; p.y = y; p.r = r; p.kind = kind; p.variant = variant; p.seq = seq; p.born = now; p.still = still;
    p.spin = ((x * 12.9898 + y * 78.233) % TAU + TAU) % TAU;
  }

  clear() {
    for (const p of this.pops) p.on = false;
    this.live = 0;
  }

  /** Draws every running pop (in the same units the pops were spawned in) and retires the finished ones. */
  draw(ctx: CanvasRenderingContext2D, now: number) {
    if (!this.live) return;
    const a0 = ctx.globalAlpha;
    const pal = this.sprites.palette;
    for (const p of this.pops) {
      if (!p.on) continue;
      const dur = p.still ? POP_STILL_MS : POP_MS;
      const t = (now - p.born) / dur;
      if (t >= 1 || t < 0) { if (t >= 1) { p.on = false; this.live--; } continue; }
      if (p.still) {
        ctx.globalAlpha = a0 * (1 - t);
        this.sprites.draw(ctx, p.kind, p.variant, p.x, p.y, p.r, p.seq);
        continue;
      }
      const e = easeOut(t);
      const c = collectibleColor(pal, p.kind, p.variant);
      // the soft ring
      ctx.globalAlpha = a0 * 0.5 * (1 - t);
      ctx.strokeStyle = c.face;
      ctx.lineWidth = Math.max(1, p.r * 0.24 * (1 - t));
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (0.9 + 1.2 * e), 0, TAU); ctx.stroke();
      // the sparks, alternately in the item's face and light colours (white for a golden one): one path for each colour
      ctx.globalAlpha = a0 * (t < 0.6 ? 1 : 1 - (t - 0.6) / 0.4);
      for (let odd = 0; odd < 2; odd++) {
        ctx.fillStyle = odd ? (p.variant === 'golden' ? pal.glint : c.light) : c.face;
        ctx.beginPath();
        for (let i = odd; i < SPARKS; i += 2) {
          const ang = p.spin + (i / SPARKS) * TAU;
          const d = p.r * (0.7 + (odd ? 1.1 : 1.5) * e);
          glintPath(ctx, p.x + Math.cos(ang) * d, p.y + Math.sin(ang) * d, p.r * (odd ? 0.26 : 0.34) * (1 - t * 0.7));
        }
        ctx.fill();
      }
      // the item itself: it swells quickly, then fades as it rises a little
      const k = t < 0.3 ? 1 + 0.32 * easeOut(t / 0.3) : 1.32 + 0.12 * ((t - 0.3) / 0.7);
      // (scaled on the context, so the swell reuses the item's one sprite rather than drawing one per size)
      ctx.globalAlpha = a0 * (t < 0.25 ? 1 : 1 - (t - 0.25) / 0.75);
      ctx.save();
      ctx.translate(p.x, p.y - p.r * 0.35 * e);
      ctx.scale(k, k);
      this.sprites.draw(ctx, p.kind, p.variant, 0, 0, p.r, p.seq);
      ctx.restore();
    }
    ctx.globalAlpha = a0;
  }
}
