import { act, fireEvent, render, screen } from '@testing-library/react';
import { setThrust } from '../engine/game';
import type * as Engine from '../engine/game';
import { RocketGame } from './RocketGame';

// what the loop hands to the engine at each step is read from the engine's own function
vi.mock('../engine/game', async (original) => {
  const real = await original<typeof Engine>();
  return { ...real, setThrust: vi.fn(real.setThrust) };
});

// jsdom has no 2D canvas: the board stays blank and the rest of the game still works
beforeAll(() => {
  HTMLCanvasElement.prototype.getContext = (() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;
});

/** Time goes by in short steps, so that what each one changes on the screen is there for the next. */
const pass = (ms: number) => { for (let i = 0; i < ms; i += 50) act(() => { vi.advanceTimersByTime(50); }); };

/** What the engine was last told is held, a moment from now. */
const held = () => {
  pass(60);
  return vi.mocked(setThrust).mock.calls.at(-1)!.slice(1);
};

describe('held keys', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    render(<RocketGame mode="adventure" levelId="u1-1" locale="en" onExit={() => {}} onFinish={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    pass(3200);
  });
  afterEach(() => { vi.useRealTimers(); });

  test('a letter let go under Shift or Caps Lock is let go', () => {
    fireEvent.keyDown(window, { key: 'd' });
    expect(held()).toEqual([false, true]);
    fireEvent.keyUp(window, { key: 'D' });
    expect(held()).toEqual([false, false]);
  });

  test('a key kept down through a pause is held again when the game goes on', () => {
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    fireEvent.keyDown(window, { key: 'Escape' });
    fireEvent.keyDown(window, { key: 'Escape' });
    pass(3200);
    expect(held()).toEqual([false, false]);
    fireEvent.keyDown(window, { key: 'ArrowRight', repeat: true });
    expect(held()).toEqual([false, true]);
    fireEvent.keyUp(window, { key: 'ArrowRight' });
    expect(held()).toEqual([false, false]);
  });
});
