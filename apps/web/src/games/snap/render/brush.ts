import { clamp, clamp01, lerp, noise } from '../../kit/canvas';
import type { Thing, ThingKind } from '../engine/types';
import type { Curve } from './curve';
import type { GoodsId } from './layout';

/**
 * What every snapped thing shares: a body along a spine (curve.ts), whole or in pieces; its skin's bands of light and
 * shade that turn with the bend; the cracks that run from the crease; and, where it has broken, a rough edge that
 * fits the other half's with the inside showing past it. What sets a material apart is its `Art`: a few numbers and the
 * marks of its skin. The first unit's are always there; the others' come in packs (packs.ts). Nothing is made while drawing.
 */
export type G = CanvasRenderingContext2D;

/** What a thing is made of: its skin in four tones, its inside, and the colours of its crumbs. */
export interface Stuff { light: string; face: string; shade: string; deep: string; inside: string; insideShade: string; insideLight: string; mark: string; crumbs: readonly string[] }
/** The nine colours of a material in the order above, as one line. */
export const stuff = (line: string, crumbs?: string): Stuff => {
  const [light, face, shade, deep, inside, insideShade, insideLight, mark] = line.split(' ').map((c) => `#${c}`) as [string, string, string, string, string, string, string, string];
  return { light, face, shade, deep, inside, insideShade, insideLight, mark, crumbs: crumbs ? crumbs.split(' ').map((c) => `#${c}`) : [face, inside, shade, light] };
};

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
  /** Where its lines are (every line it was made with). */
  lines: readonly number[];
}
/** What the bend does to a whole thing: where, how far the cracks have run, which way (1 the ends go down), and the rules' own signs, each 0 to 1. */
export interface Strain { crease: number; crack: number; bend: number; dir: -1 | 1; fray: number; stress: number; wear: number }

export interface Art {
  /** Half a thing's thickness to half its length; how far each half turns when it gives (radians); how much of the bend is at the crease: at rest and at the last. */
  thick: number;
  turn: number;
  hinge: readonly [number, number];
  s: Stuff;
  /** Where a piece of it goes. */
  home: GoodsId;
  /** Where its body begins, when something else (a cane's hook) stands at its left end. */
  from?: number;
  /** What sticks out past its two ends (leaves, a rolled edge), in `H`: it is drawn that much shorter, and off its middle. */
  past?: readonly [left: number, right: number];
  /** Its thickness at `u` as a share of `H`, before its ends are rounded over `soft` thicknesses. */
  r(u: number, seed: number): number;
  soft?: number;
  /** The broken edge: how far it juts (in `H`), its fine teeth, how many steps across, and whether it steps or slopes. */
  tear: readonly [wild: number, fine: number, cells: number, step?: boolean];
  /** How far the inside shows past the edge, in `H` (0: splinters along the grain). */
  out: number;
  /** What is drawn on the inside of a broken end, the places given by `at(q, k)`: `q` across, `k` out from the edge. */
  core?(g: G, o: Body, place: (q: number, k: number) => { x: number; y: number; turn: number }, s: Stuff, r: number): void;
  /** How thick its lower edge shows, in `H`. */
  lip?: number;
  /** Behind the body, on its skin (clipped to it), and over it. */
  back?(g: G, o: Body, s: Stuff, sway: number): void;
  skin(g: G, o: Body, s: Stuff): void;
  front?(g: G, o: Body, s: Stuff, sway: number): void;
  /** `ice` whitens first; `tile` cracks only between its tiles. */
  cracks?: 'ice' | 'tile';
  /** How wide the mouth opens on the stretched side, in `H`, and whether strands hold across it. */
  mouth?: number;
  strands?: boolean;
  /** The rim of its word, where `s.deep` is too pale to read on. */
  ink?: string;
  /** Its crumbs: how long a flake is, or `round` ones (peas). */
  shard: number;
  round?: number;
}

export const ARTS: Partial<Record<ThingKind, Art>> = {};
/** A plain stick, for a thing whose own art cannot be had (no net): it is bent, cracks and breaks like the rest. */
const PLAIN: Art = {
  thick: 0.15, turn: 0.52, hinge: [0.2, 0.74], home: 'plate', s: stuff('ffdf9a f0b355 d98f35 b36a20 fff2cf f0d49a fffbee 8f4f17'), shard: 1.2, soft: 1, tear: [0.6, 0.12, 4], out: 0.5, r: () => 1,
  skin: (g, o, s) => { g.fillStyle = s.shade; g.beginPath(); band(g, o, -1, 1, 0.3, 1.1); g.fill(); g.fillStyle = s.light; g.beginPath(); band(g, o, -0.9, 0.9, -0.7, -0.35, true); g.fill(); },
};
export const artOf = (kind: ThingKind): Art => ARTS[kind] ?? PLAIN;
/** The light that flies along a thing: a spot of light until the firefly's own art is here (goods/night.ts). */
export const LIGHT: { draw(g: G, o: Body, crease: number, t: Readonly<Thing>, now: number, still: boolean): void } = {
  draw(g, o, crease, t) { const c = o.curve.at(clamp(crease + t.light, -1.3, 1.3), -o.H * 1.6); g.fillStyle = '#ffd900'; g.beginPath(); g.arc(c.x, c.y, o.H * (t.lit ? 0.8 : 0.5), 0, 7); g.fill(); },
};

/** Half the thickness at `u`, in pixels. */
export function radius(o: Body, u: number): number {
  const t = artOf(o.kind);
  const full = o.H * t.r(u, o.seed);
  if (!t.soft) return full;
  const e = (o.H / o.A) * t.soft;
  const d = Math.min(1 - u, u - (t.from ?? -1));
  return d >= e ? full : full * Math.sqrt(Math.max(0, 1 - ((e - Math.max(0, d)) / e) ** 2));
}

/** How ragged the broken edge is, `q` -1 to 1 across it: pixels along the thing, the same for both halves. */
function jag(o: Body, at: number, q: number): number {
  const [wild, fine, cells, step] = artOf(o.kind).tear;
  const n = (k: number) => noise(((at * 97) | 0) + o.seed * 31 + k) - 0.5;
  const p = ((q + 1) / 2) * cells;
  const i = Math.floor(p);
  return o.H * ((step ? wild * n(p - i < 0.5 ? i : i + 1) * (1 - 0.35 * Math.abs(q)) : wild * lerp(n(i), n(i + 1), p - i)) + fine * n(40 + Math.round((q + 1) * 9)));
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
  const { H, A, curve: c } = o;
  const t = artOf(o.kind);
  const r = radius(o, at);
  if (!t.out) { splinters(g, o, at, end, s, r); return; }
  const out = end * H * t.out;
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
  t.core?.(g, o, (q, k) => c.at(at + (jag(o, at, q) + out * k) / A, q * r), s, r);
}

/** Wood's broken end: splinters of several lengths along the grain, the pale ones in front. */
export function splinters(g: G, o: Body, at: number, end: 1 | -1, s: Stuff, r: number): void {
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
export function band(g: G, o: Body, u0: number, u1: number, f0: number, f1: number, taper = false): void {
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
export const girth = (o: Body, u: number): number => { const e = 1 - (o.H / o.A) * (artOf(o.kind).soft ?? 0) - 0.02; return radius(o, clamp(u, -e, e)); };
/** A line round the thing from share `f0` to `f1` of its thickness, bulging `bow` pixels along it. */
export function ring(g: G, o: Body, u: number, f0: number, f1: number, bow: number): void {
  const c = o.curve;
  for (let i = 0; i <= 6; i++) {
    const f = lerp(f0, f1, i / 6);
    c.at(u + (bow * (1 - f * f)) / o.A, f * girth(o, u));
    if (i) g.lineTo(c.x, c.y); else g.moveTo(c.x, c.y);
  }
}

/** A stroke written on the thing's skin, from (u0, f0) to (u1, f1), bowed by `sag` shares of the thickness. */
export function mark(g: G, o: Body, u0: number, f0: number, u1: number, f1: number, sag = 0): void {
  const c = o.curve;
  const n = 5;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const u = lerp(u0, u1, t);
    c.at(u, (lerp(f0, f1, t) + sag * 4 * t * (1 - t)) * radius(o, clamp(u, -0.99, 0.99)));
    if (i) g.lineTo(c.x, c.y); else g.moveTo(c.x, c.y);
  }
}
export const within = (o: Body, u: number, room = 0): boolean => u > o.a + room && u < o.b - room;

/** A thing or a piece of one. `strain` only while it is whole; `sway` leans its leaves. */
export function drawThing(g: G, o: Body, strain: Readonly<Strain> | null, sway = 0): void {
  const t = artOf(o.kind);
  const s = t.s;
  if (o.brokenA) inside(g, o, o.a, -1, s);
  if (o.brokenB) inside(g, o, o.b, 1, s);
  t.back?.(g, o, s, sway);
  if (t.lip) { outline(g, o, 0, o.H * t.lip); g.fillStyle = s.deep; g.fill(); }
  outline(g, o);
  g.fillStyle = s.face;
  g.fill();
  g.save();
  g.clip();
  t.skin(g, o, s);
  if (o.lines.length > 1 && t.cracks !== 'tile') grooves(g, o, s);
  if (strain) skinCracks(g, o, strain, s);
  g.restore();
  t.front?.(g, o, s, sway);
  if (strain) opening(g, o, strain, s);
}

/** The lines a thing was made to give along: a groove with its lit lip. */
function grooves(g: G, o: Body, s: Stuff): void {
  g.lineCap = 'round';
  for (let pass = 0; pass < 2; pass++) {
    g.strokeStyle = pass ? s.deep : s.light; g.lineWidth = o.H * (pass ? 0.11 : 0.1); g.globalAlpha = pass ? 0.85 : 0.9;
    g.beginPath();
    for (const u of o.lines) if (within(o, u, 0.02)) mark(g, o, u + (pass ? 0 : (o.H * 0.09) / o.A), -1.05, u + (pass ? 0 : (o.H * 0.09) / o.A), 1.05);
    g.stroke();
  }
  g.globalAlpha = 1;
}

/* ---------------- cracks ---------------- */

/** Fine cracks in the skin, inside its outline: from the crease outwards as it bends, all over when it is hurried. */
function skinCracks(g: G, o: Body, k: Readonly<Strain>, s: Stuff): void {
  const { H, A, seed } = o;
  const kind = artOf(o.kind).cracks;
  const pale = kind === 'ice';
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
    if (k.crack > 0.02 && kind !== 'tile') for (let i = 0; i < 6; i++) {
      const grown = clamp01(k.crack * 1.7 - i * 0.17);
      if (grown <= 0) continue;
      const way = i % 2 ? 1 : -1;
      crackLine(k.crease + (way * H * (0.1 + i * 0.13)) / A, -k.dir, way, grown, 4, seed * 3 + i * 17);
    }
    if (k.crack > 0.02 && kind === 'tile') for (let i = 0; i < 4; i++) {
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
  const t = artOf(o.kind);
  const tile = t.cracks === 'tile';
  const woody = !!t.strands;
  const open = clamp01((k.crack - 0.22) / 0.78) * clamp01(Math.abs(k.bend) * 1.3 + 0.1);
  const up = -k.dir;
  if (open > 0) {
    const r = radius(o, k.crease);
    const wide = open * H * (t.mouth ?? 0.62);
    const deep = r * (1.02 - 2 * clamp01(open * (tile ? 0.92 : 0.76)));
    const mouth = (w: number, d: number) => {
      const n = 5;
      g.beginPath();
      for (let i = 0; i <= n; i++) { const m = i / n; const v = lerp(r * 1.03, d, m); c.at(k.crease + ((-w / 2) * (1 - m) + (noise(seed + i) - 0.5) * w * 0.34 * (m < 1 ? 1 : 0)) / A, up * v); if (i) g.lineTo(c.x, c.y); else g.moveTo(c.x, c.y); }
      for (let i = n; i >= 0; i--) { const m = i / n; const v = lerp(r * 1.03, d, m); c.at(k.crease + ((w / 2) * (1 - m) + (noise(seed + i + 9) - 0.5) * w * 0.34 * (m < 1 ? 1 : 0)) / A, up * v); g.lineTo(c.x, c.y); }
      g.closePath();
    };
    mouth(wide * 1.25 + H * 0.06, deep - H * 0.08); g.fillStyle = t.cracks === 'ice' ? s.shade : s.deep; g.fill();
    mouth(wide, deep + r * 0.1); g.fillStyle = tile ? s.inside : s.insideShade; g.fill();
    if (!tile) { mouth(wide * 0.55, deep + r * 0.45); g.fillStyle = s.inside; g.fill(); }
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
        const f = (i - 4) / 4;
        const long = H * (0.5 + 1.1 * noise(seed + i + 300)) * k.fray;
        c.at(k.crease + (f * H * 0.9) / A, up * r * 0.8); g.moveTo(c.x, c.y);
        const x0 = c.x; const y0 = c.y;
        c.at(k.crease + (f * H * 0.9 + f * long * 1.1) / A, up * (r * 0.9 + long));
        g.quadraticCurveTo(x0, (y0 + c.y) / 2, c.x + (pass ? 0 : 1), c.y);
      }
      g.stroke();
    }
  }
}
