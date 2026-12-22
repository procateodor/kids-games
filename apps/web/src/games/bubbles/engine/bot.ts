import { AIM_MAX, COLS, LIMIT_ROW, NB, RAINBOW, SPLASH, aimAt, around, fire, isColor, lowestRow, newResult, newTrace, resolve, swap, trace } from './game';
import type { GameState, Kind } from './types';

/**
 * A player for the tests and the dev tools' autopilot. It sees what a child sees (the cluster, the bubble on the
 * frog and the one that waits) and does what a careful child would: it sweeps the aim from side to side, bank shots
 * included, looks where each shot would land and what it would pop, and takes the best: fireflies first, then the most
 * bubbles popped and dropped. With nothing to pop it parks the bubble beside one of its colour, as high as it can. It
 * swaps when the waiting bubble does better.
 */
interface Plan { fired: number; rev: number; angle: number; swap: boolean; wait: number }
const plans = new WeakMap<GameState, Plan>();
const T = newTrace();
const RES = newResult();
const scratch: Kind[] = [];
const SWEEP = 0.0125;
/** How fast the bot turns the aim (a step) and how long it holds it before it blows, so a child can follow. */
const TURN = 0.1;
const HOLD = 8;

/** What putting `kind` in place `cell` is worth. */
function worth(s: GameState, cell: number, kind: Kind): number {
  for (let i = 0; i < s.grid.length; i++) scratch[i] = s.grid[i]!;
  scratch[cell] = kind;
  resolve(scratch, s.parity, cell, RES);
  const low = lowestRow(scratch) + s.ceiling;
  let v = low >= LIMIT_ROW ? -1e6 : 0;
  if (RES.np) v += 1000 + RES.np * 12 + RES.nd * 20 + RES.flies * (s.cfg.goal.kind === 'flies' ? 600 : 60);
  else {
    let same = 0;
    let other = 0;
    for (let q = 0, m = around(s.parity, cell); q < m; q++) {
      const k = s.grid[NB[q]!]!;
      if (!k) continue;
      if (k === kind || k === RAINBOW || (kind === RAINBOW && isColor(k))) same++; else other++;
    }
    v += same * 40 - other * 3 - Math.floor(cell / COLS) * 6;
    // a special bubble is kept for a better moment when the other one can go first
    if (kind === RAINBOW || kind === SPLASH) v -= 70;
  }
  // the lower the cluster hangs, the more it matters to bring its bottom up
  return v - Math.max(0, low - (LIMIT_ROW - 6)) * 45;
}

/** A whole number scrambled into [0, 1): the beginner's whims (never the run's own dice). */
function whim(n: number): number {
  let h = Math.imul(n | 0, 0x9e3779b1);
  h ^= h >>> 15; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

/** The places a shot can land in, one per run of neighbouring angles: the place, the run's middle angle, its width and whether it banks. */
interface Scan { n: number; cell: number[]; angle: number[]; width: number[]; banked: boolean[] }
const newScan = (): Scan => ({ n: 0, cell: [], angle: [], width: [], banked: [] });
const FIRST = newScan();

function scan(s: GameState, out: Scan): Scan {
  let cell = -1;
  let from = 0;
  let width = 0;
  out.n = 0;
  for (let a = -AIM_MAX; ; a += SWEEP) {
    const done = a > AIM_MAX + 1e-9;
    let c = -1;
    if (!done) { trace(s, a, T); c = T.r < 0 ? -1 : T.r * COLS + T.c; }
    if (c !== cell || done) {
      if (cell >= 0) { out.angle[out.n] = (from + a - SWEEP) / 2; out.width[out.n] = width; out.n++; }
      if (done) break;
      cell = c; from = a; width = 0;
      out.cell[out.n] = c; out.banked[out.n] = T.bounces > 0;
    }
    width++;
  }
  return out;
}

function plan(s: GameState, careful: boolean): Plan {
  const p: Plan = { fired: s.fired, rev: s.rev, angle: 0, swap: false, wait: HOLD };
  const first = scan(s, FIRST);
  let best = -Infinity;
  if (!careful) {
    // a beginner: straight shots only, any that pops something, else anywhere that does not end the run
    for (let i = 0; i < first.n; i++) {
      const cell = first.cell[i]!;
      const w = worth(s, cell, s.cur);
      const v = (w < -1e5 ? -1e6 : RES.np ? 1000 : 0) + whim(s.cfg.seed + s.fired * 7919 + cell * 104729) * 100 - (first.banked[i] ? 5000 : 0);
      if (v > best) { best = v; p.angle = first.angle[i]!; }
    }
    return p;
  }
  const picks = s.next === s.cur ? 1 : 2;
  for (let pick = 0; pick < picks; pick++) {
    for (let i = 0; i < first.n; i++) {
      // (a wider run of angles is an easier shot; a swap costs a moment)
      const v = worth(s, first.cell[i]!, pick ? s.next : s.cur) + Math.min(first.width[i]!, 8) * 0.5 - pick;
      if (v > best) { best = v; p.angle = first.angle[i]!; p.swap = pick === 1; }
    }
  }
  return p;
}

/** The bot's move before a step. `careful` false plays as a beginner does (the tests check the first levels forgive it). */
export function botMove(s: GameState, careful = true): void {
  if (s.status !== 'playing' || s.shot.on) return;
  let p = plans.get(s);
  if (!p || p.fired !== s.fired || p.rev !== s.rev) { p = plan(s, careful); plans.set(s, p); }
  if (p.swap) { p.swap = false; swap(s); return; }
  const gap = p.angle - s.aim;
  if (Math.abs(gap) > TURN) { aimAt(s, s.aim + Math.sign(gap) * TURN); return; }
  aimAt(s, p.angle);
  if (--p.wait <= 0) fire(s);
}
