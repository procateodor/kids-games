import { act, render, screen } from '@testing-library/react';
import { useState, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DuelTurn, turnWatch, type Duel } from './duel';
import { Hud } from './Hud';
import { IntroButtons, IntroFrame, KeysHint, PauseMenu, ResultEndless } from './Overlays';
import { newClock, useGameLoop } from './run';
import { SHELL_STRINGS } from './strings';

const t = SHELL_STRINGS.ro;
const noop = () => {};
const ready = vi.fn();
/** A turn of „În doi” round some of the shared parts, with the place where the hand-over says how the game is steered. */
function Turn({ children }: { children: ReactNode }) {
  const [how, setHow] = useState<Element | null>(null);
  const duel: Duel = { ready, how, bar: <b>rândul lui Țup</b> };
  return <><DuelTurn.Provider value={duel}>{children}</DuelTurn.Provider><div data-testid="how" ref={setHow} /></>;
}

describe('a turn of „În doi” in a game that knows nothing of it (kit/duel.ts)', () => {
  beforeEach(() => ready.mockClear());

  it('the start panel leaves its place: its start key goes to the hand-over, with how the game is steered', () => {
    const start = vi.fn();
    render(<Turn><IntroFrame labelledBy="x" foot={<IntroButtons t={t} onStart={start} onExit={noop} />}><h2 id="x">Șarpele</h2><KeysHint coarse touch="Trage cu degetul" keys="Săgețile" caps={[]} /></IntroFrame></Turn>);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.queryByRole('button', { name: t.start })).toBeNull();
    // (the bar and the keys are not seen before the hand-over has come up over them)
    expect(document.querySelector('[data-cover]')).toHaveClass('fixed', 'inset-0', 'bg-background');
    expect(screen.getByTestId('how')).toHaveTextContent('Trage cu degetul');
    expect(start).not.toHaveBeenCalled();
    act(() => { (ready.mock.lastCall![0] as () => void)(); });
    expect(start).toHaveBeenCalledTimes(1);
  });

  it('the bar tells whose turn it is where a run without end tells the record', () => {
    const bar = <Hud t={t} title="Fără sfârșit · Clasic" progress={null} best={420} chips={[]} muted still canPause onPause={noop} onExit={noop} onToggleSound={noop} />;
    const { unmount } = render(<Turn>{bar}</Turn>);
    expect(screen.getByText('rândul lui Țup')).toBeInTheDocument();
    expect(screen.queryByText(/420/)).toBeNull();
    unmount();
    render(bar);
    expect(screen.getAllByText(/420/).length).toBeGreaterThan(0);
  });

  it('on the smallest phones on their side a message stands over the readings, never over whose turn it is', () => {
    const bar = <Hud t={t} title="Fără sfârșit" progress={null} chips={[{ id: 'score', value: 7 }]} muted still canPause onPause={noop} onExit={noop} onToggleSound={noop} extras={null} callout={<i data-callout="">Scut</i>} />;
    // (what makes way for it, by its words)
    const goes = () => [...document.querySelectorAll('[class*="[[data-callout]]/hud:invisible"]')].map((el) => el.textContent);
    const { unmount } = render(<Turn>{bar}</Turn>);
    expect(goes()).toEqual(['7']);
    unmount();
    render(bar);
    expect(goes()).toEqual([expect.stringContaining('Fără sfârșit')]);
  });

  it('a paused turn goes on or ends, with no second try, and no result comes up after it', () => {
    const { rerender } = render(<Turn><PauseMenu t={t} onResume={noop} onRestart={noop} onExit={noop} /></Turn>);
    expect(screen.getAllByRole('button').map((key) => key.textContent)).toEqual([t.resume, t.exit]);
    rerender(<Turn><ResultEndless t={t} stars={2} score={900} xp={20} newBest best={100} still onRetry={noop} onExit={noop} /></Turn>);
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('the look at the run after every step', () => {
  let frames: FrameRequestCallback[] = [];
  beforeEach(() => {
    frames = [];
    vi.stubGlobal('requestAnimationFrame', (f: FrameRequestCallback) => frames.push(f));
    vi.stubGlobal('cancelAnimationFrame', noop);
  });
  afterEach(() => { turnWatch.step = null; vi.unstubAllGlobals(); });

  it('may end the run, which the game then closes as its own', () => {
    const run = { ...newClock(), s: { status: 'playing', score: 0, cfg: { mode: 'endless' } } };
    const [step, ended] = [vi.fn(() => { run.s.score += 10; }), vi.fn()];
    function Board() {
      useGameLoop({ outcome: () => null as never, clock: () => run, running: () => run.s.status === 'playing', stepMs: () => 10, step, ended, draw: noop });
      return null;
    }
    render(<Board />);
    turnWatch.step = (s) => { if ((s as typeof run.s).score >= 30) s.status = 'won'; };
    for (let now = 0; now < 200; now += 16) act(() => { frames.splice(0).forEach((f) => f(now)); });
    expect(run.s).toMatchObject({ status: 'won', score: 30 });
    expect(step).toHaveBeenCalledTimes(3);
    expect(ended).toHaveBeenCalledTimes(1);
  });
});
