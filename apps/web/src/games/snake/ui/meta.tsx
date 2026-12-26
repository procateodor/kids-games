import { Ghost, Magnet, Scissors, Shield, Snail, Sparkles, type LucideIcon } from 'lucide-react';
import type { PowerKind } from '../engine/types';

/** Each power-up's icon and colour in the HUD (the board draws the same colours: render/palette.ts). */
export const POWER_UI: Record<PowerKind, { Icon: LucideIcon | null; text: string; ring: string; soft: string }> = {
  slow: { Icon: Snail, text: 'text-blue-600 dark:text-blue-300', ring: 'text-blue-500', soft: 'bg-blue-50 dark:bg-blue-500/15' },
  ghost: { Icon: Ghost, text: 'text-purple-700 dark:text-purple-200', ring: 'text-purple-500', soft: 'bg-purple-50 dark:bg-purple-500/15' },
  magnet: { Icon: Magnet, text: 'text-red-600 dark:text-red-500', ring: 'text-red-500', soft: 'bg-red-50 dark:bg-red-500/15' },
  shield: { Icon: Shield, text: 'text-blue-700 dark:text-blue-300', ring: 'text-blue-700 dark:text-blue-300', soft: 'bg-blue-50 dark:bg-blue-500/15' },
  shrink: { Icon: Scissors, text: 'text-orange-600 dark:text-orange-500', ring: 'text-orange-500', soft: 'bg-orange-50 dark:bg-orange-500/15' },
  double: { Icon: null, text: 'text-gold-700 dark:text-gold-500', ring: 'text-gold-500', soft: 'bg-warning-soft' },
  ring: { Icon: Sparkles, text: 'text-pink-600 dark:text-pink-500', ring: 'text-pink-500', soft: 'bg-pink-50 dark:bg-pink-500/15' },
};
