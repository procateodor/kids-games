import { act, renderHook } from '@testing-library/react';
import { useEventQueue } from '../host/useEventQueue';

type E = { type: string };
const flush = () => act(async () => { await vi.runAllTimersAsync(); });

describe('event queue (doc 05 §6.4)', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('plays events in order, commits `show` just before its event, then drains', async () => {
    const { result } = renderHook(() => useEventQueue<number, E>());
    const log: string[] = [];
    result.current.registerDirector(async (e) => { log.push(`play ${e.type}`); await new Promise((r) => setTimeout(r, 100)); });
    act(() => {
      void result.current.push([{ type: 'a' }, { type: 'b', show: 7 }], (s) => log.push(`show ${s}`), () => log.push('drained'));
    });
    expect(result.current.busy).toBe(true);
    await flush();
    expect(log).toEqual(['play a', 'show 7', 'play b', 'drained']);
    expect(result.current.busy).toBe(false);
  });

  it('reset aborts at the next await: nothing more plays and onDrained never runs', async () => {
    const { result } = renderHook(() => useEventQueue<number, E>());
    const log: string[] = [];
    result.current.registerDirector(async (e, signal) => {
      log.push(e.type);
      await new Promise<void>((r) => { const id = setTimeout(r, 1000); signal.addEventListener('abort', () => { clearTimeout(id); r(); }); });
    });
    act(() => { void result.current.push([{ type: 'a' }, { type: 'b' }], () => {}, () => log.push('drained')); });
    act(() => result.current.reset());
    await flush();
    expect(log).toEqual(['a']);
    expect(result.current.busy).toBe(false);
  });

  it('the watchdog releases a stuck event after 5 s × speed', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { result } = renderHook(() => useEventQueue<number, E>(1.6));
    const drained = vi.fn();
    result.current.registerDirector(() => new Promise(() => {}));
    act(() => { void result.current.push([{ type: 'stuck' }], () => {}, drained); });
    await act(async () => { await vi.advanceTimersByTimeAsync(7999); });
    expect(drained).not.toHaveBeenCalled();
    await act(async () => { await vi.advanceTimersByTimeAsync(2); });
    expect(drained).toHaveBeenCalledOnce();
    warn.mockRestore();
  });
});
