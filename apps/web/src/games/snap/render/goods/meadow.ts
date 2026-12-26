import { TAU, noise } from '../../../kit/canvas';
import { HOMES, oval, six } from '../homes';
import { vessel, wicker } from '../vessels';
import type { Layout } from '../layout';
import { PLACES } from '../scene';
import { ARTS, band, mark, outline, radius, ring, stuff, within, type Body, type G, type Stuff } from '../brush';
import { VOICES } from '../../ui/sound';

/** The first picnic's goods: the breadstick, the chocolate, the biscuit, the salty pretzel stick. */

/** Round marks strewn over a skin: `n` of them, each `size` thicknesses big, on its own small shadow and with a gleam. */
export function strewn(g: G, o: Body, n: number, size: number, flat: number, colors: readonly [shade: string, face: string, gleam: string], key = 60, from = -0.8, deep = 1.35): void {
  const { H, seed } = o;
  for (let pass = 0; pass < 3; pass++) {
    g.fillStyle = colors[pass]!;
    g.beginPath();
    for (let i = 0; i < n; i++) {
      const u = -0.92 + ((i + noise(seed + i * 2 + key) * 0.8) / n) * 1.86;
      if (!within(o, u, 0.02)) continue;
      const f = noise(seed + i * 2 + key + 1) * deep + from;
      const c = o.curve.at(u, f * radius(o, u));
      const a = c.turn + noise(seed + i + key + 90) * 3;
      const w = H * size * (0.8 + 0.4 * noise(seed + i + key + 40)); const thin = flat * (1 - Math.abs(f) * 0.35);
      if (pass === 0) { g.moveTo(c.x + w, c.y + w * 0.42); g.ellipse(c.x, c.y + w * 0.42, w * 1.1, w * 1.2 * thin, a, 0, TAU); }
      else if (pass === 1) { g.moveTo(c.x + w, c.y); g.ellipse(c.x, c.y, w, w * thin, a, 0, TAU); }
      else { g.moveTo(c.x, c.y - w * 0.2); g.ellipse(c.x - w * 0.22, c.y - w * 0.22, w * 0.4, w * 0.4 * thin, a, 0, TAU); }
    }
    g.globalAlpha = pass === 0 ? 0.5 : 1;
    g.fill();
  }
}

/** The crumb's holes on a broken end. */
export const holes = (n: number, size: number) => (g: G, o: Body, place: (q: number, k: number) => { x: number; y: number; turn: number }, s: Stuff): void => {
  g.fillStyle = s.insideShade;
  g.beginPath();
  for (let i = 0; i < n; i++) {
    const c = place(noise(o.seed + i * 3) * 1.4 - 0.8, 0.1 + 0.55 * noise(o.seed + i * 3 + 1));
    const w = o.H * size * (0.5 + 0.7 * noise(o.seed + i * 3 + 2));
    g.moveTo(c.x + w, c.y); g.ellipse(c.x, c.y, w, w * 0.8, c.turn, 0, TAU);
  }
  g.fill();
};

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
  strewn(g, o, 30, 0.12, 0.56, [s.deep, '#fff0cb', '#ffffff']);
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


/** A tea biscuit: a scalloped rim, a raised border, holes in three rows and an ear of wheat pressed in each part. */
function biscuit(g: G, o: Body, s: Stuff): void {
  const { H, A, curve: c, lines } = o;
  g.fillStyle = s.shade; g.beginPath(); band(g, o, -1, 1, 0.72, 1.2); g.fill();
  g.strokeStyle = s.shade; g.lineWidth = H * 0.2; g.globalAlpha = 0.55; outline(g, o); g.stroke(); g.globalAlpha = 1;
  // the border: its shade, then its light
  const inset = 0.72; const end = 1 - (H / A) * 0.3;
  g.lineJoin = 'round';
  for (let pass = 0; pass < 2; pass++) {
    g.strokeStyle = pass ? s.light : s.deep; g.globalAlpha = pass ? 1 : 0.55; g.lineWidth = H * 0.075;
    const d = pass ? 0 : H * 0.055;
    g.beginPath();
    for (const f of [-inset, inset]) for (let i = 0; i <= 24; i++) { c.at(-end + (i / 24) * end * 2, f * H); if (i) g.lineTo(c.x, c.y + d); else g.moveTo(c.x, c.y + d); }
    for (const u of [-end, end]) { c.at(u, -inset * H); g.moveTo(c.x + d, c.y); c.at(u, inset * H); g.lineTo(c.x + d, c.y); }
    g.stroke();
  }
  g.globalAlpha = 1;
  // the baker's holes, round an ear of wheat in the middle of each part
  const cols = Math.max(2, lines.length + 1); const wide = 2 / cols;
  for (let pass = 0; pass < 2; pass++) {
    g.fillStyle = pass ? s.deep : s.light;
    const d = pass ? 0 : H * 0.045; const w = H * 0.065;
    g.beginPath();
    for (let i = 0; i < cols; i++) for (const [x, f] of [[-0.68, -0.42], [-0.68, 0], [-0.68, 0.42], [0.68, -0.42], [0.68, 0], [0.68, 0.42], [-0.34, -0.42], [0.34, -0.42], [-0.34, 0.42], [0.34, 0.42], [0, -0.42], [0, 0.42]] as const) {
      const u = -1 + (i + 0.5) * wide + (x * wide) / 2;
      if (!within(o, u, 0.02)) continue;
      c.at(u, f * H); g.moveTo(c.x + w, c.y + d); g.arc(c.x, c.y + d, w, 0, TAU);
    }
    g.globalAlpha = pass ? 0.75 : 1; g.fill();
  }
  g.fillStyle = s.shade; g.globalAlpha = 0.8;
  g.beginPath();
  for (let i = 0; i < cols; i++) {
    const u = -1 + (i + 0.5) * wide;
    if (!within(o, u, 0.04)) continue;
    for (let k = -2; k <= 2; k++) for (const side of [-1, 1]) { c.at(u + (k * H * 0.13) / A, side * H * 0.075); g.moveTo(c.x, c.y); g.ellipse(c.x, c.y, H * 0.1, H * 0.045, c.turn + side * 0.6, 0, TAU); }
  }
  g.fill(); g.globalAlpha = 1;
  g.fillStyle = s.insideLight; g.globalAlpha = 0.5; g.beginPath(); band(g, o, -0.9, 0.86, -0.92, -0.8, true); g.fill(); g.globalAlpha = 1;
}

/** Two ropes of dough wound round each other, glazed, with coarse salt. */
const TWISTS = 9;
function covrig(g: G, o: Body, s: Stuff): void {
  const { H, A, curve: c } = o;
  g.fillStyle = s.shade; g.beginPath(); band(g, o, -1, 1, -1.2, 1.2); g.fill();
  const lobe = (i: number, grow: number, lift: number) => {
    // one turn of a rope, leaning over the one before it
    const u = -1 + ((i + 0.5) / TWISTS) * 2; const w = (1.32 / TWISTS) * grow;
    for (let j = 0; j <= 16; j++) {
      const a = (j / 16) * TAU; const x = Math.cos(a) * w; const y = Math.sin(a) * grow;
      c.at(u + x - y * 0.62 * (H / A), y * H * 0.98 - lift * H);
      if (j) g.lineTo(c.x, c.y); else g.moveTo(c.x, c.y);
    }
    g.closePath();
  };
  for (let i = 0; i < TWISTS; i++) {
    const u = -1 + ((i + 0.5) / TWISTS) * 2;
    if (u < o.a - 0.2 || u > o.b + 0.2) continue;
    g.fillStyle = s.deep; g.beginPath(); lobe(i, 1, -0.05); g.fill();
    g.fillStyle = s.shade; g.beginPath(); lobe(i, 0.92, 0); g.fill();
    g.fillStyle = s.face; g.beginPath(); lobe(i, 0.8, 0.12); g.fill();
    g.fillStyle = s.light; g.beginPath(); lobe(i, 0.4, 0.42); g.fill();
  }
  g.fillStyle = s.deep; g.globalAlpha = 0.35; g.beginPath(); band(g, o, -1, 1, 0.62, 1.2); g.fill(); g.globalAlpha = 1;
  strewn(g, o, 26, 0.13, 0.8, [s.deep, '#ffffff', '#ffffff'], 130, -0.85, 1.2);
}

ARTS.grisina = {
  thick: 0.15, turn: 0.52, hinge: [0.2, 0.74], home: 'jar', s: stuff('ffdf9a f0b355 d98f35 b36a20 fff2cf f0d49a fffbee 8f4f17', 'f0b355 fff2cf d98f35 ffdf9a'), shard: 1.15,
  r: (u, seed) => 0.93 + 0.05 * Math.sin(u * 7 + seed) + 0.035 * Math.sin(u * 17 + seed * 2) + 0.1 * Math.exp(-(((0.9 - Math.abs(u)) * 14) ** 2)),
  soft: 1.05, tear: [0.62, 0.12, 4], out: 0.56, core: holes(7, 0.1), skin: bread,
};
ARTS.ciocolata = {
  thick: 0.27, turn: 0.4, hinge: [0.45, 0.93], home: 'plate', s: stuff('c07a45 8a4a26 6b3519 48210e a8683a 7c4422 c98d5c e0a872', '8a4a26 6b3519 a8683a c07a45'), shard: 1.15,
  r: (u) => { const d = 1 - Math.abs(u); return d > 0.04 ? 1 : 1 - 0.16 * (1 - Math.sqrt(Math.max(0, 1 - ((0.04 - d) / 0.04) ** 2))); },
  tear: [0.13, 0, 4], out: 0.2, cracks: 'tile', mouth: 0.3,
  lip: 0.17, skin: chocolate,
  core: (g, o, place, s) => { g.fillStyle = s.insideLight; g.beginPath(); for (let i = 0; i < 6; i++) { const c = place(noise(o.seed + i * 5) * 1.8 - 0.9, 0.3); g.moveTo(c.x + o.H * 0.03, c.y); g.arc(c.x, c.y, o.H * 0.03, 0, TAU); } g.fill(); },
};
ARTS.biscuit = {
  thick: 0.3, turn: 0.36, hinge: [0.5, 0.95], home: 'basket', s: stuff('ffe3a4 f3c06c dd9a42 b36f22 fff0cc f1cf92 fffaea a8651d', 'f3c06c fff0cc dd9a42 ffe3a4'), shard: 1.3,
  r: (u) => 0.95 + 0.055 * Math.abs(Math.cos(u * Math.PI * 7)) - (Math.abs(u) > 0.97 ? (Math.abs(u) - 0.97) * 5 : 0),
  tear: [0.3, 0.08, 6, true], out: 0.24, mouth: 0.3, core: holes(9, 0.05), skin: biscuit,
  lip: 0.13,
};
ARTS.covrig = {
  thick: 0.155, turn: 0.5, hinge: [0.22, 0.8], home: 'jar', s: stuff('e9a15a bd6d2a 934c17 6b3210 ffe9bd ecc78c fff8e4 6b3210', 'bd6d2a ffe9bd ffffff 934c17'), shard: 1.2,
  r: (u) => 0.86 + 0.14 * Math.abs(Math.sin(((u + 1) / 2) * Math.PI * TWISTS)), soft: 0.8, tear: [0.5, 0.14, 4], out: 0.5, core: holes(6, 0.11), skin: covrig,
};

/* ---------------- what holds them, and the place ---------------- */

HOMES.jar = {
  shadow: 0.56, stand: true,
  rest: six([[-0.02, -0.98, -1.54, 1.16], [-0.24, -1.05, -1.77, 1.16], [0.22, -1.12, -1.37, 1.16], [-0.12, -0.98, -1.67, 1.16], [0.13, -1.05, -1.46, 1.16], [0.03, -1.12, -1.52, 1.16]]),
  draw(g, u, p, things) {
    const body = () => vessel(g, u * 0.46, u * 0.4, -u * 0.86, 0, u * 0.12);
    body(); g.fillStyle = p.glass; g.fill();
    things();
    // its near side: a band of paper with a wheat ear, the rim and the gleam
    body(); g.fillStyle = p.glass; g.globalAlpha = 0.75; g.fill(); g.globalAlpha = 1;
    g.fillStyle = p.wood.face; g.beginPath(); g.moveTo(-u * 0.435, -u * 0.52); g.lineTo(u * 0.435, -u * 0.52); g.lineTo(u * 0.41, -u * 0.16); g.lineTo(-u * 0.41, -u * 0.16); g.closePath(); g.fill();
    g.fillStyle = p.wood.shade; g.fillRect(-u * 0.413, -u * 0.2, u * 0.826, u * 0.045);
    g.fillStyle = p.plate.light;
    g.beginPath(); for (let i = 0; i < 5; i++) for (const k of [-1, 1]) { const y = -u * (0.24 + i * 0.045); g.moveTo(k * u * 0.05 + u * 0.03, y); g.ellipse(k * u * 0.045, y, u * 0.045, u * 0.02, k * -0.8, 0, TAU); } g.fill();
    g.strokeStyle = p.glassEdge; g.lineWidth = Math.max(1.5, u * 0.045); g.lineJoin = 'round'; body(); g.stroke();
    g.strokeStyle = p.shine; g.lineCap = 'round'; g.lineWidth = u * 0.06; g.beginPath(); g.moveTo(-u * 0.34, -u * 0.76); g.lineTo(-u * 0.335, -u * 0.62); g.stroke();
  },
};
HOMES.basket = {
  shadow: 0.92, rest: six([[-0.36, -0.62, -1.2, 0.72], [0.36, -0.62, -1.9, 0.72], [0, -0.68, -1.55, 0.72], [-0.18, -0.6, -1.36, 0.72], [0.2, -0.6, -1.78, 0.72], [0, -0.56, -1.6, 0.72]]), stand: true,
  draw(g, u, p, things) {
    const w = p.wood;
    // the handle behind, the hollow and its cloth, what it holds, the woven side and the cloth's corners over it
    g.strokeStyle = w.deep; g.lineWidth = u * 0.12; g.lineCap = 'round'; g.beginPath(); g.ellipse(0, -u * 0.5, u * 0.66, u * 0.86, 0, Math.PI, TAU); g.stroke();
    g.strokeStyle = w.light; g.lineWidth = u * 0.045; g.stroke();
    oval(g, 0, -u * 0.52, u * 0.86, u * 0.2, w.deep); oval(g, 0, -u * 0.54, u * 0.78, u * 0.16, p.plate.light);
    things();
    g.fillStyle = w.deep; vessel(g, u * 0.86, u * 0.68, -u * 0.5, 0, u * 0.16); g.fill();
    g.save(); vessel(g, u * 0.86, u * 0.68, -u * 0.5, 0, u * 0.16); g.clip(); wicker(g, u, 0.88, 0.72, -0.5, 0.02, 4, w); g.restore();
    g.fillStyle = p.plate.light; g.beginPath(); g.moveTo(-u * 0.88, -u * 0.54);
    for (let i = 0; i < 4; i++) { const x = -0.88 + i * 0.44; g.lineTo(u * (x + 0.22), -u * 0.22); g.lineTo(u * (x + 0.44), -u * 0.5); } g.lineTo(u * 0.88, -u * 0.56); g.closePath(); g.fill();
    g.fillStyle = p.rim; g.beginPath(); for (let i = 0; i < 4; i++) { const x = u * (-0.66 + i * 0.44); g.moveTo(x + u * 0.05, -u * 0.4); g.arc(x, -u * 0.4, u * 0.05, 0, TAU); g.moveTo(x + u * 0.2, -u * 0.5); g.arc(x + u * 0.16, -u * 0.5, u * 0.035, 0, TAU); } g.fill();
  },
};

/** A butterfly on its slow way across, between the friends and the sky. */
export function butterfly(g: G, l: Layout, now: number, still: boolean, color: string, key: number): void {
  const t = still ? key * 0.37 + 0.2 : (now / 21000 + key * 0.47) % 1;
  const top = l.friends[0].y - l.friends[0].u * 1.6; const s = l.half * 0.05;
  const x = l.cx + (key ? 1 - t * 2 : t * 2 - 1) * l.half * 1.5; const y = top + (still ? 0 : Math.sin(now / 700 + key * 3) * s * 1.6 + Math.sin(now / 260 + key) * s * 0.4) + key * s * 2;
  const flap = still ? 0.8 : 0.35 + 0.65 * Math.abs(Math.sin(now / 85 + key));
  g.save(); g.translate(x, y); g.rotate(key ? 0.3 : -0.3);
  g.fillStyle = color; g.beginPath();
  for (const k of [-1, 1]) { g.moveTo(0, 0); g.ellipse(k * s * 0.62 * flap, -s * 0.42, s * 0.66 * flap, s * 0.62, k * 0.5, 0, TAU); g.moveTo(0, 0); g.ellipse(k * s * 0.46 * flap, s * 0.4, s * 0.46 * flap, s * 0.44, k * -0.5, 0, TAU); }
  g.fill();
  g.fillStyle = 'rgb(255 255 255 / 0.7)'; g.beginPath(); for (const k of [-1, 1]) { g.moveTo(k * s * 0.7 * flap, -s * 0.5); g.ellipse(k * s * 0.68 * flap, -s * 0.46, s * 0.22 * flap, s * 0.24, 0, 0, TAU); } g.fill();
  g.fillStyle = '#4a3320'; g.beginPath(); g.ellipse(0, 0, s * 0.12, s * 0.62, 0, 0, TAU); g.fill();
  g.restore();
}

PLACES[1] = {
  hue: 'red',
  scenes: [
    { seed: 11, season: 'summer', hour: 'day', mountains: true, props: [{ what: 'tree', side: -1, at: 0.5, tall: 1.5, back: true }, { what: 'house', side: 1, at: 0.72, tall: 1.05, back: true }, { what: 'birch', side: 1, at: 1.75, tall: 1.3, back: true, wide: true }, { what: 'bush', side: -1, at: 1.5, tall: 0.55, back: true, wide: true }] },
    { seed: 14, season: 'summer', hour: 'warm', lake: true, props: [{ what: 'apple', side: 1, at: 0.55, tall: 1.4, back: true }, { what: 'windmill', side: -1, at: 0.7, tall: 1.5, back: true }, { what: 'sunflowers', side: 1, at: 1.7, tall: 0.75, back: true, wide: true }, { what: 'hay', side: -1, at: 1.7, tall: 0.6, back: true, wide: true }] },
  ],
  air: (g, l, p, now, still) => { butterfly(g, l, now, still, p.party[0]!, 0); butterfly(g, l, now, still, p.party[1]!, 1); },
};

/* ---------------- their voices ---------------- */

VOICES.grisina = { rise: 0.5, creak: [['crack', { pitch: 1.25, strong: 0.1, long: 0.02 }]], snap: [['crunch', { pitch: 1.15, strong: 0.7 }], ['crack', { pitch: 1.1, strong: 0.6, delay: 0.004 }], ['crack', { pitch: 1.35, strong: 0.2, gain: 0.35, delay: 0.07, long: 0.04 }], ['crack', { pitch: 1.2, strong: 0.2, gain: 0.25, delay: 0.12, long: 0.04 }]] };
VOICES.covrig = { rise: 0.5, creak: [['crack', { pitch: 1.05, strong: 0.1, long: 0.02 }], ['clack', { pitch: 0.8, strong: 0.1, gain: 0.4, delay: 0.01 }]], snap: [['crunch', { pitch: 0.95, strong: 0.8 }], ['clack', { pitch: 0.75, strong: 0.7 }], ['crack', { pitch: 1.2, strong: 0.4, gain: 0.5, delay: 0.04 }], ['clack', { pitch: 1.1, strong: 0.3, gain: 0.35, delay: 0.1 }], ['clack', { pitch: 1.25, strong: 0.2, gain: 0.25, delay: 0.15 }]] };
VOICES.biscuit = { rise: 0.4, creak: [['step', { pitch: 1.1, strong: 0.3, long: 0.025 }]], snap: [['crunch', { pitch: 0.8, strong: 0.5 }], ['pof', { pitch: 1.3, strong: 0.4, gain: 0.7 }], ['gravel', { hz: 1300, long: 0.12, gain: 0.7, delay: 0.05 }]] };
VOICES.ciocolata = { rise: 0.3, creak: [['pof', { pitch: 1.2, strong: 0, long: 0.02 }]], snap: [['knock', { pitch: 1.05, strong: 0.7, long: 0.12 }], ['clack', { pitch: 0.6, strong: 0.5, gain: 0.8, delay: 0.006 }], ['pof', { pitch: 1.1, strong: 0.3, gain: 0.6 }]] };
