import { act, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const KEY = 'poiana.settings.v1';
beforeEach(() => { localStorage.clear(); vi.resetModules(); });
afterEach(() => { localStorage.clear(); });

for (const [what, state] of [['a language the app does not have', { locale: 'de' }], ['a theme the app does not have', { theme: 'sepia' }], ['a reduced motion of another kind', { reducedMotion: 'maybe' }], ['a volume of 40', { sfxVolume: 40 }], ['a volume that is no number', { sfxVolume: null }]] as const) {
  it(`stored settings with ${what} fall back to the default`, async () => {
    localStorage.setItem(KEY, JSON.stringify({ state, version: 1 }));
    const { useSettings, defaultSettings } = await import('@/platform/settings/settingsStore');
    const [k] = Object.keys(state) as [keyof typeof defaultSettings];
    expect(useSettings.getState()[k]).toEqual(defaultSettings[k]);
  });
}
it('the games page opens whatever language the store says', async () => {
  localStorage.setItem(KEY, JSON.stringify({ state: { locale: 'de' }, version: 1 }));
  const { Games } = await import('@/screens/Games/Games');
  await act(async () => { render(<MemoryRouter><Games /></MemoryRouter>); });
  expect(screen.getAllByRole('link').length).toBeGreaterThan(20);
});
