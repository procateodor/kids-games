import { createElement } from 'react';
import { act, render, renderHook } from '@testing-library/react';
import { vi } from 'vitest';
import { OFFLINE_KEY, initialOfflineState, swEscapeHatch, useOfflineStore } from '../offline/sw-register';
import { setClassroomMode, shouldOfferClassroom } from '../settings/classroom';
import { useSettings } from '../settings/settingsStore';
import { applyTheme, applyThemeAfterChoice, resolveTheme, themeChosen, watchSystemTheme } from '../settings/theme';
import { safeStorage, storageStatus } from '../storage/safeStorage';
import { initI18n } from '../i18n/init';
import { useToasts } from '@/ui/toastStore';
import { useGamificationStore } from '@/platform/gamification';
import { findSystemVoice, loadVoiceScript, speakWithSystemVoice, voiceText } from '../audio/voice';

const mm = (matching: string[]) => {
  const listeners = new Map<string, () => void>();
  const fn = vi.fn((q: string) => ({
    matches: matching.includes(q), media: q,
    addEventListener: (_: string, cb: () => void) => listeners.set(q, cb),
    removeEventListener: (_: string) => listeners.delete(q),
  }));
  return { fn: fn as unknown as typeof window.matchMedia, listeners };
};

describe('theme (doc 20 §3.5)', () => {
  const orig = window.matchMedia;
  afterEach(() => { window.matchMedia = orig; document.documentElement.removeAttribute('data-theme'); });
  it('resolves system to contrast, dark or light; an explicit theme wins', () => {
    window.matchMedia = mm(['(prefers-contrast: more)']).fn;
    expect(resolveTheme('system')).toBe('contrast');
    window.matchMedia = mm(['(forced-colors: active)']).fn;
    expect(resolveTheme('system')).toBe('contrast');
    window.matchMedia = mm(['(prefers-color-scheme: dark)']).fn;
    expect(resolveTheme('system')).toBe('dark');
    window.matchMedia = mm([]).fn;
    expect(resolveTheme('system')).toBe('light');
    expect(resolveTheme('dark')).toBe('dark');
  });
  it('a theme chosen on a key lets the key answer first; any other change is at once (D-276)', () => {
    vi.useFakeTimers();
    window.matchMedia = mm([]).fn;
    const theme = () => document.documentElement.dataset.theme;
    applyThemeAfterChoice('dark');
    expect(theme()).toBe('dark');
    themeChosen();
    applyThemeAfterChoice('light');
    expect(theme()).toBe('dark');
    vi.advanceTimersByTime(200);
    expect(theme()).toBe('light');
    // changed again before it was painted: only the last one is
    themeChosen();
    applyThemeAfterChoice('dark')();
    vi.advanceTimersByTime(200);
    expect(theme()).toBe('light');
    vi.useRealTimers();
  });
  it('applies the theme and the meta colour, and re-applies on an OS change', () => {
    const meta = Object.assign(document.createElement('meta'), { name: 'theme-color' });
    document.head.append(meta);
    window.matchMedia = mm([]).fn;
    expect(applyTheme('contrast')).toBe('contrast');
    expect(document.documentElement.dataset.theme).toBe('contrast');
    expect(meta.getAttribute('content')).toMatch(/^#/);
    const m = mm(['(prefers-color-scheme: dark)']);
    window.matchMedia = m.fn;
    const off = watchSystemTheme('system');
    expect(m.listeners.size).toBe(3);
    m.listeners.get('(prefers-color-scheme: dark)')!();
    expect(document.documentElement.dataset.theme).toBe('dark');
    off();
    expect(m.listeners.size).toBe(0);
    expect(watchSystemTheme('light')).toBeTypeOf('function');
    meta.remove();
  });
});

describe('classroom offer (doc 04 §10.1)', () => {
  const orig = window.matchMedia;
  afterEach(() => { window.matchMedia = orig; useSettings.setState({ classroomMode: false, classroomPromptSeen: false }); });
  it('is offered once, on a wide coarse screen only', () => {
    window.matchMedia = mm(['(pointer: coarse)']).fn;
    useSettings.setState({ classroomMode: false, classroomPromptSeen: false });
    Object.defineProperty(window, 'innerWidth', { value: 1920, configurable: true });
    expect(shouldOfferClassroom()).toBe(true);
    Object.defineProperty(window, 'innerWidth', { value: 1024, configurable: true });
    expect(shouldOfferClassroom()).toBe(false);
    Object.defineProperty(window, 'innerWidth', { value: 1920, configurable: true });
    useSettings.setState({ classroomPromptSeen: true });
    expect(shouldOfferClassroom()).toBe(false);
  });
  it('switching on asks for persistent storage; switching off does not', () => {
    const persist = vi.fn(() => Promise.resolve(true));
    Object.defineProperty(navigator, 'storage', { value: { persist }, configurable: true });
    setClassroomMode(true);
    expect(useSettings.getState().classroomMode).toBe(true);
    setClassroomMode(false);
    expect(useSettings.getState().classroomMode).toBe(false);
    expect(persist).toHaveBeenCalledTimes(1);
  });
});

describe('offline status (doc 11 §A.6–A.7)', () => {
  it('starts unavailable without service workers, ready after a precache, else preparing', () => {
    expect(initialOfflineState()).toBe('unavailable');
    Object.defineProperty(navigator, 'serviceWorker', { value: { controller: null }, configurable: true });
    expect(initialOfflineState()).toBe('preparing');
    localStorage.setItem(OFFLINE_KEY, 'build');
    expect(initialOfflineState()).toBe('ready');
    // @ts-expect-error test cleanup
    delete navigator.serviceWorker;
  });
  it('the store merges partial updates', () => {
    useOfflineStore.getState().set({ updateAvailable: true });
    expect(useOfflineStore.getState()).toMatchObject({ state: 'unknown', updateAvailable: true });
    useOfflineStore.getState().set({ updateAvailable: false });
  });
  const host = async () => new Response('', { headers: { 'content-type': 'text/javascript' } });
  it('?sw=off unregisters, clears caches and the marker, then reloads without the parameter', async () => {
    const replace = vi.fn();
    expect(swEscapeHatch({ href: 'https://x.test/a' } as Location)).toBe(false);
    const unregister = vi.fn(() => Promise.resolve(true));
    Object.defineProperty(navigator, 'serviceWorker', { value: { getRegistrations: () => Promise.resolve([{ unregister }]) }, configurable: true });
    const del = vi.fn(() => Promise.resolve(true));
    vi.stubGlobal('caches', { keys: () => Promise.resolve(['a', 'b']), delete: del });
    vi.stubGlobal('fetch', vi.fn(host));
    localStorage.setItem(OFFLINE_KEY, 'x');
    localStorage.setItem('poiana.progress.v1', 'kept');
    expect(swEscapeHatch({ href: 'https://x.test/joaca?sw=off&x=1#h', replace } as unknown as Location)).toBe(true);
    await vi.waitFor(() => expect(replace).toHaveBeenCalledWith('/joaca?x=1#h'));
    expect(unregister).toHaveBeenCalled();
    expect(del).toHaveBeenCalledTimes(2);
    expect(localStorage.getItem(OFFLINE_KEY)).toBeNull();
    expect(localStorage.getItem('poiana.progress.v1')).toBe('kept');
    vi.unstubAllGlobals();
    // @ts-expect-error test cleanup
    delete navigator.serviceWorker;
  });
  it('?sw=off still reloads when nothing can be cleared', async () => {
    const replace = vi.fn();
    vi.stubGlobal('caches', { keys: () => Promise.reject(new Error('no')) });
    vi.stubGlobal('fetch', vi.fn(host));
    swEscapeHatch({ href: 'https://x.test/?sw=off', replace } as unknown as Location);
    await vi.waitFor(() => expect(replace).toHaveBeenCalledWith('/'));
    vi.unstubAllGlobals();
  });
  it.each([
    ['no internet', () => Promise.reject(new TypeError('net'))],
    ['a sign-in page', async () => new Response('<html>Wi-Fi</html>', { headers: { 'content-type': 'text/html' } })],
    ['a host that is down', async () => new Response('', { status: 503, headers: { 'content-type': 'text/javascript' } })],
  ])('?sw=off with %s keeps the copy: it is all there is to open', async (_, answer) => {
    const replace = vi.fn(), del = vi.fn();
    vi.stubGlobal('caches', { keys: () => Promise.resolve(['a']), delete: del });
    vi.stubGlobal('fetch', vi.fn(answer));
    swEscapeHatch({ href: 'https://x.test/jocuri?sw=off', replace } as unknown as Location);
    await vi.waitFor(() => expect(replace).toHaveBeenCalledWith('/jocuri'));
    expect(del).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
});

describe('safe storage (doc 11 §A.7)', () => {
  it('moves an unreadable value aside and starts from defaults', () => {
    const st = safeStorage();
    localStorage.setItem('k', '{bad');
    expect(st.getItem('k')).toBeNull();
    expect(localStorage.getItem('k.corrupt')).toBe('{bad');
    expect(storageStatus.corrupt.has('k')).toBe(true);
    localStorage.setItem('k2', '{"x":1}');
    expect(st.getItem('k2')).toBeNull();
    st.setItem('k3', '{"state":{}}');
    expect(st.getItem('k3')).toBe('{"state":{}}');
    st.removeItem('k3');
    expect(st.getItem('k3')).toBeNull();
  });
  it('keeps writing to memory when the quota is full', () => {
    const st = safeStorage();
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('quota'); });
    st.setItem('q', '{"state":1}');
    expect(storageStatus.writeFailed).toBe(true);
    spy.mockRestore();
    storageStatus.writeFailed = false;
  });
  it('falls back to memory when localStorage is unavailable', () => {
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('denied'); });
    const st = safeStorage();
    spy.mockRestore();
    expect(storageStatus.available).toBe(false);
    st.setItem('m', '{"state":2}');
    expect(st.getItem('m')).toBe('{"state":2}');
    expect(localStorage.getItem('m')).toBeNull();
    st.removeItem('m');
    expect(st.getItem('m')).toBeNull();
    storageStatus.available = true;
  });
});

describe('voice script and system voice (doc 09 §3.3, §4)', () => {
  it('loads each language script on demand (the tests load Romanian up front)', async () => {
    const id = 'shared.retry.1';
    expect(voiceText(id, 'ro')).toBeTruthy();
    // until English arrives its captions fall back to the loaded Romanian script (never blank)
    expect(voiceText(id, 'en')).toBe(voiceText(id, 'ro'));
    await loadVoiceScript('en');
    await loadVoiceScript('ro');
    expect(voiceText(id, 'en')).toBeTruthy();
    expect(voiceText(id, 'en')).not.toBe(voiceText(id, 'ro'));
  });
  it('picks only a local voice of the language, waiting for the list if needed', async () => {
    expect(await findSystemVoice('ro')).toBeNull();
    let voices: Partial<SpeechSynthesisVoice>[] = [];
    let changed: () => void = () => {};
    const spoken: SpeechSynthesisUtterance[] = [];
    vi.stubGlobal('speechSynthesis', {
      getVoices: () => voices,
      addEventListener: (_: string, cb: () => void) => { changed = cb; },
      removeEventListener: () => {},
      speak: (u: SpeechSynthesisUtterance) => spoken.push(u),
    });
    vi.stubGlobal('SpeechSynthesisUtterance', class { text: string; constructor(t: string) { this.text = t; } });
    voices = [{ lang: 'ro_RO', localService: false, default: true }, { lang: 'ro-RO', localService: true, default: false, name: 'local' }];
    expect((await findSystemVoice('ro'))?.name).toBe('local');
    voices = [];
    const later = findSystemVoice('en');
    voices = [{ lang: 'en-GB', localService: true, default: true, name: 'gb' }];
    changed();
    expect((await later)?.name).toBe('gb');
    const done = vi.fn();
    speakWithSystemVoice('Salut', voices[0] as SpeechSynthesisVoice, 0.5, 'ro', done);
    expect(spoken[0]).toMatchObject({ text: 'Salut', lang: 'ro-RO', rate: 0.9, volume: 0.5 });
    spoken[0]!.onend!(new Event('end') as SpeechSynthesisEvent);
    expect(done).toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
});

describe('useOfflineStatus', () => {
  const played = (runs: number) => useGamificationStore.setState((s) => ({ data: { ...s.data, stats: { ...s.data.stats, runs } } }));
  beforeEach(() => played(1));
  it('reports ready, records the build and passes on a waiting update', async () => {
    await initI18n('ro');
    vi.doMock('../offline/copy', () => ({ moveNow: vi.fn(), followCopy: (on: { ready(): void; newer(): void }) => { on.ready(); on.newer(); return () => {}; } }));
    const { useOfflineStatus } = await import('../offline/useOfflineStatus');
    renderHook(() => useOfflineStatus());
    await act(async () => { await import('@/platform/gamification'); });
    expect(useOfflineStore.getState()).toMatchObject({ state: 'ready', updateAvailable: true });
    expect(localStorage.getItem(OFFLINE_KEY)).toBeTruthy();
    expect(useToasts.getState().queue.some((t) => t.id === 'offline-ready')).toBe(true);
    vi.doUnmock('../offline/copy');
  });
  it('holds the first-visit notice while a screen asks for quiet (the landing hero), then shows it', async () => {
    await initI18n('ro');
    vi.doMock('../offline/copy', () => ({ moveNow: vi.fn(), followCopy: (on: { ready(): void }) => { on.ready(); return () => {}; } }));
    const { useOfflineStatus } = await import('../offline/useOfflineStatus');
    const { useQuietNotices } = await import('@/ui/Toast');
    localStorage.removeItem(OFFLINE_KEY);
    useToasts.setState({ queue: [] });
    const quiet = renderHook(({ on }) => useQuietNotices(on), { initialProps: { on: true } });
    renderHook(() => useOfflineStatus());
    await act(async () => {});
    expect(useToasts.getState().queue.some((t) => t.id === 'offline-ready')).toBe(false);
    act(() => quiet.rerender({ on: false }));
    expect(useToasts.getState().queue.some((t) => t.id === 'offline-ready')).toBe(true);
    vi.doUnmock('../offline/copy');
  });

  it('says nothing to a child who has not played yet; once, as they come out of their first game', async () => {
    await initI18n('ro');
    vi.doMock('../offline/copy', () => ({ moveNow: vi.fn(), followCopy: (on: { ready(): void }) => { on.ready(); return () => {}; } }));
    const { useOfflineStatus } = await import('../offline/useOfflineStatus');
    localStorage.removeItem(OFFLINE_KEY);
    useToasts.setState({ queue: [] });
    played(0);
    renderHook(() => useOfflineStatus());
    await act(async () => { await import('@/platform/gamification'); });
    const told = () => useToasts.getState().queue.filter((t) => t.id === 'offline-ready').length;
    expect(told()).toBe(0);
    // the first game is started (the notices' host is paused in it): the notice waits in the queue for the way out
    const { ToastHost } = await import('@/ui/Toast');
    const host = render(createElement(ToastHost, { paused: true }));
    expect(told()).toBe(1);
    useToasts.setState({ queue: [] });
    host.rerender(createElement(ToastHost, { paused: false }));
    host.rerender(createElement(ToastHost, { paused: true }));
    expect(told()).toBe(0);
    vi.doUnmock('../offline/copy');
  });
});
