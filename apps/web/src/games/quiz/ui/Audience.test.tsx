import { act, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { Audience } from './Audience';

const box = (left: number, top: number, right: number, bottom: number) => ({ left, top, right, bottom, width: right - left, height: bottom - top, x: left, y: top, toJSON: () => ({}) }) as DOMRect;
beforeEach(() => {
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} unobserve() {} });
  // (nothing is laid out here: a place of 600 by 800 whose table ends at 600, and friends 100 wide side by side at its foot)
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    const row = this.parentElement?.matches('[data-audience]') ? [...this.parentElement.children].indexOf(this) : -1;
    if (row >= 0) return box(row * 100, 700, row * 100 + 100, 800);
    return this.matches('[data-part-of-table]') ? box(0, 0, 600, 600) : box(0, 0, 600, 800);
  });
});
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

test('a friend of the crowd that is touched beams, and only that one; a touch on the table is the table\u2019s', () => {
  const onPet = vi.fn();
  render(<div data-testid="place"><Audience host="tup" friend="oac" mood="asking" stage="1" still onPet={onPet} /><div data-board=""><div data-table=""><button data-part-of-table="">A</button></div></div></div>);
  const faces = () => [...document.querySelectorAll('[data-audience] [data-part=head]')].map((el) => el.innerHTML);
  const before = faces();
  expect(before.length).toBeGreaterThan(1);
  fireEvent.pointerDown(document.querySelector('button')!, { button: 0, clientX: 150, clientY: 750 });
  expect(onPet).not.toHaveBeenCalled();
  act(() => { fireEvent.pointerDown(document.querySelector('[data-board]')!, { button: 0, clientX: 150, clientY: 750 }); });
  expect(onPet).toHaveBeenCalledTimes(1);
  expect(faces().map((f, i) => f !== before[i])).toEqual(before.map((_, i) => i === 1));
  fireEvent.pointerDown(document.querySelector('[data-board]')!, { button: 0, clientX: 150, clientY: 650 });
  expect(onPet).toHaveBeenCalledTimes(1);
});
