import { clamp01, noise } from '../../kit/canvas';

/**
 * The wind of a fast drive: thin strokes that fly past along both kerbs, more of them and longer the faster it goes. The
 * pace was told only by what passes, and a road that has grown half as fast again since the start looked the same. It
 * keeps off the lanes, where the driving is, and follows the way driven, not the clock: what stands still has no wind.
 */
const SPEED = { from: 6, full: 10 } as const;
/** Cells from one stroke to the next, and how much faster than the road they pass. */
const GAP = 1.5;
const PACE = 1.9;

/** How strong it blows at a speed (cells a second): 0 at the pace drives begin at, 1 at the fastest. */
export const rushAt = (speed: number): number => clamp01((speed - SPEED.from) / (SPEED.full - SPEED.from));

/** The strokes in sight, on the current path, in the road's own frame: `way` cells driven, the road from `top`, `high` px across, seen from `u0` to `u1`. */
export function layRush(ctx: CanvasRenderingContext2D, rush: number, way: number, u0: number, u1: number, top: number, high: number, cell: number): void {
  const wind = way * PACE;
  const last = Math.ceil((u1 / cell + wind) / GAP) + 1;
  for (let k = Math.floor((u0 / cell + wind) / GAP) - 3; k <= last; k++) {
    if (noise(k * 7 + 1) > 0.2 + 0.8 * rush) continue;
    const x = (k * GAP + noise(k * 7 + 2) * GAP - wind) * cell;
    const long = (0.6 + 2.2 * rush) * (0.7 + 0.6 * noise(k * 7 + 3)) * cell;
    // from a little inside the kerb's line out over the verge
    const out = (noise(k * 7 + 4) * 0.85 - 0.28) * cell;
    const y = k % 2 ? top - out : top + high + out;
    ctx.moveTo(x, y); ctx.lineTo(x + long, y);
  }
}
