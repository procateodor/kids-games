import { act, fireEvent, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useSettings } from '@/platform/settings/settingsStore';
import { renderWithI18n } from '@/test/i18n';
import { AppHeader } from '@/ui/AppHeader';
import { Landing } from '../router';
import { HOME_STATE } from '../home';

// The landing itself is covered by the e2e tests (launch, a11y); here only which page `/` shows matters (and its lazy chunks would
// still be loading when the test ends).
vi.mock('@/screens/Landing/Landing', () => ({ Landing: () => <h1>Bun venit în Poiana!</h1> }));

/** The logo goes back to the landing, even for a returning visitor (product owner); `/` by its address still redirects them (D-101). */
const renderAt = async (entry: string | { pathname: string; state: unknown }) => {
  const router = createMemoryRouter([
    { path: '/', element: <Landing /> },
    { path: '/jocuri', element: <><AppHeader /><p>library</p></> },
  ], { initialEntries: [entry] });
  await renderWithI18n(<RouterProvider router={router} />);
  return router;
};

describe('the landing for a returning visitor', () => {
  afterEach(() => useSettings.getState().set('welcomed', false));

  it('opening or reloading `/` shows the landing to a returning visitor too (D-118)', async () => {
    useSettings.getState().set('welcomed', true);
    const router = await renderAt('/');
    expect(router.state.location.pathname).toBe('/');
    expect(screen.queryByText('library')).toBeNull();
  });

  it('the header logo links to `/` and shows the landing, with the games still marked as the current section elsewhere', async () => {
    useSettings.getState().set('welcomed', true);
    const router = await renderAt('/jocuri/');
    // on the games page the header's „Jocuri” tab is the current one
    expect(screen.getAllByRole('link', { name: 'Jocuri' }).some((a) => a.getAttribute('aria-current') === 'page')).toBe(true);
    const logo = screen.getByRole('link', { name: 'Poiana — jocuri' });
    expect(logo.getAttribute('href')).toBe('/');
    await act(async () => { fireEvent.click(logo); });
    expect(router.state.location.pathname).toBe('/');
    expect(router.state.location.state).toEqual(HOME_STATE);
    expect(await screen.findByRole('heading', { level: 1 })).toBeTruthy();
    expect(screen.queryByText('library')).toBeNull();
  });

  it('a first visit sees the landing at `/`', async () => {
    useSettings.getState().set('welcomed', false);
    const router = await renderAt('/');
    expect(router.state.location.pathname).toBe('/');
    expect(screen.getByRole('heading', { level: 1 })).toBeTruthy();
  });

  it('a returning visitor who comes with the logo\'s state stays on the landing', async () => {
    useSettings.getState().set('welcomed', true);
    const router = await renderAt({ pathname: '/', state: HOME_STATE });
    expect(router.state.location.pathname).toBe('/');
    expect(screen.getByRole('heading', { level: 1 })).toBeTruthy();
  });
});
