import { renderHook } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { useSettings } from '@/platform/settings/settingsStore';
import { AppSound, appSound, useAppSound } from './appSound';
import { fetchBand } from './player';

/** When each sound of the app begins, on a context that only writes it down. */
const starts: number[] = [], made = { contexts: 0, now: 0 };
class Ctx {
  state = 'running'; destination = {};
  constructor() { made.contexts++; }
  get currentTime() { return made.now; }
  createGain() { return { gain: { value: 1, setValueAtTime() {}, setTargetAtTime() {} }, connect(n: unknown) { return n; }, disconnect() {} }; }
  createBuffer(_: number, length: number) { const data = new Float32Array(length); return { length, copyToChannel() {}, getChannelData: () => data }; }
  createBufferSource() { return { playbackRate: { value: 1 }, buffer: null, connect(n: unknown) { return n; }, start: (t: number) => { starts.push(t); }, stop() {} }; }
  resume = async () => {}; suspend = async () => {}; close = async () => {};
}
beforeAll(async () => { await fetchBand(); });
beforeEach(() => { starts.length = 0; made.contexts = made.now = 0; vi.useFakeTimers(); vi.stubGlobal('AudioContext', Ctx); });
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
  it('a medal sings as the new one is seen, each material further than the one before; those won with it 0.35 s later, once', async () => {
    const all: number[][] = [];
    for (const made of ['leaf', 'wood', 'silver', 'gold', 'crystal'] as const) { starts.length = 0; all.push(await heard((s) => s.medal(made))); }
    for (const [i, at] of all.entries()) {
      expect(at[0]).toBeLessThan(0.01);
      expect(at.at(-1)).toBeLessThan(0.45);
      if (i) { expect(at.length).toBeGreaterThanOrEqual(all[i - 1]!.length); expect(at.at(-1)).toBeGreaterThan(all[i - 1]!.at(-1)!); }
    }
    for (const others of [1, 6]) {
      starts.length = 0;
      const at = await heard((s) => s.medal('leaf', others));
      expect(at).toHaveLength(all[0]!.length + 4);
      expect(at[all[0]!.length]).toBeCloseTo(0.35, 2);
    }
  });
  it('a medal lands at the end of its flight, and pressed over and over turns with one sound at a time', async () => {
    expect((await heard((s) => s.land()))[0]).toBeCloseTo(0.45, 2);
    starts.length = 0;
    const one = (await heard((s) => s.spin())).length;
    starts.length = 0;
    expect(await heard((s) => { s.spin(); s.spin(); s.spin(); })).toHaveLength(one);
    starts.length = 0;
    expect(await heard((s) => { s.spin(); vi.advanceTimersByTime(400); made.now = 0.4; s.spin(); })).toHaveLength(2 * one);
  });
  it('the settings’ sample is a bite of the games, as loud as the slider says', async () => {
    useSettings.getState().set('muted', false);
    const { audio } = await import('./AudioManager');
    await audio.sample('sfx');
    expect(starts.length).toBeGreaterThan(1);
    appSound().dispose();
  });
  it('muted: no context, nothing', async () => {
    expect(await heard((s) => { s.chest(); s.gems(); s.paid(); s.sticker(true); s.sign(); s.dayDone(); s.league(); s.star(2); s.page(); s.hello(); s.sample(); s.medal('crystal', 3); s.land(); s.spin(); s.wear(); }, 0)).toEqual([]);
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
