import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeAll, beforeEach, afterEach, describe, expect, test, vi } from 'vitest';
import { BlocksGame } from '../blocks/ui/BlocksGame';
import { BricksGame } from '../bricks/ui/BricksGame';
import { SnakeGame } from '../snake/ui/SnakeGame';
import { SortGame } from '../sort/ui/SortGame';
import { StackGame } from '../stack/ui/StackGame';

beforeAll(() => {
  HTMLCanvasElement.prototype.getContext = (() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;
});
beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

/** A key as a browser sends it: to what has the focus, and pressing it when that is a button and nobody took the key. */
const press = (key: string, repeat = false) => {
  const at = document.activeElement ?? document.body;
  if (fireEvent.keyDown(at, { key, repeat }) && at instanceof HTMLButtonElement && (key === ' ' || key === 'Enter')) fireEvent.click(at);
};
const wait = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });
const paused = () => screen.queryByRole('dialog', { name: 'Pauză' }) !== null;
const props = { mode: 'adventure' as const, levelId: 'u1-1', locale: 'ro' as const, onExit: () => {}, onFinish: () => {} };

describe('the keys that pause (D-210)', () => {
  test.each([['Wall', BricksGame], ['Tower', StackGame], ['Baskets', SortGame], ['Patches', BlocksGame]])('%s: after a pause the first Space plays, it does not pause again; P does', (_, Game) => {
    render(<Game {...props} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    wait(3500);
    press('Escape');
    expect(paused()).toBe(true);
    wait(100);
    fireEvent.click(screen.getByRole('button', { name: 'Continuă' }));
    wait(3500);
    press(' ');
    expect(paused()).toBe(false);
    press('p');
    expect(paused()).toBe(true);
  });

  test.each([['Snake', SnakeGame], ['Wall', BricksGame], ['Baskets', SortGame], ['Patches', BlocksGame]])('%s: a key kept down pauses once', (_, Game) => {
    render(<Game {...props} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    wait(3500);
    press('Escape');
    for (let i = 0; i < 5; i++) { press('Escape', true); expect(paused()).toBe(true); }
    wait(100);
    press('Enter'); // „Continuă” has the focus
    expect(paused()).toBe(false);
    wait(100);
    for (let i = 0; i < 5; i++) { press('Enter', true); expect(paused()).toBe(false); }
  });
});
