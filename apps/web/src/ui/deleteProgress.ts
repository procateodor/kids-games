import { emptyProgress, useProgress, PROGRESS_KEY } from '@/platform/progress/progressStore';
import { STORAGE_KEY, STORAGE_VERSION, emptyData, gamificationActions } from '@/platform/gamification';
import { HUB_KEY, useHub } from '@/platform/hub/hubStore';
import { MEDALS_KEY, noMedals, useMedalStore } from '@/medals/store';
import { forgetRest } from '@/platform/storage/safeStorage';
import { keyOf, who } from '@/platform/storage/who';

/**
 * Everything the games keep of a child's play goes: levels, stars, gems, quests, saves, medals, and when each was last played.
 * Their character and its clothes stay, and so do their favourites and settings. Another child's records are written
 * empty, not removed: a page of theirs open in another tab takes them so, and does not write its old copy back.
 */
export function deleteProgress(child = who): void {
  const played = { played: {}, seen: {} };
  if (child === who) {
    forgetRest(...[PROGRESS_KEY, STORAGE_KEY, HUB_KEY, MEDALS_KEY].map((k) => keyOf(k)));
    useProgress.getState().resetAll();
    gamificationActions().reset();
    useHub.setState(played);
    useMedalStore.setState(noMedals());
    return;
  }
  const put = (key: string, change: object, version?: number) => {
    const name = keyOf(key, child);
    const raw = localStorage.getItem(name);
    if (raw === null) return;
    let kept: { state?: object; version?: number } = {};
    try { kept = JSON.parse(raw) as typeof kept; } catch { /* unreadable: it begins empty */ }
    localStorage.setItem(name, JSON.stringify({ state: { ...kept?.state, ...change }, version: version ?? kept?.version ?? 1 }));
  };
  put(PROGRESS_KEY, { levels: emptyProgress().levels, history: emptyProgress().history });
  put(STORAGE_KEY, { data: emptyData() }, STORAGE_VERSION);
  put(HUB_KEY, played);
  put(MEDALS_KEY, noMedals());
  for (const k of [`${keyOf(PROGRESS_KEY, child)}.corrupt`, `${keyOf(STORAGE_KEY, child)}.corrupt`, keyOf('poiana.album.v1', child)]) localStorage.removeItem(k);
}
