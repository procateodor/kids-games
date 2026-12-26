import { TAU, clamp01, noise } from '../../../kit/canvas';
import { CALM_FACE, FRIENDS, drawFriend, type FriendFace } from '../../../kit/cast';
import { ARTS, band, mark, radius, stuff, within, type Body, type G, type Stuff } from '../brush';
import { FIBRES } from '../fibres';
import { HOMES, oval, six } from '../homes';
import { PLACES } from '../scene';
import { VOICES } from '../../ui/sound';

/** The great feast: spaghetti by the bundle and hazelnuts in their shells, the pot and the cake, and everybody at the table. */

const STRANDS = 7;
function pasta(g: G, o: Body, s: Stuff): void {
  const { H, seed, curve: c } = o;
  g.fillStyle = s.deep; g.beginPath(); band(g, o, -1, 1, -1.3, 1.3); g.fill();
  g.lineCap = 'butt';
  // the strands side by side, each round, one or two a little shorter
  for (let pass = 0; pass < 3; pass++) {
    g.strokeStyle = pass === 0 ? s.shade : pass === 1 ? s.face : s.light; g.lineWidth = H * (pass === 0 ? 0.32 : pass === 1 ? 0.24 : 0.07);
    g.beginPath();
    for (let i = 0; i < STRANDS; i++) {
      const f = -0.86 + (i / (STRANDS - 1)) * 1.72 - (pass === 2 ? 0.07 : 0);
      const u0 = -1 + noise(seed + i) * 0.05; const u1 = 1 - noise(seed + i + 9) * 0.05;
      for (let k = 0; k <= 16; k++) { const u = u0 + ((u1 - u0) * k) / 16; c.at(u, f * radius(o, u)); if (k) g.lineTo(c.x, c.y); else g.moveTo(c.x, c.y); }
    }
    g.stroke();
  }
}
/** The ribbon that keeps the bundle together, with its bow. */
function ribbon(g: G, o: Body, _s: Stuff, sway: number): void {
  if (!within(o, -0.5, 0.08)) return;
  const { H, A, curve: c } = o; const r = radius(o, -0.5); const w = (H * 0.34) / A;
  for (const [color, d] of [['#b3243c', 0.1], ['#ff4b5c', 0]] as const) { g.fillStyle = color; g.beginPath(); c.at(-0.5 - w, -r * 1.06); g.moveTo(c.x, c.y); c.at(-0.5 + w, -r * 1.06); g.lineTo(c.x, c.y); c.at(-0.5 + w, r * (1.06 + d)); g.lineTo(c.x, c.y); c.at(-0.5 - w, r * (1.06 + d)); g.lineTo(c.x, c.y); g.closePath(); g.fill(); }
  c.at(-0.5, -r * 1.04); g.save(); g.translate(c.x, c.y); g.rotate(c.turn);
  for (const k of [-1, 1]) {
    g.save(); g.rotate(k * (0.1 + sway * 0.4)); g.fillStyle = '#ff4b5c'; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(k * H * 0.5, -H * 1.1, k * H * 1.5, -H * 0.9, k * H * 1.2, -H * 0.1); g.quadraticCurveTo(k * H * 0.7, H * 0.1, 0, 0); g.fill();
    g.fillStyle = '#b3243c'; g.beginPath(); g.moveTo(k * H * 0.2, -H * 0.1); g.quadraticCurveTo(k * H * 0.8, -H * 0.66, k * H * 0.96, -H * 0.24); g.closePath(); g.fill(); g.restore();
  }
  oval(g, 0, -H * 0.06, H * 0.26, H * 0.24, '#ff7a86'); g.restore();
}
ARTS.paste = {
  ink: '#9a6a00', thick: 0.14, turn: 0.95, hinge: [0.06, 0.34], home: 'pot', s: stuff('fff3b0 f7d45a d9a92c a87812 fff0b0 f0cd62 fffbe0 a87812', 'f7d45a fff3b0 d9a92c f7d45a'), shard: 3.4, strands: FIBRES, mouth: 0.7,
  r: (u) => 0.86 + 0.26 * (Math.abs(u + 0.18) ** 1.6), tear: [1.6, 0, 7, true], out: 0, skin: pasta, front: ribbon,
};

function shell(g: G, o: Body, s: Stuff): void {
  const { H, A, curve: c } = o;
  g.fillStyle = s.shade; g.beginPath(); band(g, o, -1, 1, 0.34, 1.2); g.fill();
  g.fillStyle = s.deep; g.beginPath(); band(g, o, -1, 1, 0.74, 1.2); g.fill();
  // its stripes run from end to end
  g.strokeStyle = s.deep; g.globalAlpha = 0.4; g.lineWidth = Math.max(1.4, H * 0.035); g.lineCap = 'round'; g.beginPath(); for (const f of [-0.66, -0.36, -0.06, 0.24, 0.54]) mark(g, o, -0.9, f, 0.92, f * 0.9, 0); g.stroke(); g.globalAlpha = 1;
  g.fillStyle = s.light; g.beginPath(); band(g, o, -0.62, 0.1, -0.74, -0.5, true); band(g, o, 0.2, 0.44, -0.7, -0.5, true); g.fill();
  // the pale, rough end where it sat in its cup
  if (o.a < -0.9) { g.fillStyle = '#e9cfa2'; g.beginPath(); for (let i = 0; i <= 12; i++) { const f = -1.1 + (i / 12) * 2.2; c.at(-0.7 + 0.1 * f * f + (i % 2 ? 0.02 : 0), f * H); if (i) g.lineTo(c.x, c.y); else g.moveTo(c.x, c.y); } c.at(-1.1, H * 1.2); g.lineTo(c.x, c.y); c.at(-1.1, -H * 1.2); g.lineTo(c.x, c.y); g.closePath(); g.fill(); }
  if (o.b > 0.9) { c.at(0.97, 0); oval(g, c.x, c.y, H * 0.09, H * 0.16, s.deep, c.turn); }
  void A;
}
/** The green cup it grew in, frilled, behind its left end. */
function husk(g: G, o: Body): void {
  if (o.a > -0.9) return;
  const { H, curve: c } = o;
  for (const [color, k] of [['#5a9a14', 1], ['#8ccf2f', 0.84]] as const) {
    // five soft lobes, each a leaf of the frill
    g.fillStyle = color; g.beginPath(); c.at(-0.42, 0); const { x, y } = c;
    for (let i = 0; i < 5; i++) { const a0 = Math.PI * (0.5 + i / 5); const a1 = a0 + Math.PI / 5; const am = (a0 + a1) / 2; const at = (a: number, r: number) => [x + Math.cos(a) * H * r * k, y + Math.sin(a) * H * r * k] as const; if (!i) g.moveTo(...at(a0, 0.98)); g.bezierCurveTo(...at(a0 + 0.06, 1.34), ...at(am - 0.1, 1.3), ...at(am, 1.42 - 0.1 * (i % 2))); g.bezierCurveTo(...at(am + 0.1, 1.3), ...at(a1 - 0.06, 1.34), ...at(a1, 0.98)); }
    g.closePath(); g.fill();
  }
}
ARTS.aluna = {
  thick: 0.66, past: [0.45, 0.1], turn: 0.24, hinge: [0.7, 0.96], home: 'cake', s: stuff('e0a164 b8733a 96562a 663414 f7e3bd dcb784 fff6e0 663414', 'b8733a f7e3bd 96562a e0a164'), shard: 1.4,
  r: (u) => Math.sqrt(Math.max(0, 1 - Math.abs(u) ** 2.5)) * (1 - 0.06 * u), tear: [0.16, 0.05, 6], out: 0.16, mouth: 0.24, back: husk, skin: shell,
  // the kernel, whole in one half and its hollow in the other
  core: (g, o, place, _s, r) => { const c = place(0.02, 0.2); oval(g, c.x, c.y, r * 0.3, r * 0.6, '#c98f4c', c.turn); oval(g, c.x - r * 0.03, c.y - r * 0.05, r * 0.24, r * 0.52, '#f3cf96', c.turn); oval(g, c.x - r * 0.07, c.y - r * 0.22, r * 0.08, r * 0.2, '#fff0d2', c.turn); },
};

/** The big pot: what goes into it stands at its rim, and it steams. */
HOMES.pot = {
  shadow: 0.9, stand: true,
  rest: six([[-0.4, -0.88, -1.86, 0.8], [0.4, -0.88, -1.28, 0.8], [-0.14, -0.94, -1.66, 0.8], [0.14, -0.94, -1.48, 0.8], [-0.28, -0.88, -1.76, 0.8], [0.28, -0.88, -1.38, 0.8]]),
  draw(g, u, p, things, { n, now, still, won }) {
    const b = p.berry;
    for (const k of [-1, 1]) { g.strokeStyle = b.deep; g.lineWidth = u * 0.12; g.beginPath(); g.ellipse(k * u * 0.8, -u * 0.52, u * 0.14, u * 0.13, 0, 0, TAU); g.stroke(); }
    oval(g, 0, -u * 0.72, u * 0.78, u * 0.2, b.deep); oval(g, 0, -u * 0.7, u * 0.7, u * 0.16, '#f2b233');
    if (!still) { g.fillStyle = '#ffd97a'; g.beginPath(); for (let i = 0; i < 5; i++) { const t = (now / 900 + noise(i)) % 1; const r = u * 0.05 * Math.sin(t * Math.PI); const x = (noise(i + 9) - 0.5) * u; g.moveTo(x + r, -u * 0.7); g.ellipse(x, -u * 0.7, r, r * 0.5, 0, 0, TAU); } g.fill(); }
    things();
    g.fillStyle = b.shade; g.beginPath(); g.ellipse(0, -u * 0.7, u * 0.78, u * 0.2, 0, Math.PI, 0, true); g.lineTo(u * 0.74, -u * 0.16); g.quadraticCurveTo(u * 0.7, u * 0.02, u * 0.46, u * 0.02); g.lineTo(-u * 0.46, u * 0.02); g.quadraticCurveTo(-u * 0.7, u * 0.02, -u * 0.74, -u * 0.16); g.closePath(); g.fill();
    g.fillStyle = b.face; g.beginPath(); g.ellipse(0, -u * 0.7, u * 0.78, u * 0.2, 0, Math.PI, 0, true); g.lineTo(u * 0.74, -u * 0.22); g.quadraticCurveTo(u * 0.7, -u * 0.07, u * 0.46, -u * 0.06); g.lineTo(-u * 0.46, -u * 0.06); g.quadraticCurveTo(-u * 0.7, -u * 0.07, -u * 0.74, -u * 0.22); g.closePath(); g.fill();
    g.fillStyle = p.plate.light; g.beginPath(); for (let i = -3; i <= 3; i++) { const x = i * u * 0.2; const y = -u * (0.28 - Math.abs(i) * 0.016); g.moveTo(x + u * 0.05, y); g.arc(x, y, u * 0.05, 0, TAU); } g.fill();
    oval(g, -u * 0.5, -u * 0.36, u * 0.05, u * 0.14, b.light, 0.1);
    if (!n || still) return;
    g.strokeStyle = p.snow.light; g.lineCap = 'round'; g.lineWidth = u * 0.07;
    for (const k of [0, 1, 2]) { const t = (now / 2800 + k / 3) % 1; g.globalAlpha = (won ? 0.7 : 0.45) * Math.sin(t * Math.PI); const x = (k - 1) * u * 0.36; const y = -u * (0.95 + t * 0.8); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + u * 0.12, y - u * 0.13, x, y - u * 0.26); g.quadraticCurveTo(x - u * 0.12, y - u * 0.39, x, y - u * 0.52); g.stroke(); }
    g.globalAlpha = 1;
  },
};
/** The cake on its stand: nuts and chocolate are set on top of the cream. */
HOMES.cake = {
  shadow: 0.7, stand: true,
  rest: six([[-0.42, -1.06, -1.7, 0.36], [0.42, -1.06, -1.44, 0.36], [0, -1.12, -1.57, 0.4], [-0.2, -1.02, -1.64, 0.36], [0.22, -1.02, -1.5, 0.36], [0, -0.98, -1.57, 0.36]]),
  draw(g, u, p, things, { now, still, won }) {
    oval(g, 0, -u * 0.04, u * 0.44, u * 0.12, p.plate.deep); g.fillStyle = p.plate.shade; g.fillRect(-u * 0.1, -u * 0.3, u * 0.2, u * 0.26);
    oval(g, 0, -u * 0.28, u * 0.96, u * 0.22, p.plate.deep); oval(g, 0, -u * 0.33, u * 0.96, u * 0.22, p.plate.light);
    const layer = (y: number, h: number, c: string) => { g.fillStyle = c; g.beginPath(); g.moveTo(-u * 0.72, u * y); g.lineTo(-u * 0.72, u * (y + h)); g.ellipse(0, u * (y + h), u * 0.72, u * 0.17, 0, Math.PI, 0, true); g.lineTo(u * 0.72, u * y); g.ellipse(0, u * y, u * 0.72, u * 0.17, 0, 0, Math.PI); g.closePath(); g.fill(); };
    layer(-0.88, 0.52, '#c98545'); layer(-0.72, 0.09, '#ff8fb8'); layer(-0.5, 0.06, '#fff1d6');
    // cream over the top, running down
    const cream = p.plate.light; oval(g, 0, -u * 0.9, u * 0.75, u * 0.19, cream);
    g.fillStyle = cream; g.beginPath(); for (let i = 0; i < 9; i++) { const a = Math.PI * ((i + 0.5) / 9); const x = Math.cos(a) * u * 0.7; const y = -u * 0.9 + Math.sin(a) * u * 0.17; const h = u * (0.1 + 0.13 * noise(i + 3)); g.roundRect(x - u * 0.075, y - u * 0.04, u * 0.15, h, u * 0.07); } g.fill();
    oval(g, 0, -u * 0.88, u * 0.6, u * 0.12, p.plate.face);
    things();
    for (const k of [-1, 0, 1]) { const x = k * u * 0.3; const y = -u * (0.76 - Math.abs(k) * 0.02); oval(g, x, y, u * 0.09, u * 0.07, p.berry.shade); oval(g, x, y - u * 0.015, u * 0.085, u * 0.065, p.berry.face); oval(g, x - u * 0.025, y - u * 0.035, u * 0.025, u * 0.017, '#ffffff'); }
    if (!won) return;
    // at the end a flag of paper on top
    const sway = still ? 0 : Math.sin(now / 200) * u * 0.05;
    g.strokeStyle = p.wood.deep; g.lineWidth = u * 0.04; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, -u * 1); g.lineTo(0, -u * 1.75); g.stroke();
    g.fillStyle = p.burst; g.beginPath(); g.moveTo(0, -u * 1.75); g.quadraticCurveTo(u * 0.25, -u * 1.75 + sway, u * 0.5, -u * 1.58); g.quadraticCurveTo(u * 0.25, -u * 1.5 + sway, 0, -u * 1.42); g.closePath(); g.fill();
  },
};

const FACE: FriendFace = { ...CALM_FACE, mood: 1 };
PLACES[8] = {
  hue: 'red',
  homes: { paste: 'pot', morcov: 'pot', telina: 'pot', pastaie: 'pot', aluna: 'cake', ciocolata: 'cake', lumina: 'lamp', all: 'plate' },
  // the holiday cloth: white linen with red cross-stitch, lozenges in rows
  cover(g, { x0, x1, rows, cell, many, flat, c, at, edge }) {
    const q = cell * 0.13; const thin = flat ? 0.62 : 1;
    const cross = (x: number, y: number) => { g.rect(x - q * 0.42, y - q * 0.42 * thin, q * 0.84, q * 0.84 * thin); };
    for (let r = 0; r < rows; r++) {
      if (r % 2 === 0) { g.fillStyle = c.check; g.fillRect(x0, edge(r) + (edge(r + 1) - edge(r)) * 0.08, x1 - x0, 1.6); g.fillRect(x0, edge(r) + (edge(r + 1) - edge(r)) * 0.92, x1 - x0, 1.6); }
      const y = (edge(r) + edge(r + 1)) / 2;
      g.fillStyle = r % 2 ? c.check : c.deep; g.beginPath();
      for (let i = -many; i < many; i++) { const x = at(i * 2 + (r % 2), y); if (r % 2) { cross(x, y); cross(x + q, y); cross(x - q, y); cross(x, y + q * thin); cross(x, y - q * thin); } else for (const [dx, dy] of [[0, -3], [1, -2], [2, -1], [3, 0], [2, 1], [1, 2], [0, 3], [-1, 2], [-2, 1], [-3, 0], [-2, -1], [-1, -2], [0, 0], [6, 0]] as const) cross(x + dx * q, y + dy * q * thin); }
      g.fill();
    }
  },
  scenes: [
    { seed: 83, season: 'summer', hour: 'warm', mountains: true, props: [{ what: 'bigtop', side: 1, at: 0.85, tall: 1.3, back: true }, { what: 'balloon', side: -1, at: 0.7, tall: 0.9, back: true, up: 0.7 }, { what: 'house', side: -1, at: 1.7, tall: 1, back: true, wide: true }, { what: 'sunflowers', side: 1, at: 2, tall: 0.7, back: true, wide: true }] },
    { seed: 88, season: 'summer', hour: 'dusk', night: true, lake: true, props: [{ what: 'bigtop', side: -1, at: 0.85, tall: 1.2, back: true }, { what: 'lantern', side: 1, at: 0.55, tall: 1, back: true }, { what: 'tree', side: 1, at: 1.7, tall: 1.4, back: true, wide: true }, { what: 'lantern', side: -1, at: 1.9, tall: 0.9, back: true, wide: true }] },
  ],
  // flags on two strings; at the end everybody comes to the table under stars of paper
  air(g, l, p, now, still, won, who) {
    const f = l.friends[0]; const top = Math.max(2, f.y - f.u * 3.1); const n = Math.max(8, Math.round(l.w / 62)); const x0 = -l.w * 0.5;
    const line = (t: number) => top + Math.sin(((t * 2) % 1) * Math.PI) * f.u * 0.5;
    g.strokeStyle = p.wood.deep; g.lineWidth = 2; g.beginPath(); for (let i = 0; i <= 40; i++) { const x = l.cx + x0 + (i / 40) * l.w; if (i) g.lineTo(x, line(i / 40)); else g.moveTo(x, line(0)); } g.stroke();
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; const x = l.cx + x0 + t * l.w; const y = line(t); const s = f.u * 0.24; const sway = still ? 0 : Math.sin(now / 500 + i) * s * 0.2; g.fillStyle = p.party[i % p.party.length]!; g.beginPath(); g.moveTo(x - s, y); g.lineTo(x + s, y); g.lineTo(x + sway, y + s * 1.7); g.closePath(); g.fill(); }
    if (won <= 0) return;
    for (let i = 0; i < 5; i++) {
      const t = still ? 0.6 : (now / 1500 + noise(i)) % 1; const x = l.cx + (noise(i * 3 + 1) * 2 - 1) * l.w * 0.42; const y = top + f.u * (0.4 + noise(i * 3 + 2) * 1.6); const r = l.half * 0.2 * t;
      g.globalAlpha = won * (1 - t); g.fillStyle = p.party[i]!; g.beginPath(); for (let k = 0; k < 10; k++) { const a = (k / 10) * TAU; g.moveTo(x + Math.cos(a) * r + 3, y + Math.sin(a) * r); g.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, 3, 0, TAU); } g.fill();
    }
    g.globalAlpha = 1;
    // (the two at the table are there already: the others come up behind them, two beside and three over their heads)
    const u = Math.min(f.u * 0.66, l.w / 13); const e = clamp01(won * 1.5); const step = Math.min(u * 2.7, l.w / 5.3);
    FRIENDS.filter((q) => !who.includes(q)).forEach((q, i) => { const hop = still ? 0 : Math.abs(Math.sin(now / 190 + i * 0.9)) * u * 0.4; const far = Math.abs(i - 2) > 1; drawFriend(g, q, l.cx + (i - 2) * step * (l.upright || !far ? 1 : 1.25), l.back - u * 0.7 - hop - (far ? f.u * 0.7 : f.u * 2.15) * e + (1 - e) * u * 2.4, u, FACE, still ? 0 : now); });
  },
};

/* ---------------- their voices ---------------- */

VOICES.paste = { rise: 0.5, creak: [['crack', { pitch: 1.05, strong: 0.05, long: 0.015 }], ['crack', { pitch: 1.2, strong: 0.05, gain: 0.8, long: 0.015, delay: 0.025 }]], snap: [['knock', { pitch: 1.25, strong: 0.5 }], ['crack', { pitch: 1.05, strong: 0.4, gain: 1, delay: 0, long: 0.03 }], ['crack', { pitch: 1.25, strong: 0.4, gain: 0.85, delay: 0.022, long: 0.03 }], ['crack', { pitch: 0.95, strong: 0.4, gain: 0.8, delay: 0.042, long: 0.03 }], ['crack', { pitch: 1.15, strong: 0.4, gain: 0.7, delay: 0.063, long: 0.03 }], ['crack', { pitch: 1.3, strong: 0.4, gain: 0.55, delay: 0.088, long: 0.03 }], ['crack', { pitch: 1, strong: 0.4, gain: 0.4, delay: 0.12, long: 0.03 }], ['crack', { pitch: 1.2, strong: 0.4, gain: 0.3, delay: 0.16, long: 0.03 }]] };
VOICES.aluna = { rise: 0.4, creak: [['crack', { pitch: 0.95, strong: 0.1, long: 0.015 }], ['knock', { pitch: 1.4, delay: 0.006, strong: 0.05, gain: 0.7, long: 0.02 }]], snap: [['knock', { pitch: 1.4, strong: 0.9, long: 0.07 }], ['crack', { pitch: 1, strong: 0.9 }], ['clack', { pitch: 0.7, strong: 0.4, gain: 0.6, delay: 0.09 }], ['clack', { pitch: 0.8, strong: 0.3, gain: 0.4, delay: 0.15 }]] };
