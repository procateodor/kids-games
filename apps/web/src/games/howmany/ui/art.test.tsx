import { render } from '@testing-library/react';
import { THINGS } from '../engine/types';
import { ThingArt, faceSize } from './art';

describe('the pictures', () => {
  test('a number card’s face fits its room whole, dots and all: 53 × 69 px is a card of the row on a 320 px phone', () => {
    for (const [n, boxed, tall] of [[4, false, 2.75], [7, true, 1.75], [18, true, 3.5]] as const) {
      const em = faceSize(41, 57, n, boxed);
      expect(em).toBeGreaterThan(7);
      expect(em * (2.25 + 0.375 + tall)).toBeLessThanOrEqual(57);
      expect(em * 1.75 * (46 / 20)).toBeLessThanOrEqual(41);
    }
  });

  test('a ladybird has six legs', () => {
    const { container } = render(<ThingArt what={THINGS.indexOf('ladybird')} />);
    const legs = container.querySelector('path')!.getAttribute('d')!.split('M').filter((p) => p.includes('l') || p.includes('H') || p.includes('h'));
    expect(legs).toHaveLength(6);
  });
});
