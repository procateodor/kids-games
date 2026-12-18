import { beforeEach, describe, expect, it } from 'vitest';
import type { AttemptRecord, LevelProgress } from '@/platform/progress/types';
import { dayContext, dayKey, levelStars, questProgress, questsFor, rewardFor, starsOf, type Quest } from '../rules';
import { emptyProgression, endlessBestToday, useProgression } from '../progressionStore';

const at = (levelId: string, startedAt: string, over: Partial<AttemptRecord> = {}): AttemptRecord => ({
  id: `${levelId}-${startedAt}`, levelId, gameId: levelId.slice(0, 3), startedAt, durationMs: 1000, outcome: 'completed',
  moves: 3, runs: 0, retries: 0, hintsShown: 0, restarts: 0, ...over,
});
const lv = (levelId: string, firstCompletedAt: string | null, completions = 1): LevelProgress => ({
  levelId, gameId: levelId.slice(0, 3), completions, firstCompletedAt, lastPlayedAt: firstCompletedAt ?? '2026-12-01T10:00:00',
  totals: { attempts: 1, retries: 0, hintsShown: 0, abandons: 0, durationMs: 1000 },
});

describe('stars (D-119)', () => {
  it('3 with no help, 2 with one hint or one retry, 1 with more', () => {
    expect(starsOf({ hintsShown: 0, retries: 0 })).toBe(3);
    expect(starsOf({ hintsShown: 1, retries: 0 })).toBe(2);
    expect(starsOf({ hintsShown: 0, retries: 1 })).toBe(2);
    expect(starsOf({ hintsShown: 1, retries: 1 })).toBe(1);
    expect(starsOf({ hintsShown: 4, retries: 0 })).toBe(1);
  });
  it("a level's stars: the stored best, else the best finished attempt kept, else 1 for a finish, else 0", () => {
    const history = [at('a', '2026-12-14T09:00:00', { hintsShown: 2 }), at('a', '2026-12-14T10:00:00', { retries: 1 }), at('b', '2026-12-14T10:00:00', { outcome: 'abandoned' })];
    expect(levelStars('a', { a: 3 }, {}, history)).toBe(3);
    expect(levelStars('a', {}, {}, history)).toBe(2);
    expect(levelStars('b', {}, {}, history)).toBe(0);
    expect(levelStars('c', {}, { c: lv('c', '2026-01-01T00:00:00') }, [])).toBe(1);
    expect(levelStars('d', {}, {}, [])).toBe(0);
  });
});

describe('daily quests', () => {
  it('the day is local and zero-padded', () => {
    expect(dayKey(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
  });
  it('three quests of three kinds, the same all day, different on another day', () => {
    const a = questsFor('2026-12-14');
    expect(a).toHaveLength(3);
    expect(new Set(a.map((q) => q.kind)).size).toBe(3);
    expect(questsFor('2026-12-14')).toEqual(a);
    const days = Array.from({ length: 10 }, (_, i) => questsFor(`2026-12-${String(i + 1).padStart(2, '0')}`).map((q) => q.kind).join());
    expect(new Set(days).size).toBeGreaterThan(1);
  });
  it('no endless quest where there is no endless level', () => {
    for (let d = 1; d <= 28; d++) expect(questsFor(`2026-02-${String(d).padStart(2, '0')}`, { endless: false }).some((q) => q.kind === 'endless')).toBe(false);
  });
  it('progress counts only that day', () => {
    const day = '2026-12-14';
    const history = [
      at('grd-01', '2026-12-14T09:00:00'), at('grd-02', '2026-12-14T10:00:00', { hintsShown: 1 }),
      at('nav-01', '2026-12-14T11:00:00', { retries: 2 }), at('nav-02', '2026-12-14T12:00:00', { outcome: 'abandoned' }),
      at('nav-03', '2026-12-13T12:00:00'),
    ];
    const levels = { 'grd-01': lv('grd-01', '2026-12-14T09:00:10'), 'nav-03': lv('nav-03', '2026-12-13T12:00:10') };
    const c = dayContext(day, levels, history, 12);
    const q = (kind: Quest['kind']): Quest => ({ id: kind, kind, target: 2 });
    expect(c.attempts).toHaveLength(4);
    expect(questProgress(q('finish'), c)).toBe(3);
    expect(questProgress(q('games'), c)).toBe(2);
    expect(questProgress(q('perfect'), c)).toBe(1);
    expect(questProgress(q('nohint'), c)).toBe(2);
    expect(questProgress(q('new'), c)).toBe(1);
    expect(questProgress(q('endless'), c)).toBe(12);
  });
  it("a quest's surprise turns an earned sticker golden, the same pick each time, none once all are golden", () => {
    const pick = rewardFor('2026-12-14:0:finish', ['a', 'b', 'c'], ['b']);
    expect(['a', 'c']).toContain(pick);
    expect(rewardFor('2026-12-14:0:finish', ['a', 'b', 'c'], ['b'])).toBe(pick);
    expect(rewardFor('q', ['a'], ['a'])).toBeNull();
    expect(rewardFor('q', [], [])).toBeNull();
  });
});

describe('progression store', () => {
  beforeEach(() => useProgression.setState({ byProfile: {} }));
  const get = () => useProgression.getState();

  it('keeps the best stars of a level', () => {
    get().noteCompletion('local', { levelId: 'a', hintsShown: 1, retries: 0 });
    get().noteCompletion('local', { levelId: 'a', hintsShown: 3, retries: 0 });
    expect(get().byProfile.local!.stars.a).toBe(2);
    get().noteCompletion('local', { levelId: 'a', hintsShown: 0, retries: 0 });
    expect(get().byProfile.local!.stars.a).toBe(3);
  });
  it("a record beats the level's best once; the day's best is kept apart and starts again the next day", () => {
    const d1 = new Date(2026, 11, 14, 10);
    expect(get().noteRecord('local', 'grd-06', 10, d1)).toBe(true);
    expect(get().noteRecord('local', 'grd-06', 8, d1)).toBe(false);
    expect(endlessBestToday(get().byProfile.local!, '2026-12-14')).toBe(10);
    expect(get().noteRecord('local', 'grd-06', 6, new Date(2026, 11, 15, 10))).toBe(false);
    const d = get().byProfile.local!;
    expect(d.bests['grd-06']).toBe(10);
    expect(endlessBestToday(d, '2026-12-15')).toBe(6);
    expect(endlessBestToday(d, '2026-12-16')).toBe(0);
  });
  it('a surprise is taken once; profiles are apart; reset empties one profile', () => {
    get().claim('local', 'q1', 'a');
    get().claim('local', 'q1', 'b');
    expect(get().byProfile.local!.claimed).toEqual(['q1']);
    expect(get().byProfile.local!.golden).toEqual(['a']);
    get().claim('local', 'q2', null);
    expect(get().byProfile.local!.golden).toEqual(['a']);
    get().noteCompletion('class-2', { levelId: 'a', hintsShown: 0, retries: 0 });
    get().reset('local');
    expect(get().byProfile.local).toEqual(emptyProgression());
    expect(get().byProfile['class-2']!.stars.a).toBe(3);
    get().noteCompletion('local', { levelId: 'b', hintsShown: 0, retries: 0 });
    get().keepLocalOnly();
    expect(Object.keys(get().byProfile)).toEqual(['local']);
  });
});
