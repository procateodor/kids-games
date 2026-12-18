import { fireEvent, screen, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { useSettings } from '@/platform/settings/settingsStore';
import { renderWithI18n } from '@/test/i18n';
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

describe('Game details (D-102, D-120: cap, age tabs, adventure map, teacher zone)', () => {
  beforeEach(() => useSettings.getState().set('classroomMode', false));

  it('shows the title, the sun start button, the age tabs on the cap and the age group\'s adventure map', async () => {
    const router = await renderAt('/jocuri/balanta-lui-martinel');
    expect(screen.getByRole('heading', { level: 1, name: 'Balanța lui Martinel' })).toBeTruthy();
    const tabs = screen.getAllByRole('tab');
    expect(tabs).toHaveLength(2);
    expect(tabs[0]!.getAttribute('aria-selected')).toBe('true');
    fireEvent.keyDown(tabs[0]!, { key: 'ArrowRight' });
    expect(screen.getByRole('tab', { name: /7–10 ani/ }).getAttribute('aria-selected')).toBe('true');
    const panel = screen.getByRole('tabpanel');
    expect(panel.getAttribute('aria-labelledby')).toBe('band-tab-1');
    // the 7–10 group's areas, each named on its signpost; the first level of the group is suggested
    const map = within(panel).getByRole('list', { name: 'Harta aventurii' });
    expect(within(map).getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual(['Zona 3: Livada după-amiaza', 'Zona 4: Livada la apus', 'Zona 5: Târgul de toamnă']);
    expect(within(panel).getByText('Ești aici')).toBeTruthy();
    expect(within(panel).getByRole('button', { name: 'Nivelul 13, Două cuburi fac cinci, următorul recomandat' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Ce exersează copiii' })).toBeTruthy();
    expect(screen.getByText('Pentru profesor')).toBeTruthy();
    fireEvent.click(screen.getByTestId('details-start'));
    expect(router.state.location.pathname).toBe('/joaca/balanta-lui-martinel/bal-08');
  });

  it('arrow keys move along the trail; a stone launches its level', async () => {
    const router = await renderAt('/jocuri/drumul-lui-tup');
    const first = screen.getByTestId('level-node-nav-01');
    first.focus();
    fireEvent.keyDown(first, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(screen.getByTestId('level-node-nav-02'));
    fireEvent.click(screen.getByTestId('level-node-nav-02'));
    expect(router.state.location.pathname).toBe('/joaca/drumul-lui-tup/nav-02');
  });

  it('the preview window is hidden from assistive technology (the start button is its accessible twin)', async () => {
    await renderAt('/jocuri/drumul-lui-tup');
    expect(screen.getByRole('button', { name: 'Pornește nivelul 1' })).toBeTruthy();
    expect(screen.getAllByRole('button', { name: /Pornește/ })).toHaveLength(1);
  });
});
