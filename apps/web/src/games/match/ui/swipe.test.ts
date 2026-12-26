import { swipeWay } from './swipe';

const all = () => true;

describe('the way a swipe goes', () => {
  it('knows a straight one after 12 pixels, whatever the size of the screen, and says nothing before', () => {
    expect(swipeWay(11, 1, false, all)).toBeNull();
    expect(swipeWay(12, 2, false, all)).toEqual([1, 0]);
    expect(swipeWay(-13, 5, false, all)).toEqual([-1, 0]);
    expect(swipeWay(2, -12, false, all)).toEqual([0, -1]);
  });
  it('waits a little for a slanted one, and takes the longer way of it', () => {
    expect(swipeWay(11, 9, false, all)).toBeNull();
    expect(swipeWay(15, 13.5, false, all)).toEqual([1, 0]);
    expect(swipeWay(-13, 16, false, all)).toEqual([0, 1]);
  });
  it('takes a short slanted flick when the finger lifts, and a tap that wandered as no swipe', () => {
    expect(swipeWay(11, 9, true, all)).toEqual([1, 0]);
    expect(swipeWay(8, 6, true, all)).toBeNull();
  });
  it('a slanted swipe over the edge goes the way that has a neighbour; a straight one stays what it was', () => {
    const down = (_: number, dy: number) => dy === 1;
    expect(swipeWay(16, 14, false, down)).toEqual([0, 1]);
    expect(swipeWay(20, 3, false, down)).toEqual([1, 0]);
    expect(swipeWay(16, -14, false, down)).toEqual([1, 0]);
  });
});
