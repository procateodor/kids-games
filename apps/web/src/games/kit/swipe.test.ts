import type { PointerEvent } from 'react';
import { Swipes, type SwipeWay } from './swipe';

const [UP, RIGHT, DOWN, LEFT] = [0, 1, 2, 3] as const;
type At = readonly [x: number, y: number, ms: number];
const ev = (pointerId: number, [clientX, clientY, timeStamp]: At, path?: At[]) => ({
  pointerId, clientX, clientY, timeStamp,
  nativeEvent: { getCoalescedEvents: () => (path ?? []).map(([x, y, ms]) => ({ clientX: x, clientY: y, timeStamp: ms })) },
}) as unknown as PointerEvent;

const all = () => true;
const none = () => { throw new Error('a swipe'); };
/** What a stroke asks, a point at a time. */
const stroke = (at: At[], can: (w: SwipeWay) => boolean = all, again?: number) => {
  const s = new Swipes();
  const asked: SwipeWay[] = [];
  s.press(ev(1, at[0]!));
  for (const p of at.slice(1)) s.move(ev(1, p), (w) => asked.push(w), can, again);
  return asked;
};
/** A straight stroke of `px` at `deg` over the way to the right, in `ms`. */
const slant = (deg: number, px = 60, ms = 120): At[] => Array.from({ length: 31 }, (_, i) =>
  [200 + (px * i / 30) * Math.cos(deg * Math.PI / 180), 200 - (px * i / 30) * Math.sin(deg * Math.PI / 180), ms * i / 30]);

test('a swipe is told as soon as the finger has gone 12 px, whichever way', () => {
  expect(stroke([[100, 100, 0], [111, 100, 10]])).toEqual([]);
  expect(stroke([[100, 100, 0], [112, 103, 10]])).toEqual([RIGHT]);
  expect(stroke([[100, 100, 0], [98, 88, 10]])).toEqual([UP]);
  expect(stroke([[100, 100, 0], [98, 112, 10]])).toEqual([DOWN]);
  expect(stroke([[100, 100, 0], [88, 104, 10]])).toEqual([LEFT]);
});

test('one flick is one step however long; a finger that drags on slowly asks again, a lane further on', () => {
  for (const px of [60, 150, 400]) expect(stroke(slant(0, px, px / 1.3))).toEqual([RIGHT]);
  expect(stroke(slant(0, 200, 800), all, 80)).toEqual([RIGHT, RIGHT, RIGHT]);
  // up and down there is no more to have, nor in a game with no lanes
  expect(stroke(slant(90, 200, 800), all, 80)).toEqual([UP]);
  expect(stroke(slant(0, 200, 800))).toEqual([RIGHT]);
  // a flick that ends in a rest, and a little slip of it
  expect(stroke([...slant(0, 150, 110), [370, 200, 600]], all, 80)).toEqual([RIGHT]);
});

test('round a corner and back, a way counts from the farthest the finger went', () => {
  expect(stroke([[100, 100, 0], [115, 100, 16], [150, 100, 32], [150, 86, 48], [150, 100, 64]])).toEqual([RIGHT, UP, DOWN]);
  expect(stroke([[100, 100, 0], [115, 100, 16], [150, 100, 32], [137, 100, 48]])).toEqual([RIGHT, LEFT]);
});

test('on a slant, when the way it goes most leads nowhere, the other is meant: from 25 degrees on, once it has 10 px of it', () => {
  const upright = (w: SwipeWay) => w % 2 === 0;
  for (const deg of [30, 40, 60, 90]) expect(stroke(slant(deg), upright)[0], `${deg}`).toBe(UP);
  for (const deg of [0, 10, 20]) expect(stroke(slant(deg), upright), `${deg}`).not.toContain(UP);
  // where both lead somewhere, the likelier has it
  expect(stroke(slant(40))[0]).toBe(RIGHT);
  expect(stroke(slant(50))[0]).toBe(UP);
});

test('a stroke that begins the way the snake goes already, and bends off, turns it once', () => {
  let heading: SwipeWay = RIGHT;
  const s = new Swipes();
  const asked: SwipeWay[] = [];
  const path: At[] = [[100, 100, 0], [115, 99, 20], [125, 91, 30], [135, 82, 40], [145, 73, 50], [155, 64, 60], [165, 55, 70]];
  s.press(ev(1, path[0]!));
  for (const p of path.slice(1)) s.move(ev(1, p), (w) => { asked.push(w); if ((w + heading) % 2) heading = w; }, (w) => (w + heading) % 2 === 1);
  expect(asked).toEqual([RIGHT, UP]);
});

test('a slanted swipe that has done what it asked asks for nothing beside it', () => {
  expect(stroke(slant(40, 60))).toEqual([RIGHT]);
  let lane = 1;
  const s = new Swipes();
  const asked: SwipeWay[] = [];
  const path = slant(40, 60);
  s.press(ev(1, path[0]!));
  for (const p of path.slice(1)) s.move(ev(1, p), (w) => { asked.push(w); if (w === RIGHT) lane++; }, (w) => w % 2 === 0 || (w === RIGHT ? lane < 2 : lane > 0));
  expect(asked).toEqual([RIGHT]);
});

test('a finger that rests and slips a little asks for nothing, and may still swipe', () => {
  const rest: At[] = Array.from({ length: 20 }, (_, i) => [100 + i * 1.5, 100, i * 150]);
  expect(stroke(rest)).toEqual([]);
  expect(stroke([...rest, [145, 100, 3000]])).toEqual([RIGHT]);
});

test('several points in one event: the corner between two frames is not cut', () => {
  const s = new Swipes();
  const asked: SwipeWay[] = [];
  s.press(ev(1, [100, 100, 0]));
  s.move(ev(1, [130, 70, 60], [[115, 100, 15], [130, 100, 30], [130, 85, 45], [130, 70, 60]]), (w) => asked.push(w), all);
  expect(asked).toEqual([RIGHT, UP]);
});

test('a tap is short and still; a rest, a swipe, a finger taken away and one beside a swipe are none', () => {
  const s = new Swipes();
  s.press(ev(1, [100, 100, 0]));
  expect(s.lift(ev(1, [104, 100, 300]), none, all)).toBe(true);
  s.press(ev(1, [100, 100, 0]));
  expect(s.lift(ev(1, [100, 100, 900]), none, all)).toBe(false);
  s.press(ev(1, [100, 100, 0]));
  s.drop(ev(1, [100, 100, 50]));
  expect(s.lift(ev(1, [100, 100, 60]), none, all)).toBe(false);
  s.press(ev(1, [100, 100, 0])); s.press(ev(2, [300, 100, 10]));
  s.move(ev(1, [120, 100, 40]), () => {}, all);
  expect(s.lift(ev(1, [100, 100, 80]), none, all)).toBe(false);
  expect(s.lift(ev(2, [300, 100, 90]), none, all)).toBe(false);
});

test('two fingers in turn, the next one down before the last is up, are two swipes', () => {
  const s = new Swipes();
  const asked: SwipeWay[] = [];
  const go = (id: number, a: At) => s.move(ev(id, a), (w) => asked.push(w), all);
  s.press(ev(1, [100, 100, 0])); go(1, [115, 100, 20]);
  s.press(ev(2, [300, 100, 30])); s.lift(ev(1, [120, 100, 40]), none, all); go(2, [300, 80, 60]);
  expect(asked).toEqual([RIGHT, UP]);
});

test('the shortest flicks are known as the finger lifts; a tap that slips slowly is a tap', () => {
  const flick = (x: number, y: number, ms: number, can: (w: SwipeWay) => boolean = all) => {
    const s = new Swipes();
    const asked: SwipeWay[] = [];
    s.press(ev(1, [100, 100, 0]));
    const tap = s.lift(ev(1, [100 + x, 100 + y, ms]), (w) => asked.push(w), can);
    return tap ? 'tap' : asked;
  };
  expect(flick(8, 1, 17)).toEqual([RIGHT]);
  expect(flick(-2, -11, 60)).toEqual([UP]);
  expect(flick(5.5, -6, 20)).toEqual([UP]);
  expect(flick(8, 0, 90)).toBe('tap');
  expect(flick(4, 0, 10)).toBe('tap');
  expect(flick(9, 7, 20, (w) => w % 2 === 0)).toEqual([DOWN]);
  // after a rest a lift is neither
  expect(flick(11, 0, 900)).toEqual([]);
  // nor does the lift of a finger that has swiped ask again
  const s = new Swipes();
  const asked: SwipeWay[] = [];
  s.press(ev(1, [100, 100, 0]));
  s.move(ev(1, [115, 100, 20]), (w) => asked.push(w), all);
  s.lift(ev(1, [115, 109, 30]), (w) => asked.push(w), all);
  expect(asked).toEqual([RIGHT]);
});
