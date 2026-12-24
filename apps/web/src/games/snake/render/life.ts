import { TAU, clamp, clamp01, noise } from '../../kit/canvas';
import type { FriendId } from '../../kit/cast';
import type { Place } from '../../kit/place';
import { drawWatcher, type Feeling } from '../../kit/watchers';
import { edgeOf, type FieldBox } from './field';
import type { Palette } from './palette';

/**
 * What lives round the snake's field and answers to it: the grass gives way where the snake goes and rises again behind
 * it, a guest sits on the hedge and flits off when the snake comes close, and where the screen is wide the cast's
 * friends watch from the meadow. All of it is under what is played or outside the field; none of it can be eaten, met
 * or missed.
 */

type G = CanvasRenderingContext2D;

/** The friends of each place, those who go there in their stories; three to a side at most. */
const FRIENDS: Record<Place, readonly FriendId[]> = { 1: ['tup', 'ilinca', 'mimi', 'martinel', 'sori', 'nori'], 2: ['sori', 'mimi', 'nori', 'tup', 'ilinca', 'martinel'], 3: ['martinel', 'tup', 'sori', 'ilinca', 'nori', 'mimi'] };

/** One friend's place beside the field: the body's middle and half its width, in CSS px. */
export interface Seat { x: number; y: number; u: number }
/** Where friends stand: only where the meadow beside the field is wide enough for one, on a small screen above the keys' corners. */
export function seats(b: FieldBox, field: { w: number; h: number; wrap: boolean }): Seat[] {
  const clear = 10 + edgeOf(field, b.cell);
  const high = field.h * b.cell;
  const out: Seat[] = [];
  for (let side = 0; side < 2; side++) {
    const edge = side ? b.ox + field.w * b.cell + clear : b.ox - clear;
    const room = side ? b.x1 - edge : edge - b.x0;
    if (room < 58) continue;
    const u = Math.min(34, room * 0.32);
    const n = room < 130 || high < 420 ? 1 : 3;
    for (let i = 0; i < n; i++) out.push({ x: edge + (side ? 1 : -1) * u * (1.25 + (i & 1) * 0.5), y: b.oy + high * (n === 1 ? 0.3 + side * 0.1 : 0.2 + i * 0.27 + side * 0.09), u });
  }
  return out;
}

const PRESSED_MS = 1500;
const RUSTLE_MS = 620;
const FLIT_MS = 1100;
interface Mark { x: number; y: number; at: number; id: number }
interface Guest { from: number; to: number; at: number; rest: number }

export class SnakeLife {
  private readonly pressed: Mark[] = Array.from({ length: 10 }, () => ({ x: 0, y: 0, at: -1e9, id: 0 }));
  private readonly rustles: Mark[] = Array.from({ length: 6 }, () => ({ x: 0, y: 0, at: -1e9, id: 0 }));
  private n = 0;
  private readonly guests: Guest[] = [{ from: 0.68, to: 0.68, at: -1e9, rest: 0 }, { from: 0.24, to: 0.24, at: -1e9, rest: 0 }];
  private readonly feel: Feeling = { now: 0, still: false, joy: 0, gasp: false };
  private list: Seat[] = [];

  begin(list: Seat[]) {
    this.list = list;
    for (const m of this.pressed) m.at = -1e9;
    for (const m of this.rustles) m.at = -1e9;
  }

  /** The tail has left a cell (its middle is given), the head has come into another, going (`dx`, `dy`). */
  leave(x: number, y: number, now: number) { const m = this.pressed[this.n++ % this.pressed.length]!; m.x = x; m.y = y; m.at = now; }
  enter(cell: number, x: number, y: number, dx: number, dy: number, size: number, now: number) {
    if (noise(cell * 3 + 1) > 0.5) return;
    const side = noise(cell + 9) < 0.5 ? -1 : 1;
    const m = this.rustles[cell % this.rustles.length]!;
    m.x = x + (dy * side * 0.5 - dx * 0.2) * size; m.y = y + (dx * side * 0.46 - dy * 0.2 + 0.1) * size; m.at = now; m.id = cell;
  }

  /** On the lawn, under all that is played: the way the snake has just gone, and what stirs beside its head. */
  drawFloor(g: G, pal: Palette, cell: number, place: Place, now: number) {
    g.fillStyle = pal.speck;
    for (const m of this.pressed) {
      const t = (now - m.at) / PRESSED_MS;
      if (t < 0 || t >= 1) continue;
      g.globalAlpha = (1 - t) * 0.6;
      const r = cell * (0.36 - t * 0.12);
      g.beginPath(); g.roundRect(m.x - r, m.y - r, r * 2, r * 2, r * 0.8); g.fill();
    }
    for (const m of this.rustles) {
      const t = (now - m.at) / RUSTLE_MS;
      if (t < 0 || t >= 1) continue;
      g.globalAlpha = Math.min(1, (1 - t) * 2);
      g.fillStyle = g.strokeStyle = pal.rustle;
      g.beginPath();
      if (place === 1) {
        // blades that swing and settle
        const swing = Math.sin(t * 16) * (1 - t) * 0.5;
        g.lineWidth = Math.max(1.5, cell * 0.055); g.lineCap = 'round';
        for (let i = -1; i <= 1; i++) { const a = i * 0.45 + swing; const l = cell * (i ? 0.2 : 0.28); g.moveTo(m.x + i * cell * 0.05, m.y); g.quadraticCurveTo(m.x + i * cell * 0.05, m.y - l * 0.6, m.x + Math.sin(a) * l + i * cell * 0.05, m.y - Math.cos(a) * l); }
        g.stroke();
      } else if (place === 2) {
        // a glint that opens and closes
        const r = cell * 0.24 * Math.sin(t * Math.PI);
        g.moveTo(m.x, m.y - r); g.quadraticCurveTo(m.x, m.y, m.x + r, m.y); g.quadraticCurveTo(m.x, m.y, m.x, m.y + r); g.quadraticCurveTo(m.x, m.y, m.x - r, m.y); g.quadraticCurveTo(m.x, m.y, m.x, m.y - r);
        g.fill();
      } else {
        // a small puff of dust
        for (let i = 0; i < 3; i++) { const a = -0.6 - i * 0.95; const d = cell * (0.08 + t * 0.2); const r = cell * (0.05 + t * 0.045); g.moveTo(m.x + Math.cos(a) * d + r, m.y + Math.sin(a) * d); g.arc(m.x + Math.cos(a) * d, m.y + Math.sin(a) * d, r, 0, TAU); }
        g.fill();
      }
    }
    g.globalAlpha = 1;
  }

  /** The guests on the hedge above and below the field, and the friends beside it; (`hx`, `hy`) is the snake's head. */
  drawRound(g: G, pal: Palette, b: FieldBox, field: { w: number; h: number; wrap: boolean }, place: Place, hx: number, hy: number, joy: number, gasp: boolean, now: number, still: boolean) {
    const { feel, list } = this;
    feel.now = now; feel.still = still; feel.joy = joy; feel.gasp = gasp;
    for (let i = 0; i < list.length; i++) { const s = list[i]!; drawWatcher(g, FRIENDS[place][i]!, s.x, s.y, s.u, i, feel, (hx - s.x) / (b.cell * 5), (hy - s.y) / (b.cell * 5), pal.shade); }
    if (field.wrap) return;
    const W = field.w * b.cell; const t = edgeOf(field, b.cell);
    const size = clamp(b.cell * 0.36, 9, 17);
    for (let i = 0; i < 2; i++) {
      const q = this.guests[i]!;
      const line = i ? b.oy + field.h * b.cell + t * 0.6 : b.oy - t * 0.75;
      let k = clamp01((now - q.at) / FLIT_MS);
      if (still) { q.from = q.to; k = 1; }
      else if (k >= 1) {
        const near = Math.hypot(hx - (b.ox + q.to * W), hy - line) < b.cell * 2.6;
        if (!q.rest) q.rest = now + 5000 + i * 2600;
        if (near || now > q.rest) {
          // off along its own side, away from the head
          q.from = q.to; q.at = now; q.rest = now + 7000 + noise(Math.floor(now)) * 5000; k = 0;
          const head = (hx - b.ox) / W;
          q.to = near ? (head > 0.5 ? 0.1 : 0.62) + noise(Math.floor(now) + 5) * 0.28 : clamp(q.to + (noise(Math.floor(now) + 5) - 0.5) * 0.5, 0.08, 0.92);
        }
      }
      const e = k * k * (3 - 2 * k);
      const fly = Math.sin(k * Math.PI);
      const x = b.ox + (q.from + (q.to - q.from) * e) * W;
      // (away from the field, never over it)
      const y = line - (i ? -1 : 1) * fly * t * 1.6 + (fly > 0 ? Math.sin(now / 90) * size * 0.18 * fly : 0);
      drawGuest(g, pal, place, x, y, size, fly, q.to < q.from ? -1 : 1, still ? 0 : now + i * 700);
    }
  }
}

/** A butterfly in the garden, a firefly in the glade, a small bird in the pass; `fly` 0 sitting, 1 in the middle of a flight. */
function drawGuest(g: G, pal: Palette, place: Place, x: number, y: number, r: number, fly: number, way: number, now: number) {
  const [a, c, ink] = pal.guest;
  g.save();
  g.translate(x, y);
  g.scale(way, 1);
  if (place === 1) {
    const open = fly > 0.02 ? 0.35 + 0.65 * Math.abs(Math.sin(now / 55)) : 0.55 + 0.45 * Math.abs(Math.sin(now / 900));
    g.rotate(0.25);
    for (let s = -1; s <= 1; s += 2) {
      g.save(); g.scale(s * open, 1);
      g.fillStyle = a; g.beginPath(); g.ellipse(r * 0.55, -r * 0.35, r * 0.6, r * 0.5, -0.5, 0, TAU); g.ellipse(r * 0.42, r * 0.38, r * 0.4, r * 0.36, 0.5, 0, TAU); g.fill();
      g.fillStyle = c; g.beginPath(); g.arc(r * 0.62, -r * 0.4, r * 0.2, 0, TAU); g.fill();
      g.restore();
    }
    g.fillStyle = ink; g.beginPath(); g.ellipse(0, 0, r * 0.12, r * 0.6, 0, 0, TAU); g.fill();
  } else if (place === 2) {
    // its light swells and fades, slowly
    const glow = 0.6 + 0.4 * Math.sin(now / 620);
    g.fillStyle = a; g.globalAlpha = 0.18 + 0.2 * glow; g.beginPath(); g.arc(0, 0, r * (1 + glow * 0.35), 0, TAU); g.fill();
    g.globalAlpha = 1;
    const beat = fly > 0.02 ? Math.sin(now / 40) * 0.5 : 0.1;
    g.fillStyle = c; g.beginPath(); g.ellipse(-r * 0.1, -r * 0.42, r * 0.42, r * 0.2, -0.7 + beat, 0, TAU); g.ellipse(r * 0.22, -r * 0.42, r * 0.42, r * 0.2, -1.9 - beat, 0, TAU); g.fill();
    g.fillStyle = a; g.beginPath(); g.ellipse(-r * 0.3, r * 0.06, r * 0.4, r * 0.32, 0, 0, TAU); g.fill();
    g.fillStyle = ink; g.beginPath(); g.ellipse(r * 0.2, 0, r * 0.32, r * 0.28, 0, 0, TAU); g.fill();
  } else {
    // it looks about, and hops round when it settles
    const look = Math.sin(now / 1300) > 0.55 && !fly ? -1 : 1;
    const flap = fly > 0.02 ? Math.sin(now / 45) : 0;
    g.fillStyle = a;
    g.beginPath(); g.moveTo(-r * 0.5, r * 0.1); g.lineTo(-r * 1.25, -r * 0.12); g.lineTo(-r * 1.15, r * 0.2); g.lineTo(-r * 0.4, r * 0.45); g.closePath(); g.ellipse(0, r * 0.1, r * 0.66, r * 0.52, -0.25, 0, TAU); g.fill();
    g.beginPath(); g.arc(r * 0.42, -r * 0.42, r * 0.4, 0, TAU); g.fill();
    g.fillStyle = c; g.beginPath(); g.ellipse(r * 0.24, r * 0.2, r * 0.36, r * 0.34, 0, 0, TAU); g.fill();
    g.fillStyle = ink;
    g.beginPath(); if (fly > 0.02) g.ellipse(-r * 0.12, -r * 0.15 - flap * r * 0.3, r * 0.24, r * 0.6, 0.5 + flap * 0.3, 0, TAU); else g.ellipse(-r * 0.2, r * 0.06, r * 0.42, r * 0.25, 0.25, 0, TAU); g.fill();
    g.beginPath(); g.moveTo(r * (0.42 + look * 0.34), -r * 0.52); g.lineTo(r * (0.42 + look * 0.68), -r * 0.38); g.lineTo(r * (0.42 + look * 0.34), -r * 0.28); g.fill();
    g.beginPath(); g.arc(r * (0.42 + look * 0.14), -r * 0.48, r * 0.075, 0, TAU); g.fill();
  }
  g.restore();
}
