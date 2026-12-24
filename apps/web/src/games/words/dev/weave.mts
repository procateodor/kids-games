/**
 * Lays a crossing for a level, by trying many and keeping the smallest: `npx tsx weave.mts planet plate plant ant pen net`
 * prints the lines to put in engine/levels.ts. Not a part of the game: for whoever makes levels.
 */
import { extent, faults, layBoard } from '../engine/board';
import type { Put } from '../engine/types';

const words = process.argv.slice(2);
const letters = words.join('');
let seed = 7;
const rnd = (n: number) => { seed = (Math.imul(seed, 1664525) + 1013904223) | 0; return (seed >>> 0) % n; };
let best: { put: Put[]; cost: number }[] = [];
for (let t = 0; t < 6000; t++) {
  const order = words.slice().sort(() => rnd(3) - 1).sort((a, b) => (rnd(4) ? b.length - a.length : 0));
  let put: Put[] = [[order[0]!, 0, 0]];
  let ok = true;
  for (const w of order.slice(1)) {
    const can: Put[] = [];
    for (const [v, x, y, d] of put) for (let i = 0; i < v.length; i++) for (let k = 0; k < w.length; k++) if (v[i] === w[k]) can.push(d ? [w, x - k, y + i] : [w, x + i, y - k, 1]);
    const good = can.filter((p) => !faults({ letters: `${letters}${letters}`, put: [...put, p] }).length);
    if (!good.length) { ok = false; break; }
    put = [...put, good[rnd(good.length)]!];
  }
  if (!ok) continue;
  const { cells, slots } = layBoard(put); const e = extent(cells, slots);
  const cost = Math.max(e.w, e.h) * 3 + e.w * e.h * 0.25 + cells.length * 0.8;
  const moved = put.map(([w, x, y, d]) => (d ? [w, x - e.x, y - e.y, d] : [w, x - e.x, y - e.y]) as unknown as Put);
  const same = JSON.stringify(moved);
  if (!best.some((b) => JSON.stringify(b.put) === same)) best.push({ put: moved, cost });
  best = best.sort((a, b) => a.cost - b.cost).slice(0, 4);
}
for (const b of best) {
  const { cells, slots } = layBoard(b.put); const e = extent(cells, slots);
  console.log(b.cost.toFixed(1), `${e.w}x${e.h}`, JSON.stringify(b.put));
  for (let y = 0; y < e.h; y++) console.log(Array.from({ length: e.w }, (_, x) => cells.find((c) => c.x === x && c.y === y)?.ch ?? (slots.some((s) => s.px === x && s.py === y) ? '*' : '.')).join(' '));
}
