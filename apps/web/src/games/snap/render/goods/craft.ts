import { TAU, clamp01, noise } from '../../../kit/canvas';
import { ARTS, band, mark, ring, stuff, within, type Body, type G, type Stuff } from '../brush';
import { HOMES, oval } from '../homes';
import type { Layout } from '../layout';
import type { Palette } from '../palette';
import { PLACES } from '../scene';
import { VOICES } from '../../ui/sound';

/** The workshop: chalk and dried clay, the board that is drawn on with one, the mosaic that is laid with the other. */

function chalk(g: G, o: Body, s: Stuff): void {
  const { H, A, seed, curve: c } = o;
  g.fillStyle = s.shade; g.beginPath(); band(g, o, -1, 1, 0.4, 1.2); g.fill();
  g.fillStyle = s.light; g.beginPath(); band(g, o, -0.96, -0.1, -0.74, -0.4, true); band(g, o, 0, 0.94, -0.74, -0.44, true); g.fill();
  // its grain: small pits and dust
  for (let pass = 0; pass < 2; pass++) {
    g.fillStyle = pass ? s.light : s.deep; g.globalAlpha = pass ? 0.9 : 0.35; g.beginPath();
    for (let i = 0; i < 34; i++) { const u = -0.95 + noise(seed + i * 3) * 1.9; if (!within(o, u, 0.01)) continue; c.at(u + (pass ? 0 : 0.6 / A), (noise(seed + i * 3 + 1) * 1.7 - 0.85) * H); const r = H * (0.03 + 0.05 * noise(seed + i * 3 + 2)); g.moveTo(c.x + r, c.y); g.arc(c.x, c.y + (pass ? -r * 0.4 : 0), r, 0, TAU); }
    g.fill();
  }
  g.globalAlpha = 1;
  // a paper band with stripes, so the fingers stay clean
  g.fillStyle = '#4aa8e8'; g.beginPath(); band(g, o, -0.86, -0.3, -1.2, 1.2); g.fill();
  g.fillStyle = '#2b86c5'; g.beginPath(); band(g, o, -0.86, -0.3, 0.42, 1.2); g.fill();
  g.fillStyle = '#bfe4fb'; g.beginPath(); band(g, o, -0.8, -0.36, -0.7, -0.44, true); g.fill();
  g.strokeStyle = '#ffffff'; g.lineWidth = H * 0.13; g.lineCap = 'butt'; g.beginPath(); for (const u of [-0.8, -0.36]) if (within(o, u, 0.01)) ring(g, o, u, -1.1, 1.1, H * 0.1); g.stroke();
}
ARTS.creta = {
  ink: '#a0407c', thick: 0.165, turn: 0.42, hinge: [0.3, 0.92], home: 'slate', s: stuff('fff5fb ffcfe6 eba3c8 b9668f fff0f8 f7c3dd ffffff b9668f', 'ffcfe6 ffffff eba3c8 fff5fb'), shard: 1,
  r: (u) => (u > 0.93 ? 1 - (u - 0.93) * 3.4 : 1 + 0.02 * Math.sin(u * 9)), soft: 0.24, tear: [0.42, 0.16, 5], out: 0.2, mouth: 0.42, skin: chalk,
};

function clay(g: G, o: Body, s: Stuff): void {
  const { H, A, seed, curve: c, lines } = o;
  g.fillStyle = s.shade; g.beginPath(); band(g, o, -1, 1, 0.7, 1.2); g.fill();
  g.fillStyle = s.light; g.beginPath(); band(g, o, -0.95, 0.94, -0.95, -0.84, true); g.fill();
  // thumb marks along its edge
  g.fillStyle = s.shade; g.globalAlpha = 0.7; g.beginPath();
  for (let i = 0; i < 13; i++) { const u = -0.92 + i * 0.153; if (!within(o, u, 0.03)) continue; for (const f of [-0.78, 0.76]) { c.at(u, f * H); g.moveTo(c.x, c.y); g.ellipse(c.x, c.y, H * 0.11, H * 0.07, c.turn, 0, TAU); } }
  g.fill(); g.globalAlpha = 1;
  // a sun pressed into each part, painted
  const cols = Math.max(2, lines.length + 1);
  for (let i = 0; i < cols; i++) {
    const u = -1 + ((i + 0.5) * 2) / cols;
    if (!within(o, u, 0.05)) continue;
    c.at(u, H * 0.02); const { x, y, turn } = c;
    for (let pass = 0; pass < 2; pass++) {
      g.strokeStyle = pass ? (i % 2 ? '#2f9ec9' : '#ffd23f') : s.deep; g.lineWidth = H * (pass ? 0.085 : 0.13); g.lineCap = 'round'; const d = pass ? 0 : H * 0.03;
      g.beginPath();
      for (let k = 0; k <= 26; k++) { const a = (k / 26) * TAU * 1.75 + turn; const r = H * 0.27 * (k / 26); if (k) g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r + d); else g.moveTo(x, y + d); }
      for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU + turn; g.moveTo(x + Math.cos(a) * H * 0.38, y + Math.sin(a) * H * 0.38 + d); g.lineTo(x + Math.cos(a) * H * 0.52, y + Math.sin(a) * H * 0.52 + d); }
      g.stroke();
    }
  }
  // dry lines in it
  g.strokeStyle = s.deep; g.globalAlpha = 0.4; g.lineWidth = Math.max(1, H * 0.03); g.beginPath();
  for (let i = 0; i < 9; i++) { const u = -0.9 + noise(seed + i * 4) * 1.8; const f = noise(seed + i * 4 + 1) * 1.6 - 0.8; if (within(o, u, 0.06)) mark(g, o, u, f, u + (H / A) * (noise(seed + i * 4 + 2) - 0.5) * 0.8, f + 0.2, 0.05); }
  g.stroke(); g.globalAlpha = 1;
}
ARTS.lut = {
  thick: 0.27, turn: 0.34, hinge: [0.45, 0.93], home: 'mosaic', s: stuff('f2a883 d9764c b75631 853619 e58f66 c06238 f7bd9b 853619', 'd9764c e58f66 b75631 f2a883'), shard: 1.25,
  r: (u, seed) => 0.96 + 0.035 * Math.sin(u * 6 + seed) + 0.02 * Math.sin(u * 15) - (Math.abs(u) > 0.94 ? (Math.abs(u) - 0.94) * 4 : 0), tear: [0.42, 0.1, 5, true], out: 0.16, mouth: 0.32, lip: 0.17, skin: clay,
};

/** What each piece of chalk adds to the board: a small picture, `k` its joy at the end. */
const DRAWN: ReadonlyArray<(g: G, u: number, k: number) => void> = [
  (g, u, k) => { g.moveTo(-u * 0.5, -u * 1.2); g.arc(-u * 0.62, -u * 1.2, u * 0.12, 0, TAU); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + k; g.moveTo(-u * 0.62 + Math.cos(a) * u * 0.17, -u * 1.2 + Math.sin(a) * u * 0.17); g.lineTo(-u * 0.62 + Math.cos(a) * u * 0.24, -u * 1.2 + Math.sin(a) * u * 0.24); } },
  (g, u) => { g.moveTo(-u * 0.2, -u * 0.5); g.lineTo(-u * 0.2, -u * 0.88); g.lineTo(u * 0.02, -u * 1.1); g.lineTo(u * 0.24, -u * 0.88); g.lineTo(u * 0.24, -u * 0.5); g.closePath(); g.moveTo(-u * 0.04, -u * 0.5); g.lineTo(-u * 0.04, -u * 0.7); g.lineTo(u * 0.09, -u * 0.7); g.lineTo(u * 0.09, -u * 0.5); },
  (g, u, k) => { const x = -u * 0.55; const s = Math.sin(k) * u * 0.03; g.moveTo(x, -u * 0.48); g.quadraticCurveTo(x + s, -u * 0.6, x + s, -u * 0.74); for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; g.moveTo(x + s + Math.cos(a) * u * 0.08 + u * 0.05, -u * 0.8 + Math.sin(a) * u * 0.08); g.arc(x + s + Math.cos(a) * u * 0.08, -u * 0.8 + Math.sin(a) * u * 0.08, u * 0.05, 0, TAU); } },
  (g, u) => { for (const r of [0.2, 0.27, 0.34]) { g.moveTo(u * (0.54 - r), -u * 0.98); g.arc(u * 0.54, -u * 0.98, u * r, Math.PI, 0); } },
  (g, u) => { g.moveTo(u * 0.58, -u * 0.48); g.lineTo(u * 0.58, -u * 0.68); g.moveTo(u * 0.75, -u * 0.8); g.arc(u * 0.58, -u * 0.8, u * 0.16, 0, TAU); },
  (g, u, k) => { for (const x of [-0.26, 0]) { const y = -1.24 + Math.sin(k + x * 9) * 0.03; g.moveTo(u * (x - 0.09), u * y); g.quadraticCurveTo(u * (x - 0.04), u * (y - 0.07), u * x, u * y); g.quadraticCurveTo(u * (x + 0.04), u * (y - 0.07), u * (x + 0.09), u * y); } },
];
const CHALKS = ['#ffe066', '#ff9ec7', '#ff9ec7', '#8fe3ff', '#a8ec7a', '#ffffff'];
/** A green board on its stand: every chalk that comes draws one thing more, and at the end the drawing moves. */
HOMES.slate = {
  shadow: 0.9,
  rest: (i) => [-0.62 + (i % 6) * 0.25, -0.33 - Math.floor(i / 6) * 0.05, (i % 2 ? 0.06 : -0.05), 0.3],
  draw(g, u, p, things, { n, now, still, won, bounce }) {
    const w = p.wood;
    g.strokeStyle = w.deep; g.lineWidth = u * 0.1; g.lineCap = 'round'; g.beginPath(); for (const k of [-1, 1]) { g.moveTo(k * u * 0.5, -u * 0.5); g.lineTo(k * u * 0.74, -u * 0.02); } g.stroke();
    g.fillStyle = w.deep; g.beginPath(); g.roundRect(-u * 0.96, -u * 1.5, u * 1.92, u * 1.16, u * 0.08); g.fill();
    g.fillStyle = w.face; g.beginPath(); g.roundRect(-u * 0.96, -u * 1.53, u * 1.92, u * 1.14, u * 0.08); g.fill();
    g.fillStyle = '#2f6b57'; g.beginPath(); g.roundRect(-u * 0.86, -u * 1.44, u * 1.72, u * 0.98, u * 0.04); g.fill();
    g.fillStyle = 'rgb(255 255 255 / 0.06)'; g.beginPath(); g.ellipse(-u * 0.2, -u * 1, u * 0.6, u * 0.22, -0.3, 0, TAU); g.fill();
    g.lineWidth = Math.max(1.6, u * 0.036); g.lineJoin = 'round';
    for (let i = 0; i < Math.min(DRAWN.length, n); i++) {
      g.strokeStyle = CHALKS[i]!; g.globalAlpha = i === n - 1 ? 1 - bounce * 0.8 : 1;
      g.beginPath(); DRAWN[i]!(g, u, won && !still ? now / 260 : 0); g.stroke();
    }
    g.globalAlpha = 1;
    g.fillStyle = w.deep; g.beginPath(); g.roundRect(-u * 0.9, -u * 0.4, u * 1.8, u * 0.11, u * 0.03); g.fill(); g.fillStyle = w.light; g.beginPath(); g.roundRect(-u * 0.9, -u * 0.42, u * 1.8, u * 0.07, u * 0.03); g.fill();
    things();
  },
};
/** A round tray of plaster: the pieces of clay are laid in it as the petals of a flower. */
HOMES.mosaic = {
  shadow: 1.02,
  rest: (i) => { const a = -Math.PI / 2 + ((i * 5) % 6) * (TAU / 6) + (i >= 6 ? 0.5 : 0); const k = i >= 6 ? 0.4 : 0.56; return [Math.cos(a) * k, -0.36 + Math.sin(a) * k * 0.52, Math.atan2(Math.sin(a) * 0.62, Math.cos(a)), 0.5]; },
  draw(g, u, p, things, { n, now, still, won }) {
    for (const [rx, ry, y, c] of [[1, 0.6, -0.28, p.wood.deep], [1, 0.6, -0.36, p.wood.face], [0.9, 0.52, -0.36, p.wood.shade], [0.88, 0.5, -0.34, p.plate.face]] as const) oval(g, 0, y * u, rx * u, ry * u, c);
    // small blue stones round its edge
    for (let i = 0; i < 22; i++) { const a = (i / 22) * TAU; oval(g, Math.cos(a) * u * 0.79, -u * 0.34 + Math.sin(a) * u * 0.44, u * 0.052, u * 0.04, i % 2 ? p.sky.face : p.sky.light, a); }
    things();
    const beat = won && !still ? 1 + 0.08 * Math.sin(now / 150) : 1;
    oval(g, 0, -u * 0.35, u * 0.17 * beat, u * 0.115 * beat, '#d99a00'); oval(g, 0, -u * 0.375, u * 0.17 * beat, u * 0.11 * beat, '#ffc800'); if (n > 5 || won) { g.fillStyle = '#8a5a00'; g.beginPath(); for (const k of [-1, 1]) { g.moveTo(k * u * 0.06 + u * 0.018, -u * 0.4); g.arc(k * u * 0.06, -u * 0.4, u * 0.018, 0, TAU); } g.fill(); g.strokeStyle = '#8a5a00'; g.lineWidth = u * 0.02; g.lineCap = 'round'; g.beginPath(); g.arc(0, -u * 0.38, u * 0.06, 0.4, Math.PI - 0.4); g.stroke(); }
  },
};

/** A workbench of broad planks, with splashes of paint and a few strokes of chalk. */
function bench(g: G, l: Layout, p: Palette, x0: number, x1: number, bottom: number): void {
  const { back, front, half } = l; const w = p.wood; const wide = x1 - x0; const s = half * 0.05;
  const rows = 4; const edge = (r: number) => back + (front - back) * (r / rows) ** 1.25;
  g.fillStyle = w.deep; g.fillRect(x0, front, wide, bottom - front);
  g.fillStyle = w.shade; g.fillRect(x0, front, wide, Math.max(0, bottom - front - s * 1.4));
  for (let r = 0; r < rows; r++) {
    const y = edge(r); const h = edge(r + 1) - y;
    g.fillStyle = r % 2 ? w.face : w.light; g.fillRect(x0, y, wide, h);
    g.strokeStyle = w.shade; g.globalAlpha = 0.55; g.lineWidth = 1.6; g.lineCap = 'round'; g.beginPath();
    for (let i = 0; i < wide / (s * 5); i++) { const x = x0 + (i + noise(i + r * 20)) * s * 5; const yy = y + h * (0.2 + 0.6 * noise(i + r * 20 + 9)); g.moveTo(x, yy); g.quadraticCurveTo(x + s * 1.6, yy - h * 0.08, x + s * (2 + 2 * noise(i + r)), yy); if (i % 6 === 2) { g.moveTo(x + s * 0.5, yy + h * 0.16); g.ellipse(x, yy + h * 0.16, s * 0.5, h * 0.09, 0, 0, TAU); } }
    g.stroke(); g.globalAlpha = 1;
    g.fillStyle = w.deep; g.fillRect(x0, y, wide, r ? 2 : 4);
  }
  g.fillStyle = w.deep; g.fillRect(x0, front, wide, 4);
  for (let i = 0; i < wide / (s * 9); i++) { const x = x0 + (i + noise(i + 70)) * s * 9; const y = back + (front - back) * (0.12 + 0.8 * noise(i + 80)); const c = p.party[i % p.party.length]!; g.globalAlpha = 0.6; for (let k = 0; k < 4; k++) oval(g, x + (noise(i * 5 + k) - 0.5) * s * 3, y + (noise(i * 5 + k + 2) - 0.5) * s * 1.2, s * (0.2 + 0.5 * noise(i * 5 + k + 3)), s * (0.12 + 0.26 * noise(i * 5 + k + 3)), c); g.globalAlpha = 1; }
}
PLACES[7] = {
  hue: 'gold', ground: bench,
  homes: { ciocolata: 'plate', biscuit: 'plate', covrig: 'plate', grisina: 'plate' },
  scenes: [
    { seed: 71, season: 'autumn', hour: 'day', props: [{ what: 'barn', side: 1, at: 0.8, tall: 1.2, back: true }, { what: 'kite', side: -1, at: 0.7, tall: 0.6, back: true, up: 1 }, { what: 'fence', side: -1, at: 0.8, tall: 0.5, back: true }, { what: 'hay', side: 1, at: 1.9, tall: 0.6, back: true, wide: true }, { what: 'apple', side: -1, at: 1.8, tall: 1.4, back: true, wide: true }] },
    { seed: 78, season: 'autumn', hour: 'warm', mountains: true, props: [{ what: 'windmill', side: -1, at: 0.7, tall: 1.5, back: true }, { what: 'stall', side: 1, at: 0.8, tall: 1, back: true }, { what: 'tree', side: 1, at: 1.9, tall: 1.4, back: true, wide: true }, { what: 'hay', side: -1, at: 1.8, tall: 0.6, back: true, wide: true }] },
  ],
  // paper planes; at the end a rainbow is drawn right across the sky with chalk
  air(g, l, p, now, still, won) {
    if (won > 0) {
      const R = Math.min(l.w * 0.46, l.half * 1.35); const cy = l.friends[0].y + l.friends[0].u * 0.6;
      g.lineCap = 'round'; g.lineWidth = Math.max(5, l.half * 0.045);
      [0, 4, 1, 5, 2, 3].forEach((c, i) => { const to = clamp01(won * 1.6 - i * 0.12); if (to <= 0) return; g.strokeStyle = p.party[c]!; for (const [a, d] of [[0.3, 1.4], [0.85, 0]] as const) { g.globalAlpha = a; g.beginPath(); g.ellipse(l.cx, cy + d, R - i * l.half * 0.055, (R - i * l.half * 0.055) * 0.82, 0, Math.PI, Math.PI * (1 + to)); g.stroke(); } });
      g.globalAlpha = 1;
    }
    for (let i = 0; i < 2; i++) {
      const t = (still ? 0.3 + i * 0.4 : now / 17000 + i * 0.5) % 1; const s = l.half * 0.07; const x = l.cx + (i ? 1 - t * 2 : t * 2 - 1) * l.w * 0.62; const y = l.friends[0].y - l.friends[0].u * (1.7 + i * 0.5) + (still ? 0 : Math.sin(now / 900 + i) * s);
      g.save(); g.translate(x, y); g.scale(i ? -1 : 1, 1); g.rotate(-0.1);
      g.fillStyle = p.plate.light; g.beginPath(); g.moveTo(s * 1.3, 0); g.lineTo(-s, -s * 0.55); g.lineTo(-s * 0.5, 0); g.closePath(); g.fill(); g.fillStyle = p.plate.deep; g.beginPath(); g.moveTo(s * 1.3, 0); g.lineTo(-s * 0.5, 0); g.lineTo(-s * 0.72, s * 0.5); g.closePath(); g.fill();
      g.restore();
    }
  },
};

/* ---------------- their voices ---------------- */

VOICES.creta = { rise: 0.3, creak: [['clack', { pitch: 0.8, strong: 0.1, long: 0.02 }], ['cloth', { hz: 1500, long: 0.03, gain: 0.4 }]], snap: [['clack', { pitch: 0.85, strong: 0.7 }], ['knock', { pitch: 1.55, strong: 0.5, long: 0.05 }], ['gravel', { hz: 1200, long: 0.08, gain: 0.7, delay: 0.03 }]] };
VOICES.lut = { rise: 0.4, creak: [['gravel', { hz: 1000, long: 0.025, gain: 0.8 }], ['pot', { pitch: 0.85, delay: 0.008, strong: 0.1, gain: 0.8, long: 0.015 }]], snap: [['pot', { pitch: 0.75, strong: 0.8 }], ['crack', { pitch: 0.7, strong: 0.6, gain: 0.55, delay: 0.004 }], ['pot', { pitch: 1.1, strong: 0.3, gain: 0.5, delay: 0.07, long: 0.1 }], ['pot', { pitch: 1.3, strong: 0.2, gain: 0.3, delay: 0.13, long: 0.1 }]] };
