import { fireEvent, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, RouterProvider, createMemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithI18n } from '@/test/i18n';
import { audio } from '@/platform/audio/AudioManager';
import { gamificationActions, useGamificationStore } from '@/platform/gamification';
import { useHub } from '@/platform/hub/hubStore';
import { useSettings } from '@/platform/settings/settingsStore';
import { Corner } from '@/screens/Family/Corner';
import { deleteProgress } from '@/ui/deleteProgress';
import Settings from './Settings';

const open = () => renderWithI18n(<MemoryRouter><Settings gear={<button type="button">Setări</button>} startOpen /></MemoryRouter>);

describe('the settings panel', () => {
  beforeEach(() => { gamificationActions().reset(); });
  afterEach(() => { vi.restoreAllMocks(); });

  it('„Șterge progresul” leads to the adults’ gate and deletes nothing by itself; where several children play it is not here at all', async () => {
    gamificationActions().recordOutcome({ gameId: 'sarpele', mode: 'adventure', levelId: 'u1-1', won: true, stars: 3, score: 100, foodEaten: 5, maxLength: 8, durationMs: 60_000, powerUpsUsed: 0, xp: 20 });
    const router = createMemoryRouter([{ path: '/', element: <Settings gear={<button type="button">Setări</button>} startOpen /> }, { path: '/cont/*', Component: Corner }]);
    await renderWithI18n(<RouterProvider router={router} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Șterge progresul' }));
    await screen.findByTestId('adult-gate');
    expect(router.state.location.pathname).toBe('/cont/progres');
    expect(useGamificationStore.getState().data.games.sarpele).toBeDefined();
    document.body.innerHTML = '';
    localStorage.setItem('poiana.who.v1', JSON.stringify({ v: 1, now: '', kids: [{ id: '', face: 'tup' }, { id: 'abc234', face: 'oac' }] }));
    await open();
    await screen.findByRole('button', { name: /Pentru adulți/ });
    expect(screen.queryByRole('button', { name: 'Șterge progresul' })).toBeNull();
  });

  it('has how much help there is in the games, „mult” until someone chooses less (D-274)', async () => {
    useSettings.setState({ autoHints: 'auto' });
    await open();
    const much = await screen.findByRole('radio', { name: 'Mult' });
    expect(much).toBeChecked();
    fireEvent.click(screen.getByRole('radio', { name: 'Puțin' }));
    expect(useSettings.getState().autoHints).toBe('off');
    fireEvent.click(much);
    expect(useSettings.getState().autoHints).toBe('auto');
  });

  it('leads to the steps for the Home Screen, and says nothing of them where the app is there already', async () => {
    const router = createMemoryRouter([{ path: '/', element: <Settings gear={<button type="button">Setări</button>} startOpen /> }]);
    const { unmount } = await renderWithI18n(<RouterProvider router={router} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Pe ecranul principal' }));
    await waitFor(() => expect(router.state.location.hash).toBe('#ecran'));
    unmount();
    vi.spyOn(window, 'matchMedia').mockImplementation((q) => ({ matches: /standalone/.test(q), media: q, addEventListener() {}, removeEventListener() {} }) as unknown as MediaQueryList);
    await open();
    await screen.findByRole('button', { name: /Pentru adulți/ });
    expect(screen.queryByRole('button', { name: 'Pe ecranul principal' })).toBeNull();
  });

  it('what is deleted behind the gate is what the games keep: the levels, the stars, the gems, the saves', () => {
    gamificationActions().recordOutcome({ gameId: 'sarpele', mode: 'adventure', levelId: 'u1-1', won: true, stars: 3, score: 100, foodEaten: 5, maxLength: 8, durationMs: 60_000, powerUpsUsed: 0, xp: 20 });
    gamificationActions().saveGame('eroii', { coins: 40 });
    useHub.setState({ favourites: ['sarpele'], played: { sarpele: 1 }, seen: { sarpele: 1 } });
    deleteProgress();
    const { data } = useGamificationStore.getState();
    expect(data.games).toEqual({});
    expect(data.saves).toEqual({});
    expect(data.gems).toBe(0);
    expect(data.xp.total).toBe(0);
    expect(useHub.getState().played).toEqual({});
    // a favourite is a choice, not progress
    expect(useHub.getState().favourites).toEqual(['sarpele']);
  });

  it('takes the focus as it opens (it stayed on the page behind)', async () => {
    await open();
    await waitFor(() => expect(screen.getByRole('dialog')).toHaveFocus());
  });

  it('high contrast can be switched on here, and off again to the look there was', async () => {
    const { useSettings } = await import('@/platform/settings/settingsStore');
    const before = useSettings.getState().theme;
    const contrast = () => screen.getByRole('switch', { name: 'Contrast mare' });
    const dark = () => screen.getByRole('switch', { name: 'Temă întunecată' });
    useSettings.setState({ theme: 'dark' });
    await open();
    expect(contrast()).not.toBeChecked();
    fireEvent.click(contrast());
    expect(useSettings.getState().theme).toBe('contrast');
    expect(contrast()).toBeChecked();
    expect(dark()).not.toBeChecked();
    fireEvent.click(contrast());
    expect(useSettings.getState().theme).toBe('dark');
    fireEvent.click(contrast());
    fireEvent.click(dark());
    expect(useSettings.getState().theme).toBe('dark');
    useSettings.setState({ theme: before });
  });

  it('a volume saved before is shown as the step it was picked as, and a new device as the middle one', async () => {
    const { useSettings } = await import('@/platform/settings/settingsStore');
    for (const [saved, step] of [[0.4, 0], [0.8, 1], [1, 2], [0.3, 0], [0.6, 1]] as const) {
      useSettings.setState({ sfxVolume: saved, muted: false });
      const view = await open();
      await screen.findByText('Setări', { selector: 'h2' });
      const steps = [...document.querySelectorAll('[role="radiogroup"], [data-slot="segmented-control"]')].map((g) => [...g.querySelectorAll('[role="radio"]')]).find((r) => r.length === 3)!;
      expect(steps.map((r) => r.getAttribute('aria-checked'))).toEqual([0, 1, 2].map((i) => String(i === step)));
      view.unmount();
    }
  });

  it('the voice can be turned off where a voice of the device speaks, and says there is none where none does', async () => {
    vi.spyOn(audio, 'hasVoice').mockReturnValue(false);
    const can = vi.spyOn(audio, 'voiceAvailable').mockResolvedValue(true);
    const first = await open();
    await waitFor(() => expect(screen.getByRole('switch', { name: /^Voce/ })).toBeEnabled());
    first.unmount();
    can.mockResolvedValue(false);
    await open();
    expect(await screen.findByText(/Dispozitivul nu are o voce în română\. Caută una/)).toBeInTheDocument();
    expect(screen.getByRole('switch', { name: /^Voce/ })).toBeDisabled();
  });
});
