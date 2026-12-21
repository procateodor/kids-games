import { describe, expect, it } from 'vitest';
import { Trail } from './trail';

describe('things drawn between two steps (D-175)', () => {
  it('a thing pulled across the board is drawn part of the way from where it was a step ago', () => {
    const trail = new Trail();
    const thing = { id: 4, x: 10, y: 2 };
    trail.note(1, [thing]);
    // the next step pulls it 0.3 to the left and 0.1 down; two frames fall between this step and the next
    thing.x = 9.7; thing.y = 2.1;
    trail.note(2, [thing]);
    expect(trail.x(thing, 0.5)).toBeCloseTo(9.85);
    expect(trail.y(thing, 0.5)).toBeCloseTo(2.05);
    expect(trail.x(thing, 1)).toBeCloseTo(9.7);
    // a second frame in the same step changes nothing in the tables
    trail.note(2, [thing]);
    expect(trail.x(thing, 0)).toBeCloseTo(10);
  });

  it('a thing new this step, and a run started again, are drawn where they are', () => {
    const trail = new Trail();
    trail.note(5, [{ id: 1, x: 3, y: 3 }]);
    trail.note(6, [{ id: 1, x: 3, y: 3 }, { id: 2, x: 8, y: 1 }]);
    expect(trail.x({ id: 2, x: 8 }, 0.2)).toBe(8);
    // a new run counts its steps from the start again, and its things are not the old run's
    trail.note(0, [{ id: 1, x: 50, y: 0 }]);
    trail.note(1, [{ id: 1, x: 50, y: 0 }]);
    expect(trail.x({ id: 1, x: 50 }, 0.5)).toBe(50);
  });
});
