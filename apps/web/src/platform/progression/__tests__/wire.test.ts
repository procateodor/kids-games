import { expect, it } from 'vitest';
import { useProgress } from '@/platform/progress/progressStore';
import { useProgression } from '../progressionStore';
import { startProgression } from '../wire';

it('a finish raises the level\'s stars, an abandon does not; deleting the progress clears the progression (D-119)', () => {
  startProgression();
  startProgression();   // once only
  const profile = useProgress.getState().profile.id;
  const base = { gameId: 'drumul-lui-tup', durationMs: 1000, moves: 3, runs: 0, restarts: 0 };
  useProgress.getState().recordAbandon({ ...base, levelId: 'nav-01', retries: 0, hintsShown: 0 });
  expect(useProgression.getState().byProfile[profile]?.stars['nav-01']).toBeUndefined();
  useProgress.getState().recordCompletion({ ...base, levelId: 'nav-01', retries: 1, hintsShown: 0 });
  expect(useProgression.getState().byProfile[profile]!.stars['nav-01']).toBe(2);
  useProgression.getState().claim(profile, 'q', 'nav-01');
  useProgress.getState().resetAll();
  expect(useProgression.getState().byProfile[profile]).toEqual({ stars: {}, bests: {}, today: { day: '', best: {} }, claimed: [], golden: [] });
});
