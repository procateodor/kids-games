import { describe, expect, it } from 'vitest';
import { inStep, leadIn, MAX_STEPS_PER_FRAME } from './run';

const STEP = 1000 / 60;

/**
 * The loop's own accounting, frame by frame (kit/run.ts `useGameLoop`): for each frame, how old the picture is (how far
 * back from the newest step it is drawn) and how many steps were taken. `locked` uses `leadIn` and `inStep`.
 */
function play(period: number, frames: number, locked: boolean, startAcc = 0) {
  let acc = locked ? Math.max(startAcc, leadIn(STEP, period)) : startAcc;
  const age: number[] = [];
  let steps = 0;
  for (let i = 0; i < frames; i++) {
    acc += period;
    let n = 0;
    while (acc >= STEP && n < MAX_STEPS_PER_FRAME) { acc -= STEP; n++; }
    steps += n;
    if (locked) acc += inStep(acc, STEP, period);
    age.push((1 - Math.min(1, acc / STEP)) * STEP);
  }
  return { age, steps, mean: age.reduce((a, b) => a + b, 0) / age.length, worst: Math.max(...age) };
}

describe('the picture shows the newest step (D-162)', () => {
  it('was a whole step old on a 60 Hz screen, from the first frame of a run on', () => {
    // the screen a hair slower than the step, as measured ones are: nothing is ever owed after a frame's step
    expect(play(STEP * 1.00003, 600, false).mean).toBeGreaterThan(16);
  });

  it('is about a millisecond old on a 60 Hz screen, at once and for good', () => {
    for (const period of [STEP, STEP * 1.00003, 1000 / 59.94, 1000 / 60.3]) {
      const r = play(period, 3000, true);
      expect(r.worst).toBeLessThan(1.6);
      expect(r.mean).toBeLessThan(1.3);
    }
  });

  it('on a 120 Hz screen shows the newest step on one frame and half a step back on the next', () => {
    const r = play(STEP / 2, 2000, true);
    expect(r.mean).toBeLessThan(5.2);
    expect(r.worst).toBeLessThan(9.2);
    expect(play(STEP / 2, 2000, false).mean).toBeGreaterThan(12);
  });

  it('at 30 frames a second (a phone saving its battery) takes two steps a frame and shows the newest', () => {
    const r = play(STEP * 2, 600, true);
    expect(r.worst).toBeLessThan(1.6);
    expect(r.steps).toBeGreaterThanOrEqual(1198);
  });

  it('comes into step from wherever a run stood, without ever going back', () => {
    // a run that began before the screen's pace was known: nothing owed, then the nudge brings it in
    let acc = 0;
    const ages: number[] = [];
    for (let i = 0; i < 400; i++) {
      acc += STEP;
      while (acc >= STEP) acc -= STEP;
      acc += inStep(acc, STEP, STEP);
      expect(acc).toBeGreaterThanOrEqual(0);
      expect(acc).toBeLessThan(STEP);
      ages.push((1 - acc / STEP) * STEP);
    }
    for (let i = 1; i < ages.length; i++) expect(ages[i]!).toBeLessThanOrEqual(ages[i - 1]! + 1e-9);
    expect(ages[ages.length - 1]!).toBeLessThan(1.3);
  });

  it('keeps the game\'s pace: a hundredth off at most while it comes into step, none after', () => {
    const r = play(1000 / 59.94, 6000, true);
    // 6000 frames of a 59.94 Hz screen are 100.1 s: 6006 steps at the game's own pace
    expect(Math.abs(r.steps - 6000)).toBeLessThan(8);
  });

  it('leaves alone a screen in no simple ratio to the step, and a step of its own', () => {
    expect(leadIn(STEP, 1000 / 75)).toBe(0);
    expect(inStep(5, STEP, 1000 / 75)).toBe(0);
    expect(inStep(40, 130, STEP)).toBe(0);
    expect(leadIn(STEP, 0)).toBe(0);
  });
});
