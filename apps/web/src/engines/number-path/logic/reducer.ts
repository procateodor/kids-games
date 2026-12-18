import type { Emitted, Evaluation, Step } from '@/engine-kit/types';
import type { PathConfig } from '../schema';
import { complete, editableStones, emptyStones, landings, shownAt, stepOf } from './path';
import type { FillState, FillTask, JumpState, JumpTask, PathAction, PathEvent, PathState } from './types';

type Ev = Emitted<PathState, PathEvent>;
type Out = Step<PathState, PathEvent>;
const none = (state: PathState): Out => ({ state, events: [] });

export function init(config: PathConfig): PathState {
  const task = config.task;
  if (task.mode === 'jump') return { mode: 'jump', found: [], last: null, status: 'playing' };
  return { mode: 'fill', placed: task.stones.map(() => null), decoys: task.decoys.map((d) => d.at), mark: null, status: 'playing' };
}

/** The completed row: the step's arcs (if the level shows them), Țup hops every stone saying its number, then crosses. */
function crossRow(task: FillTask, events: Ev[]) {
  if (task.arcs === 'after-fill') events.push({ type: 'sir/arcs', step: stepOf(task.stones) });
  events.push({ type: 'sir/start' });
  task.stones.forEach((value, at) => events.push({ type: 'sir/hop', at, value }));
  events.push({ type: 'sir/cross' });
}

function place(state: FillState, task: FillTask, tile: number, at: number): Out {
  if (tile < 0 || tile >= task.tray.length || !editableStones(task).includes(at) || state.placed[at] === tile) return none(state);
  const placed = state.placed.map((t) => (t === tile ? null : t));      // a tile moved from another stone leaves it
  placed[at] = tile;
  const next: FillState = { ...state, placed, decoys: state.decoys.filter((d) => d !== at), mark: null };
  const value = task.tray[tile]!;
  const events: Ev[] = [{ type: 'sir/place', tile, at, value, show: next }];
  if (task.checking === 'on-request') return { state: next, events, counts: { moves: 1 } };
  // Live checking (ages 3–6): a wrong stone wobbles and floats back; nothing changes and no voice says „greșit”.
  if (value !== task.stones[at]) {
    events.push({ type: 'sir/wobble', at });
    events.push({ type: 'feedback/retry', reason: 'not-yet', voice: 'sir.not-yet' });
    events.push({ type: 'sir/tile-back', tile, at, show: state });
    return { state, events, counts: { moves: 1 } };
  }
  if (!complete(next, task)) {
    const editable = editableStones(task);
    events.push({ type: 'feedback/partial', found: editable.filter((i) => shownAt(next, task, i) === task.stones[i]).length, of: editable.length });
    return { state: next, events, counts: { moves: 1 } };
  }
  crossRow(task, events);
  return { state: { ...next, status: 'won' }, events, counts: { moves: 1 } };
}

function clear(state: FillState, task: FillTask, at: number): Out {
  const tile = state.placed[at];
  if (tile !== null && tile !== undefined) {
    const next: FillState = { ...state, placed: state.placed.map((t, i) => (i === at ? null : t)), mark: null };
    return { state: next, events: [{ type: 'sir/clear', at, tile, show: next }], counts: { moves: 1 } };
  }
  if (state.decoys.includes(at) && task.checking === 'on-request') {
    // no `show`: the decoy sinks first, and the final commit removes it
    const next: FillState = { ...state, decoys: state.decoys.filter((d) => d !== at), mark: null };
    return { state: next, events: [{ type: 'sir/clear', at, tile: null }], counts: { moves: 1 } };
  }
  return none(state);
}

/** „Sari!” (ages 7–10): the run plays out to the first wrong stone, which is marked; everything placed stays. */
function check(state: FillState, task: FillTask): Out {
  if (task.checking !== 'on-request') return none(state);
  const empty = emptyStones(state, task);
  if (empty.length) return { state, events: [{ type: 'sir/empty', at: empty }, { type: 'feedback/notice', reason: 'empty', voice: 'sir.empty' }] };
  const wrong = task.stones.findIndex((v, i) => shownAt(state, task, i) !== v);
  const events: Ev[] = [];
  if (wrong < 0) {
    crossRow(task, events);
    return { state: { ...state, mark: null, status: 'won' }, events, counts: { runs: 1 } };
  }
  events.push({ type: 'sir/start' });
  for (let i = 0; i < wrong; i++) events.push({ type: 'sir/hop', at: i, value: task.stones[i]! });
  const next: FillState = { ...state, mark: wrong };
  events.push({ type: 'sir/wobble', at: wrong });
  events.push({ type: 'feedback/retry', reason: 'wrong-stone', voice: state.decoys.includes(wrong) ? 'sir.wrong-stone' : 'sir.not-yet' });
  events.push({ type: 'sir/return', show: next });
  return { state: next, events, counts: { runs: 1 } };
}

/** One jump size: Țup hops while the next landing is not past the carrot (nor the frog); exactly on it wins (or counts once). */
function jump(state: JumpState, task: JumpTask, size: number): Out {
  if (!task.jumps.includes(size)) return none(state);
  const { landed, reached, next: beyond, frog } = landings(task, size);
  const events: Ev[] = [{ type: 'sir/start', size }];
  landed.forEach((value, i) => events.push({ type: 'sir/hop', at: i + 1, value }));
  const counts = { runs: 1 };
  if (frog) {
    // the sleepy frog (D-120): Țup stops on the stone before it, the frog wakes and croaks, Țup hops home
    const next: JumpState = { ...state, last: { size, landed, outcome: 'frog' } };
    events.push({ type: 'sir/frog', at: beyond, from: landed.at(-1) ?? task.from });
    events.push({ type: 'feedback/retry', reason: 'frog', voice: 'sir.frog' });
    events.push({ type: 'sir/return', show: next });
    return { state: next, events, counts };
  }
  if (!reached) {
    const next: JumpState = { ...state, last: { size, landed, outcome: 'overshoot' } };
    events.push({ type: 'sir/overshoot', at: landed.at(-1) ?? task.from, next: beyond });
    events.push({ type: 'feedback/retry', reason: 'overshoot', voice: 'sir.overshoot' });
    events.push({ type: 'sir/return', show: next });
    return { state: next, events, counts };
  }
  if (state.found.includes(size)) {
    const next: JumpState = { ...state, last: { size, landed, outcome: 'again' } };
    events.push({ type: 'feedback/notice', reason: 'already-found', voice: 'sir.found.again' });
    events.push({ type: 'sir/return', show: next });
    return { state: next, events, counts };
  }
  const found = [...state.found, size];
  if (found.length >= task.distinctSolutions) {
    const won: JumpState = { ...state, found, last: { size, landed, outcome: 'won' }, status: 'won' };
    if (task.distinctSolutions > 1) events.push({ type: 'sir/solution-found', size, index: found.length, of: task.distinctSolutions, show: won });
    events.push({ type: 'sir/cross' });
    return { state: won, events, counts };
  }
  const next: JumpState = { ...state, found, last: { size, landed, outcome: 'found' } };
  events.push({ type: 'sir/solution-found', size, index: found.length, of: task.distinctSolutions, show: next });
  events.push({ type: 'feedback/partial', found: found.length, of: task.distinctSolutions });
  events.push({ type: 'sir/return' });
  return { state: next, events, counts };
}

export function reduce(state: PathState, action: PathAction, config: PathConfig): Out {
  if (state.status !== 'playing') return none(state);
  const task = config.task;
  if (task.mode === 'jump' && state.mode === 'jump') return action.type === 'jump' ? jump(state, task, action.size) : none(state);
  if (task.mode !== 'fill' || state.mode !== 'fill') return none(state);
  switch (action.type) {
    case 'place': return place(state, task, action.tile, action.at);
    case 'clear': return clear(state, task, action.at);
    case 'check': return check(state, task);
    default: return none(state);
  }
}

export function evaluate(state: PathState, config: PathConfig): Evaluation {
  const task = config.task;
  if (task.mode === 'jump' && state.mode === 'jump') return { solved: state.status === 'won', progress: state.found.length / task.distinctSolutions };
  if (task.mode === 'fill' && state.mode === 'fill') {
    const editable = editableStones(task);
    const right = editable.filter((i) => shownAt(state, task, i) === task.stones[i]).length;
    return { solved: state.status === 'won', progress: editable.length ? right / editable.length : 1 };
  }
  return { solved: false };
}
