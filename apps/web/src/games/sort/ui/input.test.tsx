import { act, fireEvent, render, screen } from '@testing-library/react';
import { SortGame } from './SortGame';

// jsdom has no 2D canvas: the board stays blank and the rest of the game still works
beforeAll(() => {
  HTMLCanvasElement.prototype.getContext = (() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;
  // the board's box, so the baskets are laid out
  Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, get() { return 800; } });
  Object.defineProperty(HTMLElement.prototype, 'clientHeight', { configurable: true, get() { return 600; } });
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
  render(<SortGame mode="adventure" levelId="u1-1" locale="en" onExit={() => {}} onFinish={() => {}} seed={3} />);
  push(A); // START has the focus
  pass(3500);
};
const paused = () => screen.queryByRole('dialog', { name: 'Paused' }) !== null;

const baskets = () => [...document.querySelectorAll<HTMLElement>('[data-basket]')];

test('a gamepad: the cross picks a basket, A lifts and puts down, B puts a lifted run back or takes the last move back; start pauses', () => {
  start();
  push(A);
  expect(baskets()[0]).toHaveAttribute('aria-pressed', 'true');
  push(B);
  expect(baskets()[0]).toHaveAttribute('aria-pressed', 'false');
  const was = baskets().map((b) => b.getAttribute('aria-label'));
  push(A, RIGHT, RIGHT, RIGHT, LEFT, RIGHT, A); // basket 1 onto the empty basket 4
  expect(baskets()[3]).toHaveFocus();
  expect(baskets().map((b) => b.getAttribute('aria-label'))).not.toEqual(was);
  push(B);
  expect(baskets().map((b) => b.getAttribute('aria-label'))).toEqual(was);
  push(UP, DOWN, START);
  expect(paused()).toBe(true);
});

test('„start again” waits for the click, where „Cine se joacă?” can come before it; the other keys act as the finger comes down', () => {
  start();
  push(A);
  const key = (name: RegExp) => screen.getByRole('button', { name });
  const lifted = () => document.querySelector('[data-basket][aria-pressed="true"]') !== null;
  // (as platform/storage/follow.ts, after a while away)
  const asks = vi.fn((e: Event) => { if ((e.target as Element).closest('[data-again]')) { e.preventDefault(); e.stopImmediatePropagation(); } });
  const press = (el: HTMLElement) => { fireEvent.pointerDown(el, { button: 0 }); fireEvent.pointerUp(el); fireEvent.click(el, { detail: 1 }); pass(100); };
  expect(lifted()).toBe(true);
  window.addEventListener('click', asks, true);
  press(key(/^Start the level again/));
  window.removeEventListener('click', asks, true);
  expect(asks).toHaveBeenCalledTimes(1);
  expect(lifted(), 'asked, nothing was begun again').toBe(true);
  press(key(/^Start the level again/));
  expect(lifted(), 'begun again').toBe(false);
  expect([...document.querySelectorAll('[data-tools] button')].map((el) => el.hasAttribute('data-again'))).toEqual([false, false, true]);
});
