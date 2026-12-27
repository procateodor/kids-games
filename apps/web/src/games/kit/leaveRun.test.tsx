import { StrictMode } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { PauseMenu } from './Overlays';
import { endlessRun } from './help';
import { newClock, resultAfter, useGameLoop } from './run';
import { SHELL_STRINGS } from './strings';
import { LEX } from '../words/dev/testing';

const run = (o: { mode?: string; status?: string; score?: number } = {}) =>
  ({ ...newClock(), s: { status: o.status ?? 'playing', score: o.score ?? 420, cfg: { mode: o.mode ?? 'endless' } } });

function Board({ r, ended }: { r: ReturnType<typeof run>; ended(): void }) {
  useGameLoop({ outcome: () => null as never, clock: () => r, running: () => false, stepMs: () => 16, step: () => {}, ended, draw: () => {} });
  return null;
}

describe('an endless run left before its end', () => {
  it('is ended where it is, so its score and its record are kept', () => {
    const ended = vi.fn();
    render(<Board r={run()} ended={ended} />);
    endlessRun.keep();
    expect(ended).toHaveBeenCalledTimes(1);
  });

  it('also when the browser’s own way back takes the child away, and not after that', () => {
    const ended = vi.fn();
    const { unmount } = render(<Board r={run()} ended={ended} />);
    unmount();
    expect(ended).toHaveBeenCalledTimes(1);
    endlessRun.keep();
    expect(ended).toHaveBeenCalledTimes(1);
  });

  it.each([['a level', { mode: 'adventure' }], ['a run without a point', { score: 0 }], ['a run that is over', { status: 'lost' }]])('%s is left as it was', (_, o) => {
    const ended = vi.fn();
    const { unmount } = render(<StrictMode><Board r={run(o)} ended={ended} /></StrictMode>);
    endlessRun.keep();
    unmount();
    expect(ended).not.toHaveBeenCalled();
  });

  it('is told of once: its page still on its way, it has nothing more to keep (put aside then, it was counted again at the next start)', () => {
    const r: ReturnType<typeof run> & { done?: boolean } = run();
    const ended = vi.fn(() => { r.done = true; });
    const outcome = { score: 420 } as never;
    const Left = () => { useGameLoop({ outcome: () => outcome, clock: () => r, running: () => false, stepMs: () => 16, step: () => {}, ended, draw: () => {} }); return null; };
    render(<Left />);
    expect(endlessRun.outcome()).toBe(outcome);
    endlessRun.keep();
    expect([endlessRun.outcome(), endlessRun.score()]).toEqual([null, 0]);
    endlessRun.keep();
    expect(ended).toHaveBeenCalledTimes(1);
  });

  it('has nobody to show its result to: nothing is left waiting, nor of a run that had just ended', () => {
    vi.useFakeTimers();
    const show = vi.fn();
    const left = render(<Board r={run()} ended={() => resultAfter(false, show)} />);
    left.unmount();
    const over = render(<Board r={run({ status: 'won' })} ended={() => {}} />);
    resultAfter(true, show);
    over.unmount();
    expect(vi.getTimerCount()).toBe(0);
    fireEvent.keyDown(window, { key: 'Enter' });
    vi.advanceTimersByTime(3000);
    expect(show).not.toHaveBeenCalled();
    // (the next game's own comes as ever)
    resultAfter(false, show);
    vi.advanceTimersByTime(3000);
    expect(show).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });

  it('and when it is begun again from the pause menu', () => {
    const order: string[] = [];
    render(<><Board r={run()} ended={() => order.push('kept')} /><PauseMenu t={SHELL_STRINGS.ro} onResume={() => {}} onRestart={() => order.push('again')} onExit={() => {}} /></>);
    fireEvent.click(screen.getByRole('button', { name: 'De la capăt' }));
    expect(order).toEqual(['kept', 'again']);
  });
});

/** What the loop reads of a run (`cfg.mode`, `status`, `score`) stands under those names in every endless game. */
const configs = import.meta.glob<{ configForEndless?: (d: string, ...rest: (number | string)[]) => unknown }>('../*/engine/config.ts');
const games = import.meta.glob<{ createGame(cfg: unknown, ...rest: unknown[]): { status: string; score?: number; cfg: { mode: string } } }>('../*/engine/game.ts');
it.each(Object.keys(configs))('%s: a run left can be told from its state', async (path) => {
  const { configForEndless } = await configs[path]!();
  if (!configForEndless) return;
  const { createGame } = await games[path.replace('config.ts', 'game.ts')]!();
  // (the words' game is made with a language and its list)
  const s = path.includes('/words/') ? createGame(configForEndless('calm', 'ro', 7), LEX.ro) : createGame(configForEndless('calm', 7));
  expect([s.cfg.mode, s.status, s.score]).toEqual(['endless', 'playing', 0]);
});
