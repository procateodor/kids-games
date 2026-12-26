import { CakeSlice, Clock, Magnet, Shield, type LucideIcon } from 'lucide-react';
import type { PowerKind } from '../engine/types';

/** Each power-up's icon and colour in the bar (the road draws the same colours: render/palette.ts). */
export const POWER_UI: Record<PowerKind, { Icon: LucideIcon | null; text: string; ring: string; soft: string }> = {
  shield: { Icon: Shield, text: 'text-blue-700 dark:text-blue-300', ring: 'text-blue-500', soft: 'bg-blue-50 dark:bg-blue-500/15' },
  magnet: { Icon: Magnet, text: 'text-red-600 dark:text-red-500', ring: 'text-red-500', soft: 'bg-red-50 dark:bg-red-500/15' },
  slow: { Icon: Clock, text: 'text-purple-700 dark:text-purple-200', ring: 'text-purple-500', soft: 'bg-purple-50 dark:bg-purple-500/15' },
  double: { Icon: null, text: 'text-gold-700 dark:text-gold-500', ring: 'text-gold-500', soft: 'bg-warning-soft' },
  jelly: { Icon: CakeSlice, text: 'text-pink-600 dark:text-pink-500', ring: 'text-pink-500', soft: 'bg-pink-50 dark:bg-pink-500/15' },
};
