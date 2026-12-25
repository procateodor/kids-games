import { useGamificationStore } from '@/platform/gamification/store';

/**
 * Asks the browser not to clear what is kept here when the device runs low (`navigator.storage.persist()`). Chrome and Edge
 * decide by themselves, by how much the app is used, and so does Safari (it says yes to an app on the home screen, for
 * one); Firefox puts a question in front of whoever is there (MDN, "Storage quotas and eviction criteria"; webkit.org,
 * "Updates to Storage Policy"). So on a child's page it is asked only where the answer is known to come without a word;
 * a grown-up is asked anywhere, as they make an account. It is a wish: it may be refused, and it does not help when the
 * browser's data are cleared by hand, when there is no room left, or in a private window.
 */
export const keepStorage = (): void => { void navigator.storage?.persist?.().catch(() => false); };

interface Brands { userAgentData?: { brands?: Array<{ brand: string }> } }
/** The browsers known to decide in silence. (Every browser on an iPhone or iPad is Safari underneath.) */
export const decidesInSilence = (n: Pick<Navigator, 'vendor'> & Brands = navigator): boolean =>
  /^Apple/.test(n.vendor ?? '') || !!n.userAgentData?.brands?.some(({ brand }) => brand === 'Google Chrome' || brand === 'Microsoft Edge');

/** Once a page, as soon as there is something won to keep; returns the way to stop. */
export function keepAsking(): () => void {
  if (!decidesInSilence()) return () => {};
  const won = () => useGamificationStore.getState().data.stats.runs > 0;
  if (won()) { keepStorage(); return () => {}; }
  const stop = useGamificationStore.subscribe(() => { if (won()) { stop(); keepStorage(); } });
  return stop;
}
