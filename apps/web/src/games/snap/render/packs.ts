import type { ThingKind } from '../engine/types';
import './goods/meadow';

/**
 * The art of the later units, each a file of its own: its goods (brush.ts), what holds them (homes.ts) and its place
 * (scene.ts). A level asks for what it needs as its card opens, long before Start; the first picnic's is always here.
 */
const PACKS = { wood: () => import('./goods/wood'), garden: () => import('./goods/garden'), winter: () => import('./goods/winter') } as const;
type Pack = keyof typeof PACKS;
const OF: Partial<Record<ThingKind, Pack>> = { creanga: 'wood', scoarta: 'wood', verde: 'wood', nuia: 'wood', pastaie: 'garden', morcov: 'garden', telina: 'garden', turture: 'winter', gheata: 'winter', baston: 'winter', turta: 'winter' };
const PLACE: Partial<Record<number, Pack>> = { 2: 'wood', 3: 'garden', 4: 'winter' };

const here = new Set<Pack>();
const packsOf = (kinds: readonly ThingKind[], unit: number): Pack[] => [...new Set([PLACE[unit], ...kinds.map((k) => OF[k])])].filter((p): p is Pack => !!p && !here.has(p));
/** Whether everything a level is drawn with has come. */
export const artHere = (kinds: readonly ThingKind[], unit: number): boolean => packsOf(kinds, unit).length === 0;
/** Fetches it. One that cannot be had (no net) is done without: the level is played with the first picnic's shapes, never held up. */
export async function fetchArt(kinds: readonly ThingKind[], unit: number): Promise<void> {
  await Promise.all(packsOf(kinds, unit).map((p) => PACKS[p]().then(() => { here.add(p); }, () => {})));
}
