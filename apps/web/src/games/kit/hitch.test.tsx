import { act, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MAX_STEPS_PER_FRAME, newClock, useGameLoop, type LoopClock } from './run';

const STEP = 1000 / 60;

/** The real loop (`useGameLoop`) on a make-believe screen: `frame(gap)` is a frame that comes `gap` ms after the one before. */
function board() {
  let next: FrameRequestCallback | null = null;
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => { next = cb; return 1; });
  vi.stubGlobal('cancelAnimationFrame', () => { next = null; });
  const clock: LoopClock = newClock();
  let steps = 0;
  const alphas: number[] = [];
  function Loop() {
    useGameLoop({ outcome: () => null as never, clock: () => clock, running: () => true, stepMs: () => STEP, step: () => { steps++; }, ended: () => {}, draw: (alpha) => { alphas.push(alpha); } });
    return null;
  }
  render(<Loop />);
  let t = 1000;
  const frame = (gap: number): number => { const before = steps; t += gap; const cb = next!; act(() => cb(t)); return steps - before; };
  for (let i = 0; i < 120; i++) frame(STEP);
  alphas.length = 0;
  return { frame, alphas };
}

describe('a slow device gets a slower picture, not a faster game', () => {
  beforeEach(() => { vi.useRealTimers(); });
  afterEach(() => { vi.unstubAllGlobals(); });

  it('after a long hitch the game goes on at its own pace: the time lost is not run through at speed', () => {
    const { frame, alphas } = board();
    const at = frame(400);
    expect(at).toBeLessThanOrEqual(MAX_STEPS_PER_FRAME);
    const after = Array.from({ length: 6 }, () => frame(STEP));
    // one step a frame again at once (four a frame would be a game at four times its speed)
    expect(Math.max(...after)).toBe(1);
    // and nothing is drawn past the newest step
    expect(Math.max(...alphas)).toBeLessThanOrEqual(1);
  });

  it('frames too slow for the game to keep up leave no debt to be run through when they come quicker again', () => {
    const { frame, alphas } = board();
    for (let i = 0; i < 50; i++) expect(frame(100)).toBeLessThanOrEqual(MAX_STEPS_PER_FRAME);
    const after = Array.from({ length: 30 }, () => frame(STEP));
    expect(after.reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(31);
    expect(Math.max(...alphas)).toBeLessThanOrEqual(1);
  });

  it('at 30 and at 20 frames a second every step is still taken', () => {
    const { frame } = board();
    let n = 0;
    for (let i = 0; i < 60; i++) n += frame(STEP * 2);
    for (let i = 0; i < 60; i++) n += frame(STEP * 3);
    expect(n).toBeGreaterThanOrEqual(298);
    expect(n).toBeLessThanOrEqual(301);
  });
});

it('the frame a run ends in is the end’s alone: the bar it has settled is not read again', () => {
  let next: FrameRequestCallback | null = null;
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => { next = cb; return 1; });
  vi.stubGlobal('cancelAnimationFrame', () => { next = null; });
  const did: string[] = [];
  const clock: LoopClock = newClock();
  let left = 3;
  function Loop() {
    useGameLoop({ outcome: () => null as never, clock: () => clock, running: () => left > 0, stepMs: () => STEP, step: () => { left--; }, ended: () => { did.push('ended'); }, after: () => { did.push('bar'); }, draw: () => {} });
    return null;
  }
  render(<Loop />);
  for (let i = 0, t = 1000; i < 10; i++) { const cb = next!; act(() => cb(t += STEP)); }
  expect(did.filter((d) => d === 'ended')).toHaveLength(1);
  expect(did).toContain('bar');
  expect(did.at(-1)).toBe('ended');
  vi.unstubAllGlobals();
});
