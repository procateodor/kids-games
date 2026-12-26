import { TAU, clamp, clamp01, lerp, noise } from '../../../kit/canvas';
import type { Thing } from '../../engine/types';
import { ARTS, LIGHT, band, outline, stuff, type Body, type G, type Stuff } from '../brush';
import { HOMES, oval, six } from '../homes';
import { glow, vessel } from '../vessels';
import { PLACES } from '../scene';
import { VOICES } from '../../ui/sound';

/** The fireflies' night: the light sticks, that shine once they are snapped, the firefly, and the lamp they fill. */

/** Soft light round a stick that shines. */
function halo(g: G, o: Body, s: Stuff): void {
  if (!o.brokenA && !o.brokenB) return;
  g.fillStyle = s.light;
  const a0 = g.globalAlpha;
  for (const [grow, a] of [[1.3, 0.14], [0.75, 0.2], [0.34, 0.28]] as const) { g.globalAlpha = a0 * a; outline(g, o, o.H * grow); g.fill(); }
  g.globalAlpha = a0;
}
function tube(g: G, o: Body, s: Stuff): void {
  const { H, A, seed, curve: c } = o; const lit = o.brokenA || o.brokenB;
  if (!lit) { g.fillStyle = '#c3cfe8'; g.beginPath(); band(g, o, -1, 1, -1.2, 1.2); g.fill(); }
  g.fillStyle = lit ? s.shade : '#93a4cc'; g.beginPath(); band(g, o, -1, 1, 0.42, 1.2); g.fill();
  // what sleeps in it, a thread of colour, and the stars that drift there
  g.fillStyle = lit ? s.insideLight : s.shade; g.globalAlpha = lit ? 1 : 0.7; g.beginPath(); band(g, o, -0.9, 0.9, lit ? -0.4 : -0.2, lit ? 0.36 : 0.2, true); g.fill(); g.globalAlpha = 1;
  g.fillStyle = lit ? '#ffffff' : s.light;
  g.beginPath();
  for (let i = 0; i < 9; i++) { const u = -0.8 + i * 0.2 + noise(seed + i) * 0.08; if (u < o.a + 0.03 || u > o.b - 0.03) continue; c.at(u, (noise(seed + i + 20) - 0.5) * H * 0.7); const r = H * (0.1 + 0.1 * noise(seed + i + 40)); for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; const d = k % 2 ? r * 0.36 : r * 1.3; if (k) g.lineTo(c.x + Math.cos(a) * d, c.y + Math.sin(a) * d); else g.moveTo(c.x + d, c.y); } g.closePath(); }
  g.fill();
  g.fillStyle = 'rgb(255 255 255 / 0.75)'; g.beginPath(); band(g, o, -0.86, -0.2, -0.72, -0.5, true); band(g, o, -0.1, 0.84, -0.72, -0.54, true); g.fill();
  // a wooden cap at each end
  for (const [at, on] of [[-1, o.a < -0.99], [1, o.b > 0.99]] as const) {
    if (!on) continue;
    g.fillStyle = '#b06fe0'; g.beginPath(); band(g, o, Math.min(at, at - (at * H * 1.1) / A), Math.max(at, at - (at * H * 1.1) / A), -1.2, 1.2); g.fill();
    g.fillStyle = '#8747ba'; g.beginPath(); band(g, o, Math.min(at, at - (at * H * 1.1) / A), Math.max(at, at - (at * H * 1.1) / A), 0.35, 1.2); g.fill();
  }
}
ARTS.lumina = {
  ink: '#0e6f6a', thick: 0.12, turn: 0.55, hinge: [0.16, 0.8], home: 'lamp', s: stuff('b9fff0 5ff0d0 2cc4ae 0f7d78 baffef 6ff3da ffffff 0f7d78', 'b9fff0 ffffff 5ff0d0 ffe066'), shard: 1.1,
  r: (u) => (Math.abs(u) > 0.9 ? 1.12 : 0.96), soft: 0.7, tear: [0.4, 0.06, 3], out: 0.6, mouth: 0.5, back: (g, o, s) => halo(g, o, s), skin: tube,
};

/** The firefly, its light on the skin under it. */
LIGHT.draw = (g: G, o: Body, crease: number, t: Readonly<Thing>, now: number, still: boolean): void => {
  const u = t.light;
  const gone = clamp01((1.4 - Math.abs(u)) / 0.2);
  const place = clamp(crease + u, -1.35, 1.35);
  const c = o.curve.at(place, -o.H * 2.1);
  const r = Math.max(9, Math.min(17, o.H * 0.6));
  const y = c.y + (still ? 0 : Math.sin(now / 90) * r * 0.25);
  const x = c.x;
  const spot = o.curve.at(clamp(place, -1, 1), -o.H * 0.2);
  g.fillStyle = '#fff3a0';
  if (Math.abs(place) < 1.02) for (const [size, al] of [[1.5, 0.16], [1.0, 0.2], [0.6, 0.24]] as const) { g.globalAlpha = al * (t.lit ? 1.7 : 1); g.beginPath(); g.ellipse(spot.x, spot.y, o.H * size, o.H * size * 0.86, spot.turn, 0, TAU); g.fill(); }
  for (const [size, al] of [[3.2, 0.14], [2.2, 0.2], [1.45, 0.32]] as const) { g.globalAlpha = al * gone * (t.lit ? 1.5 : 1); g.beginPath(); g.arc(x, y + r * 0.4, r * size, 0, TAU); g.fill(); }
  g.globalAlpha = gone;
  bug(g, x, y, r, still ? 0.3 : Math.sin(now / 24) * 0.5);
  g.globalAlpha = 1;
};
function bug(g: G, x: number, y: number, r: number, flap: number): void {
  g.fillStyle = 'rgb(255 255 255 / 0.85)';
  g.beginPath(); g.ellipse(x - r * 0.62, y - r * 0.5, r * 0.72, r * 0.32, 0.5 + flap, 0, TAU); g.ellipse(x + r * 0.62, y - r * 0.5, r * 0.72, r * 0.32, -0.5 - flap, 0, TAU); g.fill();
  oval(g, x, y - r * 0.1, r * 0.42, r * 0.62, '#5b3a1c'); oval(g, x, y + r * 0.46, r * 0.42, r * 0.5, '#ffd900');
  g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x - r * 0.15, y - r * 0.36, r * 0.13, 0, TAU); g.arc(x + r * 0.17, y - r * 0.36, r * 0.13, 0, TAU); g.fill();
  g.fillStyle = '#1d1a22'; g.beginPath(); g.arc(x - r * 0.13, y - r * 0.34, r * 0.07, 0, TAU); g.arc(x + r * 0.19, y - r * 0.34, r * 0.07, 0, TAU); g.fill();
}

/** A lamp of clear glass on a wooden foot; the more sticks stand in it, the further it shines. */
HOMES.lamp = {
  shadow: 0.74, stand: true, tall: 1.5,
  light: (g, u, _p, { n, now, still, won, bounce }) => { const lit = Math.min(1, n * 0.15) * (won ? 1.3 : 1) + bounce * 0.12; if (n) glow(g, 0, -u * 0.7, u * (0.9 + 1.5 * lit), '#8dffe6', (0.5 + 0.6 * lit) * (still ? 1 : 1 + 0.05 * Math.sin(now / 240))); },
  rest: six([[-0.16, -0.72, -1.72, 0.92], [0.16, -0.72, -1.42, 0.92], [-0.02, -0.76, -1.56, 0.92], [-0.28, -0.68, -1.82, 0.86], [0.28, -0.68, -1.32, 0.86], [0.06, -0.72, -1.62, 0.9]]),
  draw(g, u, p, things) {
    g.strokeStyle = p.stone.deep; g.lineWidth = u * 0.055; g.beginPath(); g.ellipse(0, -u * 1.38, u * 0.34, u * 0.36, 0, Math.PI, TAU); g.stroke();
    oval(g, 0, -u * 0.05, u * 0.62, u * 0.15, p.wood.deep); oval(g, 0, -u * 0.1, u * 0.62, u * 0.15, p.wood.face); oval(g, -u * 0.12, -u * 0.13, u * 0.36, u * 0.06, p.wood.light);
    const body = () => vessel(g, u * 0.44, u * 0.5, -u * 1.36, -u * 0.12, u * 0.2);
    body(); g.fillStyle = p.glass; g.fill();
    things();
    body(); g.globalAlpha = 0.45; g.fillStyle = p.glass; g.fill(); g.globalAlpha = 1;
    body(); g.strokeStyle = p.glassEdge; g.lineWidth = Math.max(1.5, u * 0.045); g.lineJoin = 'round'; g.stroke();
    g.strokeStyle = p.shine; g.lineCap = 'round'; g.lineWidth = u * 0.055; g.beginPath(); g.moveTo(-u * 0.34, -u * 1.16); g.lineTo(-u * 0.38, -u * 0.72); g.stroke();
    g.fillStyle = p.stone.deep; g.beginPath(); g.roundRect(-u * 0.5, -u * 1.46, u, u * 0.15, u * 0.05); g.fill(); g.fillStyle = p.stone.face; g.beginPath(); g.roundRect(-u * 0.5, -u * 1.48, u, u * 0.11, u * 0.05); g.fill();
  },
};

/** The `i`th light of a heart of lights, about (0, 0). */
const heart = (t: number): readonly [number, number] => [0.96 * Math.sin(t) ** 3, -(0.78 * Math.cos(t) - 0.3 * Math.cos(2 * t) - 0.12 * Math.cos(3 * t) - 0.06 * Math.cos(4 * t))];
PLACES[6] = {
  hue: 'blue',
  homes: { ciocolata: 'plate', biscuit: 'plate', grisina: 'plate', covrig: 'plate' },
  // the night's own cloth: deep, with stars of two sizes
  cover(g, { x0, x1, y0, y1, rows, many, cell, flat, c, at, edge }) {
    g.fillStyle = c.hem; g.fillRect(x0, y0, x1 - x0, y1 - y0);
    g.fillStyle = c.deep; g.beginPath();
    const star = (x: number, y: number, r: number) => { for (let k = 0; k < 10; k++) { const a = (k / 10) * TAU - Math.PI / 2; const d = k % 2 ? r * 0.45 : r; const px = x + Math.cos(a) * d; const py = y + Math.sin(a) * d * (flat ? 0.55 : 0.95); if (k) g.lineTo(px, py); else g.moveTo(px, py); } g.closePath(); };
    for (let r = 0; r < rows; r++) for (let i = -many; i < many; i++) { const y = (edge(r) + edge(r + 1)) / 2; if ((i + r) % 2) star(at(i * 2 + (r % 2), y), y, cell * 0.2); }
    g.fill(); g.fillStyle = '#ffe58a'; g.beginPath();
    for (let r = 0; r < rows; r++) for (let i = -many; i < many; i++) { const y = (edge(r) + edge(r + 1)) / 2; if (!((i + r) % 2)) star(at(i * 2 + (r % 2), y), y, cell * 0.34); }
    g.fill();
  },
  scenes: [
    { seed: 63, season: 'summer', hour: 'dusk', night: true, lake: true, props: [{ what: 'reeds', side: -1, at: 0.45, tall: 0.9, back: true }, { what: 'boat', side: 1, at: 0.8, tall: 0.7, back: true }, { what: 'tree', side: 1, at: 1.8, tall: 1.4, back: true, wide: true }, { what: 'lantern', side: -1, at: 1.6, tall: 0.9, back: true, wide: true }] },
    { seed: 66, season: 'summer', hour: 'dusk', night: true, mountains: true, props: [{ what: 'telescope', side: 1, at: 0.6, tall: 0.9, back: true }, { what: 'pine', side: -1, at: 0.5, tall: 1.6, back: true }, { what: 'tent', side: -1, at: 1.7, tall: 0.9, back: true, wide: true }, { what: 'pine', side: 1, at: 1.7, tall: 1.4, back: true, wide: true }] },
  ],
  // fireflies wander over the grass; when the lamp is full they come together and make a heart
  air(g, l, _p, now, still, won) {
    const n = 22; const e = won * won * (3 - 2 * won); const R = Math.min(l.half * 0.42, l.friends[0].u * 1.5); const cy = l.friends[0].y - l.friends[0].u * 1.9;
    for (let i = 0; i < n; i++) {
      const t = still ? 0 : now / 1000; const w = l.w * 0.5;
      const fx = l.cx + (noise(i * 3) * 2 - 1) * w + Math.sin(t * (0.3 + noise(i) * 0.4) + i) * l.half * 0.2; const fy = l.back * (0.3 + 0.6 * noise(i * 3 + 1)) + Math.sin(t * (0.5 + noise(i + 7) * 0.5) + i * 2) * l.half * 0.08;
      const [hx, hy] = heart((i / n) * TAU);
      const x = lerp(fx, l.cx + hx * R, e); const y = lerp(fy, Math.max(R, cy) + hy * R, e);
      const k = won > 0.95 ? 1 : 0.45 + 0.55 * (still ? 0.6 : Math.max(0, Math.sin(t * 1.7 + i * 2.4)));
      const r = 2 + noise(i + 50) * 1.2 + e * 1.4;
      g.fillStyle = '#ffe066'; g.globalAlpha = 0.2 * k; g.beginPath(); g.arc(x, y, r * 3.4, 0, TAU); g.fill(); g.globalAlpha = k; g.fillStyle = '#fff3a0'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    }
    g.globalAlpha = 1;
  },
};

/* ---------------- their voices ---------------- */

VOICES.lumina = { rise: 0.25, creak: [['cloth', { hz: 700, long: 0.025, gain: 0.6 }], ['clink', { pitch: 0.63, delay: 0.01, strong: 0.1, gain: 0.7, long: 0.012 }]], snap: [['clack', { pitch: 0.75, strong: 0.7 }], ['pop', { pitch: 1, strong: 0.4, gain: 0.6 }], ['bell', { step: 5, strong: 0.3, gain: 0.8, delay: 0.03 }], ['bell', { step: 7, strong: 0.3, gain: 0.5, delay: 0.1 }], ['sparkle', { gain: 0.6, delay: 0.1 }]] };
