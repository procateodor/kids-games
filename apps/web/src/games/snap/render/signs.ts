import { TAU } from '../../kit/canvas';
import { HAND } from '../../kit/firstKeys';
import type { Rule, Thing } from '../engine/types';
import type { Palette } from './palette';

/** The small signs that say a material's rule with no word: the chip over the crease, the marks at the crease, the hand that shows how. */
type G = CanvasRenderingContext2D;

const arrow = (g: G, x: number, y: number, a: number, r: number) => {
  g.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  g.lineTo(x + Math.cos(a + 2.4) * r, y + Math.sin(a + 2.4) * r);
  g.lineTo(x + Math.cos(a - 2.4) * r, y + Math.sin(a - 2.4) * r);
  g.closePath();
};

/** A rule's glyph about (0, 0), `r` to its edge. */
function glyph(g: G, rule: Rule, r: number): void {
  g.lineWidth = r * 0.24; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath();
  switch (rule) {
    case 'plain':
    case 'order':
      // a bent stick, pulled down at both ends
      g.moveTo(-r * 0.72, r * 0.02); g.quadraticCurveTo(0, -r * 0.95, r * 0.72, r * 0.02); g.stroke();
      g.beginPath(); arrow(g, -r * 0.72, r * 0.5, Math.PI / 2, r * 0.34); arrow(g, r * 0.72, r * 0.5, Math.PI / 2, r * 0.34); g.fill();
      return;
    case 'brisk':
      // a bolt: at once
      g.moveTo(r * 0.2, -r * 0.95); g.lineTo(-r * 0.6, r * 0.16); g.lineTo(-r * 0.04, r * 0.16); g.lineTo(-r * 0.2, r * 0.95); g.lineTo(r * 0.6, -r * 0.2); g.lineTo(r * 0.04, -r * 0.2); g.closePath(); g.fill();
      return;
    case 'gentle':
      // a snail
      g.arc(r * 0.16, -r * 0.12, r * 0.55, 0, TAU); g.fill();
      g.beginPath(); g.moveTo(-r * 0.86, r * 0.6); g.lineTo(r * 0.86, r * 0.6); g.moveTo(-r * 0.7, r * 0.5); g.quadraticCurveTo(-r * 0.5, r * 0.1, -r * 0.72, -r * 0.3); g.stroke();
      g.lineWidth = r * 0.12; g.beginPath(); g.moveTo(-r * 0.74, -r * 0.34); g.lineTo(-r * 0.95, -r * 0.7); g.moveTo(-r * 0.7, -r * 0.34); g.lineTo(-r * 0.55, -r * 0.72); g.stroke();
      return;
    case 'hold':
      // a paw that rests
      g.ellipse(0, r * 0.32, r * 0.5, r * 0.42, 0, 0, TAU);
      for (const [x, y] of [[-0.66, -0.12], [-0.25, -0.52], [0.25, -0.52], [0.66, -0.12]] as const) { g.moveTo(x * r + r * 0.2, y * r); g.ellipse(x * r, y * r, r * 0.2, r * 0.25, 0, 0, TAU); }
      g.fill();
      return;
    case 'beat':
      // the firefly
      g.ellipse(0, r * 0.28, r * 0.3, r * 0.52, 0, 0, TAU); g.moveTo(r * 0.24, -r * 0.42); g.arc(0, -r * 0.42, r * 0.24, 0, TAU); g.fill();
      g.beginPath(); g.ellipse(-r * 0.52, -r * 0.05, r * 0.42, r * 0.2, 0.6, 0, TAU); g.ellipse(r * 0.52, -r * 0.05, r * 0.42, r * 0.2, -0.6, 0, TAU); g.fill();
      return;
    case 'fro':
      g.arc(0, 0, r * 0.62, -1.1, 1.1); g.stroke(); g.beginPath(); g.arc(0, 0, r * 0.62, Math.PI - 1.1, Math.PI + 1.1); g.stroke();
      g.beginPath(); arrow(g, r * 0.2, r * 0.66, Math.PI - 0.5, r * 0.36); arrow(g, -r * 0.2, -r * 0.66, -0.5, r * 0.36); g.fill();
      return;
    case 'spring':
      g.moveTo(-r * 0.8, -r * 0.5);
      for (let i = 0; i < 4; i++) g.lineTo(-r * 0.8 + (i + 1) * r * 0.32, i % 2 ? -r * 0.5 : r * 0.3);
      g.stroke();
      g.beginPath(); arrow(g, r * 0.72, r * 0.1, 0.2, r * 0.42); g.fill();
      return;
    case 'pile':
      // a bundle with its band
      for (const y of [-0.5, 0, 0.5]) { g.moveTo(-r * 0.85, y * r); g.lineTo(r * 0.85, y * r); }
      g.stroke(); g.fillRect(-r * 0.16, -r * 0.85, r * 0.32, r * 1.7);
      return;
    case 'heave':
      // pulled at both ends at once
      g.moveTo(-r * 0.4, 0); g.lineTo(r * 0.4, 0); g.stroke(); g.beginPath(); arrow(g, -r * 0.55, 0, Math.PI, r * 0.44); arrow(g, r * 0.55, 0, 0, r * 0.44); g.fill();
  }
}

/** The chip over the crease: the rule's sign, and round it how much is done (`full` 0 to 1; below 0 no ring). `alarm`: it is going wrong. */
export function drawChip(g: G, rule: Rule, x: number, y: number, r: number, full: number, alarm: number, p: Palette): void {
  g.save();
  g.translate(x, y);
  g.fillStyle = p.chipLip; g.beginPath(); g.arc(0, r * 0.14, r, 0, TAU); g.fill();
  g.fillStyle = p.chip; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill();
  if (full >= 0) {
    g.lineWidth = r * 0.2; g.lineCap = 'round';
    g.strokeStyle = p.ringTrack; g.beginPath(); g.arc(0, 0, r * 0.86, 0, TAU); g.stroke();
    if (full > 0) { g.strokeStyle = alarm > 0.35 ? p.danger : p.ring; g.beginPath(); g.arc(0, 0, r * 0.86, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, full)); g.stroke(); }
  }
  g.fillStyle = g.strokeStyle = alarm > 0.35 ? p.danger : p.chipInk;
  glyph(g, rule, r * (full >= 0 ? 0.5 : 0.62));
  g.restore();
}

/** A line's place in the order, as the dots of a die on a small tag (0: none on it); the one whose turn it is is gold. */
export function drawPip(g: G, x: number, y: number, r: number, n: number, now: boolean, p: Palette): void {
  g.fillStyle = now ? p.chipLip : p.ringTrack; g.beginPath(); g.arc(x, y + r * 0.16, r, 0, TAU); g.fill();
  g.fillStyle = now ? p.burst : p.chip; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  g.fillStyle = p.chipInk; g.globalAlpha = now ? 1 : 0.55;
  g.beginPath();
  const at: ReadonlyArray<readonly [number, number]> = n < 1 ? [] : n === 1 ? [[0, 0]] : n === 2 ? [[-0.36, 0], [0.36, 0]] : n === 3 ? [[-0.42, 0.28], [0.42, 0.28], [0, -0.4]] : [[-0.36, -0.36], [0.36, -0.36], [-0.36, 0.36], [0.36, 0.36]];
  for (const [dx, dy] of at) { g.moveTo(x + (dx + 0.21) * r, y + dy * r); g.arc(x + dx * r, y + dy * r, r * 0.21, 0, TAU); }
  g.fill();
  g.globalAlpha = 1;
}

/** How the hand shows a rule at a moment of its round (`k` 0 to 1): how far it bends, and whether the one key is down. */
export function showing(rule: Rule, k: number, t: Readonly<Thing>): { bend: number; key: boolean } {
  const ramp = (from: number, to: number) => Math.max(0, Math.min(1, (k - from) / (to - from)));
  switch (rule) {
    case 'plain':
    case 'order': return { bend: ramp(0.15, 0.6), key: k > 0.15 && k < 0.6 };
    case 'brisk': return { bend: ramp(0.35, 0.46), key: k > 0.33 && k < 0.6 };
    case 'gentle': return { bend: ramp(0.08, 0.88), key: k > 0.08 && k < 0.88 && (k * 9) % 1 < 0.35 };
    case 'hold': return { bend: ramp(0.12, 0.34) * 0.8, key: k > 0.12 && k < 0.86 };
    case 'beat': return { bend: t.lit ? 1 : 0.35, key: t.lit };
    case 'fro': return { bend: Math.sin(k * TAU * 2) * 0.8, key: (k * 4) % 1 < 0.55 };
    case 'spring': return { bend: ramp(0.2, 0.55) * 1.35, key: k > 0.2 && k < 0.62 };
    case 'pile': return { bend: ramp(0.15, 0.75) * 1.3, key: k > 0.15 && k < 0.75 };
    case 'heave': return { bend: t.wind > 0 ? 0.9 : 0.1, key: t.wind > 0 };
  }
}

let hand: Path2D | null = null;
/** The hand that shows the way (Cămara's), its fingertip at (x, y). */
export function drawHand(g: G, x: number, y: number, size: number): void {
  hand ??= new Path2D(HAND);
  g.save();
  g.translate(x, y); g.scale(size / 48, size / 48); g.translate(-18, -4);
  g.lineWidth = 6; g.lineJoin = 'round'; g.strokeStyle = '#ffffff'; g.stroke(hand);
  g.fillStyle = '#c98f00'; g.translate(0, 2); g.fill(hand); g.translate(0, -2);
  g.fillStyle = '#ffb900'; g.fill(hand);
  g.restore();
}
