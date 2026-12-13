import { act, renderHook } from '@testing-library/react';
import { vi } from 'vitest';
import { competencyOptions, rangeText } from '../catalog/competencies';
import type { LevelIndexEntry } from '../catalog/types';
import { allCompetencies, getCompetency, listBySource, sources } from '../curriculum/registry';
import { OFFLINE_KEY, initialOfflineState, swEscapeHatch, useOfflineStore } from '../offline/sw-register';
import { csvFileName, downloadCsv } from '../progress/csv';
import { setClassroomMode, shouldOfferClassroom } from '../settings/classroom';
import { useSettings } from '../settings/settingsStore';
import { applyTheme, resolveTheme, watchSystemTheme } from '../settings/theme';
import { safeStorage, storageStatus } from '../storage/safeStorage';
import { initI18n } from '../i18n/init';
import { useToasts } from '@/ui/toastStore';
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
  it('?sw=off unregisters, clears caches and the marker, then reloads without the parameter', async () => {
    const replace = vi.fn();
    expect(swEscapeHatch({ href: 'https://x.test/a' } as Location)).toBe(false);
    const unregister = vi.fn(() => Promise.resolve(true));
    Object.defineProperty(navigator, 'serviceWorker', { value: { getRegistrations: () => Promise.resolve([{ unregister }]) }, configurable: true });
    const del = vi.fn(() => Promise.resolve(true));
    vi.stubGlobal('caches', { keys: () => Promise.resolve(['a', 'b']), delete: del });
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
    swEscapeHatch({ href: 'https://x.test/?sw=off', replace } as unknown as Location);
    await vi.waitFor(() => expect(replace).toHaveBeenCalledWith('/'));
    vi.unstubAllGlobals();
  });
});

describe('curriculum registry and competence options', () => {
  it('lists sources and finds competences by id', () => {
    expect(sources.map((s) => s.id)).toEqual(['ro.et2019', 'ro.mem', 'ro.mat', 'ro.clr']);
    const first = allCompetencies()[0]!;
    expect(getCompetency(first.id)).toBe(first);
    expect(getCompetency('nope')).toBeUndefined();
    expect(listBySource().reduce((n, g) => n + g.items.length, 0)).toBe(allCompetencies().length);
  });
  it('merges levels per competence; direct wins over proposed; unknown refs fall back', () => {
    const ref = allCompetencies()[0]!.id;
    const lvl = (order: number, competencies: LevelIndexEntry['competencies']) => ({ order, competencies }) as LevelIndexEntry;
    const o = competencyOptions([
      lvl(1, [{ ref, alignment: 'proposed' }] as LevelIndexEntry['competencies']),
      lvl(2, [{ ref, alignment: 'direct' }, { ref: 'zz.unknown', alignment: 'proposed' }] as LevelIndexEntry['competencies']),
    ]);
    expect(o).toHaveLength(2);
    expect(o[0]).toMatchObject({ ref, levels: [1, 2], levelCount: 2, alignment: 'direct', sourceId: 'ro.et2019' });
    expect(o[1]).toMatchObject({ ref: 'zz.unknown', code: 'zz.unknown', text: null, sourceTitle: '', alignment: 'proposed' });
  });
  it('carries the verbatim Romanian text and the English gloss of Appendix A (doc 19 §5.5)', () => {
    const c = getCompetency('ro.mem.cp.2.1')!;
    expect(c.code).toBe('MEM · CP · 2.1');
    expect(c.text).toMatch(/\S/);
    expect(c.glossEn).toMatch(/\S/);
    expect(c.glossEn).not.toBe(c.text);
    expect(getCompetency('ro.et2019.A.2.2')).toMatchObject({ code: 'ET 2019 · A 2.2', grades: ['prescolar-3-5', 'prescolar-5-6'], page: 19 });
    expect(getCompetency('ro.mat.c3.3.1')!.code).toBe('MAT · III · 3.1');
    for (const x of allCompetencies()) expect(x.text, x.id).toBeTruthy();
  });
  it('writes level ranges', () => {
    expect(rangeText([3, 1, 2, 2, 5, 7, 8])).toBe('1–3, 5, 7–8');
    expect(rangeText([])).toBe('');
  });
});

describe('CSV download', () => {
  it('clicks a temporary link with the file name and revokes the URL later', () => {
    vi.useFakeTimers();
    const create = vi.fn(() => 'blob:x');
    const revoke = vi.fn();
    Object.assign(URL, { createObjectURL: create, revokeObjectURL: revoke });
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      expect(this.download).toBe('r.csv');
      expect(this.isConnected).toBe(true);
    });
    downloadCsv('a;b', 'r.csv');
    expect(click).toHaveBeenCalled();
    expect(document.querySelector('a[download]')).toBeNull();
    vi.advanceTimersByTime(1000);
    expect(revoke).toHaveBeenCalledWith('blob:x');
    expect(csvFileName()).toMatch(/\.csv$/);
    click.mockRestore();
    vi.useRealTimers();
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
    const id = 'bal.balanced';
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
  it('reports ready, records the build and passes on a waiting update', async () => {
    await initI18n('ro');
    vi.doMock('virtual:pwa-register/react', () => ({ useRegisterSW: () => ({ needRefresh: [true], offlineReady: [true], updateServiceWorker: vi.fn() }) }));
    const { useOfflineStatus } = await import('../offline/useOfflineStatus');
    renderHook(() => useOfflineStatus());
    await act(async () => {});
    expect(useOfflineStore.getState()).toMatchObject({ state: 'ready', updateAvailable: true });
    expect(localStorage.getItem(OFFLINE_KEY)).toBeTruthy();
    expect(useToasts.getState().queue.some((t) => t.id === 'offline-ready')).toBe(true);
    vi.doUnmock('virtual:pwa-register/react');
  });
  it('holds the first-visit notice while a screen asks for quiet (the landing hero), then shows it', async () => {
    await initI18n('ro');
    vi.doMock('virtual:pwa-register/react', () => ({ useRegisterSW: () => ({ needRefresh: [false], offlineReady: [true], updateServiceWorker: vi.fn() }) }));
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
    vi.doUnmock('virtual:pwa-register/react');
  });
});
