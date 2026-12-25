import { act, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { useGamificationStore } from '@/platform/gamification';
import { DuoCard } from './DuoCard';

const GAME = { id: 'sarpele', slug: 'sarpele' };
const show = (game?: typeof GAME) => render(<MemoryRouter><DuoCard game={game} locale="ro" still={false} /></MemoryRouter>);

describe('the way to „În doi” on a new device', () => {
  const before = useGamificationStore.getState().data;
  beforeEach(() => { act(() => useGamificationStore.setState({ data: before })); });

  it('is on the hub from the first visit, quietly: no play sign beside the one thing to press', () => {
    show();
    expect(screen.getByRole('link', { name: /În doi/ })).toHaveAttribute('href', '/jocuri/in-doi/');
    expect(document.querySelector('[data-duo-card] .pressable')).toBeNull();
  });

  it('is not on a game’s page before the first run, and is there with its play sign after it', () => {
    show(GAME);
    expect(screen.queryByRole('link')).toBeNull();
    act(() => useGamificationStore.setState({ data: { ...before, stats: { ...before.stats, runs: 1 } } }));
    expect(screen.getByRole('link', { name: /În doi/ })).toBeInTheDocument();
    expect(document.querySelector('[data-duo-card] .pressable')).not.toBeNull();
  });
});
