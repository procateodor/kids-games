import { act, cleanup, createEvent, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import type * as engine from '../engine/game';
import type { GameState } from '../engine/types';
import { BricksGame } from './BricksGame';

const run = vi.hoisted(() => ({ s: null as unknown as GameState }));

vi.mock('../engine/game', async (original) => {
  const real = await original<typeof engine>();
  return { ...real, tick: vi.fn((s: GameState) => { run.s = s; return real.tick(s); }) };
});

/** A 2D context that takes every call. */
const nothing: unknown = new Proxy(function () { /* called */ }, {
  get: (_t, p) => (p === Symbol.toPrimitive ? () => 0 : p === 'width' ? 10 : p === 'data' ? new Uint8ClampedArray(4) : p === 'then' ? undefined : nothing),
  apply: () => nothing, set: () => true, construct: () => nothing as object,
});

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('Path2D', nothing);
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation((() => nothing) as never);
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(390);
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(600);
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.useRealTimers(); });


/** u1-5, started; one dandelion waits, and the ball hangs by the wall. */
function play() {
  render(<BricksGame mode="adventure" levelId="u1-5" locale="ro" onExit={() => {}} onFinish={() => {}} seed={3} />);
  fireEvent.click(screen.getByRole('button', { name: 'Start' }));
  for (let ms = 0; ms < 3300; ms += 100) act(() => { vi.advanceTimersByTime(100); });
  const board = document.querySelector('[data-board-box]')!;
  const { s } = run;
  const wait = (ms = 34) => act(() => { vi.advanceTimersByTime(ms); });
  const hang = () => { s.bloom.n = 1; s.bloom.servedAt = -99; s.balls = [{ x: 5, y: 4, px: 5, py: 4, dx: 0.1, dy: -0.99, speed: 0.001, stuck: false }]; };
  const touch = (type: 'pointerDown' | 'pointerMove' | 'pointerUp' | 'pointerCancel', pointerId: number, clientX: number, at: number, pointerType = 'touch') => {
    const e = createEvent[type](board, { pointerId, pointerType, button: 0, clientX, clientY: 560 });
    Object.defineProperty(e, 'timeStamp', { value: at });
    fireEvent(board, e);
  };
  /** Whether it went (and it is put back for the next look). */
  const went = () => { wait(); const gone = s.bloom.n === 0; s.bloom.openAt = -1; s.bloom.seeds.length = 0; hang(); return gone; };
  /** The paddle, on the page. */
  const at = (off = 0) => 195 + (s.paddle.x - 5 + off) * 38;
  return { s, touch, wait, hang, went, at };
}

describe('what lets the dandelion go (D-284)', () => {
  test('the press that serves does not, however short, nor the same key held down', () => {
    const { s, touch, wait, went, at, hang } = play();
    expect(s.balls[0]!.stuck).toBe(true);
    touch('pointerDown', 1, at(), 1000);
    wait();
    expect(s.balls[0]!.stuck).toBe(false);
    hang();
    touch('pointerUp', 1, at(), 1080);
    expect(went()).toBe(false);
    fireEvent.keyDown(window, { key: ' ', repeat: true });
    expect(went()).toBe(false);
    fireEvent.keyDown(window, { key: ' ' });
    expect(went()).toBe(true);
  });

  test('a short tap on the paddle does; a finger put back down to steer, or one that taps elsewhere, does not', () => {
    const { s, touch, wait, went, at, hang } = play();
    hang();
    // a tap
    touch('pointerDown', 1, at(), 1000); touch('pointerUp', 1, at() + 6, 1140);
    expect(went()).toBe(true);
    // put down, and kept there
    touch('pointerDown', 2, at(), 2000); wait(700); touch('pointerUp', 2, at(), 2700);
    expect(went()).toBe(false);
    // put down, and moved
    touch('pointerDown', 3, at(), 3000); touch('pointerMove', 3, at() + 60, 3100); touch('pointerUp', 3, at() + 60, 3150);
    expect(went()).toBe(false);
    // a short slide that moves the paddle, however quick
    touch('pointerDown', 6, at(), 3500); touch('pointerMove', 6, at() + 20, 3600); touch('pointerUp', 6, at() + 20, 3700);
    expect(went()).toBe(false);
    // a tap far off sends the paddle there
    const x = s.paddle.x;
    const far = at(x > 5 ? -4 : 4);
    touch('pointerDown', 4, far, 4000); touch('pointerUp', 4, far, 4100);
    expect(went()).toBe(false);
    expect(Math.abs(s.paddle.x - x)).toBeGreaterThan(2);
    // a touch that the system takes away is no tap
    touch('pointerDown', 5, at(), 5000); touch('pointerCancel', 5, at(), 5100);
    expect(went()).toBe(false);
  });

  test('another finger’s tap does, wherever it lands, while the first goes on steering; so does a click', () => {
    const { s, touch, went, at, hang } = play();
    hang();
    touch('pointerDown', 1, at(), 1000); touch('pointerMove', 1, at(1), 1300);
    expect(went()).toBe(false);
    const { x } = s.paddle;
    touch('pointerDown', 2, at(-4), 1500); touch('pointerUp', 2, at(-4), 1600);
    expect(went()).toBe(true);
    expect(s.paddle.x).toBe(x);
    // (a palm that comes to rest beside it)
    touch('pointerDown', 3, at(-4), 2000); touch('pointerUp', 3, at(-4), 3200);
    expect(went()).toBe(false);
    touch('pointerUp', 1, at(1), 4000);
    expect(went()).toBe(false);
    touch('pointerDown', 9, at(), 5000, 'mouse');
    expect(went()).toBe(true);
  });

  test('a tap while the ball is far off is remembered, and the first time the child is told where it goes', () => {
    const { s, touch, wait, at, hang } = play();
    hang();
    s.balls[0]!.y = s.balls[0]!.py = 9;
    touch('pointerDown', 1, at(), 1000); touch('pointerUp', 1, at(), 1100);
    wait();
    expect([s.bloom.n, s.bloom.armed]).toEqual([1, true]);
    wait(300);
    expect(screen.getAllByText('Pornește la zid!').length).toBeGreaterThan(0);
    s.balls[0]!.y = s.balls[0]!.py = 4;
    wait(400);
    expect([s.bloom.n, s.bloom.armed]).toEqual([0, false]);
  });
});
