import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEAD_ZONE, padPressed, readPad, type PadButton } from './gamepad';

const button = (pressed = false) => ({ pressed, touched: pressed, value: pressed ? 1 : 0 });
function pad(over: { axes?: number[]; down?: number[] } = {}) {
  const buttons = Array.from({ length: 16 }, (_, i) => button(over.down?.includes(i)));
  return { connected: true, axes: over.axes ?? [0, 0, 0, 0], buttons } as unknown as Gamepad;
}
const plug = (pads: Array<Gamepad | null>) => vi.stubGlobal('navigator', { ...navigator, getGamepads: () => pads });
const none = (): Record<PadButton, boolean> => ({ a: false, b: false, start: false, left: false, right: false, up: false, down: false });

describe('a gamepad', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('is null where there is none', () => {
    plug([null, null]);
    expect(readPad()).toBeNull();
    vi.stubGlobal('navigator', {});
    expect(readPad()).toBeNull();
  });

  it('reads the stick past its dead zone, and its keys', () => {
    plug([null, pad({ axes: [0.9, -0.6], down: [0, 9] })]);
    const p = readPad()!;
    expect(p.x).toBeCloseTo(0.9);
    expect(p.y).toBeCloseTo(-0.6);
    expect([p.a, p.b, p.start]).toEqual([true, false, true]);
    plug([pad({ axes: [DEAD_ZONE / 2, DEAD_ZONE / 2], down: [2] })]);
    const q = readPad()!;
    expect([q.x, q.y, q.b]).toEqual([0, 0, true]);
  });

  it('lets the cross of four keys stand in for the stick', () => {
    plug([pad({ axes: [0.9, 0], down: [14, 12] })]);
    const p = readPad()!;
    expect([p.x, p.y]).toEqual([-1, -1]);
    plug([pad({ down: [15, 13] })]);
    const q = readPad()!;
    expect([q.x, q.y]).toEqual([1, 1]);
  });

  it('reports a key once each time it goes down', () => {
    const was = none();
    plug([pad({ down: [0], axes: [1, 0] })]);
    expect([...padPressed(readPad()!, was)].sort()).toEqual(['a', 'right']);
    expect([...padPressed(readPad()!, was)]).toEqual([]);
    plug([pad()]);
    expect([...padPressed(readPad()!, was)]).toEqual([]);
    plug([pad({ down: [0, 1, 9], axes: [-1, 1] })]);
    expect([...padPressed(readPad()!, was)].sort()).toEqual(['a', 'b', 'down', 'left', 'start']);
    plug([pad({ axes: [0, -1] })]);
    expect([...padPressed(readPad()!, was)]).toEqual(['up']);
  });
});
