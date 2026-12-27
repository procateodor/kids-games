import { act, fireEvent, render, screen } from '@testing-library/react';
import { setThrust } from '../engine/game';
import type * as Engine from '../engine/game';
import { DuelTurn, type Duel, type Half } from '../../kit/duel';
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

  test('two thumbs lifted one just after the other, between two steps, let go at once', () => {
    fireEvent.keyDown(window, { key: 'a' });
    fireEvent.keyDown(window, { key: 'd' });
    expect(held()).toEqual([true, true]);
    vi.mocked(setThrust).mockClear();
    fireEvent.keyUp(window, { key: 'd' });
    fireEvent.keyUp(window, { key: 'a' });
    pass(100);
    expect(vi.mocked(setThrust).mock.calls.filter((c) => c[1] || c[2])).toEqual([]);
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

describe('where two play at once', () => {
  const told: number[][] = [];
  const onFinish = vi.fn();
  beforeEach(() => {
    vi.useFakeTimers();
    told.length = 0; onFinish.mockClear();
    const half = { side: 'left', friend: 'tup', ink: { face: '#00f', edge: '#008' }, tell: (write: (n: number[]) => void) => { const n: number[] = []; write(n); told.push(n); }, ghost: () => null, mine: (e: KeyboardEvent) => e.code === 'KeyD', step: () => {}, frame: () => {}, hold: () => {}, paused: () => () => {}, out: () => {}, pad: () => {}, getGamepads: () => [], seat: (s: unknown) => s } as unknown as Half;
    let begin = () => {};
    const duel: Duel = { ready: (go) => { begin = go; }, how: null, bar: null, half };
    render(<DuelTurn.Provider value={duel}><JetGame mode="endless" difficulty="turbo" seed={5} boosts={['slow', 'shield']} locale="en" onExit={() => {}} onFinish={onFinish} /></DuelTurn.Provider>);
    act(() => begin());
    pass(3200);
  });
  afterEach(() => { vi.useRealTimers(); });

  test('only this child’s keys, its place told after every step, and whoever runs into a barrier drives on', () => {
    fireEvent.keyDown(window, { key: 'ArrowRight', code: 'ArrowRight' });
    expect(held()).toEqual([false, false]);
    fireEvent.keyDown(window, { key: 'd', code: 'KeyD' });
    expect(held()).toEqual([false, true]);
    pass(20_000);
    expect(onFinish).not.toHaveBeenCalled();
    expect(told.length).toBeGreaterThan(1000);
    // (as far as the road's own pace goes, 7 cells a second and more, though slow-motion was asked for)
    expect(told.at(-1)![0]! / told.length).toBeGreaterThan(7 / 60);
  });

  test('a finger whose lift was lost fires no longer than to the next touch', () => {
    const board = document.querySelector<HTMLElement>('[data-board-box]')!;
    const down = new Set<number>();
    board.hasPointerCapture = (id) => down.has(id);
    board.setPointerCapture = (id) => { if (id === 1) throw new DOMException('gone', 'NotFoundError'); down.add(id); };
    vi.spyOn(board, 'getBoundingClientRect').mockReturnValue({ left: 0, width: 100 } as DOMRect);
    fireEvent.pointerDown(board, { pointerId: 1, clientX: 10 });
    expect(held()).toEqual([true, false]);
    fireEvent.pointerDown(board, { pointerId: 2, clientX: 90 });
    expect(held()).toEqual([false, true]);
    fireEvent.pointerDown(board, { pointerId: 3, clientX: 10 });
    expect(held()).toEqual([true, true]);
    fireEvent.pointerUp(board, { pointerId: 2 });
    expect(held()).toEqual([true, false]);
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
