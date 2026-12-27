import { randInt } from '../../kit/rng';
import type { BoostKind } from '../../kit/types';
import { FEAST_LEVEL, adjacent, applyGravity, applyPlan, bestMove, canSwap, deal, findGroups, hasMove, helperAt, isBig, movable, refill, resolve, shotOf, shotsFor, shuffle, swapCells, type Want } from './board';
import { BEE, BIG, CRATE, EMPTY, GOLD, HIVE, HOLE, JAR, type GameConfig, type GameEvent, type GameState, type Goal, type Phase, type Shot } from './types';

/** The simulation's fixed step: 60 a second. The game is played in turns; the steps carry the crate's motion. */
export const STEP_MS = 1000 / 60;
/**
 * How long each part of a move takes, in steps: the slide, the bump back, the pop (longer where helpers go off: until the last
 * piece has gone, and so many more), the fall (and each row of it), the shuffle, a spare move's bonus.
 */
export const STEPS = { swap: 9, bump: 16, clear: 15, after: 8, fall: 7, fallRow: 2.5, fallMax: 25, shuffle: 48, bonus: 7 } as const;
export const POINTS = { piece: 10, leaf: 20, crate: 30, move: 50 } as const;
export const MAX_MULT = 5;
/** Six seconds of quiet before a move is hinted. */
export const HINT_STEPS = 360;
/** Endless: a harder mix at every thousand points; from the run's `leafStage` on leaves are laid, and clearing them is what gives moves back. */
export const STAGE_POINTS = 1000;
/** Endless: a golden fruit drops in after so many moves (the first, then the least and how many more by the dice); every so many stages come so many moves of harvest day. */
export const GOLDEN = { first: 4, least: 9, more: 5, most: 3 } as const;
export const HARVEST = { every: 3, moves: 5 } as const;

/** The boosts an endless run can start with (D-174), and what each gives. */
export const BOOSTS: readonly BoostKind[] = ['moves', 'hints', 'double', 'chance'];
export const BOOST = { moves: 5, hintSteps: 120, doubleMoves: 10, chance: 5 } as const;

/** The crates an endless run may be played in (the seed picks one). */
export const ENDLESS_SHAPES: ReadonlyArray<readonly string[]> = [
  ['.......', '.......', '.......', '.......', '.......', '.......', '.......'],
  ['#.....#', '.......', '.......', '.......', '.......', '.......', '#.....#'],
  ['.......', '.......', '..#.#..', '.......', '..#.#..', '.......', '.......'],
  ['##...##', '#.....#', '.......', '.......', '.......', '.......', '.......'],
];

const NO_SHOTS: Shot[] = [];

export function createGame(cfg: GameConfig): GameState {
  const pick = { rng: cfg.seed | 0 };
  const shape = cfg.shape ?? ENDLESS_SHAPES[randInt(pick, ENDLESS_SHAPES.length)]!;
  const h = shape.length;
  const w = shape[0]!.length;
  const n = w * h;
  const s: GameState = {
    cfg, rng: pick.rng, status: 'playing', step: 0, timeMs: 0,
    w, h, kind: new Array<number>(n).fill(EMPTY), special: new Array<number>(n).fill(0), leaf: new Array<number>(n).fill(0),
    phase: 'idle', phaseStep: 0, phaseLen: 0, swapA: -1, swapB: -1,
    clearing: new Array<number>(n).fill(0), plan: null, seeds: NO_SHOTS, drop: new Array<number>(n).fill(0), cascade: 0,
    want: { a: -1, b: -1 }, hurry: false, cursor: 0, cursorOn: false, sel: -1,
    idle: 0, hintA: -1, hintB: -1, hintSteps: cfg.hintSteps,
    moves: cfg.moves, movesCap: cfg.moves, left: -1, refilled: false, spare: 0, ladder: 0, goldIn: cfg.mode === 'endless' ? GOLDEN.first : Infinity, feast: 0, feasting: false, doubleMoves: 0, doubled: false,
    score: 0, picked: [0, 0, 0, 0, 0, 0], leavesLeft: 0, leavesTotal: 0, cratesBroken: 0, goalDone: cfg.goals.map(() => false),
    stage: 0, kinds: cfg.kinds,
    pickedAll: 0, movesMade: 0, maxCascade: 0, specialsUsed: 0, helped: 0,
  };
  for (let i = 0; i < n; i++) {
    const sign = shape[Math.floor(i / w)]![i % w] ?? '#';
    if (sign === '#') s.kind[i] = HOLE;
    else if (sign === 'X') s.kind[i] = CRATE;
    else if (sign === '~') s.leaf[i] = 1;
    else if (sign !== '.') {
      const k = 'abcdef'.indexOf(sign.toLowerCase());
      s.kind[i] = k;
      if (sign !== sign.toLowerCase()) s.leaf[i] = 1;
    }
    if (s.leaf[i]) s.leavesTotal++;
  }
  s.leavesLeft = s.leavesTotal;
  deal(s, s, cfg.kinds);
  for (const [c, r, special] of cfg.stamps) {
    const i = r * w + c;
    if (special === HIVE || special === BEE) { s.kind[i] = special; s.special[i] = 0; } else s.special[i] = special;
  }
  // the cursor starts on the cell nearest the crate's middle
  let near = Infinity;
  for (let i = 0; i < n; i++) {
    const d = Math.abs((i % w) - (w - 1) / 2) + Math.abs(Math.floor(i / w) - (h - 1) / 2);
    if (movable(s.kind[i]!) && d < near) { near = d; s.cursor = i; }
  }
  return s;
}

/** A run's boosts, put in before its first step (D-174). */
export function applyBoosts(s: GameState, boosts: readonly BoostKind[]): void {
  for (const b of boosts) {
    if (b === 'moves') { s.moves += BOOST.moves; s.movesCap += BOOST.moves; }
    else if (b === 'hints') s.hintSteps = BOOST.hintSteps;
    else if (b === 'double') s.doubleMoves = BOOST.doubleMoves;
    else if (b === 'chance') s.spare++;
  }
}

/** The multiplier of the clearing under way: its place in the chain (at most 5), doubled while the boost lasts. */
export const multiplier = (s: GameState): number => Math.min(MAX_MULT, Math.max(1, s.cascade)) * (s.doubled ? 2 : 1);
/** The crate is still and takes a move. */
export const atRest = (s: GameState): boolean => s.status === 'playing' && s.phase === 'idle' && s.want.a < 0;
/** The kinds dropping in at a stage of an endless run: one more after the first thousand, the sixth (in calm) after the fourth. */
export const kindsAt = (cfg: GameConfig, stage: number): number => Math.min(6, cfg.kinds + (stage >= 1 ? 1 : 0) + (stage >= 4 ? 1 : 0));

const leafStage = (s: GameState): number => s.cfg.leafStage ?? 2;

/** How far a goal is: what has been done of what it asks. */
export function goalCount(s: GameState, g: Goal): { value: number; max: number } {
  switch (g.type) {
    case 'score': return { value: Math.min(s.score, g.n), max: g.n };
    case 'pick': return { value: Math.min(s.picked[g.kind]!, g.n), max: g.n };
    case 'leaves': return { value: s.leavesTotal - s.leavesLeft, max: s.leavesTotal };
    case 'crates': return { value: Math.min(s.cratesBroken, g.n), max: g.n };
    case 'help': return { value: Math.min(s.helped, g.n), max: g.n };
  }
}

/** What the run still asks for, for weighing a move (board.ts `moveValue`): the hint's and the bot's eyes. */
export function wantOf(s: GameState): Want {
  const pick = [0, 0, 0, 0, 0, 0];
  let crates = false;
  let help = false;
  let leaves = s.cfg.mode === 'endless' && s.leavesLeft > 0;
  s.cfg.goals.forEach((g, i) => {
    if (s.goalDone[i]) return;
    if (g.type === 'pick') pick[g.kind] = g.n - s.picked[g.kind]!;
    else if (g.type === 'leaves') leaves = true;
    else if (g.type === 'crates') crates = true;
    else if (g.type === 'help') help = true;
  });
  return { pick, leaves, crates, basket: s.cfg.mode === 'endless', help };
}

/* ---------------- input: plain values the screen writes before a step ---------------- */

/** The cell beside `i` one step across or down, or -1 where the crate ends or has no cell. */
export function neighbour(s: GameState, i: number, dx: number, dy: number): number {
  const x = (i % s.w) + dx;
  const y = Math.floor(i / s.w) + dy;
  if (x < 0 || y < 0 || x >= s.w || y >= s.h || s.kind[y * s.w + x] === HOLE) return -1;
  return y * s.w + x;
}

/** Whether a piece stays where it is seen: it is not being picked and is not falling. */
const stays = (s: GameState, i: number): boolean => !s.clearing[i] && !s.drop[i];
/** Whether the ladder joins two pieces that are no neighbours: it is in hand, and the swap would be a move. */
export const reaches = (s: GameState, a: number, b: number): boolean => s.ladder > 0 && a >= 0 && b >= 0 && !adjacent(s, a, b) && canSwap(s, a, b, true);

/**
 * Asks for two neighbours to be swapped (or, with the ladder, any two pieces). Taken at the next step if the crate is at rest, or as soon as it is (a chain can
 * run for seconds, and a drag made meanwhile was lost without a word); the last one asked for counts. False when it
 * cannot be asked.
 */
export function swap(s: GameState, a: number, b: number): boolean {
  // (a hand that goes on is not kept waiting: what still pops and falls does it twice as fast)
  if (s.phase === 'clear' || s.phase === 'fall') s.hurry = true;
  if (s.status !== 'playing' || s.phase === 'shuffle' || s.phase === 'bonus' || (s.phase === 'idle' && s.want.a >= 0)) return false;
  if (!movable(s.kind[a]!) || !movable(s.kind[b]!) || !stays(s, a) || !stays(s, b)) return false;
  if (!adjacent(s, a, b) && !reaches(s, a, b)) return false;
  s.want.a = a;
  s.want.b = b;
  s.sel = -1;
  return true;
}

/** Whether a helper can be taken in hand at `i`: at rest, and while the rest still pops and falls too (it is told by its cell to be). */
const ready = (s: GameState, i: number): boolean =>
  isHelper(s, i) && s.status === 'playing' && !s.clearing[i] && (s.phase === 'idle' ? s.want.a < 0 : s.phase !== 'shuffle' && s.phase !== 'bonus');
/** Whether a helper stands at `i` that can be set off where it is. */
export const isHelper = (s: GameState, i: number): boolean => i >= 0 && helperAt(s, i) > 0;
/** The cells the helper at `i` would take if it were set off now where it stands (what goes off with it too), for the picture. */
export function reachOf(s: GameState, i: number): number[] {
  if (!isHelper(s, i)) return [];
  const plan = resolve(s, [], s.cfg.specials, -1, -1, [shotOf(helperAt(s, i), i)], wantOf(s));
  return s.kind.flatMap((_, j) => (plan.clear[j] || plan.crates.includes(j) ? [j] : []));
}
/** Sets the helper at `i` off where it stands, with no match: it takes a move. While the crate still moves it is remembered, as a swap is. */
export function setOff(s: GameState, i: number): boolean {
  if (!ready(s, i)) return false;
  if (s.phase === 'clear' || s.phase === 'fall') s.hurry = true;
  s.want.a = s.want.b = i;
  s.sel = -1;
  return true;
}

/** A finger's or the mouse's short drag from a piece towards a neighbour. */
export function swipe(s: GameState, i: number, dx: number, dy: number): boolean {
  s.cursorOn = false;
  const j = neighbour(s, i, dx, dy);
  return j >= 0 && swap(s, i, j);
}

/** A tap on a cell: it picks the piece up (a ring shows it), puts it down again, or swaps it with the neighbour tapped next. A helper picked up shows where it will reach; tapped again, it goes. */
export function tapCell(s: GameState, i: number): void {
  s.cursorOn = false;
  if (i < 0 || !(ready(s, i) || (atRest(s) && movable(s.kind[i]!)))) { s.sel = -1; return; }
  if (s.sel >= 0 && (adjacent(s, s.sel, i) || reaches(s, s.sel, i))) { swap(s, s.sel, i); return; }
  if (s.sel === i && setOff(s, i)) return;
  s.sel = s.sel === i ? -1 : i;
  s.cursor = i;
}

/** The keyboard's and the gamepad's direction: the cursor moves (over the holes), or the piece picked up is swapped that way (with the ladder the cursor goes on, to any piece: `press` swaps). */
export function moveCursor(s: GameState, dx: number, dy: number): void {
  if (s.status !== 'playing') return;
  s.cursorOn = true;
  if (s.sel >= 0 && !s.ladder) {
    const from = s.sel;
    s.sel = -1;
    s.cursor = from;
    const to = neighbour(s, from, dx, dy);
    if (to >= 0) swap(s, from, to);
    return;
  }
  let x = s.cursor % s.w;
  let y = Math.floor(s.cursor / s.w);
  for (;;) {
    x += dx; y += dy;
    if (x < 0 || y < 0 || x >= s.w || y >= s.h) return;
    if (s.kind[y * s.w + x] !== HOLE) { s.cursor = y * s.w + x; return; }
  }
}

/** Picks up the piece under the cursor, or puts it down; a helper picked up is set off. */
export function press(s: GameState): void {
  if (s.status !== 'playing') return;
  s.cursorOn = true;
  if (s.sel >= 0 && s.sel !== s.cursor && atRest(s) && (adjacent(s, s.sel, s.cursor) || reaches(s, s.sel, s.cursor))) swap(s, s.sel, s.cursor);
  else if (s.sel >= 0 && s.sel !== s.cursor && movable(s.kind[s.cursor]!)) s.sel = s.cursor;
  else if (s.sel >= 0) { if (!setOff(s, s.sel)) s.sel = -1; }
  else if (ready(s, s.cursor) || (atRest(s) && movable(s.kind[s.cursor]!))) s.sel = s.cursor;
}

/** Puts the piece picked up down. */
export function cancel(s: GameState): void { s.sel = -1; }

/* ---------------- a step ---------------- */

const events: GameEvent[] = [];

function setPhase(s: GameState, phase: Phase, len: number): void {
  s.phase = phase;
  s.phaseStep = 0;
  s.phaseLen = len;
}

/** A swap asked for while the crate moved is dropped when one of its pieces is picked or falls: the child meant another board. A helper in hand, or about to be set off, is followed as it falls. */
function keepWant(s: GameState): void {
  const { a, b } = s.want;
  if (s.sel >= 0) s.sel = follow(s, s.sel);
  if (a >= 0 && a === b) s.want.a = s.want.b = follow(s, a);
  else if (a >= 0 && !(stays(s, a) && stays(s, b))) s.want.a = s.want.b = -1;
}

/** Where the piece at `i` has gone in the clearing or the fall that begins: its cell, one further down, or -1 (picked). */
function follow(s: GameState, i: number): number {
  if (s.clearing[i]) return -1;
  for (let j = i; j < s.kind.length; j += s.w) if (s.drop[j] && j - s.drop[j]! * s.w === i && isHelper(s, j)) return j;
  return s.drop[i] ? -1 : i;
}

/** The swap asked for: played if it is a move, bumped back (at no cost) if it is not. */
function take(s: GameState): void {
  const { a, b } = s.want;
  s.want.a = s.want.b = -1;
  s.swapA = a;
  s.swapB = b;
  const alone = a === b;
  if (alone && !isHelper(s, a)) return;
  const far = !alone && !adjacent(s, a, b);
  if (!alone && (far ? !reaches(s, a, b) : !canSwap(s, a, b))) {
    events.push({ type: 'nope', a, b });
    setPhase(s, 'bump', STEPS.bump);
    return;
  }
  if (far) { s.ladder--; s.specialsUsed++; events.push({ type: 'climb', a, b }); }
  s.seeds = alone ? [shotOf(helperAt(s, a), a)] : shotsFor(s, a, b);
  const one = helperAt(s, a);
  const two = helperAt(s, b);
  if (!alone) swapCells(s, a, b);
  s.moves--;
  s.movesMade++;
  s.goldIn--;
  s.feasting = s.feast > 0;
  if (s.feasting) s.feast--;
  s.doubled = s.doubleMoves > 0;
  if (s.doubled) s.doubleMoves--;
  s.cascade = 0;
  s.hintA = s.hintB = -1;
  if (alone) { startClear(s, true); return; }
  events.push({ type: 'swap' });
  if (one && two) events.push({ type: 'pair', i: b, one, two });
  setPhase(s, 'swap', STEPS.swap);
}

/** Starts picking what matches now (and what the swap set off, the first time). False when nothing does. */
function startClear(s: GameState, first: boolean): boolean {
  const groups = findGroups(s);
  const seeds = first ? s.seeds : NO_SHOTS;
  if (!groups.length && !seeds.length) return false;
  const plan = resolve(s, groups, first && s.feasting ? FEAST_LEVEL : s.cfg.specials, first ? s.swapA : -1, first ? s.swapB : -1, seeds, wantOf(s));
  s.plan = plan;
  s.cascade++;
  if (s.cascade > s.maxCascade) s.maxCascade = s.cascade;
  const points = (plan.count * POINTS.piece + plan.leaves * POINTS.leaf + plan.crates.length * POINTS.crate) * multiplier(s);
  s.score += points;
  s.pickedAll += plan.count;
  for (let k = 0; k < 6; k++) s.picked[k]! += plan.picked[k]!;
  s.leavesLeft -= plan.leaves;
  s.cratesBroken += plan.crates.length;
  // (what a level teaches comes only from the child's own move there; and once a helper has gone off the hints take their time again)
  if (!first && s.cfg.lesson) plan.spawns = plan.spawns.filter((q) => (q.special === BIG ? JAR : q.special || q.kind) !== s.cfg.lesson);
  if (plan.blasts.length && s.cfg.mode === 'adventure') s.hintSteps = Math.max(s.hintSteps, HINT_STEPS);
  s.specialsUsed += plan.blasts.length;
  s.helped += plan.blasts.length;
  for (let i = 0; i < plan.clear.length; i++) s.clearing[i] = plan.clear[i]!;
  for (const sp of plan.spawns) s.clearing[sp.i] = 2;
  const mid = groups[0] ? groups[0].cells[groups[0].cells.length >> 1]! : seeds[0]!.i;
  events.push({ type: 'clear', at: plan.spawns[0]?.i ?? mid, points, cascade: s.cascade, count: plan.count });
  for (const b of plan.blasts) events.push({ type: 'blast', i: b.i, fx: b.fx, size: b.size, turn: b.turn, at: b.at, n: b.to.length });
  for (const sp of plan.spawns) events.push({ type: 'made', i: sp.i, special: sp.special || sp.kind });
  if (plan.leaves) events.push({ type: 'leaf', n: plan.leaves });
  if (plan.gold) {
    s.ladder = Math.min(GOLDEN.most, s.ladder + plan.gold);
    events.push({ type: 'ladder', i: plan.clear.findIndex((c, i) => !!c && s.special[i] === GOLD) });
  }
  for (const i of plan.crates) events.push({ type: 'crate', i });
  if (s.cfg.mode === 'endless') {
    // the basket: a move back for each match of four or more, and for each clearing after the first; once leaves are
    // laid, for each leaf cleared instead of the chain
    let back = s.stage < leafStage(s) ? (s.cascade > 1 ? 1 : 0) : plan.leaves;
    for (const g of groups) if (isBig(g)) back++;
    back = Math.min(back, s.movesCap - s.moves);
    if (back > 0) { s.moves += back; events.push({ type: 'moves', n: back }); }
  }
  keepWant(s);
  setPhase(s, 'clear', Math.max(STEPS.clear, plan.len + STEPS.after));
  return true;
}

/** The pieces have popped: they are taken out, the rest falls and new ones drop in. */
function endClear(s: GameState): void {
  applyPlan(s, s.plan!);
  s.plan = null;
  s.clearing.fill(0);
  // (a goal is told once what met it has been seen: the name of two helpers together stands until then)
  s.cfg.goals.forEach((g, index) => {
    if (s.goalDone[index]) return;
    const c = goalCount(s, g);
    if (c.value >= c.max) { s.goalDone[index] = true; events.push({ type: 'goal', index }); }
  });
  applyGravity(s, s.drop);
  const from = s.goldIn <= 0 ? s.kind.map((k) => k === EMPTY) : null;
  refill(s, s, s.kinds, s.drop);
  if (from) {
    // a golden fruit among those that drop in (one at a time in the crate)
    const fresh = s.kind.flatMap((k, i) => (from[i] && k >= 0 && k < HIVE ? [i] : []));
    if (fresh.length && !s.special.includes(GOLD)) {
      const i = fresh[randInt(s, fresh.length)]!;
      s.special[i] = GOLD;
      s.goldIn = GOLDEN.least + randInt(s, GOLDEN.more);
      events.push({ type: 'gold', i });
    }
  }
  keepWant(s);
  let far = 0;
  for (let i = 0; i < s.drop.length; i++) if (s.drop[i]! > far) far = s.drop[i]!;
  setPhase(s, 'fall', Math.round(Math.min(STEPS.fallMax, STEPS.fall + far * STEPS.fallRow)));
}

/** Endless: past another thousand points the mix grows harder: one more kind, then leaves to clear. */
function stageUp(s: GameState): void {
  const stage = Math.floor(s.score / STAGE_POINTS);
  if (stage <= s.stage) return;
  if (Math.floor(stage / HARVEST.every) > Math.floor(s.stage / HARVEST.every)) { s.feast = HARVEST.moves; events.push({ type: 'feast' }); }
  s.stage = stage;
  const kinds = kindsAt(s.cfg, stage);
  if (kinds > s.kinds) { s.kinds = kinds; events.push({ type: 'stage', stage, what: 'kind' }); }
  if (stage < leafStage(s)) return;
  let lay = Math.max(2, 10 + leafStage(s) - stage);
  for (let tries = 0; lay > 0 && tries < 200; tries++) {
    const i = randInt(s, s.kind.length);
    if (s.leaf[i] || !movable(s.kind[i]!)) continue;
    s.leaf[i] = 1;
    s.leavesLeft++;
    s.leavesTotal++;
    lay--;
  }
  events.push({ type: 'stage', stage, what: 'leaves' });
}

function win(s: GameState): void {
  s.status = 'won';
  events.push({ type: 'won' });
}

/** The crate has come to rest after a move: the goal, the moves left, and whether a move can still be made. */
function settle(s: GameState): void {
  s.drop.fill(0);
  s.cascade = 0;
  s.hurry = false;
  if (s.cfg.mode === 'adventure') {
    if (s.goalDone.every(Boolean)) {
      s.left = s.moves;
      if (s.moves > 0) setPhase(s, 'bonus', STEPS.bonus); else win(s);
      return;
    }
  } else stageUp(s);
  if (s.moves <= 0) {
    if (s.spare <= 0) {
      s.status = 'lost';
      s.cause = 'moves';
      events.push({ type: 'lost', cause: 'moves' });
      return;
    }
    s.spare--;
    s.moves = BOOST.chance;
    s.refilled = true;
    events.push({ type: 'chance' });
  } else if (s.moves === 5 || s.moves === 3 || s.moves === 1) events.push({ type: 'low', left: s.moves });
  s.idle = 0;
  if (hasMove(s)) setPhase(s, 'idle', 0);
  else {
    s.want.a = s.want.b = -1;
    events.push({ type: 'shuffle' });
    setPhase(s, 'shuffle', STEPS.shuffle);
  }
}

/** Where a level hints early it teaches: the first helper standing in it, until one has been set off, is what the hint shows (-1: none, or none needed). A level that begins with helpers shows them its own way. */
const teaches = (s: GameState): number =>
  (s.cfg.mode === 'adventure' && s.cfg.hintSteps < HINT_STEPS && !s.cfg.stamps.length && !s.helped ? s.kind.findIndex((_, i) => isHelper(s, i)) : -1);

/** One step of 1/60 s. Returns what happened (the same array each time: read it before the next step). */
export function tick(s: GameState): readonly GameEvent[] {
  events.length = 0;
  if (s.status !== 'playing') return events;
  s.step++;
  s.timeMs += STEP_MS;
  if (s.phase === 'idle') {
    if (s.want.a >= 0) take(s);
    else if (++s.idle === s.hintSteps) {
      const first = teaches(s);
      const m = first >= 0 ? { a: first, b: first } : bestMove(s, s.cfg.specials, wantOf(s));
      if (m) { s.hintA = m.a; s.hintB = m.b; events.push({ type: 'hint', helper: m.a === m.b }); }
    }
    return events;
  }
  s.phaseStep += s.hurry ? 2 : 1;
  switch (s.phase) {
    case 'swap':
      if (s.phaseStep >= s.phaseLen && !startClear(s, true)) settle(s);
      break;
    case 'bump':
      if (s.phaseStep >= s.phaseLen) setPhase(s, 'idle', 0);
      break;
    case 'clear':
      if (s.phaseStep >= s.phaseLen) endClear(s);
      break;
    case 'fall':
      if (s.phaseStep >= s.phaseLen) {
        s.drop.fill(0);
        events.push({ type: 'land' });
        if (!startClear(s, false)) settle(s);
      }
      break;
    case 'shuffle':
      if (s.phaseStep === s.phaseLen >> 1) shuffle(s, s, s.kinds);
      else if (s.phaseStep >= s.phaseLen) setPhase(s, 'idle', 0);
      break;
    case 'bonus':
      if (s.phaseStep >= s.phaseLen) {
        s.phaseStep = 0;
        s.moves--;
        s.score += POINTS.move;
        events.push({ type: 'bonus', left: s.moves, points: POINTS.move });
        if (s.moves <= 0) win(s);
      }
      break;
  }
  return events;
}

/** The crate has a cell at `i` (it is not a hole). */
export const hasCell = (s: GameState, i: number): boolean => i >= 0 && i < s.kind.length && s.kind[i] !== HOLE;
