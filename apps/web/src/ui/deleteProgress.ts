import { useProgress } from '@/platform/progress/progressStore';
import { gamificationActions } from '@/platform/gamification';
import { useHub } from '@/platform/hub/hubStore';

/** Everything the games keep of the child's play goes: levels, stars, gems, quests, saves, and when each was last played. */
export function deleteProgress() {
  useProgress.getState().resetAll();
  gamificationActions().reset();
  useHub.setState({ played: {}, seen: {} });
}
