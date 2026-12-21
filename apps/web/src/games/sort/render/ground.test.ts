import { describe, expect, it } from 'vitest';
import { GroundRenderer, readGroundPalette } from './ground';
import { layoutFor } from './layout';

/** A canvas whose 2D context writes down every call it is given, with its arguments (jsdom has no 2D context). */
function recordingCanvas(log: Array<[string, unknown[]]>): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  const ctx = new Proxy({}, { get: (_, name) => (...args: unknown[]) => { log.push([String(name), args]); }, set: () => true });
  cv.getContext = (() => ctx) as unknown as HTMLCanvasElement['getContext'];
  return cv;
}

describe('the baskets stand on the meadow (D-178)', () => {
  it.each([[390, 640], [1104, 680]] as const)('a box of %d × %d: no cloth, card or frame under the baskets, a round of grass at each foot', (w, h) => {
    const log: Array<[string, unknown[]]> = [];
    const g = new GroundRenderer(recordingCanvas(log), readGroundPalette(document.body));
    const l = layoutFor(w, h, 5);
    g.setLayout(l);
    log.length = 0;
    g.resize(w, h, 1, { top: 120, right: 30, bottom: 84, left: 30 });
    // the cloth was the ground's one rounded rectangle, and its hem the one line drawn
    expect(log.some(([n]) => n === 'roundRect' || n === 'stroke')).toBe(false);
    // one round of grass at the foot of each basket, under its middle
    const feet = log.filter(([n, a]) => n === 'ellipse' && (a[2] as number) === l.basketW * 0.58);
    expect(feet.map(([, a]) => a[0])).toEqual(l.baskets.map((b) => 30 + b.x + l.basketW / 2));
  });
});
