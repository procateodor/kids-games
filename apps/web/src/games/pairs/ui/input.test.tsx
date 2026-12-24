import { act, render, screen } from '@testing-library/react';
import { PairsGame } from './PairsGame';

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
  render(<PairsGame mode="adventure" levelId="u1-1" locale="en" onExit={() => {}} onFinish={() => {}} seed={3} />);
  push(A); // START has the focus
  pass(6000);
};
const paused = () => screen.queryByRole('dialog', { name: 'Paused' }) !== null;

test('a gamepad: the cross shows the cursor and moves it, A turns the card under it; start pauses and goes on', () => {
  start();
  expect(document.querySelector('[data-frame="cursor"]')).toBeNull();
  const at = () => document.querySelector('[data-frame="cursor"]')?.closest<HTMLElement>('[data-slot]')?.dataset.slot;
  push(RIGHT);
  expect(at()).toBe('0');
  push(RIGHT);
  expect(at()).toBe('2'); // (upright, the cards are numbered down the columns: two and two)
  push(LEFT);
  expect(at()).toBe('0');
  const card = document.querySelector('[data-slot="0"]')!;
  expect(card).toHaveFocus();
  const before = card.getAttribute('aria-label');
  push(A);
  expect(card.getAttribute('aria-label')).not.toBe(before);
  push(B, UP, DOWN); // nothing breaks
  push(START);
  expect(paused()).toBe(true);
  push(START);
  expect(paused()).toBe(false);
});

test('after the pause, Continue and Start again leave the focus on the table, not on nothing', () => {
  start();
  const press = (name: string) => { const key = screen.getByRole('button', { name }); act(() => { key.focus(); key.click(); }); pass(100); };
  const table = () => document.querySelector('[data-slot="0"]')!;
  for (const name of ['Resume', 'Restart']) {
    push(START);
    expect(paused()).toBe(true);
    press(name);
    expect(paused()).toBe(false);
    expect(document.body, name).not.toHaveFocus();
    expect(document.activeElement!.contains(table()), name).toBe(true);
    pass(4000);
  }
});
