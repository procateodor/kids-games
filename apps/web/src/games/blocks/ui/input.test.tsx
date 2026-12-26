import { act, fireEvent, render, screen } from '@testing-library/react';
import { GameSound } from '../../kit/sound';
import { BlocksRenderer } from '../render/renderer';
import { BlocksGame } from './BlocksGame';

// jsdom has no 2D canvas: the board stays blank and the rest of the game still works
beforeAll(() => {
  HTMLCanvasElement.prototype.getContext = (() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;
});

/** Time goes by in short steps, so that what each one changes on the screen is there for the next. */
const pass = (ms: number) => { for (let i = 0; i < ms; i += 50) act(() => { vi.advanceTimersByTime(50); }); };

/** A pad plugged in: `push` presses a key of the standard layout and lets it go. */
let keys: number[] = [];
const push = (...ks: number[]) => { for (const k of ks) { keys = [k]; pass(100); keys = []; pass(100); } };
const [A, B, START, UP, DOWN, LEFT, RIGHT] = [0, 1, 9, 12, 13, 14, 15];

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
  keys = [];
  const pad = { connected: true, axes: [0, 0], get buttons() { return Array.from({ length: 16 }, (_, i) => ({ pressed: keys.includes(i), value: keys.includes(i) ? 1 : 0 })); } };
  Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [pad] });
});
afterEach(() => { Reflect.deleteProperty(navigator, 'getGamepads'); vi.useRealTimers(); });

const start = () => {
  render(<BlocksGame mode="adventure" levelId="u1-1" locale="en" onExit={() => {}} onFinish={() => {}} seed={3} />);
  push(A); // START has the focus
  pass(3500);
};
const paused = () => screen.queryByRole('dialog', { name: 'Paused' }) !== null;

const said = () => document.querySelector('p.sr-only[aria-live="polite"][aria-atomic]')?.textContent ?? '';
const place = () => { const m = /Row (\d+), column (\d+)/.exec(said()); return m ? [Number(m[1]), Number(m[2])] : null; };

test('a gamepad: A takes a patch, the cross moves it, B takes the next, A plants it; start pauses', () => {
  start();
  push(A);
  expect(said()).toMatch(/^In hand: /);
  const [row, col] = place()!;
  push(LEFT);
  expect(place()).toEqual([row, col! - 1]);
  push(UP);
  expect(place()).toEqual([row! - 1, col! - 1]);
  push(DOWN, RIGHT);
  expect(place()).toEqual([row, col]);
  push(B);
  expect(said()).toMatch(/^In hand: /);
  push(A);
  expect(said()).toMatch(/lanted/);
  push(START);
  expect(paused()).toBe(true);
});

test('the garden touched with nothing in hand chuckles; with a patch in hand the touch is the patch\u2019s', () => {
  const pet = vi.spyOn(BlocksRenderer.prototype, 'pet').mockReturnValue(true);
  const chuckle = vi.spyOn(GameSound.prototype, 'chuckle').mockImplementation(() => {});
  const none = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = (() => new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true })) as unknown as typeof none;
  start();
  const touch = () => fireEvent.pointerDown(document.querySelector('[data-board-box]')!, { pointerId: 1, button: 0, pointerType: 'touch', clientX: -500, clientY: -500 });
  touch();
  expect([pet.mock.calls.length, chuckle.mock.calls.length]).toEqual([1, 1]);
  push(A);
  expect(said()).toMatch(/^In hand: /);
  touch();
  expect([pet.mock.calls.length, chuckle.mock.calls.length]).toEqual([1, 1]);
  pet.mockRestore(); chuckle.mockRestore();
  HTMLCanvasElement.prototype.getContext = none;
});
