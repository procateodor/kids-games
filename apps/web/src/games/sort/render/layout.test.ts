import { describe, expect, it } from 'vitest';
import { layoutFor } from './layout';

describe('the baskets\' board', () => {
  it('keeps a desktop\'s size up to a 1440-pixel screen, and grows with a screen of television size (D-176)', () => {
    // a 1920 × 1080 and a 2560 × 1440 desktop: a thing is 96 px at most
    expect(layoutFor(1800, 860, 5).cell).toBe(96);
    expect(layoutFor(2440, 1240, 5).cell).toBe(96);
    // 3840 × 2160 and 7680 × 4320 at one device pixel per CSS pixel: larger in step with the board, and still inside it
    const four = layoutFor(3700, 1950, 5);
    const eight = layoutFor(7400, 3950, 5);
    expect(four.cell).toBeGreaterThan(96 * 1.4);
    expect(eight.cell).toBeGreaterThan(four.cell * 1.9);
    for (const l of [four, eight]) {
      const last = l.baskets[l.baskets.length - 1]!;
      expect(last.x + l.basketW).toBeLessThanOrEqual(l.width);
      expect(last.y + l.basketH).toBeLessThanOrEqual(l.height);
    }
  });
});
