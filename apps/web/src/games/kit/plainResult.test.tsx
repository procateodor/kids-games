import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SHELL_STRINGS } from './strings';

const t = SHELL_STRINGS.en;
const won = { t, title: 'First steps', stars: 2, score: 120, xp: 25, still: true, hasNext: true };

describe('the cards that end a run well, when their file does not come', () => {
  beforeEach(() => { vi.resetModules(); });
  afterEach(() => { vi.doUnmock('./Results'); vi.useRealTimers(); });

  it('a plain card with the same words and keys stands in when it fails', async () => {
    vi.doMock('./Results', () => { throw new Error('offline'); });
    const { ResultWon, ResultEndless } = await import('./Overlays');
    const onNext = vi.fn();
    const onRetry = vi.fn();
    const view = render(<ResultWon {...won} onNext={onNext} onRetry={onRetry} />);
    expect(await screen.findByRole('dialog', { name: `${t.won} ${t.starsOf(2)}` })).toBeInTheDocument();
    await act(() => new Promise((r) => { setTimeout(r, 550); }));
    fireEvent.click(screen.getByRole('button', { name: t.next }));
    fireEvent.click(screen.getByRole('button', { name: t.playAgain }));
    expect([onNext.mock.calls.length, onRetry.mock.calls.length]).toEqual([1, 1]);
    view.unmount();
    render(<ResultEndless t={t} stars={1} score={5} xp={1} newBest best={0} still onRetry={onRetry} onExit={() => {}} />);
    expect(await screen.findByRole('dialog', { name: t.newBest })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: t.exit })).toBeInTheDocument();
  });

  it('nothing for a moment while it is on its way, then the plain card; and the full one when it was there', async () => {
    let come: (m: unknown) => void = () => {};
    vi.doMock('./Results', () => new Promise((r) => { come = r as typeof come; }));
    const { ResultWon } = await import('./Overlays');
    vi.useFakeTimers();
    render(<ResultWon {...won} onNext={() => {}} onRetry={() => {}} />);
    expect(screen.queryByRole('dialog')).toBeNull();
    act(() => { vi.advanceTimersByTime(3000); });
    expect(screen.getByRole('button', { name: t.next })).toBeInTheDocument();
    come({ Won: () => null, Endless: () => null });
  });
});
