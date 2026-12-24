import { TAU, clamp, clamp01, lerp, noise } from '../../kit/canvas';
import type { ThingKind } from '../engine/types';
import type { Curve } from './curve';
import { STUFF, type Stuff } from './palette';

/**
 * What is snapped, drawn along its spine (curve.ts), whole or in pieces. Each is a skin in four tones whose light and
 * shade turn with the bend, the marks of its material, the cracks that run from the crease, and, where it has broken,
 * a rough edge that fits the other half's and the inside showing past it. A piece is the same drawing between two
 * places of the thing, so a half is exactly the half that was there. Nothing is made while drawing.
 */
type G = CanvasRenderingContext2D;

export interface Body {
  kind: ThingKind;
  curve: Curve;
  /** Half its length and half its thickness, in pixels. */
  A: number;
  H: number;
  /** What part of it this is, -1 to 1, and whether each end is broken. */
  a: number;
  b: number;
  brokenA: boolean;
  brokenB: boolean;
  /** Its own seeds, knots and rough edges. */
  seed: number;
  /** Where the chocolate's lines are (every line it was made with). */
  lines: readonly number[];
}
/** What the bend does to a whole thing: where, how far the cracks have run, which way (1 the ends go down), and the rules' own signs, each 0 to 1. */
export interface Strain { crease: number; crack: number; bend: number; dir: -1 | 1; fray: number; stress: number; wear: number }

/** Half a thing's thickness to half its length; how far each half turns when it gives (radians); how much of the bend is at the crease: at rest and at the last. */
export const SHAPE: Record<ThingKind, { thick: number; turn: number; hinge: readonly [number, number] }> = {
  grisina: { thick: 0.15, turn: 0.52, hinge: [0.2, 0.74] },
  ciocolata: { thick: 0.27, turn: 0.4, hinge: [0.45, 0.93] },
  turture: { thick: 0.2, turn: 0.38, hinge: [0.25, 0.86] },
  creanga: { thick: 0.125, turn: 0.72, hinge: [0.12, 0.6] },
  verde: { thick: 0.11, turn: 0.95, hinge: [0.1, 0.52] },
  nuia: { thick: 0.085, turn: 1.12, hinge: [0.04, 0.2] },
};

/** Half the thickness at `u`, in pixels. */
export function radius(o: Body, u: number): number {
  const { H, A, kind, seed } = o;
  const d = Math.max(0, 1 - Math.abs(u));
  const round = (e: number) => (d >= e ? 1 : Math.sqrt(Math.max(0, 1 - ((e - d) / e) ** 2)));
  switch (kind) {
    case 'grisina': return H * (0.93 + 0.05 * Math.sin(u * 7 + seed) + 0.035 * Math.sin(u * 17 + seed * 2) + 0.1 * Math.exp(-(((d - 0.1) * 14) ** 2))) * round((H / A) * 1.05);
    case 'ciocolata': { const e = (H / A) * 0.16; return d >= e ? H : H - H * 0.16 * (1 - Math.sqrt(Math.max(0, 1 - ((e - d) / e) ** 2))); }
    case 'turture': { const t = (u + 1) / 2; return H * (1.02 - 0.8 * t ** 1.3) * (1 + 0.085 * Math.sin(u * 14.6 + seed) + 0.03 * Math.sin(u * 31)) * (u < 0 ? round(0.07) : round(0.035)); }
    case 'creanga': return H * (1 - 0.13 * (u + 1)) * (1 + 0.05 * Math.sin(u * 9 + seed)) + H * 0.2 * (Math.exp(-(((u + 0.46) * 15) ** 2)) + Math.exp(-(((u - 0.52) * 17) ** 2))) * (d > 0 ? 1 : 0) - (d < 0.02 ? H * 0.12 * (1 - d / 0.02) : 0);
    case 'verde': return H * (1 - 0.15 * (u + 1)) * (1 + 0.03 * Math.sin(u * 8 + seed)) + H * 0.16 * (Math.exp(-(((u + 0.55) * 18) ** 2)) + Math.exp(-(((u - 0.34) * 18) ** 2))) - (d < 0.02 ? H * 0.2 * (1 - d / 0.02) : 0);
    case 'nuia': return H * (1.05 - 0.27 * (u + 1)) * (u > 0 ? round(0.02) : 1);
  }
}

/** How ragged the broken edge is, `q` -1 to 1 across it: pixels along the thing, the same for both halves. */
function jag(o: Body, at: number, q: number): number {
  const n = (k: number) => noise(((at * 97) | 0) + o.seed * 31 + k) - 0.5;
  const H = o.H;
  const i = Math.floor((q + 1) * 4);
  const k = (q + 1) * 4 - i;
  switch (o.kind) {
    case 'grisina': return H * 0.62 * lerp(n(i), n(i + 1), k) + H * 0.12 * n(40 + Math.round((q + 1) * 9));
    case 'ciocolata': return H * 0.13 * lerp(n(i), n(i + 1), k);
    case 'turture': return H * 1.05 * lerp(n(i >> 1), n((i >> 1) + 1), ((q + 1) * 2) % 1) * (Math.abs(q) > 0.9 ? 0.6 : 1);
    // wood splits along its grain: long teeth
    default: return H * 1.5 * (k < 0.5 ? n(i) : n(i + 1)) * (1 - 0.35 * Math.abs(q));
  }
}
const TEETH = 16;

/** The outline of the piece, `grow` pixels fatter and moved `drop` pixels down the screen: a path to fill or to clip to. */
export function outline(g: G, o: Body, grow = 0, drop = 0): void {
  const { curve: c, a, b, A } = o;
  const n = 40;
  g.beginPath();
  for (let i = 0; i <= n; i++) {
    // closer together at the two ends, where the outline turns
    const u = a + (b - a) * (0.5 - 0.5 * Math.cos((i / n) * Math.PI));
    const off = i === n && o.brokenB ? jag(o, b, -1) : i === 0 && o.brokenA ? jag(o, a, -1) : 0;
    c.at(u + off / A, -radius(o, u) - grow);
    if (i) g.lineTo(c.x, c.y + drop); else g.moveTo(c.x, c.y + drop);
  }
  if (o.brokenB) edge(g, o, b, 1, 0, drop);
  for (let i = n; i >= 0; i--) {
    const u = a + (b - a) * (0.5 - 0.5 * Math.cos((i / n) * Math.PI));
    const off = i === n && o.brokenB ? jag(o, b, 1) : i === 0 && o.brokenA ? jag(o, a, 1) : 0;
    c.at(u + off / A, radius(o, u) + grow);
    g.lineTo(c.x, c.y + drop);
  }
  if (o.brokenA) edge(g, o, a, -1, 0, drop);
  g.closePath();
}

/** The broken edge at `at`, from the upper side to the lower (`way` 1) or back; `out` pixels of the inside past it. */
function edge(g: G, o: Body, at: number, way: 1 | -1, out: number, drop = 0): void {
  const r = radius(o, at);
  for (let i = 0; i <= TEETH; i++) {
    const q = ((i / TEETH) * 2 - 1) * way;
    const past = out * Math.sqrt(Math.max(0, 1 - q * q)) * (0.62 + 0.6 * noise(o.seed * 7 + Math.round((q + 1) * 5) + 90));
    o.curve.at(at + (jag(o, at, q) + past) / o.A, q * r);
    g.lineTo(o.curve.x, o.curve.y + drop);
  }
}

/** The inside at a broken end: drawn first, so the skin lies over its root. */
function inside(g: G, o: Body, at: number, end: 1 | -1, s: Stuff): void {
  const { H, A, curve: c, kind } = o;
  const r = radius(o, at);
  if (kind === 'creanga' || kind === 'verde' || kind === 'nuia') { splinters(g, o, at, end, s, r); return; }
  const out = end * H * (kind === 'grisina' ? 0.56 : kind === 'ciocolata' ? 0.2 : 0.42);
  const root = -end * H * 0.8;
  const shape = (scale: number, low: number) => {
    g.beginPath();
    c.at(at + root / A, -r * scale + low); g.moveTo(c.x, c.y);
    for (let i = 0; i <= TEETH; i++) {
      const q = (i / TEETH) * 2 - 1;
      const past = out * scale * Math.sqrt(Math.max(0, 1 - q * q)) * (0.62 + 0.6 * noise(o.seed * 7 + Math.round((q + 1) * 5) + 90));
      c.at(at + (jag(o, at, q) + past) / A, q * r * scale + low);
      g.lineTo(c.x, c.y);
    }
    c.at(at + root / A, r * scale + low); g.lineTo(c.x, c.y);
    g.closePath();
  };
  shape(1, 0); g.fillStyle = s.insideShade; g.fill();
  shape(0.84, -r * 0.13); g.fillStyle = s.inside; g.fill();
  if (kind === 'grisina') {
    // the crumb's holes
    g.fillStyle = s.insideShade;
    g.beginPath();
    for (let i = 0; i < 7; i++) {
      const q = noise(o.seed + i * 3) * 1.3 - 0.75;
      c.at(at + (jag(o, at, q) + out * (0.1 + 0.55 * noise(o.seed + i * 3 + 1))) / A, q * r);
      const w = H * (0.05 + 0.07 * noise(o.seed + i * 3 + 2));
      g.moveTo(c.x + w, c.y); g.ellipse(c.x, c.y, w, w * 0.8, c.turn, 0, TAU);
    }
    g.fill();
  } else if (kind === 'turture') {
    // three flat faces of ice, each catching the light its own way
    const face = (q0: number, q1: number, far: number, color: string) => {
      g.fillStyle = color;
      g.beginPath();
      c.at(at + (jag(o, at, q0) + out * 0.1) / A, q0 * r * 0.92); g.moveTo(c.x, c.y);
      c.at(at + (jag(o, at, (q0 + q1) / 2) + out * far) / A, ((q0 + q1) / 2) * r); g.lineTo(c.x, c.y);
      c.at(at + (jag(o, at, q1) + out * 0.1) / A, q1 * r * 0.92); g.lineTo(c.x, c.y);
      c.at(at + root / A, ((q0 + q1) / 2) * r * 0.6); g.lineTo(c.x, c.y);
      g.fill();
    };
    face(-0.95, -0.2, 0.8, s.insideLight); face(-0.25, 0.5, 1, s.face); face(0.45, 0.95, 0.7, s.shade);
  } else {
    g.fillStyle = s.insideLight;
    g.beginPath();
    for (let i = 0; i < 6; i++) { const q = noise(o.seed + i * 5) * 1.8 - 0.9; c.at(at + (jag(o, at, q) + out * 0.3) / A, q * r); g.moveTo(c.x + H * 0.03, c.y); g.arc(c.x, c.y, H * 0.03, 0, TAU); }
    g.fill();
  }
}

/** Wood's broken end: splinters of several lengths along the grain, the pale ones in front. */
function splinters(g: G, o: Body, at: number, end: 1 | -1, s: Stuff, r: number): void {
  const { H, A, curve: c } = o;
  for (let pass = 0; pass < 3; pass++) {
    g.fillStyle = pass === 0 ? s.insideShade : pass === 1 ? s.inside : s.insideLight;
    g.beginPath();
    const n = 7 - pass;
    for (let i = 0; i < n; i++) {
      const k = o.seed * 13 + pass * 20 + i + (end > 0 ? 50 : 0);
      const q = ((i + 0.5) / n) * 1.86 - 0.93;
      const wide = (r / n) * (pass === 2 ? 0.45 : 1.25);
      const long = end * H * (pass === 0 ? 0.7 : 0.45) * (0.7 + 1.9 * noise(k) * (1 - 0.5 * Math.abs(q)));
      const from = (jag(o, at, q) * 0.5 - end * H * 0.9) / A;
      c.at(at + from, q * r - wide); g.moveTo(c.x, c.y);
      c.at(at + (jag(o, at, q) * 0.4 + long) / A, q * r * 1.04 + (noise(k + 7) - 0.5) * r * 0.3); g.lineTo(c.x, c.y);
      c.at(at + from, q * r + wide); g.lineTo(c.x, c.y);
      g.closePath();
    }
    g.fill();
  }
}

/** Where the light falls across the thing at a turn: from up and a little to the left, whatever way that part leans. */
const lightAt = (turn: number): number => 0.36 * Math.sin(turn) - 0.93 * Math.cos(turn);

/** A band along the piece between two shares of its thickness (`f0`, `f1`, -1 the upper side), leaning with the light. */
function band(g: G, o: Body, u0: number, u1: number, f0: number, f1: number, taper = false): void {
  const from = Math.max(o.a - 0.05, u0); const to = Math.min(o.b + 0.05, u1);
  if (to <= from) return;
  const c = o.curve;
  const n = Math.max(3, Math.ceil((to - from) * 14));
  for (let i = 0; i <= n * 2 + 1; i++) {
    const back = i > n;
    const t = (back ? n * 2 + 1 - i : i) / n;
    const u = from + (to - from) * t;
    c.at(u, 0);
    const slide = (lightAt(c.turn) + 0.93) * 0.8;
    const mid = (f0 + f1) / 2;
    const thin = taper ? Math.sqrt(Math.max(0, 1 - (t * 2 - 1) ** 2)) : 1;
    const f = mid + ((back ? f1 : f0) - mid) * thin;
    c.at(u, (Math.abs(f) >= 1 ? f : clamp(f + slide, -1.05, 1.05)) * girth(o, u));
    if (i) g.lineTo(c.x, c.y); else g.moveTo(c.x, c.y);
  }
  g.closePath();
}
/** Its thickness without the rounding of its ends (which the outline cuts), for what is painted along it. */
const girth = (o: Body, u: number): number => { const e = o.kind === 'grisina' || o.kind === 'turture' ? 1 - (o.H / o.A) * 0.9 : 0.97; return radius(o, clamp(u, -e, o.kind === 'turture' ? 0.96 : e)); };
/** A line round the thing from share `f0` to `f1` of its thickness, bulging `bow` pixels along it. */
function ring(g: G, o: Body, u: number, f0: number, f1: number, bow: number): void {
  const c = o.curve;
  for (let i = 0; i <= 6; i++) {
    const f = lerp(f0, f1, i / 6);
    c.at(u + (bow * (1 - f * f)) / o.A, f * girth(o, u));
    if (i) g.lineTo(c.x, c.y); else g.moveTo(c.x, c.y);
  }
}

/** A stroke written on the thing's skin, from (u0, f0) to (u1, f1), bowed by `sag` shares of the thickness. */
function mark(g: G, o: Body, u0: number, f0: number, u1: number, f1: number, sag = 0): void {
  const c = o.curve;
  const n = 5;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const u = lerp(u0, u1, t);
    c.at(u, (lerp(f0, f1, t) + sag * 4 * t * (1 - t)) * radius(o, clamp(u, -0.99, 0.99)));
    if (i) g.lineTo(c.x, c.y); else g.moveTo(c.x, c.y);
  }
}
const within = (o: Body, u: number, room = 0): boolean => u > o.a + room && u < o.b - room;

/* ---------------- the four, and the twig's two cousins ---------------- */

/** A thing or a piece of one. `strain` only while it is whole; `sway` leans its leaves; `quality` 1 all of it. */
export function drawThing(g: G, o: Body, strain: Readonly<Strain> | null, sway = 0): void {
  const s: Stuff = STUFF[o.kind];
  if (o.brokenA) inside(g, o, o.a, -1, s);
  if (o.brokenB) inside(g, o, o.b, 1, s);
  const woody = o.kind === 'creanga' || o.kind === 'verde' || o.kind === 'nuia';
  if (woody) leaves(g, o, sway, false);
  if (o.kind === 'ciocolata') { outline(g, o, 0, o.H * 0.17); g.fillStyle = s.deep; g.fill(); }
  outline(g, o);
  g.fillStyle = s.face;
  g.fill();
  g.save();
  g.clip();
  if (o.kind === 'grisina') bread(g, o, s);
  else if (o.kind === 'ciocolata') chocolate(g, o, s);
  else if (o.kind === 'turture') ice(g, o, s);
  else wood(g, o, s);
  if (strain) skinCracks(g, o, strain, s);
  g.restore();
  if (o.kind === 'turture') snow(g, o);
  if (woody) { cutEnd(g, o, s); leaves(g, o, sway, true); }
  if (strain) opening(g, o, strain, s);
}

function bread(g: G, o: Body, s: Stuff): void {
  const { H, A, seed } = o;
  g.fillStyle = s.shade; g.beginPath(); band(g, o, -1, 1, 0.26, 1.1); g.fill();
  g.fillStyle = s.deep; g.beginPath(); band(g, o, -1, 1, 0.7, 1.1); g.fill();
  // darker where the oven caught its two ends
  g.strokeStyle = s.deep; g.lineCap = 'butt';
  for (let i = 0; i < 3; i++) { g.globalAlpha = 0.2; g.lineWidth = H * (1.5 - i * 0.5); g.beginPath(); if (o.a < -0.99) ring(g, o, -1, -1.3, 1.3, -H * 0.5); if (o.b > 0.99) ring(g, o, 1, -1.3, 1.3, H * 0.5); g.stroke(); }
  g.globalAlpha = 1;
  g.fillStyle = s.light; g.beginPath(); band(g, o, -0.9, -0.5, -0.7, -0.34, true); band(g, o, -0.44, 0.3, -0.7, -0.32, true); band(g, o, 0.38, 0.88, -0.68, -0.34, true); g.fill();
  // the baker's slanting cuts: a pale opening with a toasted lip
  g.lineCap = 'round';
  for (let pass = 0; pass < 2; pass++) {
    g.strokeStyle = pass ? s.inside : s.deep;
    g.lineWidth = H * (pass ? 0.2 : 0.36);
    g.globalAlpha = pass ? 0.95 : 0.5;
    g.beginPath();
    for (let i = 0; i < 6; i++) {
      const u = -0.76 + i * 0.304 + (noise(seed + i) - 0.5) * 0.03;
      if (within(o, u, 0.06)) mark(g, o, u - (H / A) * 0.62, 0.36 - pass * 0.05, u + (H / A) * 0.5, -0.6 - pass * 0.05, 0.14);
    }
    g.stroke();
  }
  g.globalAlpha = 1;
  // sesame: each seed on its own small shadow
  for (let pass = 0; pass < 3; pass++) {
    g.fillStyle = pass === 0 ? s.deep : pass === 1 ? '#fff0cb' : '#ffffff';
    g.beginPath();
    for (let i = 0; i < 30; i++) {
      const u = -0.92 + ((i + noise(seed + i * 2 + 60) * 0.8) / 30) * 1.86;
      if (!within(o, u, 0.02)) continue;
      const f = noise(seed + i * 2 + 61) * 1.35 - 0.8;
      const c = o.curve.at(u, f * radius(o, u));
      const a = c.turn + noise(seed + i + 150) * 3;
      const w = H * 0.12; const flat = 1 - Math.abs(f) * 0.4;
      if (pass === 0) { g.moveTo(c.x + w, c.y + H * 0.05); g.ellipse(c.x, c.y + H * 0.05, w * 1.1, w * 0.68 * flat, a, 0, TAU); }
      else if (pass === 1) { g.moveTo(c.x + w, c.y); g.ellipse(c.x, c.y, w, w * 0.56 * flat, a, 0, TAU); }
      else { g.moveTo(c.x, c.y - w * 0.2); g.ellipse(c.x - w * 0.2, c.y - w * 0.2, w * 0.4, w * 0.2, a, 0, TAU); }
    }
    g.globalAlpha = pass === 0 ? 0.5 : 1;
    g.fill();
  }
}

function chocolate(g: G, o: Body, s: Stuff): void {
  const { H, A, curve: c, lines } = o;
  g.fillStyle = s.shade; g.beginPath(); band(g, o, -1, 1, -1.1, 1.1); g.fill();
  // tiles between the lines, in two rows; a bar with one line has two tiles to a half
  const sub = lines.length === 1 ? 2 : 1;
  const cols = (lines.length + 1) * sub;
  const wide = 2 / cols;
  const gap = (H * 0.07) / A;
  const quad = (u0: number, v0: number, u1: number, v1: number, grow: number) => {
    const e = grow / A;
    c.at(u0 - e, v0 - grow); g.moveTo(c.x, c.y);
    c.at((u0 + u1) / 2, v0 - grow); g.lineTo(c.x, c.y);
    c.at(u1 + e, v0 - grow); g.lineTo(c.x, c.y);
    c.at(u1 + e, v1 + grow); g.lineTo(c.x, c.y);
    c.at((u0 + u1) / 2, v1 + grow); g.lineTo(c.x, c.y);
    c.at(u0 - e, v1 + grow); g.lineTo(c.x, c.y);
    g.closePath();
  };
  g.lineJoin = 'round';
  const each = (draw: (u0: number, v0: number, u1: number, v1: number) => void) => {
    for (let i = 0; i < cols; i++) for (let row = 0; row < 2; row++) {
      const u0 = -1 + i * wide + gap; const u1 = u0 + wide - gap * 2;
      if (u1 < o.a || u0 > o.b) continue;
      const v0 = row ? H * 0.06 : -H * 0.91; draw(u0, v0, u1, v0 + H * 0.85);
    }
  };
  const bevel = H * 0.12;
  // deep foot, lit upper edge, then the tile's own face
  g.fillStyle = g.strokeStyle = s.deep; g.lineWidth = H * 0.06;
  g.beginPath(); each((u0, v0, u1, v1) => quad(u0, v0, u1, v1, 0)); g.fill(); g.stroke();
  g.fillStyle = g.strokeStyle = s.light;
  g.beginPath(); each((u0, v0, u1, v1) => quad(u0 + bevel * 0.12 / A, v0 + bevel * 0.12, u1 - bevel * 0.55 / A, v1 - bevel * 0.9, 0)); g.fill(); g.stroke();
  g.fillStyle = g.strokeStyle = s.face;
  g.beginPath(); each((u0, v0, u1, v1) => quad(u0 + bevel / A, v0 + bevel, u1 - bevel / A, v1 - bevel, 0)); g.fill(); g.stroke();
  // a leaf pressed into each tile: its shade, then its light
  for (let pass = 0; pass < 2; pass++) {
    g.fillStyle = pass ? s.light : s.shade;
    g.globalAlpha = pass ? 0.75 : 1;
    g.beginPath();
    each((u0, v0, u1, v1) => {
      c.at((u0 + u1) / 2, (v0 + v1) / 2 + (pass ? 0 : H * 0.03));
      const r = H * 0.2; const a = c.turn - 0.7;
      const px = Math.cos(a) * r; const py = Math.sin(a) * r;
      g.moveTo(c.x - px, c.y - py);
      g.quadraticCurveTo(c.x + py * 0.95, c.y - px * 0.95, c.x + px, c.y + py);
      g.quadraticCurveTo(c.x - py * 0.95, c.y + px * 0.95, c.x - px, c.y - py);
    });
    g.fill();
  }
  g.globalAlpha = 1;
  g.strokeStyle = s.shade; g.lineWidth = H * 0.035; g.lineCap = 'round';
  g.beginPath(); each((u0, v0, u1, v1) => { c.at((u0 + u1) / 2, (v0 + v1) / 2); const a = c.turn - 0.7; const r = H * 0.15; g.moveTo(c.x - Math.cos(a) * r, c.y - Math.sin(a) * r); g.lineTo(c.x + Math.cos(a) * r, c.y + Math.sin(a) * r); }); g.stroke();
  // one long gleam that slides over the bar as it turns
  g.fillStyle = s.insideLight;
  g.globalAlpha = 0.24;
  g.beginPath();
  for (const [at, w] of [[-0.62, 0.1], [-0.47, 0.035], [0.42, 0.08]] as const) {
    c.at(at, 0);
    const slide = c.turn * 0.35;
    const lean = (H * 0.55) / A;
    c.at(at + slide + lean, -H * 1.02); g.moveTo(c.x, c.y);
    c.at(at + slide + lean + w, -H * 1.02); g.lineTo(c.x, c.y);
    c.at(at + slide - lean + w, H * 1.02); g.lineTo(c.x, c.y);
    c.at(at + slide - lean, H * 1.02); g.lineTo(c.x, c.y);
    g.closePath();
  }
  g.fill();
  g.globalAlpha = 1;
}

function ice(g: G, o: Body, s: Stuff): void {
  const { H, seed } = o;
  g.fillStyle = s.shade; g.beginPath(); band(g, o, -1, 1, 0.3, 1.1); g.fill();
  g.fillStyle = s.deep; g.beginPath(); band(g, o, -1, 1, 0.74, 1.1); g.fill();
  // light comes through it from below: a bright line inside its lower edge
  g.fillStyle = s.face; g.beginPath(); band(g, o, -0.9, 0.95, 0.5, 0.66, true); g.fill();
  g.fillStyle = s.light; g.globalAlpha = 0.85; g.beginPath(); band(g, o, -1, 0.97, -0.5, 0.02, true); g.fill(); g.globalAlpha = 1;
  // it froze ring by ring: each a bright bulge with a shade after it, none quite like the last
  g.lineCap = 'round';
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i < 8; i++) {
    const u = -0.78 + i * 0.215 + (noise(seed + i) - 0.5) * 0.07;
    if (!within(o, u, 0.05)) continue;
    const big = 0.4 + 0.6 * noise(seed + i + 30);
    const r = radius(o, u);
    g.strokeStyle = pass ? s.light : s.deep; g.globalAlpha = pass ? 0.9 : 0.26;
    g.lineWidth = r * (pass ? 0.13 : 0.2) * (0.6 + big * 0.7);
    g.beginPath();
    ring(g, o, u + (pass ? 0 : (r * 0.17) / o.A), pass ? -0.86 : -0.4, pass ? -0.1 + big * 0.75 : 0.95, r * 0.34);
    g.stroke();
  }
  g.globalAlpha = 1;
  // air caught in it
  g.fillStyle = '#ffffff';
  g.globalAlpha = 0.7;
  g.beginPath();
  for (let i = 0; i < 12; i++) {
    const u = -0.8 + noise(seed + i * 3 + 20) * 1.5;
    if (!within(o, u, 0.02)) continue;
    const c = o.curve.at(u, (noise(seed + i * 3 + 21) * 1.1 - 0.35) * radius(o, u));
    const r = H * (0.035 + 0.05 * noise(seed + i * 3 + 22));
    g.moveTo(c.x + r, c.y); g.arc(c.x, c.y, r, 0, TAU);
  }
  g.fill();
  g.globalAlpha = 1;
  // the hard, wet gleam
  g.beginPath(); band(g, o, -0.84, -0.16, -0.76, -0.52, true); band(g, o, -0.08, 0.06, -0.74, -0.52, true); band(g, o, 0.2, 0.8, -0.74, -0.46, true); g.fill();
}

/** The snow the icicle hung from, at its thick end. */
function snow(g: G, o: Body): void {
  if (o.a > -0.99) return;
  const { H, curve: c } = o;
  const lump = (u: number, f: number, r: number) => { c.at(u, f * H); g.moveTo(c.x + r * H, c.y); g.arc(c.x, c.y, r * H, 0, TAU); };
  for (let pass = 0; pass < 2; pass++) {
    g.fillStyle = pass ? '#ffffff' : '#b9dff2';
    g.beginPath();
    const d = pass ? -0.1 : 0.06;
    lump(-0.985, -0.66 + d, 0.42); lump(-1.0, 0 + d, 0.52); lump(-0.985, 0.62 + d, 0.4); lump(-0.93, -0.8 + d, 0.3); lump(-0.925, 0.76 + d, 0.26); lump(-0.94, 0.2 + d, 0.3);
    g.fill();
  }
}

function wood(g: G, o: Body, s: Stuff): void {
  const { H, A, seed, kind } = o;
  g.fillStyle = s.shade; g.beginPath(); band(g, o, -1, 1, 0.22, 1.2); g.fill();
  g.fillStyle = s.deep; g.beginPath(); band(g, o, -1, 1, 0.68, 1.2); g.fill();
  g.fillStyle = s.light; g.beginPath(); band(g, o, -0.95, -0.52, -0.68, -0.38, true); band(g, o, -0.38, 0.12, -0.7, -0.42, true); band(g, o, 0.2, 0.46, -0.68, -0.4, true); band(g, o, 0.58, 0.94, -0.68, -0.4, true); g.fill();
  // the bark's long lines
  g.strokeStyle = s.mark; g.lineCap = 'round'; g.lineWidth = Math.max(1, H * 0.075);
  g.globalAlpha = kind === 'creanga' ? 0.55 : 0.28;
  g.beginPath();
  for (let i = 0; i < 17; i++) {
    const u = -0.94 + noise(seed + i * 4) * 1.8;
    const long = 0.05 + noise(seed + i * 4 + 1) * 0.13;
    const f = noise(seed + i * 4 + 2) * 1.5 - 0.75;
    if (within(o, u) && within(o, u + long)) mark(g, o, u, f, u + long, f + (noise(seed + i * 4 + 3) - 0.5) * 0.2, 0.05);
  }
  g.stroke();
  g.globalAlpha = 1;
  if (kind === 'creanga') {
    // two knots, ringed, and a patch of lichen
    for (const [u, f] of [[-0.46, 0.05], [0.52, -0.1]] as const) {
      if (!within(o, u, 0.05)) continue;
      const c = o.curve.at(u, f * H);
      g.fillStyle = s.deep; g.beginPath(); g.ellipse(c.x, c.y, H * 0.5, H * 0.4, c.turn, 0, TAU); g.fill();
      g.fillStyle = s.insideShade; g.beginPath(); g.ellipse(c.x, c.y, H * 0.3, H * 0.23, c.turn, 0, TAU); g.fill();
      g.fillStyle = s.shade; g.beginPath(); g.ellipse(c.x, c.y, H * 0.14, H * 0.1, c.turn, 0, TAU); g.fill();
    }
    g.fillStyle = '#b9cf86';
    g.beginPath();
    for (let i = 0; i < 6; i++) { const u = 0.2 + noise(seed + i + 70) * 0.16; if (!within(o, u, 0.02)) continue; const c = o.curve.at(u, (noise(seed + i + 80) * 1.1 - 0.9) * H); const r = H * (0.1 + 0.12 * noise(seed + i + 90)); g.moveTo(c.x + r, c.y); g.arc(c.x, c.y, r, 0, TAU); }
    g.fill();
  } else {
    // rings where the leaves of other years were
    g.strokeStyle = s.deep; g.globalAlpha = 0.45; g.lineWidth = Math.max(1, H * 0.1);
    g.beginPath();
    for (const u of [-0.55, 0.34, 0.72]) if (within(o, u, 0.03)) mark(g, o, u - (H * 0.14) / A, -1, u - (H * 0.14) / A, 1, 0);
    g.stroke();
    g.globalAlpha = 1;
  }
}

/** The cut end of a twig: its rings, seen a little from the side. */
function cutEnd(g: G, o: Body, s: Stuff): void {
  if (o.a > -0.99) return;
  const r = radius(o, -0.985);
  const c = o.curve.at(-1, 0);
  for (const [k, color] of [[1, s.deep], [0.8, s.inside], [0.5, s.insideShade], [0.3, s.inside]] as const) {
    g.fillStyle = color;
    g.beginPath(); g.ellipse(c.x, c.y, r * 0.42 * k, r * k, c.turn, 0, TAU); g.fill();
  }
}

interface Twiglet { u: number; side: -1 | 1; size: number; lean: number; front: boolean }
const LEAVES: Partial<Record<ThingKind, readonly Twiglet[]>> = {
  creanga: [{ u: -0.46, side: -1, size: 2.1, lean: -0.5, front: false }, { u: 0.52, side: 1, size: 1.6, lean: 0.5, front: false }, { u: 0.55, side: -1, size: 1.7, lean: 0.55, front: true }],
  verde: [{ u: -0.72, side: 1, size: 2.3, lean: -0.5, front: false }, { u: -0.55, side: -1, size: 2.8, lean: -0.35, front: true }, { u: 0.34, side: -1, size: 2.4, lean: 0.45, front: true }, { u: 0.72, side: 1, size: 2.2, lean: 0.5, front: true }, { u: 0.95, side: -1, size: 2.4, lean: 1.0, front: false }],
  nuia: [{ u: -0.7, side: -1, size: 2, lean: -0.4, front: true }, { u: -0.44, side: 1, size: 1.8, lean: -0.3, front: true }, { u: 0.38, side: -1, size: 1.8, lean: 0.35, front: true }, { u: 0.6, side: 1, size: 1.7, lean: 0.4, front: true }, { u: 0.86, side: -1, size: 1.6, lean: 0.6, front: true }],
};

/** The leaves (catkins on the willow) that grow on it and swing after it. */
function leaves(g: G, o: Body, sway: number, front: boolean): void {
  const c = o.curve;
  for (const l of LEAVES[o.kind] ?? []) {
    if (l.front !== front || !within(o, l.u, 0.03)) continue;
    c.at(l.u, l.side * radius(o, l.u) * 0.7);
    g.save();
    g.translate(c.x, c.y);
    // up from the skin, leaning, and swung by the thing's movement
    g.rotate(c.turn + (l.side < 0 ? 0 : Math.PI) + (l.side < 0 ? l.lean : -l.lean) + sway * l.side * (0.6 + 0.2 * l.size));
    const s = o.H * l.size;
    if (o.kind === 'nuia') {
      g.fillStyle = '#8d5a3a'; g.beginPath(); g.ellipse(0, -s * 0.16, s * 0.2, s * 0.24, 0, 0, TAU); g.fill();
      g.fillStyle = '#c9c4d6'; g.beginPath(); g.ellipse(0, -s * 0.56, s * 0.27, s * 0.46, 0, 0, TAU); g.fill();
      g.fillStyle = '#f3f0f8'; g.beginPath(); g.ellipse(-s * 0.06, -s * 0.62, s * 0.17, s * 0.34, 0, 0, TAU); g.fill();
    } else {
      const old = o.kind === 'creanga';
      if (old && l.size > 2) {
        // a stub of a side branch
        g.fillStyle = STUFF.creanga.shade; g.beginPath(); g.moveTo(-s * 0.2, 0); g.lineTo(-s * 0.12, -s * 0.5); g.lineTo(s * 0.13, -s * 0.56); g.lineTo(s * 0.2, 0); g.fill();
        g.fillStyle = STUFF.creanga.inside; g.beginPath(); g.ellipse(0, -s * 0.53, s * 0.13, s * 0.06, -0.1, 0, TAU); g.fill();
      } else {
        g.strokeStyle = old ? '#744826' : '#6d8f28'; g.lineWidth = s * 0.09; g.lineCap = 'round';
        g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -s * 0.3); g.stroke();
        for (let half = 0; half < 2; half++) {
          g.fillStyle = half ? (old ? '#e39a35' : '#7fc22b') : (old ? '#c97a1e' : '#5a9a14');
          const k = half ? -1 : 1;
          g.beginPath(); g.moveTo(0, -s * 0.2); g.quadraticCurveTo(k * s * 0.5, -s * 0.52, 0, -s * 1.12); g.closePath(); g.fill();
        }
        g.strokeStyle = old ? '#f5c77a' : '#c2e88a'; g.lineWidth = s * 0.045;
        g.beginPath(); g.moveTo(0, -s * 0.26); g.lineTo(0, -s * 0.94); g.stroke();
      }
    }
    g.restore();
  }
}

/* ---------------- cracks ---------------- */

/** Fine cracks in the skin, inside its outline: from the crease outwards as it bends, all over when it is hurried. */
function skinCracks(g: G, o: Body, k: Readonly<Strain>, s: Stuff): void {
  const { H, A, seed } = o;
  const pale = o.kind === 'turture';
  g.lineCap = 'round'; g.lineJoin = 'round';
  const reach = Math.max(k.crack, k.stress * 0.8);
  if (pale && k.crack > 0.02) {
    // ice whitens inside where it is about to part
    for (let i = 0; i < 5; i++) {
      const grown = clamp01(k.crack * 1.5 - i * 0.14);
      if (grown <= 0) continue;
      const way = i % 2 ? 1 : -1;
      const u = k.crease + (way * H * (0.05 + i * 0.09)) / A;
      const c = o.curve;
      g.fillStyle = i % 3 ? 'rgb(255 255 255 / 0.62)' : 'rgb(214 243 255 / 0.8)';
      g.beginPath();
      c.at(u, -k.dir * radius(o, u)); g.moveTo(c.x, c.y);
      c.at(u + (way * H * (0.35 + 0.5 * noise(seed + i)) * grown) / A, (noise(seed + i + 5) - 0.6) * k.dir * H * 0.9); g.lineTo(c.x, c.y);
      c.at(u + (way * H * 0.12 * grown) / A, -k.dir * radius(o, u) * (1 - 1.7 * grown)); g.lineTo(c.x, c.y);
      g.fill();
    }
  }
  for (let pass = 0; pass < 2; pass++) {
    g.strokeStyle = pass ? (pale ? '#ffffff' : s.deep) : (pale ? s.deep : s.light);
    g.globalAlpha = pass ? 1 : pale ? 0.5 : 0.65;
    g.lineWidth = Math.max(1.2, H * (pass ? 0.085 : 0.075));
    const dy = pass ? 0 : H * 0.075;
    g.beginPath();
    const crackLine = (u0: number, f0: number, way: number, grown: number, n: number, key: number) => {
      let u = u0; let f = f0;
      let c = o.curve.at(u, f * radius(o, u));
      g.moveTo(c.x, c.y + dy);
      for (let j = 0; j < n; j++) {
        const part = clamp01(grown * n - j);
        if (part <= 0) break;
        u += (way * H * (0.14 + 0.32 * noise(key + j * 3)) * part) / A;
        f += k.dir * (0.16 + 0.42 * noise(key + j * 3 + 1)) * part * (j % 2 ? 0.45 : 1);
        c = o.curve.at(u, f * radius(o, clamp(u, -0.99, 0.99)));
        g.lineTo(c.x, c.y + dy);
      }
    };
    // from the stretched side, one after another, to both sides of the crease
    if (k.crack > 0.02 && o.kind !== 'ciocolata') for (let i = 0; i < 6; i++) {
      const grown = clamp01(k.crack * 1.7 - i * 0.17);
      if (grown <= 0) continue;
      const way = i % 2 ? 1 : -1;
      crackLine(k.crease + (way * H * (0.1 + i * 0.13)) / A, -k.dir, way, grown, 4, seed * 3 + i * 17);
    }
    if (k.crack > 0.02 && o.kind === 'ciocolata') for (let i = 0; i < 4; i++) {
      const grown = clamp01(k.crack * 1.5 - i * 0.2);
      if (grown > 0) crackLine(k.crease, -k.dir * (0.75 - i * 0.42), i % 2 ? 1 : -1, grown * 0.8, 3, seed * 3 + i * 17);
    }
    // hurried, it crazes from end to end
    if (k.stress > 0.05) for (let i = 0; i < 12; i++) {
      const u = -0.86 + i * 0.155;
      const grown = clamp01(reach * 1.9 - Math.abs(u - k.crease) * 1.1);
      if (grown > 0) crackLine(u, noise(seed + i + 200) * 1.2 - 0.8, i % 2 ? 1 : -1, grown, 3, seed * 5 + i * 11);
    }
    g.stroke();
  }
  g.globalAlpha = 1;
  // worn to and fro, the skin pales at the crease
  if (k.wear > 0) {
    g.fillStyle = s.inside; g.globalAlpha = 0.25 + k.wear * 0.45;
    g.beginPath(); band(g, o, k.crease - ((0.3 + k.wear) * H) / A, k.crease + ((0.3 + k.wear) * H) / A, -1.1, 1.1); g.fill();
    g.globalAlpha = 1;
  }
}

/** The mouth of the crack on the stretched side, with the inside showing in it, and the fibres that still hold. */
function opening(g: G, o: Body, k: Readonly<Strain>, s: Stuff): void {
  const { H, A, seed, curve: c } = o;
  const woody = o.kind === 'creanga' || o.kind === 'verde' || o.kind === 'nuia';
  const open = clamp01((k.crack - 0.22) / 0.78) * clamp01(Math.abs(k.bend) * 1.3 + 0.1);
  const up = -k.dir;
  if (open > 0) {
    const r = radius(o, k.crease);
    const wide = open * H * (o.kind === 'ciocolata' ? 0.3 : woody ? 0.85 : 0.62);
    const deep = r * (1.02 - 2 * clamp01(open * (o.kind === 'ciocolata' ? 0.92 : 0.76)));
    const mouth = (w: number, d: number) => {
      const n = 5;
      g.beginPath();
      for (let i = 0; i <= n; i++) { const t = i / n; const v = lerp(r * 1.03, d, t); c.at(k.crease + ((-w / 2) * (1 - t) + (noise(seed + i) - 0.5) * w * 0.34 * (t < 1 ? 1 : 0)) / A, up * v); if (i) g.lineTo(c.x, c.y); else g.moveTo(c.x, c.y); }
      for (let i = n; i >= 0; i--) { const t = i / n; const v = lerp(r * 1.03, d, t); c.at(k.crease + ((w / 2) * (1 - t) + (noise(seed + i + 9) - 0.5) * w * 0.34 * (t < 1 ? 1 : 0)) / A, up * v); g.lineTo(c.x, c.y); }
      g.closePath();
    };
    mouth(wide * 1.25 + H * 0.06, deep - H * 0.08); g.fillStyle = o.kind === 'turture' ? s.shade : s.deep; g.fill();
    mouth(wide, deep + r * 0.1); g.fillStyle = o.kind === 'ciocolata' ? s.inside : s.insideShade; g.fill();
    if (o.kind !== 'ciocolata') { mouth(wide * 0.55, deep + r * 0.45); g.fillStyle = s.inside; g.fill(); }
    if (woody) {
      // strands across the gap, letting go one by one
      g.strokeStyle = s.insideLight; g.lineWidth = Math.max(1.2, H * 0.1); g.lineCap = 'round';
      g.beginPath();
      for (let i = 0; i < 5; i++) {
        if (open * 6 > i + 2.2) continue;
        const v = r * (0.92 - i * 0.24);
        c.at(k.crease - (wide * (0.62 - i * 0.05)) / A, up * v); g.moveTo(c.x, c.y);
        const x0 = c.x; const y0 = c.y;
        c.at(k.crease + (wide * (0.62 - i * 0.05)) / A, up * v);
        g.quadraticCurveTo((x0 + c.x) / 2, (y0 + c.y) / 2 + up * H * -0.12, c.x, c.y);
      }
      g.stroke();
    }
  }
  if (k.fray > 0 && woody) {
    // too slow: the fibres part and stand up in a tuft instead of giving
    const r = radius(o, k.crease);
    for (let pass = 0; pass < 2; pass++) {
      g.strokeStyle = pass ? s.inside : s.insideShade; g.lineCap = 'round'; g.lineWidth = Math.max(1.4, H * (pass ? 0.1 : 0.15));
      g.beginPath();
      for (let i = 0; i < 9; i++) {
        const t = (i - 4) / 4;
        const long = H * (0.5 + 1.1 * noise(seed + i + 300)) * k.fray;
        c.at(k.crease + (t * H * 0.9) / A, up * r * 0.8); g.moveTo(c.x, c.y);
        const x0 = c.x; const y0 = c.y;
        c.at(k.crease + (t * H * 0.9 + t * long * 1.1) / A, up * (r * 0.9 + long));
        g.quadraticCurveTo(x0, (y0 + c.y) / 2, c.x + (pass ? 0 : 1), c.y);
      }
      g.stroke();
    }
  }
}
