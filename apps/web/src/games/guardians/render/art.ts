import { TAU, starPath } from '../../kit/canvas';
import { drawFriend, type FriendId } from '../../kit/cast';
import { drawPowerToken } from '../../kit/token';
import type { PilotId, RocketId } from '../engine/data';
import type { BeamKind, CloudKind, GiftKind, HazardKind } from '../engine/types';
import type { Palette, Tint, Tone } from './palette';

/**
 * Everything Sky Guardians draws that is not the sky itself (D-200): the twenty-two clouds, the twelve big ones, the
 * four rockets, what falls, the gifts and the raindrop. One function a thing, each about its own middle and sized by
 * one number, flat shapes on a darker lip. They are drawn once into small pictures and stamped from there
 * (renderer.ts), so nothing here runs every frame.
 */

type Ctx = CanvasRenderingContext2D;
/** A cloud's face: 0 sulking, 1 happy (tickled away), 2 an "oh" (about to swoop), 3 laughing (a big cloud's weak moment). */
export type Mood = 0 | 1 | 2 | 3;

/* ---------------- shapes ---------------- */

/** A puffy outline as circles: x, y and radius by turns, in units of the cloud's size. */
const BODY = {
  puff: [-0.52, 0.12, 0.46, -0.08, -0.22, 0.58, 0.5, 0.06, 0.5, -0.2, 0.3, 0.5, 0.24, 0.3, 0.48],
  round: [0, 0, 0.84, -0.6, 0.22, 0.4, 0.6, 0.22, 0.4, -0.3, -0.52, 0.42, 0.34, -0.5, 0.4],
  wide: [-0.7, 0.14, 0.44, -0.3, -0.2, 0.56, 0.28, -0.26, 0.6, 0.72, 0.12, 0.46, 0, 0.3, 0.56, -0.4, 0.34, 0.46, 0.42, 0.34, 0.46],
  small: [-0.42, 0.12, 0.5, 0.06, -0.14, 0.62, 0.46, 0.14, 0.48],
  long: [-0.78, 0.08, 0.36, -0.36, -0.06, 0.48, 0.14, -0.1, 0.52, 0.6, 0.04, 0.44, -0.1, 0.22, 0.42, 0.3, 0.22, 0.4],
  wispy: [-0.36, -0.06, 0.5, 0.2, -0.16, 0.56, 0.56, 0.12, 0.38, -0.1, 0.36, 0.4, 0.26, 0.56, 0.26, -0.2, 0.74, 0.16],
  boss: [-0.66, 0.1, 0.42, -0.32, -0.3, 0.5, 0.16, -0.38, 0.54, 0.6, -0.08, 0.46, 0.7, 0.22, 0.34, -0.3, 0.3, 0.5, 0.2, 0.32, 0.52, -0.72, 0.3, 0.3],
} as const;
type BodyId = keyof typeof BODY;

function blob(ctx: Ctx, lobes: readonly number[], r: number, dy: number, color: string): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < lobes.length; i += 3) {
    const x = lobes[i]! * r;
    const y = lobes[i + 1]! * r + dy;
    const rr = lobes[i + 2]! * r;
    ctx.moveTo(x + rr, y);
    ctx.arc(x, y, rr, 0, TAU);
  }
  ctx.fill();
}
const dot = (ctx: Ctx, x: number, y: number, r: number, color: string): void => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); };
function line(ctx: Ctx, color: string, w: number, ...p: number[]): void {
  ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(p[0]!, p[1]!);
  for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i]!, p[i + 1]!);
  ctx.stroke();
}
function poly(ctx: Ctx, color: string, ...p: number[]): void {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(p[0]!, p[1]!);
  for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i]!, p[i + 1]!);
  ctx.closePath(); ctx.fill();
}
function star(ctx: Ctx, x: number, y: number, r: number, color: string, turn = 0): void {
  ctx.fillStyle = color; ctx.beginPath(); starPath(ctx, x, y, r, turn); ctx.fill();
}
/** A little lightning zigzag about (x, y), `h` tall. */
function zig(ctx: Ctx, x: number, y: number, h: number, color: string): void {
  poly(ctx, color, x + h * 0.1, y - h / 2, x - h * 0.28, y + h * 0.06, x - h * 0.02, y + h * 0.06, x - h * 0.14, y + h / 2, x + h * 0.3, y - h * 0.1, x + h * 0.04, y - h * 0.1);
}

/** A cloud's face about (0, y): the eyes `gap` apart, sized by `s`. */
function face(ctx: Ctx, pal: Palette, mood: Mood, y: number, gap: number, s: number, brow = 1): void {
  const ink = pal.eye;
  const w = Math.max(1.2, s * 0.2);
  if (mood === 1 || mood === 3) {
    // glad: eyes shut in two little arches, an open smile, rosy cheeks
    ctx.strokeStyle = ink; ctx.lineWidth = w; ctx.lineCap = 'round';
    for (const d of [-1, 1]) { ctx.beginPath(); ctx.arc(d * gap, y + s * 0.1, s * 0.34, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke(); }
    ctx.fillStyle = ink;
    ctx.beginPath(); ctx.arc(0, y + s * 0.62, s * (mood === 3 ? 0.62 : 0.46), 0, Math.PI); ctx.closePath(); ctx.fill();
    dot(ctx, -gap * 1.55, y + s * 0.62, s * 0.3, pal.cheek);
    dot(ctx, gap * 1.55, y + s * 0.62, s * 0.3, pal.cheek);
    return;
  }
  for (const d of [-1, 1]) {
    dot(ctx, d * gap, y, s * (mood === 2 ? 0.36 : 0.3), ink);
    dot(ctx, d * gap + s * 0.08, y - s * 0.1, s * 0.1, pal.white);
    // the brows of a sulk slant down to the middle
    if (mood === 0 && brow) line(ctx, ink, w * brow, d * (gap + s * 0.42), y - s * 0.66, d * (gap - s * 0.34), y - s * 0.36);
  }
  if (mood === 2) dot(ctx, 0, y + s * 0.78, s * 0.24, ink);
  else { ctx.strokeStyle = ink; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, y + s * 1.12, s * 0.42, Math.PI * 1.2, Math.PI * 1.8); ctx.stroke(); }
}

/* ---------------- the clouds ---------------- */

interface CloudLook { tint: Tint; body: BodyId; faceY?: number; brow?: number }
export const CLOUD_LOOK: Record<Exclude<CloudKind, 'boss'>, CloudLook> = {
  pouter: { tint: 'grey', body: 'puff' },
  hailer: { tint: 'slate', body: 'puff' },
  courier: { tint: 'sand', body: 'small' },
  zigzag: { tint: 'teal', body: 'small' },
  drizzler: { tint: 'ice', body: 'small' },
  puffer: { tint: 'dusk', body: 'round', faceY: 0.02 },
  mini: { tint: 'dusk', body: 'small' },
  diver: { tint: 'slate', body: 'small' },
  umbrella: { tint: 'grey', body: 'puff', faceY: -0.1 },
  grump: { tint: 'storm', body: 'wide', brow: 1.9 },
  shy: { tint: 'dusk', body: 'small', brow: 0 },
  snowy: { tint: 'ice', body: 'puff' },
  mirror: { tint: 'plum', body: 'puff', faceY: -0.08 },
  aimer: { tint: 'teal', body: 'puff' },
  frosty: { tint: 'ice', body: 'puff' },
  windy: { tint: 'slate', body: 'round', faceY: 0.02 },
  wisp: { tint: 'plum', body: 'wispy', faceY: -0.12, brow: 0 },
  zapper: { tint: 'storm', body: 'puff' },
  gloomer: { tint: 'plum', body: 'puff', brow: 1.5 },
  rumbler: { tint: 'sand', body: 'wide' },
  streaker: { tint: 'teal', body: 'long' },
  orbiter: { tint: 'teal', body: 'round', faceY: 0.02 },
};

/** What a kind carries or wears, over its body and under its face (`back`) or over both. */
function wear(ctx: Ctx, kind: CloudKind, r: number, pal: Palette, t: Tone, mood: Mood, back: boolean): void {
  const lip = r * 0.1;
  switch (kind) {
    case 'hailer':
      if (back) for (const x of [-0.42, 0, 0.42]) { dot(ctx, x * r, r * 0.84 + lip, r * 0.15, pal.hazard.hail.edge); dot(ctx, x * r, r * 0.84, r * 0.15, pal.hazard.hail.face); }
      break;
    case 'drizzler':
      if (back) for (const x of [-0.36, 0.04, 0.42]) drop(ctx, x * r, r * 0.86, r * 0.17, pal);
      break;
    case 'courier':
      if (!back) {
        // a postman's cap, and the strap of its bag
        ctx.fillStyle = pal.beam.ribbon.edge; ctx.beginPath(); ctx.roundRect(-r * 0.46, -r * 0.92 + lip * 0.6, r * 0.92, r * 0.3, r * 0.1); ctx.fill();
        ctx.fillStyle = pal.beam.ribbon.face; ctx.beginPath(); ctx.roundRect(-r * 0.46, -r * 0.92, r * 0.92, r * 0.3, r * 0.1); ctx.fill();
        ctx.fillStyle = pal.gold.face; ctx.beginPath(); ctx.roundRect(-r * 0.6, -r * 0.68, r * 1.0, r * 0.12, r * 0.06); ctx.fill();
      }
      break;
    case 'zigzag':
      if (!back) line(ctx, pal.hazard.bolt.face, r * 0.13, -r * 0.82, r * 0.42, -r * 0.5, r * 0.6, -r * 0.18, r * 0.42, r * 0.14, r * 0.6, r * 0.46, r * 0.42, r * 0.8, r * 0.6);
      break;
    case 'puffer': case 'windy':
      if (!back && mood !== 1) { dot(ctx, -r * 0.62, r * 0.26, r * 0.25, t.light); dot(ctx, r * 0.62, r * 0.26, r * 0.25, t.light); }
      if (!back && kind === 'windy') for (const d of [-1, 1]) {
        ctx.strokeStyle = pal.white; ctx.lineWidth = r * 0.09; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(d * r * 1.04, r * 0.3, r * 0.2, d > 0 ? -Math.PI * 0.8 : -Math.PI * 0.2, d > 0 ? Math.PI * 0.7 : Math.PI * 0.3 - TAU, d < 0); ctx.stroke();
      }
      break;
    case 'diver':
      if (!back) {
        // flying goggles
        line(ctx, pal.hazard.pebble.edge, r * 0.12, -r * 0.7, -r * 0.08, r * 0.7, -r * 0.08);
        for (const d of [-1, 1]) { dot(ctx, d * r * 0.27, -r * 0.04, r * 0.27, pal.gold.face); dot(ctx, d * r * 0.27, -r * 0.04, r * 0.19, pal.glass); }
      }
      break;
    case 'umbrella':
      if (back) {
        // an umbrella held under it, open downwards: beams from straight below stop here
        line(ctx, pal.hazard.pebble.edge, r * 0.1, 0, r * 0.3, 0, r * 0.98);
        ctx.fillStyle = pal.hazard.meteor.edge; ctx.beginPath(); ctx.ellipse(0, r * 0.74 + lip, r * 0.74, r * 0.46, 0, 0, Math.PI); ctx.fill();
        ctx.fillStyle = pal.warn; ctx.beginPath(); ctx.ellipse(0, r * 0.74, r * 0.74, r * 0.46, 0, 0, Math.PI); ctx.fill();
        ctx.fillStyle = pal.white; ctx.beginPath(); ctx.ellipse(0, r * 0.74, r * 0.25, r * 0.46, 0, 0, Math.PI); ctx.fill();
      }
      break;
    case 'snowy':
      if (!back) {
        blob(ctx, [-0.3, -0.62, 0.28, 0.06, -0.74, 0.32, 0.4, -0.6, 0.26], r, 0, pal.white);
        snowflake(ctx, r * 0.02, r * 0.74, r * 0.2, pal.white, r * 0.07);
      }
      break;
    case 'aimer':
      if (!back) {
        // a spyglass, pointing at the rocket
        ctx.fillStyle = pal.gold.edge; ctx.beginPath(); ctx.roundRect(-r * 0.15, r * 0.38, r * 0.3, r * 0.62, r * 0.06); ctx.fill();
        ctx.fillStyle = pal.gold.face; ctx.beginPath(); ctx.roundRect(-r * 0.2, r * 0.84, r * 0.4, r * 0.2, r * 0.06); ctx.fill();
      }
      break;
    case 'zapper':
      if (!back) { zig(ctx, -r * 0.36, -r * 0.9, r * 0.5, pal.hazard.bolt.face); zig(ctx, r * 0.4, -r * 0.86, r * 0.42, pal.hazard.bolt.face); }
      break;
    case 'gloomer':
      if (!back) {
        // a little cloud of its own over its head
        blob(ctx, BODY.small, r * 0.34, -r * 0.98 + lip * 0.6, pal.sulk.storm.edge);
        blob(ctx, BODY.small, r * 0.34, -r * 0.98, pal.sulk.storm.face);
      }
      break;
    case 'rumbler':
      if (!back) for (const [x, y, s] of [[-0.7, 0.16, 0.1], [0.66, -0.12, 0.12], [0.2, 0.52, 0.09], [-0.34, -0.46, 0.08], [0.78, 0.3, 0.07]] as const) dot(ctx, x * r, y * r, s * r, t.edge);
      break;
    case 'streaker':
      if (back) for (const [y, w] of [[-0.3, 0.5], [0.02, 0.7], [0.32, 0.44]] as const) line(ctx, pal.white, r * 0.09, -r * 1.02, y * r, -r * (1.02 + w), y * r);
      break;
    case 'orbiter':
      if (back) { ctx.strokeStyle = t.light; ctx.lineWidth = r * 0.07; ctx.beginPath(); ctx.ellipse(0, 0, r * 1.5, r * 0.62, 0, 0, TAU); ctx.stroke(); }
      break;
    case 'shy':
      if (!back) { dot(ctx, -r * 0.5, r * 0.18, r * 0.17, pal.cheek); dot(ctx, r * 0.5, r * 0.18, r * 0.17, pal.cheek); }
      break;
    default:
  }
}

/** A cloud about (0, 0), `r` its radius in pixels. A happy cloud is white whatever its kind. */
export function drawCloud(ctx: Ctx, kind: Exclude<CloudKind, 'boss'>, r: number, mood: Mood, pal: Palette): void {
  const look = CLOUD_LOOK[kind];
  const t = mood === 1 ? pal.happy : pal.sulk[look.tint];
  const lobes = BODY[look.body];
  const k = kind === 'grump' ? 0.92 : kind === 'streaker' ? 0.9 : 1;
  wear(ctx, kind, r, pal, t, mood, true);
  blob(ctx, lobes, r * k, r * 0.11, t.edge);
  blob(ctx, lobes, r * k, 0, t.face);
  // a soft light on its top lobe
  dot(ctx, -r * 0.16, -r * 0.42 * k, r * 0.2, t.light);
  face(ctx, pal, mood, (look.faceY ?? 0) * r, r * (kind === 'mini' ? 0.24 : 0.25), r * (kind === 'mini' ? 0.34 : 0.3), look.brow ?? 1);
  wear(ctx, kind, r, pal, t, mood, false);
}

/** The tints of the twelve big clouds, in the journey's order. */
const BOSS_TINT: readonly Tint[] = ['grey', 'ice', 'plum', 'slate', 'dusk', 'teal', 'ice', 'storm', 'plum', 'slate', 'sand', 'storm'];

/** A big cloud about (0, 0), `r` its radius: the same big body, each with its own hat, beard or crown. */
export function drawBoss(ctx: Ctx, id: number, r: number, mood: Mood, pal: Palette): void {
  const t = mood === 1 ? pal.happy : pal.sulk[BOSS_TINT[id % 12]!];
  const lip = r * 0.08;
  const gold = pal.gold;
  // behind the body
  if (id === 9) for (const [x, w] of [[-0.5, 0.9], [0, 1.2], [0.5, 0.8]] as const) line(ctx, pal.hazard.hail.face, r * 0.14, x * r, -r * 0.5, x * r * 1.3, -r * (0.7 + w * 0.5));
  if (id === 10) { ctx.strokeStyle = gold.edge; ctx.lineWidth = r * 0.16; ctx.beginPath(); ctx.ellipse(0, r * 0.06, r * 1.34, r * 0.4, -0.22, Math.PI, TAU); ctx.stroke(); }
  if (id === 11) poly(ctx, pal.warn, -r * 0.9, r * 0.2, -r * 1.12, r * 0.84, r * 1.12, r * 0.84, r * 0.9, r * 0.2);
  blob(ctx, BODY.boss, r, lip * 1.3, t.edge);
  blob(ctx, BODY.boss, r, 0, t.face);
  dot(ctx, -r * 0.3, -r * 0.5, r * 0.16, t.light);
  face(ctx, pal, mood, -r * 0.02, r * 0.26, r * 0.25, 1.5);
  const hatY = -r * 0.78;
  switch (id % 12) {
    case 0:
      // a flat cap and a bushy moustache
      ctx.fillStyle = pal.hazard.pebble.edge; ctx.beginPath(); ctx.ellipse(r * 0.04, hatY + lip, r * 0.56, r * 0.2, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = pal.hazard.pebble.face; ctx.beginPath(); ctx.ellipse(r * 0.04, hatY, r * 0.56, r * 0.2, 0, 0, TAU); ctx.fill();
      if (mood !== 1 && mood !== 3) { dot(ctx, -r * 0.17, r * 0.22, r * 0.15, pal.white); dot(ctx, r * 0.17, r * 0.22, r * 0.15, pal.white); dot(ctx, -r * 0.36, r * 0.2, r * 0.1, pal.white); dot(ctx, r * 0.36, r * 0.2, r * 0.1, pal.white); }
      break;
    case 1:
      // a veil of mist, and a pearl
      ctx.globalAlpha = 0.6;
      for (const y of [0.42, 0.62]) { ctx.fillStyle = pal.white; ctx.beginPath(); ctx.roundRect(-r * 0.98, y * r, r * 1.96, r * 0.12, r * 0.06); ctx.fill(); }
      ctx.globalAlpha = 1;
      dot(ctx, 0, hatY + r * 0.06, r * 0.12, pal.white);
      line(ctx, pal.white, r * 0.05, -r * 0.4, hatY + r * 0.12, 0, hatY + r * 0.06, r * 0.4, hatY + r * 0.12);
      break;
    case 2:
      // a top hat and a monocle
      ctx.fillStyle = pal.eye; ctx.beginPath(); ctx.roundRect(-r * 0.3, hatY - r * 0.5, r * 0.6, r * 0.56, r * 0.05); ctx.fill();
      ctx.beginPath(); ctx.roundRect(-r * 0.5, hatY, r * 1.0, r * 0.12, r * 0.06); ctx.fill();
      ctx.fillStyle = pal.warn; ctx.fillRect(-r * 0.3, hatY - r * 0.16, r * 0.6, r * 0.1);
      ctx.strokeStyle = gold.face; ctx.lineWidth = r * 0.05; ctx.beginPath(); ctx.arc(r * 0.26, -r * 0.02, r * 0.16, 0, TAU); ctx.stroke();
      line(ctx, gold.face, r * 0.035, r * 0.4, r * 0.08, r * 0.5, r * 0.5);
      break;
    case 3:
      // a great striped umbrella over it
      line(ctx, pal.hazard.pebble.edge, r * 0.07, 0, hatY - r * 0.06, 0, hatY + r * 0.3);
      ctx.fillStyle = pal.hazard.meteor.edge; ctx.beginPath(); ctx.ellipse(0, hatY - r * 0.02 + lip, r * 0.98, r * 0.52, 0, Math.PI, TAU); ctx.fill();
      ctx.fillStyle = pal.warn; ctx.beginPath(); ctx.ellipse(0, hatY - r * 0.02, r * 0.98, r * 0.52, 0, Math.PI, TAU); ctx.fill();
      ctx.fillStyle = pal.white;
      for (const x of [-0.6, 0, 0.6]) { ctx.beginPath(); ctx.ellipse(x * r, hatY - r * 0.02, r * 0.16, r * 0.5 * Math.sqrt(1 - x * x * 0.9), 0, Math.PI, TAU); ctx.fill(); }
      break;
    case 4:
      // a nightcap with a bobble
      poly(ctx, pal.beam.bubble.edge, -r * 0.44, hatY + r * 0.1, r * 0.44, hatY + r * 0.1, r * 0.7, hatY - r * 0.5);
      poly(ctx, pal.beam.bubble.face, -r * 0.44, hatY + r * 0.04, r * 0.4, hatY + r * 0.04, r * 0.68, hatY - r * 0.54);
      dot(ctx, r * 0.7, hatY - r * 0.5, r * 0.12, pal.white);
      ctx.fillStyle = pal.white; ctx.beginPath(); ctx.roundRect(-r * 0.5, hatY, r * 0.96, r * 0.14, r * 0.07); ctx.fill();
      break;
    case 5:
      // big round glasses that glint
      if (mood !== 1 && mood !== 3) for (const d of [-1, 1]) {
        dot(ctx, d * r * 0.27, -r * 0.02, r * 0.23, gold.face);
        dot(ctx, d * r * 0.27, -r * 0.02, r * 0.18, pal.glass);
        line(ctx, pal.white, r * 0.05, d * r * 0.27 - r * 0.08, -r * 0.1, d * r * 0.27 + r * 0.02, -r * 0.14);
      }
      line(ctx, gold.face, r * 0.05, -r * 0.06, -r * 0.04, r * 0.06, -r * 0.04);
      star(ctx, r * 0.02, hatY, r * 0.16, pal.white);
      break;
    case 6:
      // a woolly hat and a beard of icicles
      for (let i = 0; i < 5; i++) poly(ctx, pal.hazard.flake.face, (-0.5 + i * 0.25 - 0.1) * r, r * 0.6, (-0.5 + i * 0.25 + 0.1) * r, r * 0.6, (-0.5 + i * 0.25) * r, r * (0.92 + (i % 2) * 0.16));
      ctx.fillStyle = pal.warn; ctx.beginPath(); ctx.ellipse(0, hatY + r * 0.06, r * 0.46, r * 0.36, 0, Math.PI, TAU); ctx.fill();
      ctx.fillStyle = pal.white; ctx.beginPath(); ctx.roundRect(-r * 0.52, hatY, r * 1.04, r * 0.15, r * 0.07); ctx.fill();
      dot(ctx, 0, hatY - r * 0.34, r * 0.12, pal.white);
      break;
    case 7:
      // a crown of little lightnings
      for (const [x, h] of [[-0.44, 0.44], [-0.14, 0.6], [0.2, 0.62], [0.5, 0.42]] as const) zig(ctx, x * r, hatY - h * r * 0.3, h * r, pal.hazard.bolt.face);
      break;
    case 8:
      // a crescent moon and two stars
      dot(ctx, r * 0.06, hatY - r * 0.14, r * 0.3, gold.face);
      dot(ctx, r * 0.2, hatY - r * 0.22, r * 0.25, t.face);
      star(ctx, -r * 0.5, hatY - r * 0.04, r * 0.11, gold.face); star(ctx, r * 0.62, hatY + r * 0.2, r * 0.09, gold.face);
      break;
    case 9:
      star(ctx, 0, hatY - r * 0.04, r * 0.24, gold.face);
      break;
    case 10:
      // its ring passes in front of it too
      ctx.strokeStyle = gold.face; ctx.lineWidth = r * 0.16; ctx.lineCap = 'butt'; ctx.beginPath(); ctx.ellipse(0, r * 0.06, r * 1.34, r * 0.4, -0.22, 0, Math.PI); ctx.stroke();
      ctx.strokeStyle = gold.light; ctx.lineWidth = r * 0.05; ctx.beginPath(); ctx.ellipse(0, r * 0.06, r * 1.34, r * 0.4, -0.22, 0, Math.PI); ctx.stroke();
      break;
    default:
      // a golden crown
      poly(ctx, gold.edge, -r * 0.46, hatY + r * 0.14, -r * 0.5, hatY - r * 0.3, -r * 0.24, hatY - r * 0.08, 0, hatY - r * 0.42, r * 0.24, hatY - r * 0.08, r * 0.5, hatY - r * 0.3, r * 0.46, hatY + r * 0.14);
      poly(ctx, gold.face, -r * 0.46, hatY + r * 0.08, -r * 0.5, hatY - r * 0.36, -r * 0.24, hatY - r * 0.14, 0, hatY - r * 0.48, r * 0.24, hatY - r * 0.14, r * 0.5, hatY - r * 0.36, r * 0.46, hatY + r * 0.08);
      dot(ctx, 0, hatY - r * 0.1, r * 0.07, pal.warn); dot(ctx, -r * 0.3, hatY - r * 0.04, r * 0.05, pal.beam.bubble.face); dot(ctx, r * 0.3, hatY - r * 0.04, r * 0.05, pal.beam.bubble.face);
  }
}

/* ---------------- the rockets ---------------- */

const PILOT_FRIEND: Record<PilotId, FriendId> = { sori: 'sori', nori: 'nori', tup: 'tup', oac: 'oac' };

/** A rocket about (0, 0), nose up, `u` pixels to a field unit (it is about 1.3 units tall), with its pilot at the window. */
export function drawRocket(ctx: Ctx, id: RocketId, paint: Palette['paint'][keyof Palette['paint']], pilot: PilotId, u: number, pal: Palette): void {
  const { body, trim } = paint;
  const lip = u * 0.05;
  // each rocket's own proportions: half-width, top, bottom, the window's radius and height, the wings' reach
  const g = id === 'bondar' ? { w: 0.33, top: -0.52, bot: 0.44, win: 0.17, winY: -0.1, wing: 0.5 }
    : id === 'randunica' ? { w: 0.19, top: -0.7, bot: 0.46, win: 0.12, winY: -0.2, wing: 0.62 }
      : id === 'sapunel' ? { w: 0.25, top: -0.56, bot: 0.42, win: 0.2, winY: -0.16, wing: 0.42 }
        : { w: 0.23, top: -0.62, bot: 0.44, win: 0.14, winY: -0.16, wing: 0.46 };
  const w = g.w * u;
  const top = g.top * u;
  const bot = g.bot * u;
  // the wings, behind the hull
  for (const d of [-1, 1]) {
    if (id === 'randunica') { poly(ctx, trim.edge, d * w * 0.6, u * 0.04, d * g.wing * u, u * 0.62, d * w * 0.5, u * 0.4); poly(ctx, trim.face, d * w * 0.6, -u * 0.02, d * g.wing * u, u * 0.56, d * w * 0.5, u * 0.34); }
    else if (id === 'bondar') { ctx.fillStyle = trim.edge; ctx.beginPath(); ctx.ellipse(d * g.wing * u * 0.82, u * 0.16 + lip, u * 0.17, u * 0.24, d * 0.5, 0, TAU); ctx.fill(); ctx.fillStyle = trim.face; ctx.beginPath(); ctx.ellipse(d * g.wing * u * 0.82, u * 0.16, u * 0.17, u * 0.24, d * 0.5, 0, TAU); ctx.fill(); }
    else if (id === 'sapunel') { dot(ctx, d * g.wing * u * 0.86, u * 0.3 + lip, u * 0.15, trim.edge); dot(ctx, d * g.wing * u * 0.86, u * 0.3, u * 0.15, trim.face); }
    else { poly(ctx, trim.edge, d * w * 0.7, u * 0.06, d * g.wing * u, u * 0.52, d * w * 0.7, u * 0.5); poly(ctx, trim.face, d * w * 0.7, 0, d * g.wing * u, u * 0.46, d * w * 0.7, u * 0.44); }
  }
  // the hull: a capsule with a pointed nose
  const hull = (dy: number, color: string): void => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-w, bot + dy);
    ctx.lineTo(-w, top + w * 1.5 + dy);
    ctx.quadraticCurveTo(-w, top + w * 0.2 + dy, 0, top + dy);
    ctx.quadraticCurveTo(w, top + w * 0.2 + dy, w, top + w * 1.5 + dy);
    ctx.lineTo(w, bot + dy);
    ctx.quadraticCurveTo(0, bot + w * 0.5 + dy, -w, bot + dy);
    ctx.fill();
  };
  hull(lip, body.edge);
  hull(0, body.face);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-w, bot); ctx.lineTo(-w, top + w * 1.5); ctx.quadraticCurveTo(-w, top + w * 0.2, 0, top); ctx.quadraticCurveTo(w, top + w * 0.2, w, top + w * 1.5); ctx.lineTo(w, bot); ctx.quadraticCurveTo(0, bot + w * 0.5, -w, bot);
  ctx.clip();
  // the nose and a band in the trim's colour (the rainbow paint has all its stripes)
  if (paint.stripes) paint.stripes.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(-w, bot - (i + 1) * u * 0.075, w * 2, u * 0.08); });
  else { ctx.fillStyle = trim.face; ctx.fillRect(-w, bot - u * 0.16, w * 2, u * 0.1); if (id === 'bondar') ctx.fillRect(-w, bot - u * 0.34, w * 2, u * 0.1); }
  ctx.fillStyle = trim.face; ctx.fillRect(-w, top, w * 2, w * 1.05);
  ctx.restore();
  // the window, with the pilot looking out
  const wy = g.winY * u;
  const wr = g.win * u;
  dot(ctx, 0, wy, wr * 1.24, trim.edge);
  dot(ctx, 0, wy, wr, pal.glass);
  ctx.save();
  ctx.beginPath(); ctx.arc(0, wy, wr, 0, TAU); ctx.clip();
  drawFriend(ctx, PILOT_FRIEND[pilot], 0, wy + wr * 0.12, wr * 0.86);
  ctx.restore();
  // the engine's bell
  ctx.fillStyle = pal.sulk.storm.face; ctx.beginPath(); ctx.roundRect(-w * 0.6, bot + w * 0.1, w * 1.2, u * 0.1, u * 0.03); ctx.fill();
}

/** The parachute a rocket glides home on, over (0, 0). */
export function drawChute(ctx: Ctx, u: number, pal: Palette): void {
  line(ctx, pal.white, u * 0.03, -u * 0.5, -u * 0.9, 0, -u * 0.3, u * 0.5, -u * 0.9);
  ctx.fillStyle = pal.warn; ctx.beginPath(); ctx.ellipse(0, -u * 0.9, u * 0.56, u * 0.4, 0, Math.PI, TAU); ctx.fill();
  ctx.fillStyle = pal.white;
  for (const x of [-0.34, 0.34]) { ctx.beginPath(); ctx.ellipse(x * u, -u * 0.9, u * 0.1, u * 0.34, 0, Math.PI, TAU); ctx.fill(); }
}

/* ---------------- what falls and what is gathered ---------------- */

function snowflake(ctx: Ctx, x: number, y: number, r: number, color: string, w: number): void {
  ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i < 3; i++) { const a = (i * Math.PI) / 3; ctx.moveTo(x - Math.cos(a) * r, y - Math.sin(a) * r); ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
  ctx.stroke();
}

/** Something a cloud lets fall, about (0, 0), `r` its radius: each with a dark rim, so it reads on any sky. */
export function drawHazard(ctx: Ctx, kind: HazardKind, r: number, pal: Palette): void {
  const t = pal.hazard[kind];
  const rim = Math.max(1.5, r * 0.22);
  switch (kind) {
    case 'snow':
      dot(ctx, 0, 0, r + rim * 0.4, pal.rim);
      dot(ctx, 0, 0, r * 0.84, t.edge);
      snowflake(ctx, 0, 0, r * 0.7, t.face, r * 0.26);
      break;
    case 'bolt':
      ctx.lineJoin = 'round'; ctx.strokeStyle = pal.rim; ctx.lineWidth = rim * 1.6;
      ctx.beginPath(); ctx.moveTo(r * 0.3, -r * 1.5); ctx.lineTo(-r * 0.7, r * 0.1); ctx.lineTo(r * 0.1, r * 0.1); ctx.lineTo(-r * 0.3, r * 1.5); ctx.lineTo(r * 0.8, -r * 0.3); ctx.lineTo(0, -r * 0.3); ctx.closePath(); ctx.stroke();
      ctx.fillStyle = t.face; ctx.fill();
      break;
    case 'meteor':
      ctx.fillStyle = pal.rim; ctx.beginPath(); starPath(ctx, 0, 0, r * 1.36 + rim); ctx.fill();
      star(ctx, 0, 0, r * 1.3, t.face);
      star(ctx, 0, 0, r * 0.62, pal.hazard.bolt.face);
      break;
    case 'flake':
      poly(ctx, pal.rim, 0, -r - rim, r + rim, 0, 0, r + rim, -r - rim, 0);
      poly(ctx, t.face, 0, -r, r, 0, 0, r, -r, 0);
      poly(ctx, pal.white, 0, -r * 0.5, r * 0.5, 0, 0, r * 0.5, -r * 0.5, 0);
      break;
    case 'pebble':
      ctx.fillStyle = pal.rim; ctx.beginPath(); ctx.ellipse(0, 0, r * 1.08 + rim * 0.6, r * 0.9 + rim * 0.6, 0.4, 0, TAU); ctx.fill();
      ctx.fillStyle = t.face; ctx.beginPath(); ctx.ellipse(0, 0, r * 1.08, r * 0.9, 0.4, 0, TAU); ctx.fill();
      dot(ctx, -r * 0.3, -r * 0.24, r * 0.26, t.light);
      break;
    default:
      dot(ctx, 0, 0, r + rim * 0.7, pal.rim);
      dot(ctx, 0, 0, r, t.face);
      dot(ctx, -r * 0.3, -r * 0.3, r * 0.34, pal.white);
  }
}

/** A raindrop about (x, y): the game's coin. */
export function drop(ctx: Ctx, x: number, y: number, r: number, pal: Palette): void {
  const t = pal.drop;
  const shape = (dy: number, color: string): void => {
    ctx.fillStyle = color; ctx.beginPath();
    ctx.moveTo(x, y - r * 1.5 + dy);
    ctx.quadraticCurveTo(x + r * 1.2, y + r * 0.1 + dy, x + r * 0.86, y + r * 0.5 + dy);
    ctx.arc(x, y + r * 0.34 + dy, r * 0.88, 0.2, Math.PI - 0.2);
    ctx.quadraticCurveTo(x - r * 1.2, y + r * 0.1 + dy, x, y - r * 1.5 + dy);
    ctx.fill();
  };
  shape(r * 0.16, t.edge);
  shape(0, t.face);
  dot(ctx, x - r * 0.3, y + r * 0.3, r * 0.22, t.light);
}

/** A beam's own sign, white on its colour: also the beam's sign in the bar and in the camp. */
export function beamSign(ctx: Ctx, kind: BeamKind, r: number, color: string): void {
  const w = Math.max(1.5, r * 0.2);
  switch (kind) {
    case 'sun':
      dot(ctx, 0, 0, r * 0.4, color);
      for (let i = 0; i < 8; i++) { const a = (i * TAU) / 8; line(ctx, color, w * 0.8, Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62, Math.cos(a) * r * 0.92, Math.sin(a) * r * 0.92); }
      break;
    case 'spark':
      for (const a of [-0.6, 0, 0.6]) line(ctx, color, w, Math.sin(a) * r * 0.2, r * 0.7 - Math.cos(a) * r * 0.2, Math.sin(a) * r * 1.2, r * 0.7 - Math.cos(a) * r * 1.5);
      break;
    case 'bubble':
      ctx.strokeStyle = color; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(-r * 0.12, r * 0.1, r * 0.56, 0, TAU); ctx.stroke();
      dot(ctx, r * 0.56, -r * 0.56, r * 0.22, color);
      break;
    case 'firefly':
      dot(ctx, 0, r * 0.2, r * 0.42, color);
      ctx.fillStyle = color;
      for (const d of [-1, 1]) { ctx.beginPath(); ctx.ellipse(d * r * 0.48, -r * 0.36, r * 0.4, r * 0.22, d * 0.7, 0, TAU); ctx.fill(); }
      break;
    default:
      ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round';
      for (const k of [0.38, 0.68, 0.98]) { ctx.beginPath(); ctx.arc(0, r * 0.5, r * k, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
  }
}

const BEAMS: readonly string[] = ['sun', 'spark', 'bubble', 'firefly', 'ribbon'];

/** A gift about (0, 0), `r` its radius: a token with a sign and a colour of its own. */
export function drawGift(ctx: Ctx, kind: GiftKind, r: number, pal: Palette, font: string): void {
  if (!BEAMS.includes(kind)) { drawPowerToken(ctx, r, kind as 'shield' | 'magnet' | 'slow' | 'double', pal.gift[kind as 'shield'], pal.white, font); return; }
  const t = pal.beam[kind as BeamKind];
  // a beam's gift is a rounded square, so it is told from the round helps by its shape as well
  const lip = Math.max(1, r * 0.14);
  ctx.fillStyle = t.edge; ctx.beginPath(); ctx.roundRect(-r, -r + lip, r * 2, r * 2, r * 0.5); ctx.fill();
  ctx.fillStyle = t.face; ctx.beginPath(); ctx.roundRect(-r, -r, r * 2, r * 2, r * 0.5); ctx.fill();
  beamSign(ctx, kind as BeamKind, r * 0.66, kind === 'sun' || kind === 'bubble' ? pal.eye : pal.white);
}
