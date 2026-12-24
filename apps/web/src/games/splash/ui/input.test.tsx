import { act, fireEvent, render, screen } from '@testing-library/react';
import { steer } from '../engine/game';
import type * as Engine from '../engine/game';
import { SplashGame } from './SplashGame';

// what a finger asks for is read from the engine's own functions; the picture is a stand-in, as jsdom has no 2D canvas
vi.mock('../engine/game', async (original) => {
  const real = await original<typeof Engine>();
  return { ...real, steer: vi.fn(real.steer) };
});
vi.mock('../render/palette', async (original) => ({ ...(await original<object>()), readPalette: () => ({}) }));
vi.mock('../render/renderer', async (original) => ({
  ...(await original<object>()),
  SplashRenderer: function Stub() { return new Proxy({}, { get: (_, key) => (String(key) === 'unit' ? 0 : () => 0), set: () => true }); },
}));

beforeAll(() => {
  HTMLCanvasElement.prototype.getContext = (() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;
});
const pass = (ms: number) => { for (let i = 0; i < ms; i += 50) act(() => { vi.advanceTimersByTime(50); }); };
const touch = (type: 'pointerDown' | 'pointerMove' | 'pointerUp', pointerId: number, clientX: number, clientY: number) =>
  fireEvent[type](document.querySelector('[data-board-box]')!, { pointerId, pointerType: 'touch', isPrimary: pointerId === 1, clientX, clientY });
beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

test('a palm or a second finger does not take the stick from the thumb, whichever came down first', () => {
  render(<SplashGame mode="adventure" levelId="u1-1" locale="en" onExit={() => {}} onFinish={() => {}} />);
  fireEvent.click(screen.getByRole('button', { name: 'Start' }));
  pass(3200);
  const way = () => vi.mocked(steer).mock.calls.at(-1)!.slice(1);
  touch('pointerDown', 1, 100, 300);
  touch('pointerMove', 1, 146, 300);
  expect(way()).toEqual([1, 0]);
  touch('pointerDown', 2, 300, 380);
  touch('pointerMove', 2, 303, 380);
  expect(way()).toEqual([1, 0]);
  touch('pointerUp', 2, 303, 380);
  expect(way()).toEqual([1, 0]);
  touch('pointerMove', 1, 100, 346);
  expect(way()).toEqual([0, 1]);
  touch('pointerUp', 1, 100, 346);
  expect(way()).toEqual([0, 0]);
  // the palm first, then the thumb
  touch('pointerDown', 1, 300, 380);
  touch('pointerDown', 2, 100, 300);
  touch('pointerMove', 2, 54, 300);
  expect(way()).toEqual([-1, 0]);
  touch('pointerUp', 2, 54, 300);
  expect(way()).toEqual([0, 0]);
});

test('a pause lets go of the stick: a finger kept down under the menu walks nobody after it', () => {
  render(<SplashGame mode="adventure" levelId="u1-1" locale="en" onExit={() => {}} onFinish={() => {}} />);
  fireEvent.click(screen.getByRole('button', { name: 'Start' }));
  pass(3200);
  touch('pointerDown', 1, 100, 300);
  touch('pointerMove', 1, 146, 300);
  fireEvent.keyDown(window, { key: 'Escape' });
  expect(vi.mocked(steer).mock.calls.at(-1)!.slice(1)).toEqual([0, 0]);
  fireEvent.keyDown(window, { key: 'Escape' });
  pass(3500);
  vi.mocked(steer).mockClear();
  touch('pointerMove', 1, 180, 300);
  expect(steer).not.toHaveBeenCalled();
  touch('pointerUp', 1, 180, 300);
  touch('pointerDown', 1, 100, 300);
  touch('pointerMove', 1, 100, 254);
  expect(vi.mocked(steer).mock.calls.at(-1)!.slice(1)).toEqual([0, -1]);
});
