import { act, fireEvent, render, screen } from '@testing-library/react';
import { createGame } from '../engine/game';
import type * as Engine from '../engine/game';
import { SnakeGame } from './SnakeGame';

// the field each run is made with is read from the engine's own maker
vi.mock('../engine/game', async (original) => {
  const real = await original<typeof Engine>();
  return { ...real, createGame: vi.fn(real.createGame) };
});

// jsdom has no 2D canvas: the board stays blank and the rest of the game still works
beforeAll(() => {
  HTMLCanvasElement.prototype.getContext = (() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;
});

/** A screen of `vw` px across (a touch screen unless `mouse`) whose stage under the bar measures `w` × `h` (jsdom lays nothing out). */
function screenOf(vw: number, w: number, h: number, o: { sideways?: boolean; mouse?: boolean } = {}) {
  const real = window.matchMedia;
  window.matchMedia = ((q: string) => ({
    matches: (q.includes('pointer: coarse') && !o.mouse) || (q.includes('min-width: 48rem') && vw >= 768) || (q.includes('orientation: landscape') && !!o.sideways),
    media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {},
  })) as unknown as typeof window.matchMedia;
  const cw = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(w);
  const ch = vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(h);
  return { height: (to: number) => ch.mockReturnValue(to), restore: () => { window.matchMedia = real; cw.mockRestore(); ch.mockRestore(); } };
}
/** The field of the run made last: columns × rows. */
const field = () => { const cfg = vi.mocked(createGame).mock.calls.at(-1)![0]; return [cfg.w, cfg.h]; };
const level = (id: string) => render(<SnakeGame mode="adventure" levelId={id} locale="ro" onExit={() => {}} onFinish={() => {}} />);

describe('Snake\'s field and the room its keys really take (D-195)', () => {
  let at = screenOf(0, 0, 0);
  beforeEach(() => { vi.mocked(createGame).mockClear(); });
  afterEach(() => { at.restore(); vi.useRealTimers(); });

  test('a tablet of 820 × 1180 held upright: one row of keys leaves 820 × 968, and the field stands upright', () => {
    at = screenOf(820, 820, 1060);
    level('u2-1');
    expect(field()).toEqual([14, 20]);
  });

  test('a tablet of 768 × 1024 held upright: turning would gain less than a tenth, so the field stays as it is drawn', () => {
    at = screenOf(768, 768, 904);
    level('u2-1');
    expect(field()).toEqual([20, 14]);
  });

  test('a small phone held upright, endless: the field stands upright', () => {
    at = screenOf(360, 360, 520);
    render(<SnakeGame mode="endless" difficulty="classic" locale="ro" onExit={() => {}} onFinish={() => {}} />);
    expect(field()).toEqual([16, 24]);
  });

  test('held sideways, and with a mouse on a wide window: as drawn', () => {
    at = screenOf(844, 844, 330, { sideways: true });
    level('u2-1');
    expect(field()).toEqual([20, 14]);
    at.restore();
    at = screenOf(1280, 1280, 600, { sideways: true, mouse: true });
    level('u1-1');
    expect(field()).toEqual([14, 10]);
  });

  test('with a mouse the whole stage is the board\'s: no keys are taken off it', () => {
    // a stage of 600 × 700 turns a field of 14 × 10 (cells a tenth larger); less a row of keys it would stay as drawn
    at = screenOf(1280, 600, 700, { mouse: true });
    level('u1-1');
    expect(field()).toEqual([10, 14]);
    at.restore();
    at = screenOf(1280, 600, 700);
    level('u1-1');
    expect(field()).toEqual([14, 10]);
  });

  test('the bar grows a line behind the start panel: the field is laid again for the stage as it is; after the start it stays', () => {
    vi.useFakeTimers();
    // a phone of 360 × 640: the stage is 520 px tall until the bar's progress takes a line of its own, then 470.5
    at = screenOf(360, 360, 520);
    level('u1-1');
    expect(field()).toEqual([10, 14]);
    const runs = vi.mocked(createGame).mock.calls.length;
    at.height(470);
    act(() => { window.dispatchEvent(new Event('resize')); });
    expect(field()).toEqual([14, 10]);
    expect(vi.mocked(createGame).mock.calls.length).toBe(runs + 1);
    // the same size again: nothing is made anew
    act(() => { window.dispatchEvent(new Event('resize')); });
    expect(vi.mocked(createGame).mock.calls.length).toBe(runs + 1);
    // once the snake has been sent off, a change of size leaves the field alone
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    at.height(520);
    act(() => { window.dispatchEvent(new Event('resize')); });
    expect(vi.mocked(createGame).mock.calls.length).toBe(runs + 1);
    expect(field()).toEqual([14, 10]);
  });

  test('the keys stay outside the board, in the kit\'s split placement', () => {
    vi.useFakeTimers();
    at = screenOf(820, 820, 1060);
    const { container } = level('u2-1');
    // (they have their row under the start panel too, asleep: the board does not move as the run begins)
    expect(container.querySelector('[data-controls]')).toHaveAttribute('inert');
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    expect(container.querySelector('[data-controls]')).not.toHaveAttribute('inert');
    expect(container.querySelector('[data-controls]')).toHaveAttribute('data-controls', 'split');
    expect(container.querySelector('[data-touch-pad]')).not.toHaveAttribute('data-over');
  });
});
