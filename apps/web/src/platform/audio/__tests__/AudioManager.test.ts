import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createElement, type ReactNode } from 'react';
import { renderHook } from '@testing-library/react';

/** Doc 09 §11, items 1–14 and 16–17, with Howler replaced by a fake that the test drives. */

class FakeHowl {
  static all: FakeHowl[] = [];
  static failing = new Set<string>();
  static started: string[] = [];
  src: string;
  loaded = false;
  unloaded = false;
  vol = 1;
  lastVolume: number | undefined;
  active = new Set<number>();
  private handlers = new Map<string, () => void>();
  private next = 0;
  constructor(private o: { src: string[]; onload?: () => void; onloaderror?: () => void }) {
    this.src = o.src[0]!;
    FakeHowl.all.push(this);
    queueMicrotask(() => {
      if (FakeHowl.failing.has(this.src)) o.onloaderror?.();
      else { this.loaded = true; o.onload?.(); }
    });
  }
  play() { const id = ++this.next; this.active.add(id); FakeHowl.started.push(this.src); return id; }
  once(ev: string, fn: () => void) { this.handlers.set(ev, fn); }
  fire(ev: string) { const f = this.handlers.get(ev); this.handlers.delete(ev); if (ev === 'end') this.active.clear(); f?.(); }
  volume(v?: number) { if (v === undefined) return this.vol; this.vol = v; this.lastVolume = v; return undefined; }
  fade(_from: number, to: number) { this.vol = to; this.lastVolume = to; }
  stop() { this.active.clear(); }
  playing() { return this.active.size > 0; }
  rate() {}
  unload() { this.unloaded = true; }
  state() { return this.loaded ? 'loaded' : 'loading'; }
  static find(file: string) { return [...FakeHowl.all].reverse().find((h) => h.src.endsWith(file)); }
}

const entry = (file: string, durationMs = 1000) => ({ file, bytes: 100, durationMs, textHash: 'x', reviewed: true, stale: false });
const voiceBlock = (lang: 'ro' | 'en') => ({
  'shared.retry.1': entry(`voice/${lang}/shared.retry.1.mp3`),
  'nav-01.intro': entry(`voice/${lang}/nav-01.intro.mp3`),
  'nav-01.hint.1': entry(`voice/${lang}/nav-01.hint.1.mp3`),
  'nav-01.success': entry(`voice/${lang}/nav-01.success.mp3`),
  'nav-02.intro': entry(`voice/${lang}/nav-02.intro.mp3`),
  'nav-02.success': entry(`voice/${lang}/nav-02.success.mp3`),
  'nav.dir.up': entry(`voice/${lang}/nav.dir.up.mp3`, 400),
  'nav.dir.down': entry(`voice/${lang}/nav.dir.down.mp3`, 400),
});
const SFX = {
  'sfx.tap': entry('sfx/shared/tap.mp3', 100),
  'sfx.pick': entry('sfx/shared/pick.mp3', 100),
  'grid-navigation/hop': entry('sfx/grid-navigation/hop.mp3', 200),
  'number-balance/weigh': entry('sfx/number-balance/weigh.mp3', 200),
};

async function load({ english = true } = {}) {
  vi.resetModules();
  vi.doMock('howler', () => ({
    Howl: FakeHowl,
    Howler: { mute() {}, volume() { return 1; }, ctx: { state: 'running', resume: async () => {} } },
  }));
  vi.doMock('@/content/audio-manifest.json', () => ({
    default: { schemaVersion: 1, sfx: SFX, voice: english ? { ro: voiceBlock('ro'), en: voiceBlock('en') } : { ro: voiceBlock('ro') } },
  }));
  const mod = await import('../AudioManager');
  const settings = { muted: false, sfxVolume: 0.8, voiceVolume: 1, voiceEnabled: true, locale: 'ro' as const };
  mod.audio.configure(settings);
  return { audio: mod.audio, settings };
}

const level = (n: string) => ({ instruction: { voice: `${n}.intro` }, hints: [{ voice: `${n}.hint.1` }], success: { voice: `${n}.success` } });
const NAV_ENGINE = { voice: ['nav.dir.up', 'nav.dir.down'] };
const flush = () => new Promise<void>((r) => queueMicrotask(r));
const settledState = (p: Promise<void>) => {
  const s = { done: false };
  void p.then(() => { s.done = true; });
  return s;
};

beforeEach(() => { FakeHowl.all = []; FakeHowl.failing.clear(); FakeHowl.started = []; });
afterEach(() => { vi.useRealTimers(); vi.doUnmock('howler'); vi.doUnmock('@/content/audio-manifest.json'); });

describe('AudioManager', () => {
  it('1. speak resolves at once when muted, voice off, volume 0 or with no manifest entry', async () => {
    const { audio, settings } = await load();
    await audio.preloadLevel(level('nav-01'), NAV_ENGINE);
    for (const patch of [{ muted: true }, { voiceEnabled: false }, { voiceVolume: 0 }]) {
      audio.configure({ ...settings, ...patch });
      await audio.speak('nav-01.intro');
    }
    audio.configure(settings);
    await audio.speak('no-such.line');
    expect(FakeHowl.started).toEqual([]);
  });

  it('1. speak resolves at once while audio is locked', async () => {
    const { audio } = await load();
    const { Howler } = await import('howler');
    (Howler as unknown as { ctx: { state: string } }).ctx.state = 'suspended';
    await audio.speak('nav-01.intro');
    expect(FakeHowl.started).toEqual([]);
  });

  it('2. speak resolves on end, and through the watchdog at durationMs + 500', async () => {
    const { audio } = await load();
    await audio.preloadLevel(level('nav-01'), NAV_ENGINE);
    const a = settledState(audio.speak('nav-01.intro'));
    await flush();
    expect(a.done).toBe(false);
    FakeHowl.find('nav-01.intro.mp3')!.fire('end');
    await flush();
    expect(a.done).toBe(true);

    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] });
    const b = settledState(audio.speak('nav-01.intro'));
    await vi.advanceTimersByTimeAsync(1499);
    expect(b.done).toBe(false);
    await vi.advanceTimersByTimeAsync(2);
    expect(b.done).toBe(true);
  });

  it('3. normal interrupts; low is dropped under normal; low replaces low', async () => {
    const { audio } = await load();
    await audio.preloadLevel(level('nav-01'), NAV_ENGINE);
    const first = settledState(audio.speak('nav-01.intro'));
    const second = settledState(audio.speak('nav-01.hint.1'));
    await flush();
    expect(first.done).toBe(true);
    expect(second.done).toBe(false);
    const low = settledState(audio.speak('nav.dir.up', { priority: 'low' }));
    await flush();
    expect(low.done).toBe(true);
    expect(FakeHowl.started.at(-1)).toContain('nav-01.hint.1');
    audio.stopVoice();
    const l1 = settledState(audio.speak('nav.dir.up', { priority: 'low' }));
    const l2 = settledState(audio.speak('nav.dir.down', { priority: 'low' }));
    await flush();
    expect(l1.done).toBe(true);
    expect(l2.done).toBe(false);
    expect(FakeHowl.started.at(-1)).toContain('nav.dir.down');
  });

  it('4. enqueue starts the next line after the first ends; a third replaces and resolves the second', async () => {
    const { audio } = await load();
    await audio.preloadLevel(level('nav-01'), NAV_ENGINE);
    void audio.speak('nav-01.intro');
    const second = settledState(audio.speak('nav-01.hint.1', { enqueue: true }));
    const third = settledState(audio.speak('nav-01.success', { enqueue: true }));
    await flush();
    expect(second.done).toBe(true);
    expect(third.done).toBe(false);
    expect(FakeHowl.started.map((s) => s.split('/').pop())).toEqual(['nav-01.intro.mp3']);
    FakeHowl.find('nav-01.intro.mp3')!.fire('end');
    expect(FakeHowl.started.at(-1)).toContain('nav-01.success');
  });

  it('5. cooldownMs drops a repeat inside the window only', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] });
    const { audio } = await load();
    await audio.preloadLevel(level('nav-01'), NAV_ENGINE);
    void audio.speak('nav.dir.up', { cooldownMs: 1000 });
    FakeHowl.find('nav.dir.up.mp3')!.fire('end');
    void audio.speak('nav.dir.up', { cooldownMs: 1000 });
    expect(FakeHowl.started).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(1001);
    void audio.speak('nav.dir.up', { cooldownMs: 1000 });
    expect(FakeHowl.started).toHaveLength(2);
  });

  it('6. effects are ducked to half while a line plays and restored after end, stopVoice and the watchdog', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] });
    const { audio } = await load();
    await audio.preloadShared();
    await audio.preloadLevel(level('nav-01'), NAV_ENGINE);
    const tap = () => { audio.playSfx('sfx.tap'); return FakeHowl.find('tap.mp3')!.lastVolume; };
    expect(tap()).toBeCloseTo(0.8);
    void audio.speak('nav-01.intro');
    expect(tap()).toBeCloseTo(0.4);
    FakeHowl.find('nav-01.intro.mp3')!.fire('end');
    expect(tap()).toBeCloseTo(0.8);
    void audio.speak('nav-01.intro');
    audio.stopVoice();
    expect(tap()).toBeCloseTo(0.8);
    void audio.speak('nav-01.intro');
    expect(tap()).toBeCloseTo(0.4);
    await vi.advanceTimersByTimeAsync(1501);
    expect(tap()).toBeCloseTo(0.8);
  });

  it('7. playSfx: throttleMs ignores a second call; muted never plays', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] });
    const { audio, settings } = await load();
    await audio.preloadShared();
    audio.playSfx('sfx.pick', { throttleMs: 100 });
    audio.playSfx('sfx.pick', { throttleMs: 100 });
    expect(FakeHowl.started).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(101);
    audio.playSfx('sfx.pick', { throttleMs: 100 });
    expect(FakeHowl.started).toHaveLength(2);
    audio.configure({ ...settings, muted: true });
    audio.playSfx('sfx.tap');
    expect(FakeHowl.started).toHaveLength(2);
  });

  it('8. nextInGroup rotates 1, 2, 3, 1', async () => {
    const { audio } = await load();
    expect([1, 2, 3, 4].map(() => audio.nextInGroup('shared.retry', 3))).toEqual(['shared.retry.1', 'shared.retry.2', 'shared.retry.3', 'shared.retry.1']);
  });

  it('9. preloadLevel loads exactly the level, engine and shared lines and unloads the previous level', async () => {
    const { audio } = await load();
    await audio.preloadLevel(level('nav-01'), NAV_ENGINE);
    const names = () => FakeHowl.all.filter((h) => !h.unloaded).map((h) => h.src.split('/').pop()).sort();
    expect(names()).toEqual(['nav-01.hint.1.mp3', 'nav-01.intro.mp3', 'nav-01.success.mp3', 'nav.dir.down.mp3', 'nav.dir.up.mp3', 'shared.retry.1.mp3']);
    await audio.preloadLevel({ instruction: { voice: 'nav-02.intro' }, hints: [], success: { voice: 'nav-02.success' } }, NAV_ENGINE);
    expect(names()).toEqual(['nav-02.intro.mp3', 'nav-02.success.mp3', 'nav.dir.down.mp3', 'nav.dir.up.mp3', 'shared.retry.1.mp3']);
    expect(FakeHowl.find('nav-01.intro.mp3')!.unloaded).toBe(true);
  });

  it('10. a load error never rejects; the line then takes the caption route', async () => {
    const { audio } = await load();
    FakeHowl.failing.add('/audio/voice/ro/nav-01.intro.mp3');
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    await expect(audio.preloadLevel(level('nav-01'), NAV_ENGINE)).resolves.toBeUndefined();
    await audio.speak('nav-01.intro');
    expect(FakeHowl.started).toEqual([]);
    expect(warn).toHaveBeenCalledOnce();
    warn.mockRestore();
  });

  it('10. a play error marks the line failed and resolves the same call', async () => {
    const { audio } = await load();
    await audio.preloadLevel(level('nav-01'), NAV_ENGINE);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const p = settledState(audio.speak('nav-01.intro'));
    FakeHowl.find('nav-01.intro.mp3')!.fire('playerror');
    await flush();
    expect(p.done).toBe(true);
    await audio.speak('nav-01.intro');
    expect(FakeHowl.started).toHaveLength(1);
    warn.mockRestore();
  });

  it('11. muting during a line stops it and resolves its promise', async () => {
    const { audio, settings } = await load();
    await audio.preloadLevel(level('nav-01'), NAV_ENGINE);
    const p = settledState(audio.speak('nav-01.intro'));
    audio.configure({ ...settings, muted: true });
    await flush();
    expect(p.done).toBe(true);
  });

  it('13. stopAll resolves the current and the enqueued lines and stops sounding effects', async () => {
    const { audio } = await load();
    await audio.preloadShared();
    await audio.preloadLevel(level('nav-01'), NAV_ENGINE);
    audio.playSfx('sfx.tap');
    const a = settledState(audio.speak('nav-01.intro'));
    const b = settledState(audio.speak('nav-01.hint.1', { enqueue: true }));
    audio.stopAll();
    await flush();
    expect(a.done && b.done).toBe(true);
    expect(FakeHowl.find('tap.mp3')!.playing()).toBe(false);
  });

  it('16. switching to English unloads Romanian, repeats the last preload in English and stops the speaking line', async () => {
    const { audio, settings } = await load();
    await audio.preloadLevel(level('nav-01'), NAV_ENGINE);
    const ro = FakeHowl.all.filter((h) => h.src.includes('/voice/ro/'));
    const p = settledState(audio.speak('nav-01.intro'));
    audio.configure({ ...settings, locale: 'en' });
    await flush(); await flush();
    expect(p.done).toBe(true);
    expect(ro.every((h) => h.unloaded)).toBe(true);
    const en = FakeHowl.all.filter((h) => h.src.includes('/voice/en/')).map((h) => h.src.split('/').pop()).sort();
    expect(en).toContain('nav-01.intro.mp3');
    expect(en).toHaveLength(6);
    void audio.speak('nav-01.intro');
    expect(FakeHowl.started.at(-1)).toBe('/audio/voice/en/nav-01.intro.mp3');
  });

  it('17. with no English block, English lines take the caption route and never touch voice/ro', async () => {
    const { audio, settings } = await load({ english: false });
    audio.configure({ ...settings, locale: 'en' });
    await audio.preloadLevel(level('nav-01'), NAV_ENGINE);
    await audio.speak('nav-01.intro');
    expect(FakeHowl.started).toEqual([]);
    expect(FakeHowl.all.some((h) => h.src.includes('/voice/ro/') && !h.unloaded)).toBe(false);
  });
});

describe('useAudio and bindAudio', () => {
  it('12. inside AudioScope bare names gain the engine prefix; sfx.* names stay shared', async () => {
    const { audio } = await load();
    const { useAudio, AudioScope } = await import('../useAudio');
    const spy = vi.spyOn(audio, 'playSfx').mockImplementation(() => {});
    const wrapper = ({ children }: { children: ReactNode }) => createElement(AudioScope, { engineId: 'grid-navigation', children });
    const { result } = renderHook(() => useAudio(), { wrapper });
    result.current.playSfx('hop');
    result.current.playSfx('sfx.tap');
    result.current.playSfx('sfx.pick');
    expect(spy.mock.calls.map((c) => c[0])).toEqual(['grid-navigation/hop', 'sfx.tap', 'sfx.pick']);
  });

  it('14. bindAudio does nothing after abort and passes options through before', async () => {
    const { bindAudio } = await import('@/engine-kit/stage/play');
    const a = { playSfx: vi.fn(), speak: vi.fn(() => Promise.resolve()) };
    const live = new AbortController();
    const bound = bindAudio(a, live.signal);
    bound.sfx('hop', { rate: 1.2 });
    await bound.voice('nav.dir.up', { priority: 'low', cooldownMs: 300 });
    expect(a.playSfx).toHaveBeenCalledWith('hop', { rate: 1.2 });
    expect(a.speak).toHaveBeenCalledWith('nav.dir.up', { priority: 'low', cooldownMs: 300 });
    live.abort();
    bound.sfx('hop');
    await bound.voice('nav.dir.up');
    expect(a.playSfx).toHaveBeenCalledTimes(1);
    expect(a.speak).toHaveBeenCalledTimes(1);
  });
});
