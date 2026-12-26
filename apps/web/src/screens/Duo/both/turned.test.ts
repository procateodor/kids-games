import { afterEach, describe, expect, it, vi } from 'vitest';
import { turnBack } from './turned';

/** A far half at 0, 0, 400 wide and 300 high, with a key drawn in its lower right corner: the child across sees it upper left. */
function far() {
  document.body.innerHTML = '<div id="half"><button id="key"></button></div><button id="near"></button>';
  const by = (id: string) => document.getElementById(id)!;
  const at = new Map<Element, DOMRect>([[by('half'), new DOMRect(0, 0, 400, 300)], [by('key'), new DOMRect(340, 260, 50, 30)], [by('near'), new DOMRect(10, 400, 50, 30)]]);
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) { return at.get(this) ?? new DOMRect(); });
  return { half: by('half'), key: by('key'), near: by('near') };
}
let stop = () => {};
afterEach(() => { stop(); vi.restoreAllMocks(); document.body.innerHTML = ''; });

describe('the far half, turned round', () => {
  it('its things stand where the child across sees them, the others where they are', () => {
    const { half, key, near } = far();
    stop = turnBack(half);
    expect(key.getBoundingClientRect()).toMatchObject({ x: 10, y: 10, width: 50, height: 30 });
    expect(near.getBoundingClientRect()).toMatchObject({ x: 10, y: 400 });
    stop();
    expect(key.getBoundingClientRect()).toMatchObject({ x: 340, y: 260 });
  });
  it('a finger that came down in it is told of the same way, once; one of the near half is not', () => {
    const { half, key, near } = far();
    stop = turnBack(half);
    const heard: Array<readonly [number, number]> = [];
    const hear = (e: MouseEvent) => heard.push([e.clientX, e.clientY]);
    for (const el of [key, near]) el.addEventListener('pointerdown', hear);
    key.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, clientX: 350, clientY: 270 }));
    near.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, clientX: 20, clientY: 410 }));
    expect(heard).toEqual([[50, 30], [20, 410]]);
  });
});
