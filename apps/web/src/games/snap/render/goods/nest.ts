import { TAU, clamp01, noise } from '../../../kit/canvas';
import type { G } from '../brush';
import { HOMES, oval, six, type Hold } from '../homes';
import type { Layout } from '../layout';
import type { Palette, Tone } from '../palette';
import { PLACES, check } from '../scene';

/** The nest's place: the grass under the trees in blossom, the nest the twigs are for, and who lives in it. */

HOMES.nest = { shadow: 0.9, rest: six([[-0.36, -0.28, 0.3, 0.92], [0.36, -0.3, -0.32, 0.92], [0, -0.24, 0.06, 0.92], [-0.26, -0.16, -0.16, 0.9], [0.26, -0.14, 0.18, 0.9], [0.02, -0.06, -0.05, 0.9]]), draw: nest };
function nest(g: G, u: number, p: Palette, things: () => void, { n, now, still, bounce, won }: Readonly<Hold>): void {
  const straw = (c: string, seed: number, many: number, ry: number, y: number) => {
    g.strokeStyle = c; g.lineWidth = Math.max(1.5, u * 0.055); g.lineCap = 'round';
    g.beginPath();
    for (let i = 0; i < many; i++) {
      const a = Math.PI * (0.02 + 0.96 * ((i + noise(seed + i) * 0.7) / many));
      const x = Math.cos(a) * u * 0.74; const yy = y * u + Math.sin(a) * ry * u;
      const d = 0.18 + noise(seed + i + 40) * 0.2; const lean = (noise(seed + i + 80) - 0.5) * 0.3 - Math.cos(a) * 0.22;
      g.moveTo(x - d * u, yy - lean * u * 0.6); g.quadraticCurveTo(x, yy + u * 0.05, x + d * u, yy + lean * u * 0.6);
    }
    g.stroke();
  };
  const w: Tone = p.wood;
  oval(g, 0, -u * 0.36, u * 0.78, u * 0.22, w.deep);
  // the hollow: the bird that waits, its eggs once there is enough to lay them on, and at the end what comes out of them
  if (!won) bird(g, u, Math.min(n, 6) * 0.04, now, still, bounce);
  if (n > 3 && !won) for (const [i, x] of [[0, -0.3], [1, 0.02], [2, 0.34]] as const) { oval(g, x * u, -u * 0.44, u * 0.13, u * 0.17, '#9fd8f2'); oval(g, x * u - u * 0.04, -u * 0.5, u * 0.045, u * 0.06, '#ffffff'); g.fillStyle = '#6a9dbb'; g.beginPath(); for (let k = 0; k < 4; k++) { const a = noise(i * 5 + k) * u * 0.14 - u * 0.07; const b = noise(i * 7 + k) * u * 0.2 - u * 0.54; g.moveTo(x * u + a + u * 0.014, b); g.arc(x * u + a, b, u * 0.014, 0, TAU); } g.fill(); }
  g.fillStyle = w.shade; g.beginPath(); g.ellipse(0, -u * 0.34, u * 0.84, u * 0.36, 0, 0, Math.PI); g.fill();
  straw(w.deep, 3, 11, 0.3, -0.33); straw(w.face, 9, 12, 0.25, -0.35); straw(w.light, 21, 9, 0.17, -0.35);
  things();
  // (they look out over whatever was laid there)
  if (won) for (const [i, x] of [[0, -0.36], [2, 0.36], [1, 0]] as const) chick(g, x * u, -u * (i === 1 ? 0.44 : 0.5), u * 0.23, i, now, still);
}
/** A chick that asks for its supper, its beak open; `i` keeps the three from peeping together. */
function chick(g: G, x: number, y: number, r: number, i: number, now: number, still: boolean): void {
  const up = still ? 0.5 : 0.5 + 0.5 * Math.sin(now / 160 + i * 2.1);
  const cy = y - r * (0.5 + up * 0.5);
  oval(g, x, cy + r * 0.9, r * 0.8, r, '#f3b81f'); oval(g, x, cy, r, r * 0.95, '#ffd84a'); oval(g, x - r * 0.2, cy - r * 0.42, r * 0.5, r * 0.26, '#ffeb97');
  g.strokeStyle = '#ffd84a'; g.lineWidth = r * 0.16; g.lineCap = 'round'; g.beginPath(); for (const k of [-0.3, 0, 0.3]) { g.moveTo(x, cy - r * 0.85); g.lineTo(x + k * r, cy - r * 1.3); } g.stroke();
  g.fillStyle = '#ff9600'; g.beginPath(); g.moveTo(x - r * 0.36, cy + r * 0.1); g.lineTo(x, cy - r * (0.1 + up * 0.22)); g.lineTo(x + r * 0.36, cy + r * 0.1); g.lineTo(x, cy + r * (0.3 + up * 0.3)); g.closePath(); g.fill();
  oval(g, x, cy + r * 0.13, r * 0.18, r * 0.12 * up + 0.5, '#c43b2e');
  g.fillStyle = '#1d1a22'; g.beginPath(); for (const k of [-1, 1]) { g.moveTo(x + k * r * 0.45 + r * 0.12, cy - r * 0.18); g.arc(x + k * r * 0.45, cy - r * 0.18, r * 0.12, 0, TAU); } g.fill();
}
/** The bluebird: she watches from the edge and hops at every twig. */
function bird(g: G, u: number, up: number, now: number, still: boolean, bounce: number): void {
  const hop = still ? 0 : Math.abs(Math.sin(bounce * Math.PI * 2)) * bounce * 0.3 + Math.max(0, Math.sin(now / 620)) * 0.02;
  g.save();
  g.translate(u * 0.05, -u * (0.62 + up + hop));
  g.fillStyle = '#1482b8'; g.beginPath(); g.moveTo(u * 0.3, -u * 0.02); g.lineTo(u * 0.62, -u * 0.2); g.lineTo(u * 0.56, u * 0.02); g.closePath(); g.fill();
  oval(g, 0, 0, u * 0.36, u * 0.33, '#1cb0f6'); oval(g, -u * 0.09, u * 0.12, u * 0.22, u * 0.19, '#d7f1fd'); oval(g, u * 0.14, u * 0.05, u * 0.17, u * 0.11, '#1482b8', 0.4 - bounce * 0.8);
  g.fillStyle = '#ff9600'; g.beginPath(); g.moveTo(-u * 0.33, -u * 0.08); g.lineTo(-u * 0.52, -u * 0.02); g.lineTo(-u * 0.32, u * 0.05); g.closePath(); g.fill();
  const blink = !still && now % 3100 < 120;
  oval(g, -u * 0.17, -u * 0.1, u * 0.055, u * (blink ? 0.01 : 0.06), '#1d1a22');
  if (!blink) oval(g, -u * 0.155, -u * 0.12, u * 0.02, u * 0.02, '#ffffff');
  g.restore();
}

/** Grass strewn with blossom, daisies in it, darker towards the near edge. */
function grass(g: G, l: Layout, p: Palette, x0: number, x1: number, bottom: number): void {
  const { back, half } = l; const c = p.cloths.green; const s = Math.max(7, half * 0.05); const wide = x1 - x0;
  const tuft = (x: number, y: number, h: number, color: string) => { g.fillStyle = color; g.beginPath(); for (const k of [-0.5, 0, 0.5]) { g.moveTo(x + (k - 0.2) * h, y); g.quadraticCurveTo(x + k * h * 0.9, y - h * 0.7, x + k * h * 1.7, y - h * (k ? 0.95 : 1.35)); g.quadraticCurveTo(x + (k + 0.16) * h, y - h * 0.5, x + (k + 0.24) * h, y); } g.fill(); };
  const n = Math.ceil(wide / (s * 1.8));
  for (let i = 0; i <= n; i++) tuft(x0 + (i + noise(i)) * s * 1.8, back + 2, s * (0.8 + noise(i + 40) * 0.8), c.deep);
  g.fillStyle = c.deep; g.fillRect(x0, back, wide, bottom - back);
  g.fillStyle = c.check; g.globalAlpha = 0.34; g.beginPath(); g.ellipse(l.cx, back + (l.front - back) * 0.55, half * 1.8, (l.front - back) * 0.62, 0, 0, TAU); g.fill(); g.globalAlpha = 1;
  for (let i = 0; i < n * 2.4; i++) {
    const x = x0 + noise(i * 3 + 1) * wide; const t = noise(i * 3 + 2); const y = back + s + t * (bottom - back - s); const r = s * (0.5 + t * 0.6);
    if (i % 3) tuft(x, y, r * 1.3, i % 2 ? c.hem : c.check);
    else if (i % 2) { g.fillStyle = p.plate.light; g.beginPath(); for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; g.moveTo(x, y); g.ellipse(x + Math.cos(a) * r * 0.34, y + Math.sin(a) * r * 0.24, r * 0.26, r * 0.15, a, 0, TAU); } g.fill(); oval(g, x, y, r * 0.17, r * 0.13, p.burst); }
    else for (let k = 0; k < 3; k++) oval(g, x + (noise(i + k * 9) - 0.5) * r * 3, y + (noise(i + k * 9 + 4) - 0.5) * r, r * 0.3, r * 0.17, '#ffc3dc', noise(i + k) * 3);
  }
}
PLACES[5] = {
  cover: check, hue: 'green', ground: grass,
  homes: { creanga: 'nest', scoarta: 'nest', covrig: 'basket', grisina: 'basket', biscuit: 'basket' },
  scenes: [
    { seed: 52, season: 'spring', hour: 'day', mountains: true, props: [{ what: 'birch', side: -1, at: 0.5, tall: 1.6, back: true }, { what: 'treehouse', side: 1, at: 0.75, tall: 1.6, back: true }, { what: 'bush', side: -1, at: 1.6, tall: 0.6, back: true, wide: true }, { what: 'birch', side: 1, at: 1.9, tall: 1.2, back: true, wide: true }] },
    { seed: 57, season: 'spring', hour: 'warm', lake: true, props: [{ what: 'apple', side: 1, at: 0.6, tall: 1.6, back: true }, { what: 'birch', side: -1, at: 0.55, tall: 1.4, back: true }, { what: 'mailbox', side: 1, at: 1.6, tall: 0.6, back: true, wide: true }, { what: 'hive', side: -1, at: 1.6, tall: 0.7, back: true, wide: true }] },
  ],
  // blossom on the air; at the end the two old birds fly over
  air(g, l, p, now, still, won) {
    for (let i = 0; i < 12; i++) {
      const t = (noise(i + 9) + (still ? 0 : now / (12000 + noise(i) * 7000))) % 1;
      const x = l.cx + (noise(i * 3 + 2) * 2 - 1) * l.w * 0.55 + (still ? 0 : Math.sin(now / 1000 + i * 2) * l.half * 0.09);
      oval(g, x, t * l.back, l.half * 0.022, l.half * 0.013, i % 3 ? '#ffc3dc' : '#ffffff', (still ? i : now / 800 + i) % TAU);
    }
    if (won <= 0) return;
    const u = l.half * 0.13;
    for (const k of [0, 1]) {
      const t = clamp01(won * 1.1 - k * 0.1); const x = l.cx + (t * 2 - 1) * l.half * 0.62 - k * u * 2.6; const y = l.friends[0].y - l.friends[0].u * (1.9 + k * 0.5) + (still ? 0 : Math.sin(now / 300 + k) * u * 0.3);
      const flap = still ? 0.6 : Math.sin(now / 80 + k * 2);
      g.fillStyle = k ? '#1482b8' : '#1cb0f6'; g.beginPath(); g.ellipse(x, y, u * 0.62, u * 0.34, -0.15, 0, TAU); g.moveTo(x - u * 0.4, y); g.lineTo(x - u * 1.05, y - u * 0.24); g.lineTo(x - u * 0.95, y + u * 0.24); g.closePath(); g.fill();
      g.fillStyle = k ? '#0f6c99' : '#1482b8'; g.beginPath(); g.moveTo(x - u * 0.24, y); g.quadraticCurveTo(x - u * 0.3, y - u * 1.1 * flap, x + u * 0.06, y - u * 1.2 * flap); g.quadraticCurveTo(x + u * 0.36, y - u * 0.4 * flap, x + u * 0.26, y); g.fill();
      g.fillStyle = p.burst; g.beginPath(); g.moveTo(x + u * 0.56, y - u * 0.16); g.lineTo(x + u * 0.86, y - u * 0.04); g.lineTo(x + u * 0.56, y + u * 0.06); g.fill();
      oval(g, x + u * 0.4, y - u * 0.12, u * 0.07, u * 0.07, '#1d1a22');
    }
  },
};
