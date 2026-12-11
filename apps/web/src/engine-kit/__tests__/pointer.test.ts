import { pointerPolicy } from '../input/pointer';

describe('single-pointer policy (doc 05 §8.1)', () => {
  beforeEach(() => pointerPolicy.reset());
  const a = Symbol('a');
  const b = Symbol('b');
  it('a drag locks out every other pointer', () => {
    expect(pointerPolicy.claim(1, a)).toBe(true);
    pointerPolicy.startDrag(1);
    expect(pointerPolicy.claim(2, b)).toBe(false);
    expect(pointerPolicy.isActive(1, a)).toBe(true);
  });
  it('a resting pointer is replaced by a new touch and then fires nothing', () => {
    pointerPolicy.claim(1, a);
    expect(pointerPolicy.claim(2, b)).toBe(true);
    expect(pointerPolicy.isActive(1, a)).toBe(false);
    expect(pointerPolicy.wasReplaced(1)).toBe(true);
    expect(pointerPolicy.isActive(2, b)).toBe(true);
  });
  it('a stuck contact is released after 10 s', () => {
    pointerPolicy.claim(1, a, 0);
    pointerPolicy.startDrag(1);
    expect(pointerPolicy.claim(2, b, 5_000)).toBe(false);
    expect(pointerPolicy.claim(2, b, 10_001)).toBe(true);
  });
});
