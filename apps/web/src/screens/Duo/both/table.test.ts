import { describe, expect, it, vi } from 'vitest';
import type { GameOutcome } from '@/games/kit/types';
import { Desk } from '@/platform/audio/player';
import { createLive } from '../live';
import type { Side } from '../match';
import { GRACE_MS, TURN_MS, type Run, type TurnRule } from '../turns';
import { createTable } from './table';

const rule = { both: 'one', marks: { calm: [100, 200, 300, 400], classic: [100, 200, 300, 400], turbo: [100, 200, 300, 400] } } as const satisfies TurnRule;
const STEP = 50;

/** A round with a clock of its own; `play` takes steps in the halves whose runs are on. */
function sit(more: Partial<Parameters<typeof createTable>[0]> = {}) {
  let t = 1000;
  const live = { left: createLive(), right: createLive() };
  const told = { onLily: vi.fn(), onHeld: vi.fn(), onOut: vi.fn(), onOver: vi.fn(), onPad: vi.fn() };
  const table = createTable({
    rule, live, friend: { left: 'tup', right: 'oac' }, pace: { left: 'calm', right: 'classic' }, marks: { left: rule.marks.calm, right: rule.marks.classic }, ink: { left: { face: '#00f', edge: '#008', dark: false }, right: { face: '#f80', edge: '#a50', dark: false } },
    still: () => true, ghosts: () => true, desk: new Desk(), pan: 0, now: () => t, ...told, ...more,
  });
  const runs: Record<Side, Run | null> = { left: null, right: null };
  const fresh = (side: Side) => (runs[side] = { status: 'playing', score: 0, timeMs: 0 });
  const play = (ms: number, sides: readonly Side[] = ['left', 'right']) => {
    for (let i = 0; i < ms / STEP; i++) {
      t += STEP;
      for (const side of sides) {
        const run = runs[side];
        if (run?.status !== 'playing') continue;
        run.timeMs = (run.timeMs ?? 0) + STEP;
        table.half[side].step(run);
        if (run.status !== 'playing') table.finished(side, outcome());
      }
    }
  };
  const lose = (side: Side) => { const run = runs[side]!; run.status = 'lost'; table.half[side].step(run); table.finished(side, outcome()); };
  const outcome = () => ({ score: 0, foodEaten: 2 }) as unknown as GameOutcome;
  return { table, live, told, runs, fresh, play, lose };
}
const begin = (more?: Parameters<typeof sit>[0]) => { const at = sit(more); at.fresh('left'); at.fresh('right'); at.table.begin(); return at; };

describe('a round of two games at once', () => {
  it('ends for both at the same time, on the first good thing after the time is up', () => {
    const { table, told, runs, play } = begin();
    play(TURN_MS);
    expect(told.onOver).not.toHaveBeenCalled();
    runs.right!.score = 10;
    play(2 * STEP);
    expect([runs.left!.status, runs.right!.status]).toEqual(['won', 'won']);
    expect(told.onOver).toHaveBeenCalledTimes(1);
    expect(table.played('right')).toMatchObject({ points: 10, lilies: 1, count: 2 });
  });
  it('and a little later when nothing good comes', () => {
    const { told, play } = begin();
    play(TURN_MS + GRACE_MS + 2 * STEP);
    expect(told.onOver).toHaveBeenCalledTimes(1);
  });
  it('whoever is out has a new go at once, what they had stays theirs, and the other plays on', () => {
    const { table, live, told, runs, fresh, play, lose } = begin();
    runs.left!.score = 150;
    play(5000);
    lose('left');
    const again = vi.fn();
    table.half.left.out(again);
    expect(again).toHaveBeenCalledTimes(1);
    expect(runs.right!.status).toBe('playing');
    fresh('left').score = 60;
    play(1000);
    expect(live.left.lilies).toBe(3);
    expect(table.played('left').points).toBe(210);
    expect(told.onOut).not.toHaveBeenCalled();
  });
  it('near the end nobody is sent off once more, and the end does not wait for them', () => {
    const { table, told, play, lose } = begin();
    play(TURN_MS - 1000);
    lose('left');
    const again = vi.fn();
    table.half.left.out(again);
    expect(again).not.toHaveBeenCalled();
    expect(told.onOut).toHaveBeenCalledWith('left');
    play(1000 + GRACE_MS + 2 * STEP, ['right']);
    expect(told.onOver).toHaveBeenCalledTimes(1);
  });
  it('a go still being counted in as the round ends is no part of it', () => {
    const { table, told, runs, fresh, play, lose } = begin();
    play(TURN_MS - 4000);
    lose('left');
    table.half.left.out(() => {});
    play(4000 + GRACE_MS + 2 * STEP, ['right']);
    expect(told.onOver).toHaveBeenCalledTimes(1);
    const late = fresh('left');
    table.half.left.step(late);
    expect([late.status, runs.right!.status]).toEqual(['won', 'won']);
    expect(told.onOver).toHaveBeenCalledTimes(1);
  });
});

describe('the two wait together', () => {
  const held = () => {
    const at = begin();
    const pause = { left: vi.fn(), right: vi.fn() };
    const resume = { left: vi.fn(), right: vi.fn() };
    const menus: Partial<Record<Side, () => void>> = {};
    for (const side of ['left', 'right'] as const) at.table.half[side].hold(() => { pause[side](); if (!menus[side] && at.runs[side]!.status === 'playing') menus[side] = at.table.half[side].paused(resume[side]); });
    at.play(1000);
    return { ...at, pause, resume, menus };
  };
  it('one pauses, both do; one goes on, both do', async () => {
    const { table, told, pause, resume, menus } = held();
    menus.left = table.half.left.paused(resume.left);
    expect(pause.right).toHaveBeenCalledTimes(1);
    expect(told.onHeld).toHaveBeenLastCalledWith(true);
    menus.left();
    await Promise.resolve();
    expect(told.onHeld).toHaveBeenLastCalledWith(false);
    expect([resume.left.mock.calls.length, resume.right.mock.calls.length]).toEqual([0, 1]);
  });
  it('both pause keys at once are one pause', () => {
    const { table, told, resume, menus } = held();
    menus.left = table.half.left.paused(resume.left);
    menus.right ??= table.half.right.paused(resume.right);
    table.hold();
    expect(told.onHeld).toHaveBeenCalledTimes(1);
    table.go();
    expect([resume.left.mock.calls.length, resume.right.mock.calls.length]).toEqual([1, 1]);
  });
  it('a new go asked for meanwhile waits for the two', () => {
    const { table, lose } = held();
    lose('left');
    table.hold();
    const again = vi.fn();
    table.half.left.out(again);
    expect(again).not.toHaveBeenCalled();
    table.go();
    expect(again).toHaveBeenCalledTimes(1);
  });
  it('a menu that comes up only after they went on takes nobody back into the pause', () => {
    const { table, told } = begin();
    const resume = { left: vi.fn(), right: vi.fn() };
    table.hold();
    table.go();
    // (all of it within one drawing of the page: neither menu was there yet)
    table.half.left.paused(resume.left);
    table.half.right.paused(resume.right);
    expect(told.onHeld).toHaveBeenLastCalledWith(false);
    expect([resume.left.mock.calls.length, resume.right.mock.calls.length]).toEqual([1, 1]);
  });
  it('no time goes by', () => {
    const { table, live, play } = held();
    const spent = live.left.spent;
    table.hold();
    table.go();
    play(STEP);
    expect(live.left.spent - spent).toBeLessThan(0.02);
  });
});

describe('what one half sees of the other', () => {
  it('the other’s place between their last two steps, and nothing before they set off or while they are out', () => {
    const at = sit();
    at.fresh('left'); at.fresh('right');
    const { left, right } = at.table.half;
    right.tell((n) => n.push(1));
    expect(left.ghost()).toBeNull();
    at.table.begin();
    right.tell((n) => n.push(4, 0));
    right.tell((n) => n.push(6, 10));
    right.frame(0.5);
    expect([left.ghost()!.at(0), left.ghost()!.at(1)]).toEqual([5, 5]);
    expect(right.ghost()).toBeNull();
    at.lose('right');
    expect(left.ghost()).toBeNull();
  });
  it('a new go begins at its own first place, not on the way from the last', () => {
    const at = begin();
    const { left, right } = at.table.half;
    at.play(1000);
    right.tell((n) => n.push(300));
    at.lose('right');
    right.out(() => {});
    at.fresh('right');
    at.play(STEP);
    right.tell((n) => n.push(0));
    right.frame(0.1);
    expect(left.ghost()!.at(0)).toBe(0);
  });
  it('is switched off', () => {
    const at = begin({ ghosts: () => false });
    at.table.half.right.tell((n) => n.push(1));
    expect(at.table.half.left.ghost()).toBeNull();
  });
});

it('two controllers: the first is the left child’s, the second the right one’s, whatever plug they are in', () => {
  const { half } = sit().table;
  let pads: unknown[] = [null, { connected: true, index: 1 }, { connected: false, index: 2 }, { connected: true, index: 3 }];
  vi.stubGlobal('navigator', { getGamepads: () => pads });
  const own = (side: Side) => half[side].getGamepads()[0]?.index;
  expect([own('left'), own('right')]).toEqual([1, 3]);
  pads = pads.slice(0, 2);
  expect([own('left'), own('right')]).toEqual([1, undefined]);
  vi.unstubAllGlobals();
});

it('one keyboard for two: WASD and Space on the left, the arrows and Enter on the right, the pause for both', () => {
  const { half } = sit().table;
  const mine = (code: string) => (['left', 'right'] as const).filter((side) => half[side].mine(new KeyboardEvent('keydown', { code })));
  expect(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space'].map(mine)).toEqual(Array(5).fill(['left']));
  expect(['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight', 'Enter'].map(mine)).toEqual(Array(5).fill(['right']));
  expect(['Escape', 'KeyP'].map(mine)).toEqual(Array(2).fill([]));
});
