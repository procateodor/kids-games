/**
 * Small drawing helpers of the painted glade (D-102), copied from the landing's HeroScene (D-098) so the games paint
 * in the same hand without importing the landing. Pure functions: deterministic, so a scene never jumps between renders.
 */
export const r2 = (n: number) => +n.toFixed(1);

/** Deterministic pseudo-random numbers (Park–Miller). */
export function rng(seed: number) {
  let s = seed;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}

/** One path of circles (many dots, one element). */
export const dots = (list: ReadonlyArray<readonly [number, number, number]>) =>
  list.map(([x, y, s]) => `M${r2(x - s)} ${r2(y)}a${r2(s)} ${r2(s)} 0 1 0 ${r2(2 * s)} 0a${r2(s)} ${r2(s)} 0 1 0 ${r2(-2 * s)} 0`).join('');

/** `n` petals (ellipses rx × ry, centred `dist` from the middle, turned evenly) as one path. */
export function petals(n: number, dist: number, rx: number, ry: number) {
  let d = '';
  for (let i = 0; i < n; i++) {
    const a = (i * 360) / n;
    const t = (a * Math.PI) / 180;
    const rot = (x: number, y: number) => [x * Math.cos(t) - y * Math.sin(t), x * Math.sin(t) + y * Math.cos(t)] as const;
    const [tx, ty] = rot(0, -dist - ry);
    const [bx, by] = rot(0, -dist + ry);
    d += `M${r2(tx)} ${r2(ty)}A${rx} ${ry} ${a} 1 0 ${r2(bx)} ${r2(by)}A${rx} ${ry} ${a} 1 0 ${r2(tx)} ${r2(ty)}Z`;
  }
  return d;
}

/**
 * A soft crest from x0 to x1: two sines summed, sampled every `step` units and joined by quadratic curves through the
 * midpoints (smooth, no facets). `close` drops the outline to `bottom`, for a filled hill.
 */
export function crest(o: { base: number; amp: number; period: number; phase: number; x0: number; x1: number; bottom?: number; step?: number }) {
  const step = o.step ?? 60;
  const y = (x: number) => o.base + o.amp * Math.sin((x / o.period) * Math.PI * 2 + o.phase) + o.amp * 0.4 * Math.sin((x / (o.period * 0.43)) * Math.PI * 2 + o.phase * 1.7);
  const pts: Array<[number, number]> = [];
  for (let x = o.x0; x <= o.x1 + step; x += step) pts.push([x, y(x)]);
  let d = `M${r2(pts[0]![0])} ${r2(pts[0]![1])}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [x, yy] = pts[i]!;
    const [nx, ny] = pts[i + 1]!;
    d += `Q${r2(x)} ${r2(yy)} ${r2((x + nx) / 2)} ${r2((yy + ny) / 2)}`;
  }
  const last = pts[pts.length - 1]!;
  d += `L${r2(last[0])} ${r2(last[1])}`;
  return o.bottom === undefined ? d : `${d}V${o.bottom}H${o.x0}Z`;
}
