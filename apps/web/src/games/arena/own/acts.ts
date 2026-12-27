import { TAU, clamp01, easeInOut, easeOutCubic, lerp } from '../../kit/canvas';
import { setPose, type Rig } from '../render/art';
import type { Palette } from '../render/palette';
import { drawSig, setSig, sigAt } from '../render/sig';

/**
 * The twelve animals' own moves as they are seen (D-285), on the rig every pose is on: seven are a champion's joke
 * told by its own kind (render/sig.ts), five are new. And what the champions' moves never had: how the other one takes
 * it (`react`), each in its own way, always laughing or wide-eyed, never hurt. All land at `CONTACT`, half way through.
 */
type Ctx = CanvasRenderingContext2D;
const sin = Math.sin;
const cos = Math.cos;
const span = (p: number, a: number, b: number): number => clamp01((p - a) / (b - a));
const hill = (p: number, a: number, b: number): number => sin(span(p, a, b) * Math.PI);

/** Whose joke it is, by animal (the champions' twelve in league order; -1: told here). */
const LIKE = [-1, 5, 2, 10, -1, 7, -1, -1, 4, 0, -1, 11] as const;
const RABBIT = 0; const BEAR = 1; const FROG = 2; const FOX = 3; const HEDGEHOG = 4; const OTTER = 5; const SQUIRREL = 6; const OWL = 7; const BEAVER = 8; const DUCK = 9; const MOUSE = 10; const DEER = 11;
/** How many times the squirrel goes round. */
const ROUNDS = 2.5;

/** Where its maker stands, in spots: from `from`, by way of the spot beside the other, to `to`. */
export function ownAt(a: number, p: number, from: number, beside: number, to: number): number {
  if (LIKE[a]! >= 0) return sigAt(LIKE[a]!, p, from, beside, to);
  // (the rabbit and the owl do it from where they are, and step up after)
  if (a === RABBIT || a === OWL) return lerp(from, to, easeInOut(span(p, 0.7, 0.95)));
  const come = a === HEDGEHOG ? span(p, 0.16, 0.5) ** 1.6 : easeInOut(span(p, 0.04, 0.2));
  return p < 0.6 ? lerp(from, beside, come) : lerp(beside, to, easeOutCubic(span(p, 0.6, 0.92)));
}

/** The squirrel's way round, the mouse's to and fro and the deer's run-up, in pixels: every other stays at `x`. */
export function ownX(a: number, p: number, x: number, ox: number, u: number, dir: number): number {
  if (a === SQUIRREL && p > 0.18 && p < 0.74) {
    const round = ox - dir * cos(span(p, 0.2, 0.52) * ROUNDS * TAU) * u * 1.02;
    return p < 0.56 ? lerp(x, round, span(p, 0.18, 0.24)) : lerp(ox + dir * u * 1.02, x, easeInOut(span(p, 0.56, 0.74)));
  }
  if (a === MOUSE && p > 0.18 && p < 0.84) return lerp(x, ox - dir * cos(span(p, 0.22, 0.76) * 3 * TAU) * u * 0.85, Math.min(span(p, 0.18, 0.24), 1 - span(p, 0.74, 0.84)));
  // (side by side there is no way to come from: it backs up for it, pawing, and then comes)
  if (a === DEER && p < 0.5) return x - dir * u * 1.2 * clamp01(4 - Math.abs(ox - x) / u) * (p < 0.28 ? easeInOut(span(p, 0.02, 0.24)) : 1 - span(p, 0.3, 0.5) ** 2);
  return x;
}
/** Behind the other just now (the squirrel, half of each round). */
export const ownBehind = (a: number, p: number): boolean => a === SQUIRREL && p > 0.2 && p < 0.52 && sin(span(p, 0.2, 0.52) * ROUNDS * TAU) < 0;

/** Its maker's own holding of itself, `p` of the way through. */
export function setOwn(r: Rig, a: number, p: number, now: number): Rig {
  if (LIKE[a]! >= 0) return setSig(r, LIKE[a]!, p, now);
  setPose(r, 'idle', 1, now);
  switch (a) {
    case RABBIT: // one small hop, one very high, and both feet on the log
      if (p < 0.1) { r.squash = 1 - 0.18 * span(p, 0, 0.1); r.eyes = 1; } else if (p < 0.24) { r.dy = -0.6 * hill(p, 0.1, 0.24); r.squash = 1.08; r.arm = -0.5; r.eyes = 1; } else if (p < 0.29) { r.squash = 0.74; r.eyes = 2; } else if (p < 0.46) { r.dy = -1.7 * hill(p, 0.29, 0.46); r.squash = 1.16; r.up = 0.6 * hill(p, 0.29, 0.5); r.arm = -0.35; r.eyes = 2; r.mouth = 2; } else { r.squash = 1 - 0.34 * (1 - span(p, 0.5, 0.66)); r.eyes = 1; r.mouth = 2; r.arm = -0.3; }
      if (p > 0.7 && p < 0.95) r.walk = p * 4;
      break;
    case HEDGEHOG: // a ball that rolls in, bumps, rocks and is itself again, curled up a little
      if (p > 0.1 && p < 0.8) { r.ball = 1; r.walk = p < 0.5 ? span(p, 0.12, 0.5) ** 1.6 * 4.6 : 4.6 - 1.3 * easeOutCubic(span(p, 0.5, 0.8)); r.dy = p < 0.16 ? -0.5 * hill(p, 0.1, 0.18) : p < 0.5 ? -0.05 * Math.abs(sin(p * 60)) : -0.55 * hill(p, 0.5, 0.64); r.dx = -0.3 * hill(p, 0.5, 0.8); } else if (p <= 0.1) { r.squash = 1 - 0.24 * span(p, 0, 0.1); r.eyes = 1; } else { r.squash = 0.86; r.eyes = 1; r.mouth = 2; r.arm = -1.5; r.reach = 0.25; }
      break;
    case SQUIRREL: { // round the other as round a tree, higher with every round, a tap on the head, and down
      r.walk = p * 9; r.eyes = 1; r.mouth = 2;
      if (p > 0.18 && p < 0.74) {
        const t = span(p, 0.2, 0.52);
        r.size = 0.86; r.dy = p < 0.52 ? -1.9 * t : -1.9 * (1 - span(p, 0.56, 0.74) ** 2) - 0.5 * hill(p, 0.54, 0.74);
        r.flip = p < 0.52 ? (sin(t * ROUNDS * TAU) < 0 ? 1 : 0) : 1; r.lean = -0.22; r.arm = p > 0.46 && p < 0.58 ? 0.5 : -0.6;
      }
      break;
    }
    case OWL: // draws itself up and looks: only its eyes move, and they are very large
      r.squash = 1 + 0.15 * hill(p, 0.02, 0.92); r.eyes = p > 0.12 && p < 0.72 ? 3 : 0; r.arm = -1.5; r.reach = 0.3; r.lean = 0.12 * hill(p, 0.14, 0.72); r.size = 1 + 0.12 * hill(p, 0.12, 0.72);
      if (p > 0.72 && p < 0.95) r.walk = p * 4;
      break;
    default: { // the mouse, gone small, to and fro between the other's feet with a tickle
      r.walk = p * 14; r.eyes = 1; r.mouth = 2;
      if (p > 0.16 && p < 0.86) { const k = Math.min(span(p, 0.16, 0.22), 1 - span(p, 0.78, 0.86)); r.size = 1 - 0.46 * k; r.dy = -0.12 * Math.abs(sin(p * 60)) * k; r.arm = -0.9 + 0.5 * sin(p * 80) * k; r.flip = p > 0.22 && p < 0.76 && sin(span(p, 0.22, 0.76) * 3 * TAU) < 0 ? 1 : 0; }
    }
  }
  return r;
}

/** How the other takes it, over the whole of the move (it lands at a half): false where it only stands and looks. */
export function react(r: Rig, a: number, p: number, now: number): boolean {
  const q = span(p, 0.5, 0.92);
  const before = a === SQUIRREL ? 0.22 : a === OWL ? 0.3 : a === MOUSE ? 0.24 : a === FOX ? 0.08 : 0.5;
  if (p < before) return false;
  setPose(r, 'idle', 1, now);
  r.eyes = 2; r.mouth = 1; r.arm = -0.5 + 1.1 * sin(p * 26) * (1 - q);
  switch (a) {
    case RABBIT: // up it goes, feet kicking, and down again a good way off
      r.dy = -1.8 * hill(q, 0, 0.66); r.walk = q * 5; r.up = 0.8 * hill(q, 0, 0.66); r.lean = 0.3 * sin(q * 9) * (1 - q); r.squash = q < 0.66 ? 1.12 : 1 - 0.3 * hill(q, 0.66, 0.92);
      break;
    case BEAR: // off that belly as off a ball
      r.dy = -1.25 * hill(q, 0, 0.46) - 0.4 * hill(q, 0.46, 0.7); r.lean = -0.55 * hill(q, 0, 0.7); r.squash = q < 0.46 ? 1.1 : 1 - 0.2 * hill(q, 0.44, 0.6); r.walk = q * 3;
      break;
    case FROG:
      r.dy = -0.9 * hill(q, 0, 0.44); r.lean = -0.36 * hill(q, 0, 0.8); r.walk = q * 4; r.squash = 1 + 0.1 * hill(q, 0, 0.44) - 0.18 * hill(q, 0.42, 0.62);
      break;
    case FOX: // looks up after the noodle, and sits down with a bump
      if (p < 0.44) { r.lean = -0.16 * hill(p, 0.08, 0.46); r.squash = 1.08; r.arm = 0.34; break; }
      r.sit = Math.min(1, span(p, 0.5, 0.58)) * (1 - span(q, 0.72, 0.95)); r.dy = -0.3 * hill(q, 0, 0.2) - 0.16 * hill(q, 0.24, 0.4); r.lean = -0.14 * hill(q, 0, 0.9); r.squash = 1 - 0.2 * hill(q, 0.16, 0.34);
      break;
    case HEDGEHOG: // both feet in the air: something round has gone by
      r.dy = -1.15 * hill(q, 0, 0.4) - 0.55 * hill(q, 0.44, 0.72); r.walk = q * 8; r.lean = 0.22 * hill(q, 0, 0.7); r.up = 0.7 * hill(q, 0, 0.8);
      break;
    case OTTER: // wet through: a shake from ears to feet
      r.lean = -0.3 * hill(q, 0, 0.3); r.dx = q > 0.3 && q < 0.86 ? 0.11 * sin(p * 130) : 0; r.squash = 1 - 0.1 * hill(q, 0.24, 0.9); r.eyes = 1; r.walk = q * 2; r.arm = 0.5;
      break;
    case SQUIRREL: // turns after it, and is still turning when it has gone
      if (p < 0.5) { r.flip = sin(span(p, 0.2, 0.52) * ROUNDS * TAU) < 0 ? 1 : 0; r.squash = 1.05; r.arm = 0.34; break; }
      r.lean = 0.34 * sin(q * 11) * (1 - q * 0.7); r.squash = 0.94; r.walk = q * 3;
      break;
    case OWL: // very small, on tiptoe, a step and a step and a step back
      r.squash = 1 - 0.13 * span(p, 0.3, 0.42); r.arm = 1.0; r.reach = -0.3; r.lean = -0.1;
      if (p >= 0.5) { r.walk = q * 3; r.dy = -0.16 * Math.abs(sin(q * 3 * Math.PI)); r.squash = 0.95; }
      break;
    case BEAVER:
      r.dy = -1.2 * hill(q, 0, 0.38) - 0.6 * hill(q, 0.38, 0.62) - 0.25 * hill(q, 0.62, 0.78); r.squash = 1 + 0.08 * hill(q, 0, 0.3); r.walk = q * 4; r.lean = 0.16 * sin(q * 12) * (1 - q);
      break;
    case DUCK: // leaning into the wind, feet sliding
      r.lean = -0.46 * hill(q, 0, 0.94); r.eyes = 1; r.arm = -1.1 + 0.2 * sin(p * 60); r.reach = -0.3; r.walk = q * 2; r.dy = -0.1 * Math.abs(sin(p * 34)) * (1 - q);
      break;
    case MOUSE: // cannot stand still for laughing
      r.eyes = 1; r.mouth = 2; r.walk = p * 12; r.dy = p < 0.86 ? -0.34 * Math.abs(sin(p * 34)) : 0; r.lean = 0.16 * sin(p * 28); r.up = 0.8 * (1 - span(p, 0.78, 0.9)); r.arm = 0.3 * sin(p * 40);
      break;
    default: // the deer: one, and another
      r.lean = -0.4 * hill(q, 0, 0.3) - 0.5 * hill(q, 0.3, 0.8); r.dy = -0.35 * hill(q, 0.02, 0.26) - 0.8 * hill(q, 0.3, 0.66); r.walk = q * 5;
  }
  return true;
}

function ell(ctx: Ctx, x: number, y: number, rx: number, ry: number, rot = 0): void {
  ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, TAU); ctx.fill();
}
/** Dust off the log to both sides. */
function dust(ctx: Ctx, x: number, y: number, u: number, k: number, pal: Palette): void {
  if (k <= 0 || k >= 1) return;
  ctx.globalAlpha = 1 - k; ctx.fillStyle = pal.white;
  for (const side of [-1, 1]) for (let i = 0; i < 3; i++) ell(ctx, x + side * u * (0.4 + k * (0.6 + i * 0.35)), y - u * (0.1 + i * 0.12 * k), u * (0.2 - i * 0.03), u * (0.15 - i * 0.02));
  ctx.globalAlpha = 1;
}

/** What it puts into the air, over the two: its maker at `x`, the other at `ox` with its head `up` units over the log. */
export function drawOwn(ctx: Ctx, a: number, p: number, rig: Rig, x: number, ox: number, y: number, u: number, dir: number, pal: Palette, still: boolean): void {
  if (a === OTTER) { water(ctx, x, ox, y, u, dir, p, pal); drops(ctx, ox, y, u, span(p, 0.6, 0.86), pal); return; }
  if (LIKE[a]! >= 0) { drawSig(ctx, LIKE[a]!, p, rig, x, ox, y, u, dir, pal, still); return; }
  ctx.lineCap = 'round';
  switch (a) {
    case RABBIT: { // the stamp: dust, and a hump that runs along the log to the other's feet
      dust(ctx, x, y, u * 0.6, span(p, 0.24, 0.32), pal);
      dust(ctx, x, y, u * 1.2, span(p, 0.45, 0.72), pal);
      const k = span(p, 0.44, 0.54);
      if (k > 0 && k < 1) { ctx.strokeStyle = pal.white; ctx.lineWidth = u * 0.11; for (let i = 0; i < 3; i++) { const at = lerp(x, ox, clamp01(k * 1.25 - i * 0.12)); ctx.globalAlpha = 1 - i * 0.28; ctx.beginPath(); ctx.arc(at, y + u * 0.05, u * (0.5 - i * 0.1), Math.PI * 1.12, Math.PI * 1.88); ctx.stroke(); } ctx.globalAlpha = 1; }
      dust(ctx, ox, y, u, span(p, 0.77, 0.95), pal);
      break;
    }
    case HEDGEHOG: { // the wind of its rolling behind it, then a puff at the bump
      if (p > 0.18 && p < 0.52) { ctx.strokeStyle = pal.white; ctx.lineWidth = u * 0.1; for (let i = 0; i < 3; i++) { const wy = y - u * (0.35 + i * 0.5); const len = u * (0.7 + (i % 2) * 0.5) * hill(p, 0.18, 0.54); ctx.beginPath(); ctx.moveTo(x - dir * u * (1.15 + (i % 2) * 0.2), wy); ctx.lineTo(x - dir * (u * (1.15 + (i % 2) * 0.2) + len), wy); ctx.stroke(); } }
      dust(ctx, (x + ox) / 2, y, u, span(p, 0.49, 0.76), pal);
      break;
    }
    case SQUIRREL:
      if (p < 0.2) dust(ctx, x - dir * u * 0.4, y, u * 0.6, span(p, 0.02, 0.2), pal);
      giddy(ctx, ox, y - u * 2.95, u, p, still, pal);
      break;
    case OWL: { // rings from its eyes that go over to the other, and a drop on its brow
      ctx.strokeStyle = pal.star;
      for (let i = 0; i < 3; i++) {
        const k = span(p, 0.16 + i * 0.1, 0.48 + i * 0.1);
        if (k <= 0 || k >= 1) continue;
        ctx.globalAlpha = Math.min(1, 3 * (1 - k)); ctx.lineWidth = u * (0.12 - 0.04 * k);
        ctx.beginPath(); ctx.ellipse(lerp(x + dir * u * 0.5, ox - dir * u * 0.2, k), y - u * 2.1, u * (0.16 + 0.34 * k), u * (0.4 + 0.7 * k), 0, 0, TAU); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      const k = span(p, 0.42, 0.86);
      if (k > 0 && k < 1) { ctx.fillStyle = pal.bar.breath; const s = u * 0.15; const dx = ox + dir * u * 0.55; const dy = y - u * (2.35 - k * 0.45); ctx.beginPath(); ctx.moveTo(dx, dy - s * 1.9); ctx.quadraticCurveTo(dx + s * 1.5, dy + s, dx, dy + s); ctx.quadraticCurveTo(dx - s * 1.5, dy + s, dx, dy - s * 1.9); ctx.fill(); }
      break;
    }
    default: { // the mouse: little curls of laughter
      const k = span(p, 0.26, 0.84);
      if (k > 0 && k < 1) { ctx.strokeStyle = pal.star; ctx.lineWidth = u * 0.09; for (let i = 0; i < 4; i++) { const g = still ? 0.5 : (k * 4 + i * 0.25) % 1; const s = i % 2 ? 1 : -1; ctx.globalAlpha = sin(g * Math.PI); ctx.beginPath(); ctx.arc(ox + s * u * (0.95 + g * 0.35), y - u * (1.2 + (i >> 1) * 0.9 + g * 0.5), u * 0.17, s > 0 ? -1.9 : 0.4, s > 0 ? 1.2 : 3.5); ctx.stroke(); } ctx.globalAlpha = 1; }
    }
  }
}

/** Three small stars that go round a head. */
function giddy(ctx: Ctx, x: number, y: number, u: number, p: number, still: boolean, pal: Palette): void {
  const k = Math.min(span(p, 0.52, 0.58), 1 - span(p, 0.88, 0.98));
  if (k <= 0) return;
  ctx.fillStyle = pal.star;
  for (let i = 0; i < 3; i++) { const t = (still ? 0 : p * 14) + (i / 3) * TAU; ell(ctx, x + cos(t) * u * 0.62, y + sin(t) * u * 0.18, u * 0.11 * k, u * 0.11 * k); }
}
/** The noodle full of water: ripples where it dips, one fat blue jet in an arc from its end to the other's head, and a crown of drops there. */
function water(ctx: Ctx, x: number, ox: number, y: number, u: number, dir: number, p: number, pal: Palette): void {
  const dip = span(p, 0.12, 0.36);
  if (dip > 0 && dip < 1) { ctx.strokeStyle = pal.splash; ctx.lineWidth = u * 0.09; ctx.globalAlpha = 1 - dip; ctx.beginPath(); ctx.ellipse(x + dir * u * 0.95, y + u * 0.75, u * (0.25 + 0.6 * dip), u * (0.08 + 0.16 * dip), 0, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
  const head = span(p, 0.35, 0.5); const tail = span(p, 0.56, 0.72);
  if (head <= 0 || tail >= 1) return;
  const x0 = x + dir * u * 0.95; const y0 = y - u * 2.7; const y1 = y - u * 2.75;
  const at = (k: number): readonly [number, number] => [lerp(x0, ox, k), lerp(y0, y1, k) - u * 1.15 * sin(k * Math.PI)];
  for (const [ink, w] of [[pal.bar.breath, 0.42], [pal.splash, 0.14]] as const) {
    ctx.fillStyle = ink;
    for (let i = 0; i <= 26; i++) { const k = i / 26; if (k > head || k < tail) continue; const [cx, cy] = at(k); const s = u * w * (0.62 + 0.38 * sin(k * 9 - p * 60)) * Math.min(1, 0.45 + (head - k) * 4, 0.45 + (k - tail) * 5); ell(ctx, cx - (w < 0.3 ? u * 0.05 : 0), cy - (w < 0.3 ? u * 0.08 : 0), s * 0.6, s * 0.6); }
  }
  const hit = span(p, 0.49, 0.72);
  if (hit > 0 && hit < 1) for (let i = 0; i < 7; i++) { ctx.fillStyle = i % 2 ? pal.splash : pal.bar.breath; const t = Math.PI * (1.08 + 0.84 * (i / 6)); const d = u * 1.15 * easeOutCubic((hit * 2.2 + i * 0.13) % 1); ell(ctx, ox + cos(t) * d, y1 + sin(t) * d * 0.8, u * 0.13, u * 0.16); }
}
/** Water off one who shakes itself. */
function drops(ctx: Ctx, x: number, y: number, u: number, k: number, pal: Palette): void {
  if (k <= 0 || k >= 1) return;
  for (let i = 0; i < 8; i++) { ctx.fillStyle = i % 2 ? pal.splash : pal.bar.breath; const t = (i / 8) * TAU + 0.3; const d = u * (0.7 + 0.9 * easeOutCubic(k)); ell(ctx, x + cos(t) * d, y - u * 1.5 + sin(t) * d + u * 0.9 * k * k, u * 0.1 * (1 - k * 0.5), u * 0.12 * (1 - k * 0.5)); }
}
