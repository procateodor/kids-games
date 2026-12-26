import { act, cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useGamificationStore } from '@/platform/gamification';
import { DuoCard } from './DuoCard';
import { DuoGames } from './DuoGames';
import { TURNS } from './turns';

const GAME = { id: 'sarpele', slug: 'sarpele' };
const show = (game?: typeof GAME) => render(<MemoryRouter><DuoCard game={game} locale="ro" still={false} /></MemoryRouter>);

const tablet = () => {
  vi.stubGlobal('innerWidth', 1180);
  vi.stubGlobal('innerHeight', 820);
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: /coarse/.test(query), addEventListener() {}, removeEventListener() {} }));
};
afterEach(() => { vi.unstubAllGlobals(); });

describe('two who can play at the same time', () => {
  it('the hub’s card says so on a tablet, and not on a phone', () => {
    vi.stubGlobal('innerWidth', 390);
    show();
    expect(screen.getByRole('link')).not.toHaveTextContent('deodată');
    cleanup();
    tablet();
    show();
    expect(screen.getByRole('link')).toHaveTextContent('amândoi deodată');
  });
  it('the list marks the games that can, by a sign and in words', () => {
    const theirs = Object.values(TURNS).filter((rule) => rule.both).length;
    expect(theirs).toBeGreaterThanOrEqual(4);
    tablet();
    render(<MemoryRouter><DuoGames /></MemoryRouter>);
    expect(document.querySelectorAll('[data-at-once]')).toHaveLength(theirs);
    expect(screen.getAllByRole('link', { name: /Amândoi deodată/ })).toHaveLength(theirs);
    cleanup();
    vi.stubGlobal('innerWidth', 390);
    render(<MemoryRouter><DuoGames /></MemoryRouter>);
    expect(document.querySelectorAll('[data-at-once]')).toHaveLength(0);
  });
});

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
