import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { useSettings } from '@/platform/settings/settingsStore';
import { useProgress } from '@/platform/progress/progressStore';
import { levelIndex } from '@/platform/catalog/catalog';
import { renderWithI18n } from '@/test/i18n';
import { changeLocale } from '@/platform/i18n/init';
import { Library } from './Library';
import { GameDetails } from './GameDetails';

const renderAt = async (path: string) => {
  const router = createMemoryRouter([
    { path: '/jocuri', element: <Library /> },
    { path: '/jocuri/:gameId', element: <GameDetails /> },
    { path: '/joaca/:gameId/:levelId', element: <p>play</p> },
  ], { initialEntries: [path] });
  await renderWithI18n(<RouterProvider router={router} />);
  return router;
};

describe('Library (D-102: cap, slab tiles)', () => {
  beforeEach(() => { useSettings.getState().set('classroomMode', false); useSettings.getState().set('classroomPromptSeen', true); });

  it('has one h1 on the cap, the count as a live line, and one tile per game with two focus stops', async () => {
    await renderAt('/jocuri');
    expect(screen.getAllByRole('heading', { level: 1 }).map((h) => h.textContent)).toEqual(['Jocuri']);
    // the numbers are drawn by AnimatedNumber (D-117), so the line is read whole, as a screen reader does
    expect([...document.querySelectorAll('[aria-live]')].map((e) => e.textContent).some((x) => /^\d+ (de )?jocuri · \d+ (de )?niveluri$/.test(x ?? ''))).toBe(true);
    const tile = screen.getByTestId('game-card-drumul-lui-tup');
    expect(within(tile).getByRole('link', { name: 'Drumul lui Țup — detalii' }).getAttribute('href')).toBe('/jocuri/drumul-lui-tup/');
    expect(within(tile).getByRole('button', { name: 'Pornește Drumul lui Țup, nivelul 1' })).toBeTruthy();
    expect(within(tile).getByRole('progressbar').getAttribute('aria-valuemax')).toBe('15');
  });

  it('is the landing’s tile: the whole tile is its play action, with „Detalii” beside it, never inside it', async () => {
    await renderAt('/jocuri');
    const tile = screen.getByTestId('game-card-drumul-lui-tup');
    const play = within(tile).getByRole('button', { name: 'Pornește Drumul lui Țup, nivelul 1' });
    const details = within(tile).getByRole('link', { name: 'Drumul lui Țup — detalii' });
    expect(details.textContent).toBe('Detalii');
    // both are the tile's own children: the play action (laid over the whole tile) is empty, so nothing is nested in it
    expect(play.parentElement).toBe(tile);
    expect(details.parentElement).toBe(tile);
    expect(play.children).toHaveLength(0);
    expect(tile.querySelectorAll('a, button, input, [tabindex]')).toHaveLength(2);
    expect(play.getAttribute('data-testid')).toBe('quick-launch-drumul-lui-tup');
  });

  it('the tile’s play button launches its level at once', async () => {
    const router = await renderAt('/jocuri');
    fireEvent.click(screen.getByTestId('quick-launch-balanta-lui-martinel'));
    expect(router.state.location.pathname).toBe('/joaca/balanta-lui-martinel/bal-01');
  });

  it('an empty result shows the empty state with „Șterge filtrele”, which restores the games', async () => {
    const router = await renderAt('/jocuri?varsta=3-6&clasa=clasa-2');
    expect(screen.getByText('Niciun joc nu se potrivește cu filtrele alese.')).toBeTruthy();
    const clear = screen.getAllByRole('button', { name: 'Șterge filtrele' });
    fireEvent.click(clear[clear.length - 1]!);
    expect(router.state.location.search).toBe('');
    expect(screen.getByTestId('game-card-drumul-lui-tup')).toBeTruthy();
  });

  it('a game never played here wears „Nou”; one with every level solved wears a crown (named in words)', async () => {
    const lp = (id: string) => ({ levelId: id, gameId: levelIndex.find((l) => l.id === id)!.gameId, completions: 1, firstCompletedAt: '2020-01-01T00:00:00.000Z',
      lastPlayedAt: '2020-01-01T00:00:00.000Z', totals: { attempts: 1, retries: 0, hintsShown: 0, abandons: 0, durationMs: 1000 } });
    const nav = levelIndex.filter((l) => l.gameId === 'drumul-lui-tup').map((l) => l.id);
    useProgress.setState({ levels: Object.fromEntries([...nav, 'bal-01'].map((id) => [id, lp(id)])), history: [] });
    try {
      await renderAt('/jocuri');
      const tup = within(screen.getByTestId('game-card-drumul-lui-tup'));
      expect(tup.queryByText('Nou')).toBeNull();
      expect(tup.getByText('Toate nivelurile rezolvate')).toBeTruthy();
      expect(within(screen.getByTestId('game-card-balanta-lui-martinel')).queryByText('Nou')).toBeNull();
      expect(within(screen.getByTestId('game-card-balanta-lui-martinel')).queryByText('Toate nivelurile rezolvate')).toBeNull();
      expect(within(screen.getByTestId('game-card-cuvintele-ilincai')).getByText('Nou')).toBeTruthy();
    } finally {
      useProgress.setState({ levels: {}, history: [] });
    }
  });

  it('names the tab after the page (the static pages’ titles)', async () => {
    await renderAt('/jocuri');
    expect(document.title).toBe('Toate jocurile educative pentru copii de 3–10 ani | Poiana');
    await renderAt('/jocuri/pietrele-lui-tup');
    expect(document.title).toBe('Pietrele lui Țup: joc cu șiruri de numere | Poiana');
  });

  it('a language change renames the tab after the open page, not the app', async () => {
    await renderAt('/jocuri');
    try {
      await act(() => changeLocale('en'));
      await waitFor(() => expect(document.title).toBe('All educational games for children aged 3–10 | Poiana'));
      expect(document.documentElement.lang).toBe('en');
    } finally {
      await act(() => changeLocale('ro'));
    }
    await waitFor(() => expect(document.title).toBe('Toate jocurile educative pentru copii de 3–10 ani | Poiana'));
  });
});
