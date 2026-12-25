/**
 * Lays a language's rounds: `npx tsx lay.mts plan.txt > ../rounds/ro.ts`-to-be. A plan is written as rounds/ is, with `?`
 * for the letters and the words without their places: the smallest crossing of many tries is taken, and the letters are
 * those the words need (`word+r`: and an r more). Not a part of the game: for whoever makes levels.
 */
import { readFileSync } from 'node:fs';
import { extent, faults, layBoard, parts } from '../engine/board';
import type { Put } from '../engine/types';

let seed = 7;
const rnd = (n: number) => { seed = (Math.imul(seed, 1664525) + 1013904223) | 0; return (seed >>> 8) % n; };
const union = (words: string[]): string[] => {
  const most = new Map<string, number>();
  for (const w of words) { const c = new Map<string, number>(); for (const p of parts(w)) c.set(p, (c.get(p) ?? 0) + 1); for (const [p, n] of c) most.set(p, Math.max(n, most.get(p) ?? 0)); }
  return [...most].flatMap(([p, n]) => Array<string>(n).fill(p));
};
const round = (letters: string[], put: Put[]) => ({ kind: 'cross' as const, letters, put, gold: -1, need: 0 });
function weave(words: string[], wide: number, high: number): string {
  const letters = union(words);
  let best = ''; let least = Infinity;
  for (let t = 0; t < 4000; t++) {
    const order = words.map((w) => [w, rnd(100) - parts(w).length * 22] as const).sort((a, b) => a[1] - b[1]).map(([w]) => w);
    let put: Put[] = [[order[0]!, 0, 0]];
    for (const w of order.slice(1)) {
      const can: Put[] = [];
      for (const [v, x, y, d] of put) parts(v).forEach((a, i) => parts(w).forEach((b, k) => { if (a === b) can.push(d ? [w, x - k, y + i] : [w, x + i, y - k, 1]); }));
      const good = can.filter((p) => !faults(round(letters, [...put, p])).length);
      if (!good.length) { put = []; break; }
      put = [...put, good[rnd(good.length)]!];
    }
    if (!put.length) continue;
    const { cells, slots } = layBoard(round(letters, put)); const e = extent(cells, slots);
    const over = Math.max(0, Math.max(e.w, e.h) - wide) + Math.max(0, Math.min(e.w, e.h) - high);
    const cost = over * 50 + Math.max(e.w, e.h) * 3 + e.w * e.h * 0.3 + cells.length * 0.4;
    if (cost < least) { least = cost; const turned = e.h > e.w; best = put.map(([w, x, y, d]) => (turned ? `${w}${y - e.y}${x - e.x}${d ? '' : 'd'}` : `${w}${x - e.x}${y - e.y}${d ? 'd' : ''}`)).join(' ') + (over ? `   !! ${e.w}x${e.h}` : ''); }
  }
  return best || '!! no way';
}
let unit = 1;
for (const line of readFileSync(process.argv[2]!, 'utf8').trim().split('\n')) {
  const u = /^u(\d)-(\d)$/.exec(line);
  if (u) { unit = +u[1]!; console.log(line); continue; }
  const [sign, ...r] = line.split(' ') as [string, ...string[]];
  const at = sign === '#' ? 1 : 0;
  if (r[at] !== '?') { console.log(line); continue; }
  const words = r.slice(at + 1);
  if (sign === '"') { const [w, more = ''] = words[0]!.split('+'); console.log(`" ${w}${more} ${w} ${words.slice(1).join(' ')}`); continue; }
  const letters = union(words); const text = letters.some((c) => c.length > 1) ? letters.join(',') : letters.join('');
  if (sign === '<' || sign === '=') { console.log(sign, text, ...words); continue; }
  // syllables that do not meet stand in rows
  let put = sign === '~' && words.length < 4 ? words.map((w, i) => `${w}1${i}`).join(' ') : weave(words, unit > 5 ? 7 : 6, unit > 5 ? 7 : 5);
  if (sign === '~' && /!!/.test(put)) put = words.map((w, i) => `${w}1${i}`).join(' ');
  console.log(sign, ...r.slice(0, at), text, put);
}
