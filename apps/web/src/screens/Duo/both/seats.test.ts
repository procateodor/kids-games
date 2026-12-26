import { describe, expect, it } from 'vitest';
import { boxOf, fitsSeat, seatOn, seatsFor } from './seats';

describe('which screens two can play on at once', () => {
  it('every tablet, the way that suits how it is held first', () => {
    for (const [w, h] of [[1024, 768], [1180, 820], [1280, 800], [1133, 744]] as const) expect(seatsFor(w, h, true), `${w}x${h}`).toEqual(['side', 'face']);
    for (const [w, h] of [[768, 1024], [820, 1180], [800, 1280], [744, 1133]] as const) expect(seatsFor(w, h, true), `${w}x${h}`).toEqual(['face', 'side']);
  });
  it('no phone, whichever way up', () => {
    for (const [w, h] of [[320, 568], [390, 844], [430, 932], [440, 956]] as const) {
      expect(seatsFor(w, h, true)).toEqual([]);
      expect(seatsFor(h, w, true)).toEqual([]);
    }
  });
  it('a small tablet only in the way it has room for', () => {
    expect(seatsFor(601, 962, true)).toEqual(['face']);
    expect(seatsFor(962, 601, true)).toEqual(['side']);
  });
  it('a laptop does not lie between two', () => expect(seatsFor(1440, 900, false)).toEqual(['side']));
  it('what they chose holds while it fits', () => {
    expect(seatOn('face', ['side', 'face'])).toBe('face');
    expect(seatOn('face', ['side'])).toBe('side');
    expect(seatOn(undefined, [])).toBeUndefined();
    expect(fitsSeat('face', 932, 430)).toBe(false);
  });
  it('the halves are of one size, and never over one another', () => {
    for (const seat of ['side', 'face'] as const) for (const [w, h] of [[1024, 768], [801, 1281]] as const) {
      const [a, b] = [boxOf('left', seat, w, h), boxOf('right', seat, w, h)];
      expect([a.w, a.h]).toEqual([b.w, b.h]);
      if (seat === 'side') expect(b.x).toBeGreaterThan(a.x + a.w); else expect(a.y).toBeGreaterThan(b.y + b.h);
      expect([a.turned, b.turned]).toEqual([false, seat === 'face']);
    }
  });
});
