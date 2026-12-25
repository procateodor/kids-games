import { describe, expect, it } from 'vitest';
import { applyOutcome, normalize } from '../engine';
import { emptyData } from '../state';
import { selectStreak } from '../selectors';
import { at, inBucharestTime, run } from './helpers';
import type { GamificationData } from '../types';

inBucharestTime();
const play = (d: GamificationData, when: string, o = run()) => applyOutcome(d, o, at(when)).data;
const five = () => ['10', '11', '12', '13', '14'].reduce((d, n) => play(d, `2026-12-${n}T10:00`), emptyData());

describe('a clock that was wrong for a while', () => {
  it.each(['2026-12-01T10:00', '2015-01-01T00:05', '2026-12-12T10:00'])('played with the clock at %s, then the clock is right again the next day', (wrong) => {
    let d = play(five(), wrong);
    expect(d.streak.current).toBe(5);
    d = normalize(d, at('2026-12-15T09:00')).data;            // (the app opens the next morning, the clock right)
    expect(selectStreak(d, at('2026-12-15T09:00')).current).toBe(5);
    d = play(d, '2026-12-15T10:00');
    expect(d.streak.current).toBe(6);
  });
  it('the same day: right again an hour later', () => {
    let d = play(five(), '2026-12-10T12:00');
    d = play(d, '2026-12-14T13:00');
    expect(d.streak.current).toBe(5);
  });
  it('with freezes in hand they are not spent for it', () => {
    let d = five();
    d = { ...d, streak: { ...d.streak, freezes: 2 } };
    d = play(d, '2026-12-12T10:00');
    d = normalize(d, at('2026-12-15T09:00')).data;
    expect(d.streak).toMatchObject({ current: 5, freezes: 2 });
  });
});
