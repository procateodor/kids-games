import { act, fireEvent, render, screen } from '@testing-library/react';
import { queueTurn } from '../engine/game';
import type * as Engine from '../engine/game';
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
