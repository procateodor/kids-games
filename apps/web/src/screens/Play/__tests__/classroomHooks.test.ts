import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useWakeLock } from '../useWakeLock';
import { fullscreenFailedState, prepareLaunch, requestLaunchFullscreen, resetFullscreenFailed, takeFullscreenFailed } from '@/platform/launch';
import { setClassroomMode } from '@/platform/settings/classroom';
import { useSettings } from '@/platform/settings/settingsStore';

/** Phase 8 testing: the classroom hooks with mocked APIs (granted, denied, missing). */
const flush = () => new Promise((r) => setTimeout(r, 0));
const define = (obj: object, key: string, value: unknown) => Object.defineProperty(obj, key, { value, configurable: true, writable: true });

afterEach(() => {
  vi.restoreAllMocks();
  sessionStorage.clear();
  resetFullscreenFailed();
  define(navigator, 'wakeLock', undefined); delete (navigator as { wakeLock?: unknown }).wakeLock;
  define(document, 'fullscreenEnabled', undefined);
  define(document, 'fullscreenElement', null);
  useSettings.getState().reset();
});

describe('useWakeLock', () => {
  it('granted: acquires, reacquires when the page becomes visible, releases on unmount', async () => {
    const release = vi.fn(async () => {});
    const request = vi.fn(async () => ({ release }));
    define(navigator, 'wakeLock', { request });
    const { unmount } = renderHook(() => useWakeLock(true));
    await flush();
    expect(request).toHaveBeenCalledWith('screen');
    document.dispatchEvent(new Event('visibilitychange'));
    await flush();
    expect(request).toHaveBeenCalledTimes(2);
    unmount();
    await flush();
    expect(release).toHaveBeenCalled();
  });

  it('denied: the rejection is swallowed', async () => {
    const request = vi.fn(async () => { throw new DOMException('denied', 'NotAllowedError'); });
    define(navigator, 'wakeLock', { request });
    const { unmount } = renderHook(() => useWakeLock(true));
    await flush();
    expect(request).toHaveBeenCalled();
    unmount();
  });

  it('missing or inactive: nothing is requested', async () => {
    expect(() => renderHook(() => useWakeLock(true)).unmount()).not.toThrow();
    const request = vi.fn();
    define(navigator, 'wakeLock', { request });
    renderHook(() => useWakeLock(false)).unmount();
    expect(request).not.toHaveBeenCalled();
  });
});

describe('launch fullscreen', () => {
  it('granted: requested once in the gesture, with the navigation UI hidden', async () => {
    define(document, 'fullscreenEnabled', true);
    const req = vi.fn(async () => {});
    define(document.documentElement, 'requestFullscreen', req);
    requestLaunchFullscreen();
    await flush();
    expect(req).toHaveBeenCalledWith({ navigationUI: 'hide' });
    expect(fullscreenFailedState()).toBe('no');
    expect(sessionStorage.length).toBe(0);
  });

  it('denied: swallowed, and remembered for one toast', async () => {
    define(document, 'fullscreenEnabled', true);
    define(document.documentElement, 'requestFullscreen', vi.fn(async () => { throw new TypeError('denied'); }));
    expect(() => requestLaunchFullscreen()).not.toThrow();
    await flush();
    expect(fullscreenFailedState()).toBe('failed');
    // In memory only: sessionStorage stays empty (e2e/privacy.spec.ts).
    expect(sessionStorage.length).toBe(0);
    expect(takeFullscreenFailed()).toBe(true);
    expect(takeFullscreenFailed()).toBe(false);
  });

  it('unavailable (iPhone) or already fullscreen: not requested', () => {
    const req = vi.fn(async () => {});
    define(document.documentElement, 'requestFullscreen', req);
    define(document, 'fullscreenEnabled', false);
    requestLaunchFullscreen();
    define(document, 'fullscreenEnabled', true);
    define(document, 'fullscreenElement', document.body);
    requestLaunchFullscreen();
    expect(req).not.toHaveBeenCalled();
  });

  it('prepareLaunch requests fullscreen only in classroom mode', async () => {
    define(document, 'fullscreenEnabled', true);
    const req = vi.fn(async () => {});
    define(document.documentElement, 'requestFullscreen', req);
    prepareLaunch();
    expect(req).not.toHaveBeenCalled();
    useSettings.getState().set('classroomMode', true);
    prepareLaunch();
    expect(req).toHaveBeenCalledOnce();
  });
});

describe('setClassroomMode', () => {
  it('asks to persist storage when switched on, not when switched off', () => {
    const persist = vi.fn(async () => true);
    define(navigator, 'storage', { persist });
    setClassroomMode(false);
    expect(persist).not.toHaveBeenCalled();
    setClassroomMode(true);
    expect(useSettings.getState().classroomMode).toBe(true);
    expect(persist).toHaveBeenCalledOnce();
  });
});
