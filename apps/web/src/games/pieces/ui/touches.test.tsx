import { render } from '@testing-library/react';
import { pictureFrom } from '../engine/deal';
import { PICTURES } from '../engine/pictures';
import { TOUCHES, Touches } from './touches';

const at = { x: 0, y: 0, w: 100, h: 100 };

describe('the finishing touches', () => {
  test('every picture has its own, and no other', () => {
    expect(Object.keys(TOUCHES).sort()).toEqual(Object.keys(PICTURES).sort());
  });

  test('they are turned with a picture dealt as in a mirror, and a practice picture has none', () => {
    const def = PICTURES.fish!;
    const seen = (mirror: boolean, key = 'fish') => {
      const { container } = render(<Touches picture={pictureFrom(key, def.rows, def.alive, ['red', 'blue', 'pink'], mirror)} still at={at} />);
      return container.querySelector('g')?.getAttribute('transform') ?? null;
    };
    expect(seen(false)).toMatch(/^translate/);
    expect(seen(true)).toMatch(/^matrix\(-1 0 0 1 9\.5 /);
    expect(seen(false, 'easy')).toBeNull();
  });
});
