import { lazy, Suspense } from 'react';

/*
 * A game's looping diorama (scenes.tsx, scenes2.tsx), by engine id or `album`. The art comes in its own chunk
 * (dioramas.tsx), requested as the landing or the library mounts (`loadDioramas`); until it arrives the tile shows its
 * painted face, and nothing shifts (the scene is absolutely placed). The periods live here, in the first bundle, so a
 * tile's play ring pulses in step with its scene (GameTile).
 */
export const loadDioramas = () => import('./dioramas');
const Scenes = lazy(loadDioramas);

/** Each diorama's loop length in seconds. */
export const DIORAMA_PERIOD: Record<string, number> = {
  'grid-navigation': 7.2, 'number-balance': 6.8, 'number-path': 7.6, 'bead-pattern': 7.2, 'syllable-words': 8, 'garden-crawl': 8, album: 5.6,
};
export const hasDiorama = (kind: string) => kind in DIORAMA_PERIOD;

export function Diorama({ kind }: { kind: string }) {
  return <Suspense fallback={null}><Scenes kind={kind} /></Suspense>;
}
