import { act, render, screen } from '@testing-library/react';
import { usePad, type Pad, type PadUse } from './gamepad';
import type { Phase } from './types';

type Fake = { connected: boolean; axes: number[]; buttons: Array<{ pressed: boolean; value: number }> };
let pad: Fake | null = null;
const down = (keys: number[] = [], axes = [0, 0]) => {
  pad = { connected: true, axes, buttons: Array.from({ length: 16 }, (_, i) => ({ pressed: keys.includes(i), value: keys.includes(i) ? 1 : 0 })) };
};
const frames = (n = 2) => act(() => { vi.advanceTimersByTime(n * 17); });
const [A, B, START, LEFT] = [0, 1, 9, 14];

let phase: Phase;
const use = { phase: () => phase, pause: vi.fn(), resume: vi.fn(), press: vi.fn(), hold: vi.fn<NonNullable<PadUse['hold']>>() };
const clicked = vi.fn();
function Game() {
  usePad(use);
  return <button type="button" onClick={clicked}>Go</button>;
}

describe('usePad', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
    pad = null;
    phase = 'playing';
    Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [pad] });
  });
  afterEach(() => { Reflect.deleteProperty(navigator, 'getGamepads'); vi.useRealTimers(); });

  test('nothing runs until a pad says it is there', () => {
    const raf = vi.spyOn(window, 'requestAnimationFrame');
    render(<Game />);
    expect(raf).not.toHaveBeenCalled();
    down([A]);
    window.dispatchEvent(new Event('gamepadconnected'));
    frames();
    expect(use.press).toHaveBeenCalledWith('a', 'playing');
    raf.mockRestore();
  });

  test('a key is told once each time it goes down, only while the board is live; start pauses and resumes', () => {
    down();
    render(<Game />);
    down([B]);
    frames(10);
    expect(use.press.mock.calls).toEqual([['b', 'playing']]);
    down([START]);
    frames();
    expect(use.pause).toHaveBeenCalledTimes(1);
    phase = 'paused';
    down([LEFT]);
    frames();
    expect(use.press).toHaveBeenCalledTimes(1);
    down([START]);
    frames();
    expect(use.resume).toHaveBeenCalledTimes(1);
  });

  test('on a panel A presses the key that has the focus', () => {
    phase = 'intro';
    down();
    render(<Game />);
    screen.getByRole('button').focus();
    down([A]);
    frames();
    expect(clicked).toHaveBeenCalledTimes(1);
    expect(use.press).not.toHaveBeenCalled();
  });

  test('what is held is told while the board is live, and null through a pause and once the pad is gone', () => {
    const seen: Array<number | null> = [];
    use.hold.mockImplementation((p: Pad | null) => { const v = p && p.x; if (seen.at(-1) !== v) seen.push(v); });
    down([], [-1, 0]);
    render(<Game />);
    frames();
    phase = 'paused';
    frames();
    phase = 'playing';
    frames();
    pad = null;
    window.dispatchEvent(new Event('gamepaddisconnected'));
    frames();
    expect(seen).toEqual([-1, null, -1, null]);
  });
});
