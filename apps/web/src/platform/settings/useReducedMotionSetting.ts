import { useReducedMotion } from 'motion/react';

export type ReducedMotionSetting = 'system' | 'on' | 'off';

/** Resolves the reduced-motion preference (doc 08 §9.1). Phase 2: the OS setting; the store passes `pref` from Phase 3. */
export function useReducedMotionSetting(pref: ReducedMotionSetting = 'system'): boolean {
  const system = useReducedMotion() ?? false;
  return pref === 'on' || (pref === 'system' && system);
}
