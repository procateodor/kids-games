import { TAU, noise } from '../../kit/canvas';
import { drawThing, mark, type Body, type Strain } from './brush';
import { IDEAS, drawPiece } from './scene';

/** What changes how a level is played, drawn: a bundle under its bands, the piece a friend asks for, and a friend's paws at the other end. */

const own: Strain = { crease: 0, crack: 0, bend: 0, dir: 1, fray: 0, stress: 0, wear: 0 };
/** Its sticks lie over one another, a little uneven; those that gave are broken, the others only bent. */
IDEAS.bundle = (g, o, strain, sway, gone, many) => {
  const { H, seed, lines } = o;
  o.H = H * (many > 3 ? 0.52 : 0.62); o.lines = [0];
  for (let i = 0; i < many; i++) {
    // from the two outer ones inwards: the middle one lies on top and gives last
    const k = i % 2 ? 1 : -1; const far = many > 1 ? (many - 1 - i + (i % 2)) / (many - 1) : 0;
    o.seed = seed + i * 7;
    if (strain) Object.assign(own, strain, { crack: i < gone ? 1 : Math.min(0.25, strain.crack), wear: 0 });
    g.save(); g.translate((noise(seed + i * 5) - 0.5) * o.A * 0.07, k * far * H * 0.78);
    drawThing(g, o, strain ? own : null, sway);
    g.restore();
  }
  o.H = H; o.seed = seed; o.lines = lines;
  // the bands that hold it, one on each half
  const mid = o.a > -0.98 || o.b < 0.98 ? [(o.a + o.b) / 2] : [-0.5, 0.5];
  g.lineCap = 'butt';
  for (const u of mid) for (const [color, wide, off] of [['#a3203a', 0.46, 0.03], ['#ef4b63', 0.34, 0], ['#ff9dab', 0.08, -0.1]] as const) {
    g.strokeStyle = color; g.lineWidth = H * wide; g.beginPath(); mark(g, o, u + (off * H) / o.A, -1.36, u + (off * H) / o.A, 1.36); g.stroke();
  }
};

/** A cloud with the piece in it, just as long as it is on the thing, and the thought's own dots (in the middle: they tell no end). */
IDEAS.want = (g, w, x, foot, A, H, p) => {
  const half = ((w.b - w.a) / 2) * A + H * 0.5 + 6; const high = H * 1.1 + 6; const y = Math.max(high * 1.24 + 3, foot - high * 1.24);
  const puff = (grow: number, dy: number) => {
    g.beginPath(); g.roundRect(x - half - grow, y - high - grow + dy, (half + grow) * 2, (high + grow) * 2, high + grow);
    const n = Math.max(2, Math.round(half / high));
    for (let i = 0; i < n; i++) for (const k of [-1, 1]) { const px = x + ((i + 0.5) / n - 0.5) * 2 * (half - high * 0.4); g.moveTo(px + high * 0.62 + grow, y + k * high * 0.62 + dy); g.arc(px, y + k * high * 0.62 + dy, high * 0.62 + grow, 0, TAU); }
    g.fill();
  };
  g.fillStyle = p.chipLip; puff(2.5, 3); g.fillStyle = p.chip; puff(0, 0);
  for (const [d, r] of [[1.75, 0.24], [2.3, 0.15]] as const) { const px = x + (d - 1.75) * high * 0.4; const py = y - high * d; if (py < high * r) continue; g.fillStyle = p.chipLip; g.beginPath(); g.arc(px, py + 2, high * r + 1.5, 0, TAU); g.fill(); g.fillStyle = p.chip; g.beginPath(); g.arc(px, py, high * r, 0, TAU); g.fill(); }
  drawPiece(g, w, x, y, A, 0);
  return [x + half, y - high * 0.8];
};

/** Two paws over the end, tight while it pulls. */
IDEAS.paws = (g, o: Body, end, wind, color) => {
  const u = end < 0 ? o.a : o.b; const c = o.curve; const size = Math.max(9, Math.min(o.H * 0.95, o.A * 0.11));
  for (const pass of [0, 1]) {
    g.fillStyle = pass ? color : 'rgba(60,30,10,.28)';
    g.beginPath();
    for (const k of [0.1, 0.27]) {
      c.at(u - end * k, -o.H * 0.25);
      const y = c.y + (pass ? 0 : size * 0.16);
      g.moveTo(c.x + size, y); g.ellipse(c.x, y, size * (0.72 - wind * 0.06), size * 0.95, c.turn, 0, TAU);
    }
    g.fill();
  }
};
