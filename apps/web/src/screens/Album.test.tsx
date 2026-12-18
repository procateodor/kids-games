import { cleanup, fireEvent, screen, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { games, levelIndex } from '@/platform/catalog/catalog';
import { useProgress } from '@/platform/progress/progressStore';
import { useSettings } from '@/platform/settings/settingsStore';
import { renderWithI18n } from '@/test/i18n';
import { Album, ALBUM_KEY } from './Album';

const done = (...ids: string[]) => Object.fromEntries(ids.map((id) => [id, {
  levelId: id, gameId: levelIndex.find((l) => l.id === id)!.gameId, completions: 1, firstCompletedAt: '2020-01-01T00:00:00.000Z',
  lastPlayedAt: '2020-01-01T00:00:00.000Z', totals: { attempts: 1, retries: 0, hintsShown: 0, abandons: 0, durationMs: 1000 },
}]));

const renderAlbum = async () => {
  const router = createMemoryRouter([
    { path: '/album', element: <Album /> },
    { path: '/jocuri', element: <p>library</p> },
    { path: '/joaca/:gameId/:levelId', element: <p>play</p> },
  ], { initialEntries: ['/album'] });
  await renderWithI18n(<RouterProvider router={router} />);
  return router;
};

describe('Album (doc 04 §8.1, D-102)', () => {
  beforeEach(() => { useSettings.getState().set('reducedMotion', 'on'); useProgress.setState({ levels: {}, history: [] }); localStorage.removeItem(ALBUM_KEY); });

  it('an empty album: one way to play, and one place per level on the lines', async () => {
    const router = await renderAlbum();
    expect(screen.getByText(/Albumul e gol deocamdată/)).toBeTruthy();
    expect(document.querySelectorAll('[data-testid^="slot-"]')).toHaveLength(levelIndex.length);
    expect(document.querySelectorAll('[data-earned="true"]')).toHaveLength(0);
    for (const g of games) expect(screen.getByRole('heading', { level: 2, name: new RegExp(g.title.ro) })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Hai la joacă' }));
    expect(router.state.location.pathname).toBe('/jocuri/');
  });

  it('names each place with its own words, never an aria-label the art could contradict (WCAG 2.5.3)', async () => {
    useProgress.setState({ levels: done('bal-02') });
    await renderAlbum();
    const earned = screen.getByTestId('slot-bal-02');
    expect(earned.getAttribute('aria-label')).toBeNull();
    expect(earned.getAttribute('data-earned')).toBe('true');
    const band = within(screen.getByTestId('album-balanta-lui-martinel'));
    expect(band.getByRole('button', { name: /^Abțibild câștigat, nivelul 2,/ })).toBe(earned);
    expect(band.getByRole('button', { name: 'Loc liber, nivelul 11' })).toBe(screen.getByTestId('slot-bal-07'));   // bal-07 is played 11th (D-120)
    expect(screen.queryByText(/Albumul e gol/)).toBeNull();
  });

  it('a tap opens the plate under the line; it plays the level, and a second tap closes it', async () => {
    useProgress.setState({ levels: done('nav-01') });
    const router = await renderAlbum();
    const slot = screen.getByTestId('slot-nav-01');
    fireEvent.click(slot);
    expect(slot.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByTestId('plate-nav-01').textContent).toContain('Nivelul 1');
    fireEvent.click(slot);
    expect(screen.queryByTestId('plate-nav-01')).toBeNull();
    fireEvent.click(screen.getByTestId('slot-nav-03'));
    expect(screen.getByTestId('plate-nav-03').textContent).toContain('Rezolvă nivelul 3');
    fireEvent.click(within(screen.getByTestId('plate-nav-03')).getByRole('button', { name: 'Joacă' }));
    expect(router.state.location.pathname).toBe('/joaca/drumul-lui-tup/nav-03');
  });

  it('counts each game’s stickers in its heading („1/31”) and names the count in words', async () => {
    useProgress.setState({ levels: done('nav-01') });
    await renderAlbum();
    const heading = screen.getByRole('heading', { level: 2, name: /Drumul lui Țup/ });
    expect(heading.textContent).toContain('1/31');
    expect(heading.textContent).toContain('1 din 31 abțibilduri');
  });

  it('marks stickers earned since the album was last opened „nou!”, and remembers the visit (poiana.album.v1)', async () => {
    useProgress.setState({ levels: done('nav-01', 'bal-02') });
    localStorage.setItem(ALBUM_KEY, JSON.stringify({ seenAt: '2019-06-01T00:00:00.000Z' }));
    await renderAlbum();
    expect(screen.getByTestId('fresh-nav-01').textContent).toBe('nou!');
    expect(screen.getByRole('button', { name: /nivelul 1, .*nou!/ })).toBe(screen.getByTestId('slot-nav-01'));
    const seen = (JSON.parse(localStorage.getItem(ALBUM_KEY)!) as { seenAt: string }).seenAt;
    expect(seen > '2020-01-01').toBe(true);
    cleanup();
    await renderAlbum();
    expect(screen.queryByTestId('fresh-nav-01')).toBeNull();     // seen now: no badge on the next visit
  });
});
