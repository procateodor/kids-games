import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderHook } from '@testing-library/react';
import { PRELOAD_RELOAD, reloadAfterPreloadError } from '../preloadReload';
import { resetRouteFocus, useRouteFocus } from '../useRouteFocus';
import { showBootError } from '../bootError';

/** Review round 2: recovery paths keep sessionStorage empty (e2e/privacy.spec.ts) and never loop. */
describe('the reload after a chunk fails to load', () => {
  afterEach(() => { history.replaceState(null, ''); sessionStorage.clear(); });

  it('reloads once, remembering it in the history entry (React Router\'s keys kept), not in sessionStorage', () => {
    history.replaceState({ usr: { from: 'x' }, key: 'abc', idx: 2 }, '');
    const reload = vi.fn();
    const first = new Event('vite:preloadError', { cancelable: true });
    reloadAfterPreloadError(first, reload);
    expect(reload).toHaveBeenCalledOnce();
    expect(first.defaultPrevented).toBe(true);
    expect(history.state).toMatchObject({ usr: { from: 'x' }, key: 'abc', idx: 2 });
    expect(typeof (history.state as Record<string, unknown>)[PRELOAD_RELOAD]).toBe('number');
    expect(sessionStorage.length).toBe(0);
    // after that reload (the state survives it), a chunk that fails again shows the error page: no second reload
    const again = new Event('vite:preloadError', { cancelable: true });
    reloadAfterPreloadError(again, reload);
    expect(reload).toHaveBeenCalledOnce();
    expect(again.defaultPrevented).toBe(false);
  });

  it('a minute later it may reload again', () => {
    history.replaceState({ [PRELOAD_RELOAD]: Date.now() - 61_000 }, '');
    const reload = vi.fn();
    reloadAfterPreloadError(new Event('vite:preloadError', { cancelable: true }), reload);
    expect(reload).toHaveBeenCalledOnce();
  });
});

describe('focus after a navigation', () => {
  afterEach(() => { vi.useRealTimers(); resetRouteFocus(); document.getElementById('main')?.remove(); });

  it('a page with no heading and no #main stops looking after a bounded number of frames', () => {
    vi.useFakeTimers();
    const raf = vi.spyOn(window, 'requestAnimationFrame');
    const { rerender, unmount } = renderHook(({ path }) => useRouteFocus(path), { initialProps: { path: '/jocuri' } });
    window.dispatchEvent(new Event('pointerdown'));
    rerender({ path: '/album' });
    vi.advanceTimersByTime(5_000);                   // ~300 frames at 60 Hz
    const calls = raf.mock.calls.length;
    expect(calls).toBeGreaterThan(30);
    expect(calls).toBeLessThan(70);
    vi.advanceTimersByTime(5_000);
    expect(raf.mock.calls.length).toBe(calls);       // no frame loop left running
    unmount();
    raf.mockRestore();
  });

  it('focuses the new page\'s heading', () => {
    vi.useFakeTimers();
    const { rerender } = renderHook(({ path }) => useRouteFocus(path), { initialProps: { path: '/jocuri' } });
    window.dispatchEvent(new Event('keydown'));
    const main = document.createElement('main');
    main.id = 'main';
    main.innerHTML = '<h1>Album</h1>';
    document.body.append(main);
    rerender({ path: '/album' });
    vi.advanceTimersByTime(50);
    expect(document.activeElement).toBe(document.querySelector('h1'));
  });
});

describe('a start that fails', () => {
  it('shows a plain message and a reload button in #root, in Romanian when the translations are not loaded', () => {
    const root = document.createElement('div');
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    showBootError(new Error('boom'), root);
    expect(root.querySelector('[role="alert"]')).toHaveTextContent('Hopa, ceva n-a mers.');
    expect(root.querySelector('button')).toHaveTextContent('Reîncarcă pagina');
    error.mockRestore();
  });
});
