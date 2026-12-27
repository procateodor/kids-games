import { afterEach, describe, expect, it, vi } from 'vitest';
import { isLostChunk, PRELOAD_RELOAD, reloadAfterPreloadError, reloadOnce } from './preloadReload';

const event = () => new Event('vite:preloadError', { cancelable: true });

describe('reloadAfterPreloadError', () => {
  afterEach(() => { vi.restoreAllMocks(); history.replaceState(null, ''); document.body.innerHTML = ''; });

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

  const lose = (reload: () => void) => {
    const e = Object.assign(event(), { payload: new Error('gone') });
    reloadAfterPreloadError(e, reload);
    return e;
  };
  const BOARD = '<div data-game="sarpele"><div data-board-box></div></div>';

  it.each([
    ['a run', BOARD],
    ['a pause', `${BOARD}<div role="dialog"></div>`],
    ['a result', `${BOARD}<div data-rest="result"></div>`],
    ['a run whose start panel is still melting away', `${BOARD}<div data-rest="start" data-leaving></div>`],
    ['a match for two, between its turns', '<div data-duo="pond"></div>'],
  ])('a child is not taken out of %s: what was asked for quietly fails as it would', (_, html) => {
    document.body.innerHTML = html;
    const reload = vi.fn();
    const e = lose(reload);
    expect(reload).not.toHaveBeenCalled();
    expect(e.defaultPrevented).toBe(false);
    // the screen that cannot do without it (the error boundary) knows what it was, and loads the page again once
    expect(isLostChunk(e.payload)).toBe(true);
    expect(isLostChunk(new Error('gone'))).toBe(false);
    expect(reloadOnce(reload)).toBe(true);
    expect(reloadOnce(reload)).toBe(false);
    expect(reload).toHaveBeenCalledOnce();
  });

  it.each([
    ['a page', '<main></main>'],
    ['a start panel', `${BOARD}<div data-rest="start"></div>`],
    ['a game whose board is still on its way', '<div data-game="istetii"></div>'],
    ['a match for two not begun', '<div data-duo="setup"></div>'],
  ])('on %s it reloads as ever', (_, html) => {
    document.body.innerHTML = html;
    const reload = vi.fn();
    expect(lose(reload).defaultPrevented).toBe(true);
    expect(reload).toHaveBeenCalledOnce();
  });
});
