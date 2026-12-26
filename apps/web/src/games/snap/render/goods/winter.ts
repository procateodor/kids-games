import { TAU, noise, clamp01 } from '../../../kit/canvas';
import { ARTS, band, mark, outline, radius, ring, stuff, within, type Art, type Body, type G, type Strain, type Stuff } from '../brush';
import { HOMES, oval, six, type Hold } from '../homes';
import { flame, glow, vessel } from '../vessels';
import { PLACES } from '../scene';
import { VOICES } from '../../ui/sound';

/** In the snow: the icicle, the pond's thin ice, the candy cane and the gingerbread. */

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


/** A plate of thin ice: see-through, with frost ferns growing from its edges and an autumn leaf that froze in it. */
function plate(g: G, o: Body, s: Stuff): void {
  const { H, A, seed, curve: c } = o;
  g.fillStyle = s.light; g.globalAlpha = 0.5; g.beginPath(); band(g, o, -1, 1, -1.1, 0.05); g.fill(); g.globalAlpha = 1;
  if (within(o, -0.46, 0.12)) {
    c.at(-0.46, H * 0.02); g.save(); g.translate(c.x, c.y); g.rotate(c.turn - 0.5); const q = H * 0.62;
    for (const [k, color] of [[1.06, 'rgb(58 147 200 / 0.35)'], [1, '#f0a24a'], [0.62, '#ffc274']] as const) {
      g.fillStyle = color; g.beginPath(); g.moveTo(-q * k, 0);
      for (const [x, y, x2, y2] of [[-0.5, -0.62, 0, -0.5], [0.4, -0.62, 1, 0], [0.4, 0.62, 0, 0.5], [-0.5, 0.62, -1, 0]] as const) g.quadraticCurveTo(x * q * k, y * q * k * 1.1, x2 * q * k, y2 * q * k);
      g.fill();
    }
    g.strokeStyle = '#c97a1e'; g.lineWidth = q * 0.07; g.lineCap = 'round'; g.beginPath(); g.moveTo(-q * 1.25, 0); g.lineTo(q * 0.8, 0); for (const x of [-0.4, 0, 0.4]) for (const k of [-1, 1]) { g.moveTo(x * q, 0); g.lineTo((x + 0.26) * q, k * q * 0.3); } g.stroke();
    // the ice over it
    g.fillStyle = 'rgb(214 242 252 / 0.2)'; g.fillRect(-q * 1.5, -q, q * 3, q * 2);
    g.restore();
  }
  // frost ferns
  g.strokeStyle = '#ffffff'; g.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const u = -0.92 + i * 0.23; const up = i % 2 ? 1 : -1; const long = 0.7 + 0.5 * noise(seed + i);
    if (!within(o, u, 0.04)) continue;
    g.globalAlpha = 0.85; g.lineWidth = Math.max(1, H * 0.04);
    g.beginPath(); mark(g, o, u, up, u + (H * 0.34) / A, up * (1 - long), 0);
    for (let k = 1; k < 5; k++) { const t = k / 5; const f = up * (1 - long * t); const w = ((1 - t * 0.75) * H * 0.34) / A; const at = u + (H * 0.34 * t) / A; mark(g, o, at, f, at + w, f + up * 0.2 * (1 - t), 0); mark(g, o, at, f, at - w * 0.8, f + up * 0.24 * (1 - t), 0); }
    g.stroke();
  }
  // two gleams that slide over it as it turns
  g.fillStyle = '#ffffff'; g.globalAlpha = 0.42; g.beginPath();
  for (const [at, w] of [[-0.12, 0.09], [0.03, 0.03], [0.62, 0.07]] as const) {
    c.at(at, 0); const slide = c.turn * 0.4; const lean = (H * 0.6) / A;
    c.at(at + slide + lean, -H * 1.02); g.moveTo(c.x, c.y); c.at(at + slide + lean + w, -H * 1.02); g.lineTo(c.x, c.y); c.at(at + slide - lean + w, H * 1.02); g.lineTo(c.x, c.y); c.at(at + slide - lean, H * 1.02); g.lineTo(c.x, c.y); g.closePath();
  }
  g.fill(); g.globalAlpha = 1;
  g.strokeStyle = s.insideLight; g.lineWidth = H * 0.12; g.globalAlpha = 0.9; outline(g, o); g.stroke(); g.globalAlpha = 1;
}

/** The cane: white sugar with red ribbons wound round it, and its hook. */
function cane(g: G, o: Body, s: Stuff): void {
  const { H, A, curve: c } = o;
  g.fillStyle = s.shade; g.beginPath(); band(g, o, -1, 1, 0.36, 1.2); g.fill();
  const lean = (H * 0.85) / A;
  for (const [w, color, off] of [[0.62, '#ff4b5c', 0], [0.12, '#3fbf6a', 0.92]] as const) {
    g.fillStyle = color; g.beginPath();
    for (let u = -1.1; u < 1.1; u += (H * 2.1) / A) {
      const at = u + (off * H) / A; const wide = (w * H) / A;
      c.at(at - lean, H * 1.05); g.moveTo(c.x, c.y);
      c.at(at + lean * 0.12, 0); const x = c.x; const y = c.y; c.at(at + lean, -H * 1.05); g.quadraticCurveTo(x, y, c.x, c.y);
      c.at(at + lean + wide, -H * 1.05); g.lineTo(c.x, c.y);
      c.at(at + lean * 0.12 + wide, 0); const x2 = c.x; const y2 = c.y; c.at(at - lean + wide, H * 1.05); g.quadraticCurveTo(x2, y2, c.x, c.y);
      g.closePath();
    }
    g.fill();
  }
  g.fillStyle = s.deep; g.globalAlpha = 0.22; g.beginPath(); band(g, o, -1, 1, 0.5, 1.2); g.fill();
  g.fillStyle = '#ffffff'; g.globalAlpha = 0.8; g.beginPath(); band(g, o, -0.7, 0.2, -0.66, -0.4, true); band(g, o, 0.28, 0.9, -0.64, -0.42, true); g.fill(); g.globalAlpha = 1;
}
function hook(g: G, o: Body, s: Stuff): void {
  if (o.a > (ARTS.baston!.from ?? -1) + 0.01) return;
  const { H, A } = o; const c = o.curve.at(o.a + (H * 0.12) / A, 0);
  const R = A * 0.18;
  g.save(); g.translate(c.x, c.y); g.rotate(c.turn); g.translate(0, -R);
  // from the foot of the bow (straight down) round to its tip
  const arc = (from: number, to: number, r = R) => { g.beginPath(); g.arc(0, 0, r, Math.PI / 2 + from, Math.PI / 2 + to); };
  const all = 3.5;
  g.lineCap = 'round'; g.strokeStyle = s.shade; g.lineWidth = H * 2; arc(0, all); g.stroke();
  g.strokeStyle = s.face; g.lineWidth = H * 1.72; g.save(); g.translate(-H * 0.05, -H * 0.12); arc(0.02, all); g.stroke(); g.restore();
  g.lineCap = 'butt';
  for (const [w, color, off] of [[0.62, '#ff4b5c', 0], [0.12, '#3fbf6a', 0.92]] as const) {
    g.fillStyle = color; g.beginPath();
    for (let a = 0.12; a < all; a += (H * 2.1) / R) {
      const q = Math.PI / 2 + a + (off * H) / R; const t = (H * 0.8) / R; const wide = (w * H) / R; const r0 = R - H; const r1 = R + H;
      g.moveTo(Math.cos(q - t) * r1, Math.sin(q - t) * r1); g.lineTo(Math.cos(q + t) * r0, Math.sin(q + t) * r0); g.lineTo(Math.cos(q + t + wide) * r0, Math.sin(q + t + wide) * r0); g.lineTo(Math.cos(q - t + wide) * r1, Math.sin(q - t + wide) * r1); g.closePath();
    }
    g.fill();
  }
  g.strokeStyle = '#ffffff'; g.globalAlpha = 0.8; g.lineCap = 'round'; g.lineWidth = H * 0.26; arc(1.5, 2.9, R + H * 0.4); g.stroke(); g.globalAlpha = 1;
  g.restore();
}

/** Gingerbread: a soft brown slab, piped with icing, with sweets pressed in. */
function ginger(g: G, o: Body, s: Stuff): void {
  const { H, A, curve: c, lines } = o;
  g.fillStyle = s.shade; g.beginPath(); band(g, o, -1, 1, 0.7, 1.2); g.fill();
  g.strokeStyle = s.shade; g.lineWidth = H * 0.22; g.globalAlpha = 0.5; outline(g, o); g.stroke(); g.globalAlpha = 1;
  g.fillStyle = s.light; g.globalAlpha = 0.5; g.beginPath(); band(g, o, -0.93, 0.93, -0.94, -0.84, true); g.fill();
  g.fillStyle = s.deep; g.globalAlpha = 0.35; g.beginPath(); for (let i = 0; i < 26; i++) { const u = -0.95 + noise(o.seed + i) * 1.9; if (!within(o, u, 0.01)) continue; c.at(u, (noise(o.seed + i + 40) * 1.8 - 0.9) * H); const r = H * (0.02 + 0.03 * noise(o.seed + i + 80)); g.moveTo(c.x + r, c.y); g.arc(c.x, c.y, r, 0, TAU); } g.fill(); g.globalAlpha = 1;
  // the icing: a wavy border of each part, its shade first
  const cols = Math.max(2, lines.length + 1); const wide = 2 / cols;
  g.lineCap = g.lineJoin = 'round';
  for (let pass = 0; pass < 2; pass++) {
    g.strokeStyle = pass ? '#ffffff' : s.deep; g.globalAlpha = pass ? 1 : 0.5; g.lineWidth = H * (pass ? 0.12 : 0.13); const d = pass ? 0 : H * 0.05;
    g.beginPath();
    for (let i = 0; i < cols; i++) {
      const u0 = -1 + i * wide + (H * 0.24) / A; const u1 = u0 + wide - (H * 0.48) / A;
      for (const f of [-0.74, 0.74]) { const n = Math.max(4, Math.round(((u1 - u0) * A) / (H * 0.3))) * 2; let on = false; for (let k = 0; k <= n; k++) { const u = u0 + ((u1 - u0) * k) / n; if (!within(o, u, 0.015)) { on = false; continue; } c.at(u, (f + (k % 2 ? 0.1 : -0.04) * Math.sign(f)) * H); if (on) g.lineTo(c.x, c.y + d); else g.moveTo(c.x, c.y + d); on = true; } }
    }
    g.stroke();
  }
  g.globalAlpha = 1;
  // a heart of icing in one part, sweets in the next
  for (let i = 0; i < cols; i++) {
    const u = -1 + (i + 0.5) * wide;
    if (!within(o, u, 0.1)) continue;
    if (i % 2 === 0) {
      for (const [k, color, d] of [[1, s.deep, 0.05], [1, '#ffffff', 0], [0.6, '#ff4b5c', 0]] as const) {
        c.at(u, H * d); g.save(); g.translate(c.x, c.y); g.rotate(c.turn); const r = H * 0.44 * k; g.fillStyle = color; g.globalAlpha = d ? 0.5 : 1;
        g.beginPath(); g.moveTo(0, r * 0.95); g.bezierCurveTo(-r * 1.5, -r * 0.1, -r * 0.8, -r * 1.15, 0, -r * 0.4); g.bezierCurveTo(r * 0.8, -r * 1.15, r * 1.5, -r * 0.1, 0, r * 0.95); g.fill(); g.restore();
      }
      g.globalAlpha = 1;
    } else for (const [k, x, y, color] of [[0, -0.42, -0.1, '#1cb0f6'], [1, 0, 0.16, '#ffc800'], [2, 0.42, -0.1, '#58cc02']] as const) {
      const r = H * 0.19; const at = u + (x * H * 1.1) / A;
      c.at(at, y * H + H * 0.05); g.fillStyle = s.deep; g.globalAlpha = 0.5; g.beginPath(); g.arc(c.x, c.y, r * 1.08, 0, TAU); g.fill(); g.globalAlpha = 1;
      c.at(at, y * H); g.fillStyle = color; g.beginPath(); g.arc(c.x, c.y, r, 0, TAU); g.fill(); g.fillStyle = 'rgb(255 255 255 / 0.75)'; g.beginPath(); g.ellipse(c.x - r * 0.3, c.y - r * 0.36, r * 0.32, r * 0.2, -0.6 + k * 0.1, 0, TAU); g.fill();
    }
  }
}

/** Ice whitens inside where it is about to part. */
function whiten(g: G, o: Body, k: Readonly<Strain>): void {
  if (k.crack <= 0.02) return;
  const { A, seed } = o; const H = Math.min(o.H, A * 0.26);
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
/** Three flat faces of ice, each catching the light its own way. */
const facets: NonNullable<Art['core']> = (g, _o, place, s) => {
  for (const [q0, q1, far, color] of [[-0.95, -0.2, 0.8, s.insideLight], [-0.25, 0.5, 1, s.face], [0.45, 0.95, 0.7, s.shade]] as const) {
    g.fillStyle = color; g.beginPath();
    let c = place(q0 * 0.92, 0.1); g.moveTo(c.x, c.y); c = place((q0 + q1) / 2, far); g.lineTo(c.x, c.y); c = place(q1 * 0.92, 0.1); g.lineTo(c.x, c.y); c = place(((q0 + q1) / 2) * 0.6, -1.6); g.lineTo(c.x, c.y); g.fill();
  }
};
ARTS.turture = {
  ink: '#1f78ad',   thick: 0.2, turn: 0.38, hinge: [0.25, 0.86], home: 'lantern', s: stuff('e9f9ff a5def8 6dbfe8 3a93c8 f4fcff c2e8fa ffffff ffffff', 'e9f9ff a5def8 ffffff 6dbfe8'), shard: 1.9, cracks: 'ice', whiten,
  r: (u, seed) => { const t = (u + 1) / 2; return (1.02 - 0.8 * t ** 1.3) * (1 + 0.085 * Math.sin(u * 14.6 + seed) + 0.03 * Math.sin(u * 31)); }, soft: 0.3,
  tear: [1.05, 0, 2], out: 0.42, core: facets, skin: ice, front: snow,
};
ARTS.gheata = {
  ink: '#1f78ad',   thick: 0.3, turn: 0.32, hinge: [0.45, 0.95], home: 'lantern', s: stuff('f2fcff c4ebfb 9ad6f2 4fa3d1 e2f7ff b4e2f7 ffffff ffffff', 'e9f9ff c4ebfb ffffff 9ad6f2'), shard: 2.2, cracks: 'ice', whiten, mouth: 0.34,
  r: (u, seed) => { const p = (u + 1) * 4.5; const i = Math.floor(p); const a = 0.78 + 0.24 * noise(seed + i + (i % 2) * 7); const b = 0.78 + 0.24 * noise(seed + i + 1 + ((i + 1) % 2) * 7); return (a + (b - a) * (p - i)) * Math.min(1, 0.5 + (1 - Math.abs(u)) * 7); },
  tear: [0.9, 0, 3], out: 0.12, skin: plate, lip: 0.12,
};
ARTS.baston = {
  ink: '#c81e3a',   thick: 0.12, from: -0.74, turn: 0.5, hinge: [0.3, 0.9], home: 'mug', s: stuff('ffffff fff6f2 ecd3d2 b98a92 fff6f2 ffd3d6 ffffff c23246', 'ffffff ff4b5c fff6f2 ffd3d6'), shard: 1.5,
  r: (u) => (u > 0.97 ? 1 - (u - 0.97) * 9 : 1), tear: [0.7, 0, 3], out: 0.4, core: facets, skin: cane, front: hook,
};
ARTS.turta = {
  thick: 0.29, turn: 0.36, hinge: [0.42, 0.9], home: 'plate', s: stuff('e0a164 bd7a3c 9a5b26 6b3a14 e2ae72 b9803f f3cd99 6b3a14', 'bd7a3c e2ae72 9a5b26 ffffff'), shard: 1.2,
  r: (u) => { const d = 1 - Math.abs(u); return d > 0.07 ? 1 : 1 - 0.28 * (1 - Math.sqrt(Math.max(0, 1 - ((0.07 - d) / 0.07) ** 2))); }, tear: [0.34, 0.1, 5], out: 0.28, mouth: 0.4,
  core: (g, o, place, s) => { g.fillStyle = s.insideShade; g.beginPath(); for (let i = 0; i < 9; i++) { const c = place(noise(o.seed + i * 3) * 1.6 - 0.9, 0.1 + 0.6 * noise(o.seed + i * 3 + 1)); const w = o.H * (0.03 + 0.04 * noise(o.seed + i)); g.moveTo(c.x + w, c.y); g.arc(c.x, c.y, w, 0, TAU); } g.fill(); },
  lip: 0.16, skin: ginger,
};

/* ---------------- what holds them, and the place ---------------- */

const lantern = ({ n, won }: Readonly<Hold>): number => Math.min(1, 0.25 + n * 0.16) * (won ? 1.25 : 1);
/** An ice lantern: a candle on a heap of snow, and the ice set up round it. The more of it, the further it shines. */
HOMES.lantern = {
  shadow: 0.84, stand: true, light: (g, u, p, h) => { const lit = lantern(h); glow(g, 0, -u * 0.6, u * (0.9 + 1.3 * lit), p.flame[2], lit * (h.still ? 1 : 1 + 0.06 * Math.sin(h.now / 160))); },
  rest: six([[-0.5, -0.56, -1.34, 0.94], [0.5, -0.56, -1.8, 0.94], [-0.2, -0.66, -1.5, 1.02], [0.22, -0.66, -1.64, 1.02], [-0.36, -0.44, -1.36, 0.8], [0.36, -0.44, -1.78, 0.8]]),
  draw(g, u, p, things, h) {
    const lit = lantern(h); const { now, still } = h;
    oval(g, 0, -u * 0.04, u * 0.84, u * 0.2, p.snow.shade); oval(g, 0, -u * 0.09, u * 0.78, u * 0.17, p.snow.face);
    g.fillStyle = p.plate.face; vessel(g, u * 0.13, u * 0.14, -u * 0.52, -u * 0.06, u * 0.03); g.fill(); oval(g, 0, -u * 0.52, u * 0.13, u * 0.04, p.plate.light);
    flame(g, 0, -u * 0.52, u * (0.3 + 0.1 * lit), p, now, still);
    things();
    // the light comes through the ice
    g.globalAlpha = 0.3 * lit; oval(g, 0, -u * 0.55, u * 0.6, u * 0.6, p.flame[2]); g.globalAlpha = 1;
    oval(g, -u * 0.44, -u * 0.05, u * 0.34, u * 0.1, p.snow.light); oval(g, u * 0.36, -u * 0.03, u * 0.42, u * 0.11, p.snow.light); oval(g, 0, u * 0.01, u * 0.3, u * 0.08, p.snow.face);
  },
};
/** A mug of cocoa with two marshmallows, and the canes stood in it. */
HOMES.mug = {
  shadow: 0.6, stand: true,
  rest: six([[-0.2, -0.98, -1.8, 1.1], [0.2, -0.98, -1.32, 1.1], [0, -1.04, -1.54, 1.1], [-0.1, -0.94, -1.68, 1.1], [0.12, -0.94, -1.46, 1.1], [0.02, -1, -1.6, 1.1]]),
  draw(g, u, p, things, { now, still }) {
    g.strokeStyle = p.berry.shade; g.lineWidth = u * 0.15; g.beginPath(); g.ellipse(u * 0.5, -u * 0.42, u * 0.2, u * 0.22, 0, -1.8, 1.8); g.stroke();
    g.strokeStyle = p.berry.light; g.lineWidth = u * 0.045; g.stroke();
    oval(g, 0, -u * 0.82, u * 0.5, u * 0.13, p.berry.deep); oval(g, 0, -u * 0.79, u * 0.44, u * 0.1, '#7a4426'); oval(g, -u * 0.06, -u * 0.8, u * 0.3, u * 0.05, '#9a5c36');
    things();
    for (const [x, y] of [[-0.2, -0.79], [0.17, -0.77]] as const) { oval(g, x * u, y * u + u * 0.03, u * 0.13, u * 0.07, p.snow.shade); oval(g, x * u, y * u, u * 0.13, u * 0.07, p.snow.light); }
    g.fillStyle = p.berry.face; g.beginPath(); g.ellipse(0, -u * 0.8, u * 0.5, u * 0.13, 0, Math.PI, 0, true); g.lineTo(u * 0.44, -u * 0.12); g.quadraticCurveTo(u * 0.4, 0, u * 0.24, 0); g.lineTo(-u * 0.24, 0); g.quadraticCurveTo(-u * 0.4, 0, -u * 0.44, -u * 0.12); g.closePath(); g.fill();
    oval(g, -u * 0.3, -u * 0.42, u * 0.05, u * 0.2, p.berry.light, 0.06);
    // a knitted star
    g.fillStyle = p.snow.light; g.beginPath(); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; const r = u * (i % 2 ? 0.07 : 0.17); g.lineTo(u * 0.05 + Math.sin(a) * r, -u * 0.36 - Math.cos(a) * r); } g.closePath(); g.fill();
    if (still) return;
    g.strokeStyle = p.snow.light; g.lineCap = 'round'; g.lineWidth = u * 0.06;
    for (const k of [0, 1]) { const t = (now / 2600 + k * 0.5) % 1; g.globalAlpha = 0.5 * Math.sin(t * Math.PI); const x = (k - 0.5) * u * 0.44; const y = -u * (1 + t * 0.7); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + u * 0.12, y - u * 0.12, x, y - u * 0.24); g.quadraticCurveTo(x - u * 0.12, y - u * 0.36, x, y - u * 0.48); g.stroke(); }
    g.globalAlpha = 1;
  },
};
PLACES[4] = {
  hue: 'blue',
  cover(g, { x0, x1, y0, y1, rows, cell, many, flat, c, at, edge }) {
    // white flakes strewn on a plain cloth, smaller towards the far edge
    g.fillStyle = c.check; g.fillRect(x0, y0, x1 - x0, y1 - y0);
    g.strokeStyle = c.cloth; g.lineCap = 'round'; g.lineWidth = Math.max(1.4, cell * 0.06); g.beginPath();
    for (let r = 0; r < rows; r++) for (let i = -many; i < many; i++) { const y = (edge(r) + edge(r + 1)) / 2; const x = at(i * 2 + (r % 2), y); const q = cell * ((i + r) % 2 ? 0.34 : 0.2); const thin = flat ? 0.5 : 0.9; for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI + 0.3; g.moveTo(x - Math.cos(a) * q, y - Math.sin(a) * q * thin); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q * thin); } }
    g.stroke();
  },
  scenes: [
    { seed: 31, season: 'winter', hour: 'day', mountains: true, props: [{ what: 'pine', side: -1, at: 0.5, tall: 1.5, back: true }, { what: 'house', side: 1, at: 0.72, tall: 1.05, back: true }, { what: 'pine', side: 1, at: 1.75, tall: 1.2, back: true, wide: true }, { what: 'pine', side: -1, at: 1.5, tall: 1, back: true, wide: true }] },
    { seed: 34, season: 'winter', hour: 'dusk', night: true, mountains: true, props: [{ what: 'pine', side: 1, at: 0.5, tall: 1.6, back: true }, { what: 'pine', side: -1, at: 0.6, tall: 1.3, back: true }, { what: 'lantern', side: 1, at: 1.4, tall: 0.8, back: true, wide: true }, { what: 'barn', side: -1, at: 1.7, tall: 1, back: true, wide: true }] },
  ],
  air(g, l, p, now, still, won) {
    // the northern lights when the evening is ready
    if (won > 0) {
      const top = Math.max(0, l.friends[0].y - l.friends[0].u * 4.6);
      for (let k = 0; k < 3; k++) {
        g.fillStyle = [p.aurora[0], p.aurora[1], p.aurora[2]][k]!; g.globalAlpha = 0.34 * won;
        g.beginPath();
        const high = l.half * (0.62 - k * 0.08); const wave = (x: number) => top + k * l.half * 0.16 + Math.sin(x * 3.1 + k * 1.7 + (still ? 0 : now / 1500)) * l.half * 0.11 + Math.sin(x * 6.3 - (still ? 0 : now / 1100)) * l.half * 0.04;
        for (let i = 0; i <= 30; i++) { const x = i / 15 - 1; if (i) g.lineTo(l.cx + x * l.w * 0.8, wave(x)); else g.moveTo(l.cx + x * l.w * 0.8, wave(x)); }
        for (let i = 30; i >= 0; i--) { const x = i / 15 - 1; g.lineTo(l.cx + x * l.w * 0.8, wave(x) + high * (0.55 + 0.45 * Math.sin(x * 9 + k + (still ? 0 : now / 900)))); }
        g.fill();
      }
      g.globalAlpha = 1;
    }
    g.fillStyle = p.snow.light; g.beginPath();
    for (let i = 0; i < 34; i++) { const t = (noise(i + 5) + (still ? 0 : now / (9000 + noise(i) * 7000))) % 1; const x = l.cx + (noise(i * 3 + 1) * 2 - 1) * l.w * 0.6 + (still ? 0 : Math.sin(now / 1300 + i) * 9); const y = t * l.back; const r = 1.4 + noise(i + 70) * 2.2; g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); }
    g.globalAlpha = 0.85; g.fill(); g.globalAlpha = 1;
  },
};

/* ---------------- their voices ---------------- */

VOICES.turture = { rise: 0.25, creak: [['crack', { pitch: 0.9, strong: 0.05, gain: 1.4, long: 0.02 }], ['clink', { pitch: 0.75, delay: 0.006, strong: 0.1, gain: 0.5, long: 0.015 }]], snap: [['clink', { pitch: 0.8, strong: 0.6 }], ['crack', { pitch: 0.9, strong: 0.5, gain: 0.6 }], ['clink', { pitch: 0.95, strong: 0.3, gain: 0.5, delay: 0.06, long: 0.2 }], ['clink', { pitch: 1.07, strong: 0.2, gain: 0.35, delay: 0.13, long: 0.2 }], ['clink', { pitch: 0.89, strong: 0.2, gain: 0.25, delay: 0.21, long: 0.2 }]] };
VOICES.gheata = { rise: 0.25, creak: [['crack', { pitch: 1.1, strong: 0.1, gain: 1.2, long: 0.02 }], ['clink', { pitch: 1.05, delay: 0.006, strong: 0.1, gain: 0.45, long: 0.012 }]], snap: [['crack', { pitch: 1.15, strong: 0.6 }], ['clink', { pitch: 1.07, strong: 0.4, gain: 0.7, long: 0.12, delay: 0.004 }], ['knock', { pitch: 1.2, strong: 0.4, gain: 0.45 }], ['clink', { pitch: 1.2, strong: 0.2, gain: 0.4, delay: 0.05, long: 0.1 }], ['crack', { pitch: 1.3, strong: 0.2, gain: 0.3, delay: 0.1 }], ['clink', { pitch: 0.95, strong: 0.2, gain: 0.3, delay: 0.14, long: 0.1 }]] };
VOICES.baston = { rise: 0.3, creak: [['clack', { pitch: 0.95, strong: 0.1, long: 0.02 }]], snap: [['clack', { pitch: 1, strong: 0.9 }], ['clink', { pitch: 0.71, strong: 0.5, gain: 0.7, long: 0.12 }], ['knock', { pitch: 1.3, strong: 0.5, gain: 0.7 }]] };
VOICES.turta = { rise: 0.3, creak: [['pof', { pitch: 0.85, strong: 0.1, long: 0.022 }]], snap: [['pof', { pitch: 1, strong: 0.8 }], ['knock', { pitch: 0.75, strong: 0.2, gain: 0.6, long: 0.07 }], ['step', { pitch: 0.75, strong: 0.6, gain: 1.6, delay: 0.04 }]] };
