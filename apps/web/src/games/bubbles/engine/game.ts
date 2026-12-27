import { rand, randInt } from '../../kit/rng';
import type { BoostKind } from '../../kit/types';
import type { GameConfig, GameEvent, GameState, Kind, Preview, Result, Shot, Sweep, Trace } from './types';

/** The simulation's fixed step: 60 a second. */
export const STEP_MS = 1000 / 60;
const DT = 1 / 60;

/** The field, in bubbles: the cluster's rows, the frog's bubble and the one that waits beside him. */
export const FIELD = { w: 10, h: 13.3 } as const;
export const COLS = 10;
export const ROWS = 13;
export const R = 0.5;
/** A row's height in a honeycomb of bubbles 1 across. */
export const ROW_H = 0.866;
export const SHOOT = { x: 5, y: 11.25 } as const;
export const NEXT = { x: 7.35, y: 12.45 } as const;
/** A bubble that hangs in this row (counted from the field's top) has come down to the frog: the run is over. */
export const LIMIT_ROW = 11;
/** The line drawn over the frog: just under the last row a bubble may hang in. */
export const LINE_Y = R * 2 + (LIMIT_ROW - 1) * ROW_H + 0.12;

export const EMPTY = 0;
export const RAINBOW = 7;
export const STONE = 8;
export const SPLASH = 9;
export const FLY = 10;
export const PAINT = 11;
export const BREATH = 12;
export const isColor = (k: Kind): boolean => k >= 1 && k <= 6;

/** The aim never leans further than this from straight up (78°), so a shot always climbs. */
export const AIM_MAX = 1.36;
/** A held key turns the aim slowly at first (fine aiming) and faster after a third of a second, in radians a second. */
const TURN = { slow: 0.32, fast: 1.7, ramp: 22 } as const;
/** One tap of a key. */
export const NUDGE = 0.012;
/** The shot's pace, in bubbles a second: under half a second from the frog to the ceiling. */
export const SHOT_SPEED = 27;
/** The shot is followed in steps this long (a tenth of a bubble), so it cannot pass through one. */
const TRACE_STEP = 0.1;
/** Two bubbles touch when their middles are this near: a little under a bubble, so a shot slips through a gap one bubble wide. */
const TOUCH = 0.84;

export const POINTS = { pop: 10, drop: 20, fly: 50, shotLeft: 10, clear: 250 } as const;
export const MAX_COMBO = 5;
/** Endless: so many in a row that pop something earn a paint bubble, and so many fireflies set free come back to help. */
export const PAINT_STREAK = 5;
export const THANKS = 5;
/**
 * The long breath (D-283): the bubble's size and how near a bubble's middle must be to be taken along, for one and for two
 * joined, and how far it goes on from the first bubble it touches (off the walls too). As many as `most` are kept.
 */
export const LONG = { most: 2, r: [0, 0.62, 1.2], reach: [0, 0.95, 2.2], far: [0, 5.5, 11], aim: 0.85, speed: 15 } as const;
/** What the shop's boosts last, in shots (D-174). */
export const BOOST_SHOTS = { double: 20, slow: 30 } as const;
/** One more chance, where a level's bubbles run out: this many more. */
export const MORE_SHOTS = 8;
export const BOOSTS: readonly BoostKind[] = ['hints', 'slow', 'double', 'chance'];

/* ---------------- the honeycomb ---------------- */

const N = COLS * ROWS;
/** Row r is a short one (9 bubbles, half a bubble in). */
export const isShort = (parity: number, r: number): boolean => ((r + parity) & 1) === 1;
export const rowLen = (parity: number, r: number): number => (isShort(parity, r) ? COLS - 1 : COLS);
/** The middle of a place, in bubbles from the field's top left corner. */
export const cellX = (s: GameState, r: number, c: number): number => c + (isShort(s.parity, r) ? 1 : 0.5);
export const cellY = (s: GameState, r: number): number => R + (r + s.ceiling) * ROW_H;

/** The (up to six) places round one, written into `NB` as indexes by `around`, which returns how many. */
export const NB: number[] = [0, 0, 0, 0, 0, 0];
export function around(parity: number, i: number): number {
  const r = Math.floor(i / COLS);
  const c = i - r * COLS;
  const len = rowLen(parity, r);
  let n = 0;
  if (c > 0) NB[n++] = i - 1;
  if (c < len - 1) NB[n++] = i + 1;
  // a short row's bubble sits between columns c and c + 1 of the long rows; a long row's between c - 1 and c of the short ones
  const lo = len === COLS ? c - 1 : c;
  const other = len === COLS ? COLS - 1 : COLS;
  for (let rr = r - 1; rr <= r + 1; rr += 2) {
    if (rr < 0 || rr >= ROWS) continue;
    if (lo >= 0) NB[n++] = rr * COLS + lo;
    if (lo + 1 < other) NB[n++] = rr * COLS + lo + 1;
  }
  return n;
}

const mark = new Int32Array(N);
let stamp = 0;
const stack: number[] = [];

/** Marks the bubbles of colour `k` (and the rainbow ones) joined to place `i`, pushing them on `into` from `from`; returns the new length. */
function flood(grid: readonly Kind[], parity: number, i: number, k: Kind, into: number[], from: number): number {
  const seen = ++stamp;
  let n = from;
  stack.length = 0;
  stack.push(i);
  mark[i] = seen;
  while (stack.length) {
    const p = stack.pop()!;
    into[n++] = p;
    const m = around(parity, p);
    for (let j = 0; j < m; j++) {
      const q = NB[j]!;
      if (mark[q] === seen) continue;
      const v = grid[q]!;
      if (v === k || v === RAINBOW) { mark[q] = seen; stack.push(q); }
    }
  }
  return n;
}

export const newResult = (): Result => ({ pops: [], popKinds: [], np: 0, drops: [], dropKinds: [], nd: 0, flies: 0, paint: EMPTY, painted: [], nt: 0 });
const group: number[] = [];
const gone = new Uint8Array(N);

/** The colour a paint bubble in place `at` spreads: of those it touches, the one that takes the most bubbles with it (0: it touches none). */
function paintColor(grid: readonly Kind[], parity: number, at: number): Kind {
  const m = around(parity, at);
  let beside = 0;
  for (let q = 0; q < m; q++) if (isColor(grid[NB[q]!]!)) beside |= 1 << grid[NB[q]!]!;
  let best = EMPTY;
  let most = 0;
  for (let k = 1; k <= 6; k++) {
    if (!(beside & (1 << k))) continue;
    const n = flood(grid, parity, at, k, group, 0);
    if (n > most) { most = n; best = k; }
  }
  return best;
}

/** Marks all that still hangs from the top row, joined to it by others; what is left of `grid` hangs loose. */
function hang(grid: readonly Kind[], parity: number): void {
  const seen = ++stamp;
  stack.length = 0;
  for (let c = 0; c < COLS; c++) if (grid[c]) { mark[c] = seen; stack.push(c); }
  while (stack.length) {
    const p = stack.pop()!;
    for (let q = 0, m = around(parity, p); q < m; q++) {
      const i = NB[q]!;
      if (grid[i] && mark[i] !== seen) { mark[i] = seen; stack.push(i); }
    }
  }
}
const hangsLoose = (grid: readonly Kind[], i: number): boolean => !!grid[i] && mark[i] !== stamp;

/**
 * What the bubble just put in place `at` does, on `grid` (which is changed): three or more of its colour joined pop
 * (a rainbow bubble counts as any colour); a splash bubble pops all round it, and so does one that a shot lands
 * beside or that a pop touches; a paint bubble takes a colour from beside it, paints every bubble it touches and pops
 * with all of that colour (beside no colour at all it stays as a rainbow bubble); a firefly's bubble opens when a pop touches it; a stone never pops. Then whatever
 * no longer hangs from the top row falls. Shared by the game and the bot, which tries it on a copy.
 */
export function resolve(grid: Kind[], parity: number, at: number, out: Result): void {
  out.np = 0; out.nd = 0; out.flies = 0; out.paint = EMPTY; out.nt = 0;
  gone.fill(0);
  const pops = out.pops;
  let np = 0;
  const add = (i: number) => { if (!gone[i]) { gone[i] = 1; pops[np++] = i; } };
  if (grid[at] === PAINT) {
    const k = paintColor(grid, parity, at);
    grid[at] = k || RAINBOW;
    if (k) {
      out.paint = k;
      out.painted[out.nt++] = at;
      for (let q = 0, m = around(parity, at); q < m; q++) if (isColor(grid[NB[q]!]!)) { grid[NB[q]!] = k; out.painted[out.nt++] = NB[q]!; }
      for (let j = 0, n = flood(grid, parity, at, k, group, 0); j < n; j++) add(group[j]!);
    }
  }
  const kind = grid[at]!;
  if (isColor(kind)) {
    const n = flood(grid, parity, at, kind, group, 0);
    if (n >= 3) for (let j = 0; j < n; j++) add(group[j]!);
  } else if (kind === RAINBOW) {
    for (let k = 1; k <= 6; k++) {
      const n = flood(grid, parity, at, k, group, 0);
      if (n >= 3) for (let j = 0; j < n; j++) add(group[j]!);
    }
  } else if (kind === SPLASH) add(at);
  // a shot that lands against a splash bubble sets it off
  for (let j = 0, m = around(parity, at); j < m; j++) if (grid[NB[j]!] === SPLASH) add(NB[j]!);
  // each pop in turn: a splash takes all round it but stones; any pop opens the fireflies' bubbles and sets off the splashes beside it
  for (let j = 0; j < np; j++) {
    const p = pops[j]!;
    const splash = grid[p] === SPLASH;
    for (let q = 0, m = around(parity, p); q < m; q++) {
      const i = NB[q]!;
      const v = grid[i]!;
      if (v === FLY || v === SPLASH || (splash && v !== EMPTY && v !== STONE)) add(i);
    }
  }
  for (let j = 0; j < np; j++) {
    const p = pops[j]!;
    out.popKinds[j] = grid[p]!;
    if (grid[p] === FLY) out.flies++;
    grid[p] = EMPTY;
  }
  out.np = np;
  if (!np) return;
  hang(grid, parity);
  let nd = 0;
  for (let i = COLS; i < N; i++) {
    if (!hangsLoose(grid, i)) continue;
    out.drops[nd] = i;
    out.dropKinds[nd++] = grid[i]!;
    if (grid[i] === FLY) out.flies++;
    grid[i] = EMPTY;
  }
  out.nd = nd;
}

/** The lowest row a bubble hangs in (-1: none). */
export function lowestRow(grid: readonly Kind[]): number {
  for (let i = N - 1; i >= 0; i--) if (grid[i]) return Math.floor(i / COLS);
  return -1;
}
/** The colours hanging now, as bits (bit k for colour k). */
export function colorsOn(grid: readonly Kind[]): number {
  let bits = 0;
  for (let i = 0; i < N; i++) if (isColor(grid[i]!)) bits |= 1 << grid[i]!;
  return bits;
}
function count(s: GameState): void {
  let left = 0;
  for (let i = 0; i < N; i++) if (s.grid[i] && s.grid[i] !== STONE) left++;
  s.left = left;
}

/* ---------------- the frog's bubbles ---------------- */

/** Endless: the colours in play now (more as the run goes), and the misses a new row waits for (fewer as it goes). */
export function colorsNow(s: GameState): number {
  if (s.cfg.mode !== 'endless') return s.cfg.colors;
  return Math.min(s.cfg.maxColors, s.cfg.colors + Math.floor((s.clears * 2 + Math.floor(s.rowsIn / 4)) / 2));
}
export function missLimit(s: GameState): number {
  const [start, least, every] = s.cfg.missLimit;
  return Math.max(least, start - Math.floor(s.fired / every)) + (s.boost.slow > 0 ? 2 : 0);
}

/** A colour that still hangs in the cluster (any of the level's when none does). */
function pickColor(s: GameState): Kind {
  const bits = colorsOn(s.grid);
  if (!bits) return 1 + randInt(s, colorsNow(s));
  let n = 0;
  for (let k = 1; k <= 6; k++) if (bits & (1 << k)) n++;
  let pick = randInt(s, n);
  for (let k = 1; k <= 6; k++) if (bits & (1 << k) && pick-- === 0) return k;
  return 1;
}
function deal(s: GameState): Kind {
  s.dealt++;
  if (s.cfg.rainbowEvery && s.dealt % s.cfg.rainbowEvery === 0) return RAINBOW;
  if (s.cfg.splashEvery && s.dealt % s.cfg.splashEvery === 0) return SPLASH;
  if (s.paints > 0) { s.paints--; return PAINT; }
  if (s.cfg.paintEvery && s.dealt % s.cfg.paintEvery === 0) return PAINT;
  return pickColor(s);
}
/** The frog only ever holds colours that still hang: a colour popped away is handed back for another. */
function freshen(s: GameState): void {
  const bits = colorsOn(s.grid);
  if (!bits) return;
  if (isColor(s.cur) && !(bits & (1 << s.cur))) s.cur = pickColor(s);
  if (isColor(s.next) && !(bits & (1 << s.next))) s.next = pickColor(s);
}

/* ---------------- the cluster ---------------- */

const SIGNS = '.abcdefRSBF';

/** Hangs a cluster from its signs: `.` nothing, a–f a colour, R rainbow, S stone, B splash, F firefly. Spaces are for the eye. */
export function buildBoard(s: GameState, layout: readonly string[]): void {
  s.grid.fill(EMPTY);
  s.parity = 0;
  layout.forEach((line, r) => {
    const row = line.replace(/ /g, '');
    for (let c = 0; c < rowLen(0, r); c++) s.grid[r * COLS + c] = Math.max(0, SIGNS.indexOf(row[c] ?? '.'));
  });
}

/** One bubble of an endless row: like the one beside it or the one it hangs by often enough that colours gather. */
function seedCell(s: GameState, r: number, c: number, by: number, rich: boolean): Kind {
  const left = c > 0 ? s.grid[r * COLS + c - 1]! : EMPTY;
  if (rich) {
    const roll = rand(s);
    if (roll < 0.03) return FLY;
    if (roll < 0.045) return RAINBOW;
    if (roll < 0.06) return SPLASH;
    if (s.cfg.stones && roll < 0.085 && left !== STONE) return STONE;
  }
  const roll = rand(s);
  if (roll < 0.34 && isColor(left)) return left;
  const near = by >= 0 && by < ROWS ? s.grid[by * COLS + Math.min(c, rowLen(s.parity, by) - 1)]! : EMPTY;
  if (roll < 0.58 && isColor(near)) return near;
  return 1 + randInt(s, colorsNow(s));
}
/** Endless: a fresh cluster of `rows` rows (stones and fireflies never in the top row). */
function fillRows(s: GameState, rows: number): void {
  s.grid.fill(EMPTY);
  for (let r = 0; r < rows; r++) for (let c = 0; c < rowLen(s.parity, r); c++) s.grid[r * COLS + c] = seedCell(s, r, c, r - 1, r > 0);
}
/** Endless: every row moves down one and a new row of colours comes in at the top. */
function pushRow(s: GameState): void {
  for (let i = N - 1; i >= COLS; i--) s.grid[i] = s.grid[i - COLS]!;
  s.parity ^= 1;
  for (let c = 0; c < COLS; c++) s.grid[c] = EMPTY;
  for (let c = 0; c < rowLen(s.parity, 0); c++) s.grid[c] = seedCell(s, 0, c, 1, false);
  s.rowsIn++;
}

export const newSweep = (): Sweep => ({ pts: [], n: 0, touch: -1, len: 0, cells: [], when: [], nc: 0, loose: [], nl: 0 });
const newShot = (): Shot => ({ on: false, kind: EMPTY, pts: [], n: 0, bounces: 0, r: 0, c: 0, cum: [], len: 0, at: 0, pat: 0, seg: 0, big: 0, sweep: newSweep(), done: 0, flies: 0 });
export const newTrace = (): Trace => ({ pts: [], n: 0, bounces: 0, r: 0, c: 0 });

export function createGame(cfg: GameConfig): GameState {
  const s: GameState = {
    cfg, rng: cfg.seed | 0, status: 'playing', step: 0, timeMs: 0,
    grid: new Array<Kind>(N).fill(EMPTY), parity: 0, ceiling: 0, rev: 0,
    aim: 0, paim: 0, input: { turn: 0, fire: false, swap: false, load: false, hold: -1 }, turnSteps: 0,
    cur: EMPTY, next: EMPTY, dealt: 0, paints: 0, breaths: 0, loaded: 0, keptAt: -1000, loadedAt: -1000, blownAt: -1000, shot: newShot(), firedAt: -1000, swappedAt: -1000, sunkAt: -1000,
    shotsLeft: cfg.shots, refilled: false, fired: 0, sinceSink: 0, misses: 0, rowsIn: 0, clears: 0,
    score: 0, combo: 0, maxCombo: 0, left: 0, total: 0, flies: 0, fliesTotal: 0, popped: 0, dropped: 0,
    boost: { hints: false, chance: 0, double: 0, slow: 0 }, powerUpsUsed: 0,
  };
  if (cfg.layout) buildBoard(s, cfg.layout); else fillRows(s, cfg.rows);
  count(s);
  s.total = s.left;
  s.fliesTotal = s.grid.filter((k) => k === FLY).length;
  s.cur = deal(s);
  s.next = deal(s);
  return s;
}

/** A run's boosts, put in before its first step (D-174). */
export function applyBoosts(s: GameState, boosts: readonly BoostKind[]): void {
  for (const b of boosts) {
    if (b === 'hints') s.boost.hints = true;
    else if (b === 'chance') s.boost.chance++;
    else if (b === 'double') s.boost.double = BOOST_SHOTS.double;
    else if (b === 'slow') s.boost.slow = BOOST_SHOTS.slow;
    else continue;
    s.powerUpsUsed++;
  }
}

export const multiplier = (s: GameState): number => Math.max(1, Math.min(MAX_COMBO, s.combo));
/** How much of the shot's way the dotted line shows now. */
export const previewOf = (s: GameState): Preview => (s.boost.hints ? 'full' : s.cfg.preview);
/** The goal is met. */
export function goalMet(s: GameState): boolean {
  const g = s.cfg.goal;
  if (s.cfg.mode !== 'adventure') return false;
  // (a cluster popped to the last bubble is a level won whatever it asked: there is nothing left to do)
  return s.left === 0 || (g.kind === 'flies' ? s.flies >= g.n : g.kind === 'score' && s.score >= g.n);
}

/* ---------------- input: plain values the screen writes before a step ---------------- */

const clampAim = (a: number): number => Math.max(-AIM_MAX, Math.min(AIM_MAX, a));
/** The aim as an angle from straight up (left is negative). */
export function aimAt(s: GameState, angle: number): void { s.aim = clampAim(angle); s.paim = s.aim; }
/**
 * The aim at a point of the field (a finger, the mouse). Under the frog's bubble, where a thumb rests, the place
 * across the field sets the angle instead, so the hand hides nothing.
 */
export function aimToward(s: GameState, x: number, y: number): void {
  if (y < SHOOT.y - 0.4) aimAt(s, Math.atan2(x - SHOOT.x, SHOOT.y - y));
  else aimAt(s, ((x - SHOOT.x) / (FIELD.w / 2)) * AIM_MAX);
}
/** Keys or a stick held: -1 turns left, 1 right, 0 lets go. */
export function turn(s: GameState, dir: number): void { s.input.turn = Math.max(-1, Math.min(1, dir)); }
/** One tap of a key: a small step. */
export function nudge(s: GameState, dir: number): void { aimAt(s, s.aim + dir * NUDGE); }
export function fire(s: GameState): void { s.input.fire = true; }
export function swap(s: GameState): void { s.input.swap = true; }
/** The long breath: one more of those kept goes into the next shot; once all of them have, they go back to the leaf. */
export function load(s: GameState): void { s.input.load = true; }
/** So many long breaths taken up, whatever he has now: a finger that began on the leaf goes away from it, or comes back (0). */
export function hold(s: GameState, n: number): void { s.input.hold = n; }

/* ---------------- the shot's way ---------------- */

/** Whether a bubble with its middle at (x, y) touches one of the cluster. */
function touches(s: GameState, x: number, y: number): boolean {
  const near = Math.round((y - R) / ROW_H - s.ceiling);
  for (let r = Math.max(0, near - 1); r <= near + 1 && r < ROWS; r++) {
    const off = isShort(s.parity, r) ? 1 : 0.5;
    const cy = R + (r + s.ceiling) * ROW_H;
    const mid = Math.round(x - off);
    for (let c = Math.max(0, mid - 1); c <= mid + 1 && c < COLS; c++) {
      if (!s.grid[r * COLS + c]) continue;
      const dx = c + off - x;
      const dy = cy - y;
      if (dx * dx + dy * dy < TOUCH * TOUCH) return true;
    }
  }
  return false;
}

/** The free place nearest to (x, y) that a bubble can hang in: in the top row, or beside another bubble. */
function nearestFree(s: GameState, x: number, y: number, out: Trace): void {
  let best = Infinity;
  out.r = -1;
  for (let r = 0; r < ROWS; r++) {
    const cy = cellY(s, r);
    if (Math.abs(cy - y) > 2.2) continue;
    for (let c = 0; c < rowLen(s.parity, r); c++) {
      const i = r * COLS + c;
      if (s.grid[i]) continue;
      const dx = cellX(s, r, c) - x;
      const d = dx * dx + (cy - y) * (cy - y);
      if (d >= best) continue;
      let held = r === 0;
      for (let q = 0, m = around(s.parity, i); q < m && !held; q++) held = !!s.grid[NB[q]!];
      if (held) { best = d; out.r = r; out.c = c; }
    }
  }
}

/**
 * Where a bubble shot at `angle` goes: straight, off the side walls, until it touches the cluster or the ceiling,
 * followed a tenth of a bubble at a time; then into the nearest free place. Written into `out` (nothing is made).
 * The picture's dotted line, the shot itself and the bot all read this, so what is shown is what happens.
 */
export function trace(s: GameState, angle: number, out: Trace): Trace {
  const a = clampAim(angle);
  let x: number = SHOOT.x;
  let y: number = SHOOT.y;
  let dx = Math.sin(a);
  const dy = -Math.cos(a);
  const top = R + s.ceiling * ROW_H;
  const p = out.pts;
  let n = 0;
  p[n++] = x; p[n++] = y;
  out.bounces = 0;
  // (nothing can be touched under the lowest bubble: the look round the shot starts there)
  const under = R + (lowestRow(s.grid) + s.ceiling) * ROW_H + TOUCH;
  for (let i = 0; i < 4000 && !(y <= under && touches(s, x, y)); i++) {
    let nx = x + dx * TRACE_STEP;
    const ny = y + dy * TRACE_STEP;
    if (nx < R || nx > FIELD.w - R) {
      const wall = nx < R ? R : FIELD.w - R;
      p[n++] = wall; p[n++] = y + (ny - y) * ((wall - x) / (nx - x));
      out.bounces++;
      nx = 2 * wall - nx;
      dx = -dx;
    }
    x = nx; y = ny;
    if (y <= top) { y = top; break; }
  }
  nearestFree(s, x, y, out);
  p[n++] = x; p[n++] = y;
  if (out.r >= 0) { p[n++] = cellX(s, out.r, out.c); p[n++] = cellY(s, out.r); }
  out.n = n / 2;
  return out;
}

const SWEPT: Kind[] = [];
/**
 * The way of a long breath of `big` breaths blown at `angle`, written into `out`: straight, off the side walls, on through
 * the cluster for so far, or to the ceiling. It takes along whatever it touches, stones too; a splash bubble goes off and
 * brings those round it. The rims that show what it will take, the breath itself and the bot all read this.
 */
export function sweep(s: GameState, angle: number, big: number, out: Sweep): Sweep {
  const a = Math.max(-LONG.aim, Math.min(LONG.aim, angle));
  const size = LONG.r[big]!;
  const reach = LONG.reach[big]!;
  let x: number = SHOOT.x;
  let y: number = SHOOT.y;
  let dx = Math.sin(a);
  const dy = -Math.cos(a);
  const top = R + s.ceiling * ROW_H;
  const { pts: p, cells, when } = out;
  let n = 0;
  p[n++] = x; p[n++] = y;
  out.nc = 0; out.touch = -1;
  for (let i = 0; i < N; i++) SWEPT[i] = s.grid[i]!;
  const under = R + (lowestRow(s.grid) + s.ceiling) * ROW_H + reach;
  let far = 0;
  const take = (i: number): void => { SWEPT[i] = EMPTY; cells[out.nc] = i; when[out.nc++] = far; };
  let looked = 0;
  for (let i = 0; i < 4000; i++) {
    if (y <= under) {
      const near = Math.round((y - R) / ROW_H - s.ceiling);
      for (let r = Math.max(0, near - 2); r <= near + 2 && r < ROWS; r++) {
        const cy = cellY(s, r) - y;
        for (let c = 0, len = rowLen(s.parity, r); c < len; c++) {
          const cx = cellX(s, r, c) - x;
          if (SWEPT[r * COLS + c] && cx * cx + cy * cy < reach * reach) take(r * COLS + c);
        }
      }
      for (; looked < out.nc; looked++) {
        if (s.grid[cells[looked]!] !== SPLASH) continue;
        for (let q = 0, m = around(s.parity, cells[looked]!); q < m; q++) if (SWEPT[NB[q]!] && SWEPT[NB[q]!] !== STONE) take(NB[q]!);
      }
      if (out.touch < 0 && out.nc) out.touch = far;
    }
    if (y <= top || (out.touch >= 0 && far >= out.touch + LONG.far[big]!)) break;
    let nx = x + dx * TRACE_STEP;
    const ny = y + dy * TRACE_STEP;
    if (nx < size || nx > FIELD.w - size) {
      const wall = nx < size ? size : FIELD.w - size;
      p[n++] = wall; p[n++] = y + (ny - y) * ((wall - x) / (nx - x));
      nx = 2 * wall - nx;
      dx = -dx;
    }
    x = nx; y = ny;
    far += TRACE_STEP;
  }
  p[n++] = x; p[n++] = y;
  out.n = n / 2;
  out.len = far;
  out.nl = 0;
  hang(SWEPT, s.parity);
  for (let i = COLS; i < N; i++) if (hangsLoose(SWEPT, i)) out.loose[out.nl++] = i;
  return out;
}

/** The point `dist` along a path of `n` corners, written into `out`. */
export function pathPoint(pts: readonly number[], n: number, dist: number, out: { x: number; y: number }): void {
  let left = Math.max(0, dist);
  for (let i = 1; i < n; i++) {
    const ax = pts[i * 2 - 2]!;
    const ay = pts[i * 2 - 1]!;
    const len = Math.hypot(pts[i * 2]! - ax, pts[i * 2 + 1]! - ay);
    if (left <= len || i === n - 1) {
      const k = len > 0 ? Math.min(1, left / len) : 1;
      out.x = ax + (pts[i * 2]! - ax) * k;
      out.y = ay + (pts[i * 2 + 1]! - ay) * k;
      return;
    }
    left -= len;
  }
  out.x = pts[0] ?? 0; out.y = pts[1] ?? 0;
}

/* ---------------- a step ---------------- */

/** How long before the bubble in flight arrives the next one can already be asked for, in steps. */
const ASK_STEPS = 15;
/** Not so soon after the last one, though: that is the second half of a double tap. */
const DOUBLE_STEPS = 24;
/** A second tap on the leaf (or of its key) so soon after the first is a child's double tap: 350 ms. */
export const AGAIN_STEPS = 21;

const events: GameEvent[] = [];
const RES = newResult();

function shoot(s: GameState): void {
  const sh = s.shot;
  trace(s, s.aim, sh);
  if (sh.r < 0) return;
  sh.on = true;
  sh.kind = s.cur;
  sh.cum[0] = 0;
  for (let i = 1; i < sh.n; i++) sh.cum[i] = sh.cum[i - 1]! + Math.hypot(sh.pts[i * 2]! - sh.pts[i * 2 - 2]!, sh.pts[i * 2 + 1]! - sh.pts[i * 2 - 1]!);
  sh.len = sh.cum[sh.n - 1]!;
  sh.at = 0; sh.pat = 0; sh.seg = 0;
  s.cur = s.next;
  s.next = deal(s);
  s.fired++;
  s.firedAt = s.step;
  if (s.cfg.shots) s.shotsLeft--;
  events.push({ type: 'shoot', kind: sh.kind });
}

/** The long breath goes: it costs none of the level's bubbles, and no row or ceiling comes for it. */
function breathe(s: GameState): void {
  const sh = s.shot;
  const w = sweep(s, s.aim, s.loaded, sh.sweep);
  sh.on = true;
  sh.kind = BREATH;
  sh.big = s.loaded;
  sh.n = w.n; sh.bounces = w.n - 2; sh.r = sh.c = -1;
  sh.cum[0] = 0;
  for (let i = 0; i < w.n * 2; i++) sh.pts[i] = w.pts[i]!;
  for (let i = 1; i < sh.n; i++) sh.cum[i] = sh.cum[i - 1]! + Math.hypot(sh.pts[i * 2]! - sh.pts[i * 2 - 2]!, sh.pts[i * 2 + 1]! - sh.pts[i * 2 - 1]!);
  sh.len = sh.cum[sh.n - 1]!;
  sh.at = 0; sh.pat = 0; sh.seg = 0; sh.done = 0; sh.flies = 0;
  s.breaths -= s.loaded;
  s.loaded = 0;
  s.blownAt = s.step;
  events.push({ type: 'breathe', big: sh.big });
}

/** The bubbles the long breath has come to by now are inside it. */
function gather(s: GameState): void {
  const sh = s.shot;
  const w = sh.sweep;
  while (sh.done < w.nc && (w.when[sh.done]! <= sh.at || sh.at >= sh.len)) {
    const p = w.cells[sh.done]!;
    const kind = s.grid[p]!;
    const r = Math.floor(p / COLS);
    const x = cellX(s, r, p - r * COLS);
    const y = cellY(s, r);
    s.grid[p] = EMPTY;
    s.rev++;
    events.push({ type: 'gather', x, y, kind, i: sh.done++ });
    if (kind === FLY) { sh.flies++; events.push({ type: 'fly', x, y }); }
  }
}

/** The end of the long breath's way: all it has goes, and what hung on them falls. */
function letGo(s: GameState): void {
  const sh = s.shot;
  const w = sh.sweep;
  sh.on = false;
  s.rev++;
  let { flies } = sh;
  let dropped = 0;
  // (one that met nothing is not used up)
  if (!w.nc) { s.breaths = Math.min(LONG.most, s.breaths + sh.big); s.keptAt = s.step; }
  for (let j = 0; j < w.nl; j++) {
    const p = w.loose[j]!;
    const kind = s.grid[p]!;
    const r = Math.floor(p / COLS);
    const x = cellX(s, r, p - r * COLS);
    const y = cellY(s, r);
    s.grid[p] = EMPTY;
    events.push({ type: 'drop', x, y, kind, i: j });
    if (kind === FLY) { flies++; events.push({ type: 'fly', x, y }); } else dropped++;
  }
  const carried = w.nc - sh.flies;
  s.popped += carried; s.dropped += dropped; s.flies += flies;
  // (it is one more good shot in a row, and what it takes counts as what falls: a child who blows one is never worse off for the score)
  if (w.nc && ++s.combo > s.maxCombo) s.maxCombo = s.combo;
  const points = ((carried + dropped) * POINTS.drop + flies * POINTS.fly) * multiplier(s) * (s.boost.double > 0 ? 2 : 1);
  s.score += points;
  events.push({ type: 'swept', x: sh.pts[sh.n * 2 - 2]!, y: sh.pts[sh.n * 2 - 1]!, big: sh.big, carried: w.nc, dropped: w.nl, flies, points });
  thanks(s, flies);
  count(s);
  if (goalMet(s)) { win(s); return; }
  if (s.cfg.mode === 'endless' && s.left === 0) cleared(s, s.boost.double > 0 ? 2 : 1);
  if (!runsOut(s)) freshen(s);
}

/** Endless: the whole cluster is gone: a big bonus and a new one. */
function cleared(s: GameState, twice: number): void {
  s.clears++;
  const bonus = Math.min(POINTS.clear * 2, POINTS.clear + 50 * (s.clears - 1)) * twice;
  s.score += bonus;
  s.misses = 0;
  fillRows(s, Math.min(8, s.cfg.rows + Math.floor(s.clears / 2)));
  s.sunkAt = s.step;
  s.rev++;
  events.push({ type: 'cleared', bonus });
  count(s);
}

/** The goal is met: every shot left over is worth a few points. */
function win(s: GameState): void {
  const bonus = s.shotsLeft * POINTS.shotLeft;
  s.score += bonus;
  s.status = 'won';
  events.push({ type: 'won', bonus });
}

function lose(s: GameState, cause: 'shots' | 'line'): void {
  s.status = 'lost';
  s.cause = cause;
  events.push({ type: 'lost', cause });
}

/** The first crossing of the line forgiven (the shop's one more chance): the two lowest rows pop instead, and their stones,
 * which nothing pops, sink (D-204). */
function spendChance(s: GameState): void {
  s.boost.chance--;
  const low = lowestRow(s.grid);
  let i = 0;
  for (let r = Math.max(0, low - 1); r <= low; r++) {
    for (let c = 0; c < COLS; c++) {
      const k = s.grid[r * COLS + c]!;
      if (!k) continue;
      s.grid[r * COLS + c] = EMPTY;
      events.push({ type: k === STONE ? 'drop' : 'pop', x: cellX(s, r, c), y: cellY(s, r), kind: k, i: i++ });
      if (k === FLY) { s.flies++; events.push({ type: 'fly', x: cellX(s, r, c), y: cellY(s, r) }); }
    }
  }
  events.push({ type: 'chance' });
}

/** Endless: so many fireflies were just set free; at every fifth they come back. */
function thanks(s: GameState, flies: number): void {
  if (s.cfg.mode === 'endless' && Math.floor(s.flies / THANKS) > Math.floor((s.flies - flies) / THANKS) && lowestRow(s.grid) > 0) {
    s.score += thank(s) * POINTS.pop * (s.boost.double > 0 ? 2 : 1);
  }
}

/** The fireflies set free come back and carry off the lowest two rows (never the top one). Returns how many bubbles went. */
function thank(s: GameState): number {
  const low = lowestRow(s.grid);
  let n = 0;
  for (let i = Math.max(1, low - 1) * COLS; i < N; i++) if (s.grid[i]) n++;
  for (let i = Math.max(1, low - 1) * COLS, k = 0; i < N; i++) {
    if (!s.grid[i]) continue;
    const r = Math.floor(i / COLS);
    events.push({ type: 'thanks', x: cellX(s, r, i - r * COLS), y: cellY(s, r), kind: s.grid[i]!, n: ++k === n ? n : 0 });
    if (s.grid[i] !== STONE) s.popped++;
    if (s.grid[i] === FLY) s.flies++;
    s.grid[i] = EMPTY;
  }
  return n;
}

function land(s: GameState): void {
  const sh = s.shot;
  sh.on = false;
  const at = sh.r * COLS + sh.c;
  const x = cellX(s, sh.r, sh.c);
  const y = cellY(s, sh.r);
  s.grid[at] = sh.kind;
  s.rev++;
  events.push({ type: 'land', x, y, kind: sh.kind });
  resolve(s.grid, s.parity, at, RES);
  const endless = s.cfg.mode === 'endless';
  const hit = RES.np > 0;
  for (let j = 0; j < RES.nt; j++) {
    const r = Math.floor(RES.painted[j]! / COLS);
    events.push({ type: 'paint', x: cellX(s, r, RES.painted[j]! - r * COLS), y: cellY(s, r), kind: RES.paint, first: j === 0 });
  }
  if (sh.kind === PAINT) s.powerUpsUsed++;
  if (hit) {
    s.combo++;
    if (s.combo > s.maxCombo) s.maxCombo = s.combo;
    let i = 0;
    let plain = 0;
    for (let j = 0; j < RES.np + RES.nd; j++) {
      const fell = j >= RES.np;
      const p = fell ? RES.drops[j - RES.np]! : RES.pops[j]!;
      const k = fell ? RES.dropKinds[j - RES.np]! : RES.popKinds[j]!;
      const r = Math.floor(p / COLS);
      const px = cellX(s, r, p - r * COLS);
      const py = cellY(s, r);
      events.push({ type: fell ? 'drop' : 'pop', x: px, y: py, kind: k, i: i++ });
      if (k === FLY) events.push({ type: 'fly', x: px, y: py });
      else { plain += fell ? POINTS.drop : POINTS.pop; if (fell) s.dropped++; else s.popped++; }
    }
    const points = (plain + RES.flies * POINTS.fly) * multiplier(s) * (s.boost.double > 0 ? 2 : 1);
    s.score += points;
    s.flies += RES.flies;
    events.push({ type: 'burst', x, y, popped: RES.np, dropped: RES.nd, flies: RES.flies, points, combo: s.combo });
    if (s.cfg.breathAt && RES.np + RES.nd >= s.cfg.breathAt && s.breaths < LONG.most) {
      s.breaths++;
      s.keptAt = s.step;
      events.push({ type: 'breath', n: s.breaths });
    }
    if (endless && s.combo % PAINT_STREAK === 0) {
      // (at once into the place that waits, if a plain bubble lies there)
      if (isColor(s.next)) s.next = PAINT; else s.paints++;
      events.push({ type: 'earned' });
    }
    thanks(s, RES.flies);
  } else {
    s.combo = 0;
    if (endless) s.misses++;
    events.push({ type: 'miss', left: endless ? Math.max(0, missLimit(s) - s.misses) : -1 });
  }
  const twice = s.boost.double > 0 ? 2 : 1;
  if (s.boost.double > 0) s.boost.double--;
  if (s.boost.slow > 0) s.boost.slow--;
  count(s);

  if (goalMet(s)) { win(s); return; }
  if (endless) {
    if (s.left === 0) {
      cleared(s, twice);
    } else if (s.misses >= missLimit(s)) {
      s.misses = 0;
      pushRow(s);
      s.sunkAt = s.step;
      events.push({ type: 'sink', danger: lowestRow(s.grid) >= LIMIT_ROW - 3 });
    }
    count(s);
  } else if (s.cfg.sinkEvery > 0) {
    s.sinceSink++;
    if (s.sinceSink >= s.cfg.sinkEvery) {
      s.sinceSink = 0;
      s.ceiling++;
      s.sunkAt = s.step;
      events.push({ type: 'sink', danger: lowestRow(s.grid) + s.ceiling >= LIMIT_ROW - 3 });
    } else if (s.sinceSink === s.cfg.sinkEvery - 1) events.push({ type: 'warn' });
  }
  s.rev++;
  if (lowestRow(s.grid) + s.ceiling >= LIMIT_ROW) {
    if (s.boost.chance > 0) { spendChance(s); count(s); if (goalMet(s)) { win(s); return; } }
    if (lowestRow(s.grid) + s.ceiling >= LIMIT_ROW) { lose(s, 'line'); return; }
  }
  if (!runsOut(s)) freshen(s);
}

export const isOut = (s: GameState): boolean => s.cfg.shots > 0 && s.shotsLeft <= 0;
/** No bubbles left: a long breath that is kept goes first (he takes it up himself), then one more chance, and then it is over (true). */
function runsOut(s: GameState): boolean {
  if (!isOut(s)) return false;
  if (s.breaths) {
    if (!s.loaded) takeUp(s, 1);
    return false;
  }
  if (s.boost.chance <= 0) { lose(s, 'shots'); return true; }
  s.boost.chance--;
  s.shotsLeft += MORE_SHOTS;
  s.refilled = true;
  events.push({ type: 'chance' });
  return false;
}
function takeUp(s: GameState, n: number): void {
  s.loaded = n;
  s.loadedAt = s.step;
  events.push({ type: 'load', n });
}

/** One step of 1/60 s. Returns what happened (the same array each time: read it before the next step). */
export function tick(s: GameState): readonly GameEvent[] {
  events.length = 0;
  if (s.status !== 'playing') return events;
  s.step++;
  s.timeMs += STEP_MS;
  const inp = s.input;

  // the aim under a held key: fine at first, then faster
  s.paim = s.aim;
  if (inp.turn) {
    const rate = TURN.slow + (TURN.fast - TURN.slow) * Math.min(1, s.turnSteps / TURN.ramp);
    s.turnSteps++;
    s.aim = clampAim(s.aim + inp.turn * rate * DT);
  } else s.turnSteps = 0;

  if (inp.swap) {
    inp.swap = false;
    const k = s.cur;
    s.cur = s.next;
    s.next = k;
    s.swappedAt = s.step;
    events.push({ type: 'swap' });
  }

  // (the second half of a double tap is not a tap of its own: it would undo the first)
  if (inp.load && s.loadedAt > s.blownAt && s.step - s.loadedAt <= AGAIN_STEPS) inp.load = false;
  if (inp.load) {
    inp.load = false;
    // (with no bubble left there is nothing to put them back for)
    const n = s.loaded < s.breaths ? s.loaded + 1 : isOut(s) ? 1 : 0;
    if (n !== s.loaded) takeUp(s, n);
  }
  if (inp.hold >= 0) {
    const n = Math.max(isOut(s) && s.breaths ? 1 : 0, Math.min(inp.hold, s.breaths));
    inp.hold = -1;
    if (n !== s.loaded) takeUp(s, n);
  }

  const sh = s.shot;
  if (sh.on) {
    sh.pat = sh.at;
    const long = sh.kind === BREATH;
    // (through the bubbles it goes slowly enough to be watched)
    const speed = long && sh.sweep.touch >= 0 && sh.at >= sh.sweep.touch ? LONG.speed : SHOT_SPEED;
    sh.at = Math.min(sh.len, sh.at + speed * DT);
    while (sh.seg + 1 < sh.n - 1 && sh.cum[sh.seg + 1]! <= sh.at) {
      sh.seg++;
      if (sh.seg <= sh.bounces) events.push({ type: 'bounce', x: sh.pts[sh.seg * 2]!, y: sh.pts[sh.seg * 2 + 1]! });
    }
    if (long) gather(s);
    if (sh.at >= sh.len) { if (long) letGo(s); else land(s); }
    // asked for a moment before the way is free, the next one goes as soon as it is
    inp.fire &&= s.step - Math.max(s.firedAt, s.blownAt) > DOUBLE_STEPS && (sh.len - sh.at) / (speed * DT) < ASK_STEPS;
  } else {
    if (inp.fire) { if (s.loaded) breathe(s); else shoot(s); }
    inp.fire = false;
  }
  return events;
}
