import { TAU, clamp, clamp01, noise } from '../../kit/canvas';
import { blinkAt, type FriendId } from '../../kit/cast';
import { drawWatcher, type Feeling } from '../../kit/watchers';
import type { Palette } from './palette';

/**
 * Who lives in the orchard and what answers there: a bird on the nesting box in the spring, bees round the hives in
 * the late summer, a hedgehog in the autumn's leaves, friends beside the field where the screen has room for them, and
 * the sprig a fruit hangs from. All pale and all behind the fruit: nothing here is caught, missed or in the way, and
 * nothing is made while drawing.
 */

type G = CanvasRenderingContext2D;

/** What they see: the thing that falls next (on the screen), how glad they are (1 to 0), and a fright. */
export interface Seen { now: number; still: boolean; x: number; y: number; joy: number; gasp: boolean }

function eye(g: G, x: number, y: number, r: number, shut: number, dark: string, white: string): void {
  g.fillStyle = dark;
  g.beginPath(); g.ellipse(x, y, r, Math.max(r * 0.14, r * (1 - shut)), 0, 0, TAU); g.fill();
  if (shut > 0.4) return;
  g.fillStyle = white;
  g.beginPath(); g.arc(x - r * 0.3, y - r * 0.35, r * 0.36, 0, TAU); g.fill();
}

/** A small round bird that sits at (x, y): it follows the fruit with its head, hops for a good catch and crouches at a fright. */
export function drawBird(g: G, pal: Palette, x: number, y: number, u: number, m: Readonly<Seen>, key: number): void {
  const t = pal.guest.bird;
  const way = m.x < x ? -1 : 1;
  const hop = m.still ? 0 : Math.abs(Math.sin(m.now / 130 + key)) * m.joy;
  const low = m.gasp ? 0.22 : m.still ? 0 : 0.03 * Math.sin(m.now / 420 + key);
  g.save();
  g.translate(x, y - hop * u * 0.5);
  g.scale(way * (1 + low * 0.5), 1 - low);
  g.strokeStyle = pal.trunk.edge; g.lineWidth = Math.max(1, u * 0.05);
  g.beginPath(); g.moveTo(-u * 0.08, -u * 0.12); g.lineTo(-u * 0.08, 0); g.moveTo(u * 0.08, -u * 0.12); g.lineTo(u * 0.08, 0); g.stroke();
  g.fillStyle = t.edge;
  g.beginPath(); g.moveTo(-u * 0.2, -u * 0.38); g.lineTo(-u * 0.74, -u * (0.5 + hop * 0.2)); g.lineTo(-u * 0.68, -u * 0.26); g.closePath(); g.fill();
  g.fillStyle = t.face;
  g.beginPath(); g.ellipse(0, -u * 0.4, u * 0.38, u * 0.33, 0, 0, TAU); g.fill();
  const up = clamp((m.y - y) / (u * 9), -1, 0.4);
  g.beginPath(); g.arc(u * 0.16, -u * (0.64 - up * 0.05), u * 0.27, 0, TAU); g.fill();
  g.fillStyle = t.light;
  g.beginPath(); g.ellipse(u * 0.14, -u * 0.33, u * 0.2, u * 0.2, 0, 0, TAU); g.fill();
  // the wing beats as it hops
  g.fillStyle = t.edge;
  g.beginPath(); g.ellipse(-u * 0.12, -u * 0.42, u * 0.24, u * 0.15, 0.3 - hop * 1.1, 0, TAU); g.fill();
  g.fillStyle = pal.hay.edge;
  g.beginPath(); g.moveTo(u * 0.38, -u * 0.72); g.lineTo(u * 0.6, -u * (0.62 - up * 0.12)); g.lineTo(u * 0.38, -u * 0.54); g.closePath(); g.fill();
  eye(g, u * 0.24, -u * (0.69 - up * 0.05), u * 0.065, blinkAt(m.now, key * 0.7), pal.guest.ink, pal.white);
  g.restore();
}

/** Bees on their rounds about a hive's middle (x, y): wider and quicker while they are glad. */
export function drawBees(g: G, pal: Palette, x: number, y: number, u: number, m: Readonly<Seen>, key: number): void {
  for (let i = 0; i < 3; i++) {
    const t = (m.still ? 0 : m.now / (1500 + i * 420)) + noise(key * 3 + i + 5) * TAU;
    const wide = u * (1.15 + 0.35 * i + (m.still ? 0 : m.joy * 0.35));
    const bx = x + Math.cos(t) * wide;
    const by = y - u * 0.5 + Math.sin(t * 2 + i) * u * 0.5 + Math.sin(t * 5 + i) * u * 0.08;
    const way = Math.sin(t) > 0 ? -1 : 1;
    g.fillStyle = pal.guest.wing;
    const beat = m.still ? 0.7 : 0.55 + 0.45 * Math.abs(Math.sin(m.now / 34 + i));
    g.beginPath(); g.ellipse(bx - way * u * 0.03, by - u * 0.14, u * 0.08, u * 0.15 * beat, way * -0.4, 0, TAU); g.fill();
    g.fillStyle = pal.hay.edge;
    g.beginPath(); g.ellipse(bx, by, u * 0.17, u * 0.12, 0, 0, TAU); g.fill();
    g.fillStyle = pal.guest.ink;
    g.fillRect(bx - u * 0.07, by - u * 0.11, u * 0.05, u * 0.22);
    g.fillRect(bx + u * 0.03, by - u * 0.11, u * 0.05, u * 0.22);
  }
}

/** A hedgehog who looks out of a heap of leaves at (x, ground): up for a good catch and for a look now and then, down at a fright. */
export function drawHedgehog(g: G, pal: Palette, x: number, ground: number, u: number, m: Readonly<Seen>, key: number): void {
  const look = m.still ? 0.72 : clamp01(0.62 + 0.55 * Math.sin(m.now / 1700 + key * 2.1));
  const up = m.gasp ? 0.12 : Math.max(look, m.joy > 0 ? 1 : 0);
  const y = ground - u * (0.05 + 0.52 * up);
  const t = pal.guest.hog;
  g.save();
  g.beginPath(); g.rect(x - u, ground - u * 2, u * 2, u * 2 - u * 0.2); g.clip();
  // the spines: a round crown of points
  g.fillStyle = t.edge;
  g.beginPath();
  for (let i = 0; i <= 22; i++) { const a = Math.PI + (i / 22) * Math.PI; const r = u * (i % 2 ? 0.74 : 0.58); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
  g.lineTo(x + u * 0.58, y + u); g.lineTo(x - u * 0.58, y + u); g.closePath(); g.fill();
  g.fillStyle = t.face;
  g.beginPath(); g.ellipse(x, y + u * 0.06, u * 0.44, u * 0.4, 0, 0, TAU); g.fill();
  const dx = clamp((m.x - x) / (u * 5), -1, 1) * u * 0.05;
  const shut = blinkAt(m.now, key * 0.9);
  eye(g, x - u * 0.17 + dx, y - u * 0.02, u * 0.065, shut, pal.guest.ink, pal.white);
  eye(g, x + u * 0.17 + dx, y - u * 0.02, u * 0.065, shut, pal.guest.ink, pal.white);
  g.fillStyle = pal.guest.ink;
  g.beginPath(); g.ellipse(x + dx * 1.6, y + u * 0.13, u * 0.085, u * 0.065, 0, 0, TAU); g.fill();
  g.restore();
  // (a few leaves of the heap before him)
  g.fillStyle = pal.blown;
  g.beginPath(); g.ellipse(x, ground, u * 0.92, u * 0.34, 0, Math.PI, 0); g.fill();
}

const CREW: readonly FriendId[] = ['tup', 'mimi', 'oac', 'ilinca', 'nori', 'sori'];
const FEEL: Feeling = { now: 0, still: false, joy: 0, gasp: false };
/** The friends who sit in the grass on both sides of the field, whole and clear of it; where a side is too narrow, nobody. */
export function drawSides(g: G, pal: Palette, left: number, x0: number, x1: number, right: number, ground: number, u: number, m: Readonly<Seen>, place: number): void {
  const r = u * 0.7;
  FEEL.now = m.now; FEEL.still = m.still; FEEL.joy = m.joy; FEEL.gasp = m.gasp;
  for (let side = 0; side < 2; side++) {
    const room = side ? right - x1 : x0 - left;
    const n = Math.min(2, Math.floor((room - r * 0.4) / (r * 2.3)));
    for (let i = 0; i < n; i++) {
      const x = side ? x1 + r * (1.4 + i * 2.3) : x0 - r * (1.4 + i * 2.3);
      drawWatcher(g, CREW[(place * 2 + side * 3 + i) % CREW.length]!, x, ground - r + (i ? 0.12 : 0.3) * u, r, side * 2 + i, FEEL, (m.x - x) / (u * 6), (m.y - ground) / (u * 6), 'rgb(0 0 0 / 0.16)');
    }
  }
}

/** The leaves a fruit hangs from, their stalk at (x, y): they tremble with it as the drop nears (`near` 0 to 1), and spring back up when it has gone (`gone` 0 to 1). */
export function drawSprig(g: G, pal: Palette, x: number, y: number, u: number, near: number, gone: number, still: boolean, now: number, key: number): void {
  const k = 1 - clamp01((gone - 0.65) / 0.35);
  if (k <= 0) return;
  const back = still ? 0 : gone > 0 ? Math.sin(gone * 13) * (1 - gone) * 0.32 : 0;
  const turn = still ? 0 : gone > 0 ? 0 : Math.sin(now / 75 + key * 2.1) * (0.03 + 0.16 * near);
  g.save();
  g.translate(x, y - u * (0.08 + back));
  g.rotate(turn);
  g.scale(k, k);
  const l = u * 0.5;
  for (let pass = 0; pass < 2; pass++) {
    g.fillStyle = pass ? pal.leaf.light : pal.leaf.edge;
    const d = pass ? 0 : u * 0.06;
    g.beginPath();
    for (const way of [-1, 1]) {
      const e = -0.12 + back * 0.9;
      g.moveTo(0, -l * 0.3 + d);
      g.quadraticCurveTo(way * l * 0.4, -l * (0.62 - e) + d, way * l * 1.12, l * (0.1 - e) + d);
      g.quadraticCurveTo(way * l * 0.5, l * 0.24 + d, 0, -l * 0.3 + d);
    }
    g.fill();
  }
  g.restore();
}
