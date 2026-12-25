import type { KeyboardEvent } from 'react';
import { act, render, screen } from '@testing-library/react';
import { loadPanels, usePad, type Pad, type PadUse } from './gamepad';
import { ResultLost } from './Overlays';
import { SHELL_STRINGS } from './strings';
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

// (fetched with the first controller; here it is there from the start, so a press is answered in its own frame)
beforeAll(async () => { await loadPanels(); });

describe('usePad', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
    pad = null;
    phase = 'playing';
    delete document.documentElement.dataset.focusRing;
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

  test('a key held on the way in is not a press in the game: it counts once it was let go', () => {
    down([A]);
    render(<Game />);
    frames(4);
    expect(use.press).not.toHaveBeenCalled();
    down();
    frames();
    down([A]);
    frames();
    expect(use.press.mock.calls).toEqual([['a', 'playing']]);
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

  test('on the start panel Start starts, B leaves, and the play is told of neither; on a result B does nothing', () => {
    const start = vi.fn();
    const leave = vi.fn();
    function Intro() {
      usePad(use);
      return <div data-game="x"><div role="dialog" tabIndex={-1}><button type="button" className="face-primary" onClick={start}>Start</button><button type="button" onClick={leave}>Leave</button></div></div>;
    }
    phase = 'intro';
    down();
    render(<Intro />);
    down([START]);
    frames();
    expect(start).toHaveBeenCalledTimes(1);
    down([B]);
    frames();
    expect(leave).toHaveBeenCalledTimes(1);
    phase = 'over';
    down();
    frames();
    down([B]);
    frames();
    expect(leave).toHaveBeenCalledTimes(1);
    expect(use.press).not.toHaveBeenCalled();
    expect(use.resume).not.toHaveBeenCalled();
  });

  test('a window of the app over the start panel: Start presses the key at its foot, B is Escape, and the game stays', () => {
    const done = vi.fn();
    const leave = vi.fn();
    const keys: string[] = [];
    function Camp() {
      usePad(use);
      return (
        <>
          <div data-game="x"><div role="dialog"><button type="button" onClick={leave}>Leave</button></div></div>
          <div role="dialog" tabIndex={-1} data-slot="dialog-content" {...{ onKeyDown: (e: KeyboardEvent) => keys.push(e.key) }}>
            <button type="button" className="face-primary">Buy</button>
            <div data-slot="dialog-footer"><button type="button" className="face-primary" onClick={done}>Done</button></div>
          </div>
        </>
      );
    }
    phase = 'intro';
    down();
    render(<Camp />);
    screen.getByText('Buy').focus();
    down([START]);
    frames();
    expect(done).toHaveBeenCalledTimes(1);
    down([B]);
    frames();
    expect(keys).toEqual(['Escape']);
    expect(leave).not.toHaveBeenCalled();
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

  test('a controller that goes away in the middle of a run played with it pauses the run; one that only lay there does not (D-243)', () => {
    const gone = () => { const had = pad; pad = null; window.dispatchEvent(new Event('gamepaddisconnected')); pad = had; };
    down();
    render(<Game />);
    frames();
    gone();
    expect(use.pause).not.toHaveBeenCalled();
    window.dispatchEvent(new Event('gamepadconnected'));
    down([A]); frames(); down(); frames();
    window.dispatchEvent(new Event('pointerdown'));
    gone();
    expect(use.pause).not.toHaveBeenCalled();
    window.dispatchEvent(new Event('gamepadconnected'));
    down([A]); frames(); down(); frames();
    phase = 'paused';
    gone();
    expect(use.pause).not.toHaveBeenCalled();
    window.dispatchEvent(new Event('gamepadconnected'));
    phase = 'playing';
    frames();
    gone();
    expect(use.pause).toHaveBeenCalledTimes(1);
  });

  test('of two controllers, losing the one the run is played with pauses it; losing the other does not (D-243)', () => {
    const idle = (): Fake => ({ connected: true, axes: [0, 0], buttons: Array.from({ length: 16 }, () => ({ pressed: false, value: 0 })) });
    const pads: Array<(Fake & { index: number }) | null> = [];
    const use2 = (n: number) => { down([A]); pads[n] = { ...pad!, index: n }; frames(); pads[n] = { ...idle(), index: n }; frames(); };
    const lose = (n: number) => { const gamepad = pads[n]!; pads[n] = null; act(() => { window.dispatchEvent(Object.assign(new Event('gamepaddisconnected'), { gamepad })); }); };
    const join = (n: number) => { pads[n] = { ...idle(), index: n }; window.dispatchEvent(new Event('gamepadconnected')); };
    Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => pads });
    join(0); join(1);
    render(<Game />);
    frames();
    use2(1);
    lose(0);
    expect(use.pause).not.toHaveBeenCalled();
    join(0);
    lose(1);
    expect(use.pause).toHaveBeenCalledTimes(1);
    // the other takes over
    use2(0);
    expect(use.press).toHaveBeenCalledTimes(2);
    join(1);
    lose(1);
    expect(use.pause).toHaveBeenCalledTimes(1);
  });

  test('on a panel the directions go from key to key and A presses the one with the focus', () => {
    phase = 'paused';
    const pressed = vi.fn();
    down();
    render(<><Game /><div role="dialog"><button onClick={() => pressed('on')}>Continue</button><button disabled>No</button><button onClick={() => pressed('out')}>Leave</button></div></>);
    const push = (keys: number[], axes = [0, 0]) => { down(keys, axes); frames(); down(); frames(); };
    push([], [0, 1]); // nothing has the focus yet: the first key takes it
    expect(screen.getByText('Continue')).toHaveFocus();
    push([], [0, 1]);
    expect(screen.getByText('Leave')).toHaveFocus();
    push([A]);
    expect(pressed.mock.calls).toEqual([['out']]);
    push([LEFT]);
    push([LEFT]); // round and round
    expect(screen.getByText('Leave')).toHaveFocus();
    expect(use.press).not.toHaveBeenCalled();
  });

  test('a push on a panel lights the focus ring, and A or start puts it out again', () => {
    phase = 'paused';
    const ring = () => document.documentElement.dataset.focusRing;
    down();
    render(<><Game /><div role="dialog"><button>Continue</button><button>Leave</button></div></>);
    const push = (keys: number[], axes = [0, 0]) => { down(keys, axes); frames(); down(); frames(); };
    expect(ring()).toBeUndefined();
    push([], [0, 1]);
    expect(ring()).toBe('pad');
    push([A]);
    expect(ring()).toBeUndefined();
    push([LEFT]);
    expect(ring()).toBe('pad');
    push([START]);
    expect(ring()).toBeUndefined();
    // one that Tab lit stays
    document.documentElement.dataset.focusRing = '';
    push([LEFT]);
    push([A]);
    expect(ring()).toBe('');
  });

  test('a stick that trembles at the edge pushes once; let go and pushed again, it pushes again', () => {
    down();
    render(<Game />);
    for (const x of [0.6, 0.5, 0.6, 0.5, 0.6]) { down([], [x, 0]); frames(); }
    expect(use.press).toHaveBeenCalledTimes(1);
    down([], [0.3, 0]); frames();
    down([], [0.6, 0]); frames();
    expect(use.press).toHaveBeenCalledTimes(2);
  });

  test('an idle pad does not hide the one that is played with', () => {
    down();
    const idle = pad!;
    Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [idle, pad] });
    render(<Game />);
    down([A]);
    frames();
    expect(use.press).toHaveBeenCalledWith('a', 'playing');
  });

  test('A pressed on and on through the end of a run does not press the result, and a press made for it does', () => {
    const retry = vi.fn();
    const t = SHELL_STRINGS.ro;
    const Run = ({ over }: { over: boolean }) => (
      <><Game />{over && <ResultLost t={t} title="Primul zbor" heading="Buf!" icon={null} hint="Atinge rar." score={0} goal={null} still onRetry={retry} onExit={() => {}} />}</>
    );
    const push = () => { down([A]); frames(6); down(); frames(12); }; // about 300 ms apart
    down();
    const { rerender } = render(<Run over={false} />);
    push(); push();
    expect(use.press).toHaveBeenCalledTimes(2);
    phase = 'over';
    rerender(<Run over />);
    expect(screen.getByRole('button', { name: t.retry })).toHaveFocus();
    push(); push(); push();
    expect(retry).not.toHaveBeenCalled();
    frames(60);
    push();
    expect(retry).toHaveBeenCalledTimes(1);
  });
});
