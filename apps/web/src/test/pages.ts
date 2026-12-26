import { vi } from 'vitest';

/**
 * A page as the browser loads it: every module fresh, so the stores read the device again. Two of them held side by side
 * are two tabs. `family.page` stands in for the browser: `loads` lists where the page asked to go.
 */
export async function openPage() {
  vi.resetModules();
  const [{ who, keyOf, several, elsewhere }, family, follow, { storageStatus, keepTogether }, { useGamificationStore }, { useHub }, { useSettings }, { useProgress }, avatar, { buyPiece }, { useToasts }] = await Promise.all([
    import('@/platform/storage/who'), import('@/platform/storage/family'), import('@/platform/storage/follow'), import('@/platform/storage/safeStorage'),
    import('@/platform/gamification/store'), import('@/platform/hub/hubStore'), import('@/platform/settings/settingsStore'), import('@/platform/progress/progressStore'),
    import('@/avatar/store'), import('@/avatar/buy'), import('@/ui/toastStore'),
  ]);
  const loads: string[] = [];
  Object.assign(family.page, { load: (path: string) => { loads.push(path); }, again: () => { loads.push('again'); }, can: async () => true });
  return { who, keyOf, several, elsewhere, family, follow, storageStatus, keepTogether, game: useGamificationStore, hub: useHub, settings: useSettings, progress: useProgress, avatar, buyPiece, toasts: useToasts, loads };
}
export type Page = Awaited<ReturnType<typeof openPage>>;

let run = 0;
/** One finished level on a page: a run more in its child's record. */
export const playOnce = (p: Page) => p.game.getState().recordOutcome({
  gameId: 'sarpele', mode: 'adventure', levelId: `u1-${++run % 6 + 1}`, won: true, stars: 1, score: 10, foodEaten: 5, maxLength: 8, durationMs: 30_000, powerUpsUsed: 0, xp: 10,
});
/** How many runs a child's record on the device holds. */
export const runsOf = (id: string): number => {
  const raw = localStorage.getItem(id ? `poiana.gamification.v1@${id}` : 'poiana.gamification.v1');
  return raw ? (JSON.parse(raw) as { state: { data: { stats: { runs: number } } } }).state.data.stats.runs : 0;
};
/** The word another tab of this browser gets when a key has changed. */
export const tell = (key: string | null) => window.dispatchEvent(new StorageEvent('storage', { key, newValue: key && localStorage.getItem(key), storageArea: localStorage }));
/** The page comes back to the front. */
export const toFront = () => document.dispatchEvent(new Event('visibilitychange', { bubbles: true }));
