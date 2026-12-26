import { act, fireEvent, render, screen } from '@testing-library/react';
import { setPedal } from '../engine/game';
import type * as Engine from '../engine/game';
import { HillsGame } from './HillsGame';

// what the loop hands to the engine at each step is read from the engine's own function
vi.mock('../engine/game', async (original) => {
  const real = await original<typeof Engine>();
  return { ...real, setPedal: vi.fn(real.setPedal) };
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
const [B, START, RIGHT] = [1, 9, 15];

/** What the engine was last told is held, a moment from now. */
const held = () => {
  pass(60);
  return vi.mocked(setPedal).mock.calls.at(-1)!.slice(1);
};

describe('held keys', () => {
  let pad: ReturnType<typeof plug>;
  beforeEach(() => {
    vi.useFakeTimers();
    pad = plug();
    render(<HillsGame mode="adventure" levelId="u1-1" locale="en" onExit={() => {}} onFinish={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    pass(3200);
  });
  afterEach(() => { vi.useRealTimers(); });

  test('a tap that comes and goes between two steps, as on a slow tablet, is felt all the same', () => {
    pass(60);
    vi.mocked(setPedal).mockClear();
    fireEvent.keyDown(window, { key: 'd' });
    fireEvent.keyUp(window, { key: 'd' });
    pass(100);
    expect(held()).toEqual([0]);
    pass(60);
    expect(vi.mocked(setPedal).mock.calls.filter((c) => c[1] === 1)).toHaveLength(4);
  });

  test('a letter let go under Shift or Caps Lock is let go', () => {
    fireEvent.keyDown(window, { key: 'd' });
    expect(held()).toEqual([1]);
    fireEvent.keyUp(window, { key: 'D' });
    expect(held()).toEqual([0]);
  });

  test('a key kept down through a pause is held again when the game goes on', () => {
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    fireEvent.keyDown(window, { key: 'Escape' });
    fireEvent.keyDown(window, { key: 'Escape' });
    pass(3200);
    expect(held()).toEqual([0]);
    fireEvent.keyDown(window, { key: 'ArrowRight', repeat: true });
    expect(held()).toEqual([1]);
    fireEvent.keyUp(window, { key: 'ArrowRight' });
    expect(held()).toEqual([0]);
  });

  test('a gamepad holds a pedal for as long as its key is down, and lets go at a pause and when it is unplugged', () => {
    pad.down(RIGHT);
    expect(held()).toEqual([1]);
    pad.down(B);
    expect(held()).toEqual([-1]);
    pad.down();
    expect(held()).toEqual([0]);
    pad.down(RIGHT, START);
    pass(50);
    expect(screen.getByRole('dialog', { name: 'Paused' })).toBeInTheDocument();
    pad.down();
    fireEvent.keyDown(window, { key: 'Escape' });
    pass(3200);
    expect(held()).toEqual([0]);
    pad.down(RIGHT);
    expect(held()).toEqual([1]);
    pad.pull();
    expect(held()).toEqual([0]);
  });
});
