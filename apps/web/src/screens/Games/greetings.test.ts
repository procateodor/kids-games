import { describe, expect, it } from 'vitest';
import { CHARACTER_IDS } from '@poiana/ui';
import { greeting, guestOf } from './greetings';

describe('what a friend says on the way in', () => {
  it('not the same two days in a row, and the same all day', () => {
    const at = (d: number, h = 12) => new Date(2027, 2, d, h).getTime();
    for (const who of CHARACTER_IDS) {
      for (const locale of ['ro', 'en'] as const) {
        for (let d = 1; d < 60; d++) expect(greeting(who, at(d), locale)).not.toBe(greeting(who, at(d + 1), locale));
        expect(greeting(who, at(28, 0), locale)).toBe(greeting(who, at(28, 23), locale));
      }
    }
  });

  it('beside them another friend each day, never the same one twice in the picture; at night they sleep, and the sun is not there', () => {
    const at = (d: number, h: number) => new Date(2027, 2, d, h).getTime();
    for (const host of CHARACTER_IDS) {
      const week = Array.from({ length: 7 }, (_, d) => guestOf(host, at(d + 1, 12)));
      expect(week.map((g) => g.who)).not.toContain(host);
      expect(new Set(week.map((g) => g.who)).size).toBe(CHARACTER_IDS.length - 1);
      for (let d = 1; d < 30; d++) {
        expect(guestOf(host, at(d, 12)).who).not.toBe(guestOf(host, at(d + 1, 12)).who);
        const night = guestOf(host, at(d, 22));
        expect(night).toMatchObject({ pose: 'sleep' });
        expect(night.who).not.toBe('sori');
      }
    }
  });

  it('the guest never stands over the next thing and its number', () => {
    for (let d = 1; d < 5; d++) {
      const now = new Date(2027, 2, d, 12).getTime();
      expect(guestOf('oac', now, 'bridge').side).toBe('left');
      expect(guestOf('oac', now, 'hive').side).toBe('right');
    }
  });
});
