import { TAU, noise, starPath } from '../../kit/canvas';
import type { FriendId } from '../../kit/cast';
import type { Palette, SkyTones } from './palette';

/**
 * The twelve skies (D-200), each drawn to the screen's edges: two flat bands of air, what stands at the horizon
 * (meadow, lake, orchard, hills, mountains, the moon's ground, a ringed planet, the sun's palace), and two layers of
 * small things drifting down past the rocket at their own speeds, so the sky has depth. The horizon leans a little
 * against the rocket's own way. Nothing is made while drawing: every place comes from the kit's `noise`.
 *
 * The first sky's hills are drawn here. What each of the twelve has of its own (backdropFar.ts) is a file apart, fetched
 * as a run begins: until it has come, a sky shows the first one's hills in its own colours.
 */
export interface Box { l: number; t: number; r: number; b: number }

type Ctx = CanvasRenderingContext2D;

/** What those on the ground see: the rocket on the screen, how glad they are of the last wave (1 to 0), a bump, and how much of the way is done (0 to 1), which hangs a rainbow in the sky by day and joins the stars by night. `side`: how far from the left edge they have the ground to themselves where the rocket flies as low as they stand (0: it stays above them; under 0: no room). */
export interface Life { x: number; y: number; joy: number; gasp: boolean; still: boolean; done: number; grows: boolean; pilot: FriendId; side: number }

/** What a sky is drawn from: one object, filled again for each picture. */
export interface Scene { sky: number; pal: Palette; sk: SkyTones; box: Box; u: number; time: number; sway: number; w: number; h: number; far: number; near: number; b: number; life: Life | null }
/** A sky's own things: what hangs in it (a rainbow, a moon, a planet) and what stands at its horizon. */
export interface FarSkies { feature(ctx: Ctx, sc: Scene): void; horizon(ctx: Ctx, sc: Scene): void }

let farSkies: FarSkies | null = null;
let asked: Promise<void> | null = null;
/** backdropFar.ts gives its painters here as it loads. */
export function registerFarSkies(painters: FarSkies): void { farSkies = painters; }
/** Fetches the eleven later skies' own things (and what their clouds wear), once; settles when they have come. */
export function wantFarSkies(): Promise<void> {
  asked ??= import('./backdropFar').then(() => undefined, () => { asked = null; });
  return asked;
}

export const disc = (ctx: Ctx, x: number, y: number, r: number): void => { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); };
export function hill(ctx: Ctx, x: number, y: number, rx: number, ry: number): void { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, Math.PI, TAU); ctx.fill(); }
export function peak(ctx: Ctx, x: number, base: number, w: number, h: number): void { ctx.beginPath(); ctx.moveTo(x - w, base); ctx.lineTo(x, base - h); ctx.lineTo(x + w, base); ctx.closePath(); ctx.fill(); }

/** Small things drifting past: cloudlets by day, stars by night. `speed` in units a second; `across`: to the left, not down (the rocket flies to the right). */
function drift(ctx: Ctx, sk: SkyTones, box: Box, u: number, time: number, layer: number, sway: number, across: boolean): void {
  const w = box.r - box.l;
  const h = box.b - box.t;
  const n = sk.night ? (layer ? 16 : 26) : layer ? 5 : 7;
  const speed = (sk.night ? 0.12 : 0.35) * (layer ? 2.4 : 1) * u;
  const size = (layer ? 1.5 : 1) * u;
  ctx.fillStyle = sk.drift;
  for (let i = 0; i < n; i++) {
    const k = i * 13 + layer * 101;
    const gone = time * speed * (0.7 + 0.6 * noise(k + 3));
    const x = across ? box.r + size - ((noise(k + 2) * (w + size * 2) + gone) % (w + size * 2)) : box.l + noise(k + 1) * w + sway * (layer ? 0.5 : 0.2) * u;
    // (across, the cloudlets keep to the sky, over the ground)
    const y = across ? box.t + noise(k + 1) * h * (sk.night ? 0.96 : 0.7) : box.t + ((noise(k + 2) * (h + size * 2) + gone) % (h + size * 2)) - size;
    if (sk.night) {
      ctx.globalAlpha = 0.35 + 0.55 * noise(k + 4);
      const r = size * (0.035 + 0.05 * noise(k + 5));
      if (i % 5 === 0) { ctx.beginPath(); starPath(ctx, x, y, r * 2.6); ctx.fill(); } else disc(ctx, x, y, r);
    } else {
      ctx.globalAlpha = layer ? 0.5 : 0.34;
      const r = size * (0.2 + 0.16 * noise(k + 5));
      const y1 = y + r * 0.92;
      // (one outline, so its puffs do not show through each other)
      ctx.beginPath();
      ctx.moveTo(x - r * 1.6, y1); ctx.arc(x - r * 0.95, y1 - r * 0.62, r * 0.62, Math.PI * 0.6, Math.PI * 1.5); ctx.arc(x - r * 0.1, y1 - r * 0.95, r * (0.86 + 0.2 * noise(k + 6)), Math.PI * 1.05, Math.PI * 1.85); ctx.arc(x + r * 1.05, y1 - r * 0.55, r * 0.55, Math.PI * 1.4, Math.PI * 0.5);
      ctx.lineTo(x - r * 1.1, y1); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

/** Two banks of rounded hills: the meadow's own horizon, and any other sky's until its own has come. */
export function hills(ctx: Ctx, sc: Scene): void {
  const { sk, w, far, near, b, u } = sc;
  ctx.fillStyle = sk.far; hill(ctx, far - w * 0.3, b, w * 0.5, u * 2.4); hill(ctx, far + w * 0.36, b, w * 0.46, u * 1.9);
  ctx.fillStyle = sk.near; hill(ctx, near + w * 0.05, b, w * 0.62, u * 1.25);
}

const SCENE = {} as Scene;

export function drawBackdrop(ctx: Ctx, sky: number, pal: Palette, box: Box, u: number, time: number, sway: number, across = false, life: Life | null = null): void {
  const sk = pal.skies[sky % pal.skies.length]!;
  const w = box.r - box.l;
  const h = box.b - box.t;
  const cx = (box.l + box.r) / 2;
  const far = cx - sway * u * 0.25;
  const near = cx - sway * u * 0.6;
  const b = box.b;
  const sc = SCENE;
  sc.sky = sky % 12; sc.pal = pal; sc.sk = sk; sc.box = box; sc.u = u; sc.time = time; sc.sway = sway; sc.w = w; sc.h = h; sc.far = far; sc.near = near; sc.b = b; sc.life = life;
  ctx.fillStyle = sk.top;
  ctx.fillRect(box.l, box.t, w, h);
  // the lower air, its edge scalloped like a bank of cloud
  ctx.fillStyle = sk.low;
  const edge = b - h * 0.3;
  ctx.fillRect(box.l, edge, w, h * 0.3);
  const lobe = Math.max(u * 2.2, w / 9);
  for (let x = box.l - lobe + ((far - cx) % lobe); x < box.r + lobe; x += lobe) disc(ctx, x, edge + lobe * 0.2, lobe * 0.62);

  const own = sc.sky !== 0 ? farSkies : null;
  farSkies?.feature(ctx, sc);
  drift(ctx, sk, box, u, time, 0, sway, across);
  if (own) own.horizon(ctx, sc);
  else {
    hills(ctx, sc);
    // the meadow's flowers
    if (sc.sky === 0) { ctx.fillStyle = sk.glow; for (let i = 0; i < 9; i++) disc(ctx, near + (noise(i + 9) - 0.5) * w * 0.8, b - u * (0.2 + noise(i + 20) * 0.6), u * 0.09); }
    farSkies?.horizon(ctx, sc);
  }
  drift(ctx, sk, box, u, time, 1, sway, across);
}
