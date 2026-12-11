import { useCallback } from 'react';
import { levelIndex } from '@/platform/catalog/catalog';
import { grants, useEntitlements } from './store';

const PLATFORM = import.meta.env.VITE_PLATFORM === 'on';
const access = new Map(levelIndex.map((l) => [l.id, l.access]));

/**
 * The only lock in the product (doc 05 §9, doc 18 §7): in the platform build a `plus` level needs `content.plus`.
 * Always true in the games-only build, which contains every level and no lock. Presentation only: the server refuses
 * a plus level to anyone without the capability.
 */
export function isPlayable(levelId: string): boolean {
  if (!PLATFORM) return true;
  return access.get(levelId) !== 'plus' || grants(useEntitlements.getState().data, 'content.plus');
}

function usePlatformIsPlayable(): (levelId: string) => boolean {
  const data = useEntitlements((s) => s.data);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `data` is the dependency that matters
  return useCallback((levelId: string) => isPlayable(levelId), [data]);
}
const everything = () => true;
/**
 * The same, re-rendering when the statement changes. Chosen once at build time, so the games-only build neither
 * subscribes to nor contains the store.
 */
export const useIsPlayable: () => (levelId: string) => boolean = PLATFORM ? usePlatformIsPlayable : () => everything;

export const isPlus = (levelId: string) => access.get(levelId) === 'plus';
