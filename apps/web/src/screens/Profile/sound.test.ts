import { afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { fetchBand } from '@/platform/audio/player';
import { DressingSound } from './dressingSound';

/* The page's own few sounds: none while muted, and nothing left running once the page is gone. */
const made: { notes: number; closed: boolean }[] = [];
class Ctx {
  state = 'running'; currentTime = 0; destination = {};
  private readonly log = { notes: 0, closed: false };
  constructor() { made.push(this.log); }
  private param = () => ({ value: 1, setValueAtTime() {}, setTargetAtTime() {} });
  createGain() { return { gain: this.param(), connect: (x: unknown) => x, disconnect() {} }; }
  createBuffer(_: number, length: number) { const data = new Float32Array(length); return { length, copyToChannel() {}, getChannelData: () => data }; }
  createBufferSource() { return { playbackRate: this.param(), buffer: null, connect: (x: unknown) => x, start: () => { this.log.notes += 1; }, stop() {} }; }
  close() { this.log.closed = true; return Promise.resolve(); }
  suspend() { return Promise.resolve(); }
}
beforeAll(async () => { await fetchBand(); });
beforeEach(() => { made.length = 0; vi.useFakeTimers(); vi.stubGlobal('AudioContext', Ctx); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

it('muted, it does not even wake the device’s sound; heard, it uses one context and closes it at the end', async () => {
  let level = 0;
  const sound = new DressingSound(() => level);
  sound.wear();
  expect(made).toEqual([]);
  level = 1;
  sound.wear(); sound.win();
  await vi.advanceTimersByTimeAsync(500);
  expect(made).toHaveLength(1);
  expect(made[0]!.notes).toBeGreaterThanOrEqual(6);
  sound.dispose();
  expect(made[0]!.closed).toBe(true);
});

it.each(['wear', 'off', 'paint', 'open', 'mix', 'hello', 'win'] as const)('%s is heard', async (cue) => {
  const sound = new DressingSound(() => 1);
  sound[cue]();
  await vi.advanceTimersByTimeAsync(500);
  expect(made[0]!.notes).toBeGreaterThan(0);
  sound.dispose();
});
