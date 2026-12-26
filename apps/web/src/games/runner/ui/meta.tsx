import { Clock, Magnet, Shield, Wind, type LucideIcon } from 'lucide-react';
import type { PowerKind } from '../engine/types';

/** Each power-up's icon and colour in the bar (the path draws the same colours: render/palette.ts). */
export const POWER_UI: Record<PowerKind, { Icon: LucideIcon | null; text: string; ring: string; soft: string }> = {
  shield: { Icon: Shield, text: 'text-blue-700 dark:text-blue-300', ring: 'text-blue-500', soft: 'bg-blue-50 dark:bg-blue-500/15' },
  magnet: { Icon: Magnet, text: 'text-red-600 dark:text-red-500', ring: 'text-red-500', soft: 'bg-red-50 dark:bg-red-500/15' },
  slow: { Icon: Clock, text: 'text-purple-700 dark:text-purple-200', ring: 'text-purple-500', soft: 'bg-purple-50 dark:bg-purple-500/15' },
  double: { Icon: null, text: 'text-gold-700 dark:text-gold-500', ring: 'text-gold-500', soft: 'bg-warning-soft' },
  kite: { Icon: Wind, text: 'text-orange-700 dark:text-orange-300', ring: 'text-orange-500', soft: 'bg-orange-50 dark:bg-orange-500/15' },
};
