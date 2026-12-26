import { act, fireEvent, render, screen } from '@testing-library/react';
import { act as ask } from '../engine/game';
import type * as Engine from '../engine/game';
import { RunnerGame } from './RunnerGame';

// what the board asks of the engine is read from the engine's own function
vi.mock('../engine/game', async (original) => {
  const real = await original<typeof Engine>();
  return { ...real, act: vi.fn(real.act) };
});

// jsdom has no 2D canvas: the board stays blank and the rest of the game still works
beforeAll(() => {
  HTMLCanvasElement.prototype.getContext = (() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;
});

/** Time goes by in short steps, so that what each one changes on the screen is there for the next. */
const pass = (ms: number) => { for (let i = 0; i < ms; i += 50) act(() => { vi.advanceTimersByTime(50); }); };

/** A pad plugged in for one test: `down` presses keys of the standard layout (none: lets go), `pull` unplugs it. */
function plug() {
  let pad: { connected: boolean; axes: number[]; buttons: Array<{ pressed: boolean; value: number }> } | null = null;
  const down = (...keys: number[]) => { pad = { connected: true, axes: [0, 0], buttons: Array.from({ length: 16 }, (_, i) => ({ pressed: keys.includes(i), value: keys.includes(i) ? 1 : 0 })) }; };
  down();
  Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [pad] });
  return {
    down,
    pull: () => { pad = null; window.dispatchEvent(new Event('gamepaddisconnected')); },
  };
}
afterEach(() => { Reflect.deleteProperty(navigator, 'getGamepads'); });
const [A, B, RIGHT, START] = [0, 1, 15, 9];

/** What was asked of the engine since the start. */
const asked = () => vi.mocked(ask).mock.calls.map((c) => c[1]);
const start = () => {
  render(<RunnerGame mode="adventure" levelId="u1-1" locale="en" onExit={() => {}} onFinish={() => {}} />);
  fireEvent.click(screen.getByRole('button', { name: 'Start' }));
  pass(3200);
  vi.mocked(ask).mockClear();
};

beforeEach(() => { localStorage.clear(); vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

test('a finger that lifts does not end the swipe of the one that came after it', () => {
  start();
  const board = screen.getByRole('img', { name: /^The path/ }).parentElement!.querySelector('.touch-none')!;
  fireEvent.pointerDown(board, { pointerId: 1, clientX: 50, clientY: 200 });
  fireEvent.pointerDown(board, { pointerId: 2, clientX: 300, clientY: 200 });
  fireEvent.pointerUp(board, { pointerId: 1, clientX: 50, clientY: 200 });
  fireEvent.pointerMove(board, { pointerId: 2, clientX: 300, clientY: 150 });
  expect(asked()).toEqual(['jump']);
});

test('a flick is one lane however long, a finger that drags on slowly has two; the way back and a turn count from the farthest it went', () => {
  start();
  const board = screen.getByRole('img', { name: /^The path/ }).parentElement!.querySelector('.touch-none')!;
  const stroke = (ms: number, ...at: Array<[number, number]>) => {
    vi.mocked(ask).mockClear();
    fireEvent.pointerDown(board, { pointerId: 1, clientX: at[0]![0], clientY: at[0]![1] });
    for (const [clientX, clientY] of at.slice(1)) { act(() => { vi.advanceTimersByTime(ms); }); fireEvent.pointerMove(board, { pointerId: 1, clientX, clientY }); }
    fireEvent.pointerUp(board, { pointerId: 1, clientX: at.at(-1)![0], clientY: at.at(-1)![1] });
    return asked();
  };
  // (jsdom gives the board no size: the same way again is 56 px here)
  expect(stroke(16, [100, 200], [116, 200], [130, 200], [145, 200])).toEqual(['right']);
  expect(stroke(16, [60, 200], [100, 200], [160, 200], [220, 200], [280, 200])).toEqual(['right']);
  expect(stroke(100, [100, 200], [116, 200], [146, 200], [176, 200])).toEqual(['right', 'right']);
  expect(stroke(16, [100, 200], [116, 200], [145, 200], [130, 200])).toEqual(['right', 'left']);
  expect(stroke(16, [100, 200], [116, 200], [145, 200], [145, 185])).toEqual(['right', 'jump']);
});

test('after a pause or a retry, Space jumps: it does not press the pause key', () => {
  start();
  fireEvent.keyDown(window, { key: 'Escape' });
  fireEvent.click(screen.getByRole('button', { name: 'Resume' }));
  pass(3200);
  const on = document.activeElement!;
  expect(on).toBe(screen.getByRole('img', { name: /^The path/ }).parentElement!.querySelector('.touch-none'));
  // (the browser presses a button that has the focus unless the key was taken: false says it was)
  expect(fireEvent.keyDown(on, { key: ' ' })).toBe(false);
  expect(asked()).toHaveLength(1);
});

test('a gamepad: the cross steers, A jumps, B slides; start pauses', () => {
  const pad = plug();
  start();
  for (const key of [RIGHT, A, B]) {
    pad.down(key);
    pass(200);
    pad.down();
    pass(50);
  }
  expect(asked()).toEqual(['right', 'jump', 'slide']);
  pad.down(START);
  pass(50);
  expect(screen.getByRole('dialog', { name: 'Paused' })).toBeInTheDocument();
});

test('the same lane asked for twice in the 3-2-1, as nothing moves yet, is one lane', () => {
  start();
  const run = vi.mocked(ask);
  fireEvent.keyDown(window, { key: 'ArrowLeft' });
  pass(600);
  const s = run.mock.calls.at(-1)![0];
  expect(s.lane).toBe(0);
  fireEvent.keyDown(window, { key: 'Escape' });
  fireEvent.click(screen.getByRole('button', { name: 'Resume' }));
  for (let i = 0; i < 2; i++) { fireEvent.keyDown(window, { key: 'ArrowRight' }); pass(100); }
  pass(4000);
  expect(s.lane).toBe(1);
});

test('a lane asked for in the 3-2-1 is kept for the start; a jump only once it says „Go!”', () => {
  render(<RunnerGame mode="adventure" levelId="u1-1" locale="en" onExit={() => {}} onFinish={() => {}} />);
  vi.mocked(ask).mockClear();
  fireEvent.click(screen.getByRole('button', { name: 'Start' }));
  const until = (word: string) => { for (let i = 0; i < 100 && !document.querySelector('.fixed[aria-hidden]')?.textContent?.includes(word); i++) pass(50); expect(document.querySelector('.fixed[aria-hidden]')).toHaveTextContent(word); };
  until('2');
  for (const key of ['ArrowUp', 'ArrowDown', 'ArrowLeft']) fireEvent.keyDown(window, { key });
  expect(asked()).toEqual(['left']);
  until('Go!');
  fireEvent.keyDown(window, { key: 'ArrowUp' });
  expect(asked()).toEqual(['left', 'jump']);
  const run = vi.mocked(ask).mock.calls[0]![0];
  expect(run.lane).toBe(1);
  pass(600);
  expect(run.lane).toBe(0);
});
