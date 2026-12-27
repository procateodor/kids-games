import { describe, expect, it } from 'vitest';
import { spotOf } from './spots';

const rect = (x: number, y: number, width: number, height: number) => ({ x, y, left: x, top: y, width, height, right: x + width, bottom: y + height, toJSON() {} }) as DOMRect;

describe('where a thing lies on the board', () => {
  it('is its middle, seen from the board’s corner; a long one says its size too, a thing not there is nothing', () => {
    const box = document.createElement('div');
    box.innerHTML = '<i></i><b></b><u></u>';
    box.getBoundingClientRect = () => rect(10, 20, 300, 300);
    box.querySelector('i')!.getBoundingClientRect = () => rect(20, 40, 40, 40);
    box.querySelector('b')!.getBoundingClientRect = () => rect(20, 40, 120, 60);
    expect(spotOf(box, 'i')).toEqual({ x: 30, y: 40, r: 20 });
    expect(spotOf(box, 'b')).toEqual({ x: 70, y: 50, r: 30, w: 120, h: 60 });
    box.querySelector('b')!.getBoundingClientRect = () => rect(20, 40, 60, 120);
    expect(spotOf(box, 'b')).toMatchObject({ r: 30, w: 60, h: 120 });
    expect(spotOf(box, 'u')).toBeNull();
    expect(spotOf(box, 'em')).toBeNull();
  });
});
