/** A power's colours as full class names (so Tailwind sees them): its words, its ring and its soft ground. */
export interface PowerLook { text: string; ring: string; soft: string }
export const LOOK = {
  blue: { text: 'text-blue-700 dark:text-blue-300', ring: 'text-blue-500', soft: 'bg-blue-50 dark:bg-blue-500/15' },
  /** A second blue, where a game has two. */
  deep: { text: 'text-blue-700 dark:text-blue-300', ring: 'text-blue-700 dark:text-blue-300', soft: 'bg-blue-50 dark:bg-blue-500/15' },
  red: { text: 'text-red-700 dark:text-red-300', ring: 'text-red-500', soft: 'bg-red-50 dark:bg-red-500/15' },
  purple: { text: 'text-purple-700 dark:text-purple-200', ring: 'text-purple-500', soft: 'bg-purple-50 dark:bg-purple-500/15' },
  gold: { text: 'text-gold-700 dark:text-gold-500', ring: 'text-gold-500', soft: 'bg-warning-soft' },
  green: { text: 'text-green-700 dark:text-green-300', ring: 'text-green-500', soft: 'bg-green-50 dark:bg-green-500/15' },
  orange: { text: 'text-orange-700 dark:text-orange-300', ring: 'text-orange-500', soft: 'bg-orange-50 dark:bg-orange-500/15' },
  pink: { text: 'text-pink-600 dark:text-pink-500', ring: 'text-pink-500', soft: 'bg-pink-50 dark:bg-pink-500/15' },
} as const satisfies Record<string, PowerLook>;
