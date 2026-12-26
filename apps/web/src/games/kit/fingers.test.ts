import type { PointerEvent } from 'react';
import { Fingers, wobbled } from './fingers';

const at = (pointerId: number, x = 0, y = 0, more: Partial<PointerEvent> = {}) =>
  ({ pointerId, pointerType: 'touch', isPrimary: false, clientX: x, clientY: y, timeStamp: 0, ...more }) as PointerEvent;

describe('one finger has the game', () => {
  test('the one that began keeps it while it steers, and a palm that lands, slides or lifts changes nothing', () => {
    const f = new Fingers();
    expect(f.press(at(1))).toBe(true);
    expect(f.move(at(1, 30))).toMatchObject({ x: 0, moved: true });
    expect(f.press(at(2, 200))).toBe(false);
    expect(f.move(at(2, 260))).toBeNull();
    expect(f.lift(at(2, 260))).toBeNull();
    expect(f.move(at(1, 40))).not.toBeNull();
    expect(f.lift(at(1, 40))).not.toBeNull();
    expect(f.busy).toBe(false);
  });

  test('one that only rests gives it to another that slides, never to one that lands', () => {
    const f = new Fingers();
    f.press(at(1));
    expect(f.press(at(2, 200))).toBe(false);
    expect(f.move(at(2, 205))).toBeNull();
    expect(f.move(at(2, 230))).toMatchObject({ x: 200 });
    expect(f.move(at(1, 40))).toBeNull(); // the hand at rest slips a little: too late
    expect(f.lift(at(1, 40))).toBeNull();
  });

  test('when the first lifts, one still down takes over by sliding', () => {
    const f = new Fingers();
    f.press(at(1)); f.move(at(1, 30)); f.press(at(2, 200)); f.lift(at(1, 30));
    expect(f.move(at(2, 204))).toBeNull();
    expect(f.move(at(2, 220))).not.toBeNull();
    expect(f.lift(at(2, 220))).not.toBeNull();
  });

  test('a lift that was lost while another child’s finger rests on the screen: the next finger has the game all the same', () => {
    // (two at one screen: no finger of theirs is the first of its kind, so nothing else tells that one has gone)
    const down = new Set([1, 9]);
    const board = document.createElement('div');
    document.body.append(board);
    board.hasPointerCapture = () => false;
    board.setPointerCapture = (id) => { if (!down.has(id)) throw new DOMException('', 'NotFoundError'); };
    const on = { currentTarget: board } as unknown as Partial<PointerEvent>;
    const f = new Fingers();
    f.press(at(1, 0, 0, on)); f.move(at(1, 30));
    // one that is still there keeps the game
    down.add(2);
    expect(f.press(at(2, 200, 0, on))).toBe(false);
    down.delete(1);
    down.add(3);
    f.lift(at(2, 200));
    expect(f.press(at(3, 100, 0, on))).toBe(true);
    board.remove();
  });

  test('a finger whose lifting nobody heard is forgotten when the next first finger of its kind comes down', () => {
    const f = new Fingers();
    f.press(at(1, 0, 0, { isPrimary: true })); f.move(at(1, 30));
    expect(f.press(at(7, 0, 0, { isPrimary: true }))).toBe(true);
    // a palm beside a pen is another kind, and takes nothing from it
    const g = new Fingers();
    g.press(at(1, 0, 0, { isPrimary: true, pointerType: 'pen' }));
    expect(g.press(at(2, 0, 0, { isPrimary: true }))).toBe(false);
  });

  test('a short tap of the other hand beside one at rest is told; a long press is not', () => {
    const f = new Fingers();
    f.press(at(1));
    f.press(at(2, 50));
    expect(f.tapped(at(2, 50, 0, { timeStamp: 120 }))).toBe(true);
    expect(f.tapped(at(2, 50, 0, { timeStamp: 900 }))).toBe(false);
    f.move(at(1, 30));
    expect(f.tapped(at(2, 50, 0, { timeStamp: 120 }))).toBe(false);
  });

  test('two hands in turn: the one that came down just before the first lifted has the game, without a slide', () => {
    const f = new Fingers();
    f.press(at(1)); f.move(at(1, 30)); f.press(at(2, 200, 0, { timeStamp: 1000 }));
    expect(f.next(at(1, 30, 0, { timeStamp: 1100 }))).toBeNull(); // the first still has it
    f.lift(at(1, 30, 0, { timeStamp: 1200 }));
    expect(f.next(at(1, 30, 0, { timeStamp: 1200 }))).toMatchObject({ x: 200 });
    expect(f.move(at(2, 201))).not.toBeNull();
    // a palm that was there first does not, however short a time ago
    const p = new Fingers();
    p.press(at(1)); p.press(at(2, 200)); p.move(at(2, 230)); p.lift(at(2, 230));
    expect(p.next(at(2, 230))).toBeNull();
    // nor one that has long been there
    const g = new Fingers();
    g.press(at(1)); g.move(at(1, 30)); g.press(at(2, 200, 0, { timeStamp: 1000 })); g.lift(at(1, 30, 0, { timeStamp: 2000 }));
    expect(g.next(at(1, 30, 0, { timeStamp: 2000 }))).toBeNull();
    expect(g.busy).toBe(false);
  });
});

describe('a tap that wanders', () => {
  test('is still a tap when it was short and ended near, and no other press is', () => {
    const from = { x: 100, y: 100, at: 1000 };
    expect(wobbled(from, at(1, 114, 114, { timeStamp: 1120 }))).toBe(true);
    expect(wobbled(from, at(1, 100, 125, { timeStamp: 1120 }))).toBe(false);
    expect(wobbled(from, at(1, 104, 100, { timeStamp: 1400 }))).toBe(true);
    expect(wobbled(from, at(1, 104, 100, { timeStamp: 1520 }))).toBe(false);
  });
});
