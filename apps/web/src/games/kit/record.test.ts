import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { newClock, recordFalls, recordNears, tellRecord, useCallout } from './run';
import { SHELL_STRINGS } from './strings';

describe('the record of an endless run', () => {
  const run = (score: number, status = 'playing') => ({ ...newClock(), s: { score, status } });
  it('falls once, at the step that passes it', () => {
    const r = run(90);
    expect(recordFalls(r, 'endless', 100)).toBe(false);
    r.s.score = 100;
    expect(recordFalls(r, 'endless', 100)).toBe(false);
    r.s.score = 101;
    expect(recordFalls(r, 'endless', 100)).toBe(true);
    r.s.score = 200;
    expect(recordFalls(r, 'endless', 100)).toBe(false);
  });
  it('is not there to beat in a first run or on a level, and is left to the result once the run is over', () => {
    expect(recordFalls(run(50), 'endless', 0)).toBe(false);
    expect(recordFalls(run(50), 'endless')).toBe(false);
    expect(recordFalls(run(50), 'adventure', 10)).toBe(false);
    expect(recordFalls(run(50, 'lost'), 'endless', 10)).toBe(false);
  });
});

describe('a record coming close', () => {
  const run = (score: number, status = 'playing') => ({ ...newClock(), s: { score, status } });
  /** A run whose score goes through `scores`, a step each; what was told, in order. */
  const told = (scores: number[], best: number, mode = 'endless') => {
    const heard: string[] = [];
    const r = run(0);
    for (const score of scores) {
      r.s.score = score;
      tellRecord(r, mode, best, SHELL_STRINGS.ro, { shout: (text, tone, hold) => heard.push(`${text} ${tone} ${hold}`), say: (text) => heard.push(`say ${text}`), cheer: () => heard.push('hop'), falls: () => heard.push('tune') });
    }
    return heard;
  };
  const close = ['Aproape de record! info true', 'say Aproape de record!', 'hop'];
  const fallen = ['tune', 'Record nou! gold true', 'say Record nou!', 'hop'];

  it('is told once on the way up, and then the record as it falls', () => {
    expect(told([100, 350, 361, 370, 390, 400, 410, 500], 400)).toEqual([...close, ...fallen]);
  });
  it('is not told after the record, by a jump past both, on a level, in a first run, with a record of a few points, nor once the run is over', () => {
    expect(told([300, 420, 430], 400)).toEqual(fallen);
    expect(told([370], 400, 'adventure')).toEqual([]);
    expect(told([370], 0)).toEqual([]);
    expect(told([140, 145], 150)).toEqual([]);
    expect(recordNears(run(380, 'lost'), 'endless', 400)).toBe(false);
  });
});

describe('the message that tells it', () => {
  afterEach(() => { vi.useRealTimers(); });
  it('keeps its time against the messages after it, but not against a warning', () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useCallout());
    const text = () => result.current.callout?.text;
    act(() => result.current.shout('record', 'gold', true));
    act(() => { vi.advanceTimersByTime(300); result.current.shout('soap bubbles', 'super'); });
    expect(text()).toBe('record');
    act(() => result.current.shout('careful', 'danger'));
    expect(text()).toBe('careful');
    act(() => result.current.shout('soap bubbles', 'super'));
    expect(text()).toBe('soap bubbles');
    act(() => result.current.shout('record', 'gold', true));
    // (a record that falls right after it came close is told at once)
    act(() => result.current.shout('record again', 'gold', true));
    expect(text()).toBe('record again');
    act(() => { vi.advanceTimersByTime(1300); });
    expect(text()).toBeUndefined();
    act(() => result.current.shout('soap bubbles', 'super'));
    expect(text()).toBe('soap bubbles');
  });
});

describe('every game with an endless mode', () => {
  const files = import.meta.glob<string>('../*/ui/*Game.tsx', { query: '?raw', import: 'default', eager: true });
  it('tells its record through the kit: by the shared session, or by its own loop', () => {
    expect(Object.keys(files).length).toBeGreaterThanOrEqual(25);
    for (const [file, code] of Object.entries(files)) expect(/useGameSession[(<]|tellRecord\(/.test(code), file).toBe(true);
  });
});
