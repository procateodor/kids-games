import { act, fireEvent, render, screen } from '@testing-library/react';
import { puff } from '../engine/game';
import type * as Engine from '../engine/game';
import { FirstKeys } from '../../kit/firstKeys';
import { DuelTurn, type Duel, type Half } from '../../kit/duel';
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
const [A, UP, START] = [0, 12, 9];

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

test('a gamepad: A puffs, and so does up, once a press; start pauses', () => {
  const pad = plug();
  start();
  for (const key of [A, UP]) {
    pad.down(key);
    pass(200);
    pad.down();
    pass(50);
  }
  expect(asked()).toHaveLength(2);
  pad.down(START);
  pass(50);
  expect(screen.getByRole('dialog', { name: 'Paused' })).toBeInTheDocument();
});

test('the first level waits, the hint up, for a child who only looks; the first press sets it going', () => {
  // (no canvas here, so the board that keeps the hint's clock says it has been up long enough)
  const begin = vi.spyOn(FirstKeys.prototype, 'begin').mockImplementation(function (this: FirstKeys, on) { this.on = this.waits = on; });
  render(<CloudGame mode="adventure" levelId="u1-1" locale="en" onExit={() => {}} onFinish={() => {}} />);
  fireEvent.click(screen.getByRole('button', { name: 'Start' }));
  pass(20_000);
  expect(screen.queryByRole('dialog')).toBeNull();
  fireEvent.keyDown(window, { key: ' ' });
  fireEvent.keyUp(window, { key: ' ' });
  pass(20_000);
  expect(screen.getByRole('dialog')).toBeInTheDocument();
  begin.mockRestore();
});

test('a puff asked for as it says „Go!” is kept for the start; one on a number is not', () => {
  render(<CloudGame mode="adventure" levelId="u1-1" locale="en" onExit={() => {}} onFinish={() => {}} />);
  vi.mocked(puff).mockClear();
  fireEvent.click(screen.getByRole('button', { name: 'Start' }));
  const until = (word: string) => { for (let i = 0; i < 100 && !document.querySelector('.fixed[aria-hidden]')?.textContent?.includes(word); i++) pass(50); expect(document.querySelector('.fixed[aria-hidden]')).toHaveTextContent(word); };
  until('2');
  fireEvent.keyDown(window, { key: 'ArrowUp' });
  expect(asked()).toHaveLength(0);
  until('Go!');
  fireEvent.keyDown(window, { key: 'ArrowUp' });
  expect(asked()).toHaveLength(1);
});

test('where two play at once: only this child’s keys, its place told after every step, and whoever meets a tree flies on', () => {
  const told: number[][] = [];
  const half = { side: 'left', friend: 'tup', ink: { face: '#00f', edge: '#008' }, tell: (write: (n: number[]) => void) => { const n: number[] = []; write(n); told.push(n); }, ghost: () => null, mine: (e: KeyboardEvent) => e.code === 'KeyW', step: () => {}, frame: () => {}, hold: () => {}, paused: () => () => {}, out: () => {}, pad: () => {}, getGamepads: () => [], seat: (s: unknown) => s } as unknown as Half;
  let begin = () => {};
  const duel: Duel = { ready: (go) => { begin = go; }, how: null, bar: null, half };
  const onFinish = vi.fn();
  render(<DuelTurn.Provider value={duel}><CloudGame mode="endless" difficulty="turbo" seed={5} boosts={['slow', 'shield']} locale="en" onExit={() => {}} onFinish={onFinish} /></DuelTurn.Provider>);
  act(() => begin());
  pass(3200);
  vi.mocked(puff).mockClear();
  fireEvent.keyDown(window, { key: 'ArrowUp', code: 'ArrowUp' });
  expect(asked()).toHaveLength(0);
  fireEvent.keyDown(window, { key: 'w', code: 'KeyW' });
  expect(asked()).toHaveLength(1);
  pass(30_000);
  expect(onFinish).not.toHaveBeenCalled();
  expect(told.length).toBeGreaterThan(1500);
  // (how far along: as far as the run without slow-motion goes, though it was asked for)
  expect(told.at(-1)![0]! / told.length).toBeGreaterThan(0.0600);
});
