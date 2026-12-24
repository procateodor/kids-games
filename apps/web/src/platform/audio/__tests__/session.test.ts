import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AudioSleeper, IDLE_MS, setAmbientSession } from '../session';

/** D-182: the audio contexts sleep between sounds and while the page is hidden, so iOS shows no player for the app. */

class FakeContext {
  state: AudioContextState = 'running';
  suspend = vi.fn(async () => { this.state = 'suspended'; });
  resume = vi.fn(async () => { this.state = 'running'; });
}

const hide = (hidden: boolean) => {
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (hidden ? 'hidden' : 'visible') });
  document.dispatchEvent(new Event('visibilitychange'));
};

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); hide(false); });

describe('AudioSleeper', () => {
  it('sleeps once a sound and the idle time after it have passed, not before', async () => {
    const ctx = new FakeContext();
    const s = new AudioSleeper(() => ctx as unknown as AudioContext);
    s.awake(400);
    await vi.advanceTimersByTimeAsync(400 + IDLE_MS - 1);
    expect(ctx.suspend).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(ctx.suspend).toHaveBeenCalledOnce();
    expect(s.asleep).toBe(true);
  });

  it('the next sound wakes it, and each sound pushes the sleep back', async () => {
    const ctx = new FakeContext();
    const s = new AudioSleeper(() => ctx as unknown as AudioContext);
    s.awake();
    await vi.advanceTimersByTimeAsync(IDLE_MS);
    expect(s.asleep).toBe(true);
    s.awake(100);
    expect(ctx.resume).toHaveBeenCalledOnce();
    await vi.advanceTimersByTimeAsync(0);
    expect(s.asleep).toBe(false);
    await vi.advanceTimersByTimeAsync(IDLE_MS);
    s.awake(100);
    await vi.advanceTimersByTimeAsync(IDLE_MS);
    expect(ctx.suspend).toHaveBeenCalledOnce();
    await vi.advanceTimersByTimeAsync(100);
    expect(ctx.suspend).toHaveBeenCalledTimes(2);
  });

  it('waits while something of unknown length is still sounding', async () => {
    const ctx = new FakeContext();
    let busy = true;
    const s = new AudioSleeper(() => ctx as unknown as AudioContext, () => busy);
    s.awake();
    await vi.advanceTimersByTimeAsync(IDLE_MS * 3);
    expect(ctx.suspend).not.toHaveBeenCalled();
    busy = false;
    await vi.advanceTimersByTimeAsync(IDLE_MS);
    expect(ctx.suspend).toHaveBeenCalledOnce();
  });

  it('sleeps at once when the page is hidden or left, and stops listening when told', async () => {
    const ctx = new FakeContext();
    const s = new AudioSleeper(() => ctx as unknown as AudioContext);
    const stop = s.watch();
    s.awake(5000);
    hide(true);
    expect(ctx.suspend).toHaveBeenCalledOnce();
    hide(false);
    s.awake();
    await vi.advanceTimersByTimeAsync(0);
    window.dispatchEvent(new Event('pagehide'));
    expect(ctx.suspend).toHaveBeenCalledTimes(2);
    stop();
    s.awake(5000);
    await vi.advanceTimersByTimeAsync(0);
    hide(true);
    expect(ctx.suspend).toHaveBeenCalledTimes(2);
  });

  it('does nothing without a context, and leaves a context the browser holds (not running) alone', async () => {
    expect(() => new AudioSleeper(() => null).awake()).not.toThrow();
    const ctx = new FakeContext();
    ctx.state = 'interrupted' as AudioContextState;
    const s = new AudioSleeper(() => ctx as unknown as AudioContext);
    s.sleep();
    expect(ctx.suspend).not.toHaveBeenCalled();
    expect(s.asleep).toBe(false);
  });
});

describe('a context the device has stopped (a call, another app)', () => {
  it.each(['interrupted', 'suspended'])('%s: the next sound wakes it, as it has run before', async (state) => {
    const ctx = new FakeContext();
    const s = new AudioSleeper(() => ctx as unknown as AudioContext);
    s.awake(100);
    ctx.state = state as AudioContextState;
    expect(s.asleep).toBe(true);
    s.awake(100);
    expect(ctx.resume).toHaveBeenCalledOnce();
  });

  it('one that never ran is left for a gesture to start', () => {
    const ctx = new FakeContext();
    ctx.state = 'suspended';
    const s = new AudioSleeper(() => ctx as unknown as AudioContext);
    s.awake(100);
    expect(s.asleep).toBe(false);
    expect(ctx.resume).not.toHaveBeenCalled();
  });

  it('a sound asked for while the context is on its way to sleep still wakes it', () => {
    const ctx = new FakeContext();
    ctx.suspend = vi.fn(async () => {});
    const s = new AudioSleeper(() => ctx as unknown as AudioContext);
    s.awake();
    s.sleep();
    s.awake(100);
    expect(ctx.resume).toHaveBeenCalledOnce();
  });
});

describe('setAmbientSession', () => {
  it("makes the page's audio session ambient, and is harmless where there is none", () => {
    expect(() => setAmbientSession()).not.toThrow();
    const session = { type: 'auto' };
    Object.defineProperty(navigator, 'audioSession', { configurable: true, value: session });
    setAmbientSession();
    expect(session.type).toBe('ambient');
    delete (navigator as { audioSession?: unknown }).audioSession;
  });
});
