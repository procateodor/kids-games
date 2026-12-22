import { fireEvent, render, screen, within } from '@testing-library/react';
import { HighwayGame } from './HighwayGame';

// jsdom has no 2D canvas: the road stays blank and the rest of the game still works
beforeAll(() => {
  HTMLCanvasElement.prototype.getContext = (() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;
});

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

describe('the Highway\'s keys over the road (D-195)', () => {
  let restore = () => {};
  afterEach(() => { restore(); restore = () => {}; vi.useRealTimers(); });
  const play = (levelId: string) => {
    vi.useFakeTimers();
    const view = render(<HighwayGame mode="adventure" levelId={levelId} locale="ro" onExit={() => {}} onFinish={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    return view.container;
  };

  test('a phone held upright, three lanes: the two keys lie over the board\'s corners, named and pressed as ever', () => {
    restore = touchScreen(390, 390, 674);
    const c = play('u1-1');
    expect(placement(c)).toBe('over');
    const pad = c.querySelector<HTMLElement>('[data-touch-pad]')!;
    expect(pad).toHaveAttribute('role', 'group');
    expect(pad).toHaveAttribute('data-over', 'rest');
    expect(within(pad).getAllByRole('button').map((b) => b.getAttribute('aria-label'))).toEqual(['O bandă la stânga', 'O bandă la dreapta']);
    fireEvent.pointerDown(screen.getByRole('button', { name: 'O bandă la dreapta' }));
    expect(pad).toHaveAttribute('data-over', 'used');
  });

  test('the same phone, five lanes: the road fills the width, so the keys stay under the board', () => {
    restore = touchScreen(390, 390, 674);
    const c = play('u3-1');
    expect(placement(c)).toBe('split');
    expect(c.querySelector('[data-touch-pad]')).not.toHaveAttribute('data-over');
  });

  test('a screen held sideways: nothing to gain, the keys stay beside the board', () => {
    restore = touchScreen(844, 844, 330, true);
    expect(placement(play('u1-1'))).toBe('split');
  });

  test('a mouse and a keyboard: no keys at all', () => {
    expect(placement(play('u1-1'))).toBeNull();
  });
});
