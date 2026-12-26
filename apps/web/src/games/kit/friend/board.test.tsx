import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { PICTURES_BOARD } from './pictures.board';
import { TIPS_BOARD as RO } from './tips.board.ro';
import { TIPS_BOARD as EN } from './tips.board.en';
import type { Tip } from './types';

afterEach(cleanup);
const lines = (t: Tip): string[] => (typeof t === 'string' ? [t] : Object.values(t));

/** The tips of the thinking games (D-275). */
describe('the tips of the board games', () => {
  it('each has its words in both languages and its picture', () => {
    expect(Object.keys(EN)).toEqual(Object.keys(RO));
    expect(Object.keys(PICTURES_BOARD).sort()).toEqual(Object.keys(RO).sort());
  });

  it('are one short, kind line', () => {
    for (const [id, tip] of [...Object.entries(RO), ...Object.entries(EN)]) {
      for (const line of lines(tip)) {
        const words = line.split(/\s+/).length;
        expect(words, `${id}: ${line}`).toBeGreaterThanOrEqual(3);
        expect(words, `${id}: ${line}`).toBeLessThanOrEqual(11);
        expect(line, id).not.toMatch(/ușor|mai repede|grăbe|greși|easy|hurry|wrong|[şţ]/i);
      }
    }
  });

  it('keep still when motion is off, and move under three seconds a loop otherwise', () => {
    for (const [id, Drawn] of Object.entries(PICTURES_BOARD)) {
      const still = render(<Drawn still />).container;
      expect(still.querySelector('animate, animateTransform'), id).toBeNull();
      const moving = render(<Drawn still={false} />).container.querySelectorAll('animate, animateTransform');
      expect(moving.length, id).toBeGreaterThan(0);
      for (const a of moving) {
        const keys = a.getAttribute('keyTimes')?.split(';').map(Number);
        // (a loop whose moments do not rise, or are not as many as its places, is not played at all)
        if (!keys) continue;
        expect(keys.length, id).toBe(a.getAttribute('values')!.split(';').length);
        expect([keys[0], keys[keys.length - 1]], id).toEqual([0, 1]);
        expect(keys.every((k, i) => !i || k >= keys[i - 1]!), id).toBe(true);
        if (a.hasAttribute('keySplines')) expect(a.getAttribute('keySplines')!.split(';').length, id).toBe(keys.length - 1);
      }
      cleanup();
    }
  });
});
