import { TAU, noise } from '../../../kit/canvas';
import type { ThingKind } from '../../engine/types';
import { ARTS, band, mark, radius, stuff, within, type Body, type G, type Stuff } from '../brush';
import { FIBRES } from '../fibres';
import { HOMES, oval, six, type Hold } from '../homes';
import { flame, glow } from '../vessels';
import type { Palette, Tone } from '../palette';
import type { Layout } from '../layout';
import { PLACES } from '../scene';
import { VOICES } from '../../ui/sound';

/** Out of the wood: the dry twig, the birch's bark, the green twig and the willow switch. */

const CREANGA = stuff('c08c5c 94623a 744826 523018 f6d9a4 dcb273 fff0cf 523018', '94623a f6d9a4 744826 dcb273');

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
        g.fillStyle = CREANGA.shade; g.beginPath(); g.moveTo(-s * 0.2, 0); g.lineTo(-s * 0.12, -s * 0.5); g.lineTo(s * 0.13, -s * 0.56); g.lineTo(s * 0.2, 0); g.fill();
        g.fillStyle = CREANGA.inside; g.beginPath(); g.ellipse(0, -s * 0.53, s * 0.13, s * 0.06, -0.1, 0, TAU); g.fill();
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


/** Birch bark: white, with its dark slits, curling at its ends to show the tan side, a tuft of moss and a ladybird. */
function bark(g: G, o: Body, s: Stuff): void {
  const { H, A, seed, curve: c } = o;
  g.fillStyle = s.shade; g.beginPath(); band(g, o, -1, 1, 0.3, 1.2); g.fill();
  // its inner side shows along the lower edge, where the bark curls
  g.fillStyle = s.insideShade; g.beginPath(); band(g, o, -1, 1, 0.66, 1.3); g.fill();
  g.fillStyle = s.inside; g.beginPath(); band(g, o, -1, 1, 0.76, 0.94); g.fill();
  g.fillStyle = s.light; g.beginPath(); band(g, o, -0.96, -0.3, -0.78, -0.44, true); band(g, o, -0.22, 0.5, -0.76, -0.46, true); band(g, o, 0.56, 0.95, -0.78, -0.5, true); g.fill();
  // the slits go round the trunk: across the strip, tapering, with a grey breath round each
  for (let pass = 0; pass < 2; pass++) {
    g.fillStyle = pass ? s.mark : s.deep; g.globalAlpha = pass ? 0.92 : 0.5;
    g.beginPath();
    for (let i = 0; i < 21; i++) {
      const u = -0.9 + ((i + noise(seed + i) * 0.7) / 21) * 1.84;
      if (!within(o, u, 0.03)) continue;
      const f = noise(seed + i + 30) * 1.1 - 0.72; const long = 0.24 + noise(seed + i + 60) * 0.6; const wide = H * (0.05 + 0.08 * noise(seed + i + 90)) * (pass ? 1 : 2.1);
      const at = (k: number, side: number) => c.at(u + (side * wide) / A, (f + (k - 0.5) * long * (pass ? 1 : 1.25)) * H);
      at(0, 0); g.moveTo(c.x, c.y); at(0.5, 1); const x = c.x; const y = c.y; at(1, 0); g.quadraticCurveTo(x, y, c.x, c.y); at(0.5, -1); const x2 = c.x; const y2 = c.y; at(0, 0); g.quadraticCurveTo(x2, y2, c.x, c.y);
    }
    g.fill();
  }
  g.globalAlpha = 1;
  // thin skins of it that have peeled
  for (const [u, f, k] of [[-0.34, -0.1, 1], [0.5, 0.2, -1], [0.16, -0.5, 1]] as const) {
    if (!within(o, u, 0.1)) continue;
    g.fillStyle = s.inside; g.beginPath(); mark(g, o, u, f, u + (k * H * 0.8) / A, f + 0.05, -0.05); mark2(g, o, u + (k * H * 0.8) / A, f + 0.05, u, f + 0.34); g.closePath(); g.fill();
    g.strokeStyle = s.deep; g.lineWidth = Math.max(1, H * 0.05); g.lineCap = 'round'; g.beginPath(); mark(g, o, u, f + 0.34, u + (k * H * 0.8) / A, f + 0.05, 0.03); g.stroke();
  }
}
/** `mark` that goes on from where the path is. */
function mark2(g: G, o: Body, u0: number, f0: number, u1: number, f1: number): void {
  const c = o.curve;
  for (let i = 0; i <= 4; i++) { const u = u0 + ((u1 - u0) * i) / 4; c.at(u, (f0 + ((f1 - f0) * i) / 4) * o.H); g.lineTo(c.x, c.y); }
}
function barkFront(g: G, o: Body, s: Stuff, sway: number): void {
  const { H, curve: c, seed } = o;
  // both its ends have rolled up, the tan side in
  for (const [side, on] of [[-1, o.a < -0.99], [1, o.b > 0.99]] as const) {
    if (!on) continue;
    c.at(side * 0.965, 0); g.save(); g.translate(c.x, c.y); g.rotate(c.turn); g.scale(side, 1);
    const R = H * 1.02;
    g.translate(H * 0.1, -H * 0.12);
    g.fillStyle = s.shade; g.beginPath(); g.ellipse(0, H * 0.06, R * 0.8, R * 1.06, 0, 0, TAU); g.fill();
    g.fillStyle = s.face; g.beginPath(); g.ellipse(0, 0, R * 0.8, R * 1.04, 0, 0, TAU); g.fill();
    g.fillStyle = s.insideShade; g.beginPath(); g.ellipse(H * 0.03, 0, R * 0.64, R * 0.86, 0, 0, TAU); g.fill();
    g.fillStyle = s.inside; g.beginPath(); g.ellipse(H * 0.08, H * 0.05, R * 0.54, R * 0.74, 0, 0, TAU); g.fill();
    g.strokeStyle = s.insideShade; g.lineWidth = H * 0.12; g.lineCap = 'round'; g.beginPath();
    for (let i = 0; i <= 26; i++) { const t = i / 26; const a = -1.4 + t * 7.4; const r = (1 - t * 0.82) * 0.62; const x = Math.cos(a) * r * R * 0.8 + H * 0.05; const y = Math.sin(a) * r * R * 1.02; if (i) g.lineTo(x, y); else g.moveTo(x, y); }
    g.stroke();
    g.fillStyle = s.mark; g.globalAlpha = 0.85; g.beginPath(); g.ellipse(-R * 0.7, -R * 0.25, H * 0.05, H * 0.17, 0.2, 0, TAU); g.ellipse(-R * 0.66, R * 0.42, H * 0.045, H * 0.13, -0.3, 0, TAU); g.fill(); g.globalAlpha = 1;
    g.restore();
  }
  // moss, in cushions
  for (const [color, d, k] of [['#5a9a14', 0.05, 1], ['#8ccf2f', -0.03, 0.82]] as const) {
    g.fillStyle = color; g.beginPath();
    for (let i = 0; i < 6; i++) { const u = -0.7 + i * 0.05; if (!within(o, u, 0.01)) continue; c.at(u, -radius(o, u) + H * d); const r = H * (0.16 + 0.12 * noise(seed + i + 7)) * k; g.moveTo(c.x + r, c.y); g.arc(c.x, c.y, r, 0, TAU); }
    g.fill();
  }
  // a ladybird that would rather stay
  if (!within(o, 0.66, 0.05)) return;
  c.at(0.66, -radius(o, 0.66) - H * 0.1);
  g.save(); g.translate(c.x, c.y); g.rotate(c.turn);
  const r = H * 0.3;
  g.fillStyle = '#2b1d22'; g.beginPath(); g.arc(r * 0.95, r * 0.1, r * 0.42, 0, TAU); g.ellipse(-r * 0.5, r * 0.5, r * 0.12, r * 0.25, 0, 0, TAU); g.ellipse(r * 0.3, r * 0.5, r * 0.12, r * 0.25, 0, 0, TAU); g.fill();
  const lift = Math.min(0.5, Math.abs(sway));
  g.fillStyle = '#ff4b4b'; g.beginPath(); g.ellipse(-r * 0.1 * lift, -r * lift * 0.4, r, r * 0.76, -lift * 0.5, Math.PI, TAU); g.closePath(); g.fill();
  g.fillStyle = '#ff8a80'; g.beginPath(); g.ellipse(-r * 0.2, -r * 0.5 - r * lift * 0.4, r * 0.4, r * 0.13, -0.3, 0, TAU); g.fill();
  g.fillStyle = '#2b1d22'; g.beginPath(); for (const [x, y] of [[-0.55, -0.3], [0.05, -0.52], [0.5, -0.22], [-0.1, -0.14]] as const) { g.moveTo(r * x + r * 0.13, r * y); g.arc(r * x, r * y - r * lift * 0.4, r * 0.13, 0, TAU); } g.fill();
  g.restore();
}

const twig = { home: 'nest', tear: [1.5, 0, 4, true], out: 0, mouth: 0.85, strands: FIBRES, shard: 3, skin: wood } as const;
const knots = (u: number, l: readonly (readonly [number, number])[]) => l.reduce((n, [at, w]) => n + Math.exp(-(((u - at) * w) ** 2)), 0);
const end = (u: number, k: number) => { const d = 1 - Math.abs(u); return d < 0.02 ? k * (1 - d / 0.02) : 0; };
ARTS.creanga = {
  ...twig, thick: 0.125, turn: 0.72, hinge: [0.12, 0.6], home: 'fire', s: CREANGA,
  r: (u, seed) => (1 - 0.13 * (u + 1)) * (1 + 0.05 * Math.sin(u * 9 + seed)) + 0.2 * knots(u, [[-0.46, 15], [0.52, 17]]) - end(u, 0.12),
  back: (g, o, _s, sway) => leaves(g, o, sway, false), front: (g, o, s, sway) => { cutEnd(g, o, s); leaves(g, o, sway, true); },
};
ARTS.verde = {
  ...twig, thick: 0.11, turn: 0.95, hinge: [0.1, 0.52], s: stuff('c3dc6c 8fb13c 6d8f28 4c6a18 f3f7cc d3e08f fdffec 4c6a18', '8fb13c f3f7cc 6d8f28 d3e08f'),
  r: (u, seed) => (1 - 0.15 * (u + 1)) * (1 + 0.03 * Math.sin(u * 8 + seed)) + 0.16 * knots(u, [[-0.55, 18], [0.34, 18]]) - end(u, 0.2),
  back: (g, o, _s, sway) => leaves(g, o, sway, false), front: (g, o, s, sway) => { cutEnd(g, o, s); leaves(g, o, sway, true); },
};
ARTS.nuia = {
  ...twig, thick: 0.085, turn: 1.12, hinge: [0.04, 0.2], s: stuff('f0a878 cf7444 aa552b 7c3819 ffe6c2 eec18c fff5e2 7c3819', 'cf7444 ffe6c2 aa552b f0a878'),
  r: (u) => 1.05 - 0.27 * (u + 1) - end(u, 0.2),
  back: (g, o, _s, sway) => leaves(g, o, sway, false), front: (g, o, s, sway) => { cutEnd(g, o, s); leaves(g, o, sway, true); },
};
ARTS.scoarta = {
  ...twig, ink: '#5b4c42', thick: 0.19, past: [0.7, 0.7], turn: 0.55, hinge: [0.25, 0.7], home: 'fire', s: stuff('ffffff f1ece2 d2cabd 948a80 f7c58c d99a5c ffe2b8 4a4038', 'f1ece2 f7c58c d2cabd 4a4038'), shard: 2.2,
  r: (u, seed) => 0.94 + 0.04 * Math.sin(u * 5 + seed) + 0.03 * Math.sin(u * 23 + seed) - end(u, 0.1) - (Math.abs(u) > 0.94 ? (Math.abs(u) - 0.94) * 3 * noise(seed + (u > 0 ? 1 : 2)) : 0),
  skin: bark, front: barkFront,
};

/* ---------------- what holds them, and the place ---------------- */

const blaze = ({ n, won, bounce }: Readonly<Hold>): number => Math.min(1, n * 0.13) * (won ? 1.22 : 1) + bounce * 0.1;
/** The camp's fire: a ring of stones, the wood leaned together, and flames that grow with every piece. */
HOMES.fire = {
  shadow: 1.1, tall: 1.4, light: (g, u, p, h) => { if (h.n) glow(g, 0, -u * 0.5, u * (1 + blaze(h) * 1.5), p.flame[0], 0.9 * (h.still ? 1 : 1 + 0.08 * Math.sin(h.now / 110))); },
  rest: six([[-0.36, -0.42, -0.95, 1.05], [0.36, -0.42, 0.95, 1.05], [-0.14, -0.5, -1.3, 1.1], [0.16, -0.5, 1.28, 1.1], [-0.2, -0.24, 0.22, 1.05], [0.22, -0.22, -0.2, 1.05]]),
  draw(g, u, p, things, h) {
    const heat = blaze(h); const { n, now, still } = h;
    for (let i = 0; i < 6; i++) { const a = Math.PI + (i + 0.5) * (Math.PI / 6); stone(g, Math.cos(a) * u * 0.92, -u * 0.12 + Math.sin(a) * u * 0.16, u * 0.17, i, p.stone); }
    oval(g, 0, -u * 0.08, u * 0.78, u * 0.18, '#4a3a34'); oval(g, 0, -u * 0.08, u * 0.5, u * 0.1, n ? '#c2461a' : '#6d574c');
    if (n) { flame(g, -u * 0.3, -u * 0.1, u * (0.36 + 0.72 * heat), p, now, still, 1); flame(g, u * 0.32, -u * 0.1, u * (0.32 + 0.66 * heat), p, now, still, 2); }
    things();
    if (n) flame(g, 0, -u * 0.06, u * (0.42 + 0.95 * heat), p, now, still);
    for (let i = 0; i < 7; i++) stone(g, Math.cos((i + 0.5) * (Math.PI / 7)) * u * 0.94, -u * 0.08 + Math.sin((i + 0.5) * (Math.PI / 7)) * u * 0.16, u * (0.17 + 0.04 * noise(i + 3)), i + 9, p.stone);
    if (n && !still) { g.fillStyle = p.flame[1]; g.beginPath(); for (let i = 0; i < 4 + n; i++) { const t = (now / (1100 + noise(i) * 900) + noise(i + 20)) % 1; const x = (noise(i + 40) - 0.5) * u * 0.9 + Math.sin(t * 6 + i) * u * 0.12; const r = u * 0.028 * (1 - t); g.moveTo(x + r, 0); g.arc(x, -u * (0.5 + t * (1 + heat * 1.6)), r, 0, TAU); } g.fill(); }
  },
};
function stone(g: G, x: number, y: number, r: number, key: number, t: Tone): void {
  oval(g, x, y + r * 0.16, r * 1.08, r * 0.8, t.deep); oval(g, x, y, r * 1.05, r * 0.72, key % 3 ? t.face : t.shade); oval(g, x - r * 0.25, y - r * 0.26, r * 0.5, r * 0.22, t.light, -0.2);
}
/** No table: a clearing of trodden earth, where a fire may burn, with pebbles, fallen leaves and grass at its edges. */
export function earth(g: G, l: Layout, p: Palette, x0: number, x1: number, bottom: number): void {
  const { back, cx, half } = l; const s = Math.max(6, half * 0.045);
  const { light, face, shade, deep } = p.earth;
  const n = Math.ceil((x1 - x0) / (s * 2.4)) + 2;
  const edge = (y: number, up: number, color: string, key: number) => { g.fillStyle = color; g.beginPath(); for (let i = 0; i < n; i++) { const x = x0 + (i + noise(i + key) * 0.8) * s * 2.4; const h = s * (1 + noise(i * 3 + key) * 1.1) * up; for (const k of [-0.5, 0, 0.5]) { g.moveTo(x + (k - 0.2) * s, y); g.quadraticCurveTo(x + k * s, y - h * 0.6, x + k * s * 2.2, y - h * (k ? 0.8 : 1.1)); g.quadraticCurveTo(x + (k + 0.1) * s, y - h * 0.5, x + (k + 0.22) * s, y); } } g.fill(); };
  edge(back + 1, 1, p.party[4]!, 5);
  g.fillStyle = face; g.fillRect(x0, back, x1 - x0, bottom - back);
  // lit where the fire will be
  for (const [k, color] of [[1, light], [0.7, p.earth.light]] as const) { g.globalAlpha = 0.5; g.fillStyle = color; g.beginPath(); g.ellipse(cx, back + (l.front - back) * 0.6, half * 1.7 * k, (l.front - back) * 0.6 * k, 0, 0, TAU); g.fill(); }
  g.globalAlpha = 1; g.fillStyle = deep; g.fillRect(x0, back, x1 - x0, 3);
  for (let i = 0; i < n * 3; i++) {
    const x = x0 + noise(i * 3 + 1) * (x1 - x0); const y = back + 8 + noise(i * 3 + 2) ** 0.8 * (bottom - back - 8); const near = (y - back) / (bottom - back); const r = s * (0.14 + 0.3 * noise(i * 3)) * (0.6 + near);
    g.fillStyle = shade; g.beginPath(); g.ellipse(x, y + r * 0.3, r * 1.15, r * 0.7, 0, 0, TAU); g.fill();
    if (i % 4 === 0) { g.fillStyle = p.party[i % 8 ? 1 : 4]!; g.globalAlpha = 0.75; g.beginPath(); g.ellipse(x, y, r * 1.7, r * 0.8, i, 0, TAU); g.fill(); g.globalAlpha = 1; } else { g.fillStyle = i % 3 ? p.stone.light : light; g.beginPath(); g.ellipse(x, y, r, r * 0.62, 0, 0, TAU); g.fill(); }
  }
}

PLACES[2] = {
  hue: 'gold', ground: earth, bare: true,
  scenes: [
    { seed: 41, season: 'autumn', hour: 'dusk', mountains: true, props: [{ what: 'tent', side: 1, at: 0.75, tall: 1, back: true }, { what: 'pine', side: -1, at: 0.5, tall: 1.6, back: true }, { what: 'pine', side: 1, at: 1.9, tall: 1.4, back: true, wide: true }, { what: 'mushroom', side: -1, at: 1.5, tall: 0.45, back: true, wide: true }] },
    { seed: 44, season: 'autumn', hour: 'dusk', night: true, lake: true, props: [{ what: 'tent', side: -1, at: 0.75, tall: 1, back: true }, { what: 'pine', side: 1, at: 0.5, tall: 1.6, back: true }, { what: 'lantern', side: -1, at: 1.7, tall: 0.8, back: true, wide: true }, { what: 'pine', side: 1, at: 1.7, tall: 1.2, back: true, wide: true }] },
  ],
  // leaves that come down one at a time
  air(g, l, p, now, still) {
    for (let i = 0; i < 7; i++) {
      const t = (noise(i + 9) + (still ? 0 : now / (11000 + noise(i) * 6000))) % 1;
      const x = l.cx + (noise(i * 3 + 2) * 2 - 1) * l.w * 0.55 + (still ? 0 : Math.sin(now / 900 + i * 2) * l.half * 0.07);
      oval(g, x, t * l.back, l.half * 0.032, l.half * 0.016, p.party[i % 2 ? 4 : 1]!, (still ? i : now / 700 + i) % TAU);
    }
  },
};

/* ---------------- their voices ---------------- */

VOICES.creanga = { rise: 0.8, creak: [['crack', { pitch: 0.8, strong: 0.2, long: 0.03 }], ['creak', { hz: 380, to: 1.1, long: 0.03, gain: 0.5 }]], snap: [['crack', { pitch: 0.75, strong: 0.85 }], ['knock', { pitch: 0.9, strong: 0.6, delay: 0.006 }], ['crack', { pitch: 1.1, strong: 0.5, gain: 0.5, delay: 0.05 }], ['crack', { pitch: 0.95, strong: 0.4, gain: 0.45, delay: 0.1 }]] };
VOICES.scoarta = { rise: 0.6, creak: [['creak', { hz: 520, to: 1.15, long: 0.05 }]], snap: [['creak', { hz: 560, to: 1.8, long: 0.16, strong: 0.9, gain: 1.6 }], ['rustle', { hz: 1500, long: 0.16, strong: 0.9, gain: 1.6 }], ['crack', { pitch: 0.8, strong: 0.5, gain: 0.6, delay: 0.13 }]] };
// (three twigs in one place: the dry one cracks, the green one tears wetly, fibre by fibre, the switch whips up and then gives)
VOICES.verde = { rise: 0.4, creak: [['creak', { hz: 430, to: 0.9, long: 0.04 }], ['drop', { pitch: 0.6, strong: 0.1, gain: 0.25, long: 0.03 }]], snap: [['creak', { hz: 640, to: 0.6, long: 0.24, strong: 0.8, gain: 1.6 }], ['crunch', { pitch: 0.65, strong: 0.5, gain: 0.8 }], ['crack', { pitch: 0.65, strong: 0.4, gain: 0.5, delay: 0.1 }], ['crack', { pitch: 0.6, strong: 0.3, gain: 0.4, delay: 0.2 }]] };
VOICES.nuia = { rise: 0.8, creak: [['creak', { hz: 460, to: 1.3, long: 0.05 }]], snap: [['whoosh', { hz: 700, to: 1.7, long: 0.06, gain: 1.2 }], ['clap', { pitch: 0.9, strong: 0.5, delay: 0.04 }], ['crack', { pitch: 0.9, strong: 0.6, gain: 0.8, delay: 0.045 }]] };
