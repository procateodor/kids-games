import type { Emitted, Step } from '@/engine-kit/types';
import type { NavConfig } from '../schema';
import { parseMap } from './parseMap';
import { DIRS, sameCommand, type Command, type Direction, type NavAction, type NavEvent, type NavState } from './types';

type Ev = Emitted<NavState, NavEvent>;

export function init(config: NavConfig): NavState {
  const pm = parseMap(config.map);
  return {
    actor: { ...pm.start, facing: pm.goal.col < pm.start.col ? 'left' : 'right' },
    collected: pm.collectibles.map(() => false),
    program: [],
    status: 'playing',
    lastRun: null,
  };
}

/** One hop (doc 06 §4.3). Returns the new state, its events and whether it bumped or won. */
export function hop(state: NavState, dir: Direction, config: NavConfig): { state: NavState; events: Ev[]; bumped: boolean; won: boolean } {
  const pm = parseMap(config.map);
  const [dc, dr] = DIRS[dir];
  const to = { col: state.actor.col + dc, row: state.actor.row + dr };
  const at = { col: state.actor.col, row: state.actor.row };
  if (to.col < 0 || to.row < 0 || to.col >= pm.cols || to.row >= pm.rows)
    return { state, events: [{ type: 'nav/bump', at, dir, into: 'edge' }], bumped: true, won: false };
  const blocked = pm.blocked[`${to.col},${to.row}`];
  if (blocked) return { state, events: [{ type: 'nav/bump', at, dir, into: blocked }], bumped: true, won: false };

  const facing = dir === 'left' ? 'left' : dir === 'right' ? 'right' : state.actor.facing;
  let next: NavState = { ...state, actor: { ...to, facing } };
  const events: Ev[] = [{ type: 'nav/hop', from: at, to, dir }];
  const ci = pm.collectibles.findIndex((c) => c.col === to.col && c.row === to.row);
  if (ci >= 0 && !next.collected[ci]) {
    next = { ...next, collected: next.collected.map((v, i) => (i === ci ? true : v)) };
    events.push({ type: 'nav/collect', index: ci, at: to, remaining: next.collected.filter((v) => !v).length, show: next });
  }
  let won = false;
  if (to.col === pm.goal.col && to.row === pm.goal.row) {
    const missing = next.collected.filter((v) => !v).length;
    if (!config.rules.collectAllBeforeGoal || missing === 0) {
      next = { ...next, status: 'won' };
      events.push({ type: 'nav/arrive', goal: pm.goal.kind });
      won = true;
    } else events.push({ type: 'nav/burrow-closed', missing });
  }
  return { state: next, events, bumped: false, won };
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

function run(start: NavState, config: NavConfig): Step<NavState, NavEvent> {
  const events: Ev[] = [{ type: 'nav/run-start', length: start.program.length }];
  let s = start;
  let outcome: 'won' | 'bumped' | 'short' | null = null;
  let failedIndex: number | null = null;
  let hops = 0;
  let wonAt = -1;
  outer: for (const [i, command] of start.program.entries()) {
    events.push({ type: 'nav/step-start', index: i, command });
    for (let k = 0; k < command.times; k++) {
      const r = hop(s, command.dir, config);
      events.push(...r.events);
      hops++;
      s = r.state;
      if (r.bumped) { outcome = 'bumped'; failedIndex = i; break outer; }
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
  events.push({ type: 'feedback/retry', reason: outcome, voice: outcome === 'bumped' ? 'nav.bump' : 'nav.not-there' });
  const pm = parseMap(config.map);
  const startCell = { col: pm.start.col, row: pm.start.row };
  events.push({ type: 'nav/return', from: { col: s.actor.col, row: s.actor.row }, to: startCell });
  const final: NavState = {
    ...start,
    actor: { ...startCell, facing: init(config).actor.facing },
    collected: start.collected.map(() => false),
    lastRun: { outcome, failedIndex },
  };
  if (s.collected.some(Boolean)) events.push({ type: 'nav/reset-collectibles', show: final });
  return { state: final, events, counts };
}

export const evaluate = (state: NavState) => ({ solved: state.status === 'won' });
