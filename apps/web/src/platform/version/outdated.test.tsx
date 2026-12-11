import { act } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it } from 'vitest';
import { useOfflineStore } from '@/platform/offline/sw-register';
import { useToasts } from '@/ui/toastStore';
import { UpdateToast } from '@/ui/UpdateToast';
import { renderWithI18n } from '@/test/i18n';
import { unwrap } from '@/platform/api/client';
import { checkRelease } from './outdated';

/** Doc 13 Phase 20 §5.6: an outdated installed app is told to update from the library screen, never mid-game. */
const toastText = () => useToasts.getState().queue.find((t) => t.id === 'update')?.text;
afterEach(() => { useOfflineStore.getState().set({ outdated: false, updateAvailable: false }); useToasts.getState().dismissId('update'); });

describe('minClientVersion', () => {
  it('marks a build older than the minimum, never a dev build or a newer one', () => {
    checkRelease('v2027.3.0', 'v2027.2.9');
    expect(useOfflineStore.getState().outdated).toBe(true);
    useOfflineStore.getState().set({ outdated: false });
    checkRelease('v2027.3.0', 'dev');
    checkRelease('v2027.3.0', 'v2027.3.0');
    checkRelease('v2027.3.0', 'v2027.10.1');
    expect(useOfflineStore.getState().outdated).toBe(false);
  });

  it('a 426 from the API marks the build outdated', async () => {
    const res = { ok: false, status: 426, json: async () => ({ type: 'about:blank', title: 'Outdated', status: 426, code: 'client.outdated', requestId: 'r' }) };
    await expect(unwrap(Promise.resolve(res))).rejects.toThrow();
    expect(useOfflineStore.getState().outdated).toBe(true);
  });

  it('offers the update on the library, not during play', async () => {
    useOfflineStore.getState().set({ outdated: true });
    const play = await renderWithI18n(<MemoryRouter initialEntries={['/joaca/drumul-lui-tup/nav-01']}><UpdateToast /></MemoryRouter>);
    expect(toastText()).toBeUndefined();
    play.unmount();
    await renderWithI18n(<MemoryRouter initialEntries={['/jocuri']}><UpdateToast /></MemoryRouter>);
    await act(async () => {});
    expect(toastText()).toMatch(/prea veche/);
  });
});
