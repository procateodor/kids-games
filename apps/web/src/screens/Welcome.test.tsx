import { fireEvent, screen, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { useSettings } from '@/platform/settings/settingsStore';
import { renderWithI18n } from '@/test/i18n';
import { Welcome } from './Welcome';

const renderAt = async (locale: 'ro' | 'en' = 'ro') => {
  const router = createMemoryRouter([
    { path: '/', element: <Welcome /> },
    { path: '/jocuri', element: <p>library</p> },
    { path: '/jocuri/:gameId', element: <p>details</p> },
    { path: '/album', element: <p>album</p> },
  ], { initialEntries: ['/'] });
  await renderWithI18n(<RouterProvider router={router} />, locale);
  return router;
};

describe('Welcome landing (doc 04 §1, D-098)', () => {
  beforeEach(() => useSettings.getState().set('welcomed', false));

  it('keeps one h1 and focuses „Intră în poiană”, which marks the welcome as seen and replaces to the library', async () => {
    const router = await renderAt();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    const enter = screen.getByRole('button', { name: 'Intră în poiană' });
    expect(document.activeElement).toBe(enter);
    fireEvent.click(enter);
    expect(useSettings.getState().welcomed).toBe(true);
    expect(router.state.location.pathname).toBe('/jocuri');
    expect(router.state.historyAction).toBe('REPLACE');
  });

  it('shows one tile per game and one for the album, each a link to its page', async () => {
    await renderAt();
    expect(screen.getByRole('link', { name: 'Drumul lui Țup' }).getAttribute('href')).toBe('/jocuri/drumul-lui-tup');
    expect(screen.getByRole('link', { name: 'Balanța lui Martinel' }).getAttribute('href')).toBe('/jocuri/balanta-lui-martinel');
    expect(screen.getByRole('link', { name: 'Albumul cu abțibilduri' }).getAttribute('href')).toBe('/album');
    const games = screen.getByRole('region', { name: 'Alege-ți aventura' });
    expect(within(games).getAllByRole('heading', { level: 3 })).toHaveLength(3);
  });

  it('a tile marks the welcome as seen and opens its game', async () => {
    const router = await renderAt();
    fireEvent.click(screen.getByRole('link', { name: 'Balanța lui Martinel' }));
    expect(useSettings.getState().welcomed).toBe(true);
    expect(router.state.location.pathname).toBe('/jocuri/balanta-lui-martinel');
  });

  it('has exactly one primary „enter” button name, so the e2e locator stays unique', async () => {
    await renderAt();
    expect(screen.getAllByRole('button', { name: 'Intră în poiană' })).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Hai la joacă!' })).toBeTruthy();
  });

  it('has a footer landmark whose links open the library, the album and the report', async () => {
    await renderAt();
    const footer = screen.getByRole('contentinfo');
    expect(within(footer).getByRole('link', { name: 'Jocuri' }).getAttribute('href')).toBe('/jocuri');
    expect(within(footer).getByRole('link', { name: 'Album' }).getAttribute('href')).toBe('/album');
    expect(within(footer).getByRole('link', { name: 'Progres' }).getAttribute('href')).toBe('/progres');
    expect(within(footer).queryByRole('textbox')).toBeNull();   // children type nothing (doc 21 §2.6)
  });

  it('is complete in English', async () => {
    await renderAt('en');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Welcome to Poiana!');
    expect(screen.getByRole('heading', { name: 'Pick your adventure' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'The sticker album' })).toBeTruthy();
  });
});
