import { act, fireEvent, render, screen } from '@testing-library/react';
import { nudge, steerTo } from '../engine/game';
import type * as Engine from '../engine/game';
import { GuardiansGame } from './GuardiansGame';

// what a finger asks for is read from the engine's own functions; the picture is a stand-in, as jsdom has no 2D canvas
vi.mock('../engine/game', async (original) => {
  const real = await original<typeof Engine>();
  return { ...real, nudge: vi.fn(real.nudge), steerTo: vi.fn(real.steerTo) };
});
vi.mock('../render/palette', async (original) => ({ ...(await original<object>()), readPalette: () => ({}) }));
vi.mock('../render/renderer', async (original) => ({
  ...(await original<object>()),
  GuardiansRenderer: function Stub() { return new Proxy({}, { get: (_, key) => (String(key).startsWith('slide') ? (x: number, y: number) => (key === 'slideX' ? x : y) : () => 0), set: () => true }); },
}));

beforeAll(() => {
  HTMLCanvasElement.prototype.getContext = (() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;
});
const pass = (ms: number) => { for (let i = 0; i < ms; i += 50) act(() => { vi.advanceTimersByTime(50); }); };
const touch = (type: 'pointerDown' | 'pointerMove' | 'pointerUp', pointerId: number, clientX: number, clientY: number) =>
  fireEvent[type](document.querySelector('[data-board-box]')!, { pointerId, pointerType: 'touch', isPrimary: pointerId === 1, clientX, clientY });
beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

test('the rocket goes with the finger from its first pixel, and two thumbs that tap in turn both count', () => {
  render(<GuardiansGame mode="adventure" levelId="u1-1" locale="en" onExit={() => {}} onFinish={() => {}} />);
  fireEvent.click(screen.getByRole('button', { name: 'Start' }));
  pass(3200);
  vi.mocked(nudge).mockClear();
  vi.mocked(steerTo).mockClear();
  touch('pointerDown', 1, 100, 300);
  touch('pointerMove', 1, 104, 300);
  expect(vi.mocked(nudge).mock.calls.map((c) => c.slice(1))).toEqual([[5, 0]]);
  touch('pointerDown', 2, 250, 300);
  touch('pointerUp', 1, 104, 300);
  touch('pointerUp', 2, 250, 300);
  expect(steerTo).toHaveBeenCalledTimes(2);
});

test('a palm or a second finger does not take the rocket from the first', () => {
  render(<GuardiansGame mode="adventure" levelId="u1-1" locale="en" onExit={() => {}} onFinish={() => {}} />);
  fireEvent.click(screen.getByRole('button', { name: 'Start' }));
  pass(3200);
  vi.mocked(nudge).mockClear();
  vi.mocked(steerTo).mockClear();
  touch('pointerDown', 1, 100, 300);
  touch('pointerDown', 2, 20, 380);
  touch('pointerMove', 1, 140, 300);
  expect(vi.mocked(nudge).mock.calls.map((c) => c.slice(1))).toEqual([[50, 0]]);
  // (and its lifting is not a tap that sends the rocket away)
  touch('pointerUp', 2, 20, 380);
  touch('pointerMove', 1, 100, 300);
  expect(nudge).toHaveBeenCalledTimes(2);
  expect(steerTo).not.toHaveBeenCalled();
  touch('pointerUp', 1, 100, 300);
  // the palm first: the finger that slides beside it takes over, from where it came down
  vi.mocked(nudge).mockClear();
  touch('pointerDown', 1, 20, 380);
  touch('pointerDown', 2, 200, 300);
  touch('pointerMove', 2, 200, 260);
  touch('pointerMove', 2, 200, 240);
  expect(vi.mocked(nudge).mock.calls.map((c) => c.slice(1))).toEqual([[0, -50], [0, -25]]);
  touch('pointerUp', 2, 200, 240);
  touch('pointerUp', 1, 20, 380);
  // a short tap still sends the rocket there; a pause lets go of the finger
  expect(steerTo).not.toHaveBeenCalled();
  touch('pointerDown', 1, 150, 200);
  touch('pointerUp', 1, 150, 200);
  expect(steerTo).toHaveBeenCalledTimes(1);
  touch('pointerDown', 1, 100, 300);
  touch('pointerMove', 1, 140, 300);
  fireEvent.keyDown(window, { key: 'Escape' });
  fireEvent.keyDown(window, { key: 'Escape' });
  pass(3500);
  vi.mocked(nudge).mockClear();
  touch('pointerMove', 1, 180, 300);
  expect(nudge).not.toHaveBeenCalled();
});
