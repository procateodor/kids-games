import { TAU, clamp01, noise } from '../../../kit/canvas';
import { ARTS, band, girth, mark, radius, ring, stuff, within, type Body, type G, type Stuff } from '../brush';
import { FIBRES } from '../fibres';
import { HOMES, oval, six } from '../homes';
import { PLACES } from '../scene';
import { butterfly } from './meadow';
import { VOICES } from '../../ui/sound';

/** Out of the garden: the pea pod, the carrot and the celery. */

const PEAS = [-0.66, -0.44, -0.22, 0.02, 0.25, 0.47, 0.67] as const;
const swell = (u: number): number => PEAS.reduce((n, at) => n + Math.exp(-(((u - at) * 13) ** 2)), 0);

function pod(g: G, o: Body, s: Stuff): void {
  const { H, curve: c } = o;
  g.fillStyle = s.shade; g.beginPath(); band(g, o, -1, 1, 0.34, 1.2); g.fill();
  g.fillStyle = s.deep; g.beginPath(); band(g, o, -1, 1, 0.8, 1.2); g.fill();
  // the peas round it from inside: a shade under each, its bulge, its gleam
  for (let pass = 0; pass < 3; pass++) {
    g.fillStyle = pass === 0 ? s.shade : pass === 1 ? s.light : s.insideLight; g.globalAlpha = pass === 0 ? 0.8 : pass === 1 ? 0.85 : 0.75;
    g.beginPath();
    for (const u of PEAS) {
      if (!within(o, u, 0.03)) continue;
      const r = radius(o, u) * (pass === 0 ? 0.74 : pass === 1 ? 0.62 : 0.2);
      c.at(u, pass === 0 ? r * 0.16 : pass === 1 ? -r * 0.12 : -radius(o, u) * 0.36);
      const x = c.x - (pass === 2 ? H * 0.16 : 0);
      g.moveTo(x + r, c.y); g.ellipse(x, c.y, r, r * (pass === 2 ? 0.6 : 0.92), c.turn, 0, TAU);
    }
    g.fill();
  }
  g.globalAlpha = 1;
  // the seam, along which it opens
  g.strokeStyle = s.deep; g.lineWidth = Math.max(1.2, H * 0.08); g.globalAlpha = 0.6; g.beginPath(); mark(g, o, -0.95, 0.72, 0.95, 0.72, 0); g.stroke(); g.globalAlpha = 1;
}
/** The little cap and stalk it hung by, and its curled tip. */
function podEnds(g: G, o: Body, s: Stuff): void {
  const { H, curve: c } = o;
  g.lineCap = 'round'; g.lineJoin = 'round';
  if (o.b > 0.99) { c.at(0.985, 0); g.save(); g.translate(c.x, c.y); g.rotate(c.turn); g.strokeStyle = s.deep; g.lineWidth = H * 0.16; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(H * 0.6, 0, H * 0.72, -H * 0.5); g.stroke(); g.restore(); }
  if (o.a > -0.99) return;
  c.at(-0.97, 0); g.save(); g.translate(c.x, c.y); g.rotate(c.turn);
  g.strokeStyle = s.deep; g.lineWidth = H * 0.24; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-H * 0.6, 0, -H * 0.85, -H * 0.6); g.stroke();
  g.strokeStyle = s.light; g.lineWidth = H * 0.08; g.beginPath(); g.moveTo(-H * 0.2, -H * 0.05); g.quadraticCurveTo(-H * 0.6, -H * 0.06, -H * 0.82, -H * 0.56); g.stroke();
  g.fillStyle = s.deep; g.beginPath();
  for (const a of [-0.75, -0.25, 0.25, 0.75]) { g.moveTo(0, 0); g.quadraticCurveTo(H * 0.4, a * H * 1.5, H * 1.05, a * H * 1.02); g.quadraticCurveTo(H * 0.4, a * H * 0.4, 0, 0); }
  g.fill(); g.restore();
}

function carrot(g: G, o: Body, s: Stuff): void {
  const { H, seed } = o;
  g.fillStyle = s.shade; g.beginPath(); band(g, o, -1, 1, 0.3, 1.2); g.fill();
  g.fillStyle = s.deep; g.beginPath(); band(g, o, -1, 1, 0.76, 1.2); g.fill();
  g.fillStyle = s.light; g.beginPath(); band(g, o, -0.92, -0.36, -0.74, -0.36, true); band(g, o, -0.26, 0.3, -0.74, -0.38, true); band(g, o, 0.38, 0.86, -0.72, -0.36, true); g.fill();
  // it grew in rings: short furrows round it, each with a lit lip
  g.lineCap = 'round';
  for (let pass = 0; pass < 2; pass++) {
    g.strokeStyle = pass ? s.deep : s.light; g.globalAlpha = pass ? 0.75 : 0.9; g.lineWidth = Math.max(1.1, H * 0.065);
    g.beginPath();
    for (let i = 0; i < 17; i++) {
      const u = -0.9 + ((i + noise(seed + i) * 0.6) / 17) * 1.84 + (pass ? 0 : (H * 0.07) / o.A);
      if (!within(o, u, 0.02)) continue;
      const up = i % 3 !== 1; const long = 0.35 + 0.5 * noise(seed + i + 20);
      ring(g, o, u, up ? -1 : 1, up ? -1 + long : 1 - long, girth(o, u) * 0.16);
    }
    g.stroke();
  }
  g.globalAlpha = 1;
  g.fillStyle = s.insideLight; g.globalAlpha = 0.7; g.beginPath(); band(g, o, -0.84, -0.5, -0.7, -0.56, true); band(g, o, -0.2, 0.02, -0.68, -0.56, true); g.fill(); g.globalAlpha = 1;
}
/** The carrot's feathery top. */
function greens(g: G, o: Body, sway: number, front: boolean): void {
  if (o.a > -0.99) return;
  const { H } = o; const c = o.curve.at(-0.985, 0);
  g.save(); g.translate(c.x, c.y); g.rotate(c.turn);
  for (const [a, long, near] of [[0.62, 1.7, 0], [-0.62, 1.9, 0], [0.34, 2.2, 1], [-0.3, 2.35, 1], [0.02, 2.5, 1]] as const) {
    if (!!near !== front) continue;
    g.save(); g.rotate(a + sway * 0.9 * (1 + long * 0.1));
    g.strokeStyle = near ? '#6fae1f' : '#4d8a12'; g.lineWidth = H * 0.13; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-H * long * 0.5, -H * 0.1, -H * long, 0); g.stroke();
    g.fillStyle = near ? '#7fc22b' : '#5a9a14'; g.beginPath();
    for (let i = 0; i < 5; i++) for (const k of [-1, 1]) { const x = -H * long * (0.36 + i * 0.15); const r = H * (0.36 - i * 0.045); g.moveTo(x + r, k * r * 0.7); g.ellipse(x, k * r * 0.72, r, r * 0.46, k * 0.75, 0, TAU); }
    g.fill();
    if (near) { g.fillStyle = '#a8de52'; g.beginPath(); for (let i = 0; i < 5; i++) { const x = -H * long * (0.36 + i * 0.15); const r = H * (0.17 - i * 0.02); g.moveTo(x + r, -r); g.ellipse(x - r * 0.4, -r * 1.7, r, r * 0.4, -0.75, 0, TAU); } g.fill(); }
    g.restore();
  }
  g.restore();
}

function celery(g: G, o: Body, s: Stuff): void {
  const { H } = o;
  g.fillStyle = s.shade; g.beginPath(); band(g, o, -1, 1, 0.42, 1.2); g.fill();
  g.fillStyle = s.light; g.beginPath(); band(g, o, -1, 1, -0.86, -0.3); g.fill();
  // paler towards its foot
  for (let i = 0; i < 12; i++) { g.fillStyle = s.inside; g.globalAlpha = 0.09; g.beginPath(); band(g, o, -1.02, -0.9 + i * 0.045, -1.1, 1.1); g.fill(); }
  g.globalAlpha = 1;
  // its strings: a groove and a ridge, from foot to leaf
  g.lineCap = 'round';
  for (const [f, w] of [[-0.62, 0.7], [-0.3, 1], [0.04, 1.1], [0.38, 1], [0.7, 0.7]] as const) {
    g.strokeStyle = s.deep; g.globalAlpha = 0.6; g.lineWidth = Math.max(1, H * 0.085 * w); g.beginPath(); line(g, o, f); g.stroke();
    g.strokeStyle = s.insideLight; g.globalAlpha = 0.6; g.lineWidth = Math.max(1, H * 0.07 * w); g.beginPath(); line(g, o, f - 0.13); g.stroke();
  }
  g.globalAlpha = 1;
}
function line(g: G, o: Body, f: number): void {
  for (let i = 0; i <= 20; i++) { const u = Math.max(o.a, -0.98) + (i / 20) * (Math.min(o.b, 0.98) - Math.max(o.a, -0.98)); const c = o.curve.at(u, f * radius(o, u)); if (i) g.lineTo(c.x, c.y); else g.moveTo(c.x, c.y); }
}
const TOOTH: readonly (readonly [number, number])[] = [[0.12, 0.2], [0.34, 0.24], [0.36, 0.4], [0.62, 0.32], [0.7, 0.42], [0.86, 0.2], [1.12, 0]];
/** The celery's leaves at its thin end, and the scooped foot of the stalk. */
function celeryEnds(g: G, o: Body, s: Stuff, sway: number, front: boolean): void {
  const { H, curve: c } = o;
  if (front && o.a < -0.99) { c.at(-0.985, 0); const r = radius(o, -0.98); g.fillStyle = s.insideShade; g.beginPath(); g.ellipse(c.x, c.y, r * 0.34, r * 0.96, c.turn, 0, TAU); g.fill(); g.fillStyle = s.inside; g.beginPath(); g.ellipse(c.x - r * 0.06, c.y - r * 0.12, r * 0.22, r * 0.66, c.turn, 0, TAU); g.fill(); }
  if (o.b < 0.99) return;
  c.at(0.96, 0); g.save(); g.translate(c.x, c.y); g.rotate(c.turn);
  for (const [a, long, near] of [[-0.85, 1.5, 0], [0.8, 1.5, 0], [-0.35, 2, 1], [0.4, 1.8, 1], [0.02, 2.3, 1]] as const) {
    if (!!near !== front) continue;
    g.save(); g.rotate(a + sway * 0.8);
    g.strokeStyle = s.face; g.lineWidth = H * 0.2; g.lineCap = 'round'; g.beginPath(); g.moveTo(-H * 0.2, 0); g.lineTo(H * long * 0.5, 0); g.stroke();
    // a leaf of three toothed fingers, a dark back and a light face, with its veins
    for (const [k, color] of [[1.16, near ? '#4d8f10' : '#3a730b'], [0.92, near ? '#7cc628' : '#58a013']] as const) {
      g.fillStyle = color; g.beginPath();
      for (const [turn, size] of [[-0.85, 0.8], [0.85, 0.8], [0, 1.12]] as const) {
        const q = H * 0.95 * size * k; const c0 = Math.cos(turn); const s0 = Math.sin(turn); const x0 = H * (long * 0.5 - (k - 1) * 0.5);
        const to = (x: number, y: number) => g.lineTo(x0 + (x * c0 - y * s0) * q, (x * s0 + y * c0) * q);
        g.moveTo(x0, 0); for (const [x, y] of TOOTH) to(x, y); for (let i = TOOTH.length - 2; i >= 0; i--) to(TOOTH[i]![0], -TOOTH[i]![1]);
        g.closePath();
      }
      g.fill();
    }
    g.strokeStyle = near ? '#c3ec7a' : '#7cc628'; g.lineWidth = Math.max(1, H * 0.06); g.beginPath();
    for (const [turn, size] of [[-0.85, 0.8], [0.85, 0.8], [0, 1.12]] as const) { const x0 = H * long * 0.5; g.moveTo(x0, 0); g.lineTo(x0 + Math.cos(turn) * H * 0.8 * size, Math.sin(turn) * H * 0.8 * size); }
    g.stroke();
    g.restore();
  }
  g.restore();
}

ARTS.pastaie = {
  thick: 0.17, past: [0.8, 0.6], turn: 0.62, hinge: [0.16, 0.66], home: 'bowl', s: stuff('b5e35a 7cc428 5a9c16 3f760c e9fbb9 bfe37f f8ffe2 3f760c', '8bd133 b5e35a'), shard: 1.4, round: 0.55,
  r: (u) => 0.82 * Math.max(0.04, 1 - Math.abs(u) ** 3.4) + 0.16 * swell(u), tear: [0.4, 0.05, 4], out: 0.3, mouth: 0.9, skin: pod, front: podEnds,
  // a pea looks out of each broken end
  core: (g, o, place, s, r) => { const c = place(0.02, 0.5); const q = r * 0.72; g.fillStyle = s.shade; g.beginPath(); g.arc(c.x, c.y, q, 0, TAU); g.fill(); g.fillStyle = '#8bd133'; g.beginPath(); g.arc(c.x, c.y - q * 0.08, q * 0.9, 0, TAU); g.fill(); g.fillStyle = s.insideLight; g.beginPath(); g.ellipse(c.x - q * 0.3, c.y - q * 0.42, q * 0.28, q * 0.18, -0.5, 0, TAU); g.fill(); },
};
ARTS.morcov = {
  thick: 0.2, past: [2.3, 0], turn: 0.46, hinge: [0.2, 0.8], home: 'crate', s: stuff('ffb765 ff8a1f e36c08 b04c00 ffb04d f58a1c ffd08a b04c00', 'ff8a1f ffb04d e36c08 ffd08a'), shard: 1.2,
  r: (u, seed) => { const t = (u + 1) / 2; return (1.04 - 0.78 * t ** 1.35) * (1 + 0.03 * Math.sin(u * 19 + seed) + 0.025 * Math.sin(u * 8)) * (u < 0 ? 1 : 1 - clamp01((u - 0.96) / 0.04) * 0.5); },
  soft: 0.42, tear: [0.34, 0.12, 5], out: 0.34, skin: carrot,
  back: (g, o, _s, sway) => greens(g, o, sway, false), front: (g, o, _s, sway) => greens(g, o, sway, true),
  // the pale heart, with its rays
  core: (g, o, place, s, r) => { const c = place(0, 0.34); g.fillStyle = s.insideLight; g.beginPath(); g.ellipse(c.x, c.y, r * 0.2, r * 0.42, c.turn, 0, TAU); g.fill(); g.strokeStyle = s.insideLight; g.lineWidth = Math.max(1, o.H * 0.05); g.lineCap = 'round'; g.beginPath(); for (const q of [-0.72, -0.5, 0.5, 0.72]) { const a = place(q, 0.1); g.moveTo(a.x, a.y); const b = place(q * 0.94, 0.5); g.lineTo(b.x, b.y); } g.stroke(); },
};
ARTS.telina = {
  thick: 0.165, past: [0, 2.2], turn: 0.7, hinge: [0.12, 0.6], home: 'crate', s: stuff('d6ee8c a9d44a 84b32c 5c8a18 f3fbd0 cfe695 ffffff 5c8a18', 'a9d44a f3fbd0 84b32c d6ee8c'), shard: 2,
  r: (u) => 1.02 - 0.2 * (u + 1) + 0.12 * Math.exp(-(((u + 1) * 5) ** 2)), tear: [0.5, 0.2, 5, true], out: 0.3, mouth: 0.8, strands: FIBRES, skin: celery,
  back: (g, o, s, sway) => celeryEnds(g, o, s, sway, false), front: (g, o, s, sway) => celeryEnds(g, o, s, sway, true),
  // its strings hang out of the break
  core: (g, o, place, s, r) => { g.strokeStyle = s.light; g.lineWidth = Math.max(1.2, o.H * 0.08); g.lineCap = 'round'; g.beginPath(); for (let i = 0; i < 5; i++) { const q = -0.7 + i * 0.35; const a = place(q, 0); const x = a.x; const y = a.y; const b = place(q * 1.05, 1.2 + 2.4 * noise(o.seed + i)); g.moveTo(x, y); g.quadraticCurveTo(b.x, y, b.x, b.y + r * 0.24); } g.stroke(); },
};

/* ---------------- what holds them, and the place ---------------- */

/** A glazed bowl with a band of dots: the pods lie across it, and the peas that fell out fill it. */
HOMES.bowl = {
  shadow: 0.82, rest: six([[-0.42, -0.66, -0.5, 0.8], [0.44, -0.66, 0.5, 0.8], [0.02, -0.76, -0.12, 0.8], [-0.22, -0.8, 0.3, 0.8], [0.26, -0.8, -0.3, 0.8], [0, -0.92, 0.08, 0.8]]),
  draw(g, u, p, things, { n }) {
    oval(g, 0, -u * 0.56, u * 0.82, u * 0.2, p.sky.deep); oval(g, 0, -u * 0.54, u * 0.75, u * 0.16, p.sky.shade);
    const many = Math.min(22, 3 + n * 4);
    for (let i = 0; i < many; i++) { const a = i * 2.4; const d = Math.sqrt((i + 0.5) / 22); const x = Math.cos(a) * d * 0.6 * u; const y = -u * (0.54 + Math.min(0.12, n * 0.02)) + Math.sin(a) * d * 0.13 * u; oval(g, x, y + u * 0.015, u * 0.09, u * 0.09, '#5a9c16'); oval(g, x, y, u * 0.085, u * 0.085, '#8bd133'); oval(g, x - u * 0.03, y - u * 0.035, u * 0.028, u * 0.02, '#e9fbb9'); }
    things();
    g.fillStyle = p.sky.face; g.beginPath(); g.ellipse(0, -u * 0.55, u * 0.82, u * 0.2, 0, Math.PI, 0, true); g.quadraticCurveTo(u * 0.74, -u * 0.04, u * 0.34, 0); g.lineTo(-u * 0.34, 0); g.quadraticCurveTo(-u * 0.74, -u * 0.04, -u * 0.82, -u * 0.55); g.fill();
    g.fillStyle = p.sky.light; g.beginPath(); g.ellipse(0, -u * 0.55, u * 0.82, u * 0.2, 0, Math.PI, 0, true); g.lineTo(u * 0.8, -u * 0.49); g.ellipse(0, -u * 0.49, u * 0.8, u * 0.2, 0, 0, Math.PI); g.closePath(); g.fill();
    g.fillStyle = p.plate.light; g.beginPath(); for (let i = -3; i <= 3; i++) { const x = i * u * 0.19; const y = -u * (0.19 - Math.abs(i) * 0.022); g.moveTo(x + u * 0.045, y); g.arc(x, y, u * 0.045, 0, TAU); } g.fill();
    g.fillStyle = p.sky.shade; g.beginPath(); g.moveTo(-u * 0.34, 0); g.quadraticCurveTo(0, u * 0.05, u * 0.34, 0); g.lineTo(u * 0.4, -u * 0.05); g.quadraticCurveTo(0, u * 0.01, -u * 0.4, -u * 0.05); g.fill();
  },
};
/** The garden's crate, the roots and stalks stood in it. */
HOMES.crate = {
  shadow: 1, stand: true,
  rest: six([[-0.58, -0.66, -1.72, 0.88], [0.58, -0.66, -1.42, 0.88], [-0.2, -0.7, -1.62, 0.88], [0.2, -0.7, -1.5, 0.88], [-0.4, -0.6, -1.5, 0.88], [0.4, -0.6, -1.66, 0.88]]),
  draw(g, u, p, things) {
    const w = p.wood;
    g.fillStyle = w.deep; g.fillRect(-u * 0.92, -u * 0.62, u * 1.84, u * 0.6);
    things();
    for (const [y, tone] of [[-0.54, w.face], [-0.27, w.light]] as const) {
      g.fillStyle = w.deep; g.beginPath(); g.roundRect(-u * 0.98, y * u, u * 1.96, u * 0.26, u * 0.04); g.fill();
      g.fillStyle = tone; g.beginPath(); g.roundRect(-u * 0.98, y * u - u * 0.02, u * 1.96, u * 0.24, u * 0.04); g.fill();
      g.fillStyle = w.shade; g.globalAlpha = 0.6; g.beginPath(); for (const [x, l] of [[-0.55, 0.26], [0.1, 0.34], [0.62, 0.2]] as const) { g.moveTo((x + l) * u, (y + 0.1) * u); g.ellipse(x * u, (y + 0.1) * u, l * u, u * 0.012, 0, 0, TAU); } g.fill(); g.globalAlpha = 1;
    }
    for (const x of [-0.86, 0.86]) { g.fillStyle = w.shade; g.beginPath(); g.roundRect((x - 0.09) * u, -u * 0.64, u * 0.18, u * 0.66, u * 0.04); g.fill(); for (const y of [-0.42, -0.15]) oval(g, x * u, y * u, u * 0.03, u * 0.03, w.deep); }
    // a painted carrot on its side
    g.fillStyle = '#ff8a1f'; g.beginPath(); g.moveTo(-u * 0.12, -u * 0.36); g.quadraticCurveTo(u * 0.1, -u * 0.4, u * 0.24, -u * 0.27); g.quadraticCurveTo(u * 0.04, -u * 0.2, -u * 0.12, -u * 0.24); g.quadraticCurveTo(-u * 0.18, -u * 0.3, -u * 0.12, -u * 0.36); g.fill();
    oval(g, -u * 0.2, -u * 0.35, u * 0.09, u * 0.035, '#5a9a14', 0.5); oval(g, -u * 0.21, -u * 0.27, u * 0.09, u * 0.035, '#7fc22b', -0.3);
  },
};
PLACES[3] = {
  hue: 'green', cover: (g, { c, strips }) => { g.fillStyle = c.check; strips(3, 1.4); g.fillStyle = c.deep; strips(3, 0.36); },
  scenes: [
    { seed: 21, season: 'spring', hour: 'day', props: [{ what: 'apple', side: -1, at: 0.55, tall: 1.4, back: true }, { what: 'barn', side: 1, at: 0.8, tall: 1.15, back: true }, { what: 'sunflowers', side: -1, at: 1.6, tall: 0.8, back: true, wide: true }, { what: 'fence', side: 1, at: 1.95, tall: 0.5, back: true, wide: true }] },
    { seed: 27, season: 'spring', hour: 'warm', lake: true, props: [{ what: 'hive', side: 1, at: 0.6, tall: 0.8, back: true }, { what: 'apple', side: -1, at: 0.6, tall: 1.5, back: true }, { what: 'well', side: 1, at: 1.6, tall: 0.9, back: true, wide: true }, { what: 'bush', side: -1, at: 1.7, tall: 0.6, back: true, wide: true }] },
  ],
  air: (g, l, p, now, still) => { butterfly(g, l, now, still, p.party[4]!, 0); butterfly(g, l, now, still, p.party[3]!, 1); },
};

/* ---------------- their voices ---------------- */

VOICES.pastaie = { rise: 0.5, creak: [['cloth', { hz: 700, long: 0.025, gain: 0.7 }], ['squeak', { hz: 560, to: 1.12, delay: 0.004, long: 0.03, gain: 0.7 }]], snap: [['pop', { pitch: 0.85, strong: 0.8 }], ['crunch', { pitch: 0.8, strong: 0.2, gain: 0.4 }], ['pop', { pitch: 1.35, strong: 0.3, gain: 0.5, delay: 0.08, long: 0.07 }], ['pop', { pitch: 1.5, strong: 0.3, gain: 0.42, delay: 0.15, long: 0.07 }], ['pop', { pitch: 1.7, strong: 0.3, gain: 0.34, delay: 0.22, long: 0.07 }]] };
VOICES.morcov = { rise: 0.5, creak: [['pop', { pitch: 0.9, strong: 0.1, long: 0.03 }], ['crack', { pitch: 0.8, strong: 0.1, gain: 0.4, long: 0.02 }]], snap: [['crunch', { pitch: 0.75, strong: 1 }], ['knock', { pitch: 0.95, strong: 0.55, delay: 0.004 }], ['pop', { pitch: 0.75, strong: 0.5, gain: 0.5 }]] };
VOICES.telina = { rise: 0.5, creak: [['crack', { pitch: 0.95, strong: 0.1, long: 0.02 }], ['crack', { pitch: 1, strong: 0.1, gain: 0.7, long: 0.02, delay: 0.03 }]], snap: [['crunch', { pitch: 0.95, strong: 0.7 }], ['crunch', { pitch: 1.1, strong: 0.4, gain: 0.6, delay: 0.07 }], ['creak', { hz: 800, to: 0.8, long: 0.1, gain: 0.7, delay: 0.09 }], ['crack', { pitch: 0.9, strong: 0.2, gain: 0.3, delay: 0.17 }]] };
