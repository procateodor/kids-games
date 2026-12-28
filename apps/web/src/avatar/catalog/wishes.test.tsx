import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { Avatar, Scene } from '../Avatar';
import { DRAWERS, isWish, type DrawerId } from '../types';
import { WARDROBE } from '.';

/* The long wishes move a little, and only where motion is allowed. jsdom plays nothing, so the loops asked for are counted here. */
const { drawers, first } = WARDROBE;
const play = vi.fn(() => ({ cancel: vi.fn(), pause: vi.fn(), play: vi.fn() }));
const before = Element.prototype.animate;
beforeEach(() => {
  Element.prototype.animate = play as never;
  // (on the screen at once: off it nothing plays)
  vi.stubGlobal('IntersectionObserver', class {
    constructor(private seen: (entries: unknown[]) => void) {}
    observe(target: Element) { this.seen([{ target, isIntersecting: true }]); }
    unobserve() {}
    disconnect() {}
  });
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); Element.prototype.animate = before; });

const loops = (drawer: DrawerId, id: string, motion: boolean) => {
  play.mockClear();
  const look = { ...first, pieces: { ...first.pieces, [drawer]: id } };
  render(drawer === 'scene' ? <Scene look={look} motion={motion} /> : <Avatar look={look} motion={motion} />);
  cleanup();
  return play.mock.calls.length;
};

it.each(DRAWERS.flatMap((d) => drawers[d].filter(isWish).map((x) => [x.id, d] as const)))('%s moves with motion on and stands still with it off', (id, drawer) => {
  expect(loops(drawer, id, false)).toBe(0);
  expect(loops(drawer, id, true)).toBeGreaterThan(loops(drawer, drawer === 'scene' ? 'meadow' : 'none', true));
});
