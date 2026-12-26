import type { FC } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import * as ui from '@poiana/ui';
import { THINGS } from '@/screens/Games/growth';
import { ThingArt } from '@/screens/Games/Meadow';
import { inkOf } from './ink';

/** How much of the box a sign paints: the larger side's share, the smaller side's of the larger, and how far its middle is off (in shares of the box). */
function measure(svg: string) {
  const { ink, box } = inkOf(svg);
  const w = ink[2] - ink[0], h = ink[3] - ink[1], W = box[2] - box[0], H = box[3] - box[1];
  return { fills: Math.max(w / W, h / H), slim: Math.min(w, h) / Math.max(w, h), off: Math.max(Math.abs(ink[0] + ink[2] - box[0] - box[2]) / W, Math.abs(ink[1] + ink[3] - box[1] - box[3]) / H) / 2 };
}

/** Signs stand side by side in rows of one box size: what decides whether they look alike is how much of it each paints (D-268). */
describe('signs are of one size', () => {
  const icons = Object.entries(ui).filter(([name, it]) => /^[A-Z]\w+Icon$/.test(name) && name !== 'StatusIcon' && typeof it === 'function') as Array<[string, FC]>;
  it('finds them', () => { expect(icons.length).toBeGreaterThan(15); });
  it.each(icons)('%s fills nine tenths of its box and stands in its middle', (_, Icon) => {
    const { fills, off } = measure(renderToStaticMarkup(<Icon />));
    expect(fills).toBeGreaterThan(0.87);
    expect(fills).toBeLessThan(0.93);
    expect(off).toBeLessThan(0.015);
  });
  it.each(THINGS.map((t) => t.id))('the meadow’s %s fills a tile of its own', (id) => {
    const { fills, slim } = measure(renderToStaticMarkup(<ThingArt id={id} />));
    expect(fills).toBeGreaterThan(0.8);
    expect(fills).toBeLessThan(1.06);
    expect(slim).toBeGreaterThan(0.45);
  });
});
