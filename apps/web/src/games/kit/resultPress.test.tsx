import { fireEvent, render, screen } from '@testing-library/react';
import { IntroButtons, IntroFrame, ResultLost } from './Overlays';
import { HeartsRow } from './HeartsRow';
import { HeartsLeft, LastHeart, NextHelp } from './help';
import { SHELL_STRINGS } from './strings';

const t = SHELL_STRINGS.ro;
const lost = (onRetry: () => void) => (
  <ResultLost t={t} title="Primul zbor" heading="Buf!" icon={null} hint="Atinge rar." score={0} goal={null} still onRetry={onRetry} onExit={() => {}} />
);

describe('a result does not take the presses meant for the game', () => {
  let now = 0;
  beforeEach(() => { now += 10_000; vi.spyOn(performance, 'now').mockImplementation(() => now); });
  afterEach(() => { vi.restoreAllMocks(); });
  const tap = (el: Element) => { fireEvent.pointerDown(el); fireEvent.click(el); };

  it('a child who goes on tapping: the panel stays until a tap of its own', () => {
    const onRetry = vi.fn();
    fireEvent.pointerDown(document.body);
    now += 200;
    render(lost(onRetry));
    const key = screen.getByRole('button', { name: t.retry });
    expect(key).toHaveFocus();
    expect(key).toBeEnabled();
    for (let i = 0; i < 3; i++) { now += 100; tap(key); }
    expect(onRetry).not.toHaveBeenCalled();
    now += 700;
    tap(key);
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("a controller's key, which the page hears of only as a click", () => {
    const onRetry = vi.fn();
    render(lost(onRetry));
    const key = screen.getByRole('button', { name: t.retry });
    now += 100;
    fireEvent.click(key);
    expect(onRetry).not.toHaveBeenCalled();
    now += 400;
    fireEvent.click(key);
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('a finger still steering, whose last press was seconds ago: the card had just come up under it (D-246)', () => {
    const onRetry = vi.fn();
    fireEvent.pointerDown(document.body);
    fireEvent.pointerUp(document.body);
    now += 4100;
    render(lost(onRetry));
    const key = screen.getByRole('button', { name: t.retry });
    now += 430;
    fireEvent.pointerDown(key);
    now += 90;
    fireEvent.pointerUp(key);
    fireEvent.click(key);
    expect(onRetry).not.toHaveBeenCalled();
    now += 400;
    tap(key);
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('a finger that held on over the card, let go and held again (D-246)', () => {
    const onRetry = vi.fn();
    fireEvent.pointerDown(document.body);
    now += 300;
    render(lost(onRetry));
    const key = screen.getByRole('button', { name: t.retry });
    // (a phone makes a click of the lifting, on what is under the finger by then: held for over a second it passed for one
    // that no press had come before)
    now += 900;
    fireEvent.pointerUp(document.body);
    now += 30;
    fireEvent.click(key);
    expect(onRetry).not.toHaveBeenCalled();
    now += 150;
    tap(key);
    expect(onRetry).not.toHaveBeenCalled();
    now += 700;
    tap(key);
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('the second half of a double tap on „Nivelul următor” does not start the next level', () => {
    const onStart = vi.fn();
    fireEvent.pointerDown(document.body);
    now += 60;
    render(<IntroFrame labelledBy="x" foot={<IntroButtons t={t} onStart={onStart} onExit={() => {}} />}><h2 id="x">2</h2></IntroFrame>);
    now += 120;
    tap(screen.getByRole('button', { name: t.start }));
    expect(onStart).not.toHaveBeenCalled();
    now += 900;
    tap(screen.getByRole('button', { name: t.start }));
    expect(onStart).toHaveBeenCalledTimes(1);
  });
});

describe('the hearts left after a level lost', () => {
  it('are shown and read out where a level costs one, and not where it costs none', () => {
    const { unmount } = render(<HeartsLeft.Provider value={<HeartsRow count={1} max={5} label={t.heartsLeft(1)} />}>{lost(() => {})}</HeartsLeft.Provider>);
    expect(screen.getByRole('img', { name: 'Ți-a rămas o inimă' }).children).toHaveLength(5);
    unmount();
    // the one just lost fades; after a loss that cost none nothing does (D-241)
    const drawn = (spent: boolean) => { const { container, unmount: away } = render(<HeartsRow count={3} max={5} label="" spent={spent} />); const n = container.querySelectorAll('svg').length; away(); return n; };
    expect([drawn(true), drawn(false)]).toEqual([6, 5]);
    render(lost(() => {}));
    expect(document.querySelector('[data-hearts]')).toBeNull();
  });

  it('with none left the key leads on: „Mai încearcă” opened the screen that says there are no hearts', () => {
    const { unmount } = render(<LastHeart.Provider value>{lost(() => {})}</LastHeart.Provider>);
    expect(screen.getByRole('button', { name: 'Mai departe' })).toHaveFocus();
    expect(screen.queryByRole('button', { name: 'Mai încearcă' })).toBeNull();
    unmount();
    render(lost(() => {}));
    expect(screen.getByRole('button', { name: 'Mai încearcă' })).toBeInTheDocument();
  });

  it('with none left it promises no help „data viitoare”, which cannot be now', () => {
    const helped = (last: boolean) => render(<NextHelp.Provider value={2}><LastHeart.Provider value={last}>{lost(() => {})}</LastHeart.Provider></NextHelp.Provider>);
    const { unmount } = helped(false);
    expect(screen.getByText(t.easier.next)).toBeInTheDocument();
    unmount();
    helped(true);
    expect(screen.queryByText(t.easier.next)).toBeNull();
  });
});
