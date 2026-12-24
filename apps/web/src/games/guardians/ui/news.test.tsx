import { act } from '@testing-library/react';
import { useGamificationStore } from '@/platform/gamification';
import { EMPTY_SAVE, applyRewards, type Save } from '../engine/save';
import { newsOf } from './news';

beforeEach(() => { act(() => { useGamificationStore.getState().reset(); }); });

/** The app's own record: so many levels finished with these stars. */
const have = (gameId: string, levels: Record<string, 1 | 2 | 3>) => act(() => {
  const s = useGamificationStore.getState();
  const won = Object.fromEntries(Object.entries(levels).map(([id, stars]) => [id, { stars, bestScore: 10, completed: true, plays: 1 }]));
  useGamificationStore.setState({ data: { ...s.data, games: { ...s.data.games, [gameId]: { levels: won, endlessBest: {} } } } });
});

/** A stage won for the first time with three stars, from a save that has come that far. */
const won = (stage: number, more: Partial<Save> = {}, locale: 'ro' | 'en' = 'ro', drops = 0) => {
  const before: Save = { ...EMPTY_SAVE, cleared: stage - 1, stars: '3'.repeat(stage - 1), ...more };
  return newsOf(before, applyRewards(before, { stage, won: true, stars: 3, drops }).save, `u${Math.ceil(stage / 8)}-${((stage - 1) % 8) + 1}`, 3, locale);
};

describe('what a stage won has to tell', () => {
  test('a new pilot and a new rocket are told, called out and shown', () => {
    expect(won(8)).toMatchObject({ call: 'Pilot nou: Nori!', line: 'Pilot nou: Nori! Te așteaptă în hangar.', tile: { label: 'Nou' } });
    expect(won(16)).toMatchObject({ call: 'Rachetă nouă: Bondarul!', tile: { label: 'Nou' } });
    expect(won(40, {}, 'en')).toMatchObject({ call: 'New rocket: Swallow!', tile: { label: 'New' } });
  });

  test('a paint opens with the stars the app is about to write down', () => {
    have('paznicii', { 'u1-1': 3, 'u1-2': 3, 'u1-3': 3, 'u1-4': 3, 'u1-5': 3, 'u1-6': 3, 'u1-7': 3, 'u1-8': 2 });
    const before: Save = { ...EMPTY_SAVE, cleared: 9, stars: '333333323' };
    const after = applyRewards(before, { stage: 8, won: true, stars: 3, drops: 0 }).save;
    expect(newsOf(before, after, 'u1-8', 3, 'ro')).toMatchObject({ call: 'Culoare nouă: Poiană!' });
    // (the same stars again open nothing)
    expect(newsOf(before, after, 'u1-1', 3, 'ro')?.call).toBeUndefined();
  });

  test('otherwise one thing to look forward to: the pilot or rocket near by, the drops still missing for a part, else the next one', () => {
    expect(won(7, { parts: { nose: 5, hull: 5, wings: 5, engine: 5, lamp: 5 } })?.line).toBe('Încă o etapă și vine pilotul Nori.');
    expect(won(6)?.line).toBe('Încă 2 etape până vine pilotul Nori.');
    expect(won(1, {}, 'ro', 9)?.line).toBe('Încă 26 de stropi până la o piesă nouă.');
    // the drops come to enough: said that once, and not at every stage after it
    expect(won(1, { drops: 50 })?.line).toBe('Ai destui stropi pentru o piesă nouă în hangar.');
    expect(won(2, { drops: 90 })?.line).toBe('Încă 6 etape până vine pilotul Nori.');
  });

  test('with everything met it tells the next paint, and in the end nothing', () => {
    const parts = { nose: 5, hull: 5, wings: 5, engine: 5, lamp: 5 };
    expect(won(70, { parts })?.line).toBe('Încă 21 de stele până la culoarea Poiană.');
    const full: Save = { ...EMPTY_SAVE, cleared: 96, stars: '3'.repeat(96), parts };
    have('paznicii', Object.fromEntries(Array.from({ length: 96 }, (_, i) => [`u${Math.floor(i / 8) + 1}-${(i % 8) + 1}`, 3 as const])));
    expect(newsOf(full, full, 'u12-8', 3, 'ro')).toBeNull();
  });
});
