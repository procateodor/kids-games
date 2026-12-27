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
  it('the points between two frames are turned too, and only once: what runs left on the glass runs right for the child across', () => {
    const { half, key } = far();
    stop = turnBack(half);
    const between = [390, 370, 350].map((clientX) => new MouseEvent('pointermove', { clientX, clientY: 270 }));
    const move = Object.assign(new MouseEvent('pointermove', { bubbles: true, clientX: 350, clientY: 270 }), { getCoalescedEvents: () => between });
    let heard: number[] = [];
    key.addEventListener('pointermove', (e) => { const read = () => (e as PointerEvent).getCoalescedEvents().map((p) => p.clientX); read(); heard = [...read(), (e as PointerEvent).clientX]; });
    key.dispatchEvent(move);
    expect(heard).toEqual([10, 30, 50, 50]);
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
  it('who listens before it does (app/press.ts) hears the finger and the key in one measure: on the key', () => {
    const { half, key } = far();
    const on: boolean[] = [];
    const early = (e: Event) => { const [b, { clientX, clientY }] = [key.getBoundingClientRect(), e as MouseEvent]; on.push(clientX >= b.left && clientX <= b.right && clientY >= b.top && clientY <= b.bottom); };
    for (const type of ['pointerdown', 'pointermove']) window.addEventListener(type, early, true);
    stop = turnBack(half);
    for (const type of ['pointerdown', 'pointermove']) { key.addEventListener(type, early); key.dispatchEvent(new MouseEvent(type, { bubbles: true, clientX: 345, clientY: 262 })); }
    for (const type of ['pointerdown', 'pointermove']) window.removeEventListener(type, early, true);
    expect(on).toEqual([true, true, true, true]);
  });
});
