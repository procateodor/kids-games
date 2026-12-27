import { TAU, noise } from '../../kit/canvas';
import type { FriendId } from '../../kit/cast';
import type { Place } from '../../kit/place';
import { drawWatcher, type Feeling } from '../../kit/watchers';
import type { Palette } from './palette';

/**
 * Who else is on the pond, always on the open water and never in the field: each place has guests of its own (a duck
 * with her ducklings on the clear pond, dragonflies over the bay, a turtle on the deep water), and on a wide screen
 * friends sit on lily pads at the two sides and are glad of a good shot. Nothing is made while drawing.
 */

type G = CanvasRenderingContext2D;

/** A duck seen from its side on the water at (x, y), `r` half its length; the duckling's head is larger for it. */
function duck(g: G, pal: Palette, x: number, y: number, r: number, way: number, child: boolean, hop: number): void {
  g.save();
  g.translate(x, y - hop * r * 0.5);
  g.scale(way, 1);
  const body = child ? pal.guest.chick : pal.guest.duck;
  g.fillStyle = body.face;
  g.beginPath();
  g.moveTo(-r * 1.05, -r * 0.62); g.quadraticCurveTo(-r * 0.86, r * 0.16, -r * 0.2, r * 0.16); g.lineTo(r * 0.3, r * 0.16);
  g.quadraticCurveTo(r * 0.92, r * 0.1, r * 0.8, -r * 0.42); g.lineTo(r * 0.3, -r * 0.3); g.quadraticCurveTo(-r * 0.4, -r * 0.55, -r * 1.05, -r * 0.62);
  g.fill();
  const q = r * (child ? 0.46 : 0.36);
  const hy = -r * (child ? 0.62 : 0.86);
  g.beginPath(); g.arc(r * 0.56, hy, q, 0, TAU); g.rect(r * 0.32, hy, r * 0.46, r * 0.5); g.fill();
  g.fillStyle = body.edge; g.globalAlpha = 0.4;
  g.beginPath(); g.ellipse(-r * 0.14, -r * 0.18, r * 0.42, r * 0.2, 0.16, 0, TAU); g.fill();
  g.globalAlpha = 1;
  g.fillStyle = pal.guest.beak;
  g.beginPath(); g.ellipse(r * 0.56 + q * 1.05, hy + q * 0.16, q * 0.5, q * 0.24, 0.1, 0, TAU); g.fill();
  g.fillStyle = pal.guest.ink;
  g.beginPath(); g.arc(r * 0.56 + q * 0.34, hy - q * 0.16, Math.max(1, q * 0.17), 0, TAU); g.fill();
  g.restore();
  // the line of the water before it
  g.fillStyle = pal.ripple;
  g.beginPath(); g.ellipse(x, y + r * 0.2, r * 1.15, r * 0.1, 0, 0, TAU); g.fill();
}

function dragonfly(g: G, pal: Palette, x: number, y: number, r: number, way: number, now: number, still: boolean): void {
  g.save();
  g.translate(x, y);
  g.scale(way, 1);
  g.rotate(-0.16);
  const beat = still ? 0.85 : 0.6 + 0.4 * Math.abs(Math.sin(now / 28));
  g.fillStyle = pal.white; g.globalAlpha = 0.75;
  g.beginPath();
  for (const dx of [-0.04, 0.26]) for (const s of [-1, 1]) { g.moveTo(r * dx, 0); g.ellipse(r * (dx - 0.12), s * r * 0.4 * beat, r * 0.13, r * 0.42 * beat, s * 0.3, 0, TAU); }
  g.fill();
  g.globalAlpha = 1;
  g.fillStyle = pal.guest.fly.edge;
  g.beginPath(); g.roundRect(-r * 1.1, -r * 0.05, r * 1.2, r * 0.1, r * 0.05); g.fill();
  g.fillStyle = pal.guest.fly.face;
  g.beginPath(); g.ellipse(r * 0.18, 0, r * 0.24, r * 0.12, 0, 0, TAU); g.moveTo(r * 0.62, 0); g.arc(r * 0.48, 0, r * 0.14, 0, TAU); g.fill();
  g.restore();
}

/** A turtle seen from above, swimming with slow strokes. */
function turtle(g: G, pal: Palette, x: number, y: number, r: number, way: number, now: number, still: boolean): void {
  const s = still ? 0.2 : Math.sin(now / 480) * 0.5;
  const t = pal.guest.shell;
  g.save();
  g.translate(x, y);
  g.scale(way, 1);
  g.fillStyle = pal.leaf.light;
  g.beginPath();
  for (const side of [-1, 1]) {
    g.moveTo(r * 0.5, side * r * 0.4); g.ellipse(r * (0.5 - s * 0.24), side * r * 0.74, r * 0.36, r * 0.15, side * (0.95 + s * 0.6), 0, TAU);
    g.moveTo(-r * 0.6, side * r * 0.3); g.ellipse(-r * 0.68, side * r * 0.52, r * 0.24, r * 0.12, side * (2.3 - s * 0.4), 0, TAU);
  }
  g.moveTo(r * 1.3, 0); g.ellipse(r * 1.02, 0, r * 0.28, r * 0.22, 0, 0, TAU);
  g.fill();
  g.fillStyle = t.edge;
  g.beginPath(); g.ellipse(0, r * 0.06, r * 0.86, r * 0.66, 0, 0, TAU); g.fill();
  g.fillStyle = t.face;
  g.beginPath(); g.ellipse(0, 0, r * 0.84, r * 0.62, 0, 0, TAU); g.fill();
  g.fillStyle = t.light;
  g.globalAlpha = 0.5;
  g.beginPath(); g.ellipse(0, 0, r * 0.26, r * 0.22, 0, 0, TAU);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; const px = Math.cos(a) * r * 0.54; const py = Math.sin(a) * r * 0.4; g.moveTo(px + r * 0.15, py); g.ellipse(px, py, r * 0.15, r * 0.12, 0, 0, TAU); }
  g.fill();
  g.globalAlpha = 1;
  g.fillStyle = pal.guest.ink;
  g.beginPath(); g.arc(r * 1.12, -r * 0.1, Math.max(1, r * 0.045), 0, TAU); g.arc(r * 1.12, r * 0.1, Math.max(1, r * 0.045), 0, TAU); g.fill();
  g.restore();
}

/** Where there is open water, in pixels: the screen's sides, the field's, the field's floor and the screen's. */
export interface Open { left: number; right: number; x0: number; x1: number; floor: number; bottom: number; top: number }

/** The place's own guests: over the water under the field on a tall screen, beside the field on a wide one. `swum` is how far they have come, in seconds of their own (they go faster while they are glad). */
export function drawGuests(g: G, pal: Palette, place: Place, o: Readonly<Open>, u: number, swum: number, f: Readonly<Feeling>): void {
  const under = o.bottom - o.floor;
  const wide = o.x0 - o.left > u * 3;
  if (!wide && under < u * 1.9) return;
  const w = o.right - o.left;
  const y = wide ? o.top + (o.bottom - o.top) * 0.46 : o.floor + Math.max(u * 1.5, under * 0.5); // (under Oac's leaf)
  const hop = (i: number) => (f.still ? 0 : Math.abs(Math.sin(f.now / 150 + i)) * f.joy);
  if (place === 1) {
    // they cross to the right, and come in again from the left
    const span = w + u * 8;
    const x = o.left - u * 1.5 + ((w * 0.36 + swum * u * 0.34) % span);
    for (let i = 3; i >= 0; i--) duck(g, pal, x - (i ? u * (0.75 + i * 0.86) : 0), y + (f.still ? 0 : Math.sin(f.now / 520 + i * 0.9) * u * 0.05), u * (i ? 0.34 : 0.68), 1, i > 0, hop(i));
  } else if (place === 2) {
    for (let i = 0; i < 2; i++) {
      // each hangs still over the water, then goes on to its next place
      const t = swum * 0.16 + i * 0.47;
      const n = Math.floor(t);
      const k = Math.min(1, (t - n) * 5);
      const e = k * k * (3 - 2 * k);
      const side = (j: number) => { const at = noise(j * 3 + i * 17 + 7); return !wide ? o.left + u * (1.6 + at * (w / u - 3.2)) : (j + i) % 2 ? o.x1 + u * 1.2 + at * (o.right - o.x1 - u * 2.4) : o.left + u * 1.2 + at * (o.x0 - o.left - u * 2.4); };
      const high = (j: number) => y + (noise(j * 5 + i * 11 + 3) - 0.5) * (wide ? (o.bottom - o.top) * 0.4 : under * 0.3);
      const a = side(n); const b = side(n + 1);
      // (on a wide screen one goes round behind the field, out of sight there)
      const x = a + (b - a) * e;
      if (x > o.x0 - u && x < o.x1 + u && wide) continue;
      dragonfly(g, pal, x, high(n) + (high(n + 1) - high(n)) * e + (f.still ? 0 : Math.sin(f.now / 300 + i * 2) * u * 0.08), u * 0.62, b < a ? -1 : 1, f.now, f.still);
    }
  } else {
    const span = w + u * 5;
    turtle(g, pal, o.right + u * 1.5 - ((w * 0.42 + swum * u * 0.2) % span), y, u * 0.72, -1, f.now, f.still);
  }
}

const CREW: readonly FriendId[] = ['tup', 'mimi', 'martinel', 'nori', 'ilinca', 'sori'];
/** Where the friends' pads float on a wide screen, `i` 0 to 3: whether there is one, its middle and half its width. The object is reused. */
const SEAT = { x: 0, y: 0, r: 0 };
export function seat(o: Readonly<Open>, u: number, i: number): Readonly<typeof SEAT> | null {
  const side = o.x0 - o.left;
  const r = u * 1.15;
  // (the reeds stand by the field, up to 2.2 from it)
  const room = side - u * 2.4;
  if (room < r * 2.1 || (i > 1 && room < r * 4.6)) return null;
  const out = i > 1 ? r * 3.4 : r * 1.05;
  SEAT.x = i % 2 ? o.x1 + u * 2.4 + out : o.x0 - u * 2.4 - out;
  SEAT.y = o.bottom - u * (i > 1 ? 1 : 1.9);
  SEAT.r = r;
  return SEAT;
}
/** True where a floating leaf of half-width `r` leaves the friends' pads free. */
export function openAt(o: Readonly<Open>, u: number, x: number, y: number, r: number): boolean {
  for (let i = 0; i < 4; i++) { const s = seat(o, u, i); if (s && Math.abs(x - s.x) < s.r + r && Math.abs(y - s.y) < s.r + r) return false; }
  return true;
}
/** The friend on the `i`th pad, looking at (`tx`, `ty`). */
export function drawOnPad(g: G, s: Readonly<typeof SEAT>, u: number, i: number, place: number, f: Readonly<Feeling>, tx: number, ty: number): void {
  const r = u * 0.62;
  drawWatcher(g, CREW[(i + place * 2) % CREW.length]!, s.x, s.y - r * 0.86, r, i, f, (tx - s.x) / (u * 6), (ty - s.y) / (u * 6), 'rgb(0 0 0 / 0.16)');
}

/** Where two play at once: the other child's Oac as he is seen faintly (kit/duel.ts), `r` his half-width, his eyes and his mouth left open; they look where he aims (-1 to 1), and `blows` rounds his mouth and presses him down. */
export function drawOtherOac(ctx: CanvasRenderingContext2D, r: number, look: number, blows: boolean): void {
  const k = blows ? 0.85 : 1;
  const TAU = Math.PI * 2;
  ctx.fillStyle = ctx.strokeStyle = '#000';
  ctx.scale(1 / Math.sqrt(k), k);
  ctx.beginPath();
  ctx.ellipse(0, r * 0.2, r, r * 0.78, 0, 0, TAU);
  for (const side of [-1, 1]) {
    ctx.moveTo(side * r * 0.52 + r * 0.42, -r * 0.55); ctx.arc(side * r * 0.52, -r * 0.55, r * 0.42, 0, TAU);
    ctx.moveTo(side * r * 0.75 + r * 0.42, r * 0.88); ctx.ellipse(side * r * 0.75, r * 0.88, r * 0.42, r * 0.17, 0, 0, TAU);
  }
  ctx.fill();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath();
  for (const side of [-1, 1]) { const x = (side * 0.52 + look * 0.14) * r; ctx.moveTo(x + r * 0.17, -r * 0.62); ctx.arc(x, -r * 0.62, r * 0.17, 0, TAU); }
  if (blows) { ctx.moveTo(r * 0.16, r * 0.1); ctx.arc(0, r * 0.1, r * 0.16, 0, TAU); }
  ctx.fill();
  if (!blows) { ctx.lineWidth = r * 0.12; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, -r * 0.22, r * 0.5, 0.7, Math.PI - 0.7); ctx.stroke(); }
}
