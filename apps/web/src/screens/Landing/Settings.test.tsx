import { fireEvent, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithI18n } from '@/test/i18n';
import { audio } from '@/platform/audio/AudioManager';
import { gamificationActions, useGamificationStore } from '@/platform/gamification';
import { useHub } from '@/platform/hub/hubStore';
import Settings from './Settings';

const open = () => renderWithI18n(<MemoryRouter><Settings gear={<button type="button">Setări</button>} startOpen /></MemoryRouter>);

describe('the settings panel', () => {
  beforeEach(() => { gamificationActions().reset(); });
  afterEach(() => { vi.restoreAllMocks(); });

  it('„Șterge progresul” deletes what the games keep: the levels, the stars, the gems, the saves', async () => {
    gamificationActions().recordOutcome({ gameId: 'sarpele', mode: 'adventure', levelId: 'u1-1', won: true, stars: 3, score: 100, foodEaten: 5, maxLength: 8, durationMs: 60_000, powerUpsUsed: 0, xp: 20 });
    gamificationActions().saveGame('eroii', { coins: 40 });
    useHub.setState({ favourites: ['sarpele'], played: { sarpele: 1 }, seen: { sarpele: 1 } });
    await open();
    fireEvent.click(await screen.findByRole('button', { name: 'Șterge progresul' }));
    // the panel closes and asks once more
    const asked = await screen.findByRole('alertdialog');
    expect(useGamificationStore.getState().data.games.sarpele).toBeDefined();
    fireEvent.click([...asked.querySelectorAll('button')].find((b) => b.textContent === 'Șterge progresul')!);
    const { data } = useGamificationStore.getState();
    expect(data.games).toEqual({});
    expect(data.saves).toEqual({});
    expect(data.gems).toBe(0);
    expect(data.xp.total).toBe(0);
    expect(useHub.getState().played).toEqual({});
    // a favourite is a choice, not progress
    expect(useHub.getState().favourites).toEqual(['sarpele']);
  });

  it('the question about the progress gives the focus back to the settings\' key: the panel it was asked from has closed', async () => {
    await open();
    const ask = await screen.findByRole('button', { name: 'Șterge progresul' });
    ask.focus();
    fireEvent.click(ask);
    await screen.findByRole('alertdialog');
    fireEvent.click(screen.getByRole('button', { name: 'Renunță' }));
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
    await waitFor(() => expect(screen.getByText('Setări', { selector: 'button' })).toHaveFocus());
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
    expect(await screen.findByText(/Vocea nu este disponibilă încă/)).toBeInTheDocument();
    expect(screen.getByRole('switch', { name: /^Voce/ })).toBeDisabled();
  });
});
