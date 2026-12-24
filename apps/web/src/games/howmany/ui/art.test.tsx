import { render } from '@testing-library/react';
import { THINGS } from '../engine/types';
import { NumberFace, ThingArt, faceSize } from './art';

describe('the pictures', () => {
  test('sets the digit on a line as high as itself, as `faceSize` reckons, so the dots under it are never pushed off the card', () => {
    // (the class that merges styles drops a line height given before a font size: it has to stand on the digit itself)
    const { container } = render(<NumberFace n={15} boxed stack em={17} />);
    expect(container.querySelector('[data-face] > span')).toHaveClass('leading-none');
  });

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
