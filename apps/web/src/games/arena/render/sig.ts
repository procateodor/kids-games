import { TAU, clamp01, easeInOut, easeOutCubic, lerp, starPath } from '../../kit/canvas';
import { CONTACT, setPose, type Rig } from './art';
import type { Palette } from './palette';

/** The referee comes with this file: it is needed no sooner than a champion. */
export { drawReferee } from './referee';

/**
 * The twelve champions' own moves as they are seen (D-199): each has its own way of holding itself (`setSig`, on the
 * same rig as every other pose) and something of its own in the air between the two (`drawSig`): feathers, flour, a
 * tail as big as its owner, a cloudful of wind. Each reads as one joke in a second and a half: it gathers itself,
 * the thing happens at `CONTACT`, and it stands as before. Nothing is made while drawing.
 */
type Ctx = CanvasRenderingContext2D;

/** Those that come from afar and only then step up (the flour, the splash, the gust), and those that travel in one go (the flap, the leap, the charge). */
const FROM_AFAR: readonly number[] = [1, 7, 9];
const TRAVELS: readonly number[] = [0, 2, 11];

const sin = Math.sin;
/** How far `p` is between two moments (0 to 1), and a hill between them. */
const span = (p: number, a: number, b: number): number => clamp01((p - a) / (b - a));
const hill = (p: number, a: number, b: number): number => sin(span(p, a, b) * Math.PI);

/** Where the champion stands during its move: from `from`, by way of the spot beside the other (`beside`), to `to`. */
export function sigAt(sig: number, p: number, from: number, beside: number, to: number): number {
  if (FROM_AFAR.includes(sig)) return lerp(from, to, easeInOut(span(p, 0.66, 0.95)));
  const come = TRAVELS.includes(sig) ? span(p, 0.18, CONTACT) : span(p, 0, 0.16);
  return p < CONTACT + 0.04 ? lerp(from, beside, sig === 11 ? come * come : easeInOut(come)) : lerp(beside, to, easeOutCubic(span(p, CONTACT + 0.04, 0.92)));
}

/** Writes a champion's own move into the rig, `p` of the way through it. */
export function setSig(r: Rig, sig: number, p: number, now: number): Rig {
  setPose(r, 'idle', 1, now);
  if (p >= 0.84) { if (FROM_AFAR.includes(sig)) r.walk = p * 3; return r; }
  switch (sig) {
    case 0: // flapping for all it is worth, it leaves the log
      r.dy = -0.6 * hill(p, 0.04, 0.78); r.lean = 0.3 * hill(p, 0.3, 0.7); r.squash = 1 + 0.07 * sin(p * 60); r.reach = -0.5 * hill(p, 0.04, 0.78); r.arm = 0.15; r.eyes = 2; r.mouth = 2;
      break;
    case 1: // shakes the noodle overhead like a sack, and puffs it out
      if (p < 0.4) { r.up = span(p, 0, 0.1); r.arm = 0.5 * sin(p * 55); r.dy = -0.12 * Math.abs(sin(p * 40)); r.eyes = 1; r.mouth = 2; } else { r.arm = lerp(0.1, 0.35, span(p, 0.4, 0.5)); r.reach = 0.9 * hill(p, 0.36, 0.84); r.lean = 0.25 * hill(p, 0.36, 0.84); r.mouth = 1; }
      break;
    case 2: // a deep crouch, a long leap high over the log, and a flat landing
      if (p < 0.18) { r.squash = 1 - 0.3 * span(p, 0, 0.14); r.eyes = 2; } else if (p < CONTACT) { r.dy = -1.9 * hill(p, 0.18, CONTACT); r.squash = 1.16; r.lean = lerp(-0.3, 0.3, span(p, 0.18, CONTACT)); r.arm = -0.3; r.mouth = 2; r.eyes = 1; } else { r.squash = 1 - 0.28 * hill(p, 0.42, 0.72); r.reach = 0.8 * hill(p, 0.42, 0.8); r.arm = 0; r.eyes = 1; }
      break;
    case 3: // rolls itself up, rolls to and fro, and is up again
      if (p > 0.1 && p < 0.78) { r.ball = Math.min(1, span(p, 0.1, 0.2) * 3); r.dx = 0.34 * sin(span(p, 0.1, 0.78) * TAU); r.dy = -0.16 * Math.abs(sin(p * 22)); r.walk = r.dx * 1.6; } else { r.squash = 0.84; r.eyes = 1; }
      break;
    case 4: // turns its back, lifts its tail and slaps the log
      r.flip = p > 0.08 && p < 0.78 ? 1 : 0; r.lean = 0.24 * hill(p, 0.1, 0.5); r.squash = 1 - 0.16 * hill(p, 0.44, 0.7); r.eyes = 1; r.mouth = p > 0.44 ? 2 : 0; r.arm = -1.3;
      break;
    case 5: // both arms up, a great breath, and it goes belly first
      if (p < 0.34) { r.up = span(p, 0, 0.16); r.lean = -0.24 * span(p, 0.05, 0.3); r.size = 1 + 0.14 * span(p, 0.05, 0.3); r.arm = 0.1 * sin(p * 40); r.mouth = 1; } else { const k = hill(p, 0.34, 0.8); r.up = 1 - span(p, 0.6, 0.8); r.dx = 0.62 * k; r.lean = -0.2 * k; r.size = 1.14 - 0.14 * span(p, 0.55, 0.84); r.squash = 1 - 0.08 * k; r.eyes = 1; r.mouth = 2; r.walk = p * 2; }
      break;
    case 6: { // one, two: high and low, before you can count them
      const one = hill(p, 0.2, 0.42); const two = hill(p, 0.44, 0.66);
      r.reach = -0.8 + 0.8 * (one + two); r.arm = p < 0.43 ? -0.55 : 0.4; r.dx = 0.24 * (one + two); r.dy = -0.34 * Math.abs(sin(p * 14)); r.eyes = 1; r.mouth = 2; r.walk = p * 5;
      break;
    }
    case 7: // the noodle dips into the pond and comes up full of water
      if (p < 0.32) { const k = span(p, 0, 0.2); r.lean = 0.42 * k; r.arm = lerp(-1.05, 1.25, k); r.reach = 0.3 * k; r.squash = 1 - 0.16 * k; r.eyes = 1; } else { const k = span(p, 0.32, 0.44); r.lean = lerp(0.42, -0.14, k) * (1 - span(p, 0.6, 0.84)); r.arm = lerp(1.25, -1.15, k); r.reach = 0.35 * (1 - span(p, 0.6, 0.84)); r.up = 0.3 * hill(p, 0.32, 0.84); r.eyes = 1; r.mouth = 2; }
      break;
    case 8: // draws itself up and looks: only its eyes move, and they are very large
      r.squash = 1 + 0.15 * hill(p, 0.02, 0.84); r.eyes = 3; r.arm = -1.5; r.reach = 0.3; r.lean = -0.04;
      break;
    case 9: // breathes in until it is a balloon, and lets it all go
      r.size = p < 0.36 ? 1 + 0.36 * easeInOut(span(p, 0, 0.34)) : lerp(1.36, 1, span(p, 0.36, 0.72)); r.lean = p < 0.36 ? -0.12 : 0.16 * hill(p, 0.36, 0.84); r.mouth = p < 0.36 ? 0 : 1; r.eyes = p < 0.36 ? 2 : 1; r.squash = p < 0.36 ? 1 : 0.95 + 0.04 * sin(p * 70);
      break;
    case 10: // the noodle goes up, everybody looks up, and it comes in low
      if (p < 0.38) { r.up = span(p, 0.02, 0.14); r.arm = -0.25 + 0.2 * sin(p * 30); r.dx = -0.18; r.lean = -0.1; r.eyes = 2; r.mouth = 1; } else { const k = hill(p, 0.36, 0.8); r.arm = 0.42; r.reach = k; r.lean = 0.34 * k; r.dx = 0.3 * k; r.squash = 1 - 0.18 * k; r.eyes = 1; r.mouth = 2; }
      break;
    case 11: // paws the log, puts its head down and comes like the wind; a bump, and another
      if (p < 0.2) { r.walk = p * 14; r.lean = 0.24; r.dx = -0.2 * span(p, 0, 0.12); r.eyes = 0; } else if (p < CONTACT) { r.walk = p * 12; r.lean = 0.42; r.arm = -0.05; r.reach = 0.4; r.dy = -0.12 * Math.abs(sin(p * 40)); } else { r.lean = 0.3 * (1 - span(p, 0.7, 0.84)); r.arm = -0.05; r.reach = 0.9 * (hill(p, 0.44, 0.62) + hill(p, 0.62, 0.8)); r.eyes = 1; r.mouth = 2; }
      break;
    default:
  }
  return r;
}

function ell(ctx: Ctx, x: number, y: number, rx: number, ry: number, rot = 0): void {
  ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, TAU); ctx.fill();
}

/**
 * What a champion's own move puts into the air, over the two of them: its maker stands at `x`, the other at `ox`,
 * their feet at `y`, `u` pixels to a unit and `dir` the way its maker faces. `rig` is the maker's as it is drawn.
 */
export function drawSig(ctx: Ctx, sig: number, p: number, rig: Rig, x: number, ox: number, y: number, u: number, dir: number, pal: Palette, still: boolean): void {
  if (p >= 0.9) return;
  const bx = x + rig.dx * u * dir;
  const by = y + rig.dy * u;
  ctx.lineCap = 'round';
  switch (sig) {
    case 0: { // two wings that beat, and a few feathers
      const beat = still ? -0.7 : -0.5 + 0.95 * sin(p * 70);
      const k = hill(p, -0.02, 0.86);
      for (const side of [-1, 1]) {
        // (each from its shoulder, in the duck's own light colour, three feathers at the tip)
        ctx.save(); ctx.translate(bx + side * 0.42 * u, by - 1.22 * u); ctx.rotate(side * beat); ctx.scale(side * k, 1);
        for (const [fill, low] of [[pal.natural[9]!.mark, 0.06], [pal.natural[9]!.belly, 0]] as const) {
          ctx.fillStyle = fill; ctx.beginPath(); ctx.moveTo(-0.08 * u, (low - 0.12) * u);
          ctx.quadraticCurveTo(0.7 * u, (low - 0.42) * u, 1.16 * u, (low - 0.1) * u);
          for (let i = 0; i < 3; i++) ctx.quadraticCurveTo((1.12 - i * 0.3) * u, (low + 0.2 + i * 0.05) * u, (0.84 - i * 0.3) * u, (low + 0.08 + i * 0.05) * u);
          ctx.quadraticCurveTo(0.05 * u, (low + 0.3) * u, -0.08 * u, (low - 0.12) * u); ctx.fill();
        }
        ctx.restore();
      }
      const q = span(p, 0.36, 0.86);
      ctx.fillStyle = pal.white;
      if (q > 0) for (let i = 0; i < 5; i++) ell(ctx, lerp(bx, ox, 0.2 + i * 0.24) + sin(q * 6 + i) * 0.16 * u, y - u * (2.5 - i * 0.3) + q * u * (1 + i * 0.15), 0.17 * u, 0.06 * u, sin(q * 7 + i));
      break;
    }
    case 1: { // the flour: out of the noodle in one long puff, and over the other's head
      const q = span(p, 0.38, 0.56);
      if (q <= 0) break;
      ctx.globalAlpha = 0.95 * (1 - span(p, 0.66, 0.9));
      ctx.fillStyle = pal.white;
      for (let i = 0; i < 8; i++) { const at = Math.min(1, q * 1.15) * (0.24 + i * 0.12); ell(ctx, lerp(bx + dir * u * 0.9, ox, at), y - u * (1.35 + 0.5 * at + 0.24 * sin(i * 2.4)), u * (0.2 + 0.44 * q * at + 0.05 * (i % 3)), u * (0.18 + 0.36 * q * at)); }
      ctx.globalAlpha = 1;
      break;
    }
    case 2: { // where it flew: a dotted arc, and a ring of dust where it came down
      ctx.fillStyle = pal.white;
      if (p > 0.24 && p < 0.62) for (let i = 1; i < 6; i++) ell(ctx, bx - dir * u * 0.42 * i, y - u * (0.6 + 1.1 * sin(clamp01(span(p, 0.18, CONTACT) - i * 0.12) * Math.PI)), u * (0.12 - i * 0.013), u * (0.12 - i * 0.013));
      dust(ctx, x, y, u, span(p, 0.48, 0.8), pal);
      break;
    }
    case 3: { // the whoosh of a ball that rolls
      if (p < 0.14 || p > 0.78) break;
      ctx.strokeStyle = pal.white; ctx.lineWidth = u * 0.09;
      for (let i = 0; i < 2; i++) { const s = i ? 1 : -1; ctx.beginPath(); ctx.arc(bx, by - u * 0.86, u * 1.16, (i ? 0 : Math.PI) - 0.5 + s * rig.dx, (i ? 0 : Math.PI) + 0.4 + s * rig.dx); ctx.stroke(); }
      break;
    }
    case 4: { // the tail: up it goes, and down on the log
      if (p < 0.08 || p >= 0.78) break;
      // (it gathers itself with a small shiver before it comes down)
      const lift = p < 0.44 ? 1.35 * easeOutCubic(span(p, 0.1, 0.36)) + (still ? 0 : 0.09 * sin(p * 210) * span(p, 0.3, 0.42)) : 1.35 * (1 - span(p, 0.44, CONTACT));
      ctx.save(); ctx.translate(bx + dir * 0.42 * u, by - 0.34 * u); ctx.rotate(-dir * lift);
      ctx.fillStyle = pal.natural[8]!.mark; ell(ctx, dir * 0.95 * u, 0, 0.95 * u, 0.36 * u);
      ctx.strokeStyle = pal.natural[8]!.dark; ctx.lineWidth = 0.06 * u;
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(dir * (0.5 + i * 0.4) * u, -0.24 * u); ctx.lineTo(dir * (0.7 + i * 0.4) * u, 0.24 * u); ctx.moveTo(dir * (0.7 + i * 0.4) * u, -0.24 * u); ctx.lineTo(dir * (0.5 + i * 0.4) * u, 0.24 * u); ctx.stroke(); }
      ctx.restore();
      dust(ctx, bx + dir * 1.5 * u, y, u, span(p, 0.49, 0.78), pal);
      break;
    }
    case 5: // the bump: a star of short lines where the two bellies meet
      bump(ctx, lerp(ox, bx, 0.3), y - 0.7 * u, u * 0.95, span(p, 0.46, 0.7), pal.star);
      break;
    case 6: // one star high, one star low
      bump(ctx, ox - dir * 0.4 * u, y - 2.1 * u, u * 0.7, span(p, 0.28, 0.46), pal.star);
      bump(ctx, ox - dir * 0.4 * u, y - 0.9 * u, u * 0.7, span(p, 0.5, 0.7), pal.star);
      break;
    case 7: { // the water, in an arc, drop after drop
      const q = span(p, 0.36, 0.62);
      if (q <= 0 || q >= 1) break;
      ctx.fillStyle = pal.splash;
      for (let i = 0; i < 9; i++) { const k = clamp01(q * 1.5 - i * 0.06); if (k <= 0 || k >= 1) continue; ell(ctx, lerp(bx + dir * u, ox, k), y - u * (1 + 0.9 * k + 1.5 * sin(k * Math.PI)) - (i % 3) * 0.2 * u, u * (0.17 - 0.03 * (i % 3)), u * (0.2 - 0.03 * (i % 3))); }
      break;
    }
    case 8: { // rings about its eyes, and a thought like a star
      const k = span(p, 0.1, 0.8);
      if (k <= 0 || k >= 1) break;
      ctx.strokeStyle = pal.star; ctx.lineWidth = u * 0.08; ctx.globalAlpha = 1 - k * 0.7;
      for (let i = 0; i < 2; i++) { ctx.beginPath(); ctx.arc(bx + dir * 0.28 * u, by - 2.2 * u, u * (0.6 + ((k * 1.6 + i * 0.5) % 1) * 1.1), 0, TAU); ctx.stroke(); }
      ctx.globalAlpha = 1;
      ctx.fillStyle = pal.star; ctx.beginPath(); starPath(ctx, bx, by - 3.75 * u, u * 0.42 * hill(p, 0.3, 0.84)); ctx.fill();
      break;
    }
    case 9: { // the wind: three long curls that go past the other, with a leaf or two
      const q = span(p, 0.36, 0.78);
      if (q <= 0 || q >= 1) break;
      ctx.strokeStyle = pal.white; ctx.lineWidth = u * 0.11; ctx.globalAlpha = 1 - span(q, 0.7, 1);
      const far = ox + dir * 1.6 * u;
      for (let i = 0; i < 3; i++) {
        const head = lerp(bx + dir * u, far, Math.min(1, q * 1.5));
        const tail = lerp(bx + dir * u, far, clamp01(q * 1.5 - 0.6));
        const wy = y - u * (1.1 + i * 0.6);
        ctx.beginPath(); ctx.moveTo(tail, wy); ctx.quadraticCurveTo((head + tail) / 2, wy + (i % 2 ? 0.3 : -0.3) * u, head, wy); ctx.arc(head, wy - 0.18 * u, 0.18 * u, Math.PI / 2, dir > 0 ? -Math.PI * 0.8 : Math.PI * 1.8, dir > 0); ctx.stroke();
      }
      ctx.fillStyle = pal.lily.face;
      for (let i = 0; i < 2; i++) ell(ctx, lerp(bx, far, clamp01(q * 1.4 - i * 0.2)), y - u * (1.5 + i * 0.6 + 0.3 * sin(q * 9 + i * 2)), u * 0.16, u * 0.08, q * 8);
      ctx.globalAlpha = 1;
      break;
    }
    case 10: { // the other looks up: where did it go?
      const k = hill(p, 0.12, 0.46);
      if (k > 0.05) { ctx.fillStyle = pal.white; const s = u * 0.5 * k; const qx = ox; const qy = y - 3.15 * u; ctx.strokeStyle = pal.white; ctx.lineWidth = s * 0.42; ctx.beginPath(); ctx.arc(qx, qy - s * 0.5, s * 0.6, Math.PI, Math.PI * 2.4); ctx.lineTo(qx, qy + s * 0.55); ctx.stroke(); ell(ctx, qx, qy + s * 1.15, s * 0.24, s * 0.24); }
      if (p > 0.4 && p < 0.66) { ctx.strokeStyle = pal.white; ctx.lineWidth = u * 0.1; ctx.globalAlpha = 1 - span(p, 0.5, 0.66); ctx.beginPath(); ctx.ellipse(bx + dir * 0.9 * u, y - 0.8 * u, 1.2 * u, 0.5 * u, 0, dir > 0 ? 0.2 : Math.PI - 1.8, dir > 0 ? 1.8 : Math.PI - 0.2); ctx.stroke(); ctx.globalAlpha = 1; }
      break;
    }
    case 11: { // golden streaks behind it, then a star for each bump
      const k = span(p, 0.2, 0.6);
      if (k > 0 && k < 1) { ctx.strokeStyle = pal.gold.face; ctx.lineWidth = u * 0.13; for (let i = 0; i < 4; i++) { const wy = y - u * (0.5 + i * 0.6); const len = u * (1.3 + (i % 2) * 0.6) * hill(p, 0.2, 0.6); ctx.beginPath(); ctx.moveTo(bx - dir * (0.8 + (i % 2) * 0.3) * u, wy); ctx.lineTo(bx - dir * ((0.8 + (i % 2) * 0.3) * u + len), wy); ctx.stroke(); } }
      if (p < 0.24) dust(ctx, bx - dir * 0.5 * u, y, u * 0.7, span(p, 0.02, 0.24), pal);
      bump(ctx, (bx + ox) / 2, y - 1.5 * u, u * 0.9, span(p, 0.48, 0.62), pal.gold.face);
      bump(ctx, (bx + ox) / 2, y - 1.1 * u, u * 1.1, span(p, 0.64, 0.8), pal.gold.face);
      break;
    }
    default:
  }
}

/** Dust off the log to both sides, as something heavy comes down on it. */
function dust(ctx: Ctx, x: number, y: number, u: number, k: number, pal: Palette): void {
  if (k <= 0 || k >= 1) return;
  ctx.globalAlpha = 1 - k; ctx.fillStyle = pal.white;
  for (const side of [-1, 1]) for (let i = 0; i < 3; i++) ell(ctx, x + side * u * (0.4 + k * (0.6 + i * 0.35)), y - u * (0.1 + i * 0.12 * k), u * (0.2 - i * 0.03), u * (0.15 - i * 0.02));
  ctx.globalAlpha = 1;
}
/** Short lines all round a point, as in a drawn „bump!”. */
function bump(ctx: Ctx, x: number, y: number, s: number, k: number, color: string): void {
  if (k <= 0 || k >= 1) return;
  ctx.strokeStyle = color; ctx.lineWidth = s * 0.13; ctx.globalAlpha = 1 - k * k;
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.2; const r0 = s * (0.25 + 0.4 * k); const r1 = s * (0.45 + 0.6 * k); ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r0, y + sin(a) * r0); ctx.lineTo(x + Math.cos(a) * r1, y + sin(a) * r1); ctx.stroke(); }
  ctx.globalAlpha = 1;
}
