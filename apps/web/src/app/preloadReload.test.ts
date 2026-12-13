import { afterEach, describe, expect, it, vi } from 'vitest';
import { PRELOAD_RELOAD, reloadAfterPreloadError } from './preloadReload';

const event = () => new Event('vite:preloadError', { cancelable: true });

describe('reloadAfterPreloadError', () => {
  afterEach(() => { vi.restoreAllMocks(); history.replaceState(null, ''); });

  it('reloads once after a chunk fails online, remembering when', () => {
    const reload = vi.fn();
    const e = event();
    reloadAfterPreloadError(e, reload);
    expect(reload).toHaveBeenCalledOnce();
    expect(e.defaultPrevented).toBe(true);
    expect((history.state as Record<string, number>)[PRELOAD_RELOAD]).toBeGreaterThan(0);
  });

  it('does not reload again within a minute (the error page shows instead)', () => {
    const reload = vi.fn();
    reloadAfterPreloadError(event(), reload);
    const second = event();
    reloadAfterPreloadError(second, reload);
    expect(reload).toHaveBeenCalledOnce();
    expect(second.defaultPrevented).toBe(false);
  });

  it('offline, a missing chunk is the network: no reload, and the import fails as it would', () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    const reload = vi.fn();
    const e = event();
    reloadAfterPreloadError(e, reload);
    expect(reload).not.toHaveBeenCalled();
    expect(e.defaultPrevented).toBe(false);
  });
});
