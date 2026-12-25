import { afterEach, describe, expect, it, vi } from 'vitest';
import { DuoSound } from './sound';

/** A context that starts asleep, as one made while a finger is still down, and counts what it is asked to play. */
class Ctx {
  static made: Ctx[] = [];
  state = 'suspended';
  currentTime = 0;
  destination = {};
  started = 0;
  constructor() { Ctx.made.push(this); }
  resume = vi.fn(async () => { this.state = 'running'; });
  suspend = vi.fn(async () => { this.state = 'suspended'; });
  close = vi.fn(async () => { this.state = 'closed'; });
  private param = () => ({ setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() });
  createGain = () => ({ gain: this.param(), connect: (to: unknown) => to });
  createOscillator = () => ({ type: 'sine', frequency: this.param(), connect: (to: unknown) => to, start: () => { this.started++; }, stop: vi.fn() });
}

describe('the pond’s sounds', () => {
  afterEach(() => { vi.unstubAllGlobals(); Ctx.made = []; });

  it('make no context before a gesture, one after it, and nothing while the app is muted', () => {
    vi.stubGlobal('AudioContext', Ctx);
    let level = 0.5;
    const sound = new DuoSound(() => level);
    sound.call('left');
    expect(Ctx.made).toHaveLength(0);
    sound.unlock();
    sound.unlock();
    expect(Ctx.made).toHaveLength(1);
    const [ctx] = Ctx.made;
    expect(ctx!.resume).toHaveBeenCalled();
    sound.call('left');
    expect(ctx!.started).toBe(2);
    level = 0;
    sound.feast();
    expect(ctx!.started).toBe(2);
    sound.dispose();
    expect(ctx!.close).toHaveBeenCalled();
    sound.hop(1);
    expect(ctx!.started).toBe(2);
  });
});
