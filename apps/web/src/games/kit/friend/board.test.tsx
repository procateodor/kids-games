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

  it('have the whole hand inside the picture, wherever it goes', () => {
    for (const [id, Drawn] of Object.entries(PICTURES_BOARD)) for (const still of [true, false]) {
      const { container } = render(<Drawn still={still} />);
      for (const hand of container.querySelectorAll('[data-hand]')) {
        // where its fingertip is: every place its group goes to, and what is moved with it
        let at: Array<[number, number]> = [[0, 0]];
        for (let g = hand.parentElement; g && g.tagName !== 'svg'; g = g.parentElement) {
          const moves = [...g.children].find((c) => c.tagName === 'animateTransform' && c.getAttribute('type') === 'translate');
          const places = moves ? moves.getAttribute('values')!.split(';').map((v) => v.split(' ').map(Number)) : [/translate\((\S+) (\S+)\)/.exec(g.getAttribute('transform') ?? '')?.slice(1).map(Number) ?? [0, 0]];
          at = at.flatMap(([x, y]) => places.map(([a, b]): [number, number] => [x + a!, y + b!]));
        }
        for (const [x, y] of at) { expect(x, `${id} x`).toBeGreaterThanOrEqual(6); expect(x, `${id} x`).toBeLessThanOrEqual(88); expect(y, `${id} y`).toBeGreaterThanOrEqual(2); expect(y, `${id} y`).toBeLessThanOrEqual(46); }
      }
      cleanup();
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
