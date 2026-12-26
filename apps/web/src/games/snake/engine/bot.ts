import { bodyCovers, heading, nextCell } from './game';
import { opposite, type Dir, type GameState } from './types';

/**
 * A simple autopilot: breadth-first search to the nearest wanted item (gems first on a gem level), steering clear of
 * walls, its body, poison and the patrollers' next cells, and only taking a path when the cell it steps into still
 * leaves room to live; otherwise it heads for the roomiest side. The tests use it to prove every level can be won;
 * the dev page can let it play.
 */
export function botDirection(s: GameState): Dir {
  const round = s.power.ring > s.timeMs ? roundIt(s) : null;
  if (round !== null) return round;
  const cfg = s.cfg;
  const n = cfg.w * cfg.h;
  const blocked = new Uint8Array(n);
  for (let c = 0; c < n; c++) if (cfg.walls[c]) blocked[c] = 1;
  for (let i = 1; i < s.snake.length; i++) blocked[s.snake[i]!] = 1;
  if (s.pendingGrowth === 0 && s.snake.length > 1) blocked[s.snake[s.snake.length - 1]!] = 0;
  for (const p of s.patrollers) {
    blocked[p.cell] = 1;
    for (const j of [p.i - 1, p.i + 1]) {
      const k = p.loop ? (j + p.cells.length) % p.cells.length : j;
      if (k >= 0 && k < p.cells.length) blocked[p.cells[k]!] = 1;
    }
  }
  for (const it of s.items) if (it.kind === 'poison') blocked[it.cell] = 1;

  const gemLevel = cfg.goal?.kind === 'gems';
  const wanted = new Uint8Array(n);
  for (const it of s.items) {
    if (gemLevel ? it.kind === 'gem' : it.kind === 'apple' || it.kind === 'golden') wanted[it.cell] = 1;
  }

  const head = s.snake[0]!;
  const options: Array<{ d: Dir; cell: number; room: number }> = [];
  for (let d = 0 as Dir; d < 4; d = (d + 1) as Dir) {
    if (d === opposite(heading(s))) continue;
    const t = nextCell(cfg, head, d, false);
    if (t.edge || blocked[t.cell] || bodyCovers(s, t.cell)) continue;
    options.push({ d, cell: t.cell, room: room(s, blocked, t.cell) });
  }
  if (!options.length) return s.dir;
  const need = Math.min(s.snake.length + 4, Math.floor(free(blocked) * 0.6));

  // BFS from each safe first step; take the shortest path to something wanted
  let best: { d: Dir; dist: number } | null = null;
  for (const o of options) {
    if (o.room < need) continue;
    const dist = distanceTo(s, blocked, wanted, o.cell);
    if (dist >= 0 && (!best || dist < best.dist)) best = { d: o.d, dist };
  }
  if (best) return best.d;
  options.sort((a, b) => b.room - a.room);
  return options[0]!.d;
}

/** With the ring's power: the way round the nearest thing worth having that has free floor on all its sides, or null. */
function roundIt(s: GameState): Dir | null {
  const { w, h, walls, portal } = s.cfg;
  const head = s.snake[0]!;
  const hx = head % w;
  const hy = Math.floor(head / w);
  let best: Dir | null = null;
  let near = 7;
  for (const it of s.items) {
    if (it.kind === 'poison' || it.kind === 'gem') continue;
    const x = it.cell % w;
    const y = Math.floor(it.cell / w);
    if (x < 1 || y < 1 || x > w - 2 || y > h - 2) continue;
    const ring = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]].map(([dx, dy]) => (y + dy!) * w + x + dx!);
    if (ring.some((c) => walls[c] || portal[c]! >= 0 || s.patrollers.some((p) => p.cells.includes(c)) || s.items.some((o) => o.cell === c && o.kind === 'poison'))) continue;
    const step = (c: number): Dir | null => { for (let d = 0 as Dir; d < 4; d = (d + 1) as Dir) if (d !== opposite(heading(s))) { const t = nextCell(s.cfg, head, d, false); if (!t.edge && t.cell === c) return d; } return null; };
    const k = ring.indexOf(head);
    if (k >= 0) {
      // on it already: round it, whichever way it was going
      const ways = [ring[(k + 1) % 8]!, ring[(k + 7) % 8]!].map(step);
      const on = ways.find((d) => d === s.dir) ?? ways.find((d) => d !== null);
      if (on !== undefined && on !== null) return on;
      continue;
    }
    // to a cell of it, straight over the open floor
    for (const c of ring) {
      const dx = (c % w) - hx; const dy = Math.floor(c / w) - hy;
      const dist = Math.abs(dx) + Math.abs(dy);
      if (dist >= near) continue;
      for (const d of [dx > 0 ? 1 : dx < 0 ? 3 : -1, dy > 0 ? 2 : dy < 0 ? 0 : -1]) {
        if (d < 0 || d === opposite(heading(s))) continue;
        const t = nextCell(s.cfg, head, d as Dir, false);
        if (t.edge || t.via !== 'move' || walls[t.cell] || s.patrollers.some((p) => p.cells.includes(t.cell)) || s.items.some((o) => o.cell === t.cell && o.kind === 'poison')) continue;
        best = d as Dir; near = dist;
        break;
      }
    }
  }
  return best;
}

function free(blocked: Uint8Array): number {
  let k = 0;
  for (let i = 0; i < blocked.length; i++) if (!blocked[i]) k++;
  return k;
}

function neighbours(s: GameState, c: number, out: number[]) {
  out.length = 0;
  for (let d = 0 as Dir; d < 4; d = (d + 1) as Dir) {
    const t = nextCell(s.cfg, c, d, false);
    if (!t.edge) out.push(t.cell);
  }
}

/** Cells reachable from `start` (capped). */
function room(s: GameState, blocked: Uint8Array, start: number): number {
  const seen = new Uint8Array(blocked.length);
  const stack = [start];
  seen[start] = 1;
  let count = 0;
  const nb: number[] = [];
  while (stack.length && count < 400) {
    const c = stack.pop()!;
    count++;
    neighbours(s, c, nb);
    for (const x of nb) if (!seen[x] && !blocked[x]) { seen[x] = 1; stack.push(x); }
  }
  return count;
}

function distanceTo(s: GameState, blocked: Uint8Array, wanted: Uint8Array, start: number): number {
  if (wanted[start]) return 0;
  const dist = new Int16Array(blocked.length).fill(-1);
  const queue = [start];
  dist[start] = 0;
  const nb: number[] = [];
  for (let qi = 0; qi < queue.length; qi++) {
    const c = queue[qi]!;
    neighbours(s, c, nb);
    for (const x of nb) {
      if (dist[x]! >= 0 || blocked[x]) continue;
      dist[x] = dist[c]! + 1;
      if (wanted[x]) return dist[x]!;
      queue.push(x);
    }
  }
  return -1;
}

