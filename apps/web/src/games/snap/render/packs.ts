import { linesOf } from '../engine/game';
import type { Table, ThingKind, ThingSpec } from '../engine/types';

/**
 * The game's art, a file to each place: its goods (brush.ts), what holds them (homes.ts) and the place itself
 * (scene.ts). A level asks for what it needs as its card opens, long before Start.
 */
const PACKS = {
  meadow: () => import('./goods/meadow'), wood: () => import('./goods/wood'), garden: () => import('./goods/garden'), winter: () => import('./goods/winter'),
  nest: () => import('./goods/nest'), night: () => import('./goods/night'), craft: () => import('./goods/craft'), feast: () => import('./goods/feast'), covers: () => import('./covers'), choice: () => import('./choice'), ideas: () => import('./ideas'), cracks: () => import('./cracks'), cloth: () => import('./cloth'), mates: () => import('./mates'),
} as const;
type Pack = keyof typeof PACKS;
const OF: Record<ThingKind, Pack> = {
  grisina: 'meadow', ciocolata: 'meadow', biscuit: 'meadow', covrig: 'meadow', creanga: 'wood', scoarta: 'wood', verde: 'wood', nuia: 'wood', pastaie: 'garden', morcov: 'garden', telina: 'garden',
  turture: 'winter', gheata: 'winter', baston: 'winter', turta: 'winter', lumina: 'night', creta: 'craft', lut: 'craft', paste: 'feast', aluna: 'feast',
};
/** Each unit's place. */
const PLACE: readonly Pack[] = ['meadow', 'wood', 'garden', 'winter', 'nest', 'night', 'craft', 'feast'];

const here = new Set<Pack>();
/** What is drawn of a level: its things, its tables, its choices and, where the child has another cloth, that. */
export interface Wanted { pick: number; things: readonly ThingSpec[]; tables: readonly Table[]; cloth: boolean }
const packsOf = ({ pick, things, tables, cloth }: Wanted): Pack[] => [...new Set<Pack>([
  'cracks', 'mates', 'cloth',
  ...tables.map((t) => PLACE[t.unit - 1]!), ...things.map((t) => OF[t.kind]), ...(things.some((t) => linesOf(t).some((l) => l.rule === 'beat')) ? ['night' as const] : []), ...(cloth ? ['covers' as const] : []), ...(pick > 1 ? ['choice' as const] : []),
  ...(things.some((t) => t.sizes || linesOf(t).some((l) => l.rule === 'pile' || l.rule === 'heave')) ? ['ideas' as const] : []),
])].filter((p) => !here.has(p));
/** Whether everything has come. */
export const artHere = (w: Wanted): boolean => packsOf(w).length === 0;
/** Fetches it. One that cannot be had (no net) is done without: the level is played with plain shapes, never held up. */
export async function fetchArt(w: Wanted): Promise<void> {
  await Promise.all(packsOf(w).map((p) => PACKS[p]().then(() => { here.add(p); }, () => {})));
}
