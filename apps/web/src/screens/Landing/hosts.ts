import type { ComponentType } from 'react';
import { AudioLines, CircleDot, Compass, Footprints, Scale, Sprout, type LucideProps } from 'lucide-react';
import type { CharacterId, Pose } from '@poiana/ui';

/**
 * Each game's host on the landing (D-127): the friend in its title, how they stand on the card, the card's tint and the
 * badge that says what the game is about. Full class names, so Tailwind sees them.
 */
export interface Host {
  who: CharacterId;
  pose: Pose;
  /** The picture's tint, light and dark. */
  tint: string;
  /** The subject badge's paint. */
  chip: string;
  icon: ComponentType<LucideProps>;
}

const FALLBACK: Host = { who: 'tup', pose: 'idle', tint: 'bg-green-50 dark:bg-night-800', chip: 'bg-green-500 text-white', icon: Compass };

export const HOSTS: Record<string, Host> = {
  'drumul-lui-tup': { who: 'tup', pose: 'point', tint: 'bg-green-100 dark:bg-night-800', chip: 'bg-green-600 text-white', icon: Compass },
  'balanta-lui-martinel': { who: 'martinel', pose: 'think', tint: 'bg-blue-100 dark:bg-night-800', chip: 'bg-blue-600 text-white', icon: Scale },
  'pietrele-lui-tup': { who: 'tup', pose: 'wave', tint: 'bg-orange-50 dark:bg-night-800', chip: 'bg-orange-600 text-white', icon: Footprints },
  'margelele-lui-martinel': { who: 'martinel', pose: 'idle', tint: 'bg-purple-100 dark:bg-night-800', chip: 'bg-purple-600 text-white', icon: CircleDot },
  'cuvintele-ilincai': { who: 'ilinca', pose: 'talk', tint: 'bg-red-50 dark:bg-night-800', chip: 'bg-red-600 text-white', icon: AudioLines },
  'gradina-ilincai': { who: 'ilinca', pose: 'idle', tint: 'bg-gold-200 dark:bg-night-800', chip: 'bg-gold-500 text-gold-800', icon: Sprout },
};

export const hostOf = (gameId: string): Host => HOSTS[gameId] ?? FALLBACK;
