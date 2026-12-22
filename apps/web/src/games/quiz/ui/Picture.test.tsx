import { render } from '@testing-library/react';
import type { Picture as PictureData } from '../engine/types';
import { MAKERS } from '../questions/gen';
import { Picture } from './Picture';

const draw = (picture: PictureData, alt = 'what is drawn') => {
  const { container } = render(<Picture picture={picture} alt={alt} />);
  return container.querySelector('svg')!;
};

describe('a question\'s picture', () => {
  test('is an image with its words', () => {
    const svg = draw({ kind: 'thing', thing: 'apple' }, 'The picture shows: apple.');
    expect(svg).toHaveAttribute('role', 'img');
    expect(svg).toHaveAttribute('aria-label', 'The picture shows: apple.');
    expect(svg).toHaveAttribute('data-picture', 'thing');
  });

  test('draws as many things as the rows say, the taken ones crossed out', () => {
    const svg = draw({ kind: 'things', rows: [{ thing: 'star', n: 5 }, { thing: 'star', n: 3, gone: 2 }] });
    // every thing is a group of its own; a crossed one has a line over it and is paler
    const things = svg.querySelectorAll(':scope > g');
    expect(things).toHaveLength(8);
    expect(svg.querySelectorAll('g[opacity="0.4"]')).toHaveLength(2);
    expect(svg.querySelectorAll('path[d="M2 22 22 2"]')).toHaveLength(2);
    expect(svg.getAttribute('viewBox')).toBe('0 0 130 52');
  });

  test('draws a row of shapes and then an empty place', () => {
    const svg = draw({ kind: 'pattern', shapes: ['circle', 'square', 'circle', 'square', 'circle'] });
    expect(svg.querySelectorAll('circle')).toHaveLength(3);
    expect(svg.querySelectorAll('rect[stroke-dasharray]')).toHaveLength(1);
    expect(svg.querySelector('text')).toHaveTextContent('?');
  });

  test('draws ribbons of little squares, each with its mark', () => {
    const svg = draw({ kind: 'ribbons', ribbons: [{ mark: 'circle', length: 3 }, { mark: 'triangle', length: 7 }, { mark: 'star', length: 5 }, { mark: 'square', length: 9 }] });
    expect(svg.querySelectorAll('rect[fill="#FF86D0"]')).toHaveLength(3 + 7 + 5 + 9);
    expect(svg.querySelectorAll(':scope > g')).toHaveLength(4);
  });

  test('draws a clock with its twelve numbers and two hands that point where the time says', () => {
    const three = draw({ kind: 'clock', hour: 3, minute: 0 });
    expect(Array.from(three.querySelectorAll('text')).map((t) => t.textContent)).toEqual(['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12']);
    const hands = (svg: SVGSVGElement) => Array.from(svg.querySelectorAll('path[transform]')).map((p) => p.getAttribute('transform'));
    expect(hands(three)).toEqual(['rotate(90 50 50)', 'rotate(0 50 50)']);
    // at half past, the short hand stands between two numbers
    expect(hands(draw({ kind: 'clock', hour: 12, minute: 30 }))).toEqual(['rotate(15 50 50)', 'rotate(180 50 50)']);
    expect(hands(draw({ kind: 'clock', hour: 7, minute: 30 }))).toEqual(['rotate(225 50 50)', 'rotate(180 50 50)']);
  });

  test('can draw every picture the generators ask for', () => {
    const kinds = new Set<string>();
    for (const [name, make] of Object.entries(MAKERS)) {
      const r = { rng: name.length * 77 };
      for (let i = 0; i < 40; i++) {
        const q = make(r, 1 + (i % 8), i % 2 ? 'ro' : 'en');
        if (!q.picture) continue;
        const svg = draw(q.picture, q.alt);
        kinds.add(q.picture.kind);
        expect(svg.children.length, `${name}: ${q.key}`).toBeGreaterThan(0);
        expect(svg.getAttribute('aria-label'), q.key).toBe(q.alt);
        expect(svg.innerHTML).not.toMatch(/NaN|undefined/);
      }
    }
    expect([...kinds].sort()).toEqual(['clock', 'pattern', 'ribbons', 'shape', 'thing', 'things']);
  });
});
