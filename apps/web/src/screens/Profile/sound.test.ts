import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { DressingSound } from './sound';

/* The page's own few sounds: none while muted, and nothing left running once the page is gone. */
const made: { notes: number; closed: boolean }[] = [];
class Ctx {
  state = 'running'; currentTime = 0; destination = {};
  private readonly log = { notes: 0, closed: false };
  constructor() { made.push(this.log); }
  private param = () => ({ setValueAtTime() {}, exponentialRampToValueAtTime() {} });
  createGain() { return { gain: this.param(), connect: (x: unknown) => x }; }
  createOscillator() { return { type: '', frequency: this.param(), connect: (x: unknown) => x, start: () => { this.log.notes += 1; }, stop() {} }; }
  close() { this.log.closed = true; return Promise.resolve(); }
  suspend() { return Promise.resolve(); }
}
beforeEach(() => { made.length = 0; vi.useFakeTimers(); vi.stubGlobal('AudioContext', Ctx); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

it('muted, it does not even wake the device’s sound; heard, it uses one context and closes it at the end', () => {
  let level = 0;
  const sound = new DressingSound(() => level);
  sound.wear();
  expect(made).toEqual([]);
  level = 1;
  sound.wear(); sound.win();
  expect(made).toEqual([{ notes: 6, closed: false }]);
  sound.dispose();
  expect(made[0]!.closed).toBe(true);
});
