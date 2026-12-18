import type { Emitted, Step } from '@/engine-kit/types';
import type { NavConfig } from '../schema';
import { parseMap } from './parseMap';
import { DIRS, sameCommand, type BumpKind, type Cell, type Command, type Direction, type HogMove, type HogState, type NavAction, type NavEvent, type NavState } from './types';

type Ev = Emitted<NavState, NavEvent>;
type Route = readonly (readonly [number, number])[];

export function init(config: NavConfig): NavState {
  const pm = parseMap(config.map);
  const state: NavState = {
    actor: { ...pm.start, facing: pm.goal.col < pm.start.col ? 'left' : 'right' },
    collected: pm.collectibles.map(() => false),
    program: [],
    status: 'playing',
    lastRun: null,
  };
  // D-120: the twists' fields exist only on levels that use them, so every older level's state is unchanged
  if (pm.key) state.hasKey = false;
  if (config.hedgehogs) state.hogs = config.hedgehogs.map(() => ({ i: 0, d: 1 }));
  return state;
}

export const routeCell = (route: Route, i: number): Cell => ({ col: route[i]![0], row: route[i]![1] });
/** Where hedgehog `index` stands in `state` (D-120). */
export const hogCell = (config: NavConfig, state: NavState, index: number): Cell => routeCell(config.hedgehogs![index]!.route, state.hogs![index]!.i);

/**
 * One hedgehog step (D-120): on along its route, turning round at either end. It never walks into Țup: it turns back
 * instead, and if that way is closed too it waits where it is. Pure, so the solver and the reducer agree.
 */
export function stepHog(route: Route, h: HogState, tup: Cell): HogState {
  const free = (i: number) => i >= 0 && i < route.length && !(route[i]![0] === tup.col && route[i]![1] === tup.row);
  let d = h.d;
  if (h.i + d < 0 || h.i + d >= route.length) d = -d as 1 | -1;
  if (free(h.i + d)) return { i: h.i + d, d };
  d = -d as 1 | -1;
  if (free(h.i + d)) return { i: h.i + d, d };
  return { i: h.i, d };
}

/** After each of Țup's tries (a hop or a bump), every hedgehog takes one step; nothing happens on a level without. */
function withHogs(state: NavState, config: NavConfig, tup: Cell, events: Ev[]): NavState {
  if (!state.hogs) return state;
  const moves: HogMove[] = [];
  const hogs = state.hogs.map((h, index) => {
    const route = config.hedgehogs![index]!.route;
    const n = stepHog(route, h, tup);
    moves.push({ index, from: routeCell(route, h.i), to: routeCell(route, n.i) });
    return n;
  });
  const next: NavState = { ...state, hogs };
  events.push({ type: 'nav/hogs', moves, show: next });
  return next;
}

/** What stops Țup from entering `to`, or null when he may (fixed obstacles, the edge, a locked gate, a hedgehog). */
function stopper(state: NavState, config: NavConfig, to: Cell): { into: BumpKind; hog?: number } | null {
  const pm = parseMap(config.map);
  if (to.col < 0 || to.row < 0 || to.col >= pm.cols || to.row >= pm.rows) return { into: 'edge' };
  const blocked = pm.blocked[`${to.col},${to.row}`];
  if (blocked) return { into: blocked };
  if (!state.hasKey && pm.gates.some((g) => g.col === to.col && g.row === to.row)) return { into: 'gate' };
  const hog = state.hogs ? state.hogs.findIndex((_, i) => { const c = hogCell(config, state, i); return c.col === to.col && c.row === to.row; }) : -1;
  return hog >= 0 ? { into: 'hedgehog', hog } : null;
}

export interface HopResult { state: NavState; events: Ev[]; bumped: boolean; won: boolean; into?: BumpKind }

/**
 * One hop (doc 06 §4.3), with the D-120 twists: from a puddle Țup slides on to the next dry tile (or stops on the
 * puddle when the way is closed, never a bump); the key opens every gate; then the hedgehogs take their step.
 */
export function hop(state: NavState, dir: Direction, config: NavConfig): HopResult {
  const pm = parseMap(config.map);
  const [dc, dr] = DIRS[dir];
  const at = { col: state.actor.col, row: state.actor.row };
  const to = { col: at.col + dc, row: at.row + dr };
  const stop = stopper(state, config, to);
  if (stop) {
    const events: Ev[] = [{ type: 'nav/bump', at, dir, into: stop.into, ...(stop.hog !== undefined ? { hog: stop.hog } : {}) }];
    // Țup waited a moment: the hedgehogs walk on, so a bump into one is a way to let it pass
    return { state: withHogs(state, config, at, events), events, bumped: true, won: false, into: stop.into };
  }

  const facing = dir === 'left' ? 'left' : dir === 'right' ? 'right' : state.actor.facing;
  const events: Ev[] = [{ type: 'nav/hop', from: at, to, dir }];
  let cur = to;
  while (pm.puddles[`${cur.col},${cur.row}`]) {
    const n = { col: cur.col + dc, row: cur.row + dr };
    if (stopper(state, config, n)) break;
    events.push({ type: 'nav/slide', from: cur, to: n, dir });
    cur = n;
  }
  let next: NavState = { ...state, actor: { ...cur, facing } };
  const ci = pm.collectibles.findIndex((c) => c.col === cur.col && c.row === cur.row);
  if (ci >= 0 && !next.collected[ci]) {
    next = { ...next, collected: next.collected.map((v, i) => (i === ci ? true : v)) };
    events.push({ type: 'nav/collect', index: ci, at: cur, remaining: next.collected.filter((v) => !v).length, show: next });
  }
  if (pm.key && pm.key.col === cur.col && pm.key.row === cur.row && !next.hasKey) {
    next = { ...next, hasKey: true };
    events.push({ type: 'nav/key', at: cur, gates: pm.gates, show: next });
  }
  if (cur.col === pm.goal.col && cur.row === pm.goal.row) {
    const missing = next.collected.filter((v) => !v).length;
    if (!config.rules.collectAllBeforeGoal || missing === 0) {
      next = { ...next, status: 'won' };
      events.push({ type: 'nav/arrive', goal: pm.goal.kind });
      return { state: next, events, bumped: false, won: true };
    }
    events.push({ type: 'nav/burrow-closed', missing });
  }
  return { state: withHogs(next, config, cur, events), events, bumped: false, won: false };
}

const inPalette = (config: NavConfig, c: Command) => config.control.palette.some((p) => sameCommand(p, c));
const NONE = (state: NavState): Step<NavState, NavEvent> => ({ state, events: [] });

/** Pure and total: an action that is not allowed returns the same state (doc 05 §3, doc 06 §4.4). */
export function reduce(state: NavState, action: NavAction, config: NavConfig): Step<NavState, NavEvent> {
  if (state.status !== 'playing') return NONE(state);
  const mode = config.control.mode;
  switch (action.type) {
    case 'move': {
      if (mode !== 'direct' || !inPalette(config, action.command)) return NONE(state);
      const r = hop(state, action.command.dir, config);
      return { state: r.state, events: r.events, counts: { moves: 1 } };
    }
    case 'append':
    case 'insert': {
      if (mode !== 'program' || !inPalette(config, action.command)) return NONE(state);
      if (state.program.length >= (config.control.slots ?? 0))
        return { state, events: [{ type: 'feedback/notice', reason: 'track-full', voice: 'nav.track-full' }] };
      const index = action.type === 'append' ? state.program.length : Math.min(Math.max(action.index, 0), state.program.length);
      const program = [...state.program.slice(0, index), action.command, ...state.program.slice(index)];
      const next: NavState = { ...state, program, lastRun: null };
      return { state: next, events: [{ type: 'nav/program-changed', change: 'add', index, command: action.command, show: next }], counts: { moves: 1 } };
    }
    case 'removeAt': {
      if (mode !== 'program' || action.index < 0 || action.index >= state.program.length) return NONE(state);
      const command = state.program[action.index]!;
      const next: NavState = { ...state, program: state.program.filter((_, i) => i !== action.index), lastRun: null };
      return { state: next, events: [{ type: 'nav/program-changed', change: 'remove', index: action.index, command, show: next }], counts: { moves: 1 } };
    }
    case 'run':
      if (mode !== 'program') return NONE(state);
      if (state.program.length === 0) return { state, events: [{ type: 'feedback/notice', reason: 'empty-program' }] };
      return run(state, config);
  }
}

/** The retry line after a plan stopped against something: a locked gate and a hedgehog have their own (D-120). */
const BUMP_VOICE: Partial<Record<BumpKind, string>> = { gate: 'nav.gate-closed', hedgehog: 'nav.hedgehog' };

function run(start: NavState, config: NavConfig): Step<NavState, NavEvent> {
  const events: Ev[] = [{ type: 'nav/run-start', length: start.program.length }];
  let s = start;
  let outcome: 'won' | 'bumped' | 'short' | null = null;
  let failedIndex: number | null = null;
  let into: BumpKind | undefined;
  let hops = 0;
  let wonAt = -1;
  outer: for (const [i, command] of start.program.entries()) {
    events.push({ type: 'nav/step-start', index: i, command });
    for (let k = 0; k < command.times; k++) {
      const r = hop(s, command.dir, config);
      events.push(...r.events);
      hops++;
      s = r.state;
      if (r.bumped) { outcome = 'bumped'; failedIndex = i; into = r.into; break outer; }
      if (r.won) { outcome = 'won'; wonAt = i; break outer; }
    }
    events.push({ type: 'nav/step-end', index: i });
  }
  if (!outcome) outcome = 'short';
  const counts = { runs: 1, moves: hops };
  if (outcome === 'won') {
    // commands after the one that reached the goal never ran: still a win, but the child sees which were extra
    const extra = wonAt + 1 < start.program.length ? { unusedFrom: wonAt + 1 } : {};
    const final: NavState = { ...s, status: 'won', lastRun: { outcome, failedIndex: null, ...extra } };
    events.push({ type: 'nav/run-end', outcome, failedIndex: null, ...extra, show: final });
    return { state: final, events, counts };
  }
  const atEnd: NavState = { ...s, lastRun: { outcome, failedIndex } };
  events.push({ type: 'nav/run-end', outcome, failedIndex, show: atEnd });
  events.push({ type: 'feedback/retry', reason: outcome, voice: outcome === 'bumped' ? BUMP_VOICE[into!] ?? 'nav.bump' : 'nav.not-there' });
  const fresh = init(config);
  events.push({ type: 'nav/return', from: { col: s.actor.col, row: s.actor.row }, to: { col: fresh.actor.col, row: fresh.actor.row } });
  // back at the start the world is as it was: carrots back, the key on its tile, the hedgehogs on their first cells
  const final: NavState = { ...fresh, program: start.program, lastRun: { outcome, failedIndex } };
  if (s.collected.some(Boolean) || s.hasKey || s.hogs) events.push({ type: 'nav/reset-collectibles', show: final });
  return { state: final, events, counts };
}

export const evaluate = (state: NavState) => ({ solved: state.status === 'won' });
