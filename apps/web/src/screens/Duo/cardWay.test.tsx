import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useGamificationStore } from '@/platform/gamification';
import { GAMES, type GameModule } from '@/games/registry';
import { Duo } from './Duo';
import { DuoCard } from './DuoCard';
import { DuoGames } from './DuoGames';
import { useDuo } from './store';
import { TURNS, ruleOf } from './turns';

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
    tablet();
    render(<MemoryRouter><DuoGames /></MemoryRouter>);
    const many = Object.values(TURNS).filter((rule) => rule.both).length;
    expect(many).toBeGreaterThanOrEqual(4);
    expect(document.querySelectorAll('[data-at-once]')).toHaveLength(many);
    expect(screen.getAllByRole('link', { name: /Amândoi deodată/ })).toHaveLength(many);
    cleanup();
    vi.stubGlobal('innerWidth', 390);
    render(<MemoryRouter><DuoGames /></MemoryRouter>);
    expect(document.querySelectorAll('[data-at-once]')).toHaveLength(0);
  });
});

describe('a card marked „Amândoi deodată”', () => {
  const module: GameModule = { Game: () => null, levels: [], units: [], layout: [], endless: { about: { ro: '', en: '' }, difficulties: [{ id: 'calm', name: { ro: 'Liniștit', en: 'Calm' }, about: { ro: '', en: '' } }] } };
  const page = (path: string) => render(
    <MemoryRouter initialEntries={[path]}><Routes>
      <Route path="/jocuri/in-doi" element={<DuoGames />} />
      <Route path="/joaca/sarpele/in-doi" element={<Duo game={GAMES[0]!} module={module} rule={ruleOf('sarpele')!} />} />
    </Routes></MemoryRouter>);
  const chosen = () => document.querySelector('[data-when][aria-checked="true"]')?.getAttribute('data-when');
  const pressSnake = () => fireEvent.click(screen.getByRole('link', { name: /^Șarpele/ }));
  beforeEach(() => { tablet(); useDuo.setState({ both: undefined, wide: undefined, tall: undefined }); });

  it('opens with both at once chosen, so the large key gives what the card said', () => {
    page('/jocuri/in-doi');
    pressSnake();
    expect(chosen()).toBe('side');
  });
  it('leaves two who have chosen turns to their turns, on the next visit too', async () => {
    page('/jocuri/in-doi');
    pressSnake();
    fireEvent.click(document.querySelector('[data-when="turns"]')!);
    expect(chosen()).toBe('turns');
    cleanup();
    await useDuo.persist.rehydrate();
    page('/jocuri/in-doi');
    pressSnake();
    expect(chosen()).toBe('turns');
  });
  it('from anywhere else it is turns, as before', () => {
    page('/joaca/sarpele/in-doi');
    expect(chosen()).toBe('turns');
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
