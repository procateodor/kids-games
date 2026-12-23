import { act, fireEvent, render, screen } from '@testing-library/react';
import { puff } from '../engine/game';
import type * as Engine from '../engine/game';
import { CloudGame } from './CloudGame';

// what the board asks of the engine is read from the engine's own function
vi.mock('../engine/game', async (original) => {
  const real = await original<typeof Engine>();
  return { ...real, puff: vi.fn(real.puff) };
});

// jsdom has no 2D canvas: the board stays blank and the rest of the game still works
beforeAll(() => {
  HTMLCanvasElement.prototype.getContext = (() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;
});

/** Time goes by in short steps, so that what each one changes on the screen is there for the next. */
const pass = (ms: number) => { for (let i = 0; i < ms; i += 50) act(() => { vi.advanceTimersByTime(50); }); };

/** The puffs asked of the engine since the start. */
const asked = () => vi.mocked(puff).mock.calls;
const start = () => {
  render(<CloudGame mode="adventure" levelId="u1-1" locale="en" onExit={() => {}} onFinish={() => {}} />);
  fireEvent.click(screen.getByRole('button', { name: 'Start' }));
  pass(3200);
  vi.mocked(puff).mockClear();
};

beforeEach(() => { localStorage.clear(); vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

test('after a pause or a retry, Space puffs: it does not press the pause key', () => {
  start();
  fireEvent.keyDown(window, { key: 'Escape' });
  fireEvent.click(screen.getByRole('button', { name: 'Resume' }));
  pass(3200);
  const on = document.activeElement!;
  expect(on).toBe(screen.getByRole('img', { name: /^The sky/ }).parentElement!.querySelector('.touch-none'));
  // (the browser presses a button that has the focus unless the key was taken: false says it was)
  expect(fireEvent.keyDown(on, { key: ' ' })).toBe(false);
  expect(asked()).toHaveLength(1);
});
