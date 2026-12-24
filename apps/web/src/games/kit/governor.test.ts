import { beforeEach, describe, expect, it } from 'vitest';
import { createGovernor, giveWay, mix, pixelShare, resetGivingWay } from './run';

/** Feeds `n` frames, each `gap(i)` ms after the one before; the shares it asked for along the way. */
function feed(g: ReturnType<typeof createGovernor>, n: number, gap: (i: number) => number): number[] {
  const out: number[] = [];
  for (let i = 0; i < n; i++) { const s = g.frame(gap(i)); if (s !== null) out.push(s); }
  return out;
}

describe('the governor of the board\'s pixels (D-156)', () => {
  it('leaves a board that keeps its pace alone, at 60 and at 120 frames a second', () => {
    expect(feed(createGovernor(), 3000, () => 16.7)).toEqual([]);
    expect(feed(createGovernor(), 6000, () => 8.33)).toEqual([]);
  });

  it('is not moved by a hiccup now and then, nor by a pause', () => {
    // one frame in twenty late, and a long gap (the tab was left) every few seconds
    expect(feed(createGovernor(), 4000, (i) => (i % 400 === 399 ? 5000 : i % 20 === 0 ? 34 : 16.7))).toEqual([]);
  });

  it('asks for a quarter fewer pixels each way after four seconds of frames coming late, down to a half', () => {
    const g = createGovernor();
    feed(g, 60, () => 16.7);
    // every third frame takes two intervals: a third of them late
    const asked = feed(g, 4000, (i) => (i % 3 === 0 ? 33.4 : 16.7));
    expect(asked[0]).toBeCloseTo(0.75);
    expect(asked[asked.length - 1]).toBe(0.5);
    expect(Math.min(...asked)).toBe(0.5);
    // and once the frames come in time again it stays where it is
    expect(feed(g, 2000, () => 16.7)).toEqual([]);
  });

  it('`mix` is a point between two values', () => {
    expect(mix(2, 6, 0)).toBe(2);
    expect(mix(2, 6, 0.5)).toBe(4);
    expect(mix(2, 6, 1)).toBe(6);
  });

  /** Frames whose time depends on the share of the pixels asked for so far; the shares asked along the way. */
  function drive(n: number, gap: (share: number) => number): number[] {
    const g = createGovernor();
    const out: number[] = [];
    let share = 1;
    for (let i = 0; i < n; i++) { const s = g.frame(gap(share)); if (s !== null) { share = s; out.push(s); } }
    return out;
  }

  it('gives a device that is slow from the first frame fewer pixels, while that makes its frames quicker (D-158)', () => {
    // drawing is the cost: 40 ms a frame at all the pixels, 30 at 70 %, 18 at a half
    const asked = drive(2000, (share) => (share > 0.9 ? 40 : share > 0.6 ? 30 : 18));
    expect(asked[0]).toBeCloseTo(0.7);
    expect(asked[1]).toBe(0.5);
    expect(asked).toHaveLength(2);
    // one step is enough where it brings the pace back
    expect(drive(2000, (share) => (share > 0.9 ? 33 : 16.7))).toEqual([0.7]);
  });

  it('gives the pixels back where fewer of them change nothing: a phone saving its battery shows 30 frames a second', () => {
    expect(drive(3000, () => 33.3)).toEqual([0.7, 1]);
  });

  it('takes a 50 Hz screen for what it is', () => {
    expect(drive(3000, () => 20)).toEqual([]);
  });

  it('hears a device whose frames all take over an eighth of a second, the one that needs it most', () => {
    // (every one of them was taken for a pause, and nothing was ever done)
    const g = createGovernor();
    let share = 1;
    let ms = 0;
    while (share > 0.5 && ms < 20000) { const gap = 60 + 110 * share * share; const next = g.frame(gap); ms += gap; if (next !== null) share = next; }
    expect(share).toBe(0.5);
    expect(ms).toBeLessThan(9000);
  });

  it('still passes over one long gap among quick frames', () => {
    expect(feed(createGovernor(), 3000, (i) => (i % 150 === 149 ? 300 : 16.7))).toEqual([]);
  });
});

describe('giving way: the bar rests first, then the board has fewer pixels, and both are remembered', () => {
  beforeEach(resetGivingWay);
  const run = (game: string, n: number, gap: (i: number) => number) => { const out: number[] = []; for (let i = 0; i < n; i++) { const s = giveWay(game, gap(i)); if (s !== null) out.push(s); } return out; };

  it('touches no pixel where resting the bar was enough', () => {
    // slow until the friend in the bar stands still, then in time
    let rested = 0;
    for (let i = 0; i < 40; i++) expect(giveWay('a', 33)).toBeNull();
    for (let i = 0; i < 1000; i++) if (giveWay('a', 16.7) !== null) rested++;
    expect(rested).toBe(0);
    expect(pixelShare('a')).toBe(1);
  });

  it('lowers the pixels where frames still come late, for that game alone, and starts there the next time', () => {
    expect(run('a', 400, (i) => (i < 80 ? 33 : 18))).toEqual([0.7]);
    expect(pixelShare('a')).toBe(0.7);
    expect(pixelShare('b')).toBe(1);
    // the next level: nothing is tried anew, nothing goes back
    expect(run('a', 2000, () => 18)).toEqual([]);
    expect(pixelShare('a')).toBe(0.7);
  });
});
