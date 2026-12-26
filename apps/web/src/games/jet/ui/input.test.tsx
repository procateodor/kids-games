import { act, fireEvent, render, screen } from '@testing-library/react';
import { setThrust } from '../engine/game';
import type * as Engine from '../engine/game';
import { FirstKeys } from '../../kit/firstKeys';
import { JetGame } from './JetGame';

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
const [A, START, RIGHT] = [0, 9, 15];

/** What the engine was last told is held, a moment from now. */
const held = () => {
  pass(60);
  return vi.mocked(setThrust).mock.calls.at(-1)!.slice(1);
};

describe('held keys', () => {
  let pad: ReturnType<typeof plug>;
  beforeEach(() => {
    vi.useFakeTimers();
    pad = plug();
    render(<JetGame mode="adventure" levelId="u1-1" locale="en" onExit={() => {}} onFinish={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    pass(3200);
  });
  afterEach(() => { vi.useRealTimers(); });

  test('a tap that comes and goes between two steps, as on a slow tablet, is felt all the same', () => {
    pass(60);
    vi.mocked(setThrust).mockClear();
    fireEvent.keyDown(window, { key: 'd' });
    fireEvent.keyUp(window, { key: 'd' });
    pass(100);
    expect(held()).toEqual([false, false]);
    pass(60);
    expect(vi.mocked(setThrust).mock.calls.filter((c) => c[2])).toHaveLength(4);
  });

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

  test('a gamepad holds a thruster for as long as its key is down, and lets go at a pause and when it is unplugged', () => {
    pad.down(RIGHT);
    expect(held()).toEqual([false, true]);
    pad.down(A);
    expect(held()).toEqual([true, true]);
    pad.down();
    expect(held()).toEqual([false, false]);
    pad.down(RIGHT, START);
    pass(50);
    expect(screen.getByRole('dialog', { name: 'Paused' })).toBeInTheDocument();
    pad.down();
    fireEvent.keyDown(window, { key: 'Escape' });
    pass(3200);
    expect(held()).toEqual([false, false]);
    pad.down(RIGHT);
    expect(held()).toEqual([false, true]);
    pad.pull();
    expect(held()).toEqual([false, false]);
  });
});

test('the first level waits, the hint up, for a child who only looks; the first press sets it going', () => {
  localStorage.clear();
  vi.useFakeTimers();
  // (no canvas here, so the board that keeps the hint's clock says it has been up long enough)
  const begin = vi.spyOn(FirstKeys.prototype, 'begin').mockImplementation(function (this: FirstKeys, on) { this.on = this.waits = on; });
  render(<JetGame mode="adventure" levelId="u1-1" locale="en" onExit={() => {}} onFinish={() => {}} />);
  fireEvent.click(screen.getByRole('button', { name: 'Start' }));
  pass(20_000);
  expect(screen.queryByRole('dialog')).toBeNull();
  fireEvent.keyDown(window, { key: 'ArrowLeft' });
  fireEvent.keyUp(window, { key: 'ArrowLeft' });
  // (that tap lifts the car a little, so the road it goes before it crashes is longer than with no tap at all)
  pass(30_000);
  expect(screen.getByRole('dialog')).toBeInTheDocument();
  begin.mockRestore();
  vi.useRealTimers();
});
