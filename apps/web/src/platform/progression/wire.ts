import { useProgress } from '@/platform/progress/progressStore';
import { useProgression } from './progressionStore';

let started = false;
/**
 * Feeds progression from the progress records (D-119): every finished attempt may raise its level's stars; deleting
 * the progress clears the profile's progression too. Started once, at boot (main.tsx).
 */
export function startProgression() {
  if (started) return;
  started = true;
  useProgress.getState().onAttemptRecorded((r) => {
    if (r.outcome === 'completed') useProgression.getState().noteCompletion(useProgress.getState().profile.id, r);
  });
  useProgress.subscribe((s, prev) => {
    // resetAll empties the levels and the history of the same profile
    if (s.profile.id === prev.profile.id && Object.keys(prev.levels).length > 0 && Object.keys(s.levels).length === 0 && s.history.length === 0) {
      useProgression.getState().reset(s.profile.id);
    }
  });
}
