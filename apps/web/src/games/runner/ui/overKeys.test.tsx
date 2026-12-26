import { fireEvent, render, screen, within } from '@testing-library/react';
import { RunnerGame } from './RunnerGame';

beforeEach(() => { localStorage.clear(); });

/** A touch screen of `vw` px across whose stage under the bar measures `w` × `h` (jsdom lays nothing out). */
function touchScreen(vw: number, w: number, h: number, sideways = false) {
  const real = window.matchMedia;
  window.matchMedia = ((q: string) => ({
    matches: q.includes('pointer: coarse') || (q.includes('min-width: 48rem') && vw >= 768) || (q.includes('orientation: landscape') && sideways),
    media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {},
  })) as unknown as typeof window.matchMedia;
  const cw = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(w);
  const ch = vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(h);
  return () => { window.matchMedia = real; cw.mockRestore(); ch.mockRestore(); };
}
const placement = (c: HTMLElement) => c.querySelector('[data-controls]')?.getAttribute('data-controls') ?? null;

describe('the Dash\'s keys over the path (D-195)', () => {
  let restore = () => {};
  afterEach(() => { restore(); restore = () => {}; vi.useRealTimers(); });
  const play = () => {
    vi.useFakeTimers();
    const view = render(<RunnerGame mode="adventure" levelId="u1-1" locale="ro" onExit={() => {}} onFinish={() => {}} />);
    // (the keys have their place under the start panel too, asleep: the board does not move as the run begins)
    expect(view.container.querySelector('[data-controls]')).toHaveAttribute('inert');
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    expect(view.container.querySelector('[data-controls]')).not.toHaveAttribute('inert');
    return view.container;
  };

  test('a tablet held upright: the four keys lie over the board\'s corners, two under each thumb', () => {
    restore = touchScreen(768, 768, 904);
    const c = play();
    expect(placement(c)).toBe('over');
    const pad = c.querySelector<HTMLElement>('[data-touch-pad]')!;
    expect(pad).toHaveAttribute('data-over', 'rest');
    expect(Array.from(pad.children).map((half) => within(half as HTMLElement).getAllByRole('button').length)).toEqual([2, 2]);
  });

  test('a phone held upright: the path fills the width, so the keys stay under the board', () => {
    restore = touchScreen(390, 390, 674);
    const c = play();
    expect(placement(c)).toBe('split');
    expect(c.querySelector('[data-touch-pad]')).not.toHaveAttribute('data-over');
  });

  test('a tablet held sideways: nothing to gain, the keys stay beside the board', () => {
    restore = touchScreen(1180, 1180, 700, true);
    expect(placement(play())).toBe('split');
  });
});
