import { afterEach, describe, expect, it, vi } from 'vitest';
import { audio, variantsOf } from '../AudioManager';

/** The voice script's fallback and late arrival (review round 1), and the success lines' variants. */
describe('voice script', () => {
  afterEach(() => { vi.doUnmock('@/content/voice/lines.en.json'); vi.resetModules(); });

  it('a script that fails to load leaves the captions on the loaded one, and the next call tries again', async () => {
    vi.resetModules();
    vi.doMock('@/content/voice/lines.en.json', () => { throw new Error('offline'); });
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const voice = await import('../voice');
    await voice.loadVoiceScript('ro');
    await expect(voice.loadVoiceScript('en')).resolves.toBeUndefined();
    expect(warn).toHaveBeenCalled();
    // English is missing: the Romanian caption stands in rather than a blank banner
    expect(voice.voiceText('shared.retry.1', 'en')).toBe(voice.voiceText('shared.retry.1', 'ro'));
    expect(voice.voiceText('shared.retry.1', 'ro')).toBeTruthy();
    warn.mockRestore();
  });

  it('tells its subscribers when a script arrives, so captions drawn from it re-render', async () => {
    vi.resetModules();
    vi.doMock('@/content/voice/lines.en.json', () => ({ default: { lines: { 'shared.retry.1': 'Almost!' } } }));
    const voice = await import('../voice');
    const seen = vi.fn();
    const off = voice.subscribeVoiceScript(seen);
    const before = voice.voiceScriptVersion();
    await voice.loadVoiceScript('en');
    expect(seen).toHaveBeenCalledOnce();
    expect(voice.voiceScriptVersion()).toBe(before + 1);
    expect(voice.voiceText('shared.retry.1', 'en')).toBe('Almost!');
    off();
  });
});

describe('success line variants', () => {
  it('rotates through the variants the script has, never the same twice in a row', () => {
    const all = new Set(variantsOf('nav.success.a'));
    const picks = Array.from({ length: 6 }, () => audio.nextVariant('nav.success.a', (id) => all.has(id)));
    expect(picks).toEqual(['nav.success.a', 'nav.success.a.v2', 'nav.success.a.v3', 'nav.success.a', 'nav.success.a.v2', 'nav.success.a.v3']);
  });

  it('uses the variants that exist, and the key alone when there are none', () => {
    const some = new Set(['nav.success.b', 'nav.success.b.v3']);
    expect([1, 2, 3].map(() => audio.nextVariant('nav.success.b', (id) => some.has(id)))).toEqual(['nav.success.b', 'nav.success.b.v3', 'nav.success.b']);
    expect(audio.nextVariant('nav.success.c', () => false)).toBe('nav.success.c');
    expect(audio.nextVariant('nav.success.c', (id) => id === 'nav.success.c')).toBe('nav.success.c');
  });
});

describe('findSystemVoice', () => {
  afterEach(() => { vi.useRealTimers(); delete (window as { speechSynthesis?: unknown }).speechSynthesis; });

  it('when the timeout wins, the voiceschanged listener is removed (review round 2)', async () => {
    vi.useFakeTimers();
    const added = new Set<EventListener>();
    const synth = {
      getVoices: () => [],
      addEventListener: vi.fn((_: string, fn: EventListener) => { added.add(fn); }),
      removeEventListener: vi.fn((_: string, fn: EventListener) => { added.delete(fn); }),
    };
    Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true, writable: true });
    vi.stubGlobal('speechSynthesis', synth);
    const { findSystemVoice } = await import('../voice');
    const found = findSystemVoice('ro');
    expect(added.size).toBe(1);
    await vi.advanceTimersByTimeAsync(1500);
    await expect(found).resolves.toBeNull();
    expect(added.size).toBe(0);
    vi.unstubAllGlobals();
  });
});
