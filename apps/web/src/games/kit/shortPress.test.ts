import { ShortPair, ShortPress } from './shortPress';

const steps = (p: ShortPress, n: number) => Array.from({ length: n }, () => p.step());

test('what is held at a step is what it goes by', () => {
  const p = new ShortPress();
  p.change(1);
  expect(steps(p, 3)).toEqual([1, 1, 1]);
  p.change(3); p.step(); p.change(0);
  expect(steps(p, 2)).toEqual([0, 0]);
});

test('a tap that began and ended between two steps is not lost', () => {
  const p = new ShortPress();
  p.change(2); p.change(0);
  expect(steps(p, 6)).toEqual([2, 2, 2, 2, 0, 0]);
  // beside a key that is held: that one goes on
  p.change(1); p.step(); p.change(3); p.change(1);
  expect(steps(p, 6)).toEqual([3, 3, 3, 3, 1, 1]);
});

test('a quick let-go between two steps owes nothing, many taps no more than two, a pause none', () => {
  const p = new ShortPress();
  p.change(1); p.step(); p.change(0); p.change(1);
  expect(p.step()).toBe(1);
  p.change(0); p.step();
  for (let i = 0; i < 5; i++) { p.change(1); p.change(0); }
  expect(steps(p, 10)).toEqual([1, 1, 1, 1, 1, 1, 1, 1, 0, 0]);
  p.change(1); p.change(0); p.clear();
  expect(p.step()).toBe(0);
});

test('each side of a pair has its own taps', () => {
  const p = new ShortPair();
  const [none, both] = [{ left: false, right: false }, { left: true, right: true }];
  p.change({ left: true, right: false }); p.change(both);
  expect(p.step()).toEqual(both);
  p.change({ left: true, right: false }); p.change(none);
  expect(p.step()).toEqual(none);
  // a tap of one beside the other, held
  p.change({ left: true, right: false }); p.step(); p.change(both); p.change({ left: true, right: false });
  expect(p.step()).toEqual(both);
  p.clear();
  expect(p.step()).toEqual({ left: true, right: false });
});
