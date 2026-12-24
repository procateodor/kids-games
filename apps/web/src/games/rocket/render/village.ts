import { TAU, clamp, clamp01, noise } from '../../kit/canvas';
import type { Place } from '../../kit/place';
import { blinkAt, drawFriend, newFace, type FriendId } from '../../kit/cast';
import type { Palette } from './palette';
import type { Seen } from './sky';

/**
 * Who and what lives under the flight: friends who look up and hop as the rocket passes and, on the meadow where the
 * land in front is deep (a phone held upright), a lane with cottages, windmills, ponds and sheep. All of it stands
 * under the line of the ground, so nothing here is ever where the rocket flies, and it comes from its place along the
 * course (no state).
 */

type G = CanvasRenderingContext2D;
/** What they see: the rocket (cells along and down the course), and how it goes. */
export interface Watch { x: number; y: number; down: number; joy: number; gasp: boolean; won: boolean }

const dot = (g: G, x: number, y: number, r: number) => { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); };

function cottage(g: G, pal: Palette, b: Seen, x: number, y: number, u: number, key: number) {
  const v = pal.village;
  g.fillStyle = v.shade;
  g.beginPath(); g.ellipse(x + u * 0.1, y, u * 1.05, u * 0.16, 0, 0, TAU); g.fill();
  // smoke from the chimney, three rounds that rise and thin out
  g.fillStyle = v.wall;
  for (let i = 0; i < 3; i++) {
    const t = b.still ? 0.2 + i * 0.3 : (b.now / 2600 + i / 3 + key * 0.37) % 1;
    g.globalAlpha = (1 - t) * 0.75;
    g.beginPath(); g.arc(x + u * (0.42 + t * 0.35), y - u * (1.62 + t * 0.75), u * (0.09 + t * 0.13), 0, TAU); g.fill();
  }
  g.globalAlpha = 1;
  g.fillStyle = v.wood; g.fillRect(x + u * 0.32, y - u * 1.55, u * 0.2, u * 0.6);
  g.fillStyle = v.wall; g.fillRect(x - u * 0.72, y - u * 0.82, u * 1.44, u * 0.82);
  g.fillStyle = v.roofs[key & 1]!;
  g.beginPath(); g.moveTo(x - u * 0.95, y - u * 0.74); g.lineTo(x - u * 0.5, y - u * 1.42); g.lineTo(x + u * 0.5, y - u * 1.42); g.lineTo(x + u * 0.95, y - u * 0.74); g.closePath(); g.fill();
  g.fillStyle = v.wood;
  g.beginPath(); g.roundRect(x - u * 0.16, y - u * 0.52, u * 0.32, u * 0.52, [u * 0.16, u * 0.16, 0, 0]); g.fill();
  g.fillStyle = v.pane;
  g.beginPath(); g.roundRect(x - u * 0.56, y - u * 0.56, u * 0.26, u * 0.26, u * 0.05); g.roundRect(x + u * 0.3, y - u * 0.56, u * 0.26, u * 0.26, u * 0.05); g.fill();
}

function windmill(g: G, pal: Palette, b: Seen, x: number, y: number, u: number, key: number) {
  const v = pal.village;
  g.fillStyle = v.shade;
  g.beginPath(); g.ellipse(x + u * 0.1, y, u * 0.7, u * 0.14, 0, 0, TAU); g.fill();
  g.fillStyle = v.wall;
  g.beginPath(); g.moveTo(x - u * 0.5, y); g.lineTo(x - u * 0.32, y - u * 1.3); g.lineTo(x + u * 0.32, y - u * 1.3); g.lineTo(x + u * 0.5, y); g.closePath(); g.fill();
  g.fillStyle = v.roofs[key & 1]!;
  g.beginPath(); g.moveTo(x - u * 0.42, y - u * 1.26); g.quadraticCurveTo(x, y - u * 2.05, x + u * 0.42, y - u * 1.26); g.closePath(); g.fill();
  g.fillStyle = v.wood;
  g.beginPath(); g.roundRect(x - u * 0.14, y - u * 0.46, u * 0.28, u * 0.46, [u * 0.14, u * 0.14, 0, 0]); g.fill();
  g.save();
  g.translate(x, y - u * 1.34); g.rotate(b.still ? 0.5 : b.now / 2300 + key);
  for (let i = 0; i < 4; i++) {
    g.rotate(Math.PI / 2);
    g.fillStyle = v.wood; g.fillRect(-u * 0.03, 0, u * 0.06, u * 0.95);
    g.fillStyle = v.sail; g.fillRect(u * 0.03, u * 0.22, u * 0.22, u * 0.7);
  }
  g.fillStyle = v.wood;
  g.beginPath(); g.arc(0, 0, u * 0.09, 0, TAU); g.fill();
  g.restore();
}

function pond(g: G, pal: Palette, b: Seen, x: number, y: number, u: number, key: number) {
  const v = pal.village;
  g.fillStyle = v.bank;
  g.beginPath(); g.ellipse(x, y, u * 1.75, u * 0.62, 0, 0, TAU); g.fill();
  g.fillStyle = v.water;
  g.beginPath(); g.ellipse(x, y + u * 0.04, u * 1.55, u * 0.5, 0, 0, TAU); g.fill();
  const slide = b.still ? 0 : Math.sin(b.now / 1100 + key) * u * 0.12;
  g.fillStyle = v.ripple;
  g.beginPath(); g.roundRect(x - u * 0.95 + slide, y - u * 0.2, u * 0.6, u * 0.07, u * 0.04); g.roundRect(x + u * 0.3 - slide, y + u * 0.2, u * 0.7, u * 0.07, u * 0.04); g.fill();
  // a duck, bobbing
  const dx = x + u * 0.35 + slide * 2; const dy = y - u * 0.08 + (b.still ? 0 : Math.sin(b.now / 500 + key) * u * 0.02);
  g.fillStyle = pal.white;
  g.beginPath(); g.moveTo(dx - u * 0.34, dy - u * 0.2); g.quadraticCurveTo(dx - u * 0.24, dy + u * 0.1, dx + u * 0.04, dy + u * 0.1); g.quadraticCurveTo(dx + u * 0.26, dy + u * 0.08, dx + u * 0.24, dy - u * 0.12); g.closePath(); dot(g, dx + u * 0.18, dy - u * 0.26, u * 0.14); g.fill();
  g.fillStyle = pal.flame;
  g.beginPath(); g.moveTo(dx + u * 0.3, dy - u * 0.3); g.lineTo(dx + u * 0.48, dy - u * 0.23); g.lineTo(dx + u * 0.3, dy - u * 0.19); g.fill();
  g.fillStyle = pal.nozzle;
  g.beginPath(); g.arc(dx + u * 0.21, dy - u * 0.29, Math.max(0.8, u * 0.025), 0, TAU); g.fill();
}

function sheep(g: G, pal: Palette, b: Seen, x: number, y: number, u: number, key: number) {
  const v = pal.village;
  const s = noise(key + 5) < 0.5 ? -1 : 1;
  // the head goes down to graze and comes up again
  const graze = b.still ? 0 : clamp01(Math.sin(b.now / 1700 + key * 2) * 1.6);
  g.fillStyle = v.shade;
  g.beginPath(); g.ellipse(x, y, u * 0.55, u * 0.1, 0, 0, TAU); g.fill();
  g.fillStyle = v.wood;
  g.beginPath(); for (const l of [-0.26, -0.12, 0.14, 0.28]) g.rect(x + l * u - u * 0.035, y - u * 0.24, u * 0.07, u * 0.24); g.fill();
  g.fillStyle = v.wool;
  g.beginPath(); dot(g, x - u * 0.22, y - u * 0.4, u * 0.22); dot(g, x + u * 0.2, y - u * 0.4, u * 0.22); dot(g, x, y - u * 0.52, u * 0.24); dot(g, x, y - u * 0.32, u * 0.22); g.fill();
  const hx = x + s * u * 0.44; const hy = y - u * (0.5 - graze * 0.3);
  g.fillStyle = v.wood;
  g.beginPath(); g.ellipse(hx, hy, u * 0.13, u * 0.17, s * -0.4, 0, TAU); g.fill();
  g.fillStyle = v.wool;
  g.beginPath(); g.arc(hx - s * u * 0.06, hy - u * 0.13, u * 0.1, 0, TAU); g.fill();
}

const CAST: Record<Place, readonly FriendId[]> = { 1: ['martinel', 'oac', 'ilinca', 'mimi'], 2: ['oac', 'ilinca', 'mimi'], 3: ['nori', 'sori'] };
const look = newFace();
function friend(g: G, pal: Palette, b: Seen, w: Watch, who: FriendId, at: number, y: number, u: number, key: number) {
  const x = (at - b.cam) * b.cell;
  const near = clamp01(1.25 - Math.abs(w.x - at) / 3.2);
  const joy = w.gasp ? 0 : w.won ? 1 : Math.max(near, w.joy);
  const beat = b.now / 170 + key * 1.7;
  const hop = b.still ? 0 : Math.abs(Math.sin(beat)) * joy;
  look.blink = blinkAt(b.now, key * 0.6);
  look.mood = w.gasp ? 2 : joy > 0.1 ? 1 : 0.4;
  look.lookX = clamp((w.x - at) / 3, -1, 1);
  look.lookY = -0.9;
  look.stretch = b.still ? 1 : 1 + (hop - 0.45 * joy) * 0.18;
  g.fillStyle = pal.village.shade;
  g.beginPath(); g.ellipse(x, y, u * (0.95 - hop * 0.25), u * 0.2, 0, 0, TAU); g.fill();
  drawFriend(g, who, x, y - u - hop * u * 0.7, u, look, b.still ? 0 : b.now);
}

export function drawVillage(g: G, pal: Palette, b: Seen, place: Place, ground: number, w: Watch) {
  const { cell } = b;
  const room = (b.y1 - ground) / cell;
  /** Each thing of a row that stands every `gap` cells, from its place along the course. */
  const each = (gap: number, off: number, f: (x: number, k: number) => void) => {
    for (let k = Math.floor((b.cam + b.x0 / cell - off) / gap) - 1; ; k++) {
      const x = k * gap + off;
      if ((x - b.cam) * cell > b.x1 + cell * 2) return;
      f(x, k);
    }
  };
  const px = (x: number) => (x - b.cam) * cell;
  const deep = place === 1 && room > 3.6;
  if (deep) {
    // the lane, winding along the first fold; then what stands behind it
    const way = (x: number) => ground + cell * (2.45 + Math.sin(x * 0.5) * 0.22);
    g.strokeStyle = pal.village.path; g.lineWidth = cell * 0.42; g.lineCap = 'butt'; g.lineJoin = 'round';
    g.beginPath();
    for (let i = -1; px(b.cam + i * 0.6) < b.x1 + cell; i++) { const x = b.cam + b.x0 / cell + i * 0.6; if (i < 0) g.moveTo(px(x), way(x)); else g.lineTo(px(x), way(x)); }
    g.stroke();
    each(7.4, 1.2, (x, k) => { const y = way(x) - cell * 0.18; if (((k % 3) + 3) % 3 === 1) windmill(g, pal, b, px(x), y, cell * 0.78, k); else cottage(g, pal, b, px(x), y, cell * 0.78, k); });
  }
  // the friends: on the lane, or on the strip of ground there is
  const u = Math.min(cell * (deep ? 0.44 : 0.36), room * cell * 0.36);
  if (u >= 6) each(deep ? 7.4 : 11, deep ? 4.6 : 6.5, (x, k) => { const who = CAST[place]; friend(g, pal, b, w, who[((k % who.length) + who.length) % who.length]!, x, ground + cell * (deep ? 2.75 : Math.min(room * 0.86, 1.5)), u, k); });
  if (!deep) return;
  each(9.6, 2.5, (x, k) => {
    if (k & 1) pond(g, pal, b, px(x), ground + cell * 4.1, cell * 0.7, k);
    else for (let i = 0; i < 2; i++) sheep(g, pal, b, px(x + i * 1.25), ground + cell * (3.95 + i * 0.45), cell * 0.85, k * 3 + i);
  });
}
