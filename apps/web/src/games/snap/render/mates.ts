import { TAU, clamp01 } from '../../kit/canvas';
import { MATES, drawPiece, lengthOf, type Stored } from './scene';

/** What the two friends do with their paws while the picnic goes on: they eat what they are given, and they cheer. */

/** Its bites, in ms from when the piece came, and when it has eaten. */
const BITES = [160, 470, 780] as const;
const EATEN_MS = 1050;
const bite: Stored = { kind: 'grisina', right: false, seed: 1, lines: [0], a: -1, b: 0, fat: 1 };

MATES.meal = (g, m, x, y, u, paw, now, still) => {
  const w = m.what!;
  const age = now - m.at;
  const bites = BITES.filter((b) => age > b).length;
  const more = bites > m.bites;
  m.bites = bites;
  // the next that came meanwhile, if one did
  if (age > EATEN_MS) { m.what = m.next.shift() ?? null; m.at = now; m.bites = 0; }
  if (bites >= 3) return more;
  const left = 1 - bites / 3;
  const span = w.b - w.a;
  const near = clamp01((BITES[bites]! - age) / 120);
  const bob = still ? 0 : (1 - near) * u * 0.14;
  Object.assign(bite, w, w.right ? { a: Math.min(w.b - 0.02, w.a + span * (1 - left)) } : { b: Math.max(w.a + 0.02, w.b - span * (1 - left)) });
  drawPiece(g, bite, x, y + u * 0.46 - bob, lengthOf(w, u * 1.5), (w.right ? 1 : -1) * 0.12);
  // its two paws, over the ends
  g.fillStyle = paw;
  g.beginPath();
  for (const k of [-1, 1]) { const px = x + k * u * 0.62 * Math.max(0.35, left); const py = y + u * 0.56 - bob; g.moveTo(px + u * 0.2, py); g.ellipse(px, py, u * 0.2, u * 0.17, 0, 0, TAU); }
  g.fill();
  return more;
};

/** Both paws up and waving: the friend's joy, seen from afar as well. */
MATES.cheer = (g, x, y, u, end, paw, joy, now, still) => {
  const up = still ? 1 : Math.min(1, joy * 3);
  g.fillStyle = paw;
  g.beginPath();
  for (const k of [-1, 1]) {
    const wave = still ? 0 : Math.sin(now / 70 + (end > 0 ? 2 : 0) + (k > 0 ? 1.4 : 0)) * 0.13;
    const px = x + k * u * (0.98 + wave * 0.6); const py = y + u * (0.35 - up * 0.72) - Math.abs(wave) * u * 0.4;
    g.moveTo(px + u * 0.18, py); g.ellipse(px, py, u * 0.17, u * 0.25, k * 0.5, 0, TAU);
  }
  g.fill();
};
