import { act, fireEvent, render, screen } from '@testing-library/react';
import { queueTurn } from '../engine/game';
import type * as Engine from '../engine/game';
import { FirstKeys } from '../../kit/firstKeys';
import { SnakeGame } from './SnakeGame';

// what the board asks of the engine is read from the engine's own function
vi.mock('../engine/game', async (original) => {
  const real = await original<typeof Engine>();
  return { ...real, queueTurn: vi.fn(real.queueTurn) };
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
const [UP, DOWN, START] = [12, 13, 9];

/** What was asked of the engine since the start. */
const asked = () => vi.mocked(queueTurn).mock.calls.map((c) => c[1]);
const start = () => {
  render(<SnakeGame mode="adventure" levelId="u1-1" locale="en" onExit={() => {}} onFinish={() => {}} />);
  fireEvent.click(screen.getByRole('button', { name: 'Start' }));
  pass(3200);
  vi.mocked(queueTurn).mockClear();
};

beforeEach(() => { localStorage.clear(); vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

test('a finger that lifts does not end the swipe of the one that came after it', () => {
  start();
  const board = screen.getByRole('img', { name: /^Game board/ }).parentElement!.querySelector('.touch-none')!;
  fireEvent.pointerDown(board, { pointerId: 1, clientX: 50, clientY: 200 });
  fireEvent.pointerDown(board, { pointerId: 2, clientX: 300, clientY: 200 });
  fireEvent.pointerUp(board, { pointerId: 1, clientX: 50, clientY: 200 });
  fireEvent.pointerMove(board, { pointerId: 2, clientX: 300, clientY: 150 });
  expect(asked()).toEqual([0]);
});

test('a gamepad: the cross steers, once a push; start pauses', () => {
  const pad = plug();
  start();
  pad.down(UP);
  pass(200);
  pad.down();
  pass(50);
  pad.down(DOWN);
  pass(50);
  expect(asked()).toEqual([0, 2]);
  pad.down(START);
  pass(50);
  expect(screen.getByRole('dialog', { name: 'Paused' })).toBeInTheDocument();
});

test('the first level waits, the hint up, for a child who only looks; the first press sets it going', () => {
  // (no canvas here, so the board that keeps the hint's clock says it has been up long enough)
  const begin = vi.spyOn(FirstKeys.prototype, 'begin').mockImplementation(function (this: FirstKeys, on) { this.on = this.waits = on; });
  render(<SnakeGame mode="adventure" levelId="u1-1" locale="en" onExit={() => {}} onFinish={() => {}} />);
  fireEvent.click(screen.getByRole('button', { name: 'Start' }));
  pass(20_000);
  expect(screen.queryByRole('dialog')).toBeNull();
  fireEvent.keyDown(window, { key: 'ArrowUp' });
  fireEvent.keyUp(window, { key: 'ArrowUp' });
  pass(20_000);
  expect(screen.getByRole('dialog')).toBeInTheDocument();
  begin.mockRestore();
});
