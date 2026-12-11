import { averageFps, diagnosticsRequested, initPerf, LOW_FPS, resetPerfForTests, samplePerfOnce, SAMPLE_FRAMES, setPerfMode, usePerf } from '../perf';

/** A fake rAF that calls back synchronously-ish with a fixed frame interval. */
const fakeRaf = (interval: number, pauseAt = -1) => {
  let t = 1000;
  let n = 0;
  return (cb: FrameRequestCallback) => { n++; t += n === pauseAt ? 2000 : interval; queueMicrotask(() => cb(t)); return n; };
};

describe('low-performance mode (doc 11 §D.3.8)', () => {
  beforeEach(() => { resetPerfForTests(); });

  it('averages frame stamps', () => {
    expect(averageFps([0, 1000])).toBe(1);
    expect(averageFps(Array.from({ length: 61 }, (_, i) => i * 20))).toBeCloseTo(50);
    expect(averageFps([5])).toBe(0);
  });
  it('a fast device stays normal; it is measured once, and nothing is stored', async () => {
    expect(await samplePerfOnce(fakeRaf(1000 / 60))).toBeCloseTo(60);
    expect(document.documentElement.dataset.perf).toBeUndefined();
    expect(usePerf.getState()).toMatchObject({ mode: 'normal', sampledFps: 60 });
    expect(await samplePerfOnce(fakeRaf(50))).toBeNull();                   // once per app load
    expect(localStorage.length + sessionStorage.length).toBe(0);
  });
  it(`under ${LOW_FPS} fps over ${SAMPLE_FRAMES} frames sets data-perf="low"`, async () => {
    expect(await samplePerfOnce(fakeRaf(25))).toBeCloseTo(40);
    expect(document.documentElement.dataset.perf).toBe('low');
    expect(usePerf.getState()).toMatchObject({ mode: 'low', sampledFps: 40 });
  });
  it('a pause over a second throws the sample away so the next level tries again', async () => {
    expect(await samplePerfOnce(fakeRaf(16, 10))).toBeNull();
    expect(usePerf.getState().sampledFps).toBeNull();
    expect(await samplePerfOnce(fakeRaf(16))).not.toBeNull();
  });
  it('?perf= forces a mode only in development builds and stops the sampler', async () => {
    initPerf('?perf=low', false);
    expect(document.documentElement.dataset.perf).toBeUndefined();
    initPerf('?perf=low', true);
    expect(document.documentElement.dataset.perf).toBe('low');
    expect(await samplePerfOnce(fakeRaf(16))).toBeNull();
    setPerfMode('normal');
    expect(document.documentElement.dataset.perf).toBeUndefined();
  });
  it('?diag=1 is remembered until reload; ?diag=0 forgets it', () => {
    expect(diagnosticsRequested('')).toBe(false);
    expect(diagnosticsRequested('?diag=1')).toBe(true);
    expect(diagnosticsRequested('?x=1')).toBe(true);
    expect(diagnosticsRequested('?diag=0')).toBe(false);
    expect(diagnosticsRequested('')).toBe(false);
  });
});
