import { create } from 'zustand';

/**
 * Low-performance mode (doc 11 §D.3.8). During the first level after load a sampler measures 60 animation frames;
 * an average under 45 fps sets `data-perf="low"` on `<html>` until the app is reloaded. Gameplay never changes:
 * ambient loops pause while the queue plays, parallax stops, confetti halves, hops lose squash and stretch.
 * Nothing is stored: doc 11 §A.7 lists every key the app may write, and this state is not one of them.
 */
export const SAMPLE_FRAMES = 60;
export const LOW_FPS = 45;

export type PerfMode = 'normal' | 'low';
interface PerfStore {
  mode: PerfMode;
  /** The sampler's average, rounded; null until measured. Shown on the diagnostics panel (doc 11 §D.4). */
  sampledFps: number | null;
  /** True when the mode came from `?perf=` in a development build, which turns the sampler off. */
  forced: boolean;
}
export const usePerf = create<PerfStore>()(() => ({ mode: 'normal', sampledFps: null, forced: false }));

export function setPerfMode(mode: PerfMode): void {
  const html = document.documentElement;
  if (mode === 'low') html.dataset.perf = 'low'; else delete html.dataset.perf;
  usePerf.setState({ mode });
}

/** Frames per second from consecutive frame timestamps. */
export function averageFps(stamps: number[]): number {
  if (stamps.length < 2) return 0;
  return ((stamps.length - 1) * 1000) / (stamps[stamps.length - 1]! - stamps[0]!);
}

/** Development and end-to-end builds accept `?perf=low|normal` at start-up, which also turns the sampler off. */
export function initPerf(search = typeof location === 'undefined' ? '' : location.search, devTools = false): void {
  const forced = devTools ? new URLSearchParams(search).get('perf') : null;
  if (forced === 'low' || forced === 'normal') {
    setPerfMode(forced);
    usePerf.setState({ forced: true });
  }
}

let started = false;

/**
 * Measures once per app load. A sample taken while the tab is hidden, or broken by a pause of over a second,
 * is thrown away and the next level tries again. Resolves with the average, or null when nothing was decided.
 */
export function samplePerfOnce(rafImpl?: (cb: FrameRequestCallback) => number): Promise<number | null> {
  const st = usePerf.getState();
  const raf = rafImpl ?? (typeof requestAnimationFrame === 'function' ? requestAnimationFrame : null);
  if (started || st.forced || st.sampledFps !== null || !raf || typeof document === 'undefined' || document.hidden) return Promise.resolve(null);
  started = true;
  return new Promise((resolve) => {
    const stamps: number[] = [];
    const frame = (t: number) => {
      if (document.hidden || (stamps.length && t - stamps[stamps.length - 1]! > 1000)) { started = false; resolve(null); return; }
      stamps.push(t);
      if (stamps.length <= SAMPLE_FRAMES) { raf(frame); return; }
      const fps = averageFps(stamps);
      const mode: PerfMode = fps < LOW_FPS ? 'low' : 'normal';
      setPerfMode(mode);
      usePerf.setState({ sampledFps: Math.round(fps) });
      resolve(fps);
    };
    raf(frame);
  });
}

/** Test hook: forget that a sample ran. */
export function resetPerfForTests(): void {
  started = false;
  usePerf.setState({ mode: 'normal', sampledFps: null, forced: false });
  delete document.documentElement.dataset.perf;
}

let diagnostics = false;
/**
 * `?diag=1` on any shell URL shows the diagnostics panel in Settings (doc 11 §D.4) until the app is reloaded
 * without it; client-side navigation keeps it. Held in memory, like the performance mode.
 */
export function diagnosticsRequested(search = typeof location === 'undefined' ? '' : location.search): boolean {
  const p = new URLSearchParams(search).get('diag');
  if (p === '1') diagnostics = true;
  if (p === '0') diagnostics = false;
  return diagnostics;
}
