import { AIM_MAX, COLS, FLY, LIMIT_ROW, NB, PAINT, RAINBOW, SPLASH, aimAt, around, fire, isColor, isOut, load, lowestRow, newResult, newSweep, newTrace, previewOf, resolve, swap, sweep, trace } from './game';
import type { GameState, Kind } from './types';

/**
 * A player for the tests and the dev tools' autopilot. It sees what a child sees (the cluster, the bubble on the
 * frog and the one that waits) and does what a careful child would: it sweeps the aim from side to side, bank shots
 * included, looks where each shot would land and what it would pop, and takes the best: fireflies first, then the most
 * bubbles popped and dropped. With nothing to pop it parks the bubble beside one of its colour, as high as it can. It
 * swaps when the waiting bubble does better.
 */
interface Plan { fired: number; rev: number; angle: number; swap: boolean; wait: number; /** Long breaths to blow instead of a bubble. */ big: number }
const plans = new WeakMap<GameState, Plan>();
const T = newTrace();
const RES = newResult();
const scratch: Kind[] = [];
const SWEEP = 0.0125;
/** How fast the bot turns the aim (a step) and how long it holds it before it blows, so a child can follow. */
const TURN = 0.1;
const HOLD = 8;
/** How far off a clumsy hand aims, in radians either way (about 1.5 and 3 degrees): with the shot's whole way shown, and without. */
export const CLUMSY = { seen: 0.026, blind: 0.052 } as const;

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
    if (kind === RAINBOW || kind === SPLASH || kind === PAINT) v -= 70;
  }
  // the lower the cluster hangs, the more it matters to bring its bottom up
  return v - Math.max(0, low - (LIMIT_ROW - 6)) * 45;
}

/** A whole number scrambled into [0, 1): the clumsy player's whims (never the run's own dice). */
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

/** `least`: only shots with so many neighbouring aims that land in the same place (a shot shown to a child must forgive a finger). */
function plan(s: GameState, careful: boolean, least = 1): Plan {
  const p: Plan = { fired: s.fired, rev: s.rev, angle: 0, swap: false, wait: HOLD, big: 0 };
  const first = scan(s, FIRST);
  let best = -Infinity;
  if (!careful) {
    // a clumsy player: mostly the best shot it sees for the bubble in hand, one time in five a so-so one; it swaps
    // only some of the times the waiting bubble would pop and this one would not; and its hand is a few degrees off
    const n = s.cfg.seed + s.fired * 7919;
    const noise = whim(n) < 0.2 ? 600 : 60;
    let nextPops = false;
    let banked = false;
    for (let i = 0; i < first.n; i++) {
      const cell = first.cell[i]!;
      if (!nextPops && s.next !== s.cur && worth(s, cell, s.next) >= 900) nextPops = true;
      const v = worth(s, cell, s.cur) + whim(n + cell * 104729) * noise;
      if (v > best) { best = v; p.angle = first.angle[i]!; banked = first.banked[i]!; }
    }
    if (best < 900 && nextPops && whim(n + 1) < 0.6) {
      best = -Infinity;
      for (let i = 0; i < first.n; i++) {
        const v = worth(s, first.cell[i]!, s.next) + whim(n + first.cell[i]! * 104729) * noise;
        if (v > best) { best = v; p.angle = first.angle[i]!; banked = first.banked[i]!; }
      }
      p.swap = true;
    }
    // (where the line shows the place the bubble lands in, the hand is corrected by it; elsewhere the eye guesses)
    const shown = previewOf(s);
    p.angle += (whim(n + 2) * 2 - 1) * (shown === 'full' || (shown === 'bounce' && !banked) ? CLUMSY.seen : CLUMSY.blind);
    return p;
  }
  const picks = s.next === s.cur ? 1 : 2;
  for (let pick = 0; pick < picks; pick++) {
    for (let i = 0; i < first.n; i++) {
      if (first.width[i]! < least) continue;
      // (a wider run of angles is an easier shot; a swap costs a moment)
      const v = worth(s, first.cell[i]!, pick ? s.next : s.cur) + Math.min(first.width[i]!, 8) * 0.5 - pick;
      if (v > best) { best = v; p.angle = first.angle[i]!; p.swap = pick === 1; }
    }
  }
  return best === -Infinity && least > 1 ? plan(s, careful) : p;
}

const W = newSweep();
/** Coarse on purpose: a long breath is wide, a hand needs no more. */
const WIDE_SWEEP = 0.06;

/**
 * The long breath, in place of the shot `p`: where it would take the most along. A careful player waits for a shot that pops
 * nothing, for two of them, or for a place worth ten bubbles; a clumsy one thinks of it now and then, and aims it so-so.
 */
function planLong(s: GameState, p: Plan, careful: boolean, pops: boolean): Plan {
  if (!s.breaths) return p;
  const n = s.cfg.seed + s.fired * 7919 + s.rev;
  if (!careful && !isOut(s) && whim(n + 5) > 0.4) return p;
  const big = careful || whim(n + 6) < 0.5 ? s.breaths : 1;
  let best = 0;
  let angle = 0;
  for (let a = -AIM_MAX; a <= AIM_MAX; a += WIDE_SWEEP) {
    sweep(s, a, big, W);
    let v = (W.nc + W.nl) * (careful ? 1 : 0.7 + 0.6 * whim(n + Math.round(a * 100)));
    if (s.cfg.goal.kind === 'flies') for (let i = 0; i < W.nc + W.nl; i++) if (s.grid[i < W.nc ? W.cells[i]! : W.loose[i - W.nc]!] === FLY) v += 12;
    if (v > best) { best = v; angle = a; }
  }
  if (!isOut(s) && (!best || (careful && pops && big < 2 && best < 10))) return p;
  return { ...p, angle: careful ? angle : angle + (whim(n + 7) * 2 - 1) * CLUMSY.blind, swap: false, wait: HOLD * 3, big };
}

/** A shot worth showing to a child (D-275): the aim, whether the bubble that waits goes first, where it lands and what pops with it. */
export interface Shot { angle: number; swap: boolean; cell: number; pops: number[] }

/**
 * The best shot there is now, proved by the engine's own trace: it lands where it says, and so it does
 * a degree to either side (a finger is never quite there), and it never lets the cluster down to the frog's line while another
 * would not. `pops` is empty where nothing pops: then it is the best place to put a bubble by.
 */
export function bestShot(s: GameState): Shot | null {
  if (s.status !== 'playing' || s.shot.on) return null;
  const p = plan(s, true, 4);
  trace(s, p.angle, T);
  if (T.r < 0) return null;
  const cell = T.r * COLS + T.c;
  for (let i = 0; i < s.grid.length; i++) scratch[i] = s.grid[i]!;
  scratch[cell] = p.swap ? s.next : s.cur;
  resolve(scratch, s.parity, cell, RES);
  const pops: number[] = [];
  for (let i = 0; i < RES.np; i++) if (RES.pops[i] !== cell) pops.push(RES.pops[i]!);
  return { angle: p.angle, swap: p.swap, cell, pops };
}

/** The bot's move before a step. `careful` false plays as a clumsy child does (the tests check the levels forgive it). */
export function botMove(s: GameState, careful = true): void {
  if (s.status !== 'playing' || s.shot.on) return;
  let p = plans.get(s);
  if (!p || p.fired !== s.fired || p.rev !== s.rev) {
    p = plan(s, careful);
    if (s.breaths) { trace(s, p.angle, T); p = planLong(s, p, careful, T.r >= 0 && worth(s, T.r * COLS + T.c, p.swap ? s.next : s.cur) >= 900); }
    plans.set(s, p);
  }
  if (p.big !== s.loaded) { load(s); return; }
  if (p.swap) { p.swap = false; swap(s); return; }
  const gap = p.angle - s.aim;
  if (Math.abs(gap) > TURN) { aimAt(s, s.aim + Math.sign(gap) * TURN); return; }
  aimAt(s, p.angle);
  if (--p.wait <= 0) fire(s);
}
