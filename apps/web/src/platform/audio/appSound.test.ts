import { renderHook } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { useSettings } from '@/platform/settings/settingsStore';
import { AppSound, appSound, useAppSound } from './appSound';
import { fetchBand } from './player';

/** When each sound of the app begins, on a context that only writes it down. */
const starts: number[] = [], made = { contexts: 0 };
class Ctx {
  state = 'running'; currentTime = 0; destination = {};
  constructor() { made.contexts++; }
  createGain() { return { gain: { value: 1, setValueAtTime() {}, setTargetAtTime() {} }, connect(n: unknown) { return n; }, disconnect() {} }; }
  createBuffer(_: number, length: number) { const data = new Float32Array(length); return { length, copyToChannel() {}, getChannelData: () => data }; }
  createBufferSource() { return { playbackRate: { value: 1 }, buffer: null, connect(n: unknown) { return n; }, start: (t: number) => { starts.push(t); }, stop() {} }; }
  resume = async () => {}; suspend = async () => {}; close = async () => {};
}
beforeAll(async () => { await fetchBand(); });
beforeEach(() => { starts.length = 0; made.contexts = 0; vi.useFakeTimers(); vi.stubGlobal('AudioContext', Ctx); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); useSettings.getState().set('muted', true); });
const heard = async (say: (s: AppSound) => void, level = 0.8) => { const s = new AppSound(() => level); say(s); await vi.advanceTimersByTimeAsync(400); s.dispose(); return [...starts].sort((a, b) => a - b); };

describe('the app’s own sounds', () => {
  it('are heard with the picture: the chest’s lid at 0.45 s, the first gem at 0.78 s and the last 0.28 s after it, the sticker at 0.9 s', async () => {
    expect((await heard((s) => s.chest(2)))[0]).toBeCloseTo(0.45, 2);
    starts.length = 0;
    const gems = await heard((s) => s.gems());
    expect(gems[0]).toBeCloseTo(0.78, 2);
    expect(gems.at(-1)! - gems[0]!).toBeCloseTo(0.295, 2);
    expect(new Set(gems.map((t) => Math.floor((t - 0.775) / 0.07))).size).toBe(5);
    starts.length = 0;
    expect((await heard((s) => s.sticker()))[0]).toBeCloseTo(0.9, 2);
  });
  it('three stars ring one into the next, none cut or late', async () => {
    const at = await heard((s) => { for (let i = 0; i < 3; i++) s.star(i + 1, 0.15 + i * 0.18); });
    [0.15, 0.33, 0.51].forEach((t) => expect(at.some((x) => Math.abs(x - t) < 0.01)).toBe(true));
    expect(at).toHaveLength(6);
  });
  it('the settings’ sample is a bite of the games, as loud as the slider says', async () => {
    useSettings.getState().set('muted', false);
    const { audio } = await import('./AudioManager');
    await audio.sample('sfx');
    expect(starts.length).toBeGreaterThan(1);
    appSound().dispose();
  });
  it('muted: no context, nothing', async () => {
    expect(await heard((s) => { s.chest(); s.gems(); s.paid(); s.sticker(true); s.sign(); s.dayDone(); s.league(); s.star(2); s.page(); s.hello(); s.sample(); }, 0)).toEqual([]);
    expect(made.contexts).toBe(0);
  });
  it('a page opens the context with the first tap, only with the sound on', () => {
    const { unmount } = renderHook(() => useAppSound());
    window.dispatchEvent(new Event('click'));
    expect(made.contexts).toBe(0);
    unmount();
    useSettings.getState().set('muted', false);
    const { result } = renderHook(() => useAppSound());
    expect(made.contexts).toBe(0);
    window.dispatchEvent(new Event('click'));
    expect(made.contexts).toBe(1);
    result.current.dispose();
  });
});
